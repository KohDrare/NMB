import { useState } from 'react';
import type { Quest, State } from '../lib/types';
import { QuestDetail } from '../components/QuestDetail';
import type { Computed } from '../lib/game';
import { MILESTONES, RANK_XP, evalDay, isDone, questsForDay } from '../lib/game';
import { addDays, prettyDate } from '../lib/dates';
import { Modal, Panel } from '../components/ui';

export function ArcMap({ state, c , embedded }: { embedded?: boolean;  state: State; c: Computed }) {
  const [sel, setSel] = useState<string | null>(null);
  const [guide, setGuide] = useState<Quest | null>(null);
  const L = state.arc.length;
  const past = c.days.filter(d => d.scheduled > 0 && d.day < c.today);
  const held = past.filter(d => d.held).length;
  const arcXp = c.days.reduce((s, d) => s + d.xp, 0);
  const rate = past.length ? Math.round(past.reduce((s, d) => s + d.rate, 0) / past.length * 100) : 0;

  const cells = Array.from({ length: L }, (_, i) => {
    const day = addDays(state.arc.start, i);
    const n = i + 1;
    const r = day <= c.today ? c.days.find(d => d.day === day) : undefined;
    let cls = 'future';
    if (r) {
      if (r.scheduled === 0) cls = 'rest';
      else if (r.perfect) cls = 'perfect';
      else if (r.held) cls = 'held';
      else if (r.done > 0) cls = 'partial';
      else cls = day === c.today ? 'pending' : 'missed';
    }
    return { day, n, cls, today: day === c.today, ms: MILESTONES[n] };
  });

  const selR = sel ? evalDay(state, sel) : null;

  return (
    <div className={embedded ? 'arc-embed' : 'screen'}>
      {!embedded && <h1 className="screen-title">{state.arc.name} <em>· {L} jours</em></h1>}
      <p className="muted">{embedded ? `${state.arc.name}, ${L} jours, c` : 'C'}ommencé le {prettyDate(state.arc.start)}</p>

      <div className="kpis">
        <div className="kpi"><b>{held}</b><small>jours tenus</small></div>
        <div className="kpi"><b>{c.perfectDays}</b><small>parfaits</small></div>
        <div className="kpi"><b>{rate}%</b><small>régularité</small></div>
        <div className="kpi"><b>{arcXp}</b><small>XP de l’arc</small></div>
      </div>

      <Panel label="CARTE DE L’ARC">
        <div className="arc-grid">
          {cells.map(x => (
            <button key={x.n} className={`cell ${x.cls} ${x.today ? 'today' : ''} ${x.ms ? 'ms' : ''}`}
              onClick={() => x.day <= c.today && setSel(x.day)} title={`Jour ${x.n}`}>
              {x.ms ? '★' : x.n}
            </button>
          ))}
        </div>
        <div className="legend">
          <span><i className="cell perfect" />Parfait</span>
          <span><i className="cell held" />Tenu</span>
          <span><i className="cell partial" />Partiel</span>
          <span><i className="cell missed" />Manqué</span>
          <span><i className="cell rest" />Repos</span>
        </div>
      </Panel>

      <Panel label="PALIERS">
        <div className="timeline">
          {Object.entries(MILESTONES).map(([n, m]) => +n <= L && (
            <div key={n} className={`tl-item ${c.arcDay >= +n ? 'on' : ''}`}>
              <span className="tl-dot"><span>{c.arcDay >= +n ? '★' : n}</span></span>
              <div><b>Jour {n}, {m.title}</b><p className="muted small">{m.text}</p></div>
            </div>
          ))}
        </div>
      </Panel>

      <Modal open={!!sel} onClose={() => setSel(null)} title={sel ? `JOUR ${c.days.findIndex(d => d.day === sel) + 1}, ${prettyDate(sel).toUpperCase()}` : ''}>
        {sel && selR && (
          <>
            <p className="mono">{selR.done}/{selR.scheduled} quêtes, +{selR.xp} XP {selR.perfect ? ', parfait' : ''}</p>
            <div className="mini-quests">
              {questsForDay(state, sel).map(q => {
                const ok = isDone(q, state.log[sel]?.[q.id]);
                return <div key={q.id} className={`mq ${ok ? 'ok' : ''}`}><span>{q.icon} {q.name}</span><span className="mq-r">{ok ? `+${RANK_XP[q.rank]}` : '—'}<button className="g-btn" onClick={e => { e.stopPropagation(); setGuide(q); }} aria-label="Guide">📖</button></span></div>;
              })}
            </div>
            {state.journal[sel]?.note && <blockquote className="jq">« {state.journal[sel].note} »</blockquote>}
          </>
        )}
      </Modal>
      {guide && <QuestDetail q={guide} state={state} c={c} onClose={() => setGuide(null)} />}
    </div>
  );
}
