import { addDays, toKey, fromKey, weekday } from './dates';

/* Import d'un calendrier exporté depuis Calendrier Apple (fichier .ics) — récurrences simples gérées. */

export interface ImportedItem { date: string; title: string; time?: string; end?: string; allDay?: boolean; loc?: string; note?: string }
export interface ImportedCal { id: string; name: string; importedAt: string; color: string; items: ImportedItem[]; url?: string; syncedAt?: number; weight?: CalWeight; cat?: string }
export type CalWeight = 'fort' | 'normal' | 'discret';
export const WEIGHTS: { k: CalWeight; label: string }[] = [{ k: 'fort', label: '★ Important' }, { k: 'normal', label: 'Normal' }, { k: 'discret', label: 'Discret' }];

const BYDAY: Record<string, number> = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
const pad = (n: number) => String(n).padStart(2, '0');

function unfold(text: string): string[] {
  return text.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').split(/\r?\n/);
}
const unescape = (s: string) => s.replace(/\\n/gi, ' ').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\').trim();

/** Convertit une valeur DTSTART/DTEND en date locale (clé + heure). */
function parseDT(params: string, v: string): { key: string; time?: string; allDay: boolean; d: Date } {
  if (/VALUE=DATE(?!-)/.test(params) || /^\d{8}$/.test(v)) {
    const d = new Date(+v.slice(0, 4), +v.slice(4, 6) - 1, +v.slice(6, 8), 12);
    return { key: toKey(d), allDay: true, d };
  }
  const m = v.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z?)$/);
  if (!m) { const d = new Date(); return { key: toKey(d), allDay: true, d }; }
  const [, Y, Mo, D, h, mi, , z] = m;
  const d = z ? new Date(Date.UTC(+Y, +Mo - 1, +D, +h, +mi)) : new Date(+Y, +Mo - 1, +D, +h, +mi);
  return { key: toKey(d), time: `${pad(d.getHours())}:${pad(d.getMinutes())}`, allDay: false, d };
}

interface Raw { loc?: string; note?: string; title: string; start?: ReturnType<typeof parseDT>; end?: ReturnType<typeof parseDT>; rrule?: string; exdates: string[] }

/** Horaires d'école (Hyperplanning…) : « BAC 1 Jour - PROF - 11UDR12-A / Fondements du droit » → « Fondements du droit ». */
export function cleanTitle(t: string): string {
  const m = t.match(/\b[0-9A-Z]{4,}[0-9A-Z-]*\s*\/\s*([^,]+)/);
  return m ? m[1].trim() : t;
}

/** Relais (Supabase) : les serveurs d'horaires n'autorisent pas la lecture directe depuis une app web. */
const RELAY = 'https://pugmrzlwzhhmoijgpdgf.supabase.co/functions/v1/ics';
export async function fetchIcs(url: string): Promise<string> {
  const r = await fetch(`${RELAY}?url=${encodeURIComponent(url.trim())}`, { cache: 'no-store' });
  const text = await r.text();
  if (!r.ok) { let m = 'Impossible de lire ce calendrier.'; try { m = JSON.parse(text).error || m; } catch { /* */ } throw new Error(m); }
  return text;
}

export function parseIcs(text: string, from: string, to: string): { name: string; items: ImportedItem[] } {
  const lines = unfold(text);
  let name = 'Calendrier';
  const raws: Raw[] = [];
  let cur: Raw | null = null;
  for (const line of lines) {
    const i = line.indexOf(':');
    if (i < 0) continue;
    const left = line.slice(0, i), value = line.slice(i + 1);
    const [prop, ...ps] = left.split(';');
    const params = ps.join(';');
    if (prop === 'X-WR-CALNAME') name = unescape(value) || name;
    if (prop === 'BEGIN' && value === 'VEVENT') cur = { title: '', exdates: [] };
    else if (prop === 'END' && value === 'VEVENT') { if (cur?.start) raws.push(cur); cur = null; }
    else if (cur) {
      if (prop === 'SUMMARY') cur.title = cleanTitle(unescape(value));
      else if (prop === 'DESCRIPTION') cur.note = unescape(value).slice(0, 300) || undefined;
      else if (prop === 'LOCATION') cur.loc = unescape(value).split(',')[0].trim() || undefined;
      else if (prop === 'DTSTART') cur.start = parseDT(params, value);
      else if (prop === 'DTEND') cur.end = parseDT(params, value);
      else if (prop === 'RRULE') cur.rrule = value;
      else if (prop === 'EXDATE') for (const v of value.split(',')) cur.exdates.push(parseDT(params, v).key);
    }
  }

  const items: ImportedItem[] = [];
  const push = (r: Raw, key: string) => {
    if (key < from || key > to || r.exdates.includes(key)) return;
    items.push({ date: key, title: r.title || '(sans titre)', time: r.start!.time, end: r.end?.time, allDay: r.start!.allDay, ...(r.loc ? { loc: r.loc } : {}), ...(r.note ? { note: r.note } : {}) });
  };

  for (const r of raws) {
    const s = r.start!;
    if (!r.rrule) {
      // événement sur plusieurs jours entiers
      if (s.allDay && r.end?.allDay && r.end.key > addDays(s.key, 1)) {
        for (let k = s.key; k < r.end.key; k = addDays(k, 1)) push(r, k);
      } else push(r, s.key);
      continue;
    }
    const rule = Object.fromEntries(r.rrule.split(';').map(x => x.split('='))) as Record<string, string>;
    const freq = rule.FREQ, interval = Math.max(1, +(rule.INTERVAL || 1));
    const until = rule.UNTIL ? parseDT('', rule.UNTIL).key : null;
    let count = rule.COUNT ? +rule.COUNT : Infinity;
    const days = rule.BYDAY ? rule.BYDAY.split(',').map(x => BYDAY[x.slice(-2)]).filter(x => x !== undefined) : [weekday(s.key)];
    const limit = until && until < to ? until : to;
    let k = s.key, guard = 0;
    while (k <= limit && count > 0 && guard++ < 4000) {
      const d = fromKey(k);
      let hit = false;
      if (freq === 'DAILY') hit = Math.round((d.getTime() - s.d.getTime()) / 86400000) % interval === 0;
      else if (freq === 'WEEKLY') {
        const weeks = Math.floor(Math.round((d.getTime() - fromKey(s.key).getTime()) / 86400000) / 7);
        hit = days.includes(d.getDay()) && weeks % interval === 0;
      } else if (freq === 'MONTHLY') hit = d.getDate() === s.d.getDate();
      else if (freq === 'YEARLY') hit = d.getDate() === s.d.getDate() && d.getMonth() === s.d.getMonth();
      if (hit) { push(r, k); count--; }
      k = addDays(k, 1);
    }
  }
  items.sort((a, b) => a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || ''));
  return { name, items: items.slice(0, 4000) };
}

export const CAL_COLORS = ['#ff9f43', '#5dffa8', '#ff5d8f', '#4cc9ff', '#c58bff'];
