import { useState } from 'react';
import type { State } from '../lib/types';
import type { Computed } from '../lib/game';
import { MASTERS, citationOfDate, randomParole } from '../lib/code';
import { buzz } from '../lib/store';
import { PageHead } from '../components/PageHead';
import { Code, type RisePart } from './Code';
import { GreatGoals, ModeEmploi, Revision, WhyChainTool } from '../components/Compass';
import { Addiction, HabitMap } from '../components/Understand';
import { Panel } from '../components/ui';
import type { Who } from '../lib/account';
import type { SyncState } from '../lib/store';
import { Settings } from './Settings';
import { Breath, Pomodoro, Starter, UrgeSurf } from '../components/Tools';
import { Agenda } from './Agenda';

/* Rise : une page d'accueil claire, puis on entre dans une rubrique (comme Réglages sur iPhone). */
type Sub = RisePart | 'mesquetes' | 'objectifs' | 'goals' | 'revision' | 'chain' | 'mode' | 'map' | 'addiction' | 'pomodoro' | 'urge' | 'breath' | 'starter';
interface Row { k: Sub; icon: string; color: string; title: string; sub: string }
const GROUPS: { title: string; rows: Row[] }[] = [
  { title: 'Mon programme', rows: [
    { k: 'mesquetes', icon: '⚔️', color: '#0a84ff', title: 'Mes quêtes', sub: 'Ajoute, modifie ou retire tes quêtes' },
    { k: 'objectifs', icon: '🎯', color: '#ff9f0a', title: 'Objectifs', sub: 'Ce que tu vises, avec une date' },
  ] },
  { title: 'Outils', rows: [
    { k: 'pomodoro', icon: '⏱️', color: '#ff453a', title: 'Pomodoro', sub: 'Des sessions de focus avec des pauses' },
    { k: 'urge', icon: '🌊', color: '#64d2ff', title: 'Surfer l’envie', sub: 'Laisser passer une envie de fumer, de scroller…' },
    { k: 'breath', icon: '🫁', color: '#30d158', title: 'Respiration', sub: 'Se calmer en 1 minute' },
    { k: 'starter', icon: '🚀', color: '#ff9f0a', title: 'Juste 2 minutes', sub: 'Démarrer quand tu n’as pas envie, douche froide…' },
  ] },
  { title: 'Quand ça coince', rows: [
    { k: 'aide', icon: '🆘', color: '#ff453a', title: 'J’ai besoin d’aide maintenant', sub: 'Peur, échec, colère, pas de motivation… un réflexe tout de suite' },
    { k: 'chain', icon: '🧠', color: '#bf5af2', title: 'La chaîne des pourquoi', sub: 'Trouver la vraie raison en 3 minutes' },
  ] },
  { title: 'Mon pourquoi', rows: [
    { k: 'goals', icon: '🌍', color: '#30d158', title: 'Les 8 Great Goals', sub: 'Les 8 domaines d’une vie pleine' },
    { k: 'revision', icon: '💭', color: '#64d2ff', title: 'Réviser mes pourquoi', sub: 'Les cartes de toutes mes quêtes' },
    { k: 'mode', icon: '📝', color: '#ff9f0a', title: 'Le mode d’emploi', sub: 'Commencer, changer, vivre pleinement' },
  ] },
  { title: 'Les maîtres', rows: [
    { k: 'maitres', icon: '🏴‍☠️', color: '#ff375f', title: 'Luffy, Goku, Onizuka, le Sage', sub: 'Leurs leçons et leurs paroles' },
    { k: 'duel', icon: '⚔️', color: '#5e5ce6', title: 'Jedi ou Sith', sub: 'Les deux voies, en toi' },
    { k: 'quotidien', icon: '🌅', color: '#ffd60a', title: 'Pour tous les jours', sub: 'Rituel du matin et du soir, tous les réflexes' },
  ] },
  { title: 'Comprendre', rows: [
    { k: 'map', icon: '🗺️', color: '#64d2ff', title: 'La carte des habitudes', sub: 'Ce qui influence quoi : racines → fondations → résultats' },
    { k: 'addiction', icon: '🧲', color: '#ff9f0a', title: 'L’addiction', sub: 'Comment on devient accro, et comment en sortir' },
  ] },
];
const ALL = GROUPS.flatMap(g => g.rows);

export function RiseHub(p: { state: State; c: Computed; update: (fn: (s: State) => State) => void; replace: (s: State) => void; acct: { user: Who; sync: SyncState } }) {
  const { state, c, update } = p;
  const [sub, setSub] = useState<Sub | null>(null);
  const [parole, setParole] = useState(() => randomParole(c.today));
  const daily = citationOfDate(c.today);
  const open = (k: Sub) => { setSub(k); scrollTo(0, 0); buzz(6); };

  if (sub) {
    const row = ALL.find(r => r.k === sub)!;
    const isCode = ['aide', 'maitres', 'duel', 'quotidien'].includes(sub);
    return (
      <div className="screen">
        <PageHead title={row.title} sub={row.sub} back="Rise" onBack={() => { setSub(null); scrollTo(0, 0); }} />
        {isCode && <Code state={state} c={c} update={update} part={sub as RisePart} />}
        {sub === 'mesquetes' && <Settings {...p} part="quetes" />}
        {sub === 'objectifs' && <Agenda state={state} c={c} update={update} part="objectifs" />}
        {sub === 'goals' && <GreatGoals state={state} />}
        {sub === 'revision' && <Panel label="CARTES"><Revision state={state} /></Panel>}
        {sub === 'chain' && <Panel label="BRAIN HACK"><WhyChainTool state={state} update={update} /></Panel>}
        {sub === 'mode' && <ModeEmploi />}
        {sub === 'map' && <HabitMap />}
        {sub === 'addiction' && <Addiction />}
        {sub === 'pomodoro' && <Pomodoro state={state} c={c} update={update} />}
        {sub === 'urge' && <UrgeSurf c={c} />}
        {sub === 'breath' && <Breath />}
        {sub === 'starter' && <Starter c={c} />}
      </div>
    );
  }

  const tile = (k: Sub) => ALL.find(r => r.k === k)!;
  const Tile = ({ k, wide }: { k: Sub; wide?: boolean }) => {
    const r = tile(k);
    return (
      <button className={`rcard ${wide ? 'wide' : ''}`} style={{ ['--ic' as string]: r.color }} onClick={() => open(k)}>
        <span className="rc-ic">{r.icon}</span>
        <span className="rc-txt"><b>{r.title}</b></span>
      </button>
    );
  };

  return (
    <div className="screen rise-home">
      <PageHead title="Rise" sub="Ton manuel mental : quoi faire quand ça coince, et pourquoi tu fais tout ça." />

      {/* Ton programme : tes quêtes et tes objectifs */}
      <div className="rgrid">
        <Tile k="mesquetes" /><Tile k="objectifs" />
      </div>

      {/* Le plus important en premier, en grand */}
      <button className="rhero" onClick={() => open('aide')}>
        <span className="rh-ic">🆘</span>
        <span className="rh-txt"><b>J’ai besoin d’aide maintenant</b></span>
        <span className="rh-go">›</span>
      </button>

      <div className="parole-day daily" style={{ ['--mc' as string]: daily.m.color }}>
        <small className="q-kind">Citation du jour</small>
        <p>« {daily.text} »</p>
        <small className="q-by">{daily.m.name}</small>
      </div>

      <button className="parole-day" style={{ ['--mc' as string]: parole.m.color }} onClick={() => { setParole(p => randomParole(c.today, p.text)); buzz(8); }}>
        <p>« {parole.text} »</p>
        <small className="q-by">{parole.m.name}</small>
        <span className="mono pd-more">↻</span>
      </button>

      <h2 className="rsec">Mon pourquoi</h2>
      <div className="rgrid">
        <Tile k="goals" /><Tile k="chain" /><Tile k="revision" /><Tile k="mode" />
      </div>

      <h2 className="rsec">Les maîtres</h2>
      <div className="rcarousel">
        {MASTERS.map(m => (
          <button key={m.key} className="rmaster" style={{ ['--ic' as string]: m.color }} onClick={() => open('maitres')}>
            <span className="rm-ic">{m.icon}</span>
            <b>{m.name}</b>
            <small>{m.title}</small>
          </button>
        ))}
      </div>
      <button className="rduel" onClick={() => open('duel')}>
        <span className="rd-side jedi">Jedi</span><span className="rd-vs">⚔</span><span className="rd-side sith">Sith</span>
        <small>Les deux voies, en toi</small>
      </button>
      <Tile k="quotidien" wide />

      <h2 className="rsec">Outils</h2>
      <div className="rgrid">
        <Tile k="pomodoro" /><Tile k="urge" /><Tile k="breath" /><Tile k="starter" />
      </div>

      <h2 className="rsec">Comprendre</h2>
      <div className="rgrid">
        <Tile k="map" /><Tile k="addiction" />
      </div>
    </div>
  );
}
