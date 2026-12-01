import { useState } from 'react';
import type { Quest, Rank, StatKey } from '../lib/types';
import { RANKS, RANK_XP, RANK_LABEL, STATS, STAT_KEYS } from '../lib/game';
import { DAY_SHORT } from '../lib/dates';
import { Chip, Modal, RankBadge } from './ui';

const ICONS = ['🌅','💧','💪','🏃','🏋️','📚','🧘','🎯','📝','📵','🧊','✍️','😴','🥗','🗣️','🎨','🚭','🧹','🥊','🏀','⚽','🚴','🏊','🎸','💻','🧠','🙏','💰','📈','🌳','☀️','🛏️','🍎','🎮','📷','❤️'];
const ORDER = [1, 2, 3, 4, 5, 6, 0];

export function QuestEditor({ quest, onSave, onClose, onArchive }: {
  quest: Partial<Quest> | null;
  onSave: (q: Partial<Quest>) => void;
  onClose: () => void;
  onArchive?: () => void;
}) {
  const [q, setQ] = useState<Partial<Quest>>(() => ({
    name: '', icon: '🎯', stat: 'discipline', rank: 'C', days: [0, 1, 2, 3, 4, 5, 6], kind: 'check', ...quest,
  }));
  const set = (p: Partial<Quest>) => setQ(o => ({ ...o, ...p }));
  const toggleDay = (d: number) => set({ days: q.days!.includes(d) ? q.days!.filter(x => x !== d) : [...q.days!, d] });
  const staged = !!quest?.stages?.length;
  const valid = (q.name || '').trim().length > 0 && (q.days?.length || 0) > 0;

  return (
    <Modal open onClose={onClose} title={quest?.id ? 'MODIFIER LA QUÊTE' : 'NOUVELLE QUÊTE'}>
      <label className="field">
        <span>Nom</span>
        <input value={q.name} onChange={e => set({ name: e.target.value })} placeholder="ex : 30 min de basket" maxLength={40} autoFocus />
      </label>

      <div className="field">
        <span>Icône</span>
        <div className="icon-grid">
          {ICONS.map(i => <button key={i} type="button" className={`icon-pick ${q.icon === i ? 'on' : ''}`} onClick={() => set({ icon: i })}>{i}</button>)}
        </div>
      </div>

      <div className="field">
        <span>Attribut entraîné</span>
        <div className="chips">
          {STAT_KEYS.map(k => (
            <Chip key={k} active={q.stat === k} color={STATS[k].color} onClick={() => set({ stat: k as StatKey })}>
              {STATS[k].icon} {STATS[k].label}
            </Chip>
          ))}
        </div>
        <small className="hint">{STATS[q.stat as StatKey].desc}</small>
      </div>

      <div className="field">
        <span>Difficulté</span>
        <div className="rank-pick">
          {RANKS.map(r => (
            <button key={r} type="button" className={`rank-opt ${q.rank === r ? 'on' : ''}`} onClick={() => set({ rank: r as Rank })}>
              <RankBadge rank={r} size="sm" />
              <b>+{RANK_XP[r]}</b>
            </button>
          ))}
        </div>
        <small className="hint">Rang {q.rank} · {RANK_LABEL[q.rank as Rank]}. Sois honnête : une quête trop dure qu’on rate rapporte 0.</small>
      </div>

      <div className="field">
        <span>Jours</span>
        <div className="chips days">
          {ORDER.map(d => <Chip key={d} active={q.days!.includes(d)} onClick={() => toggleDay(d)}>{DAY_SHORT[d]}</Chip>)}
        </div>
      </div>

      <div className="field">
        <span>Type</span>
        <div className="chips">
          <Chip active={q.kind === 'check'} onClick={() => set({ kind: 'check' })}>✓ Fait / pas fait</Chip>
          <Chip active={q.kind === 'count'} onClick={() => set({ kind: 'count', target: q.target || 10, unit: q.unit || '' })}>🔢 Quantité</Chip>
        </div>
        {q.kind === 'count' && (
          <div className="row2">
            <label className="field mini"><span>Objectif</span>
              <input type="number" inputMode="numeric" min={1} value={q.target ?? ''} onChange={e => set({ target: Math.max(1, +e.target.value || 1) })} />
            </label>
            <label className="field mini"><span>Unité</span>
              <input value={q.unit ?? ''} onChange={e => set({ unit: e.target.value })} placeholder="pages, km, reps…" maxLength={12} />
            </label>
          </div>
        )}
      </div>

      {staged && <p className="hint" style={{ marginBottom: 6 }}>Quête du programme : tes changements s’appliquent à partir d’aujourd’hui et remplacent la progression automatique prévue ensuite.</p>}
      <div className="modal-actions">
        {onArchive && quest?.id && <button className="btn ghost danger" onClick={onArchive}>Retirer</button>}
        <button className="btn primary" disabled={!valid} onClick={() => onSave({ ...q, name: q.name!.trim() })}>
          {quest?.id ? 'Enregistrer' : 'Ajouter la quête'}
        </button>
      </div>
    </Modal>
  );
}
