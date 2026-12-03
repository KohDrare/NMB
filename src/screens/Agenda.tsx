import { useEffect, useState } from 'react';
import type { CalEvent, Objective, Quest, State, StatKey } from '../lib/types';
import { QuestDetail } from '../components/QuestDetail';
import type { Computed } from '../lib/game';
import { MILESTONES, RANK_XP, STATS, STAT_KEYS, changesOn, evalDay, isDone, questsForDay } from '../lib/game';
import { PHASES, phaseOf, phaseStarts } from '../lib/program';
import { useRef } from 'react';
import { addDays, diffDays, fromKey, prettyDate, toKey, weekday, DAY_LONG } from '../lib/dates';
import { CAL_COLORS, WEIGHTS, fetchIcs, parseIcs, type CalWeight, type ImportedItem } from '../lib/icsimport';
import { OBJECTIVES, OBJ, TIERS, influence } from '../lib/objectives';
import { LIB } from '../lib/library';
import { questFromLib } from '../lib/program';
import { buzz, uid } from '../lib/store';
import { dayMinute } from '../lib/game';
import { isAllDay, isMissed, nowMinute, questKind } from '../lib/focus';
import { arcsOf, blockOn, classCourse, courseOf, fmtH, getStudy, parseStudyHtml } from '../lib/study';
import { CATS, CAT_KEYS, fmtDur, guessCat, impCat, type CatK } from '../lib/agenda';
import { questIcon, viceBlip } from '../components/QuestArt';
import { Chip, Modal, Panel, RankBadge, Portal } from '../components/ui';

const MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
const WD = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];


/* ---- Vue Jour : la journée découpée en moments ---- */
type SlotK = 'any' | 'matin' | 'aprem' | 'soir';
const SLOTS: { k: SlotK; label: string; icon: string; time?: string }[] = [
  { k: 'any', label: 'Toute la journée', icon: '◷' },
  { k: 'matin', label: 'Matin', icon: '🌅', time: '08:00' },
  { k: 'aprem', label: 'Après-midi', icon: '☀️', time: '14:00' },
  { k: 'soir', label: 'Soir', icon: '🌙', time: '20:00' },
];
const slotOfTime = (t?: string): SlotK => !t ? 'any' : t < '12:00' ? 'matin' : t < '18:00' ? 'aprem' : 'soir';
const slotOfQuest = (q: Quest): SlotK => q.slot === 'matin' ? 'matin' : q.slot === 'journee' ? 'aprem' : q.slot === 'soir' ? 'soir' : 'any';
const toMin = (t?: string) => { if (!t) return 0; const [h, m] = t.split(':').map(Number); return h * 60 + (m || 0); };
const spanMin = (a?: string, b?: string) => { const d = toMin(b) - toMin(a); return d > 0 ? d : 60; };
/** Hauteur d'un bloc de la vue Jour : plus c'est long, plus c'est grand. */
const blockH = (min?: number) => !min ? undefined : Math.round(Math.max(64, Math.min(260, 40 + min * 1.4)));
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const WD_LETTER = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

export function eventsOn(state: State, day: string): CalEvent[] {
  return state.events.filter(e => e.date === day
    || (e.repeat === 'daily' && e.date <= day)
    || (e.repeat === 'weekly' && e.date <= day && weekday(e.date) === weekday(day)))
    .sort((a, b) => (a.time || '').localeCompare(b.time || ''));
}

export function Agenda({ part, state, c, update }: { part?: 'calendrier' | 'objectifs'; state: State; c: Computed; update: (fn: (s: State) => State) => void }) {
  /* on revient là où on était (vue + jour), tant que c'est le même jour */
  const saved = (() => { try { const o = JSON.parse(localStorage.getItem('nmb.calPos') || 'null'); return o && o.on === c.today ? o as { view: 'semaine' | 'jour' | 'mois'; sel: string; on: string } : null; } catch { return null; } })();
  const [sel, setSel] = useState(saved?.sel || c.today);
  const [month, setMonth] = useState(() => { const d = fromKey(saved?.sel || c.today); return { y: d.getFullYear(), m: d.getMonth() }; });
  const [evEdit, setEvEdit] = useState<Partial<CalEvent> | null>(null);
  const [obEdit, setObEdit] = useState<Partial<Objective> | null>(null);
  const [addQuests, setAddQuests] = useState(true);
  const [showHelp, setShowHelp] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [guide, setGuide] = useState<Quest | null>(null);
  const [msg, setMsg] = useState('');
  const [view, setView] = useState<'semaine' | 'jour' | 'mois'>(saved?.view || 'semaine');
  useEffect(() => { try { localStorage.setItem('nmb.calPos', JSON.stringify({ view, sel, on: c.today })); } catch { /* */ } }, [view, sel, c.today]);
  const [monthOpen, setMonthOpen] = useState(false);
  const [peek, setPeek] = useState<{ d: string; key: string } | null>(null);
  /* tiroir du mois : le tirer vers le haut ouvre le mois en grand (avec le zoom), vers le bas le ferme */
  const [pull, setPull] = useState(0);
  const pullRef = useRef<{ y: number; id: number } | null>(null);
  const dragged = useRef(false);
  useEffect(() => {   // tiroir ouvert : la page derrière ne défile plus
    if (!monthOpen) return;
    const h = document.documentElement, b = document.body, o1 = h.style.overflow, o2 = b.style.overflow;
    h.style.overflow = 'hidden'; b.style.overflow = 'hidden';
    return () => { h.style.overflow = o1; b.style.overflow = o2; };
  }, [monthOpen]);
  const bigMonth = () => { setMonthOpen(false); setPull(0); setView('mois'); scrollTo(0, 0); buzz([8, 30, 8]); };
  const [wmode, setWmode] = useState<'carte' | 'liste'>(() => { try { return localStorage.getItem('nmb.weekView') === 'liste' ? 'liste' : 'carte'; } catch { return 'carte'; } });
  const pickMode = (m: 'carte' | 'liste') => { setWmode(m); try { localStorage.setItem('nmb.weekView', m); } catch { /* */ } buzz(6); };
  const [addOpen, setAddOpen] = useState(false);
  /* Zoom du mois au pincement (0 = compact, 1 = détaillé).
     Pour que ce soit fluide, on ne re-dessine pas React pendant le geste :
     on change seulement une variable CSS (--z) à chaque image, et le point
     sous les doigts reste à sa place. */
  /* zoom du mois en 4 paliers, comme Calendrier d'Apple : points → barres → titres → blocs */
  const zoomRef = useRef((() => { try { return Math.max(0, Math.min(4, Math.round(Number(localStorage.getItem('nmb.calStage')) || 0))); } catch { return 0; } })());
  const gridRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = gridRef.current; if (!el) return;
    /* hauteur d'une ligne à chaque palier ; entre deux paliers on interpole, pour suivre les doigts */
    const H = [74, 100, 124, 176, 0];
    const fit = () => { H[4] = Math.max(260, Math.round((window.visualViewport?.height || innerHeight) - 250)); };   // 5e palier : une semaine remplit l'écran
    fit(); const onRs = () => { fit(); render(); }; addEventListener('resize', onRs);
    const hAt = (z: number) => { const i = Math.min(3, Math.floor(z)), f = z - i; return H[i] + (H[i + 1] - H[i]) * f; };
    let z = zoomRef.current, shown = -1, raf = 0, snapRaf = 0, d0 = 0, z0 = 0, midY = 0, anchor = 0;
    const render = () => {
      raf = 0;
      el.style.setProperty('--ch', hAt(z).toFixed(1) + 'px');
      // hystérésis : on ne change d'affichage qu'après avoir bien dépassé la moitié (pas de clignotement)
      let st = shown < 0 ? Math.round(z) : shown;
      if (z > st + .62) st = Math.min(4, Math.round(z)); else if (z < st - .62) st = Math.max(0, Math.round(z));
      if (!d0 && Math.abs(z - Math.round(z)) < .001) st = Math.round(z);
      if (st !== shown) { for (let i = 0; i < 5; i++) el.classList.toggle('zs-' + i, i === st); if (shown >= 0) buzz(6); shown = st; }
    };
    const setZ = (v: number, y: number) => {
      midY = y; anchor = 0;
      z = Math.max(0, Math.min(4, v)); if (!raf) raf = requestAnimationFrame(render);
    };
    const snap = () => {      // relâché : glisse en douceur jusqu'au palier le plus proche
      const to = Math.round(z), from = z, t0 = performance.now();
      cancelAnimationFrame(snapRaf);
      const step = () => { const p = Math.min(1, (performance.now() - t0) / 220), e = 1 - Math.pow(1 - p, 3); z = from + (to - from) * e; render(); if (p < 1) snapRaf = requestAnimationFrame(step); };
      snapRaf = requestAnimationFrame(step);
      zoomRef.current = to; try { localStorage.setItem('nmb.calStage', String(to)); } catch { /* */ }
    };
    midY = innerHeight / 2; anchor = 0; render();
    const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const ts = (e: TouchEvent) => { if (e.touches.length === 2) { cancelAnimationFrame(snapRaf); d0 = dist(e.touches); z0 = z; el.classList.add('pinching'); e.preventDefault(); } };
    const tm = (e: TouchEvent) => {
      if (e.touches.length === 2 && d0) {
        e.preventDefault();
        z = Math.max(0, Math.min(4, z0 + Math.log2(dist(e.touches) / d0) * 1.7));
        if (!raf) raf = requestAnimationFrame(render);
      }
    };
    const te = (e: TouchEvent) => { if (e.touches.length < 2 && d0) { d0 = 0; el.classList.remove('pinching'); snap(); } };
    const gs = (e: Event) => e.preventDefault();              // Safari : pas de zoom de la page
    let wt = 0;
    const wh = (e: WheelEvent) => { if (e.ctrlKey) { e.preventDefault(); cancelAnimationFrame(snapRaf); setZ(z - e.deltaY * .012, e.clientY); clearTimeout(wt); wt = window.setTimeout(snap, 160); } }; // trackpad
    el.addEventListener('touchstart', ts, { passive: false }); el.addEventListener('touchmove', tm, { passive: false }); el.addEventListener('touchend', te); el.addEventListener('touchcancel', te);
    el.addEventListener('gesturestart', gs); el.addEventListener('gesturechange', gs); el.addEventListener('wheel', wh, { passive: false });
    return () => { removeEventListener('resize', onRs); cancelAnimationFrame(raf); cancelAnimationFrame(snapRaf); clearTimeout(wt); el.removeEventListener('touchstart', ts); el.removeEventListener('touchmove', tm); el.removeEventListener('touchend', te); el.removeEventListener('touchcancel', te); el.removeEventListener('gesturestart', gs); el.removeEventListener('gesturechange', gs); el.removeEventListener('wheel', wh); };
  }, [view, part, monthOpen]); // eslint-disable-line react-hooks/exhaustive-deps
  const [impOpen, setImpOpen] = useState(false);
  const [courseInfo, setCourseInfo] = useState<string | null>(null);
  const study = getStudy(state);
  const arcs = study ? arcsOf(study, addDays) : [];
  const toggleBlock = (k: string, v: boolean) => update(s => ({ ...s, studyDone: { ...(s.studyDone || {}), [k]: v } }));

  const arcEnd = addDays(state.arc.start, state.arc.length - 1);
  const starts = phaseStarts(state.arc.length);

  // grille du mois (lundi en premier)
  const first = new Date(month.y, month.m, 1, 12);
  const lead = (first.getDay() + 6) % 7;
  const daysIn = new Date(month.y, month.m + 1, 0).getDate();
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: daysIn }, (_, i) => toKey(new Date(month.y, month.m, i + 1, 12)))];
  while (cells.length % 7) cells.push(null);
  const shift = (n: number) => setMonth(({ y, m }) => { const d = new Date(y, m + n, 1); return { y: d.getFullYear(), m: d.getMonth() }; });

  const selQuests = questsForDay(state, sel);
  const selOff = diffDays(state.arc.start, sel);
  const inArc = selOff >= 0 && sel <= arcEnd;
  const selR = evalDay(state, sel);
  const ch = changesOn(state, sel);
  const selEvents = eventsOn(state, sel);
  const selObj = state.objectives.filter(o => o.date === sel);

  const saveEvent = (e: Partial<CalEvent>) => {
    update(s => ({ ...s, events: e.id ? s.events.map(x => x.id === e.id ? { ...x, ...e } as CalEvent : x) : [...s.events, { ...(e as CalEvent), id: uid() }] }));
    setEvEdit(null);
  };
  const saveObj = (o: Partial<Objective>) => {
    const tpl = o.tpl ? OBJ[o.tpl] : undefined;
    const today = c.today, off = Math.max(0, diffDays(state.arc.start, today));
    update(s => {
      let quests = s.quests;
      if (!o.id && tpl && addQuests) {
        const have = new Set(s.quests.filter(q => !q.archived).map(q => q.libKey));
        const add = tpl.quests.filter(k => !have.has(k) && LIB[k]).slice(0, 2)
          .map((k, i) => questFromLib(k, off + i * 4, today, s.profile.restDay, `Ajoutée pour ton objectif « ${tpl.title} ».`)).filter(Boolean) as typeof s.quests;
        quests = [...s.quests, ...add];
      }
      return { ...s, quests, objectives: o.id ? s.objectives.map(x => x.id === o.id ? { ...x, ...o } as Objective : x) : [...s.objectives, { ...(o as Objective), id: uid(), done: false }] };
    });
    setObEdit(null);
  };

  const importFile = async (f: File) => {
    try {
      const text = await f.text();
      const st = parseStudyHtml(text, f.name);
      if (st) {
        update(s => ({ ...s, study: { ...st, done: s.study?.done || {} } }));
        flash(`Plan de session importé : ${st.plan.length} jours de révision, ${st.exams.length} examens.`);
        return;
      }
      const from = addDays(state.arc.start, -31), to = addDays(arcEnd, 90);
      const { name, items } = parseIcs(text, from, to);
      if (!items.length) { flash('Aucun événement trouvé dans ce fichier pour la période de ton arc.'); return; }
      const calName = name === 'Calendrier' ? f.name.replace(/\.ics$/i, '') : name;
      update(s => {
        const others = (s.calendars || []).filter(x => x.name !== calName);
        return { ...s, calendars: [...others, { id: uid(), name: calName, importedAt: c.today, color: CAL_COLORS[others.length % CAL_COLORS.length], items }] };
      });
      flash(`« ${calName} » importé : ${items.length} événements.`);
    } catch { flash('Fichier illisible. Exporte bien un fichier .ics depuis Calendrier.'); }
  };
  /* abonnement : un lien (webcal:// ou https://…ics) qui se remet à jour tout seul */
  const [subUrl, setSubUrl] = useState('');
  const [subBusy, setSubBusy] = useState(false);
  const syncSub = async (url: string, quiet = false) => {
    const from = addDays(state.arc.start, -31), to = addDays(arcEnd, 120);
    const { name, items } = parseIcs(await fetchIcs(url), from, to);
    update(s => {
      const cals = s.calendars || [];
      const old = cals.find(x => x.url === url);
      const calName = old?.name || (/ichec/i.test(url) ? 'ICHEC' : name.replace(/^HYP - /, '').split('(')[0].trim() || 'Abonnement');
      const cal = { id: old?.id || uid(), name: calName, importedAt: c.today, color: old?.color || CAL_COLORS[cals.length % CAL_COLORS.length], items, url, syncedAt: Date.now(), ...(old?.weight ? { weight: old.weight } : {}), ...(old?.cat ? { cat: old.cat } : {}) };
      return { ...s, calendars: old ? cals.map(x => x.id === old.id ? cal : x) : [...cals, cal] };
    });
    if (!quiet) flash(`Abonné : ${items.length} événements. Il se met à jour tout seul.`);
  };
  const subscribe = async () => {
    const url = subUrl.trim();
    if (!/^(https|webcals?):\/\//i.test(url)) { flash('Colle un lien qui commence par https:// ou webcal://'); return; }
    setSubBusy(true);
    try { await syncSub(url); setSubUrl(''); } catch (e) { flash((e as Error).message); }
    setSubBusy(false);
  };
  useEffect(() => {   // remise à jour des abonnements (au plus toutes les 3 h)
    for (const cal of state.calendars || []) if (cal.url && Date.now() - (cal.syncedAt || 0) > 3 * 3600e3) syncSub(cal.url, true).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 6000); };
  const studyOn = (d: string): (ImportedItem & { color: string; cal: string; w: CalWeight; k: CatK; own?: boolean })[] => {
    const st = study; if (!st) return [];
    const out: (ImportedItem & { color: string; cal: string; w: CalWeight; k: CatK; own?: boolean })[] = [];
    for (const b of st.plan.filter(b => b.d === d)) { const co = courseOf(st, b.c); if (co) out.push({ date: d, title: `📚 ${co.short} · ${fmtH(b.h)}`, allDay: true, note: b.note, color: co.color, cal: st.name, w: 'normal', k: 'etude', own: true }); }
    for (const e of st.exams.filter(e => e.d === d)) { const co = courseOf(st, e.c); if (co) out.push({ date: d, title: `Examen · ${co.short}`, time: e.s, end: e.e, color: co.color, cal: st.name, w: 'fort', k: 'exam', own: true }); }
    for (const w of (st.work || []).filter(w => w.d === d)) out.push({ date: d, title: `Chocolaterie · ${w.place}`, time: w.s, end: w.e, color: CATS.travail.color, cal: st.name, w: 'normal', k: 'travail' });
    return out;
  };
  const calsOn = (d: string): (ImportedItem & { color: string; cal: string; w: CalWeight; k: CatK; own?: boolean })[] => [...studyOn(d), ...calsOnly(d)];
  const calsOnly = (d: string): (ImportedItem & { color: string; cal: string; w: CalWeight; k: CatK; own?: boolean })[] =>
    (state.calendars || []).filter(cal => !(study && /session de janvier/i.test(cal.name))).flatMap(cal => cal.items.filter(i => i.date === d).map(i => {
      const k = impCat(i.title, cal.name, cal.cat as CatK | 'auto' | undefined), cc = classCourse(study, d, i.time);
      return { ...i, title: cc && !/examen/i.test(i.title) ? `${cc.short}${i.loc ? ` · ${i.loc}` : ''}` : i.title, color: cc?.color || cal.color, own: !!cc, cal: cal.name, w: cal.weight || 'normal', k };
    }));

  type Item = { key: string; slot: SlotK; time?: string; min?: number; q?: Quest; icon: string; title: string; sub?: string; state?: 'ok' | 'miss' | 'todo'; color?: string; kind: 'quest' | 'event' | 'imp' | 'obj'; w?: CalWeight; ck?: CatK; own?: boolean; onClick?: () => void };
  const itemsOn = (d: string): Item[] => {
    const off = diffDays(state.arc.start, d);
    const arc = off >= 0 && d <= arcEnd;
    const out: Item[] = [];
    if (arc) for (const q of questsForDay(state, d)) {
      const ok = isDone(q, state.log[d]?.[q.id]);
      out.push({ key: 'q' + q.id, kind: 'quest', q, slot: slotOfQuest(q), min: (q.libKey && LIB[q.libKey]?.minutes) || 15, icon: q.icon, title: q.name + (q.target ? ` ${q.target} ${q.unit || ''}` : ''),
        sub: `${STATS[q.stat].short}, +${RANK_XP[q.rank]} XP`, color: STATS[q.stat].color,
        state: ok ? 'ok' : d < c.today || (d === c.today && !isAllDay(q) && isMissed(q, nowMinute())) ? 'miss' : 'todo', onClick: () => setGuide(q) });
    }
    for (const e of eventsOn(state, d)) out.push({ key: 'e' + e.id, kind: 'event', slot: slotOfTime(e.time), time: e.time, min: e.dur || 60, icon: CATS[guessCat(e.title, e.cat)].icon, title: e.title,
      sub: [e.time, e.repeat === 'daily' ? 'tous les jours' : e.repeat === 'weekly' ? 'chaque semaine' : ''].filter(Boolean).join(', '), color: CATS[guessCat(e.title, e.cat)].color, onClick: () => setEvEdit(e) });
    for (const [i, e] of calsOn(d).entries()) out.push({ key: 'c' + i, kind: 'imp', slot: e.allDay ? 'any' : slotOfTime(e.time), time: e.time, min: e.allDay ? 0 : spanMin(e.time, e.end), icon: CATS[e.k].icon, title: e.title, ck: e.k, own: e.own,
      sub: [e.allDay ? 'toute la journée' : e.time && (e.end ? `${e.time} → ${e.end}` : e.time), e.note, e.loc, e.cal].filter(Boolean).join(', '), color: e.k === 'perso' || e.own ? e.color : CATS[e.k].color, w: e.w });
    for (const o of state.objectives.filter(o => o.date === d)) out.push({ key: 'o' + o.id, kind: 'obj', slot: 'any', icon: '🎯', title: o.title,
      sub: o.done ? 'objectif atteint ✓' : 'échéance de ton objectif', color: 'var(--accent2)', state: o.done ? 'ok' : 'todo', onClick: () => setObEdit(o) });
    return out.sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  };
  /* valider / décocher une quête directement depuis le calendrier (aujourd'hui ou un jour passé) */
  const toggleQuest = (q: Quest, d: string) => {
    if (d > c.today || d < state.arc.start) return;
    const done = isDone(q, state.log[d]?.[q.id]);
    update(s => {
      const dl = { ...(s.log[d] || {}) };
      if (done) delete dl[q.id]; else dl[q.id] = q.kind === 'check' ? 1 : (q.target || 1);
      return { ...s, log: { ...s.log, [d]: dl } };
    });
    buzz(done ? 6 : 12);
  };
  const dayState = (d: string) => {
    const off = diffDays(state.arc.start, d);
    if (off < 0 || d > arcEnd || d > c.today) return '';
    const r = evalDay(state, d);
    return r.scheduled ? (r.perfect ? 'perfect' : r.held ? 'held' : r.done ? 'partial' : d < c.today ? 'missed' : '') : '';
  };
  /* ---- Emploi du temps : rendez-vous, cours, entraînements, rappels, objectifs ---- */
  type SItem = { w?: CalWeight; imp?: boolean; cat?: string; key: string; title: string; time?: string; end?: string; min: number; allDay: boolean; color: string; icon: string; label: string; obj?: boolean; onClick?: () => void };
  const schedOn = (d: string): SItem[] => {
    const out: SItem[] = [];
    for (const e of eventsOn(state, d)) {
      const k = guessCat(e.title, e.cat), C = CATS[k];
      const end = e.time ? (() => { const t = toMin(e.time) + (e.dur || 60); return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; })() : undefined;
      out.push({ key: 'e' + e.id, cat: k, title: e.title, time: e.time, end, min: e.dur || 60, allDay: !e.time, color: C.color, icon: C.icon, label: C.label, onClick: () => setEvEdit(e) });
    }
    for (const [i, e] of calsOn(d).entries()) {
      const k = e.k, C = CATS[k];
      out.push({ key: 'c' + i, imp: true, w: e.w, cat: k, title: e.title, time: e.allDay ? undefined : e.time, end: e.end, min: e.allDay ? 0 : spanMin(e.time, e.end), allDay: !!e.allDay || !e.time, color: k === 'perso' || e.own ? e.color || C.color : C.color, icon: C.icon, label: e.note || e.loc || e.cal });
    }
    for (const o of state.objectives.filter(o => o.date === d && !o.done)) out.push({ key: 'o' + o.id, title: o.title, min: 0, allDay: true, color: STATS[o.stat || 'discipline'].color, icon: '🎯', label: 'Objectif', obj: true, onClick: () => setObEdit(o) });
    return out.sort((x, y) => Number(y.allDay) - Number(x.allDay) || (x.time || '').localeCompare(y.time || ''));
  };
  /* ---- Fils de la semaine : missions (quêtes) et rendez-vous, comme des points sur la carte ---- */
  type TItem = Item & { m: number; hold?: boolean; allDay?: boolean; prio?: boolean; label?: string; end?: string };
  const threadOf = (d: string): TItem[] => itemsOn(d).filter(it => it.kind !== 'obj').map(it => {
    const q = it.q;
    const m = q ? dayMinute(q) : it.time ? toMin(it.time) : 660;
    let extra: Partial<TItem> = {};
    if (!q) {
      const ck = it.ck || guessCat(it.title, it.kind === 'event' ? state.events.find(e => 'e' + e.id === it.key)?.cat : undefined), C = CATS[ck];
      const end = it.time ? (() => { const t = toMin(it.time) + (it.min || 60); return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; })() : undefined;
      extra = { icon: C.icon, color: it.kind === 'imp' && (ck === 'perso' || it.own) ? it.color : C.color, label: C.label, end };
    }
    return { ...it, ...extra, m, hold: !!q && questKind(q) === 'hold', allDay: !!q && isAllDay(q), prio: !!q?.libKey && (state.profile.focus || []).includes(q.libKey) };
  }).sort((a, b) => a.m - b.m);
  const pillH = (it: TItem) => Math.round(Math.max(34, Math.min(130, 22 + (it.min || 15) * (it.q ? 0.8 : 0.35))));
  const pillIcon = (it: TItem) => {
    // en Vice : la même tuile que sur Day, remplie de la couleur de l'attribut
    const blip = it.q && state.ui === 'vice' ? viceBlip(it.q) : undefined;
    if (blip) return <span className="pill-blip" style={{ WebkitMaskImage: `url(${blip})`, maskImage: `url(${blip})`, backgroundImage: `url(${blip})` }} />;
    const src = it.q ? questIcon(it.q) : undefined;
    return src ? <img src={src} alt="" draggable={false} /> : <span>{it.icon}</span>;
  };
  const PH_COL = ['#64d2ff', '#30d158', '#ff9f0a', '#bf5af2', '#ffd60a'];
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  const openDay = (d: string) => { goDay(d); setView('jour'); scrollTo(0, 0); buzz(6); };
  const relDay = (d: string) => { const n = diffDays(c.today, d); return n === 0 ? 'Aujourd’hui' : n === 1 ? 'Demain' : cap(DAY_LONG[fromKey(d).getDay()]); };
  /* le prochain rendez-vous à partir de maintenant */
  const nextUp = (() => {
    for (let i = 0; i < 14; i++) {
      const d = addDays(c.today, i);
      const imp = schedOn(d).filter(x => !x.obj && (x.imp ? x.w === 'fort' : x.cat !== 'cours'));   // rappels et trucs importants, pas les cours
      const it = imp.find(x => !x.allDay && (i > 0 || toMin(x.time) >= nowMin - 15)) || (i > 0 ? imp[0] : undefined);
      if (it) return { d, it };
    }
    return null;
  })();
  const weekStart = addDays(sel, -((weekday(sel) + 6) % 7));
  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const selD = fromKey(sel);
  const goDay = (d: string) => { setSel(d); const x = fromKey(d); setMonth({ y: x.getFullYear(), m: x.getMonth() }); };

  const objsSorted = [...state.objectives].sort((a, b) => Number(a.done) - Number(b.done) || a.date.localeCompare(b.date));

  return (
    <div className="screen">
      {!part && <h1 className="screen-title">Agenda</h1>}
      {part !== 'objectifs' && <>

      {/* ---- Barre du haut, façon Calendrier d'Apple ---- */}
      <div className="ap-bar">
        {view !== 'semaine'
          ? <button className="ap-pill" onClick={() => { setView('semaine'); scrollTo(0, 0); }}>‹ Semaine</button>
          : <span className="ap-pill ap-arrows"><button aria-label="Semaine précédente" onClick={() => goDay(addDays(sel, -7))}>‹</button><button aria-label="Semaine suivante" onClick={() => goDay(addDays(sel, 7))}>›</button></span>}
        <span className="ap-pill ap-actions">
          {sel !== c.today && <button className="ap-txt" onClick={() => goDay(c.today)}>Aujourd’hui</button>}
          <button aria-label="Mois" onClick={() => setMonthOpen(true)}>▦</button>
          <button aria-label="Ajouter" onClick={() => setAddOpen(true)}>＋</button>
        </span>
      </div>


      {view === 'semaine' && (() => {
        const off = diffDays(state.arc.start, c.today);
        const inArcNow = off >= 0 && c.today <= arcEnd;
        const objOn = (d: string) => state.objectives.filter(o => !o.done && o.date === d);
        return (
          <div className="tw">
            <div className="wk-top">
              <h1 className="ap-title">{MONTHS[fromKey(week[3]).getMonth()]}</h1>
              <div className="seg wk-mode">
                <button className={wmode === 'carte' ? 'on' : ''} onClick={() => pickMode('carte')}>Carte</button>
                <button className={wmode === 'liste' ? 'on' : ''} onClick={() => pickMode('liste')}>Liste</button>
              </div>
            </div>
            {inArcNow && <p className="wk-phase">Phase {PHASES[phaseOf(off, state.arc.length)].name} · jour {off + 1} / {state.arc.length}</p>}
            {nextUp && week.includes(c.today) && (
              <button className="wk-next" style={{ ['--ic' as string]: nextUp.it.color }} onClick={nextUp.it.onClick || (() => openDay(nextUp.d))}>
                <span className="wk-next-ic">{nextUp.it.icon}</span>
                <span className="wk-next-tx"><small>Prochain</small><b>{nextUp.it.title}</b><em>{relDay(nextUp.d)}{nextUp.it.time ? `, ${nextUp.it.time}` : ''}{nextUp.it.min ? ` · ${fmtDur(nextUp.it.min)}` : ''}</em></span>
              </button>
            )}

            {wmode === 'carte' ? (<>
              <div className="tw-grid tw-head">
                {week.map(d => (
                  <button key={d} className={`tw-d ${d === c.today ? 'today' : ''} ${dayState(d)}`} style={(() => { const b = blockOn(study, d); const co = b && study ? courseOf(study, b.c) : undefined; return co ? { ['--ac' as string]: co.color } : undefined; })()} onClick={() => openDay(d)}>
                    <small>{WD_LETTER[weekday(d)]}</small><b>{fromKey(d).getDate()}</b>
                    {objOn(d).length > 0 && <i className="tw-flag" title={objOn(d).map(o => o.title).join(', ')}>🎯</i>}
                  </button>
                ))}
              </div>
              {study && (() => {
                const segs: { c0: number; n: number; co: string; name?: string; s: boolean; e: boolean }[] = [];
                week.forEach((d, i) => {
                  const b = blockOn(study, d); if (!b) return;
                  const last = segs[segs.length - 1], prev = blockOn(study, addDays(d, -1));
                  const an = arcs.find(a => a.c === b.c && a.from <= d && a.to >= d);
                  if (last && last.c0 + last.n === i && prev?.c === b.c) { last.n++; last.e = blockOn(study, addDays(d, 1))?.c !== b.c; }
                  else segs.push({ c0: i, n: 1, co: b.c, name: an?.name, s: prev?.c !== b.c, e: blockOn(study, addDays(d, 1))?.c !== b.c });
                });
                return segs.length > 0 && <div className="tw-grid tw-arcs">{segs.map((g, k) => { const co = courseOf(study, g.co); return co && (
                  <button key={k} className={`tw-arc ${g.s ? 'a-s' : ''} ${g.e ? 'a-e' : ''}`} style={{ gridColumn: `${g.c0 + 1} / span ${g.n}`, ['--ac' as string]: co.color }} onClick={() => setCourseInfo(co.id)}>
                    <b>{g.name ? (g.n > 1 ? `Arc ${g.name}` : g.name) : co.short}</b>
                  </button>); })}</div>;
              })()}
              <div className="tw-grid tw-cols">
                {week.map(d => {
                  const its = threadOf(d);
                  const pills = its.filter(it => !it.hold);
                  const holds = its.filter(it => it.hold);
                  const inArcD = d >= state.arc.start && d <= arcEnd;
                  const nextKey = d === c.today ? pills.find(it => it.kind === 'quest' && it.state === 'todo' && !it.allDay)?.key : undefined;
                  return (
                    <div key={d} className={`tw-col ${d === c.today ? 'today' : ''} ${d > c.today ? 'future' : ''}`}>
                      {pills.map(it => (
                        <button key={it.key} className={`tw-pill k-${it.kind} w-${it.w || 'normal'} ${it.state || ''} ${it.key === nextKey ? 'next' : ''} ${it.prio ? 'prio' : ''} ${it.allDay ? 'allday' : ''} ${peek?.key === it.key && peek.d === d ? 'peeked' : ''}`}
                          style={{ ['--ic' as string]: it.color, height: it.allDay ? 34 : it.w === 'discret' ? Math.max(26, Math.round(pillH(it) * .55)) : pillH(it) }} onClick={() => { setPeek({ d, key: it.key }); buzz(6); }} aria-label={it.title}>{pillIcon(it)}</button>
                      ))}
                      {pills.length === 0 && inArcD && <span className="tw-pill rest">💤</span>}
                      {holds.length > 0 && <span className={`tw-hold ${holds.every(h => h.state === 'ok') ? 'ok' : ''}`}>🛡 {holds.filter(h => h.state === 'ok').length}/{holds.length}</span>}
                    </div>
                  );
                })}
              </div>
            </>) : (
              <div className="wk-days">
                {week.map(d => {
                  const its = schedOn(d);
                  const r = d >= state.arc.start && d <= arcEnd ? evalDay(state, d) : null;
                  return (
                    <button key={d} className={`wk-day ${d === c.today ? 'today' : ''} ${d < c.today ? 'past' : ''}`} onClick={() => openDay(d)}>
                      <span className="wk-date"><small>{DAY_LONG[fromKey(d).getDay()].slice(0, 3)}</small><b>{fromKey(d).getDate()}</b></span>
                      <span className="wk-list">
                        {its.length === 0 && <span className="wk-free">Libre</span>}
                        {its.slice(0, 4).map(x => (
                          <span key={x.key} className={`wk-ev ${x.obj ? 'is-obj' : ''} w-${x.w || 'normal'}`} style={{ ['--ic' as string]: x.color }}>
                            <i />{x.time ? <em>{x.time}</em> : x.obj ? null : <em>Journée</em>}<span>{x.obj ? '🎯 ' : ''}{x.title}</span>
                          </span>
                        ))}
                        {its.length > 4 && <span className="wk-more">+{its.length - 4}</span>}
                      </span>
                      {r && r.scheduled > 0 && <span className={`wk-q ${r.perfect ? 'perfect' : ''}`} style={{ ['--p' as string]: String(r.done / r.scheduled) }}><span>{r.done}</span></span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {peek && (() => {
        const it = threadOf(peek.d).find(x => x.key === peek.key);
        if (!it) return null;
        const q = it.q;
        const canCheck = !!q && peek.d <= c.today && peek.d >= state.arc.start;
        const st = q ? STATS[q.stat] : null;
        return (
          <Portal><div className="pk-back" onClick={() => setPeek(null)}>
            <div className="pk" style={{ ['--ic' as string]: it.color }} onClick={e => e.stopPropagation()}>
              <span className="pk-ic">{pillIcon(it)}</span>
              <div className="pk-tx">
                <small>{q ? `Mission · ${st!.label}` : it.label || 'Rendez-vous'}</small>
                <b>{it.title}</b>
                <em>{relDay(peek.d)}{it.time ? `, ${it.time}${it.end ? ` – ${it.end}` : ''}` : q ? '' : ', toute la journée'}{q ? ` · +${RANK_XP[q.rank]} XP` : it.min ? ` · ${fmtDur(it.min)}` : ''}{it.prio ? ' · ★ ta racine' : ''}</em>
                <span className={`pk-st ${it.state || ''}`}>{q ? (it.state === 'ok' ? '✓ Faite' : it.state === 'miss' ? '✗ Ratée' : peek.d > c.today ? 'Prévue' : 'À faire') : ''}</span>
              </div>
              <div className="pk-act">
                {canCheck && <button className="btn primary sm" onClick={() => { toggleQuest(q!, peek.d); setPeek(null); }}>{it.state === 'ok' ? 'Décocher' : 'Valider'}</button>}
                {q ? <button className="btn ghost sm" onClick={() => { setGuide(q); setPeek(null); }}>Guide</button>
                  : it.onClick && <button className="btn ghost sm" onClick={() => { it.onClick!(); setPeek(null); }}>Modifier</button>}
                <button className="btn ghost sm" onClick={() => { setPeek(null); openDay(peek.d); }}>Voir le jour</button>
              </div>
            </div>
          </div></Portal>
        );
      })()}

      {view === 'mois' && <>
        <div className="mo-top">
          <h1 className="ap-title">{MONTHS[month.m]}{month.y !== fromKey(c.today).getFullYear() ? ` ${month.y}` : ''}</h1>
          <span className="ap-pill ap-arrows"><button aria-label="Mois précédent" onClick={() => shift(-1)}>‹</button><button aria-label="Mois suivant" onClick={() => shift(1)}>›</button></span>
        </div>
        <p className="mo-hint">Pince pour changer d’affichage, touche un jour pour l’ouvrir.</p>
        {study && (() => {
          const st = study; const tot: Record<string, number> = {};
          st.plan.forEach(b => { tot[b.c] = (tot[b.c] || 0) + b.h; });
          const order = [...st.courses].sort((a, b) => (st.exams.find(e => e.c === a.id)?.d || '9').localeCompare(st.exams.find(e => e.c === b.id)?.d || '9'));
          return (
            <div className="ses-legend" aria-label="Plan de session">
              {order.map(co => {
                const ex = st.exams.find(e => e.c === co.id); const j = ex ? Math.round((fromKey(ex.d).getTime() - fromKey(c.today).getTime()) / 864e5) : null;
                return <button key={co.id} className="ses-c" style={{ ['--ac' as string]: co.color }} onClick={() => setCourseInfo(co.id)}><i /><b>{co.short}</b><small>{fmtH(tot[co.id] || 0)}{j !== null && j >= 0 ? ` · J-${j}` : ''}</small></button>;
              })}
            </div>
          );
        })()}
        <div className="ap-wd">{WD.map((w, i) => <span key={i}>{w}</span>)}</div>
        <div className={`ap-grid zs zs-${zoomRef.current} ${study ? 'has-arcs' : ''}`} ref={gridRef}>
          {study && (() => {
            // arcs : suites de jours consacrés au même cours, coupées à chaque fin de semaine
            const st = study, segs: { r: number; c0: number; n: number; co: string; s: boolean; e: boolean; done: boolean }[] = [];
            cells.forEach((d, i) => {
              const b = d ? blockOn(st, d) : undefined; if (!d || !b) return;
              const r = Math.floor(i / 7), col = i % 7, last = segs[segs.length - 1];
              const prev = blockOn(st, addDays(d, -1));
              if (last && last.r === r && last.c0 + last.n === col && prev?.c === b.c) { last.n++; last.e = blockOn(st, addDays(d, 1))?.c !== b.c; last.done = last.done && !!st.done?.[`${d}:${b.c}`]; }
              else segs.push({ r, c0: col, n: 1, co: b.c, s: prev?.c !== b.c, e: blockOn(st, addDays(d, 1))?.c !== b.c, done: !!st.done?.[`${d}:${b.c}`] });
            });
            return <div className="ap-arcs" aria-hidden style={{ gridTemplateRows: `repeat(${Math.ceil(cells.length / 7)}, 1fr)` }}>
              {segs.map((g, k) => { const co = courseOf(st, g.co); const dd = cells[g.r * 7 + g.c0]!; const an = arcs.find(a => a.c === g.co && a.from <= dd && a.to >= dd); return co && <span key={k} className={`ap-arc ${g.s ? 'a-s' : ''} ${g.e ? 'a-e' : ''} ${g.done ? 'done' : ''} ${an ? '' : 'mini'}`} style={{ gridRow: g.r + 1, gridColumn: `${g.c0 + 1} / span ${g.n}`, ['--ac' as string]: co.color }}><b>{an ? an.name : co.short}</b></span>; })}
            </div>;
          })()}
          {cells.map((d, i) => {
            if (!d) return <span key={i} className="ap-cell empty" />;
            const all = itemsOn(d);
            const its = all.filter(x => x.kind !== 'quest' && !(x.own && x.ck === 'etude'));
            const qs = all.filter(x => x.kind === 'quest');
            const st = dayState(d);
            const wk = weekday(d) === 0 || weekday(d) === 6;
            return (
              <button key={i} className={`ap-cell ${wk ? 'we' : ''} ${d === c.today ? 'today' : ''} ${d === sel ? 'sel' : ''}`} onClick={() => { setSel(d); setView('jour'); scrollTo(0, 0); }}>
                <span className="ap-n">{fromKey(d).getDate()}</span>
                {st && <i className={`ap-dot ${st}`} />}
                {study?.exams.some(e => e.d === d) && <span className="ap-exam" style={{ ['--ac' as string]: courseOf(study, study.exams.find(e => e.d === d)!.c)?.color }}>📝</span>}
                {qs.length > 0 && <span className="ap-qdots">{qs.map(x => <i key={x.key} className={x.state} style={{ ['--ic' as string]: x.color }} />)}</span>}
                <span className="ap-chips">
                  {its.map(x => <span key={x.key} className={`ap-chip k-${x.kind} w-${x.w || 'normal'}`} style={{ ['--ic' as string]: x.color, ['--cl' as string]: String(Math.max(1, Math.min(4, Math.round((x.min || 60) / 45)))) }}><span>{x.title}</span>{x.time && <em>{x.time}</em>}</span>)}
                  {qs.length > 0 && <span className="ap-qchips">{qs.map(x => <span key={x.key} className={`ap-qchip ${x.state || ''}`} style={{ ['--ic' as string]: x.color }}>{x.state === 'ok' ? '✓ ' : ''}{x.title}</span>)}</span>}
                </span>
              </button>
            );
          })}
        </div>
      </>}


      {view === 'jour' && (() => {
        const its = schedOn(sel);
        const timed = its.filter(x => !x.allDay && x.time);
        const allDay = its.filter(x => x.allDay);
        // la grille commence juste avant le premier rendez-vous (ou maintenant, aujourd'hui)
        const startH = Math.max(0, Math.min(...timed.map(x => Math.floor(toMin(x.time) / 60)), sel === c.today ? Math.floor(nowMin / 60) : 24) - 1);
        const endH = Math.min(24, Math.max(startH + 4, ...timed.map(x => Math.ceil((toMin(x.time) + x.min) / 60))) + 1);
        const PX = 1.1;   // pixels par minute
        // colonnes pour les rendez-vous qui se chevauchent
        const lanes: number[] = []; const lane = timed.map(x => { const s0 = toMin(x.time); let l = lanes.findIndex(e => e <= s0); if (l < 0) { l = lanes.length; lanes.push(0); } lanes[l] = s0 + x.min; return l; });
        const nL = Math.max(1, lanes.length);
        return (
          <div className="cv-dayview dv">
            <h1 className="ap-title">{cap(DAY_LONG[selD.getDay()])} {selD.getDate()}{sel === c.today && <small className="dv-today"> aujourd’hui</small>}</h1>
            <div className="cv-week">
              {week.map(d => (
                <button key={d} className={`cv-wd ${d === sel ? 'sel' : ''} ${d === c.today ? 'today' : ''}`} onClick={() => goDay(d)}>
                  <small>{WD_LETTER[weekday(d)]}</small><b>{fromKey(d).getDate()}</b><i style={{ opacity: schedOn(d).length ? 1 : 0 }} />
                </button>
              ))}
            </div>
            {(() => {
              const ms = threadOf(sel).filter(x => x.kind === 'quest');
              const canCheck = sel <= c.today && sel >= state.arc.start;
              return ms.length > 0 && (
                <div className="dv-missions">
                  <small>Missions du jour · {ms.filter(x => x.state === 'ok').length}/{ms.length}</small>
                  <div className="dv-mrow">
                    {ms.map(x => (
                      <button key={x.key} className={`tw-pill ${x.state || ''} ${x.prio ? 'prio' : ''}`} style={{ ['--ic' as string]: x.color }} aria-label={x.title}
                        onClick={() => canCheck && x.q ? toggleQuest(x.q, sel) : x.onClick?.()}>{pillIcon(x)}</button>
                    ))}
                  </div>
                </div>
              );
            })()}
            {allDay.length > 0 && (
              <div className="dv-all">
                {allDay.map(x => <button key={x.key} className="dv-allev" style={{ ['--ic' as string]: x.color }} onClick={x.onClick}>{x.icon} {x.title}</button>)}
              </div>
            )}
            {timed.length === 0 && allDay.length === 0 && <p className="ap-empty">Journée libre. Touche ＋ pour ajouter un cours, un entraînement ou un rappel.</p>}
            {timed.length > 0 && (
              <div className="dv-grid" style={{ height: (endH - startH) * 60 * PX }}>
                {Array.from({ length: endH - startH + 1 }, (_, i) => (
                  <span key={i} className="dv-h" style={{ top: i * 60 * PX }}><em>{String(startH + i).padStart(2, '0')}:00</em></span>
                ))}
                {sel === c.today && nowMin >= startH * 60 && nowMin <= endH * 60 && <span className="dv-now" style={{ top: (nowMin - startH * 60) * PX }} />}
                {timed.map((x, i) => {
                  const top = (toMin(x.time) - startH * 60) * PX, h = Math.max(30, x.min * PX - 3);
                  return (
                    <button key={x.key} className={`dv-ev ${h < 50 ? 'short' : ''} w-${x.w || 'normal'}`} onClick={x.onClick}
                      style={{ ['--ic' as string]: x.color, top, height: h, left: `calc(52px + (100% - 52px) * ${lane[i] / nL})`, width: `calc((100% - 52px) / ${nL} - 4px)` }}>
                      <b>{x.icon} {x.title}</b><small>{x.time}{x.end ? ` – ${x.end}` : ''} · {x.label}</small>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {monthOpen && (
        <Portal><div className="tm-back" onClick={() => setMonthOpen(false)}>
          <div className="tm-sheet" onClick={e => e.stopPropagation()} style={{ transform: pull ? `translateY(${Math.max(-80, pull) * (pull < 0 ? 0.35 : 1)}px)` : undefined, transition: pull ? 'none' : undefined }}
            onClickCapture={e => { if (dragged.current) { e.stopPropagation(); e.preventDefault(); dragged.current = false; } }}
            onPointerDown={e => { pullRef.current = { y: e.clientY, id: e.pointerId }; dragged.current = false; }}
            onPointerMove={e => { const r = pullRef.current; if (!r) return; const dy = e.clientY - r.y; if (!dragged.current && Math.abs(dy) > 8) { dragged.current = true; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* */ } } if (dragged.current) setPull(dy); }}
            onPointerUp={() => { const d = pull; pullRef.current = null; if (d < -40) bigMonth(); else if (d > 90) { setMonthOpen(false); setPull(0); } else setPull(0); }}
            onPointerCancel={() => { pullRef.current = null; dragged.current = false; setPull(0); }}>
            <button className="tm-grab" aria-label="Agrandir le mois" onClick={bigMonth} />
            <div className="tm-top">
              <b>{MONTHS[month.m]} <em>{month.y}</em></b>
              <span><button aria-label="Mois précédent" onClick={() => shift(-1)}>‹</button><button aria-label="Mois suivant" onClick={() => shift(1)}>›</button></span>
            </div>
            <div className="tm-wd">{WD.map((w, i) => <span key={i}>{w}</span>)}</div>
            <div className="tm-grid">
              {cells.map((d, i) => {
                if (!d) return <span key={i} />;
                const its = schedOn(d);
                const st = dayState(d);
                return (
                  <button key={i} className={`tm-cell ${d === c.today ? 'today' : ''} ${st} ${blockOn(study, d) ? 'has-arc' : ''}`} style={{ ['--ac' as string]: (() => { const b = blockOn(study, d); return b ? courseOf(study!, b.c)?.color : undefined; })() }} onClick={() => { setMonthOpen(false); openDay(d); }}>
                    <b>{fromKey(d).getDate()}</b>
                    <span className="tm-dots">{its.slice(0, 6).map(it => <i key={it.key} className="ok" style={{ ['--ic' as string]: it.color }} />)}</span>
                  </button>
                );
              })}
            </div>
            <p className="tw-legend"><i className="gold" /> toutes tes quêtes faites</p>
          </div>
        </div></Portal>
      )}

      {courseInfo && study && (() => {
        const st = study, co = courseOf(st, courseInfo); if (!co) return null;
        const bl = st.plan.filter(b => b.c === co.id), ex = st.exams.filter(e => e.c === co.id);
        const tot = bl.reduce((a, b) => a + b.h, 0), done = bl.filter(b => st.done?.[`${b.d}:${b.c}`]).reduce((a, b) => a + b.h, 0);
        return (
          <Modal open onClose={() => setCourseInfo(null)} title={co.name.toUpperCase()}>
            <div className="ses-info" style={{ ['--ac' as string]: co.color }}>
              <div className="ses-head"><i /><div><b>{co.short}</b>{co.tier && <small>{co.tier}</small>}</div><span>{fmtH(done)} / {fmtH(tot)}</span></div>
              <div className="ses-bar"><i style={{ width: `${tot ? done / tot * 100 : 0}%` }} /></div>
              {ex.map((e, i) => <p key={i} className="ses-ex">📝 Examen {prettyDate(e.d)}, {e.s.replace(':', 'h')}–{e.e.replace(':', 'h')}</p>)}
              {co.strat && <p className="ses-strat">{co.strat}</p>}
              <div className="ses-blocks">
                {bl.map(b => {
                  const k = `${b.d}:${b.c}`, ok = !!st.done?.[k];
                  return (
                    <button key={k} className={`ses-b ${ok ? 'ok' : ''} ${b.d === c.today ? 'today' : ''} ${b.d < c.today && !ok ? 'past' : ''}`} onClick={() => toggleBlock(k, !ok)}>
                      <span className="ses-ck">{ok ? '✓' : ''}</span>
                      <span className="ses-bt"><small>{prettyDate(b.d)} · {fmtH(b.h)}</small>{b.note}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </Modal>
        );
      })()}

      {addOpen && (
        <Modal open onClose={() => setAddOpen(false)} title="AJOUTER">
          <div className="ap-add">
            <button className="btn ghost" onClick={() => { setAddOpen(false); setEvEdit({ title: '', date: sel, time: '09:00', dur: 60, repeat: 'none', cat: 'cours' }); }}>🎓 Un cours, un entraînement, le boulot…</button>
            <button className="btn ghost" onClick={() => { setAddOpen(false); setEvEdit({ title: '', date: sel, time: '18:00', dur: 15, repeat: 'none', cat: 'rappel' }); }}>🔔 Un rappel</button>
            <button className="btn ghost" onClick={() => { setAddOpen(false); setObEdit({ title: '', date: sel, stat: 'discipline' }); }}>🎯 Un objectif</button>
            <button className="btn ghost" onClick={() => { setAddOpen(false); setImpOpen(true); }}> Importer mon calendrier Apple</button>
          </div>
        </Modal>
      )}

      </>}
      {part !== 'calendrier' && <>
      {/* ---- Objectifs ---- */}
      <Panel label="MES OBJECTIFS" right={<span className="mono small">{state.objectives.filter(o => o.done).length}/{state.objectives.length}</span>}>
        {objsSorted.length === 0 && <p className="muted small">Ajoute ce que tu veux avoir accompli à une date (ex : « courir 5 km sans m’arrêter » pour le jour 66). Ils apparaissent dans le calendrier.</p>}
        <div className="objs">
          {objsSorted.map(o => {
            const left = diffDays(c.today, o.date);
            return (
              <div key={o.id} className={`obj ${o.done ? 'done' : ''}`} style={{ ['--tc' as string]: STATS[o.stat || 'discipline'].color }}>
                <button className="obj-check" onClick={() => update(s => ({ ...s, objectives: s.objectives.map(x => x.id === o.id ? { ...x, done: !x.done } : x) }))}>{o.done ? '✓' : ''}</button>
                <div className="obj-main">
                <button className="obj-body" onClick={() => setObEdit(o)}>
                  <b>{o.title}</b>
                  <small>{STATS[o.stat || 'discipline'].icon} {STATS[o.stat || 'discipline'].label}, {o.done ? 'atteint' : left > 0 ? `dans ${left} j` : left === 0 ? 'aujourd’hui' : `dépassé de ${-left} j`}, {prettyDate(o.date)}</small>
                </button>
                {o.tpl && OBJ[o.tpl] && OBJ[o.tpl].links.length > 0 && (
                  <small className="obj-links" style={{ color: TIERS[OBJ[o.tpl].tier].color }}>{TIERS[OBJ[o.tpl].tier].icon} {OBJ[o.tpl].tier === 'racine' ? 'Racine' : 'Fondation'}, pèse sur {OBJ[o.tpl].links.map(l => OBJ[l.to].short.toLowerCase()).join(', ')}</small>
                )}
                {o.tpl && OBJ[o.tpl] && (
                  <div className="obj-guides">
                    {OBJ[o.tpl].quests.filter(k => LIB[k]).map(k => {
                      const mine = state.quests.find(q => !q.archived && q.libKey === k);
                      const q = mine || questFromLib(k, 0, c.today, null, `Une des quêtes qui mènent à « ${o.title} ».`)!;
                      return <button key={k} className="obj-g" onClick={() => setGuide(q)}>📖 {LIB[k].icon} {LIB[k].levels[0].name.split(' (')[0]}{mine ? '' : ' (hors programme)'}</button>;
                    })}
                  </div>
                )}
                </div>
              </div>
            );
          })}
        </div>
        <button className="btn ghost" style={{ marginTop: 10 }} onClick={() => setObEdit({ title: '', date: arcEnd, stat: 'discipline' })}>+ Nouvel objectif</button>
      </Panel>

      </>}
      {part !== 'objectifs' && <>
      {/* ---- Import Calendrier Apple ---- */}
      {(part !== 'calendrier' || impOpen) && <Modal open onClose={() => setImpOpen(false)} title="CALENDRIERS"><div>
        <p className="muted small">Importe ton calendrier (boulot, cours, entraînements) pour voir tes journées chargées directement dans NMB, à côté de tes quêtes.</p>
        {study && (
          <div className="imp-cal" style={{ borderLeftColor: study.courses[0]?.color }}>
            <div><b>📚 {study.name}</b><small>Plan de session · {study.plan.length} jours de révision, {study.exams.length} examens</small></div>
            <button className="btn ghost danger" onClick={() => update(s => ({ ...s, study: undefined }))}>Retirer</button>
          </div>
        )}
        {(state.calendars || []).map(cal => (
          <div key={cal.id} className="imp-cal" style={{ borderLeftColor: cal.color }}>
            <div><b>{cal.name}</b><small>{cal.items.length} événements, {cal.url ? `abonné · à jour ${cal.syncedAt ? new Date(cal.syncedAt).toLocaleTimeString('fr-BE', { hour: '2-digit', minute: '2-digit' }) : ''}` : `importé le ${prettyDate(cal.importedAt)}`}</small></div>
            <div className="imp-cats">{(['auto', ...CAT_KEYS] as const).map(k => <button key={k} className={`imp-cb ${(cal.cat || 'auto') === k ? 'on' : ''}`} style={k !== 'auto' ? { ['--cc' as string]: CATS[k].color } : undefined} onClick={() => update(s => ({ ...s, calendars: (s.calendars || []).map(x => x.id === cal.id ? { ...x, cat: k } : x) }))}>{k === 'auto' ? '✨ Auto' : `${CATS[k].icon} ${CATS[k].label}`}</button>)}</div>
            <div className="imp-w">{WEIGHTS.map(w => <button key={w.k} className={`imp-wb ${(cal.weight || 'normal') === w.k ? 'on' : ''}`} onClick={() => update(s => ({ ...s, calendars: (s.calendars || []).map(x => x.id === cal.id ? { ...x, weight: w.k } : x) }))}>{w.label}</button>)}</div>
            {cal.url && <button className="btn ghost" aria-label="Actualiser" onClick={() => { setSubBusy(true); syncSub(cal.url!).catch(e => flash((e as Error).message)).finally(() => setSubBusy(false)); }}>⟳</button>}
            <button className="btn ghost danger" onClick={() => update(s => ({ ...s, calendars: (s.calendars || []).filter(x => x.id !== cal.id) }))}>Retirer</button>
          </div>
        ))}
        <div className="sub-row field">
          <input className="input" inputMode="url" autoCapitalize="off" autoCorrect="off" spellCheck={false} placeholder="Lien d’abonnement (https:// ou webcal://)" value={subUrl} onChange={e => setSubUrl(e.target.value)} />
          <button className="btn primary" disabled={subBusy || !subUrl.trim()} onClick={subscribe}>{subBusy ? '…' : 'S’abonner'}</button>
        </div>
        <p className="muted small" style={{ margin: '6px 0 0' }}>Horaire d’école, planning de boulot, calendrier Google ou iCloud partagé : colle son lien, il se met à jour tout seul.</p>
        <button className="btn ghost" style={{ width: '100%', marginTop: 10 }} onClick={() => fileRef.current?.click()}> Importer un fichier (.ics ou page de révision .html)</button>
        <input ref={fileRef} type="file" hidden onChange={e => { const f = e.target.files?.[0]; if (f) importFile(f); e.target.value = ''; }} />
        {msg && <p className="mono" style={{ marginTop: 10, color: 'var(--accent)' }}>{msg}</p>}
        <button className="link-btn" onClick={() => setShowHelp(!showHelp)}>{showHelp ? '▾' : '▸'} Comment exporter mon calendrier depuis Apple ?</button>
        {showHelp && (
          <ol className="help-steps">
            <li><b>Sur ton Mac</b>, ouvre l’app <b>Calendrier</b>.</li>
            <li>Dans la liste à gauche, clique sur le calendrier à importer (ex. « Travail »).</li>
            <li>Menu <b>Fichier → Exporter → Exporter…</b> et enregistre le fichier <b>.ics</b>.</li>
            <li>Ici, touche <b>Importer un calendrier</b> et choisis ce fichier. Sur iPhone : envoie-toi le fichier (AirDrop, iCloud Drive) puis importe-le depuis l’app Fichiers.</li>
            <li>Ton planning a changé ? Réimporte le même calendrier : il remplace l’ancien.</li>
          </ol>
        )}
        <p className="muted small" style={{ marginTop: 8 }}>L’app Calendrier de l’iPhone ne sait pas exporter : passe par le Mac. Le fichier reste sur ton appareil.</p>
      </div></Modal>}
      </>}

      {evEdit && (
        <Modal open onClose={() => setEvEdit(null)} title={evEdit.id ? 'MODIFIER' : 'NOUVEAU RAPPEL / ÉVÉNEMENT'}>
          <div className="field"><span>Type</span>
            <div className="chips">{CAT_KEYS.map(k => <Chip key={k} active={guessCat(evEdit.title || '', evEdit.cat) === k} onClick={() => setEvEdit({ ...evEdit, cat: k })}>{CATS[k].icon} {CATS[k].label}</Chip>)}</div>
          </div>
          <label className="field"><span>Titre</span><input value={evEdit.title || ''} onChange={e => setEvEdit({ ...evEdit, title: e.target.value })} placeholder="ex : Cours de maths, Entraînement, Payer le loyer…" autoFocus /></label>
          <div className="row2">
            <label className="field mini"><span>Date</span><input type="date" value={evEdit.date} onChange={e => setEvEdit({ ...evEdit, date: e.target.value })} /></label>
            <label className="field mini"><span>Heure</span><input type="time" value={evEdit.time || ''} onChange={e => setEvEdit({ ...evEdit, time: e.target.value || undefined })} /></label>
          </div>
          <div className="field" style={{ marginTop: 12 }}><span>Durée</span>
            <div className="chips">{[15, 30, 60, 90, 120, 180, 240, 480].map(m => <Chip key={m} active={(evEdit.dur || 60) === m} onClick={() => setEvEdit({ ...evEdit, dur: m })}>{m < 60 ? `${m} min` : `${m / 60} h`}</Chip>)}</div>
          </div>
          <div className="field" style={{ marginTop: 12 }}><span>Répétition</span>
            <div className="chips">{([['none', 'Une fois'], ['daily', 'Tous les jours'], ['weekly', 'Chaque semaine']] as const).map(([k, l]) => <Chip key={k} active={evEdit.repeat === k} onClick={() => setEvEdit({ ...evEdit, repeat: k })}>{l}</Chip>)}</div>
          </div>
          <label className="field"><span>Note</span><input value={evEdit.note || ''} onChange={e => setEvEdit({ ...evEdit, note: e.target.value })} /></label>
          <div className="modal-actions">
            {evEdit.id && <button className="btn ghost danger" onClick={() => { update(s => ({ ...s, events: s.events.filter(x => x.id !== evEdit.id) })); setEvEdit(null); }}>Supprimer</button>}
            <button className="btn primary" disabled={!evEdit.title?.trim() || !evEdit.date} onClick={() => saveEvent(evEdit)}>Enregistrer</button>
          </div>
        </Modal>
      )}

      {obEdit && (
        <Modal open onClose={() => setObEdit(null)} title={obEdit.id ? 'MODIFIER L’OBJECTIF' : 'NOUVEL OBJECTIF'}>
          {!obEdit.id && (
            <div className="field"><span>Choisir dans le catalogue (facultatif)</span>
              <div className="obj-cat">
                {OBJECTIVES.map((o, i) => (
                  <div key={o.k}>
                    {o.tier !== OBJECTIVES[i - 1]?.tier && <div className="opt-group" style={{ color: TIERS[o.tier].color }}><b>{TIERS[o.tier].icon} {TIERS[o.tier].label}</b></div>}
                    <button className={`obj-tpl ${obEdit.tpl === o.k ? 'on' : ''}`} onClick={() => setObEdit({ ...obEdit, tpl: obEdit.tpl === o.k ? undefined : o.k, title: o.title, stat: o.stat })}>
                      <span>{o.icon}</span><span style={{ flex: 1 }}>{o.title}</span>{influence(o.k).length >= 3 && <small className="muted">→ {influence(o.k).length}</small>}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
          {!obEdit.id && obEdit.tpl && (() => {
            const have = new Set(state.quests.filter(q => !q.archived).map(q => q.libKey));
            const miss = OBJ[obEdit.tpl].quests.filter(k => !have.has(k) && LIB[k]).slice(0, 2);
            return miss.length > 0 ? (
              <button className={`add-q ${addQuests ? 'on' : ''}`} onClick={() => setAddQuests(!addQuests)}>
                <span className="check">{addQuests ? '✓' : ''}</span>
                <span>Ajouter à mon programme les quêtes qui y mènent : {miss.map(k => `${LIB[k].icon} ${LIB[k].levels[0].name}`).join(', ')}</span>
              </button>
            ) : <p className="muted small" style={{ marginBottom: 12 }}>✓ Les quêtes qui mènent à cet objectif sont déjà dans ton programme.</p>;
          })()}
          <label className="field"><span>Objectif</span><input value={obEdit.title || ''} onChange={e => setObEdit({ ...obEdit, title: e.target.value })} placeholder="ex : Courir 5 km sans m’arrêter" autoFocus /></label>
          <label className="field"><span>Pour le</span><input type="date" value={obEdit.date} onChange={e => setObEdit({ ...obEdit, date: e.target.value })} /></label>
          <div className="field"><span>Domaine</span>
            <div className="chips">{STAT_KEYS.map((k: StatKey) => <Chip key={k} active={(obEdit.stat || 'discipline') === k} color={STATS[k].color} onClick={() => setObEdit({ ...obEdit, stat: k })}>{STATS[k].icon} {STATS[k].label}</Chip>)}</div>
          </div>
          <div className="chips" style={{ marginBottom: 12 }}>
            <Chip onClick={() => setObEdit({ ...obEdit, date: addDays(state.arc.start, 32) })}>Mi-parcours</Chip>
            <Chip onClick={() => setObEdit({ ...obEdit, date: arcEnd })}>Fin de l’arc</Chip>
          </div>
          <label className="field"><span>Note</span><input value={obEdit.note || ''} onChange={e => setObEdit({ ...obEdit, note: e.target.value })} /></label>
          <div className="modal-actions">
            {obEdit.id && <button className="btn ghost danger" onClick={() => { update(s => ({ ...s, objectives: s.objectives.filter(x => x.id !== obEdit.id) })); setObEdit(null); }}>Supprimer</button>}
            <button className="btn primary" disabled={!obEdit.title?.trim() || !obEdit.date} onClick={() => saveObj(obEdit)}>Enregistrer</button>
          </div>
        </Modal>
      )}
      {guide && <QuestDetail q={guide} state={state} c={c} update={update} onClose={() => setGuide(null)} />}
    </div>
  );
}
