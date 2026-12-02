import { useMemo, useState } from 'react';
import type { State } from '../lib/types';
import type { Computed } from '../lib/game';
import { ALGO, COMPASS, DUEL, DUEL_INSIGHT, DUEL_TIEBACK, JEDI, MASTERS, MORNING, EVENING, NEEDS, PILLARS, REFLEXES, SITH, paroleOfDay, type Master } from '../lib/code';
import { buzz } from '../lib/store';
import { Panel, Portal } from '../components/ui';
import { Understand } from '../components/Understand';
import { Compass } from '../components/Compass';

const tagIcons = (c: string) => c === 'mix' ? '🏴‍☠️🐉🏍️' : PILLARS[c as keyof typeof PILLARS].icon;

function ReflexCard({ r, flash }: { r: typeof REFLEXES[number]; flash?: boolean }) {
  const col = r.c === 'mix' ? PILLARS.presence.color : PILLARS[r.c].color;
  return (
    <article id={`rx-${r.code}`} className={`rx ${flash ? 'flash' : ''}`} style={{ ['--rc' as string]: col }}>
      <div className="rx-top"><span className="mono">{r.code}</span><span>{tagIcons(r.c)}{r.now ? ' 🧘' : ''}</span></div>
      <h4>{r.when}</h4>
      <p className="rx-bad">✕ {r.bad}</p>
      <p className="rx-good">✓ {r.good}</p>
      <p className="rx-mantra">{r.mantra}</p>
    </article>
  );
}

function MasterSheet({ m, onClose }: { m: Master; onClose: () => void }) {
  const [i, setI] = useState(() => Math.floor(Math.random() * m.paroles.length));
  return (
    <div className="master-sheet" style={{ ['--mc' as string]: m.color }}>
      <button className="ms-close" onClick={onClose}>✕</button>
      <div className="ms-head"><span className="ms-ic">{m.icon}</span><div><h3>{m.name}</h3><small>{m.title}</small></div></div>
      <p className="ms-core">{m.core}</p>
      <p className="muted">{m.essence}</p>
      <button className="ms-parole" onClick={() => { setI(x => (x + 1) % m.paroles.length); buzz(8); }}>
        <small className="mono">PAROLE, touche pour une autre</small>
        <span>« {m.paroles[i]} »</span>
      </button>
      <h5>Ses leçons</h5>
      {m.lessons.map((l, k) => <div key={k} className="ms-lesson"><span className="mono">{String.fromCharCode(65 + k)}</span><div><b>{l.t}</b><p className="muted">{l.d}</p></div></div>)}
      <div className="ms-trap">⚠️ <b>Le piège :</b> {m.trap}</div>
      <p className="ms-code">{m.code}</p>
      {m.key !== 'presence' && <p className="ms-now">🧘 <b>Lien présence :</b> {m.presence}</p>}
      <small className="muted center" style={{ display: 'block', marginTop: 12 }}>Les paroles sont écrites dans l’esprit du personnage, pas des citations officielles.</small>
    </div>
  );
}

export type RisePart = 'aide' | 'maitres' | 'duel' | 'quotidien';
export function Code({ state, c, update, part }: { state: State; c: Computed; update: (fn: (s: State) => State) => void; part?: RisePart }) {
  const show = (k: RisePart) => !part || part === k;
  const [q, setQ] = useState('');
  const [need, setNeed] = useState<string | null>(null);
  const [open, setOpen] = useState<Master | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [pIdx, setPIdx] = useState(c.arcDay * 7 + 3);
  const parole = paroleOfDay(pIdx);
  const [view, setView] = useState<'maitres' | 'boussole' | 'comprendre'>('maitres');

  const needObj = NEEDS.find(n => n.k === need);
  const list = useMemo(() => {
    if (needObj) return REFLEXES.filter(r => needObj.codes.includes(r.code));
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return REFLEXES.filter(r => r.when.toLowerCase().includes(s) || r.kw.includes(s) || r.good.toLowerCase().includes(s));
  }, [q, needObj]);

  const random = () => {
    const r = REFLEXES[Math.floor(Math.random() * REFLEXES.length)];
    setNeed(null); setQ(r.when); setFlash(r.code); buzz(15);
    setTimeout(() => setFlash(null), 1800);
  };

  return (
    <div className="screen code-screen">
      {!part && <h1 className="screen-title"><em>RISE</em></h1>}
      {!part && <div className="seg three">
        <button className={view === 'maitres' ? 'on' : ''} onClick={() => setView('maitres')}>☯ Maîtres</button>
        <button className={view === 'boussole' ? 'on' : ''} onClick={() => setView('boussole')}>🧭 Boussole</button>
        <button className={view === 'comprendre' ? 'on' : ''} onClick={() => setView('comprendre')}>🧠 Comprendre</button>
      </div>}
      {!part && view === 'comprendre' ? <Understand /> : !part && view === 'boussole' ? <Compass state={state} update={update} /> : <>
      {(!part || part === 'maitres') && <p className="code-intro">Un manuel mental. Tu ne deviens pas Luffy, Goku ou Onizuka : <b>tu deviens toi</b>. Ils sont là comme des maîtres, quand tu as besoin d’inspiration ou que tu ne sais pas comment réagir. Ici, pas de quêtes, pas de points.</p>}

      {!part && <>
      {/* ---- Parole du jour ---- */}
      <button className="parole-day" style={{ ['--mc' as string]: parole.m.color }} onClick={() => { setPIdx(x => x + 5); buzz(8); }}>
        <small className="mono">PAROLE DU JOUR, {parole.m.name.toUpperCase()}</small>
        <p>« {parole.text} »</p>
        <span className="mono pd-more">↻ une autre</span>
      </button>

      </>}
      {show('aide') && <>
      {/* ---- J'ai besoin de… ---- */}
      <Panel label="QU’EST-CE QUI SE PASSE ?">
        <div className="needs">
          {NEEDS.map(n => (
            <button key={n.k} className={`need ${need === n.k ? 'on' : ''}`} onClick={() => { setNeed(need === n.k ? null : n.k); setQ(''); buzz(8); }}>
              <span>{n.icon}</span>{n.label}
            </button>
          ))}
        </div>
        <div className="rx-tools" style={{ marginTop: 10 }}>
          <input className="rx-search" value={q} onChange={e => { setQ(e.target.value); setNeed(null); }} placeholder="Ou écris : peur, échec, jugement, conflit…" />
          <button className="btn ghost" onClick={random} aria-label="Au hasard">🎲</button>
        </div>
        {needObj && (
          <button className="need-master" style={{ ['--mc' as string]: PILLARS[needObj.master].color }} onClick={() => setOpen(MASTERS.find(m => m.key === needObj.master)!)}>
            {PILLARS[needObj.master].icon} Le maître à écouter : <b>{MASTERS.find(m => m.key === needObj.master)!.name}</b> ›
          </button>
        )}
        {(needObj || q) && (
          <div className="rx-list" style={{ marginTop: 10 }}>
            {list.length === 0 && <p className="muted center small">Rien trouvé. Essaie un autre mot.</p>}
            {list.map(r => <ReflexCard key={r.code} r={r} flash={flash === r.code} />)}
          </div>
        )}
      </Panel>

      </>}
      {show('maitres') && <>
      {/* ---- Les maîtres ---- */}
      <h2 className="code-h">Les maîtres</h2>
      <div className="masters">
        {MASTERS.map(m => (
          <button key={m.key} className="master" style={{ ['--mc' as string]: m.color }} onClick={() => { setOpen(m); buzz(8); }}>
            <span className="m-ic">{m.icon}</span>
            <b>{m.name}</b>
            <small>{m.title}</small>
            <p>{m.code}</p>
          </button>
        ))}
      </div>
      <div className="socle-bar" style={{ ['--tc' as string]: PILLARS.presence.color }}>
        <span className="breath" /> <b>VISION D’ENFANT + VOLONTÉ DE GUERRIER + CŒUR SINCÈRE</b>
      </div>

      </>}
      {show('duel') && <>
      {/* ---- Jedi vs Sith ---- */}
      <h2 className="code-h"><span style={{ color: '#5c9dff' }}>Jedi</span> <em>⚔</em> <span style={{ color: '#ff2d46' }}>Sith</span></h2>
      <p className="muted">Deux manières d’utiliser exactement la même puissance. Ce qui sépare la lumière des ténèbres, ce n’est pas la force : c’est le rapport à l’émotion, à l’attachement, au pouvoir et à la peur.</p>
      <div className="duel-sides">
        <div className="dside jedi">
          <small className="mono">LA LUMIÈRE</small><h4>La voie Jedi</h4>
          <p className="creed">{JEDI.creed}</p>
          {JEDI.points.map(([b, t]) => <p key={b} className="dpt"><b>{b}</b> {t}</p>)}
        </div>
        <div className="dside sith">
          <small className="mono">LES TÉNÈBRES</small><h4>La voie Sith</h4>
          <p className="creed">{SITH.creed}</p>
          {SITH.points.map(([b, t]) => <p key={b} className="dpt"><b>{b}</b> {t}</p>)}
        </div>
      </div>
      <div className="duel">
        <div className="duel-row head"><span className="mono">Sur…</span><b style={{ color: '#5c9dff' }}>Jedi, lumière</b><b style={{ color: '#ff2d46' }}>Sith, ténèbres</b></div>
        {DUEL.map(([k, j, s]) => <div key={k} className="duel-row"><span className="mono">{k}</span><span>{j}</span><span className="muted">{s}</span></div>)}
      </div>
      <div className="chain-box">
        <div className="chain-links"><span>Peur</span>→<span>Colère</span>→<span>Haine</span>→<span className="end">Souffrance</span></div>
        <p className="muted small">La chaîne du côté obscur. Les Jedi la tranchent à la racine : <b style={{ color: '#5c9dff' }}>la peur</b>. La regarder, la nommer, la relâcher, avant qu’elle ne devienne colère.</p>
      </div>
      <div className="insight-box">
        <h4>Le mal ne se présente presque jamais comme le mal.</h4>
        {DUEL_INSIGHT.map((t, i) => <p key={i}>{t}</p>)}
      </div>
      <div className="tieback"><b>Tu reconnais ce combat ?</b><p>{DUEL_TIEBACK}</p></div>

      </>}
      {show('quotidien') && <>
      {/* ---- Rituel, boussole, algorithme ---- */}
      <h2 className="code-h">Pour tous les jours</h2>
      <details className="fold">
        <summary>☀️ Le rituel quotidien</summary>
        <h5 className="fold-h">Au réveil</h5>
        {MORNING.map((m, i) => <p key={i} className="rit-q"><span>{PILLARS[m.p].icon}</span>{m.q}</p>)}
        <h5 className="fold-h">Pendant la journée</h5>
        <p className="rit-q">🐉 Faire au moins une chose inconfortable.</p>
        <p className="rit-q">🏴‍☠️ Être sincère avant d’être impressionnant.</p>
        <p className="rit-q">🏍️ Chercher à comprendre avant de juger.</p>
        <p className="rit-q">🏴‍☠️ Face à un problème : répondre par une action concrète.</p>
        <h5 className="fold-h">Le soir, ai-je vécu Rise ?</h5>
        {EVENING.map((e, i) => <p key={i} className="rit-q"><span>{PILLARS[e.p].icon}</span>{e.t}</p>)}
        <p className="muted small" style={{ marginTop: 8 }}>Le fil conducteur : quand tu remarques que tu es parti dans ta tête, reviens. Une respiration. Le présent.</p>
      </details>
      <details className="fold">
        <summary>🧭 La boussole, trier avant de réfléchir</summary>
        <div className="compass">
          <div><h5 style={{ color: '#5fd6a4' }}>Ce qui compte</h5>{COMPASS.yes.map(x => <p key={x}>• {x}</p>)}</div>
          <div><h5 style={{ color: '#ff6b70' }}>Ce qui ne compte pas</h5>{COMPASS.no.map(x => <p key={x} className="muted">• {x}</p>)}</div>
        </div>
        <p className="compass-q">{COMPASS.q}</p>
      </details>
      <details className="fold">
        <summary>∞ L’algorithme, la boucle de base</summary>
        <ol className="algo">
          {ALGO.map((a, i) => <li key={i}><span className="mono" style={{ color: PILLARS[a.p].color }}>{String(i + 1).padStart(2, '0')}</span>{a.t}</li>)}
          <li><span className="mono" style={{ color: PILLARS.presence.color }}>∞</span><b>Ne jamais abandonner sa liberté : répéter.</b></li>
        </ol>
        <p className="muted small">La règle de fond : à chaque étape, reste dans le maintenant.</p>
      </details>
      <details className="fold">
        <summary>📚 Tous les réflexes ({REFLEXES.length})</summary>
        <div className="rx-list">{REFLEXES.map(r => <ReflexCard key={r.code} r={r} />)}</div>
      </details>
      </>}

      </>}
      {open && <Portal><div className="modal-back" onClick={() => setOpen(null)}><div className="modal" onClick={e => e.stopPropagation()}><MasterSheet m={open} onClose={() => setOpen(null)} /></div></div></Portal>}
    </div>
  );
}
