import type { Goal, Pillar, Profile, Weakness } from './types';
import { OBJ, OBJECTIVES, influence } from './objectives';

/* Questionnaire façon « déchiffrement » en 6 modules. Chaque réponse nourrit l'algorithme. */

export const MODULES = [
  { k: 'focus', label: 'FOCUS', icon: '◎' },
  { k: 'corps', label: 'CORPS', icon: '🏃' },
  { k: 'objectifs', label: 'OBJECTIFS', icon: '⚑' },
  { k: 'repos', label: 'REPOS', icon: '☾' },
  { k: 'classe', label: 'CLASSE', icon: '⛨' },
  { k: 'rythme', label: 'RYTHME', icon: '⟳' },
] as const;
export type ModuleKey = typeof MODULES[number]['k'];

export interface QOpt { v: string; label: string; icon?: string; group?: string }
export interface Question {
  id: string;
  module: ModuleKey;
  title: string;
  sub?: string;
  type: 'single' | 'multi' | 'slider' | 'days' | 'voie' | 'number';
  max?: number;
  opts?: QOpt[];
  show?: (a: Answers) => boolean;
}
export type Answers = Record<string, string | string[] | number>;

const has = (a: Answers, id: string, v: string) => Array.isArray(a[id]) ? (a[id] as string[]).includes(v) : a[id] === v;

export const QUESTIONS: Question[] = [
  // ---------------- FOCUS ----------------
  { id: 'age', module: 'focus', type: 'single', title: 'Quel âge as-tu ?', opts: [
    { v: '13', label: '13 à 17' }, { v: '18', label: '18 à 24' }, { v: '25', label: '25 à 34' }, { v: '35', label: '35 à 44' }, { v: '45', label: '45 ans ou plus' }] },
  { id: 'life', module: 'focus', type: 'single', title: 'Comment décrirais-tu ta vie actuelle ?', opts: [
    { v: '0', label: 'Je suis satisfait de ma vie' }, { v: '1', label: 'Je vais bien mais je veux m’améliorer' },
    { v: '2', label: 'Je vais moyen, ni bien ni mal' }, { v: '3', label: 'Je suis souvent triste, rarement heureux' }, { v: '4', label: 'Je suis au plus bas et j’ai besoin d’aide' }] },
  { id: 'areas', module: 'focus', type: 'multi', max: 3, title: 'Quels domaines de ta vie ont le plus besoin d’attention ?', sub: 'Jusqu’à 3, le plus important d’abord.', opts: [
    { v: 'corps', label: 'Santé et forme physique', icon: '🏋️' }, { v: 'mental', label: 'Santé mentale', icon: '🧠' },
    { v: 'etudes', label: 'Études / carrière', icon: '💼' }, { v: 'discipline', label: 'Discipline', icon: '🔥' },
    { v: 'relations', label: 'Relations', icon: '🫂' }, { v: 'apprentissage', label: 'Apprentissage', icon: '📖' },
    { v: 'spirituel', label: 'Croissance spirituelle', icon: '🧘' }, { v: 'projet', label: 'Mon projet, mon rêve', icon: '🏴‍☠️' },
    { v: 'crise', label: 'Crise de vie et reconstruction', icon: '🌱' }] },

  // ---------------- CORPS ----------------
  { id: 'activity', module: 'corps', type: 'single', title: 'Ton activité physique en ce moment ?', opts: [
    { v: '0', label: 'Quasi rien' }, { v: '1', label: '1 à 2 fois par semaine' }, { v: '2', label: '3 fois ou plus par semaine' }, { v: '3', label: 'Je m’entraîne sérieusement (club, compétition)' }] },
  { id: 'body', module: 'corps', type: 'multi', max: 2, title: 'Ce que tu veux pour ton corps ?', sub: 'Jusqu’à 2.', opts: [
    { v: 'muscle', label: 'Prendre en force, en muscle', icon: '💪' }, { v: 'endurance', label: 'Endurance, cardio', icon: '🏃' },
    { v: 'bienetre', label: 'Souplesse, bien-être', icon: '🤸' }, { v: 'energie', label: 'Plus d’énergie au quotidien', icon: '⚡' }] },
  { id: 'food', module: 'corps', type: 'single', title: 'Tes habitudes alimentaires ?', opts: [
    { v: '0', label: 'Je mange sainement la plupart du temps' }, { v: '1', label: 'J’essaie mais c’est inconstant' },
    { v: '2', label: 'Surtout des plats préparés / fast-food' }, { v: '3', label: 'Je pense à peine à la nutrition' }] },

  // ---------------- OBJECTIFS ----------------
  { id: 'mental', module: 'objectifs', type: 'single', title: 'Qu’est-ce qui affecte le plus ta santé mentale ?', show: a => has(a, 'areas', 'mental'), opts: [
    { v: 'anxiete', label: 'Anxiété et rumination' }, { v: 'epuisement', label: 'Épuisement et stress' }, { v: 'humeur', label: 'Humeur basse et tristesse' },
    { v: 'solitude', label: 'Solitude et isolement' }, { v: 'colere', label: 'Colère et surcharge' }] },
  { id: 'since', module: 'objectifs', type: 'single', title: 'Depuis combien de temps tu fais face à ça ?', show: a => has(a, 'areas', 'mental'), opts: [
    { v: '0', label: 'Quelques semaines' }, { v: '1', label: 'Quelques mois' }, { v: '2', label: 'Environ un an' }, { v: '3', label: 'Plusieurs années' }, { v: '4', label: 'Aussi loin que je me souvienne' }] },
  { id: 'habit', module: 'objectifs', type: 'multi', max: 2, title: 'Ta racine : quelle mauvaise habitude te pèse le plus ?', sub: 'Une racine pèse sur tout le reste (sommeil, énergie, motivation). Ton programme commence par elle. Jusqu’à 2.', opts: [
    { v: 'telephone', label: 'Téléphone et réseaux sociaux', icon: '📱' }, { v: 'porno', label: 'Pornographie', icon: '🚫' },
    { v: 'tabac', label: 'Tabac ou vapotage', icon: '🚭' }, { v: 'jeux', label: 'Jeux vidéo', icon: '🎮' }, { v: 'malbouffe', label: 'Malbouffe', icon: '🍔' },
    { v: 'alcool', label: 'Alcool', icon: '🍺' }, { v: 'drogue', label: 'Cannabis ou autre drogue', icon: '🌿' }, { v: 'procrastination', label: 'Procrastination', icon: '⏳' }, { v: 'aucune', label: 'Rien de particulier', icon: '✓' }] },
  { id: 'objs', module: 'objectifs', type: 'multi', max: 5, title: 'Quels objectifs t’attirent le plus dans cette liste ?', sub: 'Jusqu’à 5. Ils seront ajoutés à ton Agenda et le programme ajoutera les quêtes qui y mènent.',
    opts: OBJECTIVES.map(o => ({ v: o.k, label: o.title, icon: o.icon, group: o.tier })) },
  { id: 'attempts', module: 'objectifs', type: 'single', title: 'Combien de fois tu as essayé de changer ?', opts: [
    { v: '0', label: 'C’est la première fois' }, { v: '1', label: '1 à 2 fois' }, { v: '2', label: '3 à 5 fois' }, { v: '3', label: 'J’ai perdu le compte' }] },
  { id: 'cause', module: 'objectifs', type: 'single', title: 'Qu’est-ce qui t’a amené à ce point ?', show: a => has(a, 'areas', 'crise'), opts: [
    { v: 'rupture', label: 'Une rupture ou fin de relation' }, { v: 'deuil', label: 'La perte d’un être cher' }, { v: 'echec', label: 'Un échec (études, boulot)' },
    { v: 'sante', label: 'Un problème de santé' }, { v: 'addiction', label: 'Au plus bas avec une addiction' }, { v: 'general', label: 'Tout s’est écroulé en même temps' }] },
  { id: 'stage', module: 'objectifs', type: 'single', title: 'Où en es-tu dans ta reconstruction ?', show: a => has(a, 'areas', 'crise'), opts: [
    { v: '0', label: 'Je survis au jour le jour' }, { v: '1', label: 'Je commence à me stabiliser' }, { v: '2', label: 'Je suis prêt à reconstruire' }, { v: '3', label: 'Le pire est passé, je regarde devant' }] },
  { id: 'need', module: 'objectifs', type: 'single', title: 'De quoi as-tu le plus besoin en ce moment ?', show: a => has(a, 'areas', 'crise') || has(a, 'areas', 'mental'), opts: [
    { v: 'structure', label: 'Structure et routine quotidienne' }, { v: 'emotion', label: 'Traiter ce que je ressens' }, { v: 'sante', label: 'Les bases : sommeil, eau, bouger' },
    { v: 'but', label: 'Un sens, un but' }, { v: 'soutien', label: 'Du soutien, me sentir entouré' }] },
  { id: 'proud', module: 'objectifs', type: 'single', title: 'La dernière fois que tu t’es senti fier de toi ?', opts: [
    { v: '0', label: 'Aujourd’hui même' }, { v: '1', label: 'Il y a quelques jours' }, { v: '2', label: 'Il y a quelques semaines' }, { v: '3', label: 'Il y a quelques mois' }, { v: '4', label: 'Ça fait trop longtemps, j’ai oublié' }] },

  // ---------------- REPOS ----------------
  { id: 'sleep', module: 'repos', type: 'single', title: 'Comment est ton sommeil en ce moment ?', opts: [
    { v: '0', label: 'Je dors bien et me réveille reposé' }, { v: '1', label: 'C’est correct mais pourrait être mieux' },
    { v: '2', label: 'J’ai souvent du mal à dormir' }, { v: '3', label: 'Mes horaires partent dans tous les sens' }] },
  { id: 'sleepHelp', module: 'repos', type: 'multi', max: 2, title: 'Tu veux de l’aide pour ta routine de sommeil ?', opts: [
    { v: 'reveil', label: 'Me réveiller plus tôt', icon: '🌅' }, { v: 'dormir', label: 'Dormir suffisamment', icon: '😴' }, { v: 'non', label: 'Pas maintenant', icon: '✕' }] },
  { id: 'chrono', module: 'repos', type: 'single', title: 'Tu es plutôt du matin ou du soir ?', opts: [
    { v: 'matin', label: 'Du matin, je suis efficace tôt', icon: '🌅' }, { v: 'soir', label: 'Du soir, je m’active plus tard', icon: '🌙' }] },

  // ---------------- CLASSE ----------------
  { id: 'level', module: 'classe', type: 'single', title: 'Lequel te ressemble le plus en ce moment ?', opts: [
    { v: '0', label: 'J’ai du mal à commencer les habitudes de base' }, { v: '1', label: 'Je gère les bases, mais j’ai besoin de structure' },
    { v: '2', label: 'Je suis déjà discipliné, je veux un système plus pointu' }, { v: '3', label: 'Je veux un plan de haute performance' }] },
  { id: 'identity', module: 'classe', type: 'single', title: 'Lequel te semble le plus vrai ?', opts: [
    { v: 'etre', label: 'Je veux devenir quelqu’un qui vit avec discipline' }, { v: 'resultats', label: 'Je veux atteindre mes objectifs et voir des vrais résultats' }] },
  { id: 'values', module: 'classe', type: 'multi', max: 3, title: 'Qu’est-ce qui compte le plus pour toi ?', sub: 'Jusqu’à 3.', opts: [
    { v: 'sante', label: 'Santé et énergie', icon: '⚡' }, { v: 'paix', label: 'Paix de l’esprit', icon: '🧘' }, { v: 'reussite', label: 'Réussite et succès', icon: '🏆' },
    { v: 'liberte', label: 'Liberté', icon: '🏴‍☠️' }, { v: 'sens', label: 'Foi et sens', icon: '✨' }, { v: 'connexion', label: 'Les gens que j’aime', icon: '🫂' },
    { v: 'devperso', label: 'Développement personnel', icon: '📈' }] },

  // ---------------- RYTHME ----------------
  { id: 'predict', module: 'rythme', type: 'single', title: 'À quel point tes journées sont prévisibles ?', opts: [
    { v: '0', label: 'Très prévisibles, même routine' }, { v: '1', label: 'Assez prévisibles, quelques surprises' }, { v: '2', label: 'Ça change de semaine en semaine' },
    { v: '3', label: 'Horaires décalés ou de nuit' }, { v: '4', label: 'Très chaotique en ce moment' }] },
  { id: 'free', module: 'rythme', type: 'single', title: 'Où passes-tu ton temps libre ?', opts: [
    { v: 'seul', label: 'Seul à la maison' }, { v: 'famille', label: 'À la maison avec famille ou colocs' }, { v: 'dehors', label: 'Dehors : café, salle, nature' },
    { v: 'ecole', label: 'Au travail ou à l’école' }, { v: 'varie', label: 'Ça varie beaucoup' }] },
  { id: 'minutes', module: 'rythme', type: 'single', title: 'Combien de temps par jour pour tes quêtes ?', sub: 'Sois réaliste : mieux vaut tenir 20 min que lâcher 2h.', opts: [
    { v: '15', label: '15 min' }, { v: '30', label: '30 min' }, { v: '60', label: '1 heure' }, { v: '90', label: '1h30 et plus' }] },
  { id: 'busy', module: 'rythme', type: 'days', title: 'Tes jours les plus chargés ?', sub: 'Le Système y mettra moins de quêtes longues.' },
  { id: 'confidence', module: 'rythme', type: 'slider', title: 'À quel point tu es confiant de tenir une routine pendant 7 jours ?', sub: 'Sois honnête, il n’y a pas de mauvaise réponse.' },
  { id: 'challenge', module: 'rythme', type: 'single', title: 'Comment tu aimes être mis au défi ?', opts: [
    { v: '0', label: 'En douceur', icon: '▁' }, { v: '1', label: 'Croissance constante', icon: '▃' }, { v: '2', label: 'Pousse-moi', icon: '▅' }, { v: '3', label: 'Vas-y franchement', icon: '▇' }] },
  { id: 'length', module: 'rythme', type: 'single', title: 'La durée de ton arc ?', opts: [
    { v: '21', label: '21 jours · Initiation', icon: '◇' }, { v: '30', label: '30 jours · Un mois', icon: '◆' },
    { v: '66', label: '66 jours · L’Arc (habitude automatique)', icon: '★' }, { v: '90', label: '90 jours · Monarque', icon: '♛' }] },
];

export function visibleQuestions(a: Answers) { return QUESTIONS.filter(q => !q.show || q.show(a)); }

/** Voie suggérée à partir des valeurs. */
export function suggestVoie(a: Answers): 'luffy' | 'goku' | 'onizuka' {
  const sc = { luffy: 0, goku: 0, onizuka: 0 };
  const vals = (a.values as string[]) || [];
  vals.forEach((v, i) => {
    const w = 3 - i;
    if (v === 'liberte') sc.luffy += w;
    if (v === 'reussite' || v === 'devperso' || v === 'sante') sc.goku += w;
    if (v === 'connexion' || v === 'sens') sc.onizuka += w;
    if (v === 'paix') { sc.onizuka += w / 2; sc.goku += w / 2; }
  });
  if (has(a, 'areas', 'projet')) sc.luffy += 2;
  if (has(a, 'areas', 'relations')) sc.onizuka += 2;
  if (has(a, 'areas', 'corps') || has(a, 'areas', 'discipline')) sc.goku += 1;
  return (Object.entries(sc).sort((x, y) => y[1] - x[1])[0][0]) as 'luffy' | 'goku' | 'onizuka';
}

/* ---------- Dérivation du profil pour l'algorithme ---------- */

const n = (a: Answers, id: string, d = 0) => a[id] === undefined ? d : Number(a[id]);
const arr = (a: Answers, id: string) => (a[id] as string[]) || [];
export const labelOf = (id: string, v: string) => QUESTIONS.find(q => q.id === id)?.opts?.find(o => o.v === v)?.label || v;

export interface Derived {
  goals: Goal[]; weaknesses: Weakness[]; level: 0 | 1 | 2; intensity: Profile['intensity']; focus: string[];
  reasons: Record<string, string>;      // pourquoi chaque quête prioritaire
  notes: string[]; classKey: string;
  intensityWhy: string[];
}

export function derive(a: Answers): Derived {
  const goals: Goal[] = [], weak: Weakness[] = [], focus: string[] = [], notes: string[] = [];
  const prio: Record<string, number> = {}, reasons: Record<string, string> = {};
  const addG = (g: Goal) => { if (!goals.includes(g)) goals.push(g); };
  const addW = (w: Weakness) => { if (!weak.includes(w)) weak.push(w); };
  /** P = priorité (1 = la plus haute), why = phrase affichée dans la fiche joueur */
  const F = (P: number, why: string, ...k: string[]) => {
    for (const x of k) {
      if (!focus.includes(x)) focus.push(x);
      if ((prio[x] ?? 99) > P) { prio[x] = P; reasons[x] = why; }
    }
  };

  for (const ar of arr(a, 'areas')) {
    ({ corps: () => addG('corps'), mental: () => addG('esprit'), etudes: () => addG('etudes'), discipline: () => addG('discipline'),
      relations: () => addG('social'), apprentissage: () => { addG('esprit'); addG('etudes'); },
      spirituel: () => { addG('esprit'); F(3, 'Tu veux grandir spirituellement.', 'meditation', 'gratitude'); },
      projet: () => { addG('creativite'); F(4, 'Ton projet / ton rêve compte pour toi.', 'reve'); },
      crise: () => { addG('discipline'); addG('esprit'); } } as Record<string, () => void>)[ar]?.();
  }

  // Mauvaises habitudes : priorité absolue
  const H: Record<string, () => void> = {
    telephone: () => { addW('telephone'); F(1, 'Tu as dit que le téléphone et les réseaux te nuisent le plus.', 'ecran'); },
    porno: () => F(1, 'Tu as dit que la pornographie te nuit.', 'noporn'),
    tabac: () => F(1, 'Tu veux sortir du tabac / de la vape : on réduit par étapes.', 'notabac'),
    jeux: () => F(1, 'Les jeux vidéo te prennent trop de temps : on les encadre.', 'gaming'),
    malbouffe: () => F(1, 'Tu as cité la malbouffe comme mauvaise habitude.', 'manger'),
    alcool: () => F(1, 'Tu veux réduire l’alcool.', 'alcool'),
    drogue: () => F(1, 'Tu as cité la drogue : c’est une racine qui pèse sur ta motivation, ton sommeil et ton mental.', 'nodrug'),
    procrastination: () => { addW('procrastination'); F(1, 'Tu procrastines : un bloc de focus court, puis plus long.', 'deepwork'); F(3, 'Contre la procrastination : préparer la veille enlève la friction.', 'preparer'); },
  };
  for (const h of arr(a, 'habit')) H[h]?.();

  // Objectifs choisis dans le catalogue
  for (const k of arr(a, 'objs')) {
    const o = OBJ[k]; if (!o) continue;
    const inf = influence(k).map(x => OBJ[x].short.toLowerCase());
    F(o.tier === 'racine' ? 1 : o.tier === 'fondation' ? 2 : 3,
      o.tier === 'resultat' ? `Tu as choisi l’objectif « ${o.title} ».`
        : `Tu as choisi « ${o.title} ». C’est ${o.tier === 'racine' ? 'une racine' : 'une fondation'} : ça pèse sur ${inf.slice(0, 4).join(', ')}${inf.length > 4 ? '…' : ''}.`, ...o.quests);
  }

  // Santé mentale
  ({ anxiete: () => { addW('stress'); F(2, 'Tu vis de l’anxiété et de la rumination : la méditation et les pauses respiration calment le mental.', 'meditation', 'pauses'); },
    epuisement: () => { addW('sommeil'); F(2, 'Tu es épuisé : on commence par récupérer (sommeil, marche).', 'coucher', 'marche'); },
    humeur: () => { addW('motivation'); F(2, 'Ton humeur est basse : lumière du jour, marche et gratitude ont un effet prouvé sur le moral.', 'soleil', 'marche', 'gratitude'); },
    solitude: () => { addW('confiance'); F(2, 'Tu te sens seul : petits gestes vers les autres.', 'sincere', 'famille'); },
    colere: () => { addW('stress'); F(2, 'Colère et surcharge : la méditation et la marche font redescendre.', 'meditation', 'marche'); } } as Record<string, () => void>)[a.mental as string]?.();

  // Besoin (crise / mental)
  ({ structure: () => F(2, 'Tu as besoin de structure : une routine du soir et du matin.', 'preparer', 'reveil'),
    emotion: () => F(2, 'Tu as besoin de traiter ce que tu ressens : écrire et parler.', 'journal', 'sincere'),
    sante: () => F(2, 'Tu veux reprendre les bases : boire, dormir, bouger.', 'eau', 'coucher', 'marche'),
    but: () => F(2, 'Tu cherches un sens : avancer chaque semaine sur ce qui compte pour toi.', 'reve'),
    soutien: () => F(2, 'Tu as besoin de te sentir entouré : du temps avec tes proches.', 'famille', 'sincere') } as Record<string, () => void>)[a.need as string]?.();

  // Sommeil
  if (n(a, 'sleep') >= 2) { addW('sommeil'); F(3, 'Ton sommeil est difficile : heure de coucher fixe.', 'coucher'); }
  for (const s of arr(a, 'sleepHelp')) ({ reveil: () => F(3, 'Tu veux te réveiller plus tôt.', 'reveil', 'soleil'), dormir: () => F(3, 'Tu veux dormir suffisamment.', 'coucher') } as Record<string, () => void>)[s]?.();

  // Corps
  const act = n(a, 'activity');
  for (const b of arr(a, 'body')) ({
    muscle: () => F(4, 'Tu veux prendre en force.', ...(act >= 2 ? ['seance', 'pompes'] : ['pompes', 'seance'])),
    endurance: () => F(4, 'Tu veux plus d’endurance.', ...(act >= 1 ? ['course', 'marche'] : ['marche', 'course'])),
    bienetre: () => F(4, 'Tu veux plus de souplesse et de bien-être.', 'mobilite', 'marche'),
    energie: () => F(4, 'Tu veux plus d’énergie au quotidien.', 'eau', 'soleil') } as Record<string, () => void>)[b]?.();
  if (n(a, 'food') >= 1) F(5, 'Ton alimentation est irrégulière.', 'manger');
  if (arr(a, 'areas').includes('corps') && act === 0) F(4, 'Tu bouges peu : on commence par la marche.', 'marche');

  // Domaines restants
  if (arr(a, 'areas').includes('etudes')) F(4, 'Études / carrière : des blocs de travail sans distraction.', 'deepwork', 'etudier');
  if (arr(a, 'areas').includes('apprentissage')) F(4, 'Tu veux apprendre : lecture quotidienne.', 'lecture', 'curiosite');
  if (arr(a, 'areas').includes('relations')) F(4, 'Tes relations comptent : gestes sincères.', 'sincere', 'gentil');
  if (arr(a, 'areas').includes('discipline')) F(4, 'Tu veux de la discipline : des petits défis volontaires.', 'froid', 'preparer');

  // Valeurs / temps libre
  for (const v of arr(a, 'values')) ({ sante: () => addG('corps'), paix: () => { addG('esprit'); F(6, 'La paix de l’esprit est une de tes valeurs.', 'meditation'); }, reussite: () => addG('etudes'),
    liberte: () => { addG('creativite'); F(6, 'La liberté compte pour toi : un peu d’aventure.', 'curiosite'); }, sens: () => F(6, 'Le sens compte pour toi.', 'gratitude', 'journal'),
    connexion: () => { addG('social'); F(6, 'Les gens que tu aimes comptent le plus.', 'famille'); }, devperso: () => { addG('discipline'); F(6, 'Tu veux te développer : lecture.', 'lecture'); } } as Record<string, () => void>)[v]?.();
  if (a.free === 'dehors') F(6, 'Tu passes ton temps libre dehors.', 'marche');
  if (a.free === 'famille') F(6, 'Tu passes ton temps libre en famille.', 'famille');

  focus.sort((x, y) => (prio[x] ?? 99) - (prio[y] ?? 99));
  if (!goals.length) addG('discipline');
  if (!weak.length) addW('motivation');

  // Niveau & intensité
  const lvl = Math.min(2, n(a, 'level')) as 0 | 1 | 2;
  const order: Profile['intensity'][] = ['doux', 'equilibre', 'hardcore', 'extreme'];
  let ix = n(a, 'challenge', 1);
  const intensityWhy: string[] = [`Tu as choisi « ${labelOf('challenge', String(ix))} ».`];
  if (n(a, 'level') === 3 && ix < 3) { ix++; intensityWhy.push('Tu veux un plan de haute performance : +1 cran.'); }
  let down = 0;
  if (n(a, 'confidence', 5) <= 3) { down++; intensityWhy.push(`Ta confiance pour tenir 7 jours est basse (${a.confidence}/10) : −1 cran.`); }
  if (n(a, 'attempts') >= 3) { down++; intensityWhy.push('Tu as déjà essayé souvent : −1 cran pour que cette fois ça tienne.'); }
  if (n(a, 'life') >= 3 || n(a, 'stage', 3) <= 1) { down++; intensityWhy.push('Tu traverses une période difficile : −1 cran, on protège ton énergie.'); }
  if (n(a, 'predict') >= 3) { down++; intensityWhy.push('Tes journées sont imprévisibles : −1 cran.'); }
  const finalIx = Math.max(0, ix - Math.min(2, down));

  if (n(a, 'attempts') === 2) notes.push('Tu as déjà essayé plusieurs fois : on démarre plus petit pour que cette fois, ça tienne.');
  if (n(a, 'predict') >= 3) notes.push('Tes journées sont imprévisibles : chaque quête a un moment conseillé, mais tu peux la faire quand tu veux.');
  if (a.identity === 'etre') notes.push('Tu veux devenir quelqu’un, pas juste cocher des cases. Chaque quête tenue est un vote pour cette personne.');
  else if (a.identity === 'resultats') notes.push('Tu veux des résultats : ajoute tes objectifs datés dans l’Agenda.');

  const top = arr(a, 'areas')[0] || 'discipline';
  const classKey = arr(a, 'areas').includes('crise') ? 'ronin'
    : ({ corps: 'guerrier', mental: 'moine', etudes: 'stratege', discipline: 'ascete', relations: 'gardien', apprentissage: 'erudit', spirituel: 'moine', projet: 'capitaine' } as Record<string, string>)[top] || 'eveille';

  return { goals, weaknesses: weak, level: lvl, intensity: order[finalIx], focus, reasons, notes, classKey, intensityWhy };
}

export const CLASSES: Record<string, { name: string; text: string; sigil: string }> = {
  guerrier: { name: 'GUERRIER', sigil: '⚔', text: 'Ton corps est ton premier terrain. Tu progresses par l’effort et la répétition.' },
  moine: { name: 'MOINE', sigil: '☯', text: 'Tu cherches le calme avant la puissance. Ta force viendra de l’intérieur.' },
  stratege: { name: 'STRATÈGE', sigil: '♜', text: 'Tu construis dans la concentration. Chaque heure de focus est une pierre posée.' },
  ascete: { name: 'ASCÈTE', sigil: '⛓', text: 'Tu veux reprendre le contrôle. Couper ce qui te vole, faire ce qui compte.' },
  gardien: { name: 'GARDIEN', sigil: '⛨', text: 'Tu avances pour et avec les autres. Ton équipage est ta force.' },
  erudit: { name: 'ÉRUDIT', sigil: '✦', text: 'Tu nourris ton esprit. Apprendre est ton aventure.' },
  capitaine: { name: 'CAPITAINE', sigil: '🏴‍☠️', text: 'Tu as un rêve et tu veux le poursuivre sans peur. Agis avant d’être prêt.' },
  ronin: { name: 'RONIN', sigil: '🌱', text: 'Tu te relèves. Pas besoin d’aller vite : chaque jour tenu reconstruit quelque chose.' },
  eveille: { name: 'ÉVEILLÉ', sigil: '◎', text: 'Le Système vient de s’activer. Ton chemin commence ici.' },
};
