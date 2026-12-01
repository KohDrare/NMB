import type { StatKey } from './types';

/* Catalogue d'objectifs : chaque objectif sait quelles quêtes y mènent. */
export interface ObjTpl { k: string; title: string; icon: string; stat: StatKey; quests: string[] }

export const OBJECTIVES: ObjTpl[] = [
  { k: 'run5k', title: 'Courir 5 km sans m’arrêter', icon: '🏃', stat: 'force', quests: ['course', 'marche'] },
  { k: 'pushups50', title: 'Faire 50 pompes d’affilée', icon: '💪', stat: 'force', quests: ['pompes'] },
  { k: 'fit', title: 'Être en meilleure forme physique', icon: '🏋️', stat: 'force', quests: ['seance', 'mobilite'] },
  { k: 'sleep', title: 'Dormir 7 à 8 h par nuit', icon: '😴', stat: 'vitalite', quests: ['coucher', 'ecran'] },
  { k: 'early', title: 'Me lever tôt sans galérer', icon: '🌅', stat: 'discipline', quests: ['reveil', 'soleil', 'coucher'] },
  { k: 'energy', title: 'Avoir plus d’énergie', icon: '⚡', stat: 'vitalite', quests: ['eau', 'soleil', 'marche'] },
  { k: 'eat', title: 'Manger plus sainement', icon: '🥗', stat: 'vitalite', quests: ['manger', 'eau'] },
  { k: 'nosmoke', title: 'Arrêter de fumer / vapoter', icon: '🚭', stat: 'vitalite', quests: ['notabac', 'marche'] },
  { k: 'nophone', title: 'Reprendre le contrôle de mon téléphone', icon: '📵', stat: 'discipline', quests: ['ecran', 'lecture'] },
  { k: 'noporn', title: 'Arrêter le porno', icon: '🚫', stat: 'discipline', quests: ['noporn', 'froid'] },
  { k: 'gaming', title: 'Moins jouer aux jeux vidéo', icon: '🎮', stat: 'discipline', quests: ['gaming'] },
  { k: 'alcool', title: 'Réduire l’alcool', icon: '🍺', stat: 'vitalite', quests: ['alcool'] },
  { k: 'discipline', title: 'Devenir quelqu’un de discipliné', icon: '🔒', stat: 'discipline', quests: ['froid', 'preparer', 'reveil'] },
  { k: 'calm', title: 'Être plus calme, moins stressé', icon: '🧘', stat: 'sagesse', quests: ['meditation', 'pauses'] },
  { k: 'mind', title: 'Aller mieux dans ma tête', icon: '🙏', stat: 'sagesse', quests: ['gratitude', 'journal', 'soleil'] },
  { k: 'books', title: 'Lire 3 livres', icon: '📚', stat: 'sagesse', quests: ['lecture'] },
  { k: 'exams', title: 'Réussir mes examens', icon: '🎓', stat: 'focus', quests: ['etudier', 'deepwork', 'preparer'] },
  { k: 'focus', title: 'Arrêter de procrastiner', icon: '🎯', stat: 'focus', quests: ['deepwork', 'preparer'] },
  { k: 'project', title: 'Avancer sérieusement sur mon projet', icon: '🏴‍☠️', stat: 'confiance', quests: ['reve', 'deepwork'] },
  { k: 'create', title: 'Créer et publier quelque chose', icon: '🎨', stat: 'confiance', quests: ['creer'] },
  { k: 'social', title: 'Oser parler aux gens', icon: '🗣️', stat: 'confiance', quests: ['inconnu', 'inconfort'] },
  { k: 'family', title: 'Être plus présent pour mes proches', icon: '🫂', stat: 'confiance', quests: ['famille', 'sincere'] },
];
export const OBJ = Object.fromEntries(OBJECTIVES.map(o => [o.k, o])) as Record<string, ObjTpl>;
