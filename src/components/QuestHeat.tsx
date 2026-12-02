import { useMemo, useState } from 'react';
import type { Quest, State } from '../lib/types';
import type { Computed } from '../lib/game';
import { RANK_XP, STATS, effective, isDone } from '../lib/game';
import { addDays, diffDays, fromKey, prettyDate, weekday } from '../lib/dates';
import { questIcon, viceBlip } from './QuestArt';
import { Modal, Panel } from './ui';
import { QuestDetail } from './QuestDetail';

/* Stats par quête : une grille « contributions » par quête (colonnes = semaines, lignes = lundi → dimanche),
   comme une app d'habitudes, + une fiche détaillée au toucher. */

const MO = ['janv', 'févr', 'mars', 'avr', 'mai', 'juin', 'juil', 'août', 'sept', 'oct', 'nov', 'déc'];
const WDL = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
type Cell = { d: string; st: 'ok' | 'part' | 'miss' | 'todo' | 'off' | 'future' | 'out'; lvl: number };

interface QS { q: Quest; cells: Cell[]; weeks: number; months: { col: number; label: string }[]; done: number; sched: number; streak: number; best: number; total: number; last?: string; byWd: { s: number; d: number }[]; todayV: number; todaySched: boolean }

function statsFor(state: State, q: Quest, today: string): QS {
  const start = state.arc.start, end = addDays(start, state.arc.length - 1);
  const lead = (weekday(start) + 6) % 7;             // lundi = 0
  const first = addDays(start, -lead);
  const weeks = Math.ceil((diffDays(first, end) + 1) / 7);
  const cells: Cell[] = [], months: QS['months'] = [];
  let done = 0, sched = 0, run = 0, best = 0, total = 0, last: string | undefined, lastM = -1;
  const byWd = Array.from({ length: 7 }, () => ({ s: 0, d: 0 }));
  const goal = q.kind === 'count' ? q.target || 1 : 1;
  for (let w = 0; w < weeks; w++) for (let r = 0; r < 7; r++) {
    const d = addDays(first, w * 7 + r);
    if (r === 0) { const m = fromKey(d).getMonth(); const m2 = fromKey(addDays(d, 6)).getMonth(); if (w === 0 || m2 !== lastM) { months.push({ col: w, label: MO[w === 0 ? m : m2] }); lastM = w === 0 ? m : m2; } }
    if (d < start || d > end) { cells.push({ d, st: 'out', lvl: 0 }); continue; }
    const e = effective(state, q, d);
    const on = !!e && e.days.includes(weekday(d));
    const v = state.log[d]?.[q.id] ?? 0;
    if (d > today) { cells.push({ d, st: on ? 'future' : 'off', lvl: 0 }); continue; }
    if (v > 0) { total += v; }
    if (!on) { cells.push({ d, st: v > 0 && isDone(q, v) ? 'ok' : 'off', lvl: v > 0 ? 1 : 0 }); continue; }
    const ok = isDone(e!, v);
    const wi = (weekday(d) + 6) % 7;
    if (d < today || ok) { sched++; byWd[wi].s++; }
    if (ok) { done++; byWd[wi].d++; run++; best = Math.max(best, run); last = d; cells.push({ d, st: 'ok', lvl: 1 }); }
    else if (v > 0) { if (d < today) run = 0; cells.push({ d, st: 'part', lvl: Math.min(.85, v / goal) }); }
    else if (d < today) { run = 0; cells.push({ d, st: 'miss', lvl: 0 }); }
    else cells.push({ d, st: 'todo', lvl: 0 });
  }
  const te = effective(state, q, today);
  return { q, cells, weeks, months, done, sched, streak: run, best, total, last, byWd, todayV: state.log[today]?.[q.id] ?? 0, todaySched: !!te && te.days.includes(weekday(today)) };
}

export function QuestHeat({ state, c, onGuide: onGuideProp, panel }: { state: State; c: Computed; onGuide?: (q: Quest) => void; panel?: boolean }) {
  const [guide, setGuide] = useState<Quest | null>(null);
  const onGuide = onGuideProp || setGuide;
  const vice = state.ui === 'vice';
  const [open, setOpen] = useState<QS | null>(null);
  const list = useMemo(() => state.quests.filter(q => !q.archived).map(q => statsFor(state, q, c.today)), [state, c.today]);
  if (!list.length) return null;
  const body = (
    <div className="qh-list">
      {list.map(s => {
        const col = STATS[s.q.stat].color;
        const pct = s.sched ? Math.round(s.done / s.sched * 100) : 0;
        const okToday = s.todaySched && isDone(s.q, s.todayV);
        return (
          <button key={s.q.id} className="qh-card" style={{ ['--qc' as string]: col }} onClick={() => setOpen(s)}>
            <div className="qh-head">
              {(() => { const b = vice ? viceBlip(s.q) : undefined, src = questIcon(s.q, vice);
                return b ? <span className="qh-ic q-blip" style={{ WebkitMaskImage: `url(${b})`, maskImage: `url(${b})`, backgroundImage: `url(${b})`, backgroundColor: col }} />
                  : <span className="qh-ic">{src ? <img src={src} alt="" draggable={false} /> : s.q.icon}</span>; })()}
              <b className="qh-name">{s.q.name}</b>
              <span className="qh-meta"><span className="qh-fire">🔥 {s.streak}</span><span>{pct}%</span></span>
              <span className={`qh-today ${okToday ? 'ok' : ''} ${!s.todaySched ? 'off' : ''}`}>
                {!s.todaySched ? '–' : okToday ? '✓' : s.q.kind === 'count' ? s.todayV : '○'}
              </span>
            </div>
            <div className="qh-scroll">
              <div className="qh-grid" style={{ ['--wk' as string]: String(s.weeks) }}>
                <div className="qh-months">{s.months.map(m => <span key={m.col} style={{ gridColumn: m.col + 1 }}>{m.label}</span>)}</div>
                <div className="qh-cells">
                  {s.cells.map(x => <i key={x.d} className={`qh-c ${x.st} ${x.d === c.today ? 'now' : ''}`} style={x.st === 'part' ? { ['--lv' as string]: String(.25 + x.lvl * .5) } : undefined} />)}
                </div>
              </div>
            </div>
          </button>
        );
      })}

      {open && (() => {
        const s = open, col = STATS[s.q.stat].color, pct = s.sched ? Math.round(s.done / s.sched * 100) : 0;
        return (
          <Modal open onClose={() => setOpen(null)} title={s.q.name.toUpperCase()}>
            <div className="qh-detail" style={{ ['--qc' as string]: col }}>
              <div className="kpis">
                <div className="kpi"><b>{pct}%</b><small>réussite</small></div>
                <div className="kpi"><b>{s.streak}</b><small>série</small></div>
                <div className="kpi"><b>{s.best}</b><small>record</small></div>
                <div className="kpi"><b>{s.done}</b><small>/{s.sched} faites</small></div>
              </div>
              <p className="qh-sub">{STATS[s.q.stat].label} · +{RANK_XP[s.q.rank]} XP · {s.done * RANK_XP[s.q.rank]} XP gagnés{s.q.kind === 'count' && s.total ? ` · ${s.total} ${s.q.unit || ''} au total` : ''}</p>
              <p className="qh-sub">{s.last ? `Dernière fois : ${prettyDate(s.last)}` : 'Pas encore faite pendant cet arc.'}</p>
              <h4 className="qh-h">Par jour de la semaine</h4>
              <div className="qh-bars">
                {s.byWd.map((w, i) => {
                  const p = w.s ? w.d / w.s : 0;
                  return <div key={i} className={`qh-bar ${w.s ? '' : 'none'}`}><span style={{ height: `${Math.max(4, p * 100)}%` }} /><em>{w.s ? `${Math.round(p * 100)}` : '–'}</em><small>{WDL[i]}</small></div>;
                })}
              </div>
              <div className="qh-legend"><i className="qh-c ok" />Faite<i className="qh-c part" />En partie<i className="qh-c miss" />Ratée<i className="qh-c off" />Pas prévue</div>
              <button className="btn ghost" style={{ width: '100%', marginTop: 12 }} onClick={() => { setOpen(null); onGuide(s.q); }}>📖 Guide de la quête</button>
            </div>
          </Modal>
        );
      })()}
      {guide && <QuestDetail q={guide} state={state} c={c} onClose={() => setGuide(null)} />}
    </div>
  );
  return panel ? <Panel label="STATS PAR QUÊTE">{body}</Panel> : body;
}
