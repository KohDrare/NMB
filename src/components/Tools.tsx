import { useEffect, useRef, useState } from 'react';
import type { Quest, State } from '../lib/types';
import type { Computed } from '../lib/game';
import { isDone, questsForDay } from '../lib/game';
import { buzz } from '../lib/store';
import { cancelOnce, scheduleOnce } from '../lib/notify';

/* =====================================================================
   Outils de Rise : Pomodoro, Surfer l'envie, Respiration, Juste 2 minutes.
   Les minuteurs gardent leur heure de fin : ils continuent si tu changes de page
   ou fermes l'app, et une notification arrive à la fin (si elles sont activées).
   ===================================================================== */

type Update = (fn: (s: State) => State) => void;
type T = { end: number; left: number; running: boolean; phase: string; total: number };
const load = (k: string): T | null => { try { return JSON.parse(localStorage.getItem('nmb.tool.' + k) || 'null'); } catch { return null; } };
const save = (k: string, t: T | null) => { try { if (t) localStorage.setItem('nmb.tool.' + k, JSON.stringify(t)); else localStorage.removeItem('nmb.tool.' + k); } catch { /* */ } };
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, '0')}`;
const stat = (k: string) => { try { return JSON.parse(localStorage.getItem('nmb.toolstat.' + k) || '{}'); } catch { return {}; } };
const bump = (k: string, day: string, by = 1) => { const s = stat(k); s[day] = (s[day] || 0) + by; s.total = (s.total || 0) + by; try { localStorage.setItem('nmb.toolstat.' + k, JSON.stringify(s)); } catch { /* */ } return s; };

/** Minuteur qui survit aux changements de page (heure de fin enregistrée). */
function useTimer(key: string, onEnd: (phase: string) => void) {
  const [t, setT] = useState<T | null>(() => load(key));
  const [, tick] = useState(0);
  const endRef = useRef(onEnd); endRef.current = onEnd;
  useEffect(() => {
    if (!t?.running) return;
    const id = setInterval(() => {
      if (Date.now() >= t.end) { const ph = t.phase; setT(null); save(key, null); endRef.current(ph); }
      else tick(x => x + 1);
    }, 250);
    return () => clearInterval(id);
  }, [t, key]);
  const left = t ? (t.running ? Math.max(0, (t.end - Date.now()) / 1000) : t.left) : 0;
  const start = (sec: number, phase: string, note?: string) => {
    const n: T = { end: Date.now() + sec * 1000, left: sec, running: true, phase, total: sec };
    setT(n); save(key, n); buzz(10);
    if (note) scheduleOnce(key, n.end, note);
  };
  const pause = () => { if (!t) return; const n = { ...t, running: false, left }; setT(n); save(key, n); cancelOnce(key); buzz(6); };
  const resume = (note?: string) => { if (!t) return; const n = { ...t, running: true, end: Date.now() + t.left * 1000 }; setT(n); save(key, n); if (note) scheduleOnce(key, n.end, note); buzz(6); };
  const stop = () => { setT(null); save(key, null); cancelOnce(key); };
  return { t, left, start, pause, resume, stop };
}

function Ring({ p, children, big }: { p: number; children: React.ReactNode; big?: boolean }) {
  const r = 46, C = 2 * Math.PI * r;
  return (
    <div className={`tl-ring ${big ? 'big' : ''}`}>
      <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r={r} className="bg" /><circle cx="50" cy="50" r={r} className="fg" style={{ strokeDasharray: `${C * Math.max(0, Math.min(1, p))} ${C}` }} /></svg>
      <div className="tl-ring-in">{children}</div>
    </div>
  );
}

/* ---------------- Pomodoro ---------------- */
const MODES = [{ k: '25', w: 25, b: 5, l: '25 / 5' }, { k: '50', w: 50, b: 10, l: '50 / 10' }, { k: '90', w: 90, b: 20, l: '90 / 20' }];
const FOCUS_KEYS = ['deepwork', 'etudier', 'lecture', 'creer', 'curiosite', 'journal'];
export function Pomodoro({ state, c, update }: { state: State; c: Computed; update: Update }) {
  const [mode, setMode] = useState(() => localStorage.getItem('nmb.pomoMode') || '25');
  const m = MODES.find(x => x.k === mode) || MODES[0];
  const [done, setDone] = useState(() => stat('pomo')[c.today] || 0);
  const [msg, setMsg] = useState('');
  const tm = useTimer('pomo', ph => {
    buzz([60, 80, 60, 80, 120]);
    if (ph === 'work') { const s = bump('pomo', c.today); setDone(s[c.today]); bump('pomomin', c.today, m.w); setMsg(`Session terminée. Pause de ${m.b} min.`); tm.start(m.b * 60, 'break', '☕ Pause finie, on reprend'); }
    else setMsg('Pause terminée. Prêt pour la suivante ?');
  });
  const working = tm.t?.phase === 'work', onBreak = tm.t?.phase === 'break';
  const total = tm.t?.total || m.w * 60;
  const focusQ = questsForDay(state, c.today).find(q => q.libKey && FOCUS_KEYS.includes(q.libKey) && !isDone(q, state.log[c.today]?.[q.id]));
  const validate = (q: Quest) => { update(s => ({ ...s, log: { ...s.log, [c.today]: { ...(s.log[c.today] || {}), [q.id]: q.kind === 'count' ? (q.target || 1) : 1 } } })); buzz([15, 30, 15]); setMsg(`« ${q.name} » validée ✓`); };
  return (
    <div className="tool">
      <div className="seg three tl-seg">{MODES.map(x => <button key={x.k} className={mode === x.k ? 'on' : ''} disabled={!!tm.t} onClick={() => { setMode(x.k); localStorage.setItem('nmb.pomoMode', x.k); }}>{x.l}</button>)}</div>
      <Ring p={tm.t ? 1 - tm.left / total : 0} big>
        <small className="tl-ph">{working ? 'Focus' : onBreak ? 'Pause' : 'Prêt'}</small>
        <b className="tl-time">{mmss(tm.t ? tm.left : m.w * 60)}</b>
        <small className="tl-sub">{done} session{done > 1 ? 's' : ''} aujourd’hui</small>
      </Ring>
      <div className="tl-btns">
        {!tm.t && <button className="btn primary" onClick={() => { setMsg(''); tm.start(m.w * 60, 'work', '⏱ Session terminée, prends ta pause'); }}>Lancer {m.w} min</button>}
        {tm.t?.running && <button className="btn" onClick={tm.pause}>Pause</button>}
        {tm.t && !tm.t.running && <button className="btn primary" onClick={() => tm.resume(working ? '⏱ Session terminée, prends ta pause' : '☕ Pause finie, on reprend')}>Reprendre</button>}
        {tm.t && <button className="btn ghost" onClick={() => { tm.stop(); setMsg(''); }}>{onBreak ? 'Passer la pause' : 'Arrêter'}</button>}
      </div>
      {msg && <p className="tl-msg">{msg}</p>}
      {done > 0 && focusQ && <button className="btn ghost tl-val" onClick={() => validate(focusQ)}>✓ Valider « {focusQ.name} »</button>}
      <ul className="tl-tips">
        <li>Une seule tâche par session. Téléphone hors de vue.</li>
        <li>Une idée qui vient ? Note-la, reviens-y à la pause.</li>
        <li>Toutes les 4 sessions, prends une vraie pause de 20 à 30 min.</li>
      </ul>
    </div>
  );
}

/* ---------------- Surfer l'envie ---------------- */
const URGES = ['Tabac / vape', 'Téléphone', 'Sucre', 'Alcool', 'Autre'];
const WAVE: [number, string][] = [
  [0, 'Remarque l’envie. Où est-elle dans ton corps ? Gorge, mains, ventre ?'],
  [.15, 'Respire lentement. Tu n’as rien à faire, juste regarder la vague monter.'],
  [.35, 'C’est le sommet. C’est le moment le plus dur, et il ne dure pas.'],
  [.55, 'Elle redescend déjà. Note la différence avec le début.'],
  [.8, 'Presque fini. Tu es en train de prouver que tu choisis.'],
];
export function UrgeSurf({ c }: { c: Computed }) {
  const [what, setWhat] = useState(URGES[0]);
  const [won, setWon] = useState(() => stat('urge').total || 0);
  const [msg, setMsg] = useState('');
  const tm = useTimer('urge', () => { buzz([40, 60, 40, 60, 120]); const s = bump('urge', c.today); setWon(s.total); setMsg('La vague est passée. Envie surmontée 🌊'); });
  const total = 20 * 60, p = tm.t ? 1 - tm.left / total : 0;
  const tip = [...WAVE].reverse().find(([at]) => p >= at)![1];
  const h = Math.sin(Math.PI * Math.min(1, p / .9)) ;   // la vague monte puis redescend
  return (
    <div className="tool">
      {!tm.t && <div className="chips tl-chips">{URGES.map(u => <button key={u} className={`chip ${what === u ? 'on' : ''}`} onClick={() => setWhat(u)}>{u}</button>)}</div>}
      <div className="tl-wave" style={{ ['--h' as string]: String(tm.t ? .12 + h * .7 : .12) }}>
        <div className="tl-wave-w" /><div className="tl-wave-w b" />
        <div className="tl-wave-t"><b>{mmss(tm.t ? tm.left : total)}</b><small>{tm.t ? what : 'Une envie dure rarement plus de 20 à 30 min'}</small></div>
      </div>
      {tm.t ? <p className="tl-guide">{tip}</p> : <p className="tl-guide">Quand l’envie arrive, lance la vague. Tu ne te bats pas contre elle : tu la regardes monter, puis redescendre.</p>}
      <div className="tl-btns">
        {!tm.t ? <button className="btn primary" onClick={() => { setMsg(''); tm.start(total, 'urge', '🌊 La vague est passée. Bien joué'); }}>Surfer l’envie (20 min)</button>
          : <button className="btn ghost" onClick={() => { tm.stop(); setMsg('Pas grave. La prochaine fois, tiens 2 minutes de plus.'); }}>J’arrête</button>}
      </div>
      {msg && <p className="tl-msg">{msg}</p>}
      <p className="tl-count">🌊 {won} envie{won > 1 ? 's' : ''} surmontée{won > 1 ? 's' : ''}</p>
    </div>
  );
}

/* ---------------- Respiration ---------------- */
const BREATHS = [
  { k: 'box', l: 'Carré 4-4-4-4', d: 'Calme et concentration (utilisée par les Navy SEALs).', steps: [['Inspire', 4], ['Bloque', 4], ['Expire', 4], ['Bloque', 4]] as [string, number][] },
  { k: '478', l: '4-7-8', d: 'Pour s’endormir ou redescendre après un stress.', steps: [['Inspire', 4], ['Bloque', 7], ['Expire', 8]] as [string, number][] },
  { k: 'sigh', l: 'Double soupir', d: 'Le plus rapide pour se calmer : 2 inspirations par le nez, une longue expiration.', steps: [['Inspire', 2], ['Encore un peu', 1], ['Expire lentement', 6]] as [string, number][] },
];
export function Breath() {
  const [k, setK] = useState('box');
  const b = BREATHS.find(x => x.k === k)!;
  const [on, setOn] = useState(false);
  const [t0, setT0] = useState(0);
  const [, tick] = useState(0);
  useEffect(() => { if (!on) return; const id = setInterval(() => tick(x => x + 1), 100); return () => clearInterval(id); }, [on]);
  const cyc = b.steps.reduce((a, s) => a + s[1], 0);
  const el = on ? (Date.now() - t0) / 1000 : 0;
  const rounds = Math.floor(el / cyc);
  let r = el % cyc, i = 0; while (i < b.steps.length - 1 && r >= b.steps[i][1]) { r -= b.steps[i][1]; i++; }
  const [lab, len] = b.steps[i];
  const f = r / len;
  const scale = !on ? .55 : /Inspire|Encore/.test(lab) ? (lab === 'Encore un peu' ? .9 + f * .1 : .55 + f * .35) : lab.startsWith('Expire') ? 1 - f * .45 : (i > 0 && b.steps[i - 1][0].startsWith('Expire') ? .55 : 1);
  const lastStep = useRef(-1);
  useEffect(() => { if (on && i !== lastStep.current) { lastStep.current = i; buzz(8); } }, [on, i]);
  return (
    <div className="tool">
      <div className="chips tl-chips">{BREATHS.map(x => <button key={x.k} className={`chip ${k === x.k ? 'on' : ''}`} onClick={() => { setK(x.k); setOn(false); }}>{x.l}</button>)}</div>
      <p className="tl-guide">{b.d}</p>
      <div className="tl-breath"><div className="tl-orb" style={{ transform: `scale(${scale})` }} /><div className="tl-breath-t"><b>{on ? lab : 'Prêt'}</b>{on && <small>{Math.ceil(len - r)}</small>}</div></div>
      <div className="tl-btns">{!on ? <button className="btn primary" onClick={() => { setT0(Date.now()); setOn(true); lastStep.current = -1; }}>Commencer</button> : <button className="btn ghost" onClick={() => setOn(false)}>Arrêter ({rounds} cycle{rounds > 1 ? 's' : ''})</button>}</div>
    </div>
  );
}

/* ---------------- Juste 2 minutes ---------------- */
const STARTS = [
  { k: 'start', l: 'Juste 2 minutes', s: 120, d: 'Pas envie ? Promets-toi seulement 2 minutes. Le plus dur, c’est de commencer : souvent, tu continueras.', end: '✓ 2 minutes faites. Tu continues ?' },
  { k: 'cold', l: 'Douche froide', s: 60, d: 'Finis ta douche à l’eau froide. Respire lentement par le nez, ça passe après 20 secondes.', end: '🧊 Douche froide réussie' },
  { k: 'walk', l: 'Marche 10 min', s: 600, d: 'Sors marcher, sans téléphone si possible. Idéal après un repas ou quand tu bloques.', end: '🚶 10 minutes de marche, bien joué' },
  { k: 'tidy', l: 'Rangement 5 min', s: 300, d: 'Range ce que tu peux en 5 minutes. Un espace clair, une tête plus claire.', end: '🧹 5 minutes de rangement faites' },
];
export function Starter({ c }: { c: Computed }) {
  const [k, setK] = useState('start');
  const s = STARTS.find(x => x.k === k)!;
  const [msg, setMsg] = useState('');
  const tm = useTimer('start', () => { buzz([40, 60, 40, 60, 120]); bump('start', c.today); setMsg(STARTS.find(x => x.k === k)!.end); });
  const total = tm.t?.total || s.s;
  return (
    <div className="tool">
      {!tm.t && <div className="chips tl-chips">{STARTS.map(x => <button key={x.k} className={`chip ${k === x.k ? 'on' : ''}`} onClick={() => { setK(x.k); setMsg(''); }}>{x.l}</button>)}</div>}
      <p className="tl-guide">{s.d}</p>
      <Ring p={tm.t ? 1 - tm.left / total : 0} big><b className="tl-time">{mmss(tm.t ? tm.left : s.s)}</b><small className="tl-sub">{s.l}</small></Ring>
      <div className="tl-btns">
        {!tm.t && <button className="btn primary" onClick={() => { setMsg(''); tm.start(s.s, k, s.end); }}>C’est parti</button>}
        {tm.t?.running && <button className="btn" onClick={tm.pause}>Pause</button>}
        {tm.t && !tm.t.running && <button className="btn primary" onClick={() => tm.resume(s.end)}>Reprendre</button>}
        {tm.t && <button className="btn ghost" onClick={() => { tm.stop(); setMsg(''); }}>Arrêter</button>}
      </div>
      {msg && <p className="tl-msg">{msg}</p>}
    </div>
  );
}
