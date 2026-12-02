import type { Pillar, Quest, Rank, State, StatKey } from './types';
import { addDays, diffDays, todayKey, weekday, DAY_LONG } from './dates';
import { stageAt } from './program';
import { EVENING_XP, EVENING } from './code';

/* ---------- Constantes de jeu ---------- */

export const RANK_XP: Record<Rank, number> = { E: 10, D: 15, C: 20, B: 30, A: 45, S: 60 };
export const RANK_LABEL: Record<Rank, string> = {
  E: 'Facile', D: 'Accessible', C: 'Modéré', B: 'Exigeant', A: 'Difficile', S: 'Extrême',
};
export const RANKS: Rank[] = ['E', 'D', 'C', 'B', 'A', 'S'];

export const STATS: Record<StatKey, { label: string; short: string; icon: string; color: string; desc: string }> = {
  force:      { label: 'Force',      short: 'FOR', icon: '⚔️', color: '#ff5d5d', desc: 'Ton corps, ta puissance physique' },
  vitalite:   { label: 'Vitalité',   short: 'VIT', icon: '❤️', color: '#5dffa8', desc: 'Sommeil, eau, alimentation, énergie' },
  focus:      { label: 'Focus',      short: 'FOC', icon: '🎯', color: '#4cc9ff', desc: 'Concentration, travail profond, études' },
  discipline: { label: 'Discipline', short: 'DIS', icon: '🔒', color: '#c58bff', desc: 'Ce que tu fais même sans envie' },
  sagesse:    { label: 'Sagesse',    short: 'SAG', icon: '📖', color: '#ffd166', desc: 'Lecture, réflexion, méditation' },
  confiance:  { label: 'Confiance',  short: 'CON', icon: '🔥', color: '#ff9f43', desc: 'Sortir de ta zone, oser, créer' },
};
export const STAT_KEYS = Object.keys(STATS) as StatKey[];

export const CLASS_NOUN: Record<StatKey, string> = {
  force: 'Guerrier', vitalite: 'Indomptable', focus: 'Stratège',
  discipline: 'Moine', sagesse: 'Sage', confiance: 'Meneur',
};
export const CLASS_ADJ: Record<StatKey, string> = {
  force: 'de fer', vitalite: 'infatigable', focus: 'lucide',
  discipline: 'inflexible', sagesse: 'éclairé', confiance: 'audacieux',
};
export const CLASS_DESC: Record<StatKey, string> = {
  force: "Tu avances par l'effort physique. Ton corps est ton premier terrain d'entraînement.",
  vitalite: 'Tu prends soin de la machine. Ton énergie est ta vraie ressource.',
  focus: "Tu construis dans le calme. Ta force, c'est l'attention que tu donnes.",
  discipline: "Tu fais ce qu'il faut, même quand personne ne regarde.",
  sagesse: 'Tu nourris ton esprit. Tu grandis de l’intérieur avant tout.',
  confiance: 'Tu oses. Chaque jour, tu repousses un peu ta zone de confort.',
};

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

export const PRESETS: Omit<Quest, 'id' | 'createdAt'>[] = [
  { name: 'Se lever avant 7h', icon: '🌅', stat: 'discipline', rank: 'C', days: ALL_DAYS, kind: 'check' },
  { name: 'Boire 2 L d’eau', icon: '💧', stat: 'vitalite', rank: 'E', days: ALL_DAYS, kind: 'count', target: 8, unit: 'verres' },
  { name: '20 pompes', icon: '💪', stat: 'force', rank: 'D', days: ALL_DAYS, kind: 'count', target: 20, unit: 'reps' },
  { name: 'Courir', icon: '🏃', stat: 'force', rank: 'B', days: [1, 3, 5], kind: 'count', target: 5, unit: 'km' },
  { name: 'Séance de sport', icon: '🏋️', stat: 'force', rank: 'B', days: [1, 2, 4, 6], kind: 'check' },
  { name: 'Lire 20 pages', icon: '📚', stat: 'sagesse', rank: 'C', days: ALL_DAYS, kind: 'count', target: 20, unit: 'pages' },
  { name: 'Méditer 5 min', icon: '🧘', stat: 'sagesse', rank: 'D', days: ALL_DAYS, kind: 'check' },
  { name: '1h de travail profond', icon: '🎯', stat: 'focus', rank: 'B', days: [1, 2, 3, 4, 5], kind: 'check' },
  { name: 'Étudier', icon: '📝', stat: 'focus', rank: 'C', days: [1, 2, 3, 4, 5], kind: 'check' },
  { name: 'Max 1h de réseaux', icon: '📵', stat: 'discipline', rank: 'B', days: ALL_DAYS, kind: 'check' },
  { name: 'Douche froide', icon: '🧊', stat: 'discipline', rank: 'C', days: ALL_DAYS, kind: 'check' },
  { name: 'Écrire dans mon journal', icon: '✍️', stat: 'sagesse', rank: 'E', days: ALL_DAYS, kind: 'check' },
  { name: 'Dormir 8h', icon: '😴', stat: 'vitalite', rank: 'C', days: ALL_DAYS, kind: 'check' },
  { name: 'Manger sain', icon: '🥗', stat: 'vitalite', rank: 'C', days: ALL_DAYS, kind: 'check' },
  { name: 'Parler à quelqu’un de nouveau', icon: '🗣️', stat: 'confiance', rank: 'A', days: [6], kind: 'check' },
  { name: 'Créer quelque chose', icon: '🎨', stat: 'confiance', rank: 'B', days: [0, 3], kind: 'check' },
  { name: 'Pas d’alcool / pas de clope', icon: '🚭', stat: 'discipline', rank: 'C', days: ALL_DAYS, kind: 'check' },
  { name: 'Ranger ma chambre', icon: '🧹', stat: 'discipline', rank: 'E', days: [0], kind: 'check' },
];

export const MILESTONES: Record<number, { title: string; text: string }> = {
  1: { title: 'Éveil', text: 'Le Système s’active.' },
  7: { title: 'Première semaine', text: 'La plupart abandonnent avant ici.' },
  21: { title: 'L’habitude s’installe', text: 'Ton cerveau commence à suivre.' },
  33: { title: 'Mi-parcours', text: 'La moitié. Ne ralentis pas.' },
  50: { title: 'Dernière ligne', text: 'Tu n’es plus la même personne qu’au jour 1.' },
  66: { title: 'Transformation', text: 'Arc terminé. Ce n’est plus un effort, c’est toi.' },
};

/* ---------- Niveaux ---------- */

export const xpForNext = (level: number) => 60 + 15 * (level - 1);

export function levelFromXp(xp: number) {
  let level = 1, rest = xp;
  while (rest >= xpForNext(level)) { rest -= xpForNext(level); level++; }
  return { level, into: rest, need: xpForNext(level) };
}

export function hunterRank(level: number): Rank {
  if (level >= 36) return 'S';
  if (level >= 26) return 'A';
  if (level >= 18) return 'B';
  if (level >= 10) return 'C';
  if (level >= 5) return 'D';
  return 'E';
}

/* ---------- Calcul principal ---------- */

export const isDone = (q: Quest, v: number | undefined) => (v ?? 0) >= (q.kind === 'count' ? q.target || 1 : 1);

export const STAT_PILLAR: Record<StatKey, Pillar> = {
  force: 'goku', vitalite: 'goku', focus: 'goku', discipline: 'goku', sagesse: 'presence', confiance: 'luffy',
};
export const pillarOf = (q: Quest): Pillar => q.pillar || STAT_PILLAR[q.stat];

/** Version effective d'une quête pour un jour donné (programme progressif appliqué). */
export function effective(state: State, q: Quest, day: string): Quest | null {
  if (q.archived) return null;
  if (q.stages?.length) {
    const st = stageAt(q, diffDays(state.arc.start, day));
    if (!st) return null;
    return { ...q, name: st.name, rank: st.rank, target: st.target ?? q.target, days: st.days };
  }
  return q.createdAt.slice(0, 10) <= day ? q : null;
}

export function questsForDay(state: State, day: string): Quest[] {
  const wd = weekday(day);
  const out: Quest[] = [];
  for (const q of state.quests) {
    const e = effective(state, q, day);
    if (e && e.days.includes(wd)) out.push(e);
  }
  return out;
}

/** Quêtes débloquées / renforcées à une date (offset de l'arc). */
export function changesOn(state: State, day: string) {
  const off = diffDays(state.arc.start, day);
  const unlocked: Quest[] = [], upgraded: { q: Quest; from: string; to: string }[] = [];
  for (const q of state.quests) {
    if (q.archived || !q.stages?.length) continue;
    const i = q.stages.findIndex(s => s.from === off);
    if (i === 0 && off > 0) unlocked.push({ ...q, name: q.stages[0].name, rank: q.stages[0].rank, target: q.stages[0].target });
    else if (i > 0) {
      const a = q.stages[i - 1], b = q.stages[i];
      const lbl = (st: typeof a) => st.target ? `${st.name} ${st.target} ${q.unit || ''}`.trim() : st.name;
      upgraded.push({ q, from: lbl(a), to: lbl(b) + (b.days.length !== a.days.length ? ` · ${b.days.length}×/sem` : '') });
    }
  }
  return { unlocked, upgraded };
}

/** Prochain déblocage à venir (pour le teaser). */
export function nextUnlock(state: State, fromDay: string): number | null {
  const off = diffDays(state.arc.start, fromDay);
  let best: number | null = null;
  for (const q of state.quests) {
    if (q.archived || !q.stages?.length) continue;
    const f = q.stages[0].from;
    if (f > off && (best === null || f < best)) best = f;
  }
  return best === null ? null : best - off;
}

export interface DayResult {
  day: string;
  scheduled: number;
  done: number;
  xp: number;
  perfect: boolean;
  held: boolean;    // journée « tenue » (≥ 70 %)
  rate: number;
}

export function evalDay(state: State, day: string): DayResult {
  const qs = questsForDay(state, day);
  const log = state.log[day] || {};
  let done = 0, xp = 0;
  for (const q of qs) if (isDone(q, log[q.id])) { done++; xp += RANK_XP[q.rank]; }
  const scheduled = qs.length;
  const perfect = scheduled > 0 && done === scheduled;
  if (perfect) xp += Math.round(xp * 0.2);
  const rate = scheduled ? done / scheduled : 0;
  return { day, scheduled, done, xp, perfect, held: scheduled > 0 && rate >= 0.7, rate };
}

export interface Computed {
  today: string;
  arcDay: number;          // 1..length (peut dépasser)
  arcDone: boolean;
  days: DayResult[];       // de start à aujourd'hui (inclus)
  totalXp: number;
  level: number; into: number; need: number;
  rank: Rank;
  streak: number;
  bestStreak: number;
  totalQuests: number;
  perfectDays: number;
  stats: Record<StatKey, number>;
  statXp: Record<StatKey, number>;
  questStats: Record<string, { scheduled: number; done: number; streak: number; total: number }>;
  pillarXp: Record<Pillar, number>;
  sides: { jedi: number; gris: number; sith: number };
  topStat: StatKey; secondStat: StatKey;
  className: string;
}

export function compute(state: State): Computed {
  const today = todayKey();
  const start = state.arc.start;
  const arcDay = diffDays(start, today) + 1;
  const days: DayResult[] = [];
  const statXp = Object.fromEntries(STAT_KEYS.map(k => [k, 0])) as Record<StatKey, number>;
  const questStats: Computed['questStats'] = {};
  for (const q of state.quests) questStats[q.id] = { scheduled: 0, done: 0, streak: 0, total: 0 };

  let totalXp = state.pastArcs.reduce((s, a) => s + a.xp, 0);
  const pillarXp: Record<Pillar, number> = { luffy: 0, goku: 0, onizuka: 0, presence: 0 };
  const sides = { jedi: 0, gris: 0, sith: 0 };
  let totalQuests = 0, perfectDays = 0;

  for (let d = start; d <= today; d = addDays(d, 1)) {
    const r = evalDay(state, d);
    days.push(r);
    totalXp += r.xp;
    totalQuests += r.done;
    if (r.perfect) perfectDays++;
    const ce = state.code?.[d];
    if (ce?.checks?.length) {
      totalXp += ce.checks.length * EVENING_XP;
      for (const i of ce.checks) if (EVENING[i]) pillarXp[EVENING[i].p] += EVENING_XP;
    }
    if (ce?.side && diffDays(d, today) < 14) sides[ce.side]++;
    const log = state.log[d] || {};
    for (const q of questsForDay(state, d)) {
      const qs = questStats[q.id];
      const ok = isDone(q, log[q.id]);
      if (d < today || ok) qs.scheduled++;
      if (ok) {
        qs.done++; qs.streak++;
        statXp[q.stat] += RANK_XP[q.rank];
        pillarXp[pillarOf(q)] += RANK_XP[q.rank];
      } else if (d < today) qs.streak = 0;
      if (q.kind === 'count') qs.total += log[q.id] || 0;
      else if (ok) qs.total += 1;
    }
  }

  // Série globale : jours tenus consécutifs ; aujourd'hui ne casse pas la série tant qu'il n'est pas fini
  let streak = 0, bestStreak = 0, run = 0;
  for (const r of days) {
    if (r.scheduled === 0) continue;
    if (r.held) { run++; bestStreak = Math.max(bestStreak, run); }
    else if (r.day !== today) run = 0;
  }
  streak = run;

  const { level, into, need } = levelFromXp(totalXp);
  const stats = Object.fromEntries(STAT_KEYS.map(k => [k, 10 + Math.floor(statXp[k] / 15)])) as Record<StatKey, number>;
  const sorted = [...STAT_KEYS].sort((a, b) => statXp[b] - statXp[a]);
  const topStat = sorted[0], secondStat = sorted[1];
  const className = totalQuests < 5
    ? 'Éveillé'
    : statXp[secondStat] > statXp[topStat] * 0.45
      ? `${CLASS_NOUN[topStat]} ${CLASS_ADJ[secondStat]}`
      : CLASS_NOUN[topStat];

  return {
    today, arcDay, arcDone: arcDay > state.arc.length, days, totalXp, level, into, need,
    rank: hunterRank(level), streak, bestStreak, totalQuests, perfectDays,
    stats, statXp, questStats, topStat, secondStat, className, pillarXp, sides,
  };
}

/* ---------- Stats « humaines » ---------- */

export interface Insight { icon: string; text: string; tone?: 'good' | 'warn' | 'neutral' }

export function insights(state: State, c: Computed): Insight[] {
  const out: Insight[] = [];
  const past = c.days.filter(d => d.day < c.today && d.scheduled > 0);

  if (past.length < 3) {
    out.push({ icon: '🌱', text: 'Encore quelques jours et je pourrai te dire comment tu fonctionnes vraiment. Pour l’instant : continue.', tone: 'neutral' });
    return out;
  }

  // Meilleur / pire jour de la semaine
  const byWd: Record<number, { s: number; n: number }> = {};
  for (const d of past) {
    const w = weekday(d.day); byWd[w] ??= { s: 0, n: 0 }; byWd[w].s += d.rate; byWd[w].n++;
  }
  const wds = Object.entries(byWd).filter(([, v]) => v.n >= 1).map(([w, v]) => ({ w: +w, r: v.s / v.n }));
  if (wds.length >= 3) {
    wds.sort((a, b) => b.r - a.r);
    const best = wds[0], worst = wds[wds.length - 1];
    out.push({ icon: '📅', text: `Ton meilleur jour, c’est le ${DAY_LONG[best.w]} (${Math.round(best.r * 100)} % de quêtes tenues).`, tone: 'good' });
    if (best.r - worst.r > 0.2)
      out.push({ icon: '🌧️', text: `Le ${DAY_LONG[worst.w]} est ton point faible (${Math.round(worst.r * 100)} %). Prépare-le la veille.`, tone: 'warn' });
  }

  // Quête la plus solide / la plus fragile
  const qs = state.quests.filter(q => !q.archived)
    .map(q => ({ q: effective(state, q, c.today) || q, s: c.questStats[q.id] }))
    .filter(x => x.s && x.s.scheduled >= 3)
    .map(x => ({ ...x, r: x.s.done / x.s.scheduled }));
  if (qs.length) {
    qs.sort((a, b) => b.r - a.r);
    const top = qs[0];
    out.push({ icon: top.q.icon, text: `Tu ne lâches presque jamais « ${top.q.name} » (${Math.round(top.r * 100)} %).`, tone: 'good' });
    const low = qs[qs.length - 1];
    if (qs.length > 1 && low.r < 0.6)
      out.push({ icon: '⚠️', text: `« ${low.q.name} » coince (${Math.round(low.r * 100)} %). Baisse la difficulté, ou change le moment de la journée ?`, tone: 'warn' });
  }

  // Tendance semaine
  const last7 = past.slice(-7), prev7 = past.slice(-14, -7);
  if (last7.length >= 5 && prev7.length >= 5) {
    const a = avg(last7.map(d => d.rate)), b = avg(prev7.map(d => d.rate));
    const delta = Math.round((a - b) * 100);
    if (Math.abs(delta) >= 3)
      out.push(delta > 0
        ? { icon: '📈', text: `Cette semaine, tu fais mieux que la précédente : +${delta} points.`, tone: 'good' }
        : { icon: '📉', text: `Petit coup de mou cette semaine (${delta} points). C’est normal, l’important c’est de revenir.`, tone: 'warn' });
  }

  // Totaux concrets
  const totals = state.quests.filter(q => q.kind === 'count' && q.unit && c.questStats[q.id]?.total > 0)
    .map(q => `${fmt(c.questStats[q.id].total)} ${q.unit}`);
  if (totals.length)
    out.push({ icon: '🧮', text: `Depuis le jour 1 : ${totals.slice(0, 3).join(', ')}. Ça, c’est réel.`, tone: 'neutral' });

  if (c.bestStreak >= 3)
    out.push({ icon: '🔥', text: `Ta plus longue série : ${c.bestStreak} jours d’affilée.${c.streak === c.bestStreak && c.streak > 0 ? ' Et tu es dessus en ce moment.' : ''}`, tone: 'good' });

  out.push({ icon: STATS[c.topStat].icon, text: CLASS_DESC[c.topStat], tone: 'neutral' });
  return out;
}

const avg = (a: number[]) => a.reduce((s, x) => s + x, 0) / (a.length || 1);
const fmt = (n: number) => n >= 1000 ? `${(n / 1000).toFixed(1).replace('.', ',')}k` : String(Math.round(n));

/* ---------- Succès ---------- */

export interface Achievement { id: string; icon: string; title: string; desc: string; test: (s: State, c: Computed) => boolean }

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first', icon: '👣', title: 'Premier pas', desc: 'Accomplir ta première quête', test: (_, c) => c.totalQuests >= 1 },
  { id: 'perfect', icon: '✨', title: 'Journée parfaite', desc: 'Toutes les quêtes d’une journée', test: (_, c) => c.perfectDays >= 1 },
  { id: 's3', icon: '🔥', title: 'Échauffement', desc: '3 jours tenus d’affilée', test: (_, c) => c.bestStreak >= 3 },
  { id: 's7', icon: '🗡️', title: 'Une semaine debout', desc: '7 jours tenus d’affilée', test: (_, c) => c.bestStreak >= 7 },
  { id: 's21', icon: '🧠', title: 'Câblé', desc: '21 jours tenus d’affilée', test: (_, c) => c.bestStreak >= 21 },
  { id: 's66', icon: '👑', title: 'Transformation', desc: '66 jours tenus d’affilée', test: (_, c) => c.bestStreak >= 66 },
  { id: 'd33', icon: '⛰️', title: 'Mi-parcours', desc: 'Atteindre le jour 33', test: (_, c) => c.arcDay >= 33 },
  { id: 'l5', icon: '⬆️', title: 'Rang D', desc: 'Atteindre le niveau 5', test: (_, c) => c.level >= 5 },
  { id: 'l10', icon: '🛡️', title: 'Rang C', desc: 'Atteindre le niveau 10', test: (_, c) => c.level >= 10 },
  { id: 'l18', icon: '⚜️', title: 'Rang B', desc: 'Atteindre le niveau 18', test: (_, c) => c.level >= 18 },
  { id: 'q50', icon: '🎖️', title: 'Cinquante', desc: '50 quêtes accomplies', test: (_, c) => c.totalQuests >= 50 },
  { id: 'q200', icon: '🏅', title: 'Machine', desc: '200 quêtes accomplies', test: (_, c) => c.totalQuests >= 200 },
  { id: 'pweek', icon: '💎', title: 'Semaine parfaite', desc: '7 journées parfaites d’affilée', test: (_, c) => maxRun(c.days, d => d.perfect) >= 7 },
  { id: 'comeback', icon: '🦅', title: 'Le retour', desc: 'Tenir une journée juste après en avoir raté une', test: (_, c) => hasComeback(c.days) },
  { id: 'srank', icon: '☄️', title: 'Rang S', desc: 'Accomplir une quête de rang S', test: (s, c) => s.quests.some(q => q.rank === 'S' && (c.questStats[q.id]?.done || 0) > 0) },
  { id: 'journal', icon: '📜', title: 'Mémoires', desc: 'Écrire 7 entrées de journal', test: s => Object.values(s.journal).filter(j => j.note?.trim()).length >= 7 },
  { id: 'stat50', icon: '🌟', title: 'Spécialiste', desc: 'Un attribut à 50', test: (_, c) => Object.values(c.stats).some(v => v >= 50) },
  { id: 'balanced', icon: '☯️', title: 'Équilibre', desc: 'Tous les attributs à 20 ou plus', test: (_, c) => Object.values(c.stats).every(v => v >= 20) },
];

function maxRun(days: DayResult[], f: (d: DayResult) => boolean) {
  let best = 0, run = 0;
  for (const d of days) { if (d.scheduled === 0) continue; if (f(d)) { run++; best = Math.max(best, run); } else run = 0; }
  return best;
}
function hasComeback(days: DayResult[]) {
  const ds = days.filter(d => d.scheduled > 0);
  for (let i = 1; i < ds.length; i++) if (!ds[i - 1].held && ds[i].held && i > 0) return true;
  return false;
}

/* ---------- Messages du Système ---------- */

const LINES = [
  'Personne ne viendra le faire à ta place.',
  'Le niveau ne monte pas tout seul. Une quête à la fois.',
  'Tu n’as pas besoin de motivation. Tu as besoin de commencer.',
  'Les petits jours font les grands arcs.',
  'Aujourd’hui compte. Pas demain.',
  'Fais-le fatigué. Fais-le sans envie. Mais fais-le.',
  'Ton toi du jour 66 te regarde.',
  'La discipline, c’est se souvenir de ce que tu veux.',
  'Un jour raté, c’est un accident. Deux, c’est un choix.',
  'Le Système ne juge pas. Il compte.',
];

export function systemMessage(state: State, c: Computed): { title: string; text: string; tone: 'info' | 'warn' | 'good' } {
  const yesterday = c.days.find(d => d.day === addDays(c.today, -1));
  const todayR = c.days.find(d => d.day === c.today);
  const ms = MILESTONES[c.arcDay];
  if (c.arcDone) return { title: 'ARC TERMINÉ', text: 'Tu as fini ton arc. Va dans Réglages pour en lancer un nouveau.', tone: 'good' };
  if (todayR?.perfect) return { title: 'QUÊTE JOURNALIÈRE TERMINÉE', text: 'Toutes les quêtes du jour sont accomplies. Récompense : +20 % d’XP.', tone: 'good' };
  if (ms && c.arcDay > 1) return { title: `JOUR ${c.arcDay} · ${ms.title.toUpperCase()}`, text: ms.text, tone: 'good' };
  if (yesterday && yesterday.scheduled > 0 && !yesterday.held && c.arcDay > 1)
    return { title: 'ALERTE', text: 'Jour manqué hier. Le Système ne juge pas, il compte. Reprends aujourd’hui : la série recommence avec toi.', tone: 'warn' };
  const seed = c.arcDay + state.profile.name.length;
  return { title: 'MESSAGE DU SYSTÈME', text: LINES[seed % LINES.length], tone: 'info' };
}


/* ---------- Ordre des quêtes dans la journée ----------
   Une heure approximative (en minutes) pour chaque quête : heure écrite dans le nom ou le conseil,
   sinon les mots-clés (réveil, repas, dormir…), sinon le moment de la journée choisi. */
const SLOT_MIN: Record<string, number> = { matin: 480, journee: 840, soir: 1200, any: 660 };
const KEY_MIN: Record<string, number> = {
  reveil: 360, soleil: 390, froid: 400, meditation: 410, pompes: 430, mobilite: 440, preparer: 450,
  manger: 720, pauses: 900, deepwork: 600, etudier: 870, lecture: 1290, journal: 1260, gratitude: 1270, ecran: 1380, coucher: 1400,
};
export function dayMinute(q: Quest): number {
  const txt = `${q.name} ${q.when || ''}`.toLowerCase();
  if (/r[ée]veil|se lever|lever t[oô]t|au lever/.test(txt)) return 360;   // le réveil ouvre toujours la journée
  const t = txt.match(/\b(\d{1,2})\s*h\s*(\d{2})?\b/);
  if (t && +t[1] < 24) return +t[1] * 60 + (+(t[2] || 0));
  if (/avant de dormir|coucher|dodo|\bnuit\b|\bgn\b|dort|au lit/.test(txt)) return 1380;
  if (/avant midi|le matin|\bmatin\b/.test(txt)) return 500;
  if (/\bsoir\b|ce soir/.test(txt)) return 1200;
  if (/midi|repas|d[ée]jeuner/.test(txt)) return 720;
  const base = SLOT_MIN[q.slot || 'any'];
  const k = q.libKey && KEY_MIN[q.libKey];
  // l'heure type de la quête du catalogue, si elle tombe dans le même moment de la journée que celui choisi
  if (k && (q.slot === undefined || q.slot === 'any' || Math.abs(k - base) <= 360)) return k;
  return base;
}
export const byDayOrder = (qs: Quest[]) => qs.map((q, i) => ({ q, i, m: dayMinute(q) })).sort((a, b) => a.m - b.m || a.i - b.i).map(x => x.q);
