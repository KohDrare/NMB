import type { State } from './types';
import { questsForDay, isDone } from './game';
import { addDays, fromKey, todayKey } from './dates';
import { deadline, isAllDay } from './focus';
import { eventsOn } from '../screens/Agenda';

/* =====================================================================
   Notifications (Web Push) : l'app calcule les rappels des 7 prochains jours
   et les envoie au serveur (Supabase) ; le serveur les pousse à l'heure dite,
   même quand l'app est fermée. Sur iPhone : app ajoutée à l'écran d'accueil.
   ===================================================================== */

const FN = 'https://pugmrzlwzhhmoijgpdgf.supabase.co/functions/v1/push';

export interface NotifPrefs { on: boolean; events: boolean; before: number; deadlines: boolean; morning: boolean; morningAt: string; evening: boolean; eveningAt: string; imports: 'fort' | 'tous' }
export const DEFAULT_PREFS: NotifPrefs = { on: false, events: true, before: 15, deadlines: true, morning: true, morningAt: '08:00', evening: true, eveningAt: '21:00', imports: 'fort' };
export const loadPrefs = (): NotifPrefs => { try { return { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem('nmb.notif') || '{}') }; } catch { return DEFAULT_PREFS; } };
export const savePrefs = (p: NotifPrefs) => { try { localStorage.setItem('nmb.notif', JSON.stringify(p)); } catch { /* */ } };

export const pushSupported = () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export const isStandalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent);

const b64 = (s: string) => { const p = '='.repeat((4 - s.length % 4) % 4); const raw = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(raw, c => c.charCodeAt(0)); };

async function currentSub(create: boolean): Promise<PushSubscription | null> {
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub && create) {
    const { publicKey } = await (await fetch(FN)).json();
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(publicKey) });
  }
  return sub;
}
const post = (body: unknown) => fetch(FN, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(async r => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Serveur injoignable'); return j; });

/** Active les notifications (demande la permission). Lève une erreur lisible si impossible. */
export async function enablePush(): Promise<void> {
  if (!pushSupported()) throw new Error(isIOS() && !isStandalone() ? 'Sur iPhone, ajoute d’abord NMB à l’écran d’accueil (Partager → Sur l’écran d’accueil), puis ouvre-la depuis l’icône.' : 'Ce navigateur ne gère pas les notifications.');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('Notifications refusées. Tu peux les autoriser dans Réglages → Notifications → NMB.');
  await currentSub(true);
}
export async function disablePush() {
  const sub = await currentSub(false).catch(() => null);
  if (sub) { await post({ action: 'off', endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe().catch(() => {}); }
}
export async function testPush() {
  const sub = await currentSub(true);
  await post({ action: 'test', sub: sub!.toJSON() });
}

type R = { at: string; title: string; body: string; tag: string };
const at = (day: string, hhmm: string, minus = 0) => { const d = fromKey(day); const [h, m] = hhmm.split(':').map(Number); d.setHours(h, m - minus, 0, 0); return d; };
/* rappel ajouté au dernier moment : si « X min avant » est déjà passé mais pas l'heure, on prévient tout de suite */
const soon = (want: Date, start: Date) => { const n = Date.now() + 45e3; return (want.getTime() > n ? want : start.getTime() > n ? new Date(n) : want).toISOString(); };
const fmt = (mins: number) => `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;

/** Les rappels des 7 prochains jours, d'après les quêtes, le calendrier et les réglages. */
export function buildReminders(state: State, p: NotifPrefs): R[] {
  const out: R[] = [], now = Date.now(), today = todayKey();
  const arcEnd = addDays(state.arc.start, state.arc.length - 1);
  for (let i = 0; i < 7; i++) {
    const d = addDays(today, i);
    const inArc = d >= state.arc.start && d <= arcEnd;
    const qs = inArc ? questsForDay(state, d) : [];
    const todo = qs.filter(q => !isDone(q, state.log[d]?.[q.id]));
    // rendez-vous et rappels du calendrier
    if (p.events) {
      for (const e of eventsOn(state, d)) {
        if (!e.time) { out.push({ at: at(d, p.morningAt).toISOString(), title: `📌 ${e.title}`, body: '', tag: 'e' + e.id + d }); continue; }
        out.push({ at: soon(at(d, e.time, p.before), at(d, e.time)), title: `${e.time} · ${e.title}`, body: '', tag: 'e' + e.id + d });
      }
      for (const cal of state.calendars || []) {
        if ((cal.weight || 'normal') === 'discret' || (p.imports === 'fort' && cal.weight !== 'fort')) continue;
        for (const it of cal.items) if (it.date === d && it.time && !it.allDay) out.push({ at: soon(at(d, it.time, p.before), at(d, it.time)), title: `${it.time} · ${it.title}`, body: '', tag: 'c' + d + it.time + it.title.slice(0, 20) });
      }
    }
    if (!inArc) continue;
    // quêtes avec une heure limite (« se lever avant 8h », « pas de tabac avant midi »…)
    if (p.deadlines) for (const q of todo) {
      const dl = deadline(q); if (dl === null || isAllDay(q)) continue;
      out.push({ at: at(d, fmt(Math.max(0, dl - 30))).toISOString(), title: `⏳ ${q.name}`, body: '', tag: 'q' + q.id + d });
    }
    // le matin : le programme du jour
    if (p.morning && qs.length) out.push({ at: at(d, p.morningAt).toISOString(), title: `☀️ ${qs.length} quête${qs.length > 1 ? 's' : ''} aujourd’hui`, body: '', tag: 'am' + d });
    // le soir : ce qui reste (recalculé à chaque fois que tu valides une quête)
    if (p.evening && todo.length) out.push({ at: at(d, p.eveningAt).toISOString(), title: todo.length === 1 ? `🌙 ${todo[0].name}` : `🌙 Encore ${todo.length} quêtes`, body: '', tag: 'pm' + d });
  }
  return out.filter(r => Date.parse(r.at) > now + 30e3);
}

let last = '';
/** Envoie les rappels au serveur (seulement si quelque chose a changé). */
export async function syncPush(state: State) {
  const p = loadPrefs();
  if (!p.on || !pushSupported() || Notification.permission !== 'granted') return;
  const sub = await currentSub(false).catch(() => null);
  if (!sub) return;
  const reminders = buildReminders(state, p);
  const sig = JSON.stringify(reminders) + sub.endpoint;
  if (sig === last) return;
  await post({ action: 'sync', sub: sub.toJSON(), reminders });
  last = sig;
}
export const resetPushSig = () => { last = ''; };

/** Minuteurs : une notification unique à la fin (même app fermée), si les notifications sont activées. */
export async function scheduleOnce(tag: string, at: number, title: string) {
  try {
    if (!loadPrefs().on || !pushSupported() || Notification.permission !== 'granted') return;
    const sub = await currentSub(false); if (!sub) return;
    await post({ action: 'once', sub: sub.toJSON(), tag, at: new Date(at).toISOString(), title });
  } catch { /* pas grave : l'app sonne quand même si elle est ouverte */ }
}
export async function cancelOnce(tag: string) {
  try {
    if (!pushSupported() || Notification.permission !== 'granted') return;
    const sub = await currentSub(false); if (!sub) return;
    await post({ action: 'cancel', sub: sub.toJSON(), tag });
  } catch { /* */ }
}
