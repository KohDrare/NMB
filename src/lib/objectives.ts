import type { StatKey } from './types';

/* Catalogue d'objectifs organisé en 3 étages :
   🌱 racines    : mauvaises habitudes / dépendances qui pèsent sur presque tout
   🧱 fondations : ce qui soutient tout le reste (sommeil, énergie, calme, discipline)
   🏆 résultats  : ce qu'on veut atteindre (examens, 5 km, projet…)
   `links` : les objectifs sur lesquels celui-ci pèse, avec le pourquoi. */

export type Tier = 'racine' | 'fondation' | 'resultat';
export interface ObjTpl { k: string; title: string; short: string; icon: string; stat: StatKey; tier: Tier; quests: string[]; links: { to: string; why: string }[] }

export const TIERS: Record<Tier, { label: string; icon: string; color: string; text: string }> = {
  racine: { label: 'Racines', icon: '🌱', color: '#ff5d6c', text: 'Les mauvaises habitudes et dépendances qui pèsent sur presque tout. Les traiter débloque le reste.' },
  fondation: { label: 'Fondations', icon: '🧱', color: '#ffb84d', text: 'Ce qui soutient tout le reste : sommeil, énergie, calme, discipline.' },
  resultat: { label: 'Résultats', icon: '🏆', color: '#5dffa8', text: 'Ce que tu veux atteindre. Plus facile quand racines et fondations tiennent.' },
};

export const OBJECTIVES: ObjTpl[] = [
  // 🌱 Racines
  { k: 'nophone', tier: 'racine', title: 'Reprendre le contrôle de mon téléphone', short: 'Téléphone', icon: '📱', stat: 'discipline', quests: ['ecran', 'lecture'], links: [
    { to: 'focus', why: 'on procrastine souvent… en scrollant : le téléphone est la porte de sortie la plus facile' },
    { to: 'calm', why: 'notifications, comparaison et infos en continu entretiennent l’anxiété' },
    { to: 'sleep', why: 'écran tard le soir = endormissement retardé et sommeil plus court' },
    { to: 'exams', why: 'chaque notification casse la concentration' },
    { to: 'books', why: 'le temps de scroll est le temps de lecture perdu' },
    { to: 'family', why: 'on est là sans être là' },
    { to: 'mind', why: 'comparaison permanente avec la vie « parfaite » des autres' },
  ] },
  { k: 'drugs', tier: 'racine', title: 'Arrêter ou réduire la drogue (cannabis…)', short: 'Drogue', icon: '🌿', stat: 'vitalite', quests: ['nodrug', 'marche'], links: [
    { to: 'focus', why: 'motivation et mémoire en baisse, tout semble moins urgent' },
    { to: 'exams', why: 'apprentissage et concentration plus difficiles' },
    { to: 'sleep', why: 'le sommeil est perturbé, surtout à l’arrêt' },
    { to: 'mind', why: 'anxiété et humeur basse peuvent s’installer' },
    { to: 'energy', why: 'fatigue et manque d’envie' },
    { to: 'project', why: 'les projets restent des idées' },
  ] },
  { k: 'alcool', tier: 'racine', title: 'Réduire l’alcool', short: 'Alcool', icon: '🍺', stat: 'vitalite', quests: ['alcool'], links: [
    { to: 'sleep', why: 'on s’endort plus vite mais on dort moins bien' },
    { to: 'energy', why: 'lendemains au ralenti' },
    { to: 'fit', why: 'récupération et performance en baisse' },
    { to: 'mind', why: 'moral plus bas les jours suivants' },
    { to: 'eat', why: 'on mange moins bien en buvant et le lendemain' },
  ] },
  { k: 'nosmoke', tier: 'racine', title: 'Arrêter de fumer / vapoter', short: 'Tabac', icon: '🚭', stat: 'vitalite', quests: ['notabac', 'marche'], links: [
    { to: 'run5k', why: 'souffle et endurance' },
    { to: 'fit', why: 'récupération et capacité cardio' },
    { to: 'energy', why: 'les montagnes russes du manque fatiguent' },
    { to: 'calm', why: 'la cigarette donne l’impression de calmer, mais le manque crée l’anxiété qu’elle soulage' },
  ] },
  { k: 'noporn', tier: 'racine', title: 'Arrêter le porno', short: 'Porno', icon: '🚫', stat: 'discipline', quests: ['noporn', 'froid'], links: [
    { to: 'sleep', why: 'souvent tard la nuit, téléphone au lit' },
    { to: 'mind', why: 'culpabilité, isolement' },
    { to: 'social', why: 'il remplace de vraies connexions' },
    { to: 'focus', why: 'stimulation facile qui rend le reste fade' },
  ] },
  { k: 'gaming', tier: 'racine', title: 'Moins jouer aux jeux vidéo', short: 'Jeux vidéo', icon: '🎮', stat: 'discipline', quests: ['gaming'], links: [
    { to: 'sleep', why: 'les sessions débordent sur la nuit' },
    { to: 'focus', why: 'les devoirs passent après « une dernière partie »' },
    { to: 'exams', why: 'temps d’étude grignoté' },
    { to: 'fit', why: 'heures assises' },
  ] },

  // 🧱 Fondations
  { k: 'sleep', tier: 'fondation', title: 'Dormir 7 à 8 h par nuit', short: 'Sommeil', icon: '😴', stat: 'vitalite', quests: ['coucher', 'ecran'], links: [
    { to: 'energy', why: 'le sommeil est la première source d’énergie' },
    { to: 'focus', why: 'fatigué, on procrastine plus' },
    { to: 'calm', why: 'le manque de sommeil amplifie le stress' },
    { to: 'fit', why: 'le muscle se construit en dormant' },
    { to: 'exams', why: 'la mémoire se consolide la nuit' },
    { to: 'mind', why: 'humeur plus stable' },
  ] },
  { k: 'early', tier: 'fondation', title: 'Me lever tôt sans galérer', short: 'Réveil', icon: '🌅', stat: 'discipline', quests: ['reveil', 'soleil', 'coucher'], links: [
    { to: 'discipline', why: 'la première victoire de la journée' },
    { to: 'focus', why: 'du temps calme avant les distractions' },
  ] },
  { k: 'energy', tier: 'fondation', title: 'Avoir plus d’énergie', short: 'Énergie', icon: '⚡', stat: 'vitalite', quests: ['eau', 'soleil', 'marche'], links: [
    { to: 'fit', why: 'de l’énergie pour s’entraîner' }, { to: 'run5k', why: 'du souffle et de l’énergie pour courir' }, { to: 'focus', why: 'on commence plus facilement' }, { to: 'project', why: 'il reste de l’énergie le soir' },
  ] },
  { k: 'eat', tier: 'fondation', title: 'Manger plus sainement', short: 'Alimentation', icon: '🥗', stat: 'vitalite', quests: ['manger', 'eau'], links: [
    { to: 'energy', why: 'moins de coups de barre' }, { to: 'fit', why: 'le carburant de l’entraînement' },
  ] },
  { k: 'calm', tier: 'fondation', title: 'Être plus calme, moins stressé', short: 'Calme', icon: '🧘', stat: 'sagesse', quests: ['meditation', 'pauses'], links: [
    { to: 'sleep', why: 'un mental qui tourne empêche de dormir' },
    { to: 'focus', why: 'on fuit dans les distractions pour éviter le stress' },
    { to: 'social', why: 'plus serein avec les autres' },
    { to: 'nophone', why: 'moins besoin de fuir dans le scroll' },
  ] },
  { k: 'mind', tier: 'fondation', title: 'Aller mieux dans ma tête', short: 'Mental', icon: '🙏', stat: 'sagesse', quests: ['gratitude', 'journal', 'soleil'], links: [
    { to: 'calm', why: 'mettre des mots apaise' }, { to: 'family', why: 'on s’ouvre plus aux autres' }, { to: 'project', why: 'l’envie revient' },
  ] },
  { k: 'discipline', tier: 'fondation', title: 'Devenir quelqu’un de discipliné', short: 'Discipline', icon: '🔒', stat: 'discipline', quests: ['froid', 'preparer', 'reveil'], links: [
    { to: 'focus', why: 'faire même sans envie' }, { to: 'fit', why: 'régularité à l’entraînement' }, { to: 'exams', why: 'réviser chaque jour' }, { to: 'project', why: 'avancer chaque semaine' },
  ] },
  { k: 'focus', tier: 'fondation', title: 'Arrêter de procrastiner', short: 'Procrastination', icon: '🎯', stat: 'focus', quests: ['deepwork', 'preparer'], links: [
    { to: 'exams', why: 'réviser à temps' }, { to: 'project', why: 'passer à l’action' }, { to: 'books', why: 'faire ce qu’on s’était promis' },
  ] },

  // 🏆 Résultats
  { k: 'run5k', tier: 'resultat', title: 'Courir 5 km sans m’arrêter', short: '5 km', icon: '🏃', stat: 'force', quests: ['course', 'marche'], links: [] },
  { k: 'pushups50', tier: 'resultat', title: 'Faire 50 pompes d’affilée', short: '50 pompes', icon: '💪', stat: 'force', quests: ['pompes'], links: [] },
  { k: 'fit', tier: 'resultat', title: 'Être en meilleure forme physique', short: 'Forme', icon: '🏋️', stat: 'force', quests: ['seance', 'mobilite'], links: [{ to: 'calm', why: 'le sport fait baisser le stress' }, { to: 'sleep', why: 'on dort mieux après l’effort' }] },
  { k: 'books', tier: 'resultat', title: 'Lire 3 livres', short: 'Lecture', icon: '📚', stat: 'sagesse', quests: ['lecture'], links: [] },
  { k: 'exams', tier: 'resultat', title: 'Réussir mes examens', short: 'Examens', icon: '🎓', stat: 'focus', quests: ['etudier', 'deepwork', 'preparer'], links: [] },
  { k: 'project', tier: 'resultat', title: 'Avancer sérieusement sur mon projet', short: 'Projet', icon: '🏴‍☠️', stat: 'confiance', quests: ['reve', 'deepwork'], links: [] },
  { k: 'create', tier: 'resultat', title: 'Créer et publier quelque chose', short: 'Créer', icon: '🎨', stat: 'confiance', quests: ['creer'], links: [] },
  { k: 'social', tier: 'resultat', title: 'Oser parler aux gens', short: 'Confiance', icon: '🗣️', stat: 'confiance', quests: ['inconnu', 'inconfort'], links: [] },
  { k: 'family', tier: 'resultat', title: 'Être plus présent pour mes proches', short: 'Proches', icon: '🫂', stat: 'confiance', quests: ['famille', 'sincere'], links: [] },
];
export const OBJ = Object.fromEntries(OBJECTIVES.map(o => [o.k, o])) as Record<string, ObjTpl>;

/** Objectifs qui pèsent sur `k` (ses causes possibles), racines d'abord. */
export function causesOf(k: string): { from: ObjTpl; why: string }[] {
  const order = { racine: 0, fondation: 1, resultat: 2 };
  return OBJECTIVES.flatMap(o => o.links.filter(l => l.to === k).map(l => ({ from: o, why: l.why })))
    .sort((a, b) => order[a.from.tier] - order[b.from.tier]);
}

/** Nombre d'objectifs touchés directement ou indirectement (influence). */
export function influence(k: string): string[] {
  const seen = new Set<string>(); const stack = [k];
  while (stack.length) { const x = stack.pop()!; for (const l of OBJ[x]?.links || []) if (!seen.has(l.to) && l.to !== k) { seen.add(l.to); stack.push(l.to); } }
  return [...seen];
}
