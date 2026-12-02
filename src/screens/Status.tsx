import type { State } from '../lib/types';
import type { Computed } from '../lib/game';
import { ACHIEVEMENTS, STATS, STAT_KEYS, effective, insights } from '../lib/game';
import { Bar, Panel, RankBadge, Portal } from '../components/ui';
import { ProfileSheet } from '../components/ProfileSheet';
import { QuestDetail } from '../components/QuestDetail';
import type { Quest } from '../lib/types';
import { useState } from 'react';
import { CLASSES } from '../lib/quiz';

export function Radar({ values }: { values: Record<string, number> }) {
  const size = 240, cx = size / 2, cy = size / 2, R = 88;
  const max = Math.max(30, ...Object.values(values)) * 1.1;
  const pt = (i: number, r: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / STAT_KEYS.length;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  };
  const poly = STAT_KEYS.map((k, i) => pt(i, (values[k] / max) * R).join(',')).join(' ');
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="radar">
      {[0.25, 0.5, 0.75, 1].map(f => (
        <polygon key={f} points={STAT_KEYS.map((_, i) => pt(i, R * f).join(',')).join(' ')} fill="none" stroke="rgba(255,255,255,.08)" />
      ))}
      {STAT_KEYS.map((_, i) => { const [x, y] = pt(i, R); return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="rgba(255,255,255,.06)" />; })}
      <polygon points={poly} fill="var(--accent)" fillOpacity=".18" stroke="var(--accent)" strokeWidth="2" style={{ filter: 'drop-shadow(0 0 6px var(--glow))' }} />
      {STAT_KEYS.map((k, i) => {
        const [x, y] = pt(i, R + 20);
        return <text key={k} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fill={STATS[k].color} fontSize="11" fontFamily="JetBrains Mono" fontWeight="700">{STATS[k].short}</text>;
      })}
    </svg>
  );
}

/* Attributs : la toile d'araignée et les barres. Affichée dans l'onglet Arc. */
export function AttributesPanel({ c }: { c: Computed }) {
  return (
    <Panel label="ATTRIBUTS">
      <Radar values={c.stats} />
      <div className="attrs">
        {STAT_KEYS.map(k => (
          <div key={k} className="attr">
            <span className="attr-ic">{STATS[k].icon}</span>
            <span className="attr-name">{STATS[k].label}</span>
            <Bar value={c.stats[k]} max={Math.max(50, ...Object.values(c.stats))} color={STATS[k].color} thin />
            <b className="mono" style={{ color: STATS[k].color }}>{c.stats[k]}</b>
          </div>
        ))}
      </div>
    </Panel>
  );
}

export function Status({ state, c, onSettings , embedded }: { embedded?: boolean;  state: State; c: Computed; onSettings: () => void }) {
  const ins = insights(state, c);
  const unlocked = new Set(ACHIEVEMENTS.filter(a => a.test(state, c)).map(a => a.id));
  const active = state.quests.filter(q => !q.archived && (!q.stages || q.stages[0].from <= c.arcDay - 1));
  const cur = active.map(q => effective(state, q, c.today) || q);
  const [sheet, setSheet] = useState(false);
  const [detail, setDetail] = useState<Quest | null>(null);

  return (
    <div className="screen">
      {!embedded && <div className="status-top"><h1 className="screen-title">Statut</h1><button className="icon-btn gear" onClick={onSettings}>⚙</button></div>}
      <button className="sheet-btn" onClick={() => setSheet(true)}><span>📋</span><div><b>Ma fiche joueur</b><small>Pourquoi ton programme est comme ça</small></div><span className="chev">›</span></button>
      {sheet && <Portal><div className="modal-back" onClick={() => setSheet(false)}><div className="modal" onClick={e => e.stopPropagation()}><header className="modal-head"><span>FICHE JOUEUR</span><button className="icon-btn" onClick={() => setSheet(false)}>✕</button></header><ProfileSheet profile={state.profile} quests={state.quests} length={state.arc.length} /></div></div></Portal>}
      {!embedded && <Panel label="FENÊTRE DE STATUT" className="status-win">
        <div className="sw-top">
          <div>
            <div className="sw-k">NOM</div>
            <div className="sw-name">{state.profile.avatar} {state.profile.name}</div>
            <div className="sw-k">CLASSE</div>
            <div className="sw-class">{(CLASSES[state.profile.classKey || ''] || CLASSES.eveille).sigil} {(CLASSES[state.profile.classKey || ''] || CLASSES.eveille).name}</div>
            <div className="sw-k">TITRE</div>
            <div className="sw-voie">{c.className}</div>

          </div>
          <div className="sw-lvl">
            <div className="sw-k">NIVEAU</div>
            <div className="sw-lvl-n">{c.level}</div>
            <RankBadge rank={c.rank} size="lg" />
          </div>
        </div>
        <div className="sw-xp">
          <Bar value={c.into} max={c.need} />
          <div className="sw-xp-t mono"><span>{c.into} / {c.need} XP</span><span>Total {c.totalXp}</span></div>
        </div>
        {state.profile.why && <blockquote className="why">« {state.profile.why} »</blockquote>}
      </Panel>}

      {!embedded && <AttributesPanel c={c} />}

      <Panel label="CE QUE TES JOURS RACONTENT">
        <div className="insights">
          {ins.map((x, i) => (
            <div key={i} className={`insight ${x.tone || ''}`}>
              <span className="ins-ic">{x.icon}</span><p>{x.text}</p>
            </div>
          ))}
        </div>
      </Panel>

      <Panel label="TES QUÊTES">
        <div className="qstats">
          {active.map(q => {
            const s = c.questStats[q.id];
            const r = s && s.scheduled ? s.done / s.scheduled : 0;
            return (
              <div key={q.id} className="qstat" onClick={() => setDetail((cur.find(x => x.id === q.id) || q))} style={{ cursor: 'pointer' }}>
                <span>{q.icon}</span>
                <div className="qs-body">
                  <div className="qs-top"><b>{(cur.find(x => x.id === q.id) || q).name}</b><span className="mono">{s?.scheduled ? `${Math.round(r * 100)}%` : '—'}</span></div>
                  <Bar value={r} color={STATS[q.stat].color} thin />
                  <small className="muted">{s?.done || 0} fois, série {s?.streak || 0}j{q.kind === 'count' && s?.total ? `, ${s.total} ${q.unit} au total` : ''}</small>
                </div>
              </div>
            );
          })}
        </div>
      </Panel>

      <Panel label="SUCCÈS" right={<span className="mono small">{unlocked.size}/{ACHIEVEMENTS.length}</span>}>
        <div className="ach-grid">
          {ACHIEVEMENTS.map(a => unlocked.has(a.id) ? (
            <div key={a.id} className="ach on"><span>{a.icon}</span><b>{a.title}</b><small>{a.desc}</small></div>
          ) : (
            <div key={a.id} className="ach"><span>?</span><b>???</b><small>Succès caché</small></div>
          ))}
        </div>
      </Panel>
      {detail && <QuestDetail q={detail} state={state} c={c} onClose={() => setDetail(null)} />}
    </div>
  );
}
