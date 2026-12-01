import type { State } from './types';
import { questsForDay } from './game';
import { addDays, fromKey, todayKey } from './dates';

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
const d8 = (k: string) => k.replace(/-/g, '');
const stamp = () => new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
const t6 = (t: string) => t.replace(':', '') + '00';

function ev(uid: string, start: string, opts: { time?: string; minutes?: number; title: string; desc?: string; rrule?: string; alarm?: number }) {
  const L = ['BEGIN:VEVENT', `UID:${uid}@arc.app`, `DTSTAMP:${stamp()}`];
  if (opts.time) {
    const [h, m] = opts.time.split(':').map(Number);
    const end = new Date(2000, 0, 1, h, m + (opts.minutes || 15));
    L.push(`DTSTART:${d8(start)}T${t6(opts.time)}`, `DTEND:${d8(start)}T${String(end.getHours()).padStart(2, '0')}${String(end.getMinutes()).padStart(2, '0')}00`);
  } else {
    L.push(`DTSTART;VALUE=DATE:${d8(start)}`, `DTEND;VALUE=DATE:${d8(addDays(start, 1))}`);
  }
  L.push(`SUMMARY:${esc(opts.title)}`);
  if (opts.desc) L.push(`DESCRIPTION:${esc(opts.desc)}`);
  if (opts.rrule) L.push(`RRULE:${opts.rrule}`);
  if (opts.alarm !== undefined) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(opts.title)}`, `TRIGGER:-PT${opts.alarm}M`, 'END:VALARM');
  L.push('END:VEVENT');
  return L.join('\r\n');
}

export interface IcsOptions { quests: boolean; days: number; events: boolean; objectives: boolean; reminders: boolean }

/** Fichier .ics compatible Calendrier Apple / Google : quêtes du jour, rappels, événements, objectifs. */
export function buildIcs(state: State, o: IcsOptions): string {
  const out: string[] = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Rise//Programme//FR', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Rise · Mon arc'];
  const today = todayKey();
  const end = addDays(state.arc.start, state.arc.length - 1);
  const last = o.days > 0 ? (addDays(today, o.days - 1) < end ? addDays(today, o.days - 1) : end) : end;

  if (o.quests) {
    for (let d = today; d <= last; d = addDays(d, 1)) {
      const qs = questsForDay(state, d);
      if (!qs.length) continue;
      const n = Math.floor((fromKey(d).getTime() - fromKey(state.arc.start).getTime()) / 86400000) + 1;
      out.push(ev(`q-${d}`, d, {
        time: state.reminders.morning, minutes: 15, alarm: 0,
        title: `⚔ Jour ${n} · ${qs.length} quête${qs.length > 1 ? 's' : ''}`,
        desc: qs.map(q => `${q.icon} ${q.name}${q.target ? ` ${q.target} ${q.unit || ''}` : ''} (rang ${q.rank})`).join('\n'),
      }));
    }
  }
  if (o.reminders) {
    const until = d8(end) + 'T235959Z';
    out.push(ev('bilan-soir', today, { time: state.reminders.evening, minutes: 10, alarm: 0, title: '🌙 Bilan du soir · LE CODE', desc: 'Ai-je vécu le code aujourd’hui ? Coche tes quêtes et ton bilan dans Rise.', rrule: `FREQ=DAILY;UNTIL=${until}` }));
  }
  if (o.events) {
    for (const e of state.events) {
      out.push(ev(`e-${e.id}`, e.date, {
        time: e.time, minutes: 30, alarm: e.time ? 10 : undefined, title: e.title, desc: e.note,
        rrule: e.repeat === 'daily' ? 'FREQ=DAILY' : e.repeat === 'weekly' ? 'FREQ=WEEKLY' : undefined,
      }));
    }
  }
  if (o.objectives) {
    for (const ob of state.objectives) if (!ob.done)
      out.push(ev(`o-${ob.id}`, ob.date, { title: `🎯 Objectif : ${ob.title}`, desc: ob.note, alarm: 60 * 24 }));
  }
  out.push('END:VCALENDAR');
  return out.join('\r\n');
}
