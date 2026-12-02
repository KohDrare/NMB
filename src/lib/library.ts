import type { Goal, Pillar, Rank, StatKey, Weakness } from './types';

export interface LibLevel { name: string; rank: Rank; target?: number; freq: number }
export interface LibQuest {
  key: string;
  icon: string;
  stat: StatKey;
  pillar: Pillar;
  kind: 'check' | 'count';
  unit?: string;
  minutes: number;           // coût moyen en temps
  slot: 'matin' | 'journee' | 'soir' | 'any';
  physical?: boolean;        // évite deux jours d'affilée + respecte le jour de repos
  goals: Goal[];
  weak: Weakness[];
  levels: LibLevel[];        // du plus facile au plus dur (freq = fois par semaine)
}

/** Bibliothèque de quêtes progressives. Chaque niveau renforce la quête. */
export const LIBRARY: LibQuest[] = [
  // ---- Présence (le socle) ----
  { key: 'meditation', icon: '🧘', stat: 'sagesse', pillar: 'presence', kind: 'check', minutes: 15, slot: 'matin', goals: ['esprit'], weak: ['stress', 'constance'],
    levels: [{ name: 'Méditer 10 min', rank: 'D', freq: 5 }, { name: 'Méditer 10 min', rank: 'D', freq: 7 }, { name: 'Méditer 15 min', rank: 'C', freq: 7 }, { name: 'Méditer 20 min', rank: 'B', freq: 7 }, { name: 'Méditer 30 min', rank: 'A', freq: 7 }] },
  { key: 'pauses', icon: '🫁', stat: 'sagesse', pillar: 'presence', kind: 'count', unit: '×', minutes: 3, slot: 'journee', goals: ['esprit'], weak: ['stress', 'telephone'],
    levels: [{ name: 'Pause respiration (1 min)', rank: 'E', target: 1, freq: 7 }, { name: 'Pause respiration (1 min)', rank: 'E', target: 3, freq: 7 }, { name: 'Pause respiration (1 min)', rank: 'D', target: 5, freq: 7 }] },
  { key: 'marche', icon: '🚶', stat: 'vitalite', pillar: 'presence', kind: 'check', minutes: 25, slot: 'any', goals: ['corps', 'esprit'], weak: ['stress', 'motivation'],
    levels: [{ name: 'Marcher 15 min sans écouteurs', rank: 'E', freq: 3 }, { name: 'Marcher 25 min sans écouteurs', rank: 'D', freq: 4 }, { name: 'Marcher 40 min sans écouteurs', rank: 'C', freq: 4 }] },

  // ---- Goku : progression, corps, discipline ----
  { key: 'pompes', icon: '💪', stat: 'force', pillar: 'goku', kind: 'count', unit: 'reps', minutes: 6, slot: 'matin', physical: true, goals: ['corps'], weak: ['motivation'],
    levels: [{ name: 'Pompes', rank: 'E', target: 10, freq: 3 }, { name: 'Pompes', rank: 'D', target: 20, freq: 3 }, { name: 'Pompes', rank: 'C', target: 35, freq: 4 }, { name: 'Pompes', rank: 'B', target: 50, freq: 4 }, { name: 'Pompes', rank: 'A', target: 80, freq: 5 }] },
  { key: 'course', icon: '🏃', stat: 'force', pillar: 'goku', kind: 'count', unit: 'km', minutes: 35, slot: 'any', physical: true, goals: ['corps'], weak: ['stress'],
    levels: [{ name: 'Courir dehors', rank: 'D', target: 2, freq: 2 }, { name: 'Courir dehors', rank: 'C', target: 3, freq: 2 }, { name: 'Courir dehors', rank: 'B', target: 5, freq: 3 }, { name: 'Courir dehors', rank: 'A', target: 7, freq: 3 }] },
  { key: 'seance', icon: '🏋️', stat: 'force', pillar: 'goku', kind: 'check', minutes: 50, slot: 'any', physical: true, goals: ['corps'], weak: ['motivation'],
    levels: [{ name: 'Séance de sport 30 min', rank: 'C', freq: 2 }, { name: 'Séance de sport 45 min', rank: 'B', freq: 3 }, { name: 'Séance de sport 1h', rank: 'A', freq: 4 }] },
  { key: 'mobilite', icon: '🤸', stat: 'vitalite', pillar: 'goku', kind: 'check', minutes: 8, slot: 'soir', goals: ['corps', 'sommeil'], weak: [],
    levels: [{ name: 'Étirements 5 min', rank: 'E', freq: 3 }, { name: 'Étirements 10 min', rank: 'D', freq: 4 }, { name: 'Étirements 15 min', rank: 'C', freq: 5 }] },
  { key: 'froid', icon: '🧊', stat: 'discipline', pillar: 'goku', kind: 'check', minutes: 3, slot: 'matin', goals: ['discipline'], weak: ['motivation', 'confiance'],
    levels: [{ name: 'Douche froide 30 s', rank: 'D', freq: 3 }, { name: 'Douche froide 1 min', rank: 'C', freq: 5 }, { name: 'Douche froide 2 min', rank: 'B', freq: 7 }] },
  { key: 'inconfort', icon: '🔥', stat: 'confiance', pillar: 'goku', kind: 'check', minutes: 10, slot: 'journee', goals: ['discipline', 'social'], weak: ['confiance', 'motivation'],
    levels: [{ name: 'Faire une chose inconfortable', rank: 'C', freq: 2 }, { name: 'Faire une chose inconfortable', rank: 'C', freq: 4 }, { name: 'Faire une chose inconfortable', rank: 'B', freq: 7 }] },
  { key: 'reveil', icon: '🌅', stat: 'discipline', pillar: 'goku', kind: 'check', minutes: 0, slot: 'matin', goals: ['discipline', 'sommeil'], weak: ['sommeil', 'procrastination'],
    levels: [{ name: 'Se lever avant 8h', rank: 'D', freq: 5 }, { name: 'Se lever avant 7h30', rank: 'C', freq: 6 }, { name: 'Se lever avant 7h', rank: 'B', freq: 7 }] },
  { key: 'deepwork', icon: '🎯', stat: 'focus', pillar: 'goku', kind: 'check', minutes: 50, slot: 'journee', goals: ['etudes', 'discipline'], weak: ['procrastination', 'telephone'],
    levels: [{ name: 'Travail profond 25 min', rank: 'D', freq: 4 }, { name: 'Travail profond 50 min', rank: 'C', freq: 5 }, { name: 'Travail profond 90 min', rank: 'B', freq: 5 }, { name: 'Travail profond 2h', rank: 'A', freq: 5 }] },
  { key: 'etudier', icon: '📝', stat: 'focus', pillar: 'goku', kind: 'check', minutes: 40, slot: 'soir', goals: ['etudes'], weak: ['procrastination'],
    levels: [{ name: 'Étudier / apprendre 20 min', rank: 'D', freq: 4 }, { name: 'Étudier / apprendre 40 min', rank: 'C', freq: 5 }, { name: 'Étudier / apprendre 1h', rank: 'B', freq: 5 }] },

  // ---- Discipline du quotidien ----
  { key: 'ecran', icon: '📵', stat: 'discipline', pillar: 'presence', kind: 'check', minutes: 0, slot: 'any', goals: ['discipline', 'esprit'], weak: ['telephone', 'procrastination'],
    levels: [{ name: 'Pas de téléphone la 1re heure', rank: 'D', freq: 4 }, { name: 'Max 2h de réseaux', rank: 'C', freq: 7 }, { name: 'Max 1h de réseaux', rank: 'B', freq: 7 }] },
  { key: 'coucher', icon: '😴', stat: 'vitalite', pillar: 'goku', kind: 'check', minutes: 0, slot: 'soir', goals: ['sommeil'], weak: ['sommeil', 'telephone'],
    levels: [{ name: 'Au lit avant minuit', rank: 'D', freq: 5 }, { name: 'Au lit avant 23h30', rank: 'C', freq: 6 }, { name: 'Au lit avant 23h, écran coupé', rank: 'B', freq: 7 }] },
  { key: 'eau', icon: '💧', stat: 'vitalite', pillar: 'goku', kind: 'count', unit: 'verres', minutes: 0, slot: 'any', goals: ['corps', 'sommeil'], weak: [],
    levels: [{ name: 'Boire de l’eau', rank: 'E', target: 5, freq: 7 }, { name: 'Boire de l’eau', rank: 'E', target: 8, freq: 7 }] },
  { key: 'manger', icon: '🥗', stat: 'vitalite', pillar: 'goku', kind: 'check', minutes: 0, slot: 'any', goals: ['corps'], weak: [],
    levels: [{ name: 'Un repas sain', rank: 'D', freq: 4 }, { name: 'Pas de sucre ajouté', rank: 'C', freq: 5 }, { name: 'Manger propre toute la journée', rank: 'B', freq: 6 }] },
  { key: 'preparer', icon: '🧹', stat: 'discipline', pillar: 'goku', kind: 'check', minutes: 10, slot: 'soir', goals: ['discipline'], weak: ['procrastination', 'constance'],
    levels: [{ name: 'Préparer demain (sac, tenue, 3 priorités)', rank: 'E', freq: 4 }, { name: 'Préparer demain (sac, tenue, 3 priorités)', rank: 'D', freq: 6 }] },

  // ---- Luffy : liberté, rêve, aventure ----
  { key: 'reve', icon: '🏴‍☠️', stat: 'confiance', pillar: 'luffy', kind: 'check', minutes: 40, slot: 'journee', goals: ['creativite', 'discipline'], weak: ['procrastination', 'motivation'],
    levels: [{ name: 'Avancer 20 min sur mon rêve', rank: 'D', freq: 3 }, { name: 'Avancer 45 min sur mon rêve', rank: 'C', freq: 4 }, { name: 'Avancer 1h30 sur mon rêve', rank: 'B', freq: 5 }] },
  { key: 'creer', icon: '🎨', stat: 'confiance', pillar: 'luffy', kind: 'check', minutes: 30, slot: 'soir', goals: ['creativite'], weak: ['confiance'],
    levels: [{ name: 'Créer quelque chose', rank: 'C', freq: 2 }, { name: 'Créer et le montrer à quelqu’un', rank: 'B', freq: 2 }, { name: 'Publier une création', rank: 'A', freq: 1 }] },
  { key: 'curiosite', icon: '🧭', stat: 'sagesse', pillar: 'luffy', kind: 'check', minutes: 15, slot: 'any', goals: ['esprit', 'creativite'], weak: ['motivation'],
    levels: [{ name: 'Essayer un truc nouveau (curiosité)', rank: 'D', freq: 1 }, { name: 'Essayer un truc nouveau (curiosité)', rank: 'D', freq: 2 }, { name: 'Une petite aventure', rank: 'C', freq: 2 }] },
  { key: 'inconnu', icon: '🗣️', stat: 'confiance', pillar: 'luffy', kind: 'check', minutes: 5, slot: 'journee', goals: ['social'], weak: ['confiance'],
    levels: [{ name: 'Parler à quelqu’un de nouveau', rank: 'B', freq: 1 }, { name: 'Parler à quelqu’un de nouveau', rank: 'B', freq: 2 }, { name: 'Lancer une vraie conversation', rank: 'A', freq: 2 }] },
  { key: 'lecture', icon: '📚', stat: 'sagesse', pillar: 'luffy', kind: 'count', unit: 'pages', minutes: 20, slot: 'soir', goals: ['esprit', 'etudes'], weak: ['telephone'],
    levels: [{ name: 'Lire', rank: 'E', target: 5, freq: 5 }, { name: 'Lire', rank: 'D', target: 10, freq: 6 }, { name: 'Lire', rank: 'C', target: 20, freq: 7 }, { name: 'Lire', rank: 'B', target: 30, freq: 7 }] },

  // ---- Mauvaises habitudes à casser ----
  { key: 'noporn', icon: '🚫', stat: 'discipline', pillar: 'goku', kind: 'check', minutes: 0, slot: 'any', goals: ['discipline'], weak: [],
    levels: [{ name: 'Zéro porno', rank: 'C', freq: 7 }, { name: 'Zéro porno', rank: 'B', freq: 7 }, { name: 'Zéro porno', rank: 'A', freq: 7 }] },
  { key: 'notabac', icon: '🚭', stat: 'vitalite', pillar: 'goku', kind: 'check', minutes: 0, slot: 'any', goals: ['corps'], weak: [],
    levels: [{ name: 'Pas de tabac / vape avant midi', rank: 'D', freq: 7 }, { name: 'Pas de tabac / vape avant 18h', rank: 'C', freq: 7 }, { name: 'Zéro tabac / vape', rank: 'A', freq: 7 }] },
  { key: 'gaming', icon: '🎮', stat: 'discipline', pillar: 'goku', kind: 'check', minutes: 0, slot: 'soir', goals: ['discipline'], weak: ['procrastination'],
    levels: [{ name: 'Jeux vidéo max 2h', rank: 'D', freq: 7 }, { name: 'Jeux vidéo max 1h', rank: 'C', freq: 7 }, { name: 'Pas de jeux en semaine', rank: 'B', freq: 5 }] },
  { key: 'alcool', icon: '🍺', stat: 'vitalite', pillar: 'goku', kind: 'check', minutes: 0, slot: 'soir', goals: ['corps'], weak: [],
    levels: [{ name: 'Pas d’alcool en semaine', rank: 'C', freq: 5 }, { name: 'Zéro alcool', rank: 'B', freq: 7 }] },
  { key: 'nodrug', icon: '🌿', stat: 'vitalite', pillar: 'goku', kind: 'check', minutes: 0, slot: 'soir', goals: ['esprit'], weak: [],
    levels: [{ name: 'Pas de drogue en semaine', rank: 'C', freq: 5 }, { name: 'Pas de drogue en semaine', rank: 'B', freq: 5 }, { name: 'Zéro drogue', rank: 'A', freq: 7 }] },
  { key: 'soleil', icon: '☀️', stat: 'vitalite', pillar: 'presence', kind: 'check', minutes: 10, slot: 'matin', goals: ['sommeil', 'esprit'], weak: ['sommeil', 'motivation'],
    levels: [{ name: 'Lumière du jour 5 min au réveil', rank: 'E', freq: 5 }, { name: 'Lumière du jour 10 min au réveil', rank: 'E', freq: 7 }] },
  { key: 'gratitude', icon: '🙏', stat: 'sagesse', pillar: 'presence', kind: 'count', unit: '×', minutes: 3, slot: 'soir', goals: ['esprit'], weak: ['stress', 'motivation'],
    levels: [{ name: 'Noter une gratitude', rank: 'E', target: 1, freq: 7 }, { name: 'Noter mes gratitudes', rank: 'E', target: 3, freq: 7 }] },

  // ---- Onizuka : authenticité, cœur ----
  { key: 'sincere', icon: '💌', stat: 'confiance', pillar: 'onizuka', kind: 'check', minutes: 5, slot: 'journee', goals: ['social'], weak: ['confiance'],
    levels: [{ name: 'Message sincère à un proche', rank: 'D', freq: 2 }, { name: 'Message sincère à un proche', rank: 'D', freq: 3 }, { name: 'Dire en face ce que j’apprécie', rank: 'C', freq: 3 }] },
  { key: 'gentil', icon: '🤝', stat: 'confiance', pillar: 'onizuka', kind: 'check', minutes: 10, slot: 'any', goals: ['social'], weak: [],
    levels: [{ name: 'Un acte gentil concret', rank: 'D', freq: 2 }, { name: 'Un acte gentil concret', rank: 'D', freq: 4 }, { name: 'Aider vraiment quelqu’un', rank: 'C', freq: 3 }] },
  { key: 'journal', icon: '✍️', stat: 'sagesse', pillar: 'onizuka', kind: 'check', minutes: 8, slot: 'soir', goals: ['esprit'], weak: ['stress', 'constance'],
    levels: [{ name: 'Écrire une phrase sur ma journée', rank: 'E', freq: 5 }, { name: 'Bilan du soir Rise', rank: 'D', freq: 7 }, { name: 'Bilan + une leçon apprise', rank: 'C', freq: 7 }] },
  { key: 'famille', icon: '🏠', stat: 'confiance', pillar: 'onizuka', kind: 'check', minutes: 30, slot: 'soir', goals: ['social'], weak: ['telephone'],
    levels: [{ name: 'Moment sans écran avec la famille / les potes', rank: 'D', freq: 2 }, { name: 'Moment sans écran avec la famille / les potes', rank: 'C', freq: 3 }] },
];

export type Cat = 'corps' | 'esprit' | 'energie' | 'discipline' | 'lien' | 'reve';
export const CAT_OF: Record<string, Cat> = {
  meditation: 'esprit', pauses: 'esprit', marche: 'corps', pompes: 'corps', course: 'corps', seance: 'corps', mobilite: 'corps',
  froid: 'discipline', inconfort: 'discipline', reveil: 'energie', deepwork: 'reve', etudier: 'reve', ecran: 'discipline', coucher: 'energie',
  eau: 'energie', manger: 'energie', preparer: 'discipline', reve: 'reve', creer: 'reve', curiosite: 'reve', inconnu: 'lien', lecture: 'esprit',
  noporn: 'discipline', notabac: 'discipline', nodrug: 'discipline', gaming: 'discipline', alcool: 'discipline', soleil: 'energie', gratitude: 'esprit',
  sincere: 'lien', gentil: 'lien', journal: 'esprit', famille: 'lien',
};
export const CAT_LABEL: Record<Cat, string> = { corps: 'ton corps', esprit: 'ton esprit', energie: 'ton énergie (sommeil, eau, alimentation)', discipline: 'ta discipline', lien: 'tes relations', reve: 'tes projets et ton apprentissage' };

/** Moment conseillé (« quand, où ») : prévoir le moment double les chances de tenir. */
export const WHEN: Record<string, string> = {
  meditation: 'Juste après le réveil, avant le téléphone', pauses: 'À chaque transition (avant de manger, en sortant de cours)',
  marche: 'Après le repas de midi ou en fin de journée', pompes: 'Juste après le réveil, à côté du lit', course: 'Même créneau à chaque fois, tenue prête la veille',
  seance: 'Créneau fixe noté dans l’agenda', mobilite: 'Avant de dormir, sur le tapis', froid: 'À la fin de ta douche du matin',
  inconfort: 'Dès que tu sens l’hésitation : c’est le signal', reveil: 'Réveil loin du lit, lumière directe', deepwork: 'Ton meilleur moment de la journée, téléphone dans une autre pièce',
  etudier: 'Même heure chaque jour, même endroit', ecran: 'Le téléphone dort hors de ta chambre', coucher: 'Alarme « coucher » 30 min avant',
  eau: 'Un verre à chaque repas + gourde visible', manger: 'Prépare ou choisis ton repas avant d’avoir faim', preparer: 'Juste après le repas du soir',
  reve: 'Bloc fixe, avant les loisirs', creer: 'Le soir, avant les écrans', curiosite: 'Le week-end, sans plan', inconnu: 'En cours, au boulot, au sport',
  lecture: 'Au lit, à la place du téléphone', noporn: 'Téléphone hors de la chambre la nuit', notabac: 'Remplace par une marche ou de l’eau',
  gaming: 'Après tes quêtes du jour, minuteur lancé', nodrug: 'Prévois ta soirée à l’avance, surtout les moments où tu consommais', alcool: 'Décide avant de sortir', soleil: 'Dans les 30 min après le réveil',
  gratitude: 'Au lit, avant de dormir', sincere: 'Pendant une pause de la journée', gentil: 'Quand l’occasion se présente', journal: 'Juste avant de dormir',
  famille: 'Au repas du soir ou le week-end',
};

export const LIB = Object.fromEntries(LIBRARY.map(q => [q.key, q])) as Record<string, LibQuest>;

export const GOALS: { k: Goal; label: string; icon: string }[] = [
  { k: 'corps', label: 'Mon corps, ma forme', icon: '💪' },
  { k: 'esprit', label: 'Mon mental, le calme', icon: '🧠' },
  { k: 'discipline', label: 'Devenir discipliné', icon: '🔒' },
  { k: 'etudes', label: 'Études / travail', icon: '📚' },
  { k: 'social', label: 'Confiance & relations', icon: '🗣️' },
  { k: 'creativite', label: 'Mon projet, mon rêve', icon: '🏴‍☠️' },
  { k: 'sommeil', label: 'Mieux dormir, plus d’énergie', icon: '😴' },
];

export const WEAKNESSES: { k: Weakness; label: string; icon: string }[] = [
  { k: 'telephone', label: 'Le téléphone me bouffe', icon: '📱' },
  { k: 'procrastination', label: 'Je remets tout à plus tard', icon: '⏳' },
  { k: 'sommeil', label: 'Je dors mal / trop tard', icon: '🌙' },
  { k: 'motivation', label: 'Je manque de motivation', icon: '🪫' },
  { k: 'stress', label: 'Stress, je rumine', icon: '🌀' },
  { k: 'constance', label: 'Je commence fort puis j’abandonne', icon: '📉' },
  { k: 'confiance', label: 'Le regard des autres, j’ose pas', icon: '🙈' },
];
