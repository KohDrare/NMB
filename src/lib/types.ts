export type StatKey = 'force' | 'focus' | 'discipline' | 'sagesse' | 'vitalite' | 'confiance';
export type Rank = 'E' | 'D' | 'C' | 'B' | 'A' | 'S';
export type ThemeKey = 'systeme' | 'braise' | 'ombre' | 'jade' | 'sang';
export type Pillar = 'luffy' | 'goku' | 'onizuka' | 'presence';
export type Goal = 'corps' | 'esprit' | 'discipline' | 'social' | 'etudes' | 'creativite' | 'sommeil';
export type Weakness = 'telephone' | 'procrastination' | 'sommeil' | 'motivation' | 'stress' | 'constance' | 'confiance';

/** Une étape du programme : à partir du jour `from` (0 = jour 1 de l'arc) la quête prend ces réglages. */
export interface Stage {
  from: number;
  name: string;
  days: number[];       // 0 = dimanche … 6 = samedi
  rank: Rank;
  target?: number;
  level: number;
  custom?: boolean;     // modifiée à la main par le joueur : on ne la recale plus sur la bibliothèque
}

export interface Quest {
  id: string;
  name: string;
  icon: string;
  stat: StatKey;
  pillar?: Pillar;
  rank: Rank;
  days: number[];
  kind: 'check' | 'count';
  target?: number;
  unit?: string;
  archived?: boolean;
  createdAt: string;
  libKey?: string;      // quête issue de la bibliothèque
  stages?: Stage[];     // programme progressif
  slot?: 'matin' | 'journee' | 'soir' | 'any';
  reason?: string;      // pourquoi le Système l'a choisie
  when?: string;        // moment conseillé
  myWhy?: string;       // le pourquoi personnel du joueur
}

export interface Arc { id: string; name: string; start: string; length: number }

export interface Profile {
  name: string; why: string; avatar: string;
  goals: Goal[];
  weaknesses: Weakness[];
  level: 0 | 1 | 2;                 // débutant / intermédiaire / avancé
  chrono: 'matin' | 'soir';
  minutes: number;                  // temps dispo par jour
  busyDays: number[];
  intensity: 'doux' | 'equilibre' | 'hardcore' | 'extreme';
  voie: 'luffy' | 'goku' | 'onizuka';
  restDay: number | null;
  answers?: Record<string, string | string[] | number>;
  focus?: string[];          // quêtes prioritaires déduites du questionnaire
  reasons?: Record<string, string>;
  classKey?: string;
}

export interface JournalEntry { mood?: number; note?: string }

export interface CodeEntry {
  checks?: number[];               // index des items du bilan du soir
  side?: 'jedi' | 'gris' | 'sith';
  aventure?: string;               // « Quelle aventure je continue aujourd'hui ? »
}

export interface CalEvent {
  id: string; title: string; date: string; time?: string; dur?: number;   // durée en minutes
  repeat: 'none' | 'daily' | 'weekly';
  note?: string;
  cat?: string;   // cours, sport, travail, rappel, exam, perso
}

export interface Objective {
  id: string; title: string; date: string; stat?: StatKey; pillar?: Pillar; done: boolean; note?: string; tpl?: string;
}

export interface State {
  version: 2;
  onboarded: boolean;
  profile: Profile;
  theme: ThemeKey;
  arc: Arc;
  pastArcs: (Arc & { xp: number; perfect: number })[];
  quests: Quest[];
  log: Record<string, Record<string, number>>;
  journal: Record<string, JournalEntry>;
  code: Record<string, CodeEntry>;
  events: CalEvent[];
  objectives: Objective[];
  reminders: { morning: string; evening: string; enabled: boolean };
  seenAchievements: string[];
  lastLevelSeen: number;
  updatedAt?: number;
  adapt?: Record<string, string>;   // questId → date de la dernière mise au point
  adaptSeen?: string;               // date du dernier popup
  study?: import('./study').Study;
  studyDone?: Record<string, boolean>;               // blocs de révision faits                   // plan de session (révisions en arcs + examens)
  calendars?: import('./icsimport').ImportedCal[];   // calendriers importés (Apple)
  whyChains?: WhyChain[];           // chaînes des pourquoi
  ui?: 'pixel' | 'glass' | 'vice' | 'cahier' | 'epure' | 'gameboy';
  gbShell?: string;
  gbScreen?: string;
  social?: { handle?: string; shareQuests?: boolean; shareWhy?: boolean };
  music?: { on?: boolean; track?: string };
  viceBg?: string;
  viceDeco?: 'design' | 'uni';   // Vice : avec les palmiers et la ville, ou fond uni   // fond du style Vice (couchant, minuit, néon, plage, océan)   // musique de fond (style Vice), morceaux gardés sur l'appareil
  mode?: 'dark' | 'light' | 'auto';  // mode nuit / jour           // style de l'interface
  space?: ArcSpace;                 // page Arc (ex Spring Fucking Arc)
}

export interface WhyChain { id: string; date: string; topic: string; steps: string[]; root?: string }

/* Page Arc : une période de ta vie, ses domaines en bulles, le temps qui passe. */
export interface ArcBubble { id: string; label: string; notes: string; importance: 'low' | 'mid' | 'high'; stat?: StatKey }
export interface ArcSpace {
  title: string; above: string; below: string;
  start: string; end: string;               // dates AAAA-MM-JJ (fin exclue, comme sur le site)
  palette: string;                          // 'app' ou mauve, bleu, rose, vert, rouge, orange, or
  bubbles: ArcBubble[];
  view?: 'bulles' | 'temps'; gran?: 'jour' | 'semaine' | 'mois';
}
