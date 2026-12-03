import { useEffect, useMemo, useRef, useState } from 'react';
import type { ArcBubble, ArcSpace as Space, State, StatKey } from '../lib/types';
import type { Computed } from '../lib/game';
import { RANK_XP, STATS, STAT_KEYS, isDone, questsForDay } from '../lib/game';
import { addDays, diffDays, fromKey, toKey } from '../lib/dates';
import { buzz, uid } from '../lib/store';
import { createPortal } from 'react-dom';
import { Chip, Modal } from './ui';
import { AttributesPanel } from '../screens/Status';
import { QuestHeat } from './QuestHeat';

/* =====================================================================
   Page Arc : l'adaptation mobile de « Spring Fucking Arc ».
   Une période de ta vie, ses domaines en bulles qu'on lance du doigt,
   et le temps qui passe en points (passé plein, aujourd'hui qui pulse).
   ===================================================================== */

type Pal = { bg0: string; bg1: string; bg2: string; main: string; mainSoft: string; light: string; highlight: string };
export const ARC_PALETTES: Record<string, Pal & { label: string }> = {
  mauve:  { label: 'Mauve',  bg0: '#0a0618', bg1: '#1a0f35', bg2: '#2a1856', main: '#b58bff', mainSoft: '#8b6dcc', light: '#d4b5ff', highlight: '#e89fff' },
  bleu:   { label: 'Bleu',   bg0: '#04081a', bg1: '#0e1b3d', bg2: '#173066', main: '#5a8bff', mainSoft: '#3f6ad4', light: '#a8c4ff', highlight: '#7eb4ff' },
  rose:   { label: 'Rose',   bg0: '#160510', bg1: '#36092a', bg2: '#5d1247', main: '#ff6fbf', mainSoft: '#cc4d97', light: '#ffb3d8', highlight: '#ff8acc' },
  vert:   { label: 'Vert',   bg0: '#03150a', bg1: '#0a3320', bg2: '#155a3a', main: '#3ed985', mainSoft: '#2ea366', light: '#9ef0c2', highlight: '#5fe89c' },
  rouge:  { label: 'Rouge',  bg0: '#180404', bg1: '#3a0a0a', bg2: '#601515', main: '#ff5550', mainSoft: '#cc3a35', light: '#ffaaa6', highlight: '#ff7a76' },
  orange: { label: 'Orange', bg0: '#180c02', bg1: '#3a1d05', bg2: '#5e3210', main: '#ff9b3d', mainSoft: '#cc7a25', light: '#ffc78d', highlight: '#ffb35f' },
  or:     { label: 'Or',     bg0: '#15110a', bg1: '#332915', bg2: '#594724', main: '#ffd24a', mainSoft: '#caa42f', light: '#ffe898', highlight: '#ffdf6f' },
};

/* ---- couleurs ---- */
const rgb = (hex: string) => { const h = hex.replace('#', ''); return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) }; };
const toHex = (r: number, g: number, b: number) => '#' + [r, g, b].map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const lighten = (hex: string, a: number) => { const c = rgb(hex); return toHex(c.r + (255 - c.r) * a, c.g + (255 - c.g) * a, c.b + (255 - c.b) * a); };
const darken = (hex: string, a: number) => { const c = rgb(hex); return toHex(c.r * (1 - a), c.g * (1 - a), c.b * (1 - a)); };
function normColor(css: string): string {
  try { const x = document.createElement('canvas').getContext('2d')!; x.fillStyle = '#000'; x.fillStyle = css.trim(); return x.fillStyle.startsWith('#') ? x.fillStyle : '#4cc9ff'; } catch { return '#4cc9ff'; }
}
/** La palette « couleur de l'app » se calcule depuis l'accent du thème NMB. */
function appPalette(): Pal {
  const cs = getComputedStyle(document.documentElement);
  const a = normColor(cs.getPropertyValue('--accent') || '#4cc9ff');
  const a2 = normColor(cs.getPropertyValue('--accent2') || a);
  return { bg0: darken(a, .93), bg1: darken(a, .82), bg2: darken(a, .68), main: a, mainSoft: darken(a, .25), light: lighten(a, .45), highlight: a2 };
}
const paletteOf = (k: string): Pal => ARC_PALETTES[k] || appPalette();

/* ---- valeurs par défaut : 5 bulles reliées à tes attributs, dates calées sur ton arc NMB ---- */
const DEFAULT_STATS: StatKey[] = STAT_KEYS;
const defaultBubbles = (): ArcBubble[] => DEFAULT_STATS.map(k => ({ id: uid(), label: '', notes: '', importance: 'mid' as const, stat: k }));
export function defaultSpace(state: State): Space {
  return {
    title: 'Mon fucking ARC', above: '', below: '',
    start: state.arc.start, end: addDays(state.arc.start, state.arc.length),
    palette: 'app', bubbles: defaultBubbles(),
  };
}

/* ---- reprise du site Spring Fucking Arc (même domaine kohdrare.github.io = même stockage) ---- */
function readOldSite(): Partial<Space> | null {
  try {
    const rawB = localStorage.getItem('sfa_bubbles_v1'), rawS = localStorage.getItem('sfa_settings_v1');
    if (!rawB && !rawS) return null;
    const out: Partial<Space> = {};
    if (rawB) {
      const b = JSON.parse(rawB);
      if (Array.isArray(b)) out.bubbles = b.slice(0, 8).map((x: { id?: string; label?: string; notes?: string; importance?: string }) => ({
        id: x.id || uid(), label: x.label || '', notes: x.notes || '', importance: (['low', 'mid', 'high'].includes(x.importance || '') ? x.importance : 'mid') as ArcBubble['importance'],
      }));
    }
    if (rawS) {
      const s = JSON.parse(rawS);
      if (s.title !== undefined) out.title = s.title;
      if (s.preTitle !== undefined) out.above = s.preTitle;
      if (s.subTitle !== undefined) out.below = s.subTitle;
      if (s.startDate) out.start = s.startDate;
      if (s.endDate) out.end = s.endDate;
      if (s.theme && ARC_PALETTES[s.theme]) out.palette = s.theme;
    }
    return out;
  } catch { return null; }
}

/* Titre : le(s) mot(s) du milieu en italique couleur, le dernier en capitales (comme sur le site). */
function Title({ text }: { text: string }) {
  const w = text.trim().split(/\s+/).filter(Boolean);
  if (!w.length) return null;
  if (w.length === 1) return <h1 className="as-title">{w[0]}</h1>;
  if (w.length === 2) return <h1 className="as-title">{w[0]} <em>{w[1]}</em></h1>;
  return <h1 className="as-title">{w[0]} <em>{w.slice(1, -1).join(' ')}</em> <b>{w[w.length - 1].toUpperCase()}</b></h1>;
}

const MONTHS_S = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const MONTHS_L = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const DAYS_S = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const fmt = (k: string) => { const d = fromKey(k); return `${DAYS_S[d.getDay()]} ${d.getDate()} ${MONTHS_S[d.getMonth()]} ${d.getFullYear()}`; };
const IMP_SCALE = { low: 0.8, mid: 1, high: 1.22 } as const;

/** XP gagnée par attribut et quêtes tenues, sur la période de l'arc (jusqu'à aujourd'hui). */
function arcGains(state: State, start: string, end: string, today: string) {
  const xp = {} as Record<StatKey, number>, done = {} as Record<StatKey, number>;
  for (const k of STAT_KEYS) { xp[k] = 0; done[k] = 0; }
  const from = start > state.arc.start ? start : state.arc.start;
  const last = addDays(end, -1) < today ? addDays(end, -1) : today;
  for (let d = from; d <= last; d = addDays(d, 1)) {
    const log = state.log[d]; if (!log) continue;
    for (const q of questsForDay(state, d)) if (isDone(q, log[q.id])) { xp[q.stat] += RANK_XP[q.rank]; done[q.stat]++; }
  }
  return { xp, done };
}

export function ArcSpace({ state, c, update }: { state: State; c: Computed; update: (fn: (s: State) => State) => void }) {
  const fallback = useMemo(() => defaultSpace(state), [state.arc.start, state.arc.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const sp: Space = state.space || fallback;
  const set = (patch: Partial<Space>) => update(s => ({ ...s, space: { ...(s.space || fallback), ...patch } }));
  const pal = useMemo(() => paletteOf(sp.palette), [sp.palette, state.theme]);
  const old = useMemo(() => (state.space ? null : readOldSite()), [state.space]);
  /* ancien défaut à 5 bulles jamais modifiées → on ajoute la 6e (Confiance) */
  useEffect(() => {
    const bs = state.space?.bubbles;
    if (bs && bs.length === 5 && bs.every(b => b.stat && !b.label && !b.notes) && !bs.some(b => b.stat === 'confiance'))
      update(s => s.space ? { ...s, space: { ...s.space, bubbles: [...s.space.bubbles, { id: uid(), label: '', notes: '', importance: 'mid', stat: 'confiance' }] } } : s);
  }, [state.space?.bubbles]); // eslint-disable-line react-hooks/exhaustive-deps

  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  const today = toKey(now);

  /* progression (fin exclue, jour 1 = jour de départ) */
  const total = Math.max(1, diffDays(sp.start, sp.end));
  const done = Math.max(0, Math.min(total, diffDays(sp.start, today)));
  const frac = (now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()) / 86400;
  const pct = Math.max(0, Math.min(100, ((diffDays(sp.start, today) + frac) / total) * 100));
  const dayN = Math.max(1, Math.min(total, done + 1));
  const left = total - done;
  const started = today >= sp.start;

  /* ce que tu as fait pendant l'arc → taille des bulles */
  const gains = useMemo(() => arcGains(state, sp.start, sp.end, today), [state.log, state.quests, sp.start, sp.end, today]); // eslint-disable-line react-hooks/exhaustive-deps
  const maxXp = Math.max(1, ...sp.bubbles.map(b => (b.stat ? gains.xp[b.stat] : 0)));
  const view: BView[] = sp.bubbles.map((b, i) => {
    const xp = b.stat ? gains.xp[b.stat] : 0;
    const grow = b.stat ? 0.72 + 0.58 * Math.sqrt(xp / maxXp) : IMP_SCALE[b.importance];
    const cols = [pal.highlight, pal.main, pal.light, pal.mainSoft];
    return { id: b.id, label: b.label.trim() || (b.stat ? STATS[b.stat].label : ''), sub: b.stat ? `${STATS[b.stat].icon} +${xp} XP` : '', grow, color: b.stat ? STATS[b.stat].color : cols[i % 4] };
  });

  const [open, setOpen] = useState<string | null>(null);
  const [settings, setSettings] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const saveBubble = (b: ArcBubble) => update(s => {
    const cur = s.space || fallback;
    return { ...s, space: { ...cur, bubbles: cur.bubbles.map(x => x.id === b.id ? b : x) } };
  });

  /* repères de mois pour la barre de progression */
  const marks = useMemo(() => {
    const out: { at: number; label: string }[] = [];
    const s = fromKey(sp.start), e = fromKey(sp.end);
    const d = new Date(s.getFullYear(), s.getMonth() + 1, 1, 12);
    while (d < e) { const k = toKey(d); out.push({ at: diffDays(sp.start, k) / total * 100, label: MONTHS_L[d.getMonth()] }); d.setMonth(d.getMonth() + 1); }
    return out;
  }, [sp.start, sp.end, total]);

  const why = state.profile.why?.trim();
  const styleVars = { ['--as-bg0' as string]: pal.bg0, ['--as-bg1' as string]: pal.bg1, ['--as-bg2' as string]: pal.bg2, ['--as-main' as string]: pal.main, ['--as-light' as string]: pal.light, ['--as-hi' as string]: pal.highlight };

  return (
    <div className="as" style={styleVars}>
      <div className="as-sky" aria-hidden><Stars pal={pal} /></div>

      <div className="as-top">
        <span className="as-brand">◈ Mon arc</span>
        <span className="as-clock">DAY <b>{String(started ? dayN : 0).padStart(3, '0')}</b> · {String(now.getHours()).padStart(2, '0')}:{String(now.getMinutes()).padStart(2, '0')}:{String(now.getSeconds()).padStart(2, '0')}</span>
      </div>

      {old && (
        <div className="as-import">
          <span>On a retrouvé ton <b>Spring Fucking Arc</b> sur cet appareil.</span>
          <button className="btn primary" onClick={() => { set({ ...fallback, ...old }); buzz(12); }}>Reprendre mes bulles et mes dates</button>
        </div>
      )}

      <div className="as-head">
        {sp.above && <p className="as-above">{sp.above}</p>}
        <Title text={sp.title} />
        {sp.below && <p className="as-below">{sp.below}</p>}
        {why && <p className="as-why">« {why} »</p>}
      </div>

      <Bubbles bubbles={view} onTap={id => { setConfirmDel(false); setOpen(id); }} />

      {/* ---- progression ---- */}
      <div className="as-prog">
        <div className="as-prog-h"><span>Progression de l’arc</span><b>{pct.toFixed(1)} %</b><span>{done} / {total} jours</span></div>
        <div className="as-bar"><i style={{ width: `${pct}%` }} /><span className="as-knob" style={{ left: `${pct}%` }} />{marks.map(m => <u key={m.label + m.at} style={{ left: `${m.at}%` }} />)}</div>
        <div className="as-prog-f"><span>{fromKey(sp.start).getDate()} {MONTHS_S[fromKey(sp.start).getMonth()]} · départ</span><span>{left > 0 ? `${left} jours avant la fin` : 'Arc terminé'}</span><span>{fromKey(sp.end).getDate()} {MONTHS_S[fromKey(sp.end).getMonth()]} · fin</span></div>
      </div>

      <div className="as-actions">
        {sp.bubbles.length < 8 && <button className="btn ghost" onClick={() => { const b: ArcBubble = { id: uid(), label: '', notes: '', importance: 'mid', stat: STAT_KEYS.find(k => !sp.bubbles.some(x => x.stat === k)) }; set({ bubbles: [...sp.bubbles, b] }); setOpen(b.id); buzz(8); }}>＋ Bulle</button>}
        <button className="btn ghost" onClick={() => { setConfirmReset(false); setSettings(true); }}>⚙︎ Personnaliser</button>
      </div>

      <div className="as-attrs"><AttributesPanel c={c} /></div>
      <div className="as-attrs as-qh"><QuestHeat state={state} c={c} panel /></div>

      {/* ---- une bulle : son nom, son attribut, ton pourquoi, ce que tu as fait ---- */}
      {open && (() => {
        const b = sp.bubbles.find(x => x.id === open); if (!b) return null;
        const i = sp.bubbles.indexOf(b);
        const feed = b.stat ? state.quests.filter(q => !q.archived && q.stat === b.stat) : [];
        return createPortal(
          <Modal open onClose={() => setOpen(null)} title={`[ ${String(i + 1).padStart(2, '0')} ] — DOMAINE`}>
            {b.stat && (
              <div className="as-stat" style={{ ['--sc' as string]: STATS[b.stat].color }}>
                <span className="as-stat-ic">{STATS[b.stat].icon}</span>
                <div><b>+{gains.xp[b.stat]} XP</b><small>{gains.done[b.stat]} quête{gains.done[b.stat] > 1 ? 's' : ''} tenue{gains.done[b.stat] > 1 ? 's' : ''} en {STATS[b.stat].label} pendant cet arc</small></div>
              </div>
            )}
            <label className="field"><span>Nom du domaine</span><input value={b.label} placeholder={b.stat ? STATS[b.stat].label : 'ex : Corps, Études, Projet NMB…'} onChange={e => saveBubble({ ...b, label: e.target.value })} /></label>
            <label className="field"><span>Pourquoi c’est important pour moi</span><textarea rows={4} value={b.notes} placeholder="Ce que je veux devenir dans ce domaine à la fin de cet arc…" onChange={e => saveBubble({ ...b, notes: e.target.value })} /></label>
            <div className="field"><span>Relié à l’attribut</span>
              <div className="chips">
                {STAT_KEYS.map(k => <Chip key={k} active={b.stat === k} color={STATS[k].color} onClick={() => saveBubble({ ...b, stat: k })}>{STATS[k].icon} {STATS[k].label}</Chip>)}
                <Chip active={!b.stat} onClick={() => saveBubble({ ...b, stat: undefined })}>Aucun</Chip>
              </div>
            </div>
            {!b.stat && (
              <div className="field"><span>Taille</span>
                <div className="seg three">{(['low', 'mid', 'high'] as const).map(k => <button key={k} className={b.importance === k ? 'on' : ''} onClick={() => saveBubble({ ...b, importance: k })}>{k === 'low' ? 'Petite' : k === 'mid' ? 'Moyenne' : 'Grande'}</button>)}</div>
              </div>
            )}
            {feed.length > 0 && (
              <div className="field"><span>Les quêtes qui la font grossir</span>
                <div className="as-feed">{feed.map(q => <span key={q.id}>{q.icon} {q.name}</span>)}</div>
              </div>
            )}
            {b.stat && feed.length === 0 && <p className="muted small">Aucune quête active en {STATS[b.stat].label} : ajoutes-en une dans l’onglet Quêtes pour faire grossir cette bulle.</p>}
            <div className="modal-actions">
              <button className="btn ghost danger" onClick={() => { if (!confirmDel) { setConfirmDel(true); setTimeout(() => setConfirmDel(false), 2500); return; } set({ bubbles: sp.bubbles.filter(x => x.id !== b.id) }); setOpen(null); }}>{confirmDel ? 'Confirmer ?' : 'Supprimer'}</button>
              <button className="btn primary" onClick={() => setOpen(null)}>OK</button>
            </div>
          </Modal>, document.body);
      })()}

      {/* ---- réglages de l'arc ---- */}
      {settings && createPortal(
        <Modal open onClose={() => setSettings(false)} title="MON ARC">
          <label className="field"><span>Titre (le mot du milieu est mis en avant)</span><input value={sp.title} onChange={e => set({ title: e.target.value })} placeholder="Spring fucking ARC" /></label>
          <label className="field"><span>Texte au-dessus du titre</span><input value={sp.above} onChange={e => set({ above: e.target.value })} /></label>
          <label className="field"><span>Texte en dessous du titre</span><input value={sp.below} onChange={e => set({ below: e.target.value })} /></label>
          <div className="row2">
            <label className="field mini"><span>Début</span><input type="date" value={sp.start} onChange={e => e.target.value && set({ start: e.target.value })} /></label>
            <label className="field mini"><span>Fin</span><input type="date" value={sp.end} onChange={e => e.target.value && e.target.value > sp.start && set({ end: e.target.value })} /></label>
          </div>
          <button className="link-btn" onClick={() => set({ start: state.arc.start, end: addDays(state.arc.start, state.arc.length) })}>↺ Caler sur mon arc NMB ({state.arc.length} jours)</button>
          <div className="field" style={{ marginTop: 14 }}><span>Couleur du ciel</span>
            <div className="as-swatches">
              <button className={`as-sw ${sp.palette === 'app' ? 'on' : ''}`} onClick={() => set({ palette: 'app' })}><i style={{ background: appPalette().main }} />Celle de l’app</button>
              {Object.entries(ARC_PALETTES).map(([k, p]) => <button key={k} className={`as-sw ${sp.palette === k ? 'on' : ''}`} onClick={() => set({ palette: k })}><i style={{ background: p.main }} />{p.label}</button>)}
            </div>
          </div>
          <button className="btn ghost" style={{ width: '100%' }} onClick={() => set({ bubbles: defaultBubbles() })}>Remettre les 6 bulles de base (mes attributs)</button>
          <div className="modal-actions">
            <button className="btn ghost danger" onClick={() => { if (!confirmReset) { setConfirmReset(true); setTimeout(() => setConfirmReset(false), 2500); return; } update(s => ({ ...s, space: defaultSpace(s) })); setSettings(false); }}>{confirmReset ? 'Tout effacer ?' : 'Réinitialiser'}</button>
            <button className="btn primary" onClick={() => setSettings(false)}>OK</button>
          </div>
        </Modal>, document.body)}
    </div>
  );
}

/* =================== Ciel étoilé (fond) =================== */
function Stars({ pal }: { pal: Pal }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const ctx = cv.getContext('2d')!; const dpr = Math.min(2, devicePixelRatio || 1);
    let raf = 0, stars: { x: number; y: number; r: number; p: number; s: number }[] = [];
    const size = () => { const r = cv.getBoundingClientRect(); cv.width = r.width * dpr; cv.height = r.height * dpr; stars = Array.from({ length: Math.round(r.width * r.height / 3500) }, () => ({ x: Math.random() * cv.width, y: Math.random() * cv.height, r: (Math.random() * 1.1 + .3) * dpr, p: Math.random() * 6.28, s: .5 + Math.random() * 1.5 })); };
    size();
    const ro = new ResizeObserver(size); ro.observe(cv);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const draw = (t: number) => {
      ctx.clearRect(0, 0, cv.width, cv.height);
      for (const s of stars) { ctx.globalAlpha = .25 + .55 * (reduce ? .6 : (Math.sin(t / 1000 * s.s + s.p) + 1) / 2); ctx.fillStyle = s.r > 1.2 * dpr ? pal.light : '#ffffff'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.28); ctx.fill(); }
      ctx.globalAlpha = 1;
      if (!reduce && !document.hidden) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(draw); };
    document.addEventListener('visibilitychange', vis);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', vis); };
  }, [pal]);
  return <canvas ref={ref} className="as-stars" aria-hidden />;
}

/* =================== Les bulles (physique au doigt) =================== */
type BView = { id: string; label: string; sub: string; grow: number; color: string };
type B = { id: string; label: string; sub: string; tag: string; color: string; x: number; y: number; hx: number; hy: number; vx: number; vy: number; r: number; base: number; drag: boolean; ox: number; oy: number; fp: number; fa: number; spawn: number; scale: number; wob: number; ph: number[]; sq: number; ang: number };

function Bubbles({ bubbles, onTap }: { bubbles: BView[]; onTap: (id: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const model = useRef<B[]>([]);
  const data = useRef(bubbles); data.current = bubbles;
  const tapRef = useRef(onTap); tapRef.current = onTap;
  const dims = useRef({ w: 300, h: 300, dpr: 1 });
  const sig = bubbles.map(b => `${b.id}|${b.label}|${b.sub}|${b.grow.toFixed(3)}|${b.color}`).join(';');

  /* (re)place les bulles quand la liste ou les tailles changent, en gardant leur position */
  const layout = () => {
    const { w, h } = dims.current, n = data.current.length;
    const m = Math.min(w, h);
    const base = m * ({ 1: .26, 2: .2, 3: .17, 4: .155, 5: .145, 6: .135, 7: .127, 8: .12 } as Record<number, number>)[n || 8];
    const prev = new Map(model.current.map(b => [b.id, b]));
    model.current = data.current.map((d, i) => {
      let hx = w / 2, hy = h / 2;
      if (n === 2) hx = w / 2 + (i ? 1 : -1) * m * .22;
      else if (n > 2) { const a = (i / n) * Math.PI * 2 - Math.PI / 2, dx = w * .34, dy = h * .34; hx = w / 2 + Math.cos(a) * dx; hy = h / 2 + Math.sin(a) * dy; }
      const p = prev.get(d.id);
      const r = Math.max(28, base) * d.grow;
      const common = { label: d.label, sub: d.sub, tag: String(i + 1).padStart(2, '0'), color: d.color, hx, hy, base: r };
      return p ? { ...p, ...common, vx: p.vx || .3, vy: p.vy || .3 }
        : { id: d.id, ...common, x: hx, y: hy, vx: 0, vy: 0, r, drag: false, ox: 0, oy: 0, fp: Math.random() * 6.28, fa: 1.5 + Math.random() * 2, spawn: 0, scale: 1, wob: .6, ph: [0, 1, 2, 3].map(() => Math.random() * 6.28), sq: 0, ang: 0 };
    });
  };

  useEffect(() => { layout(); }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const ctx = cv.getContext('2d')!;
    const font = (getComputedStyle(document.documentElement).getPropertyValue('--body') || 'system-ui').trim();
    const size = () => { const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); dims.current = { w: r.width, h: r.height, dpr }; cv.width = r.width * dpr; cv.height = r.height * dpr; layout(); };
    size();
    const ro = new ResizeObserver(size); ro.observe(cv);

    /* --- doigt / souris --- */
    let active: B | null = null, sx = 0, sy = 0, st = 0, mx = 0, my = 0;
    const pos = (cx: number, cy: number) => { const r = cv.getBoundingClientRect(); return { x: cx - r.left, y: cy - r.top }; };
    const hit = (x: number, y: number) => { for (let i = model.current.length - 1; i >= 0; i--) { const b = model.current[i]; if ((x - b.x) ** 2 + (y - b.y) ** 2 <= (b.r * 1.08) ** 2) return b; } return null; };
    const down = (cx: number, cy: number) => { const p = pos(cx, cy); const b = hit(p.x, p.y); if (!b) return false; active = b; b.drag = true; b.ox = b.x - p.x; b.oy = b.y - p.y; sx = mx = p.x; sy = my = p.y; st = performance.now(); return true; };
    const move = (cx: number, cy: number) => { if (!active) return; const p = pos(cx, cy); mx = p.x; my = p.y; };
    const up = () => {
      if (!active) return; const b = active; active = null; b.drag = false;
      const moved = Math.hypot(mx - sx, my - sy), dt = performance.now() - st;
      if (moved < 8 && dt < 450) { b.vx = b.vy = 0; b.wob += .9; buzz(8); tapRef.current(b.id); }
      else { b.vx = Math.max(-30, Math.min(30, b.vx)); b.vy = Math.max(-30, Math.min(30, b.vy)); b.wob += .5; }
    };
    const ts = (e: TouchEvent) => { const t = e.touches[0]; if (t && down(t.clientX, t.clientY)) e.preventDefault(); };
    const tm = (e: TouchEvent) => { if (!active) return; e.preventDefault(); const t = e.touches[0]; if (t) move(t.clientX, t.clientY); };
    const te = () => up();
    const md = (e: MouseEvent) => { if (down(e.clientX, e.clientY)) e.preventDefault(); };
    const mm = (e: MouseEvent) => move(e.clientX, e.clientY);
    cv.addEventListener('touchstart', ts, { passive: false });
    cv.addEventListener('touchmove', tm, { passive: false });
    cv.addEventListener('touchend', te); cv.addEventListener('touchcancel', te);
    cv.addEventListener('mousedown', md); window.addEventListener('mousemove', mm); window.addEventListener('mouseup', te);

    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const frame = () => {
      const { w, h, dpr } = dims.current, bs = model.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      const t = performance.now() / 1000;
      for (const b of bs) {
        b.spawn += (1 - b.spawn) * .14;
        b.r += (b.base - b.r) * .2;
        if (b.drag) { const tx = mx + b.ox, ty = my + b.oy; b.vx = tx - b.x; b.vy = ty - b.y; b.x = tx; b.y = ty; }
        else {
          /* comme dans l'eau : chaque bulle flotte doucement autour de sa place */
          const k = reduce ? 0 : 1;
          const tx = b.hx + k * Math.sin(t * .35 + b.ph[0]) * 9, ty = b.hy + k * Math.cos(t * .28 + b.ph[1]) * 11 - k * Math.sin(t * .9 + b.ph[2]) * 2;
          b.vx += (tx - b.x) * .0016; b.vy += (ty - b.y) * .0016;
          b.x += b.vx; b.y += b.vy; b.vx *= .955; b.vy *= .955;
          for (const o of bs) {
            if (o === b || o.drag) continue;
            const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy), min = b.r + o.r + 2;
            if (d < min && d > 0) {
              const push = (min - d) / min * .5; b.vx += dx / d * push; b.vy += dy / d * push; o.vx -= dx / d * push * .5; o.vy -= dy / d * push * .5;
              b.wob = Math.min(1.4, b.wob + push * .6); o.wob = Math.min(1.4, o.wob + push * .4);
            }
          }
        }
        const pad = 6, sp0 = Math.hypot(b.vx, b.vy);
        if (b.x - b.r < pad) { b.x = pad + b.r; b.vx = Math.abs(b.vx) * .6; b.wob += sp0 * .05; }
        if (b.x + b.r > w - pad) { b.x = w - pad - b.r; b.vx = -Math.abs(b.vx) * .6; b.wob += sp0 * .05; }
        if (b.y - b.r < pad) { b.y = pad + b.r; b.vy = Math.abs(b.vy) * .6; b.wob += sp0 * .05; }
        if (b.y + b.r > h - pad) { b.y = h - pad - b.r; b.vy = -Math.abs(b.vy) * .6; b.wob += sp0 * .05; }
        b.wob = Math.min(1.4, b.wob * .965);
        /* étirement dans le sens du mouvement */
        const spd = Math.hypot(b.vx, b.vy);
        b.sq += (Math.min(.2, spd * .018) - b.sq) * .25;
        if (spd > .3) b.ang = Math.atan2(b.vy, b.vx);
        b.scale += ((b.drag ? 1.05 : 1) - b.scale) * .2;
        if (!reduce) b.fp += .015;
        draw(ctx, b, font, reduce ? 0 : t);
      }
      if (!document.hidden) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(frame); };
    document.addEventListener('visibilitychange', vis);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', vis);
      cv.removeEventListener('touchstart', ts); cv.removeEventListener('touchmove', tm); cv.removeEventListener('touchend', te); cv.removeEventListener('touchcancel', te);
      cv.removeEventListener('mousedown', md); window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', te);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return <canvas ref={ref} className="as-canvas" aria-label="Tes domaines en bulles" />;
}

/* Une bulle d'eau en verre liquide : contour qui ondule, reflet, bord irisé. */
function bubblePath(ctx: CanvasRenderingContext2D, b: B, r: number, t: number) {
  const n = 56, amp = .012 + b.wob * .05;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const th = (i / n) * Math.PI * 2;
    const k = 1 + amp * (Math.sin(2 * th + t * 2.1 + b.ph[0]) * .55 + Math.sin(3 * th - t * 2.7 + b.ph[1]) * .3 + Math.sin(5 * th + t * 3.4 + b.ph[2]) * .15);
    const x = Math.cos(th) * r * k, y = Math.sin(th) * r * k;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

/* Thème Cahier : la bulle dessinée au crayon (double trait, hachures, écriture à la main) */
/* Game Boy : bulle en gros pixels, 4 tons de l'écran */
function pixelBubble(ctx: CanvasRenderingContext2D, b: B, r: number) {
  const cs = getComputedStyle(document.documentElement);
  const L = [0, 1, 2, 3].map(i => cs.getPropertyValue(`--l${i}`).trim() || ['#0f380f', '#306230', '#8bac0f', '#9bbc0f'][i]);
  const px = Math.max(4, Math.round(r / 9)), n = Math.ceil(r / px) + 1;
  for (let gy = -n; gy <= n; gy++) for (let gx = -n; gx <= n; gx++) {
    const cx = (gx + .5) * px, cy = (gy + .5) * px, d = Math.hypot(cx, cy);
    if (d > r) continue;
    // contour sombre, ombre en bas à droite, reflet en haut à gauche
    let c = L[3];
    if (d > r - px * 1.05) c = L[0];
    else if (cx + cy > r * .55 && d > r * .45) c = L[2];
    else if (cx < -r * .3 && cy < -r * .3 && d > r * .4 && d < r * .62) c = '#ffffff';
    ctx.fillStyle = c; ctx.fillRect(Math.round(gx * px), Math.round(gy * px), px, px);
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = L[0];
  if (b.label.trim()) {
    ctx.font = `400 ${Math.max(7, Math.min(10, r / 7))}px 'Press Start 2P', monospace`;
    ctx.fillText(b.tag, 0, -r * .5);
    const fs = Math.max(12, Math.min(22, r / 3.4));
    ctx.font = `600 ${fs}px 'Pixelify Sans', monospace`;
    const words = b.label.split(/\s+/), lines: string[] = []; let cur = '';
    for (const w of words) { const tt = cur ? cur + ' ' + w : w; if (ctx.measureText(tt).width > r * 1.4 && cur) { lines.push(cur); cur = w; } else cur = tt; }
    if (cur) lines.push(cur);
    const shown = lines.slice(0, 2); if (lines.length > 2) shown[1] += '…';
    const lh = fs * 1.1, y0 = -((shown.length - 1) * lh) / 2 + (b.sub ? -fs * .2 : 0);
    shown.forEach((l, i) => ctx.fillText(l, 0, y0 + i * lh, r * 1.55));
    if (b.sub) { ctx.font = `400 ${Math.max(10, Math.min(13, r / 5))}px 'Pixelify Sans', monospace`; ctx.fillStyle = L[1]; ctx.fillText(b.sub, 0, y0 + shown.length * lh + 2, r * 1.5); }
  } else { ctx.font = `400 ${Math.max(8, Math.min(14, r / 4))}px 'Press Start 2P', monospace`; ctx.fillText(b.tag, 0, 0); }
}

function sketch(ctx: CanvasRenderingContext2D, b: B, r: number, t: number) {
  const light = document.documentElement.classList.contains('light');
  const ink = light ? '#1d1f24' : '#ecebe5', paper = light ? '#f6f1e4' : '#1c1b19';
  ctx.save();
  ctx.rotate(b.ang); ctx.scale(1 + b.sq, 1 - b.sq * .8); ctx.rotate(-b.ang);
  bubblePath(ctx, b, r, t * .3);
  ctx.fillStyle = paper; ctx.fill();
  /* ombre au crayon : hachures en bas à droite */
  ctx.save(); ctx.clip();
  ctx.strokeStyle = ink; ctx.globalAlpha = .16; ctx.lineWidth = 1.1;
  for (let k = -r * 2; k < r * 2; k += 6.5) { ctx.beginPath(); ctx.moveTo(k, r * 1.2); ctx.lineTo(k + r * 1.2, 0); ctx.stroke(); }
  ctx.globalAlpha = 1; ctx.fillStyle = paper;
  ctx.beginPath(); ctx.arc(-r * .18, -r * .2, r * .86, 0, 6.283); ctx.fill();
  ctx.restore();
  /* contour : deux passages de crayon, pas tout à fait au même endroit */
  ctx.strokeStyle = ink; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.lineWidth = 2.2; bubblePath(ctx, b, r, t * .3); ctx.stroke();
  ctx.globalAlpha = .35; ctx.lineWidth = 1.2; ctx.save(); ctx.translate(1.8, -1.2); ctx.rotate(.04); bubblePath(ctx, b, r * 1.015, t * .3 + 1); ctx.stroke(); ctx.restore();
  ctx.globalAlpha = 1;
  ctx.restore();
  /* écriture */
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = ink;
  if (b.label.trim()) {
    ctx.globalAlpha = .6; ctx.font = `400 ${Math.max(11, Math.min(15, r / 5))}px 'Patrick Hand', cursive`;
    ctx.fillText(`${b.tag}.`, 0, -r * .52); ctx.globalAlpha = 1;
    const fs = Math.max(15, Math.min(30, r / 2.6));
    ctx.font = `700 ${fs}px Caveat, 'Patrick Hand', cursive`;
    const words = b.label.split(/\s+/), lines: string[] = []; let cur = '';
    for (const w of words) { const tt = cur ? cur + ' ' + w : w; if (ctx.measureText(tt).width > r * 1.5 && cur) { lines.push(cur); cur = w; } else cur = tt; }
    if (cur) lines.push(cur);
    const shown = lines.slice(0, 2); if (lines.length > 2) shown[1] += '…';
    const lh = fs * 1.02, y0 = -((shown.length - 1) * lh) / 2 - (b.sub ? fs * .15 : 0);
    shown.forEach((l, i) => ctx.fillText(l, 0, y0 + i * lh, r * 1.7));
    if (b.sub) { ctx.font = `400 ${Math.max(11, Math.min(15, r / 4.6))}px 'Patrick Hand', cursive`; ctx.globalAlpha = .75; ctx.fillText(b.sub, 0, y0 + shown.length * lh + 2, r * 1.6); ctx.globalAlpha = 1; }
  } else {
    ctx.globalAlpha = .7; ctx.font = `700 ${Math.max(16, Math.min(28, r / 2.6))}px Caveat, cursive`; ctx.fillText(`${b.tag}.`, 0, 0); ctx.globalAlpha = 1;
  }
}

/* Thème Pixel : la bulle devient un nœud du Système (hexagone néon, texte en capitales) */
function hexa(ctx: CanvasRenderingContext2D, b: B, r: number, t: number) {
  const col = b.color;
  ctx.save();
  ctx.rotate(b.ang * .15);
  const path = (k: number) => { ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; const x = Math.cos(a) * r * k, y = Math.sin(a) * r * k; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.closePath(); };
  path(1); ctx.fillStyle = 'rgba(4, 10, 22, .82)'; ctx.fill();
  const g = ctx.createLinearGradient(0, -r, 0, r); g.addColorStop(0, col + '33'); g.addColorStop(1, col + '08'); ctx.fillStyle = g; ctx.fill();
  ctx.shadowColor = col; ctx.shadowBlur = 14 + Math.sin(t * 2 + b.ph[0]) * 4; ctx.lineWidth = 2; ctx.strokeStyle = col; ctx.stroke();
  ctx.shadowBlur = 0; path(.86); ctx.lineWidth = 1; ctx.strokeStyle = col + '55'; ctx.stroke();
  ctx.restore();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const mono = `'JetBrains Mono', ui-monospace, monospace`;
  if (b.label.trim()) {
    ctx.fillStyle = col; ctx.font = `700 ${Math.max(9, Math.min(12, r / 6))}px ${mono}`; ctx.fillText(`[${b.tag}]`, 0, -r * .5);
    const fs = Math.max(11, Math.min(18, r / 3.6));
    ctx.font = `700 ${fs}px 'Chakra Petch', ${mono}`; ctx.fillStyle = '#eaf6ff';
    const words = b.label.toUpperCase().split(/\s+/), lines: string[] = []; let cur = '';
    for (const w of words) { const tt = cur ? cur + ' ' + w : w; if (ctx.measureText(tt).width > r * 1.45 && cur) { lines.push(cur); cur = w; } else cur = tt; }
    if (cur) lines.push(cur);
    const shown = lines.slice(0, 2); if (lines.length > 2) shown[1] += '…';
    const lh = fs * 1.1, y0 = -((shown.length - 1) * lh) / 2 - (b.sub ? fs * .2 : 0);
    shown.forEach((l, i) => ctx.fillText(l, 0, y0 + i * lh, r * 1.6));
    if (b.sub) { ctx.font = `600 ${Math.max(9, Math.min(12, r / 5.2))}px ${mono}`; ctx.fillStyle = 'rgba(200,230,255,.75)'; ctx.fillText(b.sub, 0, y0 + shown.length * lh + 2, r * 1.5); }
  } else { ctx.fillStyle = col; ctx.font = `700 ${Math.max(12, Math.min(20, r / 3))}px ${mono}`; ctx.fillText(`[${b.tag}]`, 0, 0); }
}

function draw(ctx: CanvasRenderingContext2D, b: B, font: string, t: number) {
  const r = b.r * b.scale * b.spawn; if (r < 1) return;
  const y = b.y + (b.drag ? 0 : Math.sin(b.fp) * b.fa * .6);
  ctx.save(); ctx.translate(b.x, y);
  const rc = document.documentElement.classList;
  if (rc.contains('cahier')) { sketch(ctx, b, r, t); ctx.restore(); return; }
  if (rc.contains('gameboy')) { pixelBubble(ctx, b, r); ctx.restore(); return; }
  if (!rc.contains('glass')) { hexa(ctx, b, r, t); ctx.restore(); return; }
  const dayText = rc.contains('light') && !rc.contains('vice');   // Liquid Glass en mode jour : texte sombre

  /* halo coloré dans l'eau */
  const g = ctx.createRadialGradient(0, 0, r * .6, 0, 0, r * 1.6);
  g.addColorStop(0, b.color + '40'); g.addColorStop(1, b.color + '00');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 1.6, 0, 6.283); ctx.fill();

  /* déformation : étirée dans le sens du mouvement */
  ctx.save();
  ctx.rotate(b.ang); ctx.scale(1 + b.sq, 1 - b.sq * .8); ctx.rotate(-b.ang);
  bubblePath(ctx, b, r, t);

  /* corps : presque transparent au centre, plus dense sur le bord (comme une vraie bulle) */
  const body = ctx.createRadialGradient(-r * .25, -r * .3, r * .1, 0, 0, r);
  body.addColorStop(0, b.color + '22'); body.addColorStop(.62, b.color + '3a'); body.addColorStop(.9, b.color + '88'); body.addColorStop(1, lighten(b.color, .3) + 'cc');
  ctx.fillStyle = body; ctx.fill();

  /* lumière qui traverse : reflet doux en bas à droite (caustique) */
  ctx.save(); ctx.clip();
  const ca = ctx.createRadialGradient(r * .35, r * .45, 0, r * .35, r * .45, r * .75);
  ca.addColorStop(0, lighten(b.color, .55) + '66'); ca.addColorStop(1, b.color + '00');
  ctx.fillStyle = ca; ctx.fillRect(-r * 1.3, -r * 1.3, r * 2.6, r * 2.6);
  ctx.restore();

  /* bord irisé (film de savon) */
  ctx.lineWidth = Math.max(1.2, r * .035);
  let rim: CanvasGradient;
  const cg = (ctx as CanvasRenderingContext2D & { createConicGradient?: (a: number, x: number, y: number) => CanvasGradient }).createConicGradient;
  if (cg) {
    rim = cg.call(ctx, t * .4 + b.ph[3], 0, 0);
    rim.addColorStop(0, 'rgba(255,255,255,.85)'); rim.addColorStop(.18, lighten(b.color, .5) + 'dd'); rim.addColorStop(.35, 'rgba(140,220,255,.7)');
    rim.addColorStop(.55, 'rgba(255,160,230,.65)'); rim.addColorStop(.75, lighten(b.color, .35) + 'cc'); rim.addColorStop(1, 'rgba(255,255,255,.85)');
  } else { rim = ctx.createLinearGradient(-r, -r, r, r); rim.addColorStop(0, 'rgba(255,255,255,.9)'); rim.addColorStop(1, lighten(b.color, .4) + 'aa'); }
  ctx.strokeStyle = rim; ctx.stroke();
  ctx.restore();

  /* reflets du verre : grand croissant en haut à gauche + petit point */
  ctx.save(); ctx.rotate(-.55);
  const hl = ctx.createLinearGradient(0, -r * .9, 0, -r * .45);
  hl.addColorStop(0, 'rgba(255,255,255,.75)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hl; ctx.beginPath(); ctx.ellipse(0, -r * .62, r * .5, r * .2, 0, 0, 6.283); ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(r * .48, -r * .42, Math.max(1.5, r * .055), 0, 6.283); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(r * .36, -r * .58, Math.max(1, r * .03), 0, 6.283); ctx.fill();

  /* texte */
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = dayText ? 'rgba(255,255,255,.6)' : 'rgba(0,0,0,.55)'; ctx.shadowBlur = 6;
  if (b.label.trim()) {
    ctx.fillStyle = dayText ? 'rgba(28,28,30,.55)' : 'rgba(255,255,255,.65)'; ctx.font = `italic 500 ${Math.max(9, Math.min(13, r / 5.5))}px Georgia, 'Times New Roman', serif`;
    ctx.fillText(`[ ${b.tag} ]`, 0, -r * .5);
    const fs = Math.max(11, Math.min(19, r / 3.4));
    ctx.font = `700 ${fs}px ${font}`; ctx.fillStyle = dayText ? '#1c1c1e' : '#fff';
    const words = b.label.split(/\s+/), lines: string[] = []; let cur = '';
    for (const w of words) { const tt = cur ? cur + ' ' + w : w; if (ctx.measureText(tt).width > r * 1.5 && cur) { lines.push(cur); cur = w; } else cur = tt; }
    if (cur) lines.push(cur);
    const shown = lines.slice(0, 2); if (lines.length > 2) shown[1] += '…';
    const lh = fs * 1.12, y0 = -((shown.length - 1) * lh) / 2 - (b.sub ? fs * .2 : 0);
    shown.forEach((l, i) => ctx.fillText(l, 0, y0 + i * lh, r * 1.7));
    if (b.sub) { ctx.font = `600 ${Math.max(9, Math.min(13, r / 5))}px ${font}`; ctx.fillStyle = dayText ? 'rgba(28,28,30,.75)' : 'rgba(255,255,255,.85)'; ctx.fillText(b.sub, 0, y0 + shown.length * lh + 2, r * 1.6); }
  } else {
    ctx.fillStyle = dayText ? 'rgba(28,28,30,.7)' : 'rgba(255,255,255,.8)'; ctx.font = `italic 400 ${Math.max(13, Math.min(24, r / 3))}px Georgia, 'Times New Roman', serif`;
    ctx.fillText(`[ ${b.tag} ]`, 0, 0);
  }
  ctx.restore();
}
