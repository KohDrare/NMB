import { useEffect, useState } from 'react';
import type { CalEvent, Objective, Quest, State, StatKey } from '../lib/types';
import { QuestDetail } from '../components/QuestDetail';
import type { Computed } from '../lib/game';
import { MILESTONES, RANK_XP, STATS, STAT_KEYS, changesOn, evalDay, isDone, questsForDay } from '../lib/game';
import { PHASES, phaseOf, phaseStarts } from '../lib/program';
import { useRef } from 'react';
import { addDays, diffDays, fromKey, prettyDate, toKey, weekday, DAY_LONG } from '../lib/dates';
import { CAL_COLORS, parseIcs, type ImportedItem } from '../lib/icsimport';
import { OBJECTIVES, OBJ, TIERS, influence } from '../lib/objectives';
import { LIB } from '../lib/library';
import { questFromLib } from '../lib/program';
import { buzz, uid } from '../lib/store';
import { dayMinute } from '../lib/game';
import { isAllDay, questKind } from '../lib/focus';
import { questIcon } from '../components/QuestArt';
import { Chip, Modal, Panel, RankBadge } from '../components/ui';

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
  const [sel, setSel] = useState(c.today);
  const [month, setMonth] = useState(() => { const d = fromKey(c.today); return { y: d.getFullYear(), m: d.getMonth() }; });
  const [evEdit, setEvEdit] = useState<Partial<CalEvent> | null>(null);
  const [obEdit, setObEdit] = useState<Partial<Objective> | null>(null);
  const [addQuests, setAddQuests] = useState(true);
  const [showHelp, setShowHelp] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [guide, setGuide] = useState<Quest | null>(null);
  const [msg, setMsg] = useState('');
  const [view, setView] = useState<'semaine' | 'jour' | 'mois'>('semaine');
  const [monthOpen, setMonthOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  /* Zoom du mois au pincement (0 = compact, 1 = détaillé).
     Pour que ce soit fluide, on ne re-dessine pas React pendant le geste :
     on change seulement une variable CSS (--z) à chaque image, et le point
     sous les doigts reste à sa place. */
  const zoomRef = useRef((() => { try { return Math.max(0, Math.min(1, Number(localStorage.getItem('nmb.calZoom')) || 0)); } catch { return 0; } })());
  const gridRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = gridRef.current; if (!el) return;
    el.style.setProperty('--z', String(zoomRef.current));
    const wk = () => el.style.setProperty('--wk', `${Math.max(300, Math.round((window.visualViewport?.height || innerHeight) - 210))}px`);
    wk(); addEventListener('resize', wk);
    let d0 = 0, z0 = 0, raf = 0, target = zoomRef.current, midY = 0, anchor = 0;
    const apply = () => {
      raf = 0;
      el.style.setProperty('--z', target.toFixed(4));
      zoomRef.current = target;
      const r = el.getBoundingClientRect();                 // garde le point pincé sous les doigts
      const off = r.top + anchor * r.height - midY;
      if (Math.abs(off) > .5) window.scrollBy(0, off);
    };
    const setZ = (z: number, y: number) => {
      const r = el.getBoundingClientRect();
      midY = y; anchor = Math.max(0, Math.min(1, (y - r.top) / r.height));
      target = Math.max(0, Math.min(1, z));
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const save = () => { try { localStorage.setItem('nmb.calZoom', String(zoomRef.current)); } catch { /* */ } };
    const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const ts = (e: TouchEvent) => { if (e.touches.length === 2) { d0 = dist(e.touches); z0 = zoomRef.current; el.classList.add('pinching'); e.preventDefault(); } };
    const tm = (e: TouchEvent) => {
      if (e.touches.length === 2 && d0) {
        e.preventDefault();
        const k = dist(e.touches) / d0;
        setZ(z0 + Math.log2(k) * .35, (e.touches[0].clientY + e.touches[1].clientY) / 2);
      }
    };
    const te = (e: TouchEvent) => { if (e.touches.length < 2 && d0) { d0 = 0; el.classList.remove('pinching'); save(); } };
    const gs = (e: Event) => e.preventDefault();              // Safari : pas de zoom de la page
    let wt = 0;
    const wh = (e: WheelEvent) => { if (e.ctrlKey) { e.preventDefault(); setZ(target - e.deltaY * .005, e.clientY); clearTimeout(wt); wt = window.setTimeout(save, 300); } }; // trackpad
    el.addEventListener('touchstart', ts, { passive: false }); el.addEventListener('touchmove', tm, { passive: false }); el.addEventListener('touchend', te); el.addEventListener('touchcancel', te);
    el.addEventListener('gesturestart', gs); el.addEventListener('gesturechange', gs); el.addEventListener('wheel', wh, { passive: false });
    return () => { removeEventListener('resize', wk); cancelAnimationFrame(raf); el.removeEventListener('touchstart', ts); el.removeEventListener('touchmove', tm); el.removeEventListener('touchend', te); el.removeEventListener('touchcancel', te); el.removeEventListener('gesturestart', gs); el.removeEventListener('gesturechange', gs); el.removeEventListener('wheel', wh); };
  }, [view, part]); // eslint-disable-line react-hooks/exhaustive-deps
  const [impOpen, setImpOpen] = useState(false);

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
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 6000); };
  const calsOn = (d: string): (ImportedItem & { color: string; cal: string })[] =>
    (state.calendars || []).flatMap(cal => cal.items.filter(i => i.date === d).map(i => ({ ...i, color: cal.color, cal: cal.name })));

  type Item = { key: string; slot: SlotK; time?: string; min?: number; q?: Quest; icon: string; title: string; sub?: string; state?: 'ok' | 'miss' | 'todo'; color?: string; kind: 'quest' | 'event' | 'imp' | 'obj'; onClick?: () => void };
  const itemsOn = (d: string): Item[] => {
    const off = diffDays(state.arc.start, d);
    const arc = off >= 0 && d <= arcEnd;
    const out: Item[] = [];
    if (arc) for (const q of questsForDay(state, d)) {
      const ok = isDone(q, state.log[d]?.[q.id]);
      out.push({ key: 'q' + q.id, kind: 'quest', q, slot: slotOfQuest(q), min: (q.libKey && LIB[q.libKey]?.minutes) || 15, icon: q.icon, title: q.name + (q.target ? ` ${q.target} ${q.unit || ''}` : ''),
        sub: `${STATS[q.stat].short}, +${RANK_XP[q.rank]} XP`, color: STATS[q.stat].color,
        state: ok ? 'ok' : d < c.today ? 'miss' : 'todo', onClick: () => setGuide(q) });
    }
    for (const e of eventsOn(state, d)) out.push({ key: 'e' + e.id, kind: 'event', slot: slotOfTime(e.time), time: e.time, min: e.dur || 60, icon: '🔔', title: e.title,
      sub: [e.time, e.repeat === 'daily' ? 'tous les jours' : e.repeat === 'weekly' ? 'chaque semaine' : ''].filter(Boolean).join(', '), color: 'var(--warn)', onClick: () => setEvEdit(e) });
    for (const [i, e] of calsOn(d).entries()) out.push({ key: 'c' + i, kind: 'imp', slot: e.allDay ? 'any' : slotOfTime(e.time), time: e.time, min: e.allDay ? 0 : spanMin(e.time, e.end), icon: '📅', title: e.title,
      sub: [e.allDay ? 'toute la journée' : e.time && (e.end ? `${e.time} → ${e.end}` : e.time), e.cal].filter(Boolean).join(', '), color: e.color });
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
  /* ---- Fils de la journée : quêtes et rendez-vous dans l'ordre, sans les règles « à tenir » ---- */
  type TItem = Item & { m: number; hold?: boolean; allDay?: boolean; prio?: boolean };
  const threadOf = (d: string): TItem[] => itemsOn(d).filter(it => it.kind !== 'obj').map(it => {
    const q = it.q;
    const m = q ? dayMinute(q) : it.time ? toMin(it.time) : 660;
    return { ...it, m, hold: !!q && questKind(q) === 'hold', allDay: !!q && isAllDay(q), prio: !!q?.libKey && (state.profile.focus || []).includes(q.libKey) };
  }).sort((a, b) => a.m - b.m);
  const pillH = (it: TItem) => Math.round(Math.max(34, Math.min(104, 22 + (it.min || 15) * 0.8)));
  const pillIcon = (it: TItem) => {
    const src = it.q ? questIcon(it.q) : undefined;
    return src ? <img src={src} alt="" draggable={false} /> : <span>{it.icon}</span>;
  };
  const PH_COL = ['#64d2ff', '#30d158', '#ff9f0a', '#bf5af2', '#ffd60a'];
  const openDay = (d: string) => { goDay(d); setView('jour'); scrollTo(0, 0); buzz(6); };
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
        {view === 'jour'
          ? <button className="ap-pill" onClick={() => { setView('semaine'); scrollTo(0, 0); }}>‹ Semaine</button>
          : <span className="ap-pill ap-arrows"><button aria-label="Semaine précédente" onClick={() => goDay(addDays(sel, -7))}>‹</button><button aria-label="Semaine suivante" onClick={() => goDay(addDays(sel, 7))}>›</button></span>}
        <span className="ap-pill ap-actions">
          {sel !== c.today && <button className="ap-txt" onClick={() => goDay(c.today)}>Aujourd’hui</button>}
          <button aria-label="Mois" onClick={() => setMonthOpen(true)}>▦</button>
          <button aria-label="Ajouter" onClick={() => setAddOpen(true)}>＋</button>
        </span>
      </div>


      {view === 'semaine' && (() => {
        const ph = (d: string) => { const off = diffDays(state.arc.start, d); return off < 0 || d > arcEnd ? -1 : phaseOf(off, state.arc.length); };
        const bands: { p: number; s: number; e: number }[] = [];
        week.forEach((d, i) => { const p = ph(d); const last = bands[bands.length - 1]; if (p < 0) return; if (last && last.p === p && last.e === i) last.e = i + 1; else bands.push({ p, s: i, e: i + 1 }); });
        const objs = state.objectives.filter(o => !o.done && o.date >= week[0] && o.date >= c.today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 2);
        return (
          <div className="tw">
            <h1 className="ap-title">{MONTHS[fromKey(week[3]).getMonth()]}</h1>
            <div className="tw-grid tw-head">
              {week.map(d => (
                <button key={d} className={`tw-d ${d === c.today ? 'today' : ''} ${dayState(d)}`} onClick={() => openDay(d)}>
                  <small>{WD_LETTER[weekday(d)]}</small><b>{fromKey(d).getDate()}</b>
                </button>
              ))}
            </div>
            {(bands.length > 0 || objs.length > 0) && (
              <div className="tw-grid tw-bands">
                {bands.map(b => <span key={'p' + b.s} className="tw-band" style={{ gridColumn: `${b.s + 1} / ${b.e + 1}`, ['--bc' as string]: PH_COL[b.p] }}>{PHASES[b.p].name}</span>)}
                {objs.map(o => {
                  const from = Math.max(0, week.indexOf(c.today) >= 0 ? week.indexOf(c.today) : 0);
                  const endIdx = week.indexOf(o.date);
                  const to = endIdx >= 0 ? endIdx + 1 : 7;
                  return <button key={o.id} className={`tw-band obj ${endIdx < 0 ? 'open' : ''}`} onClick={() => setObEdit(o)}
                    style={{ gridColumn: `${from + 1} / ${Math.max(from + 1, to) + (to === from ? 1 : 0)}`, ['--bc' as string]: STATS[o.stat || 'discipline'].color }}>🎯 {o.title}</button>;
                })}
              </div>
            )}
            <div className="tw-grid tw-cols">
              {week.map(d => {
                const its = threadOf(d);
                const pills = its.filter(it => !it.hold);
                const holds = its.filter(it => it.hold);
                const inArcD = d >= state.arc.start && d <= arcEnd;
                const nextKey = d === c.today ? pills.find(it => it.kind === 'quest' && it.state === 'todo' && !it.allDay)?.key : undefined;
                return (
                  <div key={d} role="button" tabIndex={0} className={`tw-col ${d === c.today ? 'today' : ''} ${d > c.today ? 'future' : ''}`} onClick={() => openDay(d)}>
                    {pills.map(it => (
                      <span key={it.key} className={`tw-pill k-${it.kind} ${it.state || ''} ${it.key === nextKey ? 'next' : ''} ${it.prio ? 'prio' : ''} ${it.allDay ? 'allday' : ''}`}
                        style={{ ['--ic' as string]: it.color, height: it.allDay ? 34 : pillH(it) }} title={it.title}>{pillIcon(it)}</span>
                    ))}
                    {pills.length === 0 && inArcD && <span className="tw-pill rest">💤</span>}
                    {holds.length > 0 && <span className={`tw-hold ${holds.every(h => h.state === 'ok') ? 'ok' : ''}`}>🛡 {holds.filter(h => h.state === 'ok').length}/{holds.length}</span>}
                  </div>
                );
              })}
            </div>
            <p className="tw-legend"><i className="ok" /> faite <i className="todo" /> à faire <i className="miss" /> ratée</p>
          </div>
        );
      })()}

      {view === 'jour' && (() => {
        const its = threadOf(sel);
        const holds = its.filter(it => it.hold);
        const rest = its.filter(it => !it.hold);
        const groups = [
          { k: 'matin', label: 'Matin', items: rest.filter(it => !it.allDay && it.m < 720) },
          { k: 'jour', label: 'Journée', items: rest.filter(it => !it.allDay && it.m >= 720 && it.m < 1080) },
          { k: 'soir', label: 'Soir', items: rest.filter(it => !it.allDay && it.m >= 1080) },
          { k: 'all', label: 'Toute la journée', items: rest.filter(it => it.allDay) },
        ].filter(g => g.items.length);
        const canCheck = sel <= c.today && sel >= state.arc.start;
        const r = evalDay(state, sel);
        return (
          <div className="cv-dayview td">
            <h1 className="ap-title">{cap(DAY_LONG[selD.getDay()])} {selD.getDate()}</h1>
            <div className="cv-week">
              {week.map(d => (
                <button key={d} className={`cv-wd ${d === sel ? 'sel' : ''} ${d === c.today ? 'today' : ''} ${dayState(d)}`} onClick={() => goDay(d)}>
                  <small>{WD_LETTER[weekday(d)]}</small><b>{fromKey(d).getDate()}</b><i />
                </button>
              ))}
            </div>
            {r.scheduled > 0 && <div className="td-prog"><span><b>{r.done}</b> / {r.scheduled} quêtes</span><span className="soc-bar big"><i style={{ width: `${(r.done / r.scheduled) * 100}%` }} /></span></div>}
            {holds.length > 0 && (
              <div className="td-holds">
                <small>🛡 À tenir</small>
                {holds.map(it => (
                  <button key={it.key} className={`td-hold ${it.state || ''}`} style={{ ['--ic' as string]: it.color }} onClick={() => canCheck && it.q && toggleQuest(it.q, sel)}>
                    {it.state === 'ok' ? '✓ ' : ''}{it.title}
                  </button>
                ))}
              </div>
            )}
            {groups.length === 0 && holds.length === 0 && <p className="ap-empty">💤 Rien de prévu. Jour de repos.</p>}
            {groups.map(g => (
              <section key={g.k} className="td-sec">
                <h3 className="ap-slot-h">{g.label}</h3>
                <div className="td-thread">
                  {g.items.map(it => (
                    <div key={it.key} className={`td-row ${it.state || ''} ${it.prio ? 'prio' : ''}`} style={{ ['--ic' as string]: it.color }}>
                      <span className={`tw-pill k-${it.kind} ${it.state || ''}`} style={{ height: Math.max(44, pillH(it) * .8) }}>{pillIcon(it)}</span>
                      <div role="button" tabIndex={0} className="td-card" onClick={it.onClick}>
                        <b>{it.title}</b>
                        <small>{[it.time, it.sub && it.kind !== 'quest' ? '' : it.sub, it.prio ? '★ ta racine' : ''].filter(Boolean).join(' · ')}</small>
                      </div>
                      {it.kind === 'quest' && it.q && (canCheck
                        ? <button className={`cv-ck ${it.state}`} aria-label={it.state === 'ok' ? 'Décocher' : 'Valider'} onClick={() => toggleQuest(it.q!, sel)}>{it.state === 'ok' ? '✓' : ''}</button>
                        : <span className="cv-ck future" />)}
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        );
      })()}

      {monthOpen && (
        <div className="tm-back" onClick={() => setMonthOpen(false)}>
          <div className="tm-sheet" onClick={e => e.stopPropagation()}>
            <span className="tm-grab" />
            <div className="tm-top">
              <b>{MONTHS[month.m]} <em>{month.y}</em></b>
              <span><button aria-label="Mois précédent" onClick={() => shift(-1)}>‹</button><button aria-label="Mois suivant" onClick={() => shift(1)}>›</button></span>
            </div>
            <div className="tm-wd">{WD.map((w, i) => <span key={i}>{w}</span>)}</div>
            <div className="tm-grid">
              {cells.map((d, i) => {
                if (!d) return <span key={i} />;
                const its = threadOf(d).filter(it => it.kind === 'quest');
                const st = dayState(d);
                return (
                  <button key={i} className={`tm-cell ${d === c.today ? 'today' : ''} ${st}`} onClick={() => { setMonthOpen(false); openDay(d); }}>
                    <b>{fromKey(d).getDate()}</b>
                    <span className="tm-dots">{its.slice(0, 6).map(it => <i key={it.key} className={it.state} style={{ ['--ic' as string]: it.color }} />)}</span>
                  </button>
                );
              })}
            </div>
            <p className="tw-legend"><i className="gold" /> journée parfaite</p>
          </div>
        </div>
      )}

      {addOpen && (
        <Modal open onClose={() => setAddOpen(false)} title="AJOUTER">
          <div className="ap-add">
            <button className="btn ghost" onClick={() => { setAddOpen(false); setEvEdit({ title: '', date: sel, time: '18:00', repeat: 'none' }); }}>🔔 Un rendez-vous ou un rappel</button>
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
      {(part !== 'calendrier' || impOpen) && <Modal open onClose={() => setImpOpen(false)} title="CALENDRIER APPLE"><div>
        <p className="muted small">Importe ton calendrier (boulot, cours, entraînements) pour voir tes journées chargées directement dans NMB, à côté de tes quêtes.</p>
        {(state.calendars || []).map(cal => (
          <div key={cal.id} className="imp-cal" style={{ borderLeftColor: cal.color }}>
            <div><b>{cal.name}</b><small>{cal.items.length} événements, importé le {prettyDate(cal.importedAt)}</small></div>
            <button className="btn ghost danger" onClick={() => update(s => ({ ...s, calendars: (s.calendars || []).filter(x => x.id !== cal.id) }))}>Retirer</button>
          </div>
        ))}
        <button className="btn primary" style={{ width: '100%', marginTop: 10 }} onClick={() => fileRef.current?.click()}> Importer un calendrier (.ics)</button>
        <input ref={fileRef} type="file" accept=".ics,text/calendar" hidden onChange={e => { const f = e.target.files?.[0]; if (f) importFile(f); e.target.value = ''; }} />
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
          <label className="field"><span>Titre</span><input value={evEdit.title || ''} onChange={e => setEvEdit({ ...evEdit, title: e.target.value })} placeholder="ex : Entraînement basket, Exam maths…" autoFocus /></label>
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
