import type { Quest, Stage, State } from './types';
import type { Computed } from './game';
import { effective, isDone } from './game';
import { LIB } from './library';
import { RELATED } from './tips';
import { stageAt } from './program';
import { addDays, diffDays, weekday } from './dates';

/* « Mise au point » : le programme s'adapte à ce que tu fais vraiment. */

export interface Proposal {
  q: Quest;                // version effective du jour
  kind: 'up' | 'down';
  text: string;
  options: { id: 'level' | 'related' | 'ease' | 'keep'; label: string; sub?: string; key?: string }[];
}

const UP_STREAK = 4, DOWN_STREAK = 3, COOLDOWN = 5;

function history(state: State, q: Quest, today: string, n: number): boolean[] {
  const out: boolean[] = [];
  for (let d = addDays(today, -1); d >= state.arc.start && out.length < n; d = addDays(d, -1)) {
    const e = effective(state, q, d);
    if (!e || !e.days.includes(weekday(d))) continue;
    out.push(isDone(e, state.log[d]?.[q.id]));
  }
  return out;
}

const fmt = (name: string, target?: number, unit?: string) => target ? `${name} ${target} ${unit || ''}`.trim() : name;

export function proposals(state: State, c: Computed): Proposal[] {
  const today = c.today, off = diffDays(state.arc.start, today);
  const out: Proposal[] = [];
  const inProgram = new Set(state.quests.filter(q => !q.archived).map(q => q.libKey).filter(Boolean));
  for (const q0 of state.quests) {
    if (q0.archived) continue;
    const q = effective(state, q0, today);
    if (!q) continue;
    const last = state.adapt?.[q.id];
    if (last && diffDays(last, today) < COOLDOWN) continue;
    const st = stageAt(q0, off);
    if (st && off - st.from < 4) continue;                 // laisse le temps à un niveau tout neuf
    const h = history(state, q0, today, Math.max(UP_STREAK, DOWN_STREAK));
    const lib = q0.libKey ? LIB[q0.libKey] : undefined;

    if (h.length >= UP_STREAK && h.slice(0, UP_STREAK).every(Boolean)) {
      const opts: Proposal['options'] = [];
      if (lib && st && st.level < lib.levels.length - 1) {
        const L = lib.levels[st.level + 1];
        opts.push({ id: 'level', label: 'Renforcer maintenant', sub: `${fmt(L.name, L.target, lib.unit)} · ${L.freq}×/sem · rang ${L.rank}` });
      } else if (q0.kind === 'count' && q0.target) {
        opts.push({ id: 'level', label: 'Renforcer maintenant', sub: `${fmt(q.name, Math.ceil((q.target || 1) * 1.25), q.unit)}` });
      }
      const rel = (q0.libKey ? RELATED[q0.libKey] || [] : []).find(k => !inProgram.has(k) && LIB[k]);
      if (rel) opts.push({ id: 'related', key: rel, label: 'Ajouter une quête liée', sub: `${LIB[rel].icon} ${fmt(LIB[rel].levels[0].name, LIB[rel].levels[0].target, LIB[rel].unit)}` });
      if (opts.length) {
        opts.push({ id: 'keep', label: 'Garder comme ça' });
        out.push({ q, kind: 'up', text: `${UP_STREAK} fois réussie d’affilée. Tu es prêt pour la suite ?`, options: opts });
      }
    } else if (h.length >= DOWN_STREAK && h.slice(0, DOWN_STREAK).every(x => !x)) {
      const opts: Proposal['options'] = [];
      if (lib && st && st.level > 0) {
        const L = lib.levels[st.level - 1];
        opts.push({ id: 'ease', label: 'Alléger', sub: `Revenir à : ${fmt(L.name, L.target, lib.unit)} · ${L.freq}×/sem` });
      } else if (q.days.length > 2) {
        opts.push({ id: 'ease', label: 'Alléger', sub: `${Math.max(2, Math.round(q.days.length * 0.6))}×/sem au lieu de ${q.days.length}` });
      } else if (q0.kind === 'count' && (q.target || 0) > 1) {
        opts.push({ id: 'ease', label: 'Alléger', sub: fmt(q.name, Math.max(1, Math.floor((q.target || 1) * 0.6)), q.unit) });
      }
      opts.push({ id: 'keep', label: 'Je garde, je m’accroche' });
      out.push({ q, kind: 'down', text: `Ratée ${DOWN_STREAK} fois de suite. Ce n’est pas un manque de volonté : c’est souvent le moment, ou la difficulté, qui ne colle pas.`, options: opts });
    }
  }
  return out.sort((a, b) => (a.kind === 'down' ? -1 : 1) - (b.kind === 'down' ? -1 : 1)).slice(0, 4);
}

const spread = (freq: number, avoid: number[] = []): number[] => {
  const pref = [1, 3, 5, 0, 2, 4, 6].filter(d => !avoid.includes(d));
  return (freq >= 7 ? [0, 1, 2, 3, 4, 5, 6] : pref.slice(0, freq)).sort();
};

export function applyProposal(state: State, p: Proposal, opt: Proposal['options'][number], today: string): State {
  const off = diffDays(state.arc.start, today);
  const mark = { ...(state.adapt || {}), [p.q.id]: today };
  if (opt.id === 'keep') return { ...state, adapt: mark };

  if (opt.id === 'related' && opt.key) {
    const lq = LIB[opt.key], L = lq.levels[0];
    const days = spread(L.freq, lq.physical && state.profile.restDay !== null ? [state.profile.restDay] : []);
    const nq: Quest = {
      id: `${lq.key}-${Math.random().toString(36).slice(2, 7)}`, libKey: lq.key, name: L.name, icon: lq.icon, stat: lq.stat,
      rank: L.rank, days, kind: lq.kind, target: L.target, unit: lq.unit, slot: lq.slot, createdAt: today + 'T00:00:00.000Z',
      stages: [{ from: off, name: L.name, days, rank: L.rank, target: L.target, level: 0 }],
      reason: `Ajoutée lors d’une mise au point : tu réussissais « ${p.q.name} » sans faute.`,
    };
    return { ...state, adapt: mark, quests: [...state.quests, nq] };
  }

  const quests = state.quests.map(q0 => {
    if (q0.id !== p.q.id) return q0;
    const lib = q0.libKey ? LIB[q0.libKey] : undefined;
    const st = stageAt(q0, off);
    if (lib && st && q0.stages) {
      const lvl = opt.id === 'level' ? st.level + 1 : opt.id === 'ease' && st.level > 0 ? st.level - 1 : st.level;
      const L = lib.levels[Math.max(0, Math.min(lib.levels.length - 1, lvl))];
      let days = [...st.days];
      if (lvl === st.level && opt.id === 'ease') days = days.slice(0, Math.max(2, Math.round(days.length * 0.6)));
      else if (L.freq > days.length) days = Array.from(new Set([...days, ...spread(7)])).slice(0, L.freq);
      else if (L.freq < days.length) days = days.slice(0, L.freq);
      const ns: Stage = { from: off, name: L.name, days: days.sort(), rank: L.rank, target: L.target, level: lvl };
      const before = q0.stages.filter(s => s.from < off);
      const shift = opt.id === 'ease' ? 7 : 0;
      const after = q0.stages.filter(s => s.from > off && s.level > lvl).map(s => ({ ...s, from: s.from + shift }));
      return { ...q0, stages: [...before, ns, ...after] };
    }
    // quête manuelle
    if (opt.id === 'level' && q0.kind === 'count') return { ...q0, target: Math.ceil((q0.target || 1) * 1.25) };
    if (opt.id === 'ease') {
      if (q0.days.length > 2) return { ...q0, days: q0.days.slice(0, Math.max(2, Math.round(q0.days.length * 0.6))) };
      if (q0.kind === 'count') return { ...q0, target: Math.max(1, Math.floor((q0.target || 1) * 0.6)) };
    }
    return q0;
  });
  return { ...state, adapt: mark, quests };
}
