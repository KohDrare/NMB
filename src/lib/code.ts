import type { Pillar } from './types';

/* Contenu issu de « LE CODE » — Luffy · Goku · Onizuka, posé sur la Présence. */

export interface Reflex { code: string; c: 'luffy' | 'goku' | 'onizuka' | 'mix'; now?: boolean; when: string; bad: string; good: string; mantra: string; kw: string }

export const REFLEXES: Reflex[] = [
  { code:"R01", c:"luffy", when:"J'ai peur de me lancer",
    bad:"« Et si j'échoue ? » → réflexion infinie → abandon.",
    good:"Peur → sourire → action. « On verra. » Agis avant d'être prêt.",
    mantra:"« Quelle est la prochaine étape ? »",
    kw:"peur lancer commencer hésiter trac angoisse oser risque" },
  { code:"R02", c:"goku", when:"Je viens d'échouer / de perdre",
    bad:"Se victimiser, ruminer, tout arrêter.",
    good:"La défaite n'est pas une fin, c'est de l'information. Qu'est-ce que ça m'apprend ? Recommence plus fort.",
    mantra:"« L'échec → entraînement. »",
    kw:"échec perdre défaite raté erreur rater échouer chute" },
  { code:"R03", c:"mix", when:"Je me soucie du regard des autres",
    bad:"« Comment je vais être perçu ? » → se censurer.",
    good:"Le regard des inconnus ne compte pas (Luffy). Assume tes défauts et plus personne ne peut t'humilier (Onizuka).",
    mantra:"« Oui j'ai des défauts. Et alors ? »",
    kw:"regard jugement autres avis perçu opinion gêne timide honte image" },
  { code:"R04", c:"goku", when:"Je suis jaloux de quelqu'un de meilleur",
    bad:"Jalousie, ressentiment, se rabaisser.",
    good:"Transforme la jalousie en inspiration. « Grâce à lui je peux devenir meilleur. » Étudie au lieu d'envier.",
    mantra:"« Si tu es le meilleur de la pièce, change de pièce. »",
    kw:"jaloux jalousie envie comparaison meilleur supérieur admirer envier" },
  { code:"R05", c:"mix", when:"Je suis en conflit avec quelqu'un",
    bad:"Juger l'identité, attaquer, garder rancune.",
    good:"Critique les actions, pas la personne (Goku). Cherche « pourquoi souffre-t-elle ? » (Onizuka). Observe → comprends → agis.",
    mantra:"« Comprendre avant de juger. »",
    kw:"conflit dispute désaccord engueulade tension ennemi colère rancune fâché" },
  { code:"R06", c:"goku", when:"Je manque de motivation / discipline",
    bad:"« Je dois souffrir pour mériter. »",
    good:"Discipline joyeuse : « j'ai la chance de pouvoir m'améliorer. » Tombe amoureux du processus, pas du résultat.",
    mantra:"« Comment aimer faire ça pendant 10 ans ? »",
    kw:"motivation discipline flemme paresse procrastination envie effort routine constance" },
  { code:"R07", c:"luffy", when:"Mon rêve semble trop grand",
    bad:"« Est-ce possible ? » → se justifier auprès des autres.",
    good:"Choisis-le si grand que les autres rigolent. Assume sans te justifier. Avance même sans savoir comment.",
    mantra:"« Je vais le faire. » (pas « j'espère ».)",
    kw:"rêve grand ambition objectif irréaliste impossible vision but projet fou" },
  { code:"R08", c:"goku", when:"Je sens que je stagne",
    bad:"Rester confortable, rester le meilleur de la pièce.",
    good:"Cherche plus difficile, plus fort, plus exigeant. Une limite = niveau actuel, pas « impossible ».",
    mantra:"« Trouver une limite → sourire → s'entraîner. »",
    kw:"stagner stagnation bloqué plateau confort ennui routine progrès évoluer coincé" },
  { code:"R09", c:"onizuka", when:"Je suis tenté de porter un masque",
    bad:"Construire une personnalité pour impressionner / plaire.",
    good:"Reste cohérent seul et devant les autres. « Est-ce moi qui parle, ou le personnage ? »",
    mantra:"« Être vrai > être parfait. »",
    kw:"masque faux semblant rôle plaire impressionner authentique soi paraître hypocrite" },
  { code:"R10", c:"luffy", when:"Je dois prendre une décision",
    bad:"Suranalyse, stratégies infinies, perfectionnisme.",
    good:"Classe vert/rouge : ce qui compte vs ce qui ne compte pas. Décide → avance → corrige en chemin.",
    mantra:"« Décider. Avancer. Corriger. »",
    kw:"décision choix choisir hésiter dilemme trancher option indécis" },
  { code:"R11", c:"mix", when:"J'ai besoin d'aide mais mon ego résiste",
    bad:"« Je dois tout savoir, tout faire seul. »",
    good:"« Je dois trouver les bonnes personnes » (Luffy). « Qu'est-ce que je peux apprendre ici ? » (Goku).",
    mantra:"« Reconnaître ses limites est une force. »",
    kw:"aide ego seul fierté demander orgueil humilité vulnérable faiblesse apprendre" },
  { code:"R12", c:"onizuka", when:"Je me sens ridicule en public",
    bad:"Se cacher, avoir honte, vouloir disparaître.",
    good:"Souris au lieu de te cacher. L'humour est une armure. Accepter d'avoir l'air idiot = liberté totale.",
    mantra:"« Rire empêche le monde de t'écraser. »",
    kw:"ridicule honte humilié embarras gêne public moquerie rire idiot" },
  { code:"R13", c:"luffy", when:"Je m'apprête à faire une promesse",
    bad:"« Je vais essayer » dit à tout le monde, pour tout.",
    good:"Une promesse = identité. Dis moins de choses. Mais ce que tu dis, construis ta vie autour.",
    mantra:"« Dire moins. Tenir tout. »",
    kw:"promesse parole engagement tenir essayer promettre fiabilité parole" },
  { code:"R14", c:"mix", when:"Quelqu'un que j'aime souffre",
    bad:"Des discours, de la distance, « c'est pas mon problème ».",
    good:"Deviens sérieux, sois présent par les actes (Onizuka). Défends ceux qui comptent même quand ça coûte (Luffy).",
    mantra:"« La vraie gentillesse est active. »",
    kw:"proche souffre aider soutien ami famille amour présent peine triste aide" },
  { code:"R15", c:"onizuka", when:"Mon passé me hante / me définit",
    bad:"Se laisser enfermer par ce qu'on a été.",
    good:"« Ce que j'ai été ne décide pas ce que je peux devenir. » Le passé explique, il ne décide pas.",
    mantra:"« Explique, mais ne décide pas. »",
    kw:"passé honte regret erreur identité histoire prisonnier devenir changer culpabilité" },
  { code:"R16", c:"goku", when:"Je suis submergé émotionnellement",
    bad:"La colère décide, réaction impulsive.",
    good:"Émotions présentes, esprit calme, décision claire — l'Ultra Instinct. Calme → vraie maîtrise.",
    mantra:"« Ressentir sans être gouverné. »",
    kw:"émotion colère submergé stress impulsif calme maîtrise rage panique anxiété nerveux" },
  { code:"R17", c:"luffy", when:"Je m'ennuie / la vie est plate",
    bad:"Subir les journées, attendre que ça passe.",
    good:"Transforme les problèmes en aventures. Essaie des choses inutiles juste par curiosité. Garde une part de jeu.",
    mantra:"« Quelle aventure je continue aujourd'hui ? »",
    kw:"ennui plat routine morne curiosité aventure jeu fun monotone vide" },
  { code:"R18", c:"onizuka", when:"Quelqu'un agit mal envers moi",
    bad:"Conclure « cette personne est mauvaise », rendre la pareille.",
    good:"Vois quelqu'un qui pourrait devenir meilleur. Donne une chance d'évoluer. Critique l'acte, pas l'être.",
    mantra:"« Voir le bon, même chez l'adversaire. »",
    kw:"méchant injuste mauvais trahison blessé attaque pardon chance évoluer respect" },
  { code:"R19", c:"goku", now:true, when:"Mon mental tourne en boucle, je rumine",
    bad:"Lutter contre les pensées — ou se noyer dedans.",
    good:"Observe le penseur sans te juger. Reviens à une respiration, à une sensation. Tu n'es pas la voix dans ta tête.",
    mantra:"« Je remarque que je pense. » Et l'agitation retombe.",
    kw:"rumination penser mental boucle pensées tête overthinking cerveau présent calme stop arrêter" },
  { code:"R20", c:"luffy", now:true, when:"Je suis anxieux à propos du futur",
    bad:"Le mental simule 100 scénarios catastrophes.",
    good:"Le futur n'existe pas encore. Reviens à la seule chose réelle : cet instant, cette prochaine étape. « On verra. »",
    mantra:"« Le futur se vit un présent à la fois. »",
    kw:"anxiété futur peur demain inquiétude angoisse stress avenir scénario incertitude présent" },
  { code:"R21", c:"mix", now:true, when:"Je résiste à ce qui m'arrive",
    bad:"« Ça ne devrait pas être comme ça » → lutte, frustration, souffrance.",
    good:"Accepte d'abord la réalité telle qu'elle est, comme si tu l'avais choisie. Puis agis depuis ce calme. Accepter n'est pas abandonner.",
    mantra:"« J'accepte → je protège → j'agis. »",
    kw:"résister acceptation lutte frustration réalité injuste subir lâcher accepter présent surrender" },
  { code:"R22", c:"onizuka", now:true, when:"Je traverse la journée en pilote automatique",
    bad:"Empiler des journées sans les vivre.",
    good:"Reviens dans ton corps, dans l'instant. Crée un souvenir, pas juste une journée. Sois pleinement là, intensément.",
    mantra:"« Est-ce que je vis ça, ou je le traverse ? »",
    kw:"automatique présent distrait absent vivre intensité ennui machinal conscience ici corps" },
  { code:"R23", c:"onizuka", now:true, when:"Une vieille douleur ressurgit",
    bad:"Se laisser submerger et nourrir la vieille blessure.",
    good:"Reconnais la douleur ancienne sans t'identifier à elle. Elle n'est pas toi. Le passé explique, il ne décide pas.",
    mantra:"« Je sens la douleur, je ne suis pas la douleur. »",
    kw:"douleur passé blessure souffrance ancien trauma ressurgit émotion identifier présent" },
];

export const PILLARS: Record<Pillar, { name: string; role: string; icon: string; color: string; verb: string; code: string }> = {
  luffy:    { name: 'Luffy',    role: 'Liberté',       icon: '🏴‍☠️', color: '#ff4d52', verb: 'Je poursuis mon rêve sans peur.',        code: 'Agir avant d’être prêt. Apprendre en chemin.' },
  goku:     { name: 'Goku',     role: 'Progression',   icon: '🐉', color: '#3fc0ff', verb: 'Je deviens meilleur chaque jour.',          code: 'Trouver une limite → sourire → s’entraîner → recommencer.' },
  onizuka:  { name: 'Onizuka',  role: 'Authenticité',  icon: '🏍️', color: '#ffc23d', verb: 'Je reste vrai pendant le voyage.',          code: 'Être vrai > être parfait.' },
  presence: { name: 'Présence', role: 'Le socle',      icon: '🧘', color: '#c9a7ff', verb: 'Tout se passe maintenant.',                 code: 'Ici. Maintenant.' },
};

export const MORNING = [
  { q: 'Quelle aventure je continue aujourd’hui ?', p: 'luffy' as Pillar },
  { q: 'Comment je deviens 1 % meilleur ?', p: 'goku' as Pillar },
  { q: 'Est-ce que je vais être vrai aujourd’hui ?', p: 'onizuka' as Pillar },
];

export const EVENING: { t: string; p: Pillar }[] = [
  { t: 'J’ai défini mon aventure du jour', p: 'luffy' },
  { t: 'J’ai fait au moins une chose inconfortable', p: 'goku' },
  { t: 'J’ai été sincère avant d’être impressionnant', p: 'luffy' },
  { t: 'J’ai cherché à comprendre avant de juger', p: 'onizuka' },
  { t: 'J’ai pris soin de mon corps (bouger / manger / dormir)', p: 'goku' },
  { t: 'J’ai agi au lieu de suranalyser', p: 'luffy' },
  { t: 'Mes actions ont collé à mes valeurs', p: 'onizuka' },
  { t: 'Je suis revenu au présent quand mon mental partait en boucle', p: 'presence' },
];
export const EVENING_XP = 5;

export const COMPASS = {
  yes: ['Tes proches, ton équipage', 'Tes rêves & ton aventure', 'Ta parole & tes valeurs', 'Protéger les plus faibles', 'Progresser, pas stagner', 'Profiter de la vie'],
  no: ['Le regard des inconnus', 'Le statut & l’apparence', 'Avoir l’air intelligent', 'L’ego & la domination', 'La peur du ridicule', 'La rancune'],
  q: '« Est-ce que je fais ça parce que je le veux vraiment, ou parce qu’on attend ça de moi ? »',
};

export const DUEL: [string, string, string][] = [
  ['L’émotion', 'La maîtriser, rester calme', 'S’y abandonner, en être consumé'],
  ['L’attachement', 'Aimer sans posséder, lâcher', 'S’accrocher, craindre la perte'],
  ['Le pouvoir', 'Servir & protéger', 'Dominer & contrôler'],
  ['La peur', 'La regarder, la relâcher', 'La nourrir, en faire une arme'],
  ['Les autres', 'Voir le bon, croire en la rédemption', 'Des outils à utiliser puis jeter'],
  ['Le temps', 'Le présent, la confiance', 'Rancune du passé, soif du futur'],
  ['L’ego', 'Le dissoudre dans le service', 'Le gonfler au-dessus de tout'],
];

export const ALGO: { t: string; p: Pillar }[] = [
  { t: 'Choisir un rêve énorme', p: 'luffy' },
  { t: 'Trouver les bonnes personnes & les protéger', p: 'luffy' },
  { t: 'Agir avant d’être prêt — face à la peur, sourire', p: 'luffy' },
  { t: 'Rencontrer une limite → s’entraîner → la dépasser', p: 'goku' },
  { t: 'Rester humble, chercher un défi plus grand', p: 'goku' },
  { t: 'Rester vrai & humain pendant tout le voyage', p: 'onizuka' },
  { t: 'Transformer chaque expérience en leçon', p: 'onizuka' },
];

export function mantraOfDay(seed: number): Reflex {
  return REFLEXES[((seed % REFLEXES.length) + REFLEXES.length) % REFLEXES.length];
}

/* ================= LE CODE en mode guide : les maîtres ================= */

export interface Master {
  key: Pillar; name: string; title: string; icon: string; color: string;
  essence: string;                 // l'idée centrale
  core: string;                    // sa phrase-noyau
  lessons: { t: string; d: string }[];
  trap: string;
  code: string;
  presence: string;
  paroles: string[];               // paroles dans son esprit (formulations originales)
}

export const MASTERS: Master[] = [
  {
    key: 'luffy', name: 'Luffy', title: 'Le maître de la liberté', icon: '🏴‍☠️', color: '#ff4d52',
    essence: 'Ne pas vouloir contrôler le monde. Vouloir être la personne la plus libre. La base sur laquelle tout le reste se construit.',
    core: '« Je ne veux pas contrôler le monde. Je veux être la personne la plus libre. »',
    lessons: [
      { t: 'Vise un rêve irrationnel', d: 'Choisis un objectif si grand que les autres rigolent. Assume-le sans te justifier. Demande « quelle est la prochaine étape ? », jamais « est-ce possible ? ».' },
      { t: 'Simplicité extrême', d: 'Décide ce qui compte → avance dans cette direction → corrige en chemin. Coupe la suranalyse et le perfectionnisme.' },
      { t: 'Loyauté radicale', d: 'Peu de personnes, mais choisies vraiment. Défends-les même quand ça coûte. Dis les choses directement, ne manipule jamais.' },
      { t: 'La parole = identité', d: 'Ne dis pas « je vais essayer ». Dis moins de choses. Mais quand tu dis « je vais le faire », construis ta vie autour.' },
      { t: 'Curiosité d’enfant', d: 'Garde une part de jeu et d’aventure dans chaque projet. Transforme les problèmes en aventures.' },
    ],
    trap: 'Copier Luffy au premier degré : devenir impulsif, naïf, inconscient. Le vrai code, c’est une vision d’enfant + une volonté d’adulte.',
    code: '« Agir avant d’être prêt. Apprendre en chemin. »',
    presence: '« On verra » est de la présence pure : il ne laisse pas son mental fabriquer le futur. Sa liberté est d’abord une liberté du mental.',
    paroles: [
      'Ne te demande pas si c’est possible. Demande-toi quelle est la prochaine étape.',
      'Si ton rêve ne fait pas rire les autres, il n’est peut-être pas assez grand.',
      'Tu n’as pas besoin d’être prêt. Tu as besoin de partir.',
      'Le regard des inconnus ne pèse rien. Ton équipage, lui, pèse tout.',
      'Dis moins. Tiens tout.',
      'Un problème, c’est juste une aventure qui ne s’est pas encore présentée.',
      'Décide. Avance. Corrige en route.',
      'La liberté, ce n’est pas faire ce que tu veux : c’est ne plus être prisonnier de la peur.',
    ],
  },
  {
    key: 'goku', name: 'Goku', title: 'Le maître de la progression', icon: '🐉', color: '#3fc0ff',
    essence: 'Il n’y a pas de destination finale, seulement l’évolution permanente. Tomber amoureux du processus, pas seulement du résultat.',
    core: '« Il y aura toujours quelqu’un de plus fort. Tant mieux. »',
    lessons: [
      { t: 'Ton seul rival, c’est toi d’hier', d: 'Transforme la jalousie en inspiration, la défaite en information, l’échec en entraînement.' },
      { t: 'Discipline joyeuse', d: 'Pas « je dois souffrir pour mériter », mais « j’ai la chance de pouvoir m’améliorer ». Comment aimer faire ça pendant 10 ans ?' },
      { t: 'Cherche plus fort que toi', d: 'Ne fuis jamais quelqu’un de meilleur : souris. Si tu es toujours le meilleur de la pièce, change de pièce.' },
      { t: 'Une limite = niveau actuel', d: 'Pas « impossible », juste « pas encore ». Obstacle → je m’entraîne → je dépasse → je cherche le suivant.' },
      { t: 'Le corps est le véhicule du rêve', d: 'Bouger chaque jour, manger pour performer, dormir pour progresser. Ton énergie est une ressource sacrée.' },
      { t: 'Calme = vraie maîtrise', d: 'Au début : colère → puissance. Plus tard : calme → contrôle. Agir parfaitement sans être perturbé à l’intérieur.' },
    ],
    trap: 'Négliger tes responsabilités et tes proches juste pour progresser. Une obsession de guerrier + une âme d’enfant. Toujours plus fort, jamais aigri.',
    code: '« Trouver une limite → sourire → s’entraîner → recommencer. »',
    presence: 'L’état de maîtrise ultime, c’est le « no-mind » : agir sans que la pensée s’interpose. Sans rancune ni comparaison, libéré du temps psychologique.',
    paroles: [
      'Tu as perdu ? Parfait. Maintenant tu sais ce qu’il faut entraîner.',
      'Ce n’est pas impossible. C’est juste au-dessus de ton niveau actuel.',
      'Le seul combat qui compte, c’est contre celui que tu étais hier.',
      'Quelqu’un de plus fort que toi, ce n’est pas une menace. C’est une chance.',
      'Aime l’entraînement, et les résultats viendront tout seuls.',
      'Mange, dors, entraîne-toi, recommence. Le secret n’est pas plus compliqué.',
      'La vraie puissance, c’est rester calme quand tout pousse à exploser.',
      'Un pour cent par jour. Personne ne le voit. Puis tout le monde le voit.',
    ],
  },
  {
    key: 'onizuka', name: 'Onizuka', title: 'Le maître de l’authenticité', icon: '🏍️', color: '#ffc23d',
    essence: 'Rester soi-même dans un monde qui pousse à porter un masque. Un clown en surface, un homme de principes au fond.',
    core: '« Je préfère qu’on me déteste pour qui je suis plutôt qu’être aimé pour un rôle. »',
    lessons: [
      { t: 'Le cœur avant le statut', d: 'La société juge le diplôme, l’argent, l’apparence. Toi, juge la loyauté, le courage, les actions. « Quelle est la bonne chose à faire ? »' },
      { t: 'Comprendre avant de juger', d: 'Derrière l’agressivité, cherche « pourquoi cette personne souffre ? ». Écoute pour comprendre, pas pour répondre.' },
      { t: 'La honte comme arme', d: 'Accepte d’avoir l’air idiot, et plus personne ne peut t’humilier. « Oui j’ai des défauts. Et alors ? »' },
      { t: 'La gentillesse est active', d: 'Sois présent par les actes, pas les discours. Quand quelqu’un souffre, deviens sérieux.' },
      { t: 'Le passé explique, il ne décide pas', d: '« Ce que j’ai été ne définit pas ce que je peux devenir. » Respecte ton histoire sans en être prisonnier.' },
      { t: 'Vivre avec intensité', d: 'Échouer vraiment, aimer vraiment, essayer vraiment. « Est-ce que je crée des souvenirs ou juste des journées ? »' },
    ],
    trap: 'Croire qu’« être authentique » = faire n’importe quoi. Spontané en surface + un homme de principes au fond.',
    code: '« Être vrai > être parfait. »',
    presence: 'Accepter d’avoir l’air idiot, c’est dissoudre l’ego, ce qui craint l’humiliation. Son passé qui « explique mais ne décide pas » = sortir du temps psychologique.',
    paroles: [
      'Oui, j’ai des défauts. Et alors ?',
      'Avant de juger quelqu’un, demande-toi ce qu’il traverse.',
      'Le masque fatigue plus que la vérité.',
      'Ris de toi le premier, et plus personne ne pourra t’écraser.',
      'Ce que tu as été ne décide pas de ce que tu vas devenir.',
      'Quand quelqu’un souffre, les discours ne servent à rien. Sois là.',
      'Est-ce que tu crées des souvenirs, ou juste des journées ?',
      'Être vrai vaut mieux qu’être parfait.',
    ],
  },
  {
    key: 'presence', name: 'Le Sage du présent', title: 'Le socle sous les trois (Eckhart Tolle)', icon: '🧘', color: '#c9a7ff',
    essence: 'Sous Luffy, Goku et Onizuka, un même sol invisible : aucun des trois n’est prisonnier de la voix dans sa tête. Tout se passe maintenant.',
    core: '« Il n’y a jamais que maintenant. »',
    lessons: [
      { t: 'Tu n’es pas la voix dans ta tête', d: 'Le mental est un outil, pas ton identité. Observe le penseur au lieu d’être emporté par lui.' },
      { t: 'Il n’y a jamais que maintenant', d: 'Le passé est un souvenir, le futur une projection. La vie n’arrive qu’ici, dans cet instant.' },
      { t: 'L’ego veut protéger son image', d: 'La peur du ridicule, le besoin d’approbation, le statut : c’est le faux moi qui se défend.' },
      { t: 'Accepte ce qui est, puis agis', d: 'La présence n’est pas la passivité. Tu accueilles pleinement le moment, et l’action juste part de là. Résister au réel, c’est souffrir.' },
    ],
    trap: 'Confondre présence et passivité. Accepter n’est pas abandonner : c’est le point de départ de l’action juste.',
    code: '« J’accepte → je protège → j’agis. »',
    presence: 'Sans le présent, la liberté devient fuite, la progression devient anxiété, l’authenticité devient performance.',
    paroles: [
      'Remarque que tu penses. Rien que ça, et l’agitation retombe.',
      'Le futur se vit un présent à la fois.',
      'Tu sens la douleur. Tu n’es pas la douleur.',
      'Accepte ce moment comme si tu l’avais choisi. Puis agis.',
      'Une respiration. Tu es revenu.',
      'Le problème, ce n’est presque jamais la situation. C’est l’histoire que ta tête raconte dessus.',
      'Est-ce que tu vis ce moment, ou est-ce que tu le traverses ?',
    ],
  },
];

/** « J'ai besoin de… » : un état → réflexes + maître conseillé */
export const NEEDS: { k: string; label: string; icon: string; codes: string[]; master: Pillar }[] = [
  { k: 'peur', label: 'J’ai peur de me lancer', icon: '😰', codes: ['R01', 'R07', 'R20'], master: 'luffy' },
  { k: 'echec', label: 'Je viens d’échouer', icon: '💥', codes: ['R02', 'R08'], master: 'goku' },
  { k: 'motivation', label: 'Je n’ai pas la motivation', icon: '🪫', codes: ['R06', 'R08', 'R17'], master: 'goku' },
  { k: 'colere', label: 'Je suis en colère', icon: '😤', codes: ['R16', 'R05', 'R18'], master: 'presence' },
  { k: 'regard', label: 'Le regard des autres', icon: '👀', codes: ['R03', 'R12', 'R09'], master: 'onizuka' },
  { k: 'perdu', label: 'Je ne sais pas quoi faire', icon: '🧭', codes: ['R10', 'R21', 'R11'], master: 'luffy' },
  { k: 'tete', label: 'Mon mental tourne en boucle', icon: '🌀', codes: ['R19', 'R20', 'R22'], master: 'presence' },
  { k: 'passe', label: 'Mon passé me pèse', icon: '🕳️', codes: ['R15', 'R23'], master: 'onizuka' },
  { k: 'proche', label: 'Quelqu’un que j’aime souffre', icon: '🫂', codes: ['R14', 'R05'], master: 'onizuka' },
  { k: 'jaloux', label: 'Je me compare aux autres', icon: '🪞', codes: ['R04', 'R03'], master: 'goku' },
];

export const JEDI = {
  creed: '« Là où monte l’émotion, chercher la paix. Là où vient la peur, revenir au calme. Ne pas nier la mort, mais s’y relier sans la craindre. »',
  points: [
    ['Maîtriser l’émotion', 'sans la nier : agir depuis le calme, pas depuis la réaction.'],
    ['Aimer sans posséder.', 'Lâcher ce qu’on a peur de perdre.'],
    ['Servir & protéger', ': utiliser sa force, jamais pour dominer.'],
    ['Faire confiance, se relier au présent', ': « ressens, ne pense pas ».'],
    ['Voir le bon chez l’autre', ': croire en la rédemption.'],
  ],
};
export const SITH = {
  creed: '« La paix est un mensonge, il n’y a que la passion. De la passion, la force ; de la force, le pouvoir ; du pouvoir, la victoire. » (Mais la dernière chaîne, c’est leur propre soif.)',
  points: [
    ['S’abandonner', 'à la colère, à la passion : en faire un carburant.'],
    ['S’accrocher, posséder', ', et craindre sans cesse de perdre.'],
    ['Dominer & contrôler', 'les autres comme le destin.'],
    ['Vivre dans la rancune', '(le passé) et la soif (le futur).'],
    ['Se placer au-dessus de tout', ': les autres ne sont que des outils.'],
  ],
};
export const DUEL_INSIGHT = [
  'Anakin n’a pas choisi la cruauté. Il a choisi de sauver celle qu’il aimait, à tout prix. Amour + peur de perdre + refus de lâcher = la chute. La plupart des ténèbres commencent par une bonne intention qui s’accroche.',
  'Le bien n’est pas l’absence d’émotion, de peur ou d’ombre. C’est le refus de les laisser commander. La lumière est plus exigeante parce qu’elle demande de lâcher ; les ténèbres sont plus faciles parce qu’elles flattent l’ego et promettent un raccourci. Plus rapide n’est jamais plus fort.',
];
export const DUEL_TIEBACK = 'C’est le même combat que tout Rise. La voie Jedi, c’est la présence, la liberté du regard des autres (Luffy), la maîtrise calme (Goku), la compassion qui voit le bon (Onizuka). La voie Sith, ce sont les pièges : l’ego, l’attachement à l’image, l’action dictée par la peur, le besoin de dominer. Le côté obscur n’est pas plus fort. Il est juste plus rapide, et il dévore celui qui l’emprunte.';
DUEL.push(['Le chemin', 'Plus dur, plus lent : il libère', 'Plus rapide, séduisant : il asservit']);

/** Parole du jour : tourne parmi tous les maîtres. */
export function paroleOfDay(seed: number): { text: string; m: Master } {
  const all = MASTERS.flatMap(m => m.paroles.map(text => ({ text, m })));
  return all[((seed % all.length) + all.length) % all.length];
}

const ALL_PAROLES = () => MASTERS.flatMap(m => m.paroles.map(text => ({ text, m })));
function hashStr(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

/* Citation du jour : la même toute la journée, elle change à minuit. */
export function citationOfDate(dayKey: string): { text: string; m: Master } {
  const all = ALL_PAROLES();
  return all[hashStr('nmb' + dayKey) % all.length];
}

/* Une parole au hasard, différente de la citation du jour et de la dernière montrée. */
export function randomParole(dayKey: string, avoid?: string): { text: string; m: Master } {
  const all = ALL_PAROLES();
  const day = citationOfDate(dayKey).text;
  let last = '';
  try { last = sessionStorage.getItem('nmb.lastParole') || ''; } catch { /* */ }
  const pool = all.filter(p => p.text !== day && p.text !== last && p.text !== avoid);
  const pick = pool[Math.floor(Math.random() * pool.length)] || all[0];
  try { sessionStorage.setItem('nmb.lastParole', pick.text); } catch { /* */ }
  return pick;
}
