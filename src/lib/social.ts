import type { State, StatKey } from './types';
import type { Computed } from './game';
import { ACHIEVEMENTS, isDone, questsForDay } from './game';

/* Social : chaque joueur publie une petite carte (niveau, série, journée, attributs…).
   Seuls ses amis acceptés peuvent la lire (règles côté serveur). */

import { client } from './account';

export type CardQuest = { n: string; i: string; k?: string; s: StatKey; d: boolean };
export type Card = {
  cls: string; rank: string; streak: number; best: number;
  arcDay: number; arcLen: number; arcName: string;
  total: number; perfect: number; badges: number;
  stats: Record<StatKey, number>;
  today: { done: number; total: number; quests?: CardQuest[] };
  why?: string; day: string;
  xp?: [number, number];        // XP dans le niveau / XP pour le niveau suivant
  top?: StatKey;                // attribut le plus fort
  ach?: string[];               // succès débloqués
  map?: string;                 // carte de l'arc, un caractère par jour : P parfait, H tenu, p partiel, m manqué, r repos, . à venir
};
export type Player = { user_id: string; handle: string; name: string; avatar: string; level: number; card?: Card; updated_at?: string };
export type Request = { id: number; incoming: boolean; user_id: string; handle: string; name: string; avatar: string; level: number };

export const cleanHandle = (h: string) => h.trim().toLowerCase().replace(/^@/, '').replace(/[^a-z0-9_.]/g, '');
export const validHandle = (h: string) => /^[a-z0-9_.]{3,20}$/.test(h);

export function buildCard(state: State, c: Computed): Card {
  const sh = state.social || {};
  const qs = questsForDay(state, c.today);
  const log = state.log[c.today] || {};
  const quests = qs.map(q => ({ n: q.name, i: q.icon, k: q.libKey, s: q.stat, d: isDone(q, log[q.id]) }));
  return {
    cls: c.className, rank: c.rank, streak: c.streak, best: c.bestStreak,
    arcDay: Math.min(c.arcDay, state.arc.length), arcLen: state.arc.length, arcName: state.arc.name,
    total: c.totalQuests, perfect: c.perfectDays,
    badges: ACHIEVEMENTS.filter(a => a.test(state, c)).length,
    stats: c.stats,
    today: { done: quests.filter(q => q.d).length, total: quests.length, quests: sh.shareQuests === false ? undefined : quests },
    why: sh.shareWhy ? state.profile.why || undefined : undefined,
    day: c.today,
    xp: [c.into, c.need], top: c.topStat,
    ach: ACHIEVEMENTS.filter(a => a.test(state, c)).map(a => a.id),
    map: Array.from({ length: state.arc.length }, (_, i) => {
      const r = c.days[i]; if (!r || r.day > c.today) return '.';
      return r.scheduled === 0 ? 'r' : r.perfect ? 'P' : r.held ? 'H' : r.done > 0 ? 'p' : r.day === c.today ? '.' : 'm';
    }).join(''),
  };
}

const err = (m: string) =>
  /duplicate|unique/i.test(m) ? 'Ce pseudo est déjà pris.'
  : /fetch|network/i.test(m) ? 'Pas de connexion internet.'
  : 'Ça n’a pas marché, réessaie.';

/** Publie (ou crée) ma carte. Renvoie un message d'erreur, ou null si tout va bien. */
export async function publish(uid: string, handle: string, state: State, c: Computed): Promise<string | null> {
  const cl = client(); if (!cl) return 'Comptes pas activés.';
  const { error } = await cl.from('profiles').upsert({
    user_id: uid, handle, name: state.profile.name || 'Joueur', avatar: state.profile.avatar || '🙂',
    level: c.level, card: buildCard(state, c), updated_at: new Date().toISOString(),
  });
  return error ? err(error.message) : null;
}

export async function myProfile(uid: string): Promise<Player | null> {
  const cl = client(); if (!cl) return null;
  const { data } = await cl.from('profiles').select('*').eq('user_id', uid).maybeSingle();
  return data as Player | null;
}

export async function findPlayer(handle: string): Promise<Player | null> {
  const cl = client(); if (!cl) return null;
  const { data } = await cl.rpc('find_player', { h: cleanHandle(handle) });
  return (data as Player[] | null)?.[0] ?? null;
}

export async function requests(): Promise<Request[]> {
  const cl = client(); if (!cl) return [];
  const { data } = await cl.rpc('my_requests');
  return (data as Request[]) || [];
}

/** Mes amis acceptés, avec leur carte complète. */
export async function friends(uid: string): Promise<Player[]> {
  const cl = client(); if (!cl) return [];
  const { data: f } = await cl.from('friendships').select('requester,addressee').eq('status', 'accepted');
  const ids = (f || []).map(r => (r.requester === uid ? r.addressee : r.requester));
  if (!ids.length) return [];
  const { data } = await cl.from('profiles').select('*').in('user_id', ids);
  return (data as Player[]) || [];
}

export async function sendRequest(uid: string, to: string): Promise<string | null> {
  const cl = client(); if (!cl) return 'Comptes pas activés.';
  if (uid === to) return 'C’est toi 🙂';
  const { error } = await cl.from('friendships').insert({ requester: uid, addressee: to });
  return error ? (/duplicate|unique/i.test(error.message) ? 'Vous êtes déjà amis, ou une demande existe déjà.' : err(error.message)) : null;
}

export async function accept(id: number) { await client()?.from('friendships').update({ status: 'accepted' }).eq('id', id); }
export async function decline(id: number) { await client()?.from('friendships').delete().eq('id', id); }
export async function unfriend(uid: string, other: string) {
  await client()?.from('friendships').delete().or(`and(requester.eq.${uid},addressee.eq.${other}),and(requester.eq.${other},addressee.eq.${uid})`);
}

export const inviteLink = (handle: string) => `${location.origin}${location.pathname}?ami=${encodeURIComponent(handle)}`;

export function ago(iso?: string) {
  if (!iso) return '';
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 2) return 'actif à l’instant';
  if (m < 60) return `actif il y a ${m} min`;
  const h = Math.round(m / 60); if (h < 24) return `actif il y a ${h} h`;
  const d = Math.round(h / 24); return d === 1 ? 'actif hier' : `actif il y a ${d} j`;
}
