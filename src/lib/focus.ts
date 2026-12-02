import type { Objective, Quest, State } from './types';
import type { Computed } from './game';
import { RANK_XP, dayMinute, isDone } from './game';
import { BASE } from './program';
import { addDays, diffDays, weekday } from './dates';

/* =====================================================================
   L'interface intelligente de Day : le Système trie la journée pour toi.
   - 3 sortes de quêtes : à faire (une action), à tenir (une règle), compteur (+1)
   - une seule quête « Maintenant », choisie par un score
   - un seul message du Système, le plus utile
   ===================================================================== */

export type QKind = 'do' | 'hold' | 'count';
const HOLD_KEYS = new Set(['notabac', 'alcool', 'nodrug', 'noporn']);
const HOLD_RE = /^(pas de|pas d[’']|z[ée]ro|aucun|sans |max |maximum|moins de|stop|0 |no )/i;

export function questKind(q: Quest): QKind {
  if (q.kind === 'count') return 'count';
  if (HOLD_RE.test(q.name.trim()) || (q.libKey && HOLD_KEYS.has(q.libKey) && !/^(fais|faire|va|aller)/i.test(q.name))) return 'hold';
  return 'do';
}

export const nowMinute = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };

export function periodLabel(m: number) {
  return m < 600 ? 'Matin' : m < 750 ? 'Midi' : m < 1080 ? 'Après-midi' : 'Soir';
}

export type Scored = { q: Quest; score: number; why: string; m: number };

/** Score de priorité d'une quête pas encore faite, à l'heure `now` (minutes). */
export function scoreQuest(state: State, c: Computed, q: Quest, now: number): Scored {
  const m = dayMinute(q);
  const d = now - m;
  let time: number, why: string;
  if (d < -120) { time = Math.max(5, 40 - (-d - 120) / 15); why = 'À faire aujourd’hui'; }
  else if (d <= 150) { time = 100; why = 'C’est le moment'; }
  else { time = Math.max(25, 85 - (d - 150) / 12); why = 'Pas encore fait aujourd’hui'; }
  // ce qui compte le plus pour toi : ta racine, puis les 9 bases
  const root = !!q.libKey && (state.profile.focus || []).includes(q.libKey);
  const base = !!q.libKey && BASE.includes(q.libKey);
  let score = time + (root ? 25 : base ? 12 : 0) + RANK_XP[q.rank] / 2;
  // ne pas casser une série
  const st = c.questStats[q.id];
  if (st && st.streak >= 3) { score += Math.min(24, st.streak * 2); why = `Ta série de ${st.streak} jours`; }
  // ratée hier : elle revient en tête
  const y = addDays(c.today, -1);
  if (y >= state.arc.start && q.days.includes(weekday(y)) && !isDone(q, state.log[y]?.[q.id])) { score += 8; if (!st || st.streak < 3) why = 'Ratée hier, on la reprend'; }
  // (plus d'étiquette « Ta racine » affichée à côté de « Maintenant »)
  return { q, score, why, m };
}

export function pickNow(state: State, c: Computed, todo: Quest[], now = nowMinute()): Scored | null {
  if (!todo.length) return null;
  return todo.map(q => scoreQuest(state, c, q, now)).sort((a, b) => b.score - a.score || a.m - b.m)[0];
}

/** Un seul message du Système : le plus utile à cet instant. */
export type SysLine = { icon: string; text: string; tone: 'good' | 'warn' | 'info'; obj?: Objective };
export function systemLine(state: State, c: Computed, left: number, total: number, now = nowMinute()): SysLine | null {
  if (total > 0 && left === 0) return { icon: '🏆', text: 'Journée parfaite. Bonus de 20 % d’XP gagné.', tone: 'good' };
  if (now >= 19 * 60 && left > 0 && c.streak > 0) return { icon: '🔥', text: `Encore ${left} quête${left > 1 ? 's' : ''} pour garder ta série de ${c.streak} jour${c.streak > 1 ? 's' : ''}.`, tone: 'warn' };
  const soon = state.objectives.filter(o => !o.done && o.date >= c.today && diffDays(c.today, o.date) <= 7).sort((a, b) => a.date.localeCompare(b.date))[0];
  if (soon) {
    const n = diffDays(c.today, soon.date);
    return { icon: '🎯', text: `${soon.title} : ${n === 0 ? 'c’est aujourd’hui' : n === 1 ? 'demain' : `dans ${n} jours`}.`, tone: n <= 1 ? 'warn' : 'info', obj: soon };
  }
  if (now < 11 * 60 && total > 0 && left === total) return { icon: '⚔️', text: `${total} quête${total > 1 ? 's' : ''} aujourd’hui. On commence par la première.`, tone: 'info' };
  return null;
}

/* ---- Quêtes avec une heure limite (se lever avant 8h…) ----
   Une heure après la limite, si elle n'est pas cochée, elle est ratée : elle se barre toute seule. */
export function deadline(q: Quest): number | null {
  // seulement le NOM de la quête : « Méditer, juste après le réveil » n'est pas une quête de réveil
  const txt = q.name.toLowerCase();
  const wake = q.libKey === 'reveil' || /^(se )?r[ée]veil|se lever|lever t[oô]t/.test(txt);
  if (!wake && !/avant\s+\d{1,2}\s*h/.test(txt)) return null;          // pas d'heure limite : jamais ratée avant demain
  const m = txt.match(/avant\s+(\d{1,2})\s*h\s*(\d{2})?/) || (wake ? txt.match(/\b(\d{1,2})\s*h\s*(\d{2})?\b/) : null);
  if (m && +m[1] < 24) return +m[1] * 60 + (+(m[2] || 0));
  return wake ? 10 * 60 : null;   // se lever sans heure précise : limite 10h
}
export const isMissed = (q: Quest, now: number) => { const d = deadline(q); return d !== null && now > d + 60; };

/** Compteur de toute la journée (boire de l'eau, pauses…) : pas une action « maintenant ». */
export function isAllDay(q: Quest): boolean {
  if (q.kind !== 'count') return false;
  if (q.libKey === 'eau' || q.libKey === 'pauses') return true;
  if (/toute la journ[ée]e|chaque repas|verre|gourde/i.test(`${q.name} ${q.when || ''}`)) return true;
  return !q.slot || q.slot === 'any';
}
