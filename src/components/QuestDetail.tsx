import type { Quest, State } from '../lib/types';
import type { Computed } from '../lib/game';
import { RANK_XP, STATS } from '../lib/game';
import { GUIDES, personalTips } from '../lib/tips';
import { LIB, WHEN } from '../lib/library';
import { DAY_SHORT } from '../lib/dates';
import { RankBadge, Portal } from './ui';
import { WhyCards } from './WhyCards';
import { whyCards } from '../lib/why';
import { useState } from 'react';

const ORDER = [1, 2, 3, 4, 5, 6, 0];
const daysTxt = (d: number[]) => d.length === 7 ? 'tous les jours' : ORDER.filter(x => d.includes(x)).map(x => DAY_SHORT[x]).join(', ');

export function QuestDetail({ q, state, c, onClose, onEdit, update }: { q: Quest; state: Pick<State, 'quests' | 'profile'>; c?: Computed; onClose: () => void; onEdit?: () => void; update?: (fn: (s: State) => State) => void }) {
  const base = state.quests.find(x => x.id === q.id) || q;
  const key = base.libKey || '';
  const g = GUIDES[key];
  const st = c?.questStats[q.id];
  const rate = st && st.scheduled ? Math.round((st.done / st.scheduled) * 100) : null;
  const perso = key ? personalTips(key, state.profile) : [];
  const when = base.when || WHEN[key];
  const stages = base.stages || [];
  const off = c ? c.arcDay - 1 : -1;
  const [mine, setMine] = useState(base.myWhy || '');
  const [editWhy, setEditWhy] = useState(false);
  const saveWhy = () => { update?.(s => ({ ...s, quests: s.quests.map(x => x.id === base.id ? { ...x, myWhy: mine.trim() } : x) })); setEditWhy(false); };

  return (
    <Portal><div className="modal-back" onClick={onClose}>
      <div className="modal qd" onClick={e => e.stopPropagation()} style={{ ['--stat' as string]: STATS[q.stat].color }}>
        <header className="modal-head"><span>GUIDE DE QUÊTE</span><button className="icon-btn" onClick={onClose}>✕</button></header>
        <div className="qd-head">
          <span className="qd-ic">{q.icon}</span>
          <div>
            <h3>{q.name}{q.kind === 'count' && q.target ? `, ${q.target} ${q.unit || ''}` : ''}</h3>
            <small style={{ color: STATS[q.stat].color }}>{STATS[q.stat].icon} {STATS[q.stat].label}, +{RANK_XP[q.rank]} XP, {daysTxt(q.days)}</small>
          </div>
          <RankBadge rank={q.rank} />
        </div>

        {st && st.scheduled > 0 && (
          <div className="qd-stats">
            <div><b>{rate}%</b><small>réussite</small></div>
            <div><b>{st.streak}</b><small>série</small></div>
            <div><b>{st.done}</b><small>fois</small></div>
          </div>
        )}

        {base.reason && <p className="qd-why"><b>Pourquoi cette quête :</b> {base.reason}</p>}
        {when && <p className="qd-when">⏰ <b>Quand :</b> {when}</p>}

        <section className="qd-sec"><h5>💭 Pourquoi tu le fais</h5>
          <WhyCards key={base.id + (base.myWhy || '')} cards={whyCards(key, base.myWhy)} color={STATS[q.stat].color} />
          {update && (editWhy
            ? <div className="mywhy-edit"><textarea rows={2} value={mine} onChange={e => setMine(e.target.value)} maxLength={200} placeholder="ex : pour être présent pour mon frère, pas absent dans mon téléphone" autoFocus /><button className="btn primary" onClick={saveWhy}>Garder</button></div>
            : <button className="link-btn" onClick={() => setEditWhy(true)}>{base.myWhy ? '✏️ Modifier mon pourquoi' : '✍️ Écrire mon pourquoi à moi'}</button>)}
        </section>

        {g ? (
          <>
            <section className="qd-sec"><h5>🧠 Comment ça marche</h5><p>{g.body}</p></section>
            <section className="qd-sec"><h5>🛠️ Comment t’y prendre</h5><ul>{g.how.map((t, i) => <li key={i}>{t}</li>)}</ul></section>
            {g.replace && <section className="qd-sec replace"><h5>🔁 Par quoi remplacer</h5><p className="muted small">Une habitude ne disparaît pas dans le vide : on remplace le geste et la récompense.</p><ul>{g.replace.map((t, i) => <li key={i}>{t}</li>)}</ul></section>}
            {perso.length > 0 && <section className="qd-sec perso"><h5>🎯 Pour toi</h5><ul>{perso.map((t, i) => <li key={i}>{t}</li>)}</ul></section>}
            <section className="qd-sec"><h5>🩹 Si tu rates</h5><p>{g.fail}</p></section>
            {g.warn && <p className="qd-warn">⚠️ {g.warn}</p>}
          </>
        ) : (
          <section className="qd-sec"><h5>🛠️ Conseils</h5><ul>
            <li>Décide d’un moment précis et d’un lieu : « après X, je fais Y ».</li>
            <li>Commence plus petit que ce que tu crois capable de faire.</li>
            <li>Si tu rates un jour, l’important est de ne pas en rater deux de suite.</li>
          </ul></section>
        )}

        {stages.length > 1 && (
          <section className="qd-sec"><h5>📈 Comment elle évolue</h5>
            <div className="qd-evo">
              {stages.map((s, i) => {
                const L = LIB[key]?.levels[s.level];
                const now = off >= s.from && (i === stages.length - 1 || off < stages[i + 1].from);
                return <div key={i} className={`evo ${now ? 'now' : off >= s.from ? 'past' : ''}`}><span className="mono">J{s.from + 1}</span><b>{s.name}{s.target ? ` ${s.target}` : ''}</b><small>{daysTxt(s.days)}{L ? '' : ''}</small></div>;
              })}
            </div>
          </section>
        )}
        <p className="muted small" style={{ marginTop: 10 }}>Conseils généraux de bien-être, pas un avis médical.</p>
        {onEdit && <div className="modal-actions"><button className="btn ghost" onClick={onEdit}>Modifier la quête</button></div>}
      </div>
    </div></Portal>
  );
}
