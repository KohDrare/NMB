/* Plan de session : les révisions jour par jour, regroupées en arcs de couleur par cours, et les examens.
   S'importe directement depuis la page de révision (Session de janvier.html). */

export interface StudyCourse { id: string; name: string; short: string; color: string; tier?: string; strat?: string }
export interface StudyBlock { d: string; c: string; h: number; note: string }
export interface StudyExam { c: string; d: string; s: string; e: string }
export interface Study {
  name: string;
  courses: StudyCourse[];
  plan: StudyBlock[];
  exams: StudyExam[];
  work?: { d: string; place: string; s: string; e: string }[];
  blocus?: string;
  session?: string;
  done?: Record<string, boolean>;   // bloc fait : clé `${d}:${c}`
}

const str = (s: string) => s.replace(/\\'/g, "'").replace(/\\"/g, '"');

/** Lit la page de révision et en tire le plan. Renvoie null si ce n'est pas une page de plan. */
export function parseStudyHtml(html: string, fileName = 'Session'): Study | null {
  const pi = html.indexOf('const PLAN=');
  const ci = html.indexOf('const COURSES');
  if (pi < 0 || ci < 0) return null;

  // plan : [date, cours, heures, tâche]
  const pEnd = html.indexOf('];', pi);
  let raw: [string, string, number, string][];
  try { raw = JSON.parse(html.slice(pi + 'const PLAN='.length, pEnd + 1)); } catch { return null; }

  // cours, couleurs et créneaux d'examen
  const cBlock = html.slice(ci, html.indexOf('];', ci) + 2);
  const courses: StudyCourse[] = [], exams: StudyExam[] = [];
  const re = /id:'(\w+)',name:'((?:[^'\\]|\\.)*)',short:'((?:[^'\\]|\\.)*)'[^{}]*?color:'(#[0-9a-fA-F]{3,8})'[^{}]*?ses:(\[(?:\[[^\]]*\],?)*\])/g;
  for (let m; (m = re.exec(cBlock));) {
    courses.push({ id: m[1], name: str(m[2]), short: str(m[3]), color: m[4] });
    try { for (const [d, s, e] of JSON.parse(m[5].replace(/'/g, '"')) as string[][]) exams.push({ c: m[1], d, s, e }); } catch { /* */ }
  }
  if (!courses.length) return null;

  // priorités et stratégie par cours (facultatif)
  const grab = (name: string) => { const i = html.indexOf(name); return i < 0 ? '' : html.slice(i, html.indexOf('};', i) + 2); };
  const tiers = grab('const TIERS='), tierL = grab('const TIER_L='), strat = grab('const STRAT=');
  const TL: Record<string, string> = {};
  for (const m of tierL.matchAll(/(\w+):'((?:[^'\\]|\\.)*)'/g)) TL[m[1]] = str(m[2]);
  for (const m of tiers.matchAll(/(\w+):'(\w+)'/g)) { const c = courses.find(x => x.id === m[1]); if (c) c.tier = TL[m[2]] || m[2]; }
  for (const m of strat.matchAll(/(\w+):"((?:[^"\\]|\\.)*)"/g)) { const c = courses.find(x => x.id === m[1]); if (c) c.strat = str(m[2]); }

  // jours de boulot
  const work: Study['work'] = [];
  const wi = html.indexOf('const WORK=');
  if (wi >= 0) {
    try {
      const obj = JSON.parse(html.slice(wi + 'const WORK='.length, html.indexOf('}', wi) + 1)) as Record<string, string>;
      const t = html.slice(html.indexOf('const WORK_T='), html.indexOf('];', html.indexOf('const WORK_T=')) + 1).match(/'(\d\d:\d\d)','(\d\d:\d\d)'/);
      for (const [d, place] of Object.entries(obj)) work.push({ d, place, s: t?.[1] || '10:00', e: t?.[2] || '18:30' });
    } catch { /* */ }
  }
  const blocus = html.match(/data-jump="(\d{4}-\d\d-\d\d)">Aller au blocus/)?.[1];
  const session = html.match(/SESSION_START='(\d{4}-\d\d-\d\d)'/)?.[1];

  const plan = raw.filter(r => courses.some(c => c.id === r[1])).map(([d, c, h, note]) => ({ d, c, h, note }));
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1]?.trim();
  return { name: title || fileName.replace(/\.html?$/i, ''), courses, plan, exams, work, blocus, session, done: {} };
}

export const fmtH = (h: number) => h % 1 ? `${Math.floor(h)} h ${String(Math.round((h % 1) * 60)).padStart(2, '0')}` : `${h} h`;
export const courseOf = (s: Study, id: string) => s.courses.find(c => c.id === id);

/** Le bloc de révision d'un jour (un seul par jour dans le plan). */
export const blockOn = (s: Study | undefined, d: string) => s?.plan.find(b => b.d === d);

/** Arc : suite de jours consécutifs consacrés au même cours. Renvoie la position du jour dans son arc. */
export function arcAt(s: Study | undefined, d: string, addDays: (k: string, n: number) => string) {
  const b = blockOn(s, d);
  if (!s || !b) return null;
  const prev = blockOn(s, addDays(d, -1)), next = blockOn(s, addDays(d, 1));
  return { b, start: prev?.c !== b.c, end: next?.c !== b.c };
}

/** Prochain examen à partir d'un jour. */
export function nextExam(s: Study | undefined, d: string) {
  return s?.exams.filter(e => e.d >= d).sort((a, b) => (a.d + a.s).localeCompare(b.d + b.s))[0];
}

/* ---------- Sur mesure (Arthur) : plan intégré, sans import ---------- */
import { MY_CLASSES, MY_STUDY } from './myStudy';
type StLike = { study?: Study; studyDone?: Record<string, boolean>; calendars?: { url?: string; name: string }[]; profile?: { name?: string } };
const isMine = (s: StLike) => !!(s.calendars?.some(c => /ichec/i.test(c.url || '') || /ichec|session de janvier/i.test(c.name)) || /arthur/i.test(s.profile?.name || ''));
/** Le plan actif : celui importé, sinon le plan intégré d'Arthur. Les cases cochées vivent dans state.studyDone. */
export function getStudy(s: StLike): Study | undefined {
  const base = s.study || (isMine(s) ? MY_STUDY : undefined);
  return base && { ...base, done: { ...(base.done || {}), ...(s.studyDone || {}) } };
}
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
/** Arcs nommés : une suite de jours sur le même cours qui commence par un vrai bloc (3 h ou plus). */
export function arcsOf(st: Study, addDays: (k: string, n: number) => string) {
  const runs: { c: string; from: string; to: string; max: number }[] = [];
  for (const b of [...st.plan].sort((a, b) => a.d.localeCompare(b.d))) {
    const last = runs[runs.length - 1];
    if (last && last.c === b.c && addDays(last.to, 1) === b.d) { last.to = b.d; last.max = Math.max(last.max, b.h); }
    else runs.push({ c: b.c, from: b.d, to: b.d, max: b.h });
  }
  const count: Record<string, number> = {};
  return runs.filter(r => r.max >= 3).map(r => {
    count[r.c] = (count[r.c] || 0) + 1;
    return { c: r.c, from: r.from, to: r.to, name: `${courseOf(st, r.c)?.short || r.c} ${ROMAN[count[r.c] - 1] || count[r.c]}` };
  });
}
/** Couleur de cours pour un cours de l'horaire ICHEC (même jour, même heure de début). */
export function classCourse(st: Study | undefined, date: string, time?: string) {
  if (!st || !time) return undefined;
  const m = MY_CLASSES.find(c => c[0] === date && c[1] === time);
  return m ? courseOf(st, m[3]) : undefined;
}
