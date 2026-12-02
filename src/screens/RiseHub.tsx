import { useState } from 'react';
import type { State } from '../lib/types';
import type { Computed } from '../lib/game';
import { MASTERS, citationOfDate, randomParole } from '../lib/code';
import { buzz } from '../lib/store';
import { PageHead } from '../components/PageHead';
import riseLogo from '../rise-logo.png';
import { Code, type RisePart } from './Code';
import { GreatGoals, ModeEmploi, Revision, WhyChainTool } from '../components/Compass';
import { Addiction, HabitMap } from '../components/Understand';
import { Panel } from '../components/ui';

/* Rise : une page d'accueil claire, puis on entre dans une rubrique (comme Réglages sur iPhone). */
type Sub = RisePart | 'goals' | 'revision' | 'chain' | 'mode' | 'map' | 'addiction';
interface Row { k: Sub; icon: string; color: string; title: string; sub: string }
const GROUPS: { title: string; rows: Row[] }[] = [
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

export function RiseHub({ state, c, update }: { state: State; c: Computed; update: (fn: (s: State) => State) => void }) {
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
        {sub === 'goals' && <GreatGoals state={state} />}
        {sub === 'revision' && <Panel label="CARTES"><Revision state={state} /></Panel>}
        {sub === 'chain' && <Panel label="BRAIN HACK"><WhyChainTool state={state} update={update} /></Panel>}
        {sub === 'mode' && <ModeEmploi />}
        {sub === 'map' && <HabitMap />}
        {sub === 'addiction' && <Addiction />}
      </div>
    );
  }

  const tile = (k: Sub) => ALL.find(r => r.k === k)!;
  const Tile = ({ k, wide }: { k: Sub; wide?: boolean }) => {
    const r = tile(k);
    return (
      <button className={`rcard ${wide ? 'wide' : ''}`} style={{ ['--ic' as string]: r.color }} onClick={() => open(k)}>
        <span className="rc-ic">{r.icon}</span>
        <span className="rc-txt"><b>{r.title}</b><small>{r.sub}</small></span>
      </button>
    );
  };

  return (
    <div className="screen rise-home">
      <PageHead title={<span className="rise-title"><img src={riseLogo} alt="" />Rise</span>} sub="Ton manuel mental : quoi faire quand ça coince, et pourquoi tu fais tout ça." />

      {/* Le plus important en premier, en grand */}
      <button className="rhero" onClick={() => open('aide')}>
        <span className="rh-ic">🆘</span>
        <span className="rh-txt"><small>QUAND ÇA COINCE</small><b>J’ai besoin d’aide maintenant</b><span>Peur, échec, pas envie, colère… un réflexe tout de suite.</span></span>
        <span className="rh-go">›</span>
      </button>

      <div className="parole-day daily" style={{ ['--mc' as string]: daily.m.color }}>
        <small className="mono">CITATION DU JOUR · {daily.m.name.toUpperCase()}</small>
        <p>« {daily.text} »</p>
        <span className="mono pd-more">Elle change chaque jour à minuit</span>
      </div>

      <button className="parole-day" style={{ ['--mc' as string]: parole.m.color }} onClick={() => { setParole(p => randomParole(c.today, p.text)); buzz(8); }}>
        <small className="mono">UNE PAROLE POUR TOI · {parole.m.name.toUpperCase()}</small>
        <p>« {parole.text} »</p>
        <span className="mono pd-more">↻ Touche pour une autre</span>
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

      <h2 className="rsec">Comprendre</h2>
      <div className="rgrid">
        <Tile k="map" /><Tile k="addiction" />
      </div>
    </div>
  );
}
