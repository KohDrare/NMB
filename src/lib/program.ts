import type { Profile, Quest, Stage } from './types';
import { LIBRARY, LIB, CAT_OF, CAT_LABEL, WHEN, type Cat, type LibQuest } from './library';

/*
  Algorithme de programme — principes (recherche sur la formation des habitudes) :
  1. Une habitude met en moyenne ~66 jours à devenir automatique (Lally et al., UCL 2010) → l'arc entier sert à installer.
  2. Peu d'habitudes nouvelles à la fois, et très petites au début (Fogg, Clear) → 2 à 4 quêtes au départ.
  3. Ensuite une nouvelle quête tous les ~5 jours, jamais plus de 2 par semaine, toutes débloquées vers 70 % de l'arc
     → la dernière phase sert à consolider le programme complet.
  4. Une quête ne se renforce qu'après au moins 10 jours de pratique, au début d'une phase.
  5. Chaque quête a un moment précis (« quand / où ») : les intentions de mise en œuvre doublent les chances de tenir.
  6. Rater un jour n'efface rien : c'est la régularité sur la durée qui compte.
*/

export const PHASES = [
  { name: 'Éveil', text: 'Peu de quêtes, très faciles. Le but : prouver que tu reviens chaque jour.' },
  { name: 'Fondation', text: 'Une nouvelle quête tous les quelques jours. On pose les bases.' },
  { name: 'Montée', text: 'Les premières quêtes se renforcent pendant que d’autres arrivent.' },
  { name: 'Dépassement', text: 'Tu passes un cap. Ce qui était dur devient normal.' },
  { name: 'Maîtrise', text: 'Tout le programme est débloqué. Tu consolides : ce n’est plus un effort, c’est toi.' },
];

export function phaseStarts(length: number): number[] {
  return PHASES.map((_, i) => Math.round((length * i) / PHASES.length));
}
export function phaseOf(offset: number, length: number): number {
  const s = phaseStarts(length);
  let p = 0;
  for (let i = 0; i < s.length; i++) if (offset >= s[i]) p = i;
  return p;
}

export const PROGRAM_RULES = {
  final: { doux: 8, equilibre: 11, hardcore: 13, extreme: 15 } as Record<Profile['intensity'], number>,
  start: { doux: 3, equilibre: 3, hardcore: 4, extreme: 4 } as Record<Profile['intensity'], number>,
  minDaysBeforeLevelUp: 10,
  unlockWindow: { doux: 0.8, equilibre: 0.78, hardcore: 0.75, extreme: 0.72 } as Record<Profile['intensity'], number>,
};

const lenFactor = (L: number) => L <= 21 ? 0.55 : L <= 30 ? 0.7 : L <= 66 ? 1 : 1.1;
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const RANK_I = (r: string) => 'EDCBAS'.indexOf(r);

function score(q: LibQuest, p: Profile): number {
  let s = 0;
  for (const g of q.goals) { const i = p.goals.indexOf(g); if (i >= 0) s += [5, 3.5, 2.5][i] ?? 2; }
  for (const w of q.weak) if (p.weaknesses.includes(w)) s += 3;
  if (q.slot === 'matin' && p.chrono === 'soir') s -= 0.8;
  if (p.level === 0 && RANK_I(q.levels[0].rank) >= 3) s -= 1.5;
  const fi = (p.focus || []).indexOf(q.key);
  if (fi >= 0) s += 8 - Math.min(5, fi * 0.4);
  return s;
}

export interface ProgramPreview {
  quests: Quest[];
  startCount: number;
  finalCount: number;
  unlockEvery: number;
  dailyMinutes: number;
}

/* Les 9 habitudes de base : présentes dans tout programme, à la fin de l'arc au plus tard. */
export const BASE = ['eau', 'reveil', 'ecran', 'meditation', 'journal', 'lecture', 'course', 'seance', 'etudier'];
const KICKOFF = ['eau', 'reveil', 'ecran', 'meditation'];
const BASE_WHY: Record<string, string> = {
  eau: 'Une des 9 bases : ton énergie commence par l’eau.',
  reveil: 'Une des 9 bases : gagner la première bataille de la journée.',
  ecran: 'Une des 9 bases : reprendre ton attention aux réseaux.',
  meditation: 'Une des 9 bases : calmer l’esprit, quelques minutes par jour.',
  journal: 'Une des 9 bases : poser ta journée par écrit.',
  lecture: 'Une des 9 bases : quelques pages, puis de plus en plus.',
  course: 'Une des 9 bases : courir dehors, prendre l’air et se vider la tête.',
  seance: 'Une des 9 bases : renforcer ton corps.',
  etudier: 'Une des 9 bases : apprendre quelque chose chaque semaine.',
};

export function generateProgram(p: Profile, length: number, startDate: string): ProgramPreview {
  const finalCount = Math.max(4, Math.round(PROGRAM_RULES.final[p.intensity] * lenFactor(length)));
  let startCount = Math.min(finalCount, PROGRAM_RULES.start[p.intensity]);
  const budget = p.minutes * (p.intensity === 'hardcore' || p.intensity === 'extreme' ? 1.6 : 1.4);
  const reasons = p.reasons || {};

  // Les quêtes « casser une mauvaise habitude » ne sont proposées que si tu l'as citée
  const BREAK = ['noporn', 'notabac', 'alcool', 'gaming', 'nodrug'];
  const ranked = LIBRARY.filter(q => !BREAK.includes(q.key) || (p.focus || []).includes(q.key))
    .map(q => ({ q, s: score(q, p) })).sort((a, b) => b.s - a.s);
  const picked: { q: LibQuest; why: string }[] = [];
  const perStat: Record<string, number> = {};
  let minutes = 0;
  const lastLevel = (q: LibQuest) => q.levels[Math.min(q.levels.length - 1, 2)];
  const cost = (q: LibQuest) => q.minutes * lastLevel(q).freq / 7;

  const tryPick = (q: LibQuest, why: string, maxStat = 3) => {
    if (picked.length >= finalCount || picked.some(x => x.q === q)) return false;
    if ((perStat[q.stat] || 0) >= maxStat) return false;
    if (q.minutes > 0 && minutes + cost(q) > budget && picked.length >= startCount) return false;
    picked.push({ q, why }); perStat[q.stat] = (perStat[q.stat] || 0) + 1; minutes += cost(q);
    return true;
  };

  // 0. La racine (mauvaise habitude choisie) passe avant tout.
  const roots = (p.focus || []).filter(k => BREAK.includes(k) && LIB[k]);
  const force = (q: LibQuest, why: string) => {
    if (picked.some(x => x.q === q)) return;
    picked.push({ q, why }); perStat[q.stat] = (perStat[q.stat] || 0) + 1; minutes += cost(q);
  };
  for (const k of roots) force(LIB[k], reasons[k] || 'C’est ta racine : la traiter libère tout le reste.');
  // 1. Les 9 habitudes de base sont toujours dans le programme : à la fin de l'arc, tu les as toutes.
  for (const k of BASE) if (LIB[k]) force(LIB[k], reasons[k] || BASE_WHY[k]);
  const target = Math.max(finalCount, picked.length);

  // A. Les quêtes qui répondent directement à tes réponses (sommeil, mental, études…)
  const tryExtra = (q: LibQuest, why: string, maxStat = 3) => {
    if (picked.length >= target || picked.some(x => x.q === q)) return false;
    if ((perStat[q.stat] || 0) >= maxStat) return false;
    if (q.minutes > 0 && minutes + cost(q) > budget) return false;
    force(q, why); return true;
  };
  for (const k of p.focus || []) { const q = LIB[k]; if (q) tryExtra(q, reasons[k] || 'Elle répond directement à tes réponses.', 4); }
  // B. Compléter avec ce qui colle le mieux à tes objectifs
  for (const r of ranked) {
    if (picked.length >= target) break;
    const g = r.q.goals.find(x => p.goals.includes(x));
    tryExtra(r.q, g ? `Elle colle à ton objectif « ${GOAL_TXT[g]} ».` : 'Elle complète ton programme.', 3);
  }
  void tryPick;

  // Ordre : la racine, puis les bases dans l'ordre (les plus faciles d'abord, le sport plus tard), puis le reste.
  const rank = (k: string) => { const r = roots.indexOf(k); if (r >= 0) return r - 10; const b = BASE.indexOf(k); return b >= 0 ? b : 20; };
  picked.sort((x, y) => rank(x.q.key) - rank(y.q.key));
  // Départ : les 2-3 premiers jours on est motivé → on démarre avec la racine + 4 habitudes faciles.
  startCount = Math.min(picked.length, roots.length + KICKOFF.length);

  // Calendrier de déblocage
  const window = Math.round(length * PROGRAM_RULES.unlockWindow[p.intensity]);
  const rest = picked.length - startCount;
  const gap = rest > 0 ? Math.min(7, Math.max(3.5, window / rest)) : 0;   // au moins une nouveauté par semaine
  const unlockDay = (i: number) => i < startCount ? 0 : Math.min(length - 7, Math.round((i - startCount + 1) * gap));

  const load = [0, 0, 0, 0, 0, 0, 0];
  for (const d of p.busyDays) load[d] += 45;
  const starts = phaseStarts(length);
  const stepEvery = p.intensity === 'doux' ? 2 : 1;
  const bonus = p.intensity === 'extreme' ? 1 : 0;

  const quests: Quest[] = picked.map(({ q: lq, why }, i) => {
    const from0 = unlockDay(i);
    const startLvl = clamp((p.level === 2 ? 1 : 0) + bonus, 0, lq.levels.length - 1);
    const stages: Stage[] = [];
    let chosen: number[] = [];
    let lvl = startLvl, lastChange = from0, eligible = 0;
    const maxLvl = Math.min(lq.levels.length - 1, startLvl + { doux: 1, equilibre: 3, hardcore: 3, extreme: 4 }[p.intensity]);
    const push = (from: number) => {
      const L = lq.levels[lvl];
      chosen = pickDays(lq, L.freq, chosen, load, p);
      stages.push({ from, name: L.name, days: [...chosen].sort(), rank: L.rank, target: L.target, level: lvl });
    };
    if (i < startCount && length >= 14) {
      // élan du début : les 3 premiers jours, tout tous les jours ; ensuite le rythme normal, mieux réparti
      const L = lq.levels[lvl];
      stages.push({ from: 0, name: L.name, days: [0, 1, 2, 3, 4, 5, 6].filter(d => !(lq.physical && p.restDay === d)), rank: L.rank, target: L.target, level: lvl });
      push(3);
    } else push(from0);
    for (const b of starts) {
      if (b <= from0 || b - lastChange < PROGRAM_RULES.minDaysBeforeLevelUp) continue;
      eligible++;
      if (eligible % stepEvery !== 0 || lvl >= maxLvl) continue;
      lvl++; lastChange = b; push(b);
    }
    const first = stages[0];
    return {
      id: `${lq.key}-${Math.random().toString(36).slice(2, 7)}`,
      libKey: lq.key, name: first.name, icon: lq.icon, stat: lq.stat,
      rank: first.rank, days: first.days, kind: lq.kind, target: first.target, unit: lq.unit, slot: lq.slot,
      createdAt: startDate + 'T00:00:00.000Z', stages, reason: why, when: WHEN[lq.key],
    };
  });

  weeklyNovelty(quests, picked.map(x => x.q), length, p);
  ensureMinPerDay(quests, length, p, 3);
  return { quests, startCount, finalCount: quests.length, unlockEvery: Math.round(gap), dailyMinutes: Math.round(minutes) };
}

const GOAL_TXT: Record<string, string> = {
  corps: 'ton corps, ta forme', esprit: 'ton mental', discipline: 'la discipline', etudes: 'études / travail',
  social: 'tes relations', creativite: 'ton projet', sommeil: 'ton énergie',
};

/** Choisit `freq` jours de la semaine pour une quête en équilibrant la charge. Garde les jours déjà choisis. */
function pickDays(q: LibQuest, freq: number, already: number[], load: number[], p: Profile): number[] {
  const allowed = [0, 1, 2, 3, 4, 5, 6].filter(d => !(q.physical && p.restDay === d));
  const f = Math.min(freq, allowed.length);
  if (f >= allowed.length) { for (const d of allowed) if (!already.includes(d)) load[d] += q.minutes; return allowed; }
  const days = already.filter(d => allowed.includes(d)).slice(0, f);
  while (days.length < f) {
    let bestD = -1, bestCost = Infinity;
    for (const d of allowed) {
      if (days.includes(d)) continue;
      let c = load[d];
      const adj = days.includes((d + 1) % 7) || days.includes((d + 6) % 7);
      if (adj) c += q.physical ? 80 : 15;
      if (p.busyDays.includes(d) && q.minutes >= 25) c += 40;
      c += ((d * 7 + q.key.length) % 5) * 0.1;
      if (c < bestCost) { bestCost = c; bestD = d; }
    }
    days.push(bestD); load[bestD] += q.minutes;
  }
  return days;
}

/** Au moins une nouveauté par semaine : si une semaine n'a ni déblocage ni renforcement, on renforce une quête prête (≥ 10 jours). */
function weeklyNovelty(quests: Quest[], libs: LibQuest[], length: number, p: Profile) {
  const maxUp = { doux: 1, equilibre: 3, hardcore: 3, extreme: 4 }[p.intensity];
  for (let w = 1; w * 7 < length - 3; w++) {
    const a = w * 7, b = a + 6;
    if (quests.some(q => q.stages!.some(s => s.from >= a && s.from <= b))) continue;
    let best: { q: Quest; lq: LibQuest } | null = null, bestAge = -1;
    quests.forEach((q, i) => {
      const st = q.stages!, last = st[st.length - 1], lq = libs[i];
      if (last.from > a || a - last.from < PROGRAM_RULES.minDaysBeforeLevelUp) return;
      if (last.level >= lq.levels.length - 1 || last.level - st[0].level >= maxUp) return;
      if (a - last.from > bestAge) { bestAge = a - last.from; best = { q, lq }; }
    });
    if (!best) continue;
    const { q, lq } = best as { q: Quest; lq: LibQuest };
    const last = q.stages![q.stages!.length - 1];
    const L = lq.levels[last.level + 1];
    let days = [...last.days];
    if (L.freq > days.length) days = Array.from(new Set([...days, 1, 3, 5, 0, 2, 4, 6])).filter(d => !(lq.physical && p.restDay === d)).slice(0, L.freq);
    q.stages!.push({ from: a, name: L.name, days: days.sort(), rank: L.rank, target: L.target, level: last.level + 1 });
  }
}

/** Garantit au moins `min` quêtes chaque jour : ajoute des jours aux quêtes déjà actives (les plus légères d'abord). */
function ensureMinPerDay(quests: Quest[], length: number, p: Profile, min: number) {
  for (let off = 0; off < length; off++) {
    for (let wd = 0; wd < 7; wd++) {
      const active = quests.map(q => ({ q, st: stageAt(q, off) })).filter(x => x.st);
      if (active.length < min) break;                       // pas assez de quêtes débloquées : rien à faire
      const count = active.filter(x => x.st!.days.includes(wd)).length;
      if (count >= min) continue;
      const phys = (x: { q: Quest }) => !!LIB[x.q.libKey || '']?.physical;
      const cap = (x: { q: Quest; st: Stage | null }) => (LIB[x.q.libKey || '']?.levels[x.st!.level]?.freq ?? 7) + 1;
      const free = active.filter(x => !x.st!.days.includes(wd) && !(phys(x) && (p.restDay === wd || x.st!.days.length >= cap(x))));
      const strict = free.filter(x => !(phys(x) && (x.st!.days.includes((wd + 1) % 7) || x.st!.days.includes((wd + 6) % 7))));
      const byMin = (a: { q: Quest }, b: { q: Quest }) => (LIB[a.q.libKey || '']?.minutes ?? 10) - (LIB[b.q.libKey || '']?.minutes ?? 10);
      const cands = [...strict.sort(byMin), ...free.filter(x => !strict.includes(x)).sort(byMin)];
      for (const x of cands.slice(0, min - count))
        for (const s of x.q.stages!) if (s.from >= x.st!.from && !s.days.includes(wd)) s.days = [...s.days, wd].sort();
    }
  }
  for (const q of quests) if (q.stages?.length) q.days = q.stages[0].days;
}

export function stageAt(q: Quest, offset: number): Stage | null {
  if (!q.stages?.length) return null;
  let s: Stage | null = null;
  for (const st of q.stages) if (offset >= st.from) s = st;
  return s;
}

/** Crée une quête de la bibliothèque qui commence à `off` (jour de l'arc), niveau 1. */
export function questFromLib(key: string, off: number, today: string, restDay: number | null, reason: string): Quest | null {
  const lq = LIB[key]; if (!lq) return null;
  const L = lq.levels[0];
  const pref = [1, 3, 5, 0, 2, 4, 6].filter(d => !(lq.physical && restDay === d));
  const days = (L.freq >= 7 ? [0, 1, 2, 3, 4, 5, 6].filter(d => !(lq.physical && restDay === d)) : pref.slice(0, L.freq)).sort();
  return {
    id: `${lq.key}-${Math.random().toString(36).slice(2, 7)}`, libKey: lq.key, name: L.name, icon: lq.icon, stat: lq.stat,
    rank: L.rank, days, kind: lq.kind, target: L.target, unit: lq.unit, slot: lq.slot, createdAt: today + 'T00:00:00.000Z',
    stages: [{ from: off, name: L.name, days, rank: L.rank, target: L.target, level: 0 }], reason, when: WHEN[lq.key],
  };
}
