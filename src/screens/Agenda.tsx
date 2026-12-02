import { useState } from 'react';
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
import { uid } from '../lib/store';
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
  const [view, setView] = useState<'jour' | 'semaine' | 'mois'>('jour');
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

  type Item = { key: string; slot: SlotK; time?: string; icon: string; title: string; sub?: string; state?: 'ok' | 'miss' | 'todo'; color?: string; kind: 'quest' | 'event' | 'imp' | 'obj'; onClick?: () => void };
  const itemsOn = (d: string): Item[] => {
    const off = diffDays(state.arc.start, d);
    const arc = off >= 0 && d <= arcEnd;
    const out: Item[] = [];
    if (arc) for (const q of questsForDay(state, d)) {
      const ok = isDone(q, state.log[d]?.[q.id]);
      out.push({ key: 'q' + q.id, kind: 'quest', slot: slotOfQuest(q), icon: q.icon, title: q.name + (q.target ? ` ${q.target} ${q.unit || ''}` : ''),
        sub: `${STATS[q.stat].short} · +${RANK_XP[q.rank]} XP`, color: STATS[q.stat].color,
        state: ok ? 'ok' : d < c.today ? 'miss' : 'todo', onClick: () => setGuide(q) });
    }
    for (const e of eventsOn(state, d)) out.push({ key: 'e' + e.id, kind: 'event', slot: slotOfTime(e.time), time: e.time, icon: '🔔', title: e.title,
      sub: [e.time, e.repeat === 'daily' ? 'tous les jours' : e.repeat === 'weekly' ? 'chaque semaine' : ''].filter(Boolean).join(' · '), color: 'var(--warn)', onClick: () => setEvEdit(e) });
    for (const [i, e] of calsOn(d).entries()) out.push({ key: 'c' + i, kind: 'imp', slot: e.allDay ? 'any' : slotOfTime(e.time), time: e.time, icon: '📅', title: e.title,
      sub: [e.allDay ? 'toute la journée' : e.time && (e.end ? `${e.time} → ${e.end}` : e.time), e.cal].filter(Boolean).join(' · '), color: e.color });
    for (const o of state.objectives.filter(o => o.date === d)) out.push({ key: 'o' + o.id, kind: 'obj', slot: 'any', icon: '🎯', title: o.title,
      sub: o.done ? 'objectif atteint ✓' : 'échéance de ton objectif', color: 'var(--accent2)', state: o.done ? 'ok' : 'todo', onClick: () => setObEdit(o) });
    return out.sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  };
  const dayState = (d: string) => {
    const off = diffDays(state.arc.start, d);
    if (off < 0 || d > arcEnd || d > c.today) return '';
    const r = evalDay(state, d);
    return r.scheduled ? (r.perfect ? 'perfect' : r.held ? 'held' : r.done ? 'partial' : d < c.today ? 'missed' : '') : '';
  };
  const weekStart = addDays(sel, -((weekday(sel) + 6) % 7));
  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const selD = fromKey(sel);
  const goDay = (d: string) => { setSel(d); const x = fromKey(d); setMonth({ y: x.getFullYear(), m: x.getMonth() }); };

  const objsSorted = [...state.objectives].sort((a, b) => Number(a.done) - Number(b.done) || a.date.localeCompare(b.date));

  return (
    <div className="screen">
      {!part && <h1 className="screen-title">Agenda</h1>}
      {part !== 'objectifs' && <>

      {/* ---- En-tête : le jour choisi + choix de la vue ---- */}
      <div className="cv-head">
        <div>
          <button className="cv-month" onClick={() => setView(view === 'mois' ? 'jour' : 'mois')}>{MONTHS[selD.getMonth()]} {selD.getFullYear()} <span>›</span></button>
          <h1 className="cv-day">{view === 'jour' ? cap(DAY_LONG[selD.getDay()]) : view === 'semaine' ? 'Semaine' : 'Mois'}</h1>
        </div>
        {sel !== c.today && <button className="btn ghost cv-today" onClick={() => goDay(c.today)}>Aujourd’hui</button>}
      </div>
      <div className="seg three cv-seg">
        {(['jour', 'semaine', 'mois'] as const).map(v => <button key={v} className={view === v ? 'on' : ''} onClick={() => setView(v)}>{cap(v)}</button>)}
      </div>

      {view !== 'mois' && (
        <div className="cv-week">
          <button className="cv-arrow" aria-label="Semaine précédente" onClick={() => goDay(addDays(sel, -7))}>‹</button>
          {week.map(d => (
            <button key={d} className={`cv-wd ${d === sel ? 'sel' : ''} ${d === c.today ? 'today' : ''} ${dayState(d)}`} onClick={() => { goDay(d); if (view === 'semaine') document.getElementById('wk-' + d)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }}>
              <small>{WD_LETTER[weekday(d)]}</small><b>{fromKey(d).getDate()}</b><i />
            </button>
          ))}
          <button className="cv-arrow" aria-label="Semaine suivante" onClick={() => goDay(addDays(sel, 7))}>›</button>
        </div>
      )}

      {view === 'jour' && (() => {
        const items = itemsOn(sel);
        return (
          <div className="cv-dayview">
            <div className="cv-meta">
              {inArc ? <span className="pill-s">Jour {selOff + 1} · {PHASES[phaseOf(selOff, state.arc.length)].name}</span> : <span className="pill-s">En dehors de ton arc</span>}
              {inArc && sel <= c.today && selR.scheduled > 0 && <span className="pill-s">{selR.done}/{selR.scheduled} quêtes · +{selR.xp} XP</span>}
              {inArc && MILESTONES[selOff + 1] && <span className="pill-s">★ Palier</span>}
            </div>
            {inArc && starts.includes(selOff) && selOff > 0 && <p className="phase-note">Début de la phase <b>{PHASES[phaseOf(selOff, state.arc.length)].name}</b> — {PHASES[phaseOf(selOff, state.arc.length)].text}</p>}
            {ch.unlocked.map(q => <p key={q.id} className="phase-note">🔓 Déblocage : <b>{q.icon} {q.name}</b></p>)}
            {ch.upgraded.map(u => <p key={u.q.id} className="phase-note">⬆ Renforcée : {u.q.icon} {u.from} → <b>{u.to}</b></p>)}
            {SLOTS.map(sl => {
              const its = items.filter(i => i.slot === sl.k);
              return (
                <section key={sl.k} className={`cv-slot s-${sl.k}`}>
                  <div className="cv-slot-h">
                    <span className="cv-slot-pill"><span>{sl.icon}</span>{sl.label} ({its.length})</span>
                    <button className="cv-plus" aria-label={`Ajouter : ${sl.label}`} onClick={() => setEvEdit({ title: '', date: sel, time: sl.time, repeat: 'none' })}>＋</button>
                  </div>
                  {its.length === 0 ? (
                    <button className="cv-empty" onClick={() => setEvEdit({ title: '', date: sel, time: sl.time, repeat: 'none' })}>Rien de prévu<span>＋</span></button>
                  ) : its.map(it => (
                    <button key={it.key} className={`cv-item k-${it.kind} ${it.state || ''}`} style={{ ['--ic' as string]: it.color }} onClick={it.onClick} disabled={!it.onClick}>
                      <span className="cv-ic">{it.icon}</span>
                      <span className="cv-tx"><b>{it.title}</b>{it.sub && <small>{it.sub}</small>}</span>
                      {it.kind === 'quest' && <span className={`cv-ck ${it.state}`}>{it.state === 'ok' ? '✓' : it.state === 'miss' ? '✕' : ''}</span>}
                    </button>
                  ))}
                </section>
              );
            })}
            {state.journal[sel]?.note && <blockquote className="jq">« {state.journal[sel].note} »</blockquote>}
            <button className="btn ghost cv-addobj" onClick={() => setObEdit({ title: '', date: sel, stat: 'discipline' })}>🎯 Fixer un objectif pour ce jour</button>
          </div>
        );
      })()}

      {view === 'semaine' && (
        <div className="cv-weekview">
          {week.map(d => {
            const its = itemsOn(d);
            const qs = its.filter(i => i.kind === 'quest'), other = its.filter(i => i.kind !== 'quest');
            const done = qs.filter(i => i.state === 'ok').length;
            return (
              <button key={d} id={'wk-' + d} className={`cv-wrow ${d === c.today ? 'today' : ''} ${d === sel ? 'sel' : ''}`} onClick={() => { goDay(d); setView('jour'); scrollTo(0, 0); }}>
                <span className="cv-wdate"><small>{DAY_LONG[weekday(d)].slice(0, 3)}.</small><b>{fromKey(d).getDate()}</b></span>
                <span className="cv-wbody">
                  {qs.length > 0 ? (
                    <span className="cv-wq"><span className="bar"><i style={{ width: `${(done / qs.length) * 100}%` }} /></span>{d <= c.today ? `${done}/${qs.length} quêtes` : `${qs.length} quêtes`}</span>
                  ) : <span className="cv-wq muted">Repos</span>}
                  {other.slice(0, 3).map(o => <span key={o.key} className="cv-wev" style={{ ['--ic' as string]: o.color }}>{o.time ? <em>{o.time}</em> : null}{o.icon} {o.title}</span>)}
                  {other.length > 3 && <span className="cv-wev muted">+{other.length - 3} autres</span>}
                </span>
                <span className="chev">›</span>
              </button>
            );
          })}
        </div>
      )}

      {view === 'mois' && <>
      <Panel>
        <div className="cal-head">
          <button className="icon-btn" onClick={() => shift(-1)}>‹</button>
          <b>{MONTHS[month.m]} {month.y}</b>
          <button className="icon-btn" onClick={() => shift(1)}>›</button>
        </div>
        <div className="cal-grid">
          {WD.map((w, i) => <span key={i} className="cal-wd">{w}</span>)}
          {cells.map((d, i) => {
            if (!d) return <span key={i} />;
            const off = diffDays(state.arc.start, d);
            const arc = off >= 0 && d <= arcEnd;
            const qs = arc ? questsForDay(state, d) : [];
            const r = arc && d <= c.today ? evalDay(state, d) : null;
            const st = r && r.scheduled ? (r.perfect ? 'perfect' : r.held ? 'held' : r.done ? 'partial' : d < c.today ? 'missed' : '') : '';
            const hasEv = eventsOn(state, d).length > 0;
            const calc = calsOn(d);
            const hasOb = state.objectives.some(o => o.date === d && !o.done);
            const ms = arc && MILESTONES[off + 1];
            const phaseStart = arc && starts.includes(off) && off > 0;
            return (
              <button key={i} className={`cal-d ${arc ? 'arc' : ''} ${st} ${d === c.today ? 'today' : ''} ${d === sel ? 'sel' : ''} ${phaseStart ? 'phs' : ''}`} onClick={() => { setSel(d); setView('jour'); scrollTo(0, 0); }}>
                <span className="cd-n">{fromKey(d).getDate()}</span>
                {arc && <span className="cd-load">{qs.slice(0, 6).map((_, j) => <i key={j} />)}</span>}
                {calc.length > 0 && <span className="cd-cal" style={{ background: calc[0].color }} />}
                <span className="cd-marks">{ms ? <em>★</em> : null}{hasOb ? <em className="ob">◆</em> : null}{hasEv ? <em className="ev">●</em> : null}</span>
              </button>
            );
          })}
        </div>
        <div className="legend">
          <span><i className="dotl" />Quêtes prévues</span><span>★ Palier</span><span style={{ color: 'var(--accent2)' }}>◆ Objectif</span><span style={{ color: 'var(--warn)' }}>● Rappel</span>{(state.calendars || []).map(cal => <span key={cal.id}><i className="dotl" style={{ background: cal.color, borderRadius: 1 }} />{cal.name}</span>)}<span>┃ Nouvelle phase</span>
        </div>
      </Panel>

      <p className="muted small center">Touche un jour pour voir son déroulement.</p>
      </>}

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
                  <small>{STATS[o.stat || 'discipline'].icon} {STATS[o.stat || 'discipline'].label} · {o.done ? 'atteint' : left > 0 ? `dans ${left} j` : left === 0 ? 'aujourd’hui' : `dépassé de ${-left} j`} · {prettyDate(o.date)}</small>
                </button>
                {o.tpl && OBJ[o.tpl] && OBJ[o.tpl].links.length > 0 && (
                  <small className="obj-links" style={{ color: TIERS[OBJ[o.tpl].tier].color }}>{TIERS[OBJ[o.tpl].tier].icon} {OBJ[o.tpl].tier === 'racine' ? 'Racine' : 'Fondation'} · pèse sur {OBJ[o.tpl].links.map(l => OBJ[l.to].short.toLowerCase()).join(', ')}</small>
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
      {!impOpen && part === 'calendrier' ? (
        <button className="cv-imp" onClick={() => setImpOpen(true)}><span></span><span><b>Mon calendrier Apple</b><small>{(state.calendars || []).length ? `${(state.calendars || []).length} calendrier(s) importé(s)` : 'Importer ton boulot, tes cours…'}</small></span><span className="chev">›</span></button>
      ) : <Panel label="MON CALENDRIER APPLE">
        <p className="muted small">Importe ton calendrier (boulot, cours, entraînements) pour voir tes journées chargées directement dans NMB, à côté de tes quêtes.</p>
        {(state.calendars || []).map(cal => (
          <div key={cal.id} className="imp-cal" style={{ borderLeftColor: cal.color }}>
            <div><b>{cal.name}</b><small>{cal.items.length} événements · importé le {prettyDate(cal.importedAt)}</small></div>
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
      </Panel>}
      </>}

      {evEdit && (
        <Modal open onClose={() => setEvEdit(null)} title={evEdit.id ? 'MODIFIER' : 'NOUVEAU RAPPEL / ÉVÉNEMENT'}>
          <label className="field"><span>Titre</span><input value={evEdit.title || ''} onChange={e => setEvEdit({ ...evEdit, title: e.target.value })} placeholder="ex : Entraînement basket, Exam maths…" autoFocus /></label>
          <div className="row2">
            <label className="field mini"><span>Date</span><input type="date" value={evEdit.date} onChange={e => setEvEdit({ ...evEdit, date: e.target.value })} /></label>
            <label className="field mini"><span>Heure</span><input type="time" value={evEdit.time || ''} onChange={e => setEvEdit({ ...evEdit, time: e.target.value || undefined })} /></label>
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
