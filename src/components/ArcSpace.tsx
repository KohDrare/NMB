import { useEffect, useMemo, useRef, useState } from 'react';
import type { ArcBubble, ArcSpace as Space, State } from '../lib/types';
import type { Computed } from '../lib/game';
import { addDays, diffDays, fromKey, toKey } from '../lib/dates';
import { buzz, uid } from '../lib/store';
import { GREAT_GOALS } from '../lib/why';
import { createPortal } from 'react-dom';
import { Modal } from './ui';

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

/* ---- valeurs par défaut : calées sur ton arc NMB ---- */
export function defaultSpace(state: State): Space {
  return {
    title: 'Mon fucking ARC', above: '', below: '',
    start: state.arc.start, end: addDays(state.arc.start, state.arc.length),
    palette: 'app', view: 'bulles', gran: 'jour',
    bubbles: Array.from({ length: 8 }, () => ({ id: uid(), label: '', notes: '', importance: 'mid' as const })),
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
  if (w.length === 1) return <h2 className="as-title">{w[0]}</h2>;
  if (w.length === 2) return <h2 className="as-title">{w[0]} <em>{w[1]}</em></h2>;
  return <h2 className="as-title">{w[0]} <em>{w.slice(1, -1).join(' ')}</em> <b>{w[w.length - 1].toUpperCase()}</b></h2>;
}

const MONTHS_S = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const MONTHS_L = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const DAYS_S = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const fmt = (k: string) => { const d = fromKey(k); return `${DAYS_S[d.getDay()]} ${d.getDate()} ${MONTHS_S[d.getMonth()]} ${d.getFullYear()}`; };
const IMP_SCALE = { low: 0.8, mid: 1, high: 1.22 } as const;

export function ArcSpace({ state, c, update }: { state: State; c: Computed; update: (fn: (s: State) => State) => void }) {
  const fallback = useMemo(() => defaultSpace(state), [state.arc.start, state.arc.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const sp: Space = state.space || fallback;
  const set = (patch: Partial<Space>) => update(s => ({ ...s, space: { ...(s.space || fallback), ...patch } }));
  const pal = useMemo(() => paletteOf(sp.palette), [sp.palette, state.theme]);
  const old = useMemo(() => (state.space ? null : readOldSite()), [state.space]);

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

  const [open, setOpen] = useState<ArcBubble | null>(null);
  const [settings, setSettings] = useState(false);
  const [tip, setTip] = useState('');
  const [confirmDel, setConfirmDel] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const view = sp.view || 'bulles', gran = sp.gran || 'jour';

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
    return out.length > 4 ? out.filter((_, i) => i % Math.ceil(out.length / 4) === 0) : out;
  }, [sp.start, sp.end, total]);

  /* cellules du mode « Temps » */
  const cells = useMemo(() => {
    const out: { st: 'past' | 'now' | 'future'; tip: string }[] = [];
    if (gran === 'jour') {
      for (let i = 0; i < total; i++) { const k = addDays(sp.start, i); out.push({ st: k < today ? 'past' : k === today ? 'now' : 'future', tip: fmt(k) }); }
    } else if (gran === 'semaine') {
      for (let i = 0, w = 1; i < total; i += 7, w++) {
        const a = addDays(sp.start, i), b = addDays(sp.start, Math.min(i + 7, total) - 1), end = addDays(sp.start, Math.min(i + 7, total));
        const da = fromKey(a), db = fromKey(b);
        out.push({ st: today >= end ? 'past' : today >= a ? 'now' : 'future', tip: `Semaine ${w} · ${da.getDate()} ${MONTHS_S[da.getMonth()]} → ${db.getDate()} ${MONTHS_S[db.getMonth()]}` });
      }
    } else {
      const s = fromKey(sp.start), d = new Date(s.getFullYear(), s.getMonth(), 1, 12);
      while (toKey(d) < sp.end) {
        const ms = toKey(d), nx = new Date(d.getFullYear(), d.getMonth() + 1, 1, 12), me = toKey(nx);
        const a = ms < sp.start ? sp.start : ms, b = me > sp.end ? sp.end : me;
        if (b > a) out.push({ st: today >= b ? 'past' : today >= a ? 'now' : 'future', tip: `${MONTHS_L[d.getMonth()]} ${d.getFullYear()}` });
        d.setMonth(d.getMonth() + 1);
      }
    }
    return out;
  }, [gran, sp.start, sp.end, total, today]);
  const unit = gran === 'jour' ? 'jours' : gran === 'semaine' ? 'semaines' : 'mois';
  const nPast = cells.filter(x => x.st === 'past').length, nFut = cells.filter(x => x.st === 'future').length;
  const cols = gran === 'jour' ? 7 : gran === 'semaine' ? (cells.length <= 8 ? cells.length : 6) : (cells.length <= 4 ? cells.length : 4);

  const styleVars = { ['--as-bg0' as string]: pal.bg0, ['--as-bg1' as string]: pal.bg1, ['--as-bg2' as string]: pal.bg2, ['--as-main' as string]: pal.main, ['--as-light' as string]: pal.light, ['--as-hi' as string]: pal.highlight };

  return (
    <div className="as" style={styleVars}>
      <Stars pal={pal} />

      {old && (
        <div className="as-import">
          <span>On a retrouvé ton <b>Spring Fucking Arc</b> sur cet appareil.</span>
          <button className="btn primary" onClick={() => { set({ ...defaultSpace(state), ...old }); buzz(12); }}>Reprendre mes bulles et mes dates</button>
        </div>
      )}

      <div className="as-top">
        <span className="as-brand">◈ Mon arc</span>
        <span className="as-clock">DAY <b>{String(started ? dayN : 0).padStart(3, '0')}</b> · {String(now.getHours()).padStart(2, '0')}:{String(now.getMinutes()).padStart(2, '0')}:{String(now.getSeconds()).padStart(2, '0')}</span>
      </div>

      <div className="as-head">
        {sp.above && <p className="as-above">{sp.above}</p>}
        <Title text={sp.title} />
        {sp.below && <p className="as-below">{sp.below}</p>}
        <p className="as-dates">{fmt(sp.start)} — {fmt(addDays(sp.end, -1))}</p>
      </div>

      <div className="seg as-seg">
        <button className={view === 'bulles' ? 'on' : ''} onClick={() => set({ view: 'bulles' })}>Bulles</button>
        <button className={view === 'temps' ? 'on' : ''} onClick={() => set({ view: 'temps' })}>Le temps</button>
      </div>

      {view === 'bulles' ? (
        <>
          <Bubbles bubbles={sp.bubbles} pal={pal} onTap={b => { setConfirmDel(false); setOpen(b); }} />
          <div className="as-row">
            <span className="as-hint">Touche une bulle pour écrire. Lance-la du doigt.</span>
            {sp.bubbles.length < 8 && <button className="btn ghost as-add" onClick={() => { const b: ArcBubble = { id: uid(), label: '', notes: '', importance: 'mid' }; set({ bubbles: [...sp.bubbles, b] }); setOpen(b); buzz(8); }}>＋ Bulle · {sp.bubbles.length}/8</button>}
          </div>
        </>
      ) : (
        <div className="as-time">
          <div className="as-time-h">
            <span><b>{nPast}</b> {unit} écoulé{nPast > 1 ? 's' : ''} · <b>{nFut}</b> à venir</span>
          </div>
          <div className="seg three as-gran">
            {(['jour', 'semaine', 'mois'] as const).map(g => <button key={g} className={gran === g ? 'on' : ''} onClick={() => { set({ gran: g }); setTip(''); }}>{g === 'jour' ? 'Jours' : g === 'semaine' ? 'Semaines' : 'Mois'}</button>)}
          </div>
          <p className="as-tip">{tip || 'Touche un point pour voir sa date.'}</p>
          <div className={`as-grid g-${gran}`} style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
            {cells.map((x, i) => <button key={i} className={`as-dot ${x.st}`} aria-label={x.tip} onClick={() => { setTip(x.tip); buzz(4); }} />)}
          </div>
          <div className="as-legend"><span><i className="past" />écoulé</span><span><i className="now" />aujourd’hui</span><span><i className="future" />à venir</span></div>
        </div>
      )}

      {/* ---- progression ---- */}
      <div className="as-prog">
        <div className="as-prog-h"><span>Progression de l’arc</span><b>{pct.toFixed(1)} %</b><span>{done} / {total} jours</span></div>
        <div className="as-bar"><i style={{ width: `${pct}%` }} /><span className="as-knob" style={{ left: `${pct}%` }} />{marks.map(m => <u key={m.label} style={{ left: `${m.at}%` }} />)}</div>
        <div className="as-prog-f"><span>{fromKey(sp.start).getDate()} {MONTHS_S[fromKey(sp.start).getMonth()]} · départ</span><span>{left > 0 ? `${left} jours avant la fin` : 'Arc terminé'}</span><span>{fromKey(sp.end).getDate()} {MONTHS_S[fromKey(sp.end).getMonth()]} · fin</span></div>
      </div>

      <button className="btn ghost as-settings" onClick={() => { setConfirmReset(false); setSettings(true); }}>⚙︎ Personnaliser mon arc</button>

      {/* ---- notes d'une bulle ---- */}
      {open && createPortal((() => {
        const b = sp.bubbles.find(x => x.id === open.id) || open;
        const i = sp.bubbles.findIndex(x => x.id === b.id);
        return (
          <Modal open onClose={() => setOpen(null)} title={`[ ${String(i + 1).padStart(2, '0')} ] — DOMAINE`}>
            <label className="field"><span>Nom du domaine</span><input value={b.label} placeholder="ex : Corps, Études, Projet NMB…" onChange={e => saveBubble({ ...b, label: e.target.value })} autoFocus={!b.label} /></label>
            <label className="field"><span>Mes notes</span><textarea rows={6} value={b.notes} placeholder="Ce que je veux dans ce domaine pendant cet arc…" onChange={e => saveBubble({ ...b, notes: e.target.value })} /></label>
            <div className="field"><span>Importance</span>
              <div className="seg three">{(['low', 'mid', 'high'] as const).map(k => <button key={k} className={b.importance === k ? 'on' : ''} onClick={() => saveBubble({ ...b, importance: k })}>{k === 'low' ? 'Petite' : k === 'mid' ? 'Moyenne' : 'Grande'}</button>)}</div>
            </div>
            <div className="modal-actions">
              <button className="btn ghost danger" onClick={() => { if (!confirmDel) { setConfirmDel(true); setTimeout(() => setConfirmDel(false), 2500); return; } set({ bubbles: sp.bubbles.filter(x => x.id !== b.id) }); setOpen(null); }}>{confirmDel ? 'Confirmer ?' : 'Supprimer'}</button>
              <button className="btn primary" onClick={() => setOpen(null)}>OK</button>
            </div>
          </Modal>
        );
      })(), document.body)}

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
          <div className="field" style={{ marginTop: 14 }}><span>Couleur</span>
            <div className="as-swatches">
              <button className={`as-sw ${sp.palette === 'app' ? 'on' : ''}`} onClick={() => set({ palette: 'app' })}><i style={{ background: appPalette().main }} />Celle de l’app</button>
              {Object.entries(ARC_PALETTES).map(([k, p]) => <button key={k} className={`as-sw ${sp.palette === k ? 'on' : ''}`} onClick={() => set({ palette: k })}><i style={{ background: p.main }} />{p.label}</button>)}
            </div>
          </div>
          <div className="field"><span>Idée de départ</span>
            <button className="btn ghost" style={{ width: '100%' }} onClick={() => set({ bubbles: GREAT_GOALS.slice(0, 8).map(g => ({ id: uid(), label: g.title, notes: '', importance: 'mid' as const })) })}>🌍 Mettre mes 8 Great Goals en bulles</button>
          </div>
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
type B = { id: string; label: string; imp: ArcBubble['importance']; tag: string; color: string; x: number; y: number; hx: number; hy: number; vx: number; vy: number; r: number; base: number; drag: boolean; ox: number; oy: number; fp: number; fa: number; spawn: number; scale: number };

function Bubbles({ bubbles, pal, onTap }: { bubbles: ArcBubble[]; pal: Pal; onTap: (b: ArcBubble) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const model = useRef<B[]>([]);
  const data = useRef(bubbles); data.current = bubbles;
  const tapRef = useRef(onTap); tapRef.current = onTap;
  const dims = useRef({ w: 300, h: 300, dpr: 1 });

  /* (re)place les bulles quand la liste, les tailles ou la palette changent, en gardant leur position */
  const layout = () => {
    const { w, h } = dims.current, n = data.current.length;
    const cols = [pal.highlight, pal.main, pal.light, pal.mainSoft];
    const base = Math.min(w, h) * ({ 1: .27, 2: .21, 3: .18, 4: .165, 5: .155, 6: .145, 7: .137, 8: .13 } as Record<number, number>)[n || 8] ;
    const prev = new Map(model.current.map(b => [b.id, b]));
    model.current = data.current.map((d, i) => {
      let hx = w / 2, hy = h / 2;
      if (n === 2) hx = w / 2 + (i ? 1 : -1) * Math.min(w, h) * .22;
      else if (n > 2) { const a = (i / n) * Math.PI * 2 - Math.PI / 2, dist = Math.min(w, h) * ({ 3: .24, 4: .29, 5: .31, 6: .33, 7: .345, 8: .35 } as Record<number, number>)[n]; hx = w / 2 + Math.cos(a) * dist; hy = h / 2 + Math.sin(a) * dist; }
      const p = prev.get(d.id);
      const r = Math.max(30, base) * IMP_SCALE[d.importance];
      return p ? { ...p, label: d.label, imp: d.importance, tag: String(i + 1).padStart(2, '0'), color: cols[i % 4], hx, hy, base: r, vx: p.vx || .3, vy: p.vy || .3 }
        : { id: d.id, label: d.label, imp: d.importance, tag: String(i + 1).padStart(2, '0'), color: cols[i % 4], x: hx, y: hy, hx, hy, vx: 0, vy: 0, r, base: r, drag: false, ox: 0, oy: 0, fp: Math.random() * 6.28, fa: 1.5 + Math.random() * 2, spawn: 0, scale: 1 };
    });
  };

  useEffect(() => { layout(); }, [bubbles, pal]); // eslint-disable-line react-hooks/exhaustive-deps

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
      if (moved < 8 && dt < 450) { b.vx = b.vy = 0; const d = data.current.find(x => x.id === b.id); if (d) { buzz(8); tapRef.current(d); } }
      else { b.vx = Math.max(-30, Math.min(30, b.vx)); b.vy = Math.max(-30, Math.min(30, b.vy)); }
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
      for (const b of bs) {
        b.spawn += (1 - b.spawn) * .14;
        b.r += (b.base - b.r) * .2;
        if (b.drag) { const tx = mx + b.ox, ty = my + b.oy; b.vx = tx - b.x; b.vy = ty - b.y; b.x = tx; b.y = ty; }
        else if (Math.hypot(b.vx, b.vy) > .04) {
          b.x += b.vx; b.y += b.vy; b.vx *= .965; b.vy *= .965;
          b.vx += (b.hx - b.x) * .0011; b.vy += (b.hy - b.y) * .0011;
          for (const o of bs) {
            if (o === b || o.drag) continue;
            const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy), min = b.r + o.r + 3;
            if (d < min && d > 0) { const push = (min - d) / min * .5; b.vx += dx / d * push; b.vy += dy / d * push; o.vx -= dx / d * push * .5; o.vy -= dy / d * push * .5; }
          }
        } else { b.vx = b.vy = 0; }
        const pad = 6;
        if (b.x - b.r < pad) { b.x = pad + b.r; b.vx = Math.abs(b.vx) * .65; }
        if (b.x + b.r > w - pad) { b.x = w - pad - b.r; b.vx = -Math.abs(b.vx) * .65; }
        if (b.y - b.r < pad) { b.y = pad + b.r; b.vy = Math.abs(b.vy) * .65; }
        if (b.y + b.r > h - pad) { b.y = h - pad - b.r; b.vy = -Math.abs(b.vy) * .65; }
        b.scale += ((b.drag ? 1.06 : 1) - b.scale) * .2;
        if (!reduce) b.fp += .015;
        draw(ctx, b, font);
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

function draw(ctx: CanvasRenderingContext2D, b: B, font: string) {
  const r = b.r * b.scale * b.spawn; if (r < 1) return;
  const y = b.y + (b.drag ? 0 : Math.sin(b.fp) * b.fa);
  ctx.save(); ctx.translate(b.x, y);
  const g = ctx.createRadialGradient(0, 0, r * .5, 0, 0, r * 1.7);
  g.addColorStop(0, b.color + '55'); g.addColorStop(.5, b.color + '18'); g.addColorStop(1, b.color + '00');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 1.7, 0, 6.283); ctx.fill();
  const body = ctx.createRadialGradient(-r * .3, -r * .35, r * .1, 0, 0, r);
  body.addColorStop(0, lighten(b.color, .35)); body.addColorStop(.55, b.color); body.addColorStop(1, darken(b.color, .5));
  ctx.fillStyle = body; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.fill();
  ctx.strokeStyle = lighten(b.color, .4) + '99'; ctx.lineWidth = 1; ctx.stroke();
  ctx.strokeStyle = '#ffffff20'; ctx.lineWidth = .8; ctx.beginPath(); ctx.arc(0, 0, r * .75, 0, 6.283); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.beginPath(); ctx.ellipse(-r * .28, -r * .38, r * .35, r * .18, -.4, 0, 6.283); ctx.fill();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const dark = 'rgba(10,6,24,';
  if (b.label.trim()) {
    ctx.fillStyle = dark + '.6)'; ctx.font = `italic 500 ${Math.max(9, Math.min(13, r / 5.5))}px Georgia, 'Times New Roman', serif`;
    ctx.fillText(`[ ${b.tag} ]`, 0, -r * .52);
    const fs = Math.max(10, Math.min(17, r / 3.6));
    ctx.font = `700 ${fs}px ${font}`; ctx.fillStyle = dark + '.92)';
    const words = b.label.split(/\s+/), lines: string[] = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > r * 1.5 && cur) { lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur);
    const shown = lines.slice(0, 3); if (lines.length > 3) shown[2] += '…';
    const lh = fs * 1.15, y0 = -((shown.length - 1) * lh) / 2 + 3;
    shown.forEach((l, i) => ctx.fillText(l, 0, y0 + i * lh, r * 1.7));
  } else {
    ctx.fillStyle = dark + '.72)'; ctx.font = `italic 400 ${Math.max(13, Math.min(24, r / 3))}px Georgia, 'Times New Roman', serif`;
    ctx.fillText(`[ ${b.tag} ]`, 0, 0);
  }
  ctx.fillStyle = dark + '.4)'; ctx.beginPath(); ctx.arc(0, r * .62, 1.8, 0, 6.283); ctx.fill();
  ctx.restore();
}
