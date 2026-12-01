/* « Se rappeler pourquoi on le fait » : cartes à retourner pour chaque quête,
   les 8 Great Goals, le mode d'emploi et la chaîne des pourquoi.
   Conseils généraux de bien-être, pas un avis médical. */

export interface WhyCard { q: string; a: string }

export const WHY: Record<string, WhyCard[]> = {
  manger: [
    { q: 'Comment bien manger donne de l’énergie et de la clarté ?', a: 'Une alimentation équilibrée donne au cerveau et aux muscles leur carburant. Moins de sucres rapides et d’ultra-transformés, c’est une glycémie plus stable et moins de coups de barre.' },
    { q: 'Pourquoi bien manger aide à se concentrer ?', a: 'Protéines, bons gras, vitamines et minéraux nourrissent le cerveau : concentration, mémoire et prise de décision en profitent.' },
    { q: 'Bien manger et résistance physique ?', a: 'Des repas réguliers et variés soutiennent l’immunité, réduisent la fatigue et donnent de l’endurance pour la journée et l’entraînement.' },
  ],
  preparer: [
    { q: 'Comment la routine rend plus productif ?', a: 'Faire les choses aux mêmes heures réduit la fatigue des décisions : tu avances sans dépendre de la motivation du moment.' },
    { q: 'Pourquoi la discipline renforce la confiance en soi ?', a: 'Tenir les petites promesses que tu te fais chaque jour crée un cercle vertueux : tu deviens fiable pour toi-même, puis pour les autres.' },
    { q: 'Discipline et résilience mentale ?', a: 'Une routine solide est un point d’appui : quand le stress ou l’imprévu arrivent, tu gardes ton calme et ton cap.' },
  ],
  reveil: [
    { q: 'Comment un réveil régulier améliore tes journées ?', a: 'Tu commences avec un esprit frais et un moment calme, avant que les sollicitations n’arrivent.' },
    { q: 'Pourquoi se lever à heure fixe rend plus productif ?', a: 'Moins de distractions le matin, plus de contrôle sur ta journée. Et une heure de réveil stable règle ton horloge interne : l’endormissement devient plus facile.' },
    { q: 'Tôt, c’est obligatoire ?', a: 'Non : la régularité compte plus que l’heure exacte. Se lever tôt n’aide que si tu te couches assez tôt pour dormir 7 à 9 h.' },
  ],
  notabac: [
    { q: 'Comment arrêter de fumer améliore la santé ?', a: 'Le corps récupère vite : meilleure oxygénation, respiration plus facile, moins de fatigue. Le cœur et les poumons en profitent dès les premières semaines.' },
    { q: 'Pourquoi arrêter améliore ton mental ?', a: 'Tu reprends le contrôle de tes envies et de tes décisions. Et le stress « soulagé » par la cigarette était en grande partie créé par le manque.' },
    { q: 'Arrêter et performance physique ?', a: 'Chaque jour sans cigarette, ton souffle, ton endurance et ton énergie progressent.' },
  ],
  etudier: [
    { q: 'Comment apprendre augmente tes compétences ?', a: 'Chaque nouvelle compétence augmente ta capacité à résoudre des problèmes et à créer des opportunités.' },
    { q: 'Pourquoi apprendre renforce ton esprit ?', a: 'Affronter des idées nouvelles développe la pensée critique, la créativité et la résilience.' },
    { q: 'Apprendre et avenir ?', a: 'Ce que tu sais te protège des erreurs évitables et te rend plus stratégique face aux situations complexes.' },
  ],
  journal: [
    { q: 'Comment tenir un journal clarifie l’esprit ?', a: 'Écrire tes pensées réduit le chaos mental : les problèmes deviennent visibles, donc solubles.' },
    { q: 'Pourquoi le journal renforce la discipline ?', a: 'Tu observes tes comportements, tes réussites et tes échecs : tu deviens responsable envers toi-même.' },
    { q: 'Journal et progrès ?', a: 'Chaque page est une trace de ton évolution et un guide pour tes décisions futures.' },
  ],
  froid: [
    { q: 'Comment la douche froide entraîne le mental ?', a: 'Tu apprends à rester calme dans l’inconfort, sans céder à la peur ou à la douleur.' },
    { q: 'Pourquoi ça réveille autant ?', a: 'Le choc thermique libère de la noradrénaline : vigilance et humeur montent pendant un moment.' },
    { q: 'Douche froide et discipline ?', a: 'Choisir volontairement l’inconfort entraîne ton cerveau à rester concentré face aux défis. C’est ça le vrai bénéfice.' },
  ],
  ecran: [
    { q: 'Comment limiter les réseaux améliore ton focus ?', a: 'Moins de distractions = plus de temps pour créer, réfléchir et avancer sur tes objectifs.' },
    { q: 'Pourquoi ça améliore ton mental ?', a: 'Moins de comparaison, moins de récompenses faciles qui rendent le reste fade, plus de clarté.' },
    { q: 'Réseaux et productivité ?', a: 'Chaque heure récupérée peut aller dans l’apprentissage, le sport ou les projets qui construisent ton futur.' },
  ],
  lecture: [
    { q: 'Comment lire te rend plus intelligent ?', a: 'Les livres transmettent l’expérience et les stratégies des autres : tu apprends sans payer le prix de leurs erreurs.' },
    { q: 'Pourquoi lire renforce ton cerveau ?', a: 'La lecture régulière entraîne la concentration longue, la mémoire et la pensée critique, tout ce que le scroll érode.' },
    { q: 'Lire et action ?', a: 'Une idée lue ne vaut rien tant qu’elle n’est pas appliquée. Chaque idée appliquée augmente tes compétences et ta vision.' },
  ],
  meditation: [
    { q: 'Comment méditer calme l’esprit ?', a: 'Tu apprends à observer tes pensées sans y réagir : moins de stress, moins d’impulsivité.' },
    { q: 'Pourquoi méditer améliore la concentration ?', a: 'C’est un entraînement de l’attention : remarquer qu’elle part, la ramener. Tu restes focus plus longtemps.' },
    { q: 'Méditation et résilience ?', a: 'La pratique régulière te prépare à rester calme et maître de toi quand ça chauffe.' },
  ],
  seance: [
    { q: 'Comment l’entraînement améliore ton corps ?', a: 'Plus de force, d’endurance et de santé globale ; moins de fatigue et de blessures.' },
    { q: 'Pourquoi l’entraînement améliore ton mental ?', a: 'L’effort régulier forge la discipline, la confiance et la résistance à l’inconfort. Et le sport fait baisser le stress.' },
    { q: 'Workout et performance globale ?', a: 'Un corps fort soutient un esprit fort : tu es capable de plus, physiquement et mentalement.' },
  ],
  pompes: [
    { q: 'Pourquoi des pompes chaque semaine ?', a: 'Un exercice simple, sans matériel, qui construit la force du haut du corps et le gainage.' },
    { q: 'Pourquoi ça renforce le mental ?', a: 'Tu vois le chiffre monter semaine après semaine : la preuve concrète que la constance paie.' },
  ],
  course: [
    { q: 'Pourquoi courir ?', a: 'Le cœur et la circulation se renforcent, l’endurance augmente.' },
    { q: 'Course et mental ?', a: 'Courir libère des endorphines, fait baisser le stress et entraîne la résistance mentale : continuer quand ça devient dur.' },
  ],
  eau: [
    { q: 'Pourquoi boire assez d’eau ?', a: 'Un cerveau et des muscles bien hydratés : énergie plus stable, meilleure concentration et meilleure humeur.' },
    { q: 'Le petit plus ?', a: 'Souvent, un coup de fatigue ou une fausse faim est juste de la soif. Un verre d’eau d’abord.' },
  ],
  marche: [
    { q: 'Pourquoi marcher sans écouteurs ?', a: 'Ton cerveau a enfin du vide pour trier ses idées. Beaucoup de solutions arrivent en marchant.' },
    { q: 'Marche et moral ?', a: 'Bouger dehors, à la lumière du jour, fait baisser le stress et remonte l’humeur.' },
  ],
  pauses: [
    { q: 'Pourquoi une minute de respiration suffit ?', a: 'Une expiration plus longue que l’inspiration active le « frein » du système nerveux : le stress baisse en quelques respirations.' },
    { q: 'Pourquoi plusieurs fois par jour ?', a: 'Chaque pause est un retour au présent : tu sors du pilote automatique avant qu’il décide pour toi.' },
  ],
  mobilite: [
    { q: 'Pourquoi s’étirer le soir ?', a: 'Le corps se détend et le cerveau reçoit le signal que la journée est finie : meilleur sommeil.' },
    { q: 'Et sur le long terme ?', a: 'Plus de mobilité, moins de raideurs et de douleurs, surtout si tu passes la journée assis.' },
  ],
  coucher: [
    { q: 'Pourquoi une heure de coucher fixe ?', a: 'Le sommeil est la base de tout le reste : énergie, humeur, mémoire, motivation, récupération musculaire.' },
    { q: 'Sommeil et volonté ?', a: 'Fatigué, on procrastine plus et on craque plus vite. Bien dormir, c’est rendre tout le reste plus facile.' },
  ],
  soleil: [
    { q: 'Pourquoi la lumière du matin ?', a: 'La lumière du jour règle ton horloge interne : réveil plus net, endormissement plus facile le soir.' },
    { q: 'Et le moral ?', a: 'Sortir à la lumière, surtout en hiver, aide l’humeur et l’énergie.' },
  ],
  gratitude: [
    { q: 'Pourquoi noter ce qui va bien ?', a: 'Le cerveau retient naturellement le négatif. La gratitude réentraîne l’attention vers ce qui va bien.' },
    { q: 'Gratitude et liens ?', a: 'Remarquer ce que les autres t’apportent rend plus proche d’eux, et donne envie de leur dire.' },
  ],
  deepwork: [
    { q: 'Pourquoi un bloc sans téléphone ?', a: 'Chaque interruption coûte plusieurs minutes de concentration. Un bloc protégé = plus de travail réel en moins de temps.' },
    { q: 'Et la fierté ?', a: 'Finir un vrai bloc donne une satisfaction profonde, très différente du soulagement de la procrastination.' },
  ],
  reve: [
    { q: 'Pourquoi avancer sur ton projet chaque semaine ?', a: 'Un rêve sans action reste une idée. Un petit pas régulier transforme l’idée en résultat.' },
    { q: 'Projet et identité ?', a: 'À chaque session, tu votes pour la personne que tu veux devenir.' },
  ],
  creer: [
    { q: 'Pourquoi créer régulièrement ?', a: 'Créer, c’est passer de consommateur à acteur. Tu exprimes qui tu es et tu progresses à chaque création.' },
    { q: 'Et si c’est nul ?', a: 'Les premières créations sont toujours moyennes. La quantité mène à la qualité.' },
  ],
  curiosite: [
    { q: 'Pourquoi découvrir quelque chose de nouveau ?', a: 'La nouveauté nourrit la créativité et casse la routine qui rend tout fade.' },
    { q: 'Curiosité et vie ?', a: 'Les meilleurs souvenirs viennent rarement du canapé.' },
  ],
  inconnu: [
    { q: 'Pourquoi parler à un inconnu ?', a: 'La peur sociale diminue avec l’exposition. Chaque échange rend le suivant plus facile.' },
    { q: 'Et le bonus ?', a: 'Une conversation peut ouvrir une amitié, une opportunité, une idée.' },
  ],
  inconfort: [
    { q: 'Pourquoi chercher l’inconfort ?', a: 'Ta zone de confort grandit quand tu en sors. Chaque petit défi rend le suivant moins effrayant.' },
    { q: 'Inconfort et confiance ?', a: 'La confiance ne vient pas avant l’action : elle vient après.' },
  ],
  sincere: [
    { q: 'Pourquoi dire un vrai compliment ou merci ?', a: 'Ça renforce le lien, ça fait du bien à l’autre… et à toi.' },
  ],
  gentil: [
    { q: 'Pourquoi un acte gentil par jour ?', a: 'Aider les autres est l’un des moyens les plus sûrs d’augmenter son propre bien-être.' },
  ],
  famille: [
    { q: 'Pourquoi un moment sans écran avec tes proches ?', a: 'Les relations proches sont le facteur le plus lié au bonheur sur le long terme. Être là, vraiment là, ça se travaille.' },
  ],
  noporn: [
    { q: 'Pourquoi arrêter le porno ?', a: 'Tu reprends le contrôle d’une stimulation facile qui rend le reste fade et qui prend la place de vraies connexions.' },
    { q: 'Et le sommeil ?', a: 'C’est souvent tard, téléphone au lit : arrêter libère aussi tes nuits.' },
  ],
  gaming: [
    { q: 'Pourquoi limiter le jeu ?', a: 'Le jeu n’est pas le problème : c’est quand il déborde sur le sommeil, les études et les projets.' },
    { q: 'Le bon réflexe ?', a: 'Le jeu comme récompense, après les quêtes du jour. Pas comme fuite.' },
  ],
  alcool: [
    { q: 'Pourquoi réduire l’alcool ?', a: 'On s’endort plus vite mais on dort moins bien. Lendemains au ralenti, moral plus bas, récupération sportive en baisse.' },
  ],
  nodrug: [
    { q: 'Pourquoi arrêter ou réduire ?', a: 'Motivation, mémoire, sommeil et humeur remontent avec le temps. Les projets redeviennent possibles.' },
    { q: 'Et les premiers jours ?', a: 'Sommeil agité et irritabilité au début sont normaux et passent. Parles-en si c’est dur : Infor-Drogues 02 227 52 52.' },
  ],
};

export const GENERIC_WHY: WhyCard[] = [
  { q: 'Pourquoi cette quête compte ?', a: 'Chaque fois que tu la fais, tu votes pour la personne que tu veux devenir.' },
  { q: 'Et si tu n’as pas envie ?', a: 'La motivation suit l’action, pas l’inverse. Fais la version minimum : 2 minutes suffisent pour garder le lien.' },
];

export const whyCards = (key?: string, myWhy?: string): WhyCard[] => [
  ...(myWhy?.trim() ? [{ q: 'Ton pourquoi à toi', a: myWhy.trim() }] : []),
  ...((key && WHY[key]) || GENERIC_WHY),
];

/* ---------- 8 Great Goals ---------- */
export interface GreatGoal { k: string; n: number; icon: string; title: string; text: string; color: string; keys: string[] }
export const GREAT_GOALS: GreatGoal[] = [
  { k: 'corps', n: 1, icon: '🥊', title: 'Corps & vitalité', color: '#ff5d6c', text: 'Prendre soin de mon corps, de ma santé physique et de mon énergie au quotidien.', keys: ['marche', 'pompes', 'course', 'seance', 'mobilite', 'eau', 'manger', 'coucher', 'soleil', 'froid', 'notabac', 'alcool', 'nodrug'] },
  { k: 'esprit', n: 2, icon: '🧠', title: 'Esprit & apprentissage', color: '#4cc9ff', text: 'Développer mon mental, mes compétences, ma réflexion et ma compréhension du monde.', keys: ['meditation', 'pauses', 'lecture', 'etudier', 'deepwork', 'journal', 'gratitude', 'ecran', 'curiosite'] },
  { k: 'famille', n: 3, icon: '❤️', title: 'Famille & amis proches', color: '#ff8fb1', text: 'Entretenir des liens solides et authentiques avec mes proches, partager des moments vrais.', keys: ['famille', 'sincere', 'gentil'] },
  { k: 'reseau', n: 4, icon: '🤝', title: 'Relations & réseau', color: '#ffb84d', text: 'Rencontrer de nouvelles personnes, créer des connexions utiles et inspirantes, développer ma communauté.', keys: ['inconnu', 'inconfort', 'sincere'] },
  { k: 'travail', n: 5, icon: '💰', title: 'Travail & finances', color: '#5dffa8', text: 'Construire mes projets, gagner mon indépendance financière, assurer ma sécurité matérielle.', keys: ['deepwork', 'reve', 'etudier', 'preparer', 'reveil'] },
  { k: 'creativite', n: 6, icon: '🎨', title: 'Créativité & expression', color: '#c9a7ff', text: 'Créer, m’exprimer, que ce soit à travers l’art, la musique, le style ou les idées.', keys: ['creer', 'reve', 'journal'] },
  { k: 'aventure', n: 7, icon: '🌍', title: 'Expériences & aventures', color: '#3ff0d0', text: 'Voyager, découvrir le monde et ses cultures, cultiver la vie.', keys: ['curiosite', 'inconnu', 'inconfort', 'marche'] },
  { k: 'impact', n: 8, icon: '🔥', title: 'Impact & héritage', color: '#ff7a2f', text: 'Inspirer, contribuer, laisser une trace positive et durable autour de moi.', keys: ['gentil', 'creer', 'reve', 'sincere'] },
];

/* ---------- Mode d'emploi ---------- */
export interface ModeStep { n: number; icon: string; title: string; goal: string; items: string[]; exercise: string; anchor?: string }
export const MODE_EMPLOI: ModeStep[] = [
  { n: 1, icon: '⚡', title: 'Allumer l’étincelle', goal: 'Créer un déclic et de l’énergie pour agir.', items: ['🎥 Films, vidéos : tout ce qui te fait vibrer, bouger, sortir de l’immobilisme.'], exercise: 'Note ce qui te frustre ou t’ennuie, puis transforme-le en micro-action.' },
  { n: 2, icon: '🧘', title: 'Se recentrer sur le présent', goal: 'Rester dans l’instant, pas dans le scénario mental.', items: ['Marche, respiration, méditation, journal rapide.'], exercise: 'Chaque fois que tu sens la fuite mentale : écris ou respire, puis reviens à l’action immédiate.' },
  { n: 3, icon: '👣', title: 'Micro-actions quotidiennes', goal: 'Transformer tes idées en résultats concrets.', items: ['1 action par jour = un petit pas vers ton objectif.'], exercise: 'Découpe ton rêve en étapes de 10 à 20 min, et fais la première maintenant.' },
  { n: 4, icon: '🔒', title: 'Discipline + constance', goal: 'Créer un momentum solide et automatique.', items: ['Routine simple : réveil fixe, mouvement, 1 action créative, journal.'], exercise: 'Chaque jour, fais au moins une chose même sans envie. Principe 3-2-1 : compte à rebours et passe à l’action.' },
  { n: 5, icon: '🔥', title: 'Affronter la peur et l’inconfort', goal: 'Sortir de ta zone de confort sans jouer un personnage.', items: ['Petit défi quotidien ou hebdo : sport, interaction, création, apprentissage difficile.'], exercise: 'Quand tu veux fuir : respire, fais une micro-action, et dis-toi la phrase d’ancrage.', anchor: 'Je choisis le réel maintenant.' },
  { n: 6, icon: '📈', title: 'Suivi & intégration', goal: 'Mesurer tes progrès et apprendre.', items: ['Journal du soir : ce qui a marché, la leçon, l’ajustement.', 'Filmer ou écrire ton avancée : rester présent dans ton histoire.'], exercise: 'Ce soir, écris 3 lignes : une victoire, une leçon, un ajustement pour demain.' },
  { n: 7, icon: '✨', title: 'Style & identité naturelle', goal: 'Être stylé sans calculer, juste toi.', items: ['Posture, regard, gestes, respiration : le style = corps + présence.'], exercise: 'Aujourd’hui, remarque ta posture 3 fois et redresse-toi.', anchor: 'Je suis pleinement moi. Tout le reste est bonus.' },
];

/* ---------- La chaîne des pourquoi ---------- */
export const CHAIN_WHEN = ['Hésitation', 'Perte de motivation', 'Envie d’abandonner', 'Changement important', 'Nouvelle action', 'Addiction / tentation', 'Projet / rêve'];
export const CHAIN_ROOTS = ['une peur', 'une valeur', 'une douleur', 'une vision', 'une identité'];
export const CHAIN_RULES: { when: string; do: string }[] = [
  { when: 'Confusion', do: 'écrire pourquoi' },
  { when: 'Tentation', do: 'écrire pourquoi j’arrête' },
  { when: 'Procrastination', do: 'écrire pourquoi commencer' },
  { when: 'Peur', do: 'écrire pourquoi avancer' },
];
export const CHAIN_EXAMPLE = ['Je veux arrêter la weed', 'Parce que je veux être plus présent', 'Parce que je me sens absent de ma vie', 'Parce que je fuis l’inconfort', 'Parce que j’ai peur d’être nul'];
