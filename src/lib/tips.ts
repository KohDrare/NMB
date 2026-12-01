import type { Profile } from './types';

/* Guide par quête : comment ça marche, comment faire, par quoi remplacer, quoi faire si tu rates.
   Infos générales de bien-être, pas un avis médical. */

export interface Guide {
  body: string;            // ce qui se passe dans ton corps / ta tête
  how: string[];           // comment t'y prendre
  replace?: string[];      // habitudes à casser : par quoi remplacer
  fail: string;            // si tu rates
  warn?: string;           // prudence / aide
  related?: string[];      // quêtes liées (pour la mise au point)
}

export const GUIDES: Record<string, Guide> = {
  meditation: {
    body: 'Les premières minutes, le mental s’agite : c’est normal. Le corps se pose vers 7-10 minutes, c’est pour ça qu’une séance fait au moins 10 min. Ce n’est pas « ne penser à rien » : c’est remarquer que tu penses, et revenir.',
    how: ['Même endroit, même moment, juste après le réveil.', 'Minuteur 10 min, assis, dos droit, yeux fermés ou mi-clos.', 'Compte tes respirations de 1 à 10, recommence. Perdu ? Reviens à 1, sans te juger.', 'Débutant : une méditation guidée aide beaucoup (Petit Bambou, Insight Timer, YouTube).'],
    fail: 'Trop agité pour rester assis ? Fais une méditation en marchant 10 min. Le but est de garder le rendez-vous.',
    related: ['pauses', 'gratitude', 'journal'],
  },
  pauses: {
    body: 'Une respiration lente (expiration plus longue que l’inspiration) active le système nerveux « frein » et fait baisser le stress en quelques respirations.',
    how: ['Inspire 4 secondes, expire 6 secondes, pendant 1 minute.', 'Accroche-la à des moments fixes : avant de manger, en sortant de cours, avant d’ouvrir ton téléphone.', 'Une alarme discrète sur ta montre ou ton téléphone aide les premiers jours.'],
    fail: 'Tu oublies ? Colle un petit point de couleur sur ton téléphone ou ta gourde : chaque fois que tu le vois, une respiration.',
    related: ['meditation'],
  },
  marche: {
    body: 'Marcher, surtout dehors et le jour, fait baisser le stress, aide la digestion et améliore le moral. Sans écouteurs, ton cerveau a enfin du vide pour trier.',
    how: ['Après le repas de midi ou en fin de journée, même trajet au début.', 'Laisse les écouteurs : regarde autour de toi, c’est aussi de la présence.', 'Pas le temps ? Descends un arrêt plus tôt, prends les escaliers.'],
    fail: 'Il pleut ou c’est la course ? 10 min comptent. Mieux vaut court que rien.',
    related: ['course', 'soleil'],
  },
  pompes: {
    body: 'Le muscle grandit pendant le repos, pas pendant l’effort : c’est pour ça que les pompes ne sont pas tous les jours au début.',
    how: ['Corps gainé, mains sous les épaules, descends la poitrine près du sol.', 'Trop dur ? Pompes sur les genoux ou mains sur une table : ça compte.', 'Découpe en séries : 4 × 5 au lieu de 20 d’un coup.', 'Accroche-les au réveil, à côté du lit, avant tout le reste.'],
    fail: 'Douleur articulaire (pas musculaire) ? Arrête et passe en version plus facile.',
    related: ['seance', 'mobilite'],
  },
  course: {
    body: 'Le cœur et le souffle progressent vite, les tendons plus lentement : c’est là que viennent les blessures si on augmente trop vite.',
    how: ['Commence en alternant course et marche (1 min / 1 min).', 'Allure où tu peux encore parler.', 'N’augmente pas ta distance de plus d’environ 10 % par semaine.', 'Prépare ta tenue la veille : moins de friction le jour J.'],
    fail: 'Pas motivé ? Engage-toi juste à mettre tes chaussures et sortir 5 min. Souvent, tu continues.',
    warn: 'Douleur qui persiste au genou, au tibia ou au pied : repos et avis médical.',
    related: ['mobilite', 'marche', 'eau'],
  },
  seance: {
    body: 'La force vient de la répétition et de la progression : un peu plus de charge ou de répétitions avec le temps, et du sommeil pour récupérer.',
    how: ['Bloque des créneaux fixes dans ton agenda comme un rendez-vous.', 'Suis un programme simple (corps entier 2-3×/semaine) plutôt que d’improviser.', 'Note tes charges ou répétitions pour voir les progrès.', 'Mange des protéines dans la journée et dors assez.'],
    fail: 'Séance ratée ? Ne la rattrape pas en doublant : reprends simplement la suivante.',
    related: ['mobilite', 'eau', 'coucher'],
  },
  mobilite: {
    body: 'Les étirements doux le soir détendent le corps et signalent au cerveau que la journée se termine : bon pour le sommeil.',
    how: ['5 min avant de dormir : hanches, dos, épaules, ischios.', 'Respire lentement, n’étire jamais jusqu’à la douleur.', 'Une vidéo « routine étirements 10 min » sur YouTube suffit.'],
    fail: 'Trop fatigué ? 2 étirements au lit, ça garde l’habitude vivante.',
    related: ['meditation', 'coucher'],
  },
  froid: {
    body: 'Le froid déclenche un pic d’adrénaline et d’alerte. Le vrai bénéfice ici, c’est l’entraînement mental : faire quelque chose d’inconfortable, volontairement, chaque jour.',
    how: ['Douche normale, puis les 30 dernières secondes à l’eau froide.', 'Expire longuement pendant le froid, ne bloque pas ta respiration.', 'Commence par les jambes et les bras, puis le torse.'],
    fail: 'Trop dur ? Tiède-froid d’abord. Le geste compte plus que la température.',
    warn: 'Problème cardiaque ou tension : demande d’abord l’avis d’un médecin.',
    related: ['inconfort'],
  },
  inconfort: {
    body: 'Le cerveau surestime la difficulté de ce qu’il n’a jamais fait. Chaque petite chose inconfortable réussie recalibre ce que tu crois capable de faire.',
    how: ['Choisis-la le matin : poser une question en cours, appeler au lieu d’écrire, finir une tâche que tu évites.', 'Règle des 5 secondes : compte 5-4-3-2-1 et fais-le avant que le mental négocie.', 'Le soir, note-la : tu verras la liste grandir.'],
    fail: 'Pas d’idée ? Fais la tâche que tu repousses depuis le plus longtemps, juste 5 minutes.',
    related: ['froid', 'inconnu'],
  },
  reveil: {
    body: 'Ton horloge interne se cale surtout sur l’heure de lever et la lumière du matin. Une heure de réveil fixe, même le week-end, rend le réveil plus facile en une à deux semaines.',
    how: ['Mets le réveil loin du lit : tu dois te lever pour l’éteindre.', 'Lumière directe dès le lever (fenêtre, dehors).', 'Avance par paliers de 15 min, pas d’un coup d’une heure.', 'Garde la même heure le week-end, à 1h près maximum.'],
    fail: 'Raté ? Ne fais pas de grasse matinée pour compenser : lève-toi à l’heure le lendemain et couche-toi un peu plus tôt.',
    related: ['soleil', 'coucher'],
  },
  deepwork: {
    body: 'Chaque notification casse ta concentration, et il faut plusieurs minutes pour revenir à fond. Un bloc sans distraction vaut souvent plus que des heures entrecoupées.',
    how: ['Téléphone dans une autre pièce, pas juste retourné.', 'Décide avant de commencer de la tâche précise.', 'Minuteur (méthode Pomodoro : 25 min de travail, 5 min de pause).', 'Ton meilleur moment de la journée, pas les restes.'],
    fail: 'Impossible de démarrer ? Engage-toi pour 5 minutes seulement. Le plus dur, c’est de commencer.',
    related: ['etudier', 'ecran', 'preparer'],
  },
  etudier: {
    body: 'Le cerveau retient mieux en se testant (fiches, exercices, expliquer à voix haute) qu’en relisant, et mieux en répartissant sur plusieurs jours qu’en bachotant.',
    how: ['Même heure, même endroit, même rituel de début.', 'Teste-toi au lieu de relire : flashcards, exercices, résumés de mémoire.', 'Révise un peu chaque jour plutôt que tout la veille.'],
    fail: 'Pas la tête ? Fais juste 10 min de fiches. Ça garde la chaîne.',
    related: ['deepwork', 'lecture'],
  },
  ecran: {
    body: 'Les réseaux sont conçus pour déclencher des petites récompenses imprévisibles (le scroll infini), le même mécanisme que les machines à sous. La volonté seule perd souvent : il faut changer l’environnement.',
    how: ['Le téléphone dort hors de ta chambre, avec un vrai réveil.', 'Retire les apps de l’écran d’accueil, coupe les notifications non humaines.', 'Active les limites de temps (Temps d’écran sur iPhone).', 'Écran en noir et blanc : il devient beaucoup moins attirant.'],
    replace: ['Le réflexe de scroller au réveil → méditation ou lumière du jour.', 'Le scroll dans les temps morts → une pause respiration, un livre dans le sac.', 'Le scroll au lit → lecture papier.'],
    fail: 'Tu as craqué ? Regarde le moment exact (ennui, stress, fatigue ?) : c’est ce déclencheur qu’il faut traiter, pas ta volonté.',
    related: ['lecture', 'pauses', 'marche'],
  },
  coucher: {
    body: 'Pour la plupart des gens, il faut 7 à 9 h de sommeil. Les écrans et la lumière forte le soir retardent l’endormissement, et la caféine reste active plusieurs heures après un café.',
    how: ['Alarme « coucher » 30 min avant l’heure prévue.', 'Pas de café après le début d’après-midi.', 'Chambre fraîche, sombre, téléphone dehors.', 'Même heure chaque soir, même le week-end si possible.'],
    fail: 'Tu n’arrives pas à dormir ? Lève-toi, lumière douce, lis 15 min, puis reviens. Rester au lit à tourner renforce l’insomnie.',
    warn: 'Insomnie qui dure plusieurs semaines : parles-en à un médecin.',
    related: ['mobilite', 'lecture', 'ecran'],
  },
  eau: {
    body: 'Même une petite déshydratation fait baisser l’énergie et la concentration et favorise les maux de tête. Le besoin tourne souvent autour de 1,5 à 2 L par jour, plus avec le sport et la chaleur.',
    how: ['Un grand verre au réveil.', 'Un verre à chaque repas.', 'Une gourde toujours visible sur ton bureau ou dans ton sac.'],
    fail: 'Tu oublies ? Relie-la à une habitude existante : un verre à chaque fois que tu reviens des toilettes.',
    related: ['manger'],
  },
  manger: {
    body: 'Des repas avec protéines, fibres et légumes stabilisent l’énergie. Les produits très sucrés ou ultra-transformés donnent des pics puis des coups de barre.',
    how: ['Décide de ton repas avant d’avoir faim : la faim choisit toujours le plus rapide.', 'Une moitié d’assiette de légumes, un quart de protéines, un quart de féculents.', 'Garde des snacks simples (fruits, noix, yaourt) à portée.'],
    replace: ['Le fast-food du soir → un plat simple préparé en avance (pâtes, œufs, riz-légumes).', 'Le sucré de l’après-midi → un fruit + quelques noix.'],
    fail: 'Un écart n’est pas un échec : le repas suivant redevient normal. Évite le « tant pis, la journée est foutue ».',
    related: ['eau'],
  },
  preparer: {
    body: 'Chaque décision coûte de l’énergie. Décider la veille de tes 3 priorités et préparer tes affaires enlève la friction du matin.',
    how: ['Juste après le repas du soir : sac, tenue, 3 priorités sur un papier.', 'La première priorité = la chose la plus importante, à faire en premier.'],
    fail: 'Oublié ? Fais-le en 2 minutes le matin, avant le téléphone.',
    related: ['reveil', 'deepwork'],
  },
  reve: {
    body: 'Les grands projets avancent par petits blocs réguliers. 20 minutes chaque jour battent 5 heures une fois par mois, parce que ton cerveau reste « chargé » sur le projet.',
    how: ['Bloc fixe, avant les loisirs.', 'Termine chaque session en notant la toute prochaine action.', 'Montre ton avancée à quelqu’un chaque semaine.'],
    fail: 'Bloqué ? Fais la plus petite action possible : ouvrir le fichier, écrire une phrase.',
    related: ['creer', 'deepwork'],
  },
  creer: {
    body: 'Créer (dessiner, écrire, monter une vidéo, coder) met le cerveau en mode actif plutôt que consommateur. Le montrer à quelqu’un muscle la confiance.',
    how: ['Vise la quantité, pas la perfection, au début.', 'Toujours le même moment, matériel prêt.'],
    fail: 'Pas d’inspiration ? Copie un exercice ou un tuto. Faire débloque l’envie.',
    related: ['reve', 'curiosite'],
  },
  curiosite: {
    body: 'La nouveauté libère de la dopamine de façon saine et casse la routine qui fait trouver la vie plate.',
    how: ['Un nouveau lieu, un nouveau plat, une activité jamais faite, un sujet inconnu.', 'Pas besoin que ce soit grand : un nouveau chemin pour rentrer compte.'],
    fail: 'Pas le temps ? Écoute 10 min d’un sujet que tu ne connais pas.',
    related: ['lecture', 'creer'],
  },
  inconnu: {
    body: 'Le cerveau surestime le jugement des autres (on y pense beaucoup moins qu’on croit). Chaque interaction réussie fait baisser l’appréhension la fois suivante.',
    how: ['Commence petit : un compliment sincère, une question simple.', 'Pose des questions sur l’autre : les gens adorent parler d’eux.', 'Ne vise pas la conversation parfaite : vise d’avoir essayé.'],
    fail: 'Ça s’est mal passé ? C’est de l’information, pas un verdict sur toi.',
    related: ['inconfort', 'sincere'],
  },
  lecture: {
    body: 'Lire sur papier le soir remplace l’écran et aide à s’endormir. Quelques pages par jour, ça fait plusieurs livres par an.',
    how: ['Livre posé sur l’oreiller : tu tombes dessus en te couchant.', 'Choisis un livre qui te donne envie, pas celui que tu « devrais » lire.', 'Abandonne un livre qui t’ennuie : ça n’est pas un échec.'],
    fail: 'Pas lu ? Une seule page. L’habitude compte plus que le volume.',
    related: ['curiosite', 'journal'],
  },
  noporn: {
    body: 'Comme les réseaux, le porno déclenche des pics de dopamine très forts et faciles. Les envies viennent souvent de déclencheurs précis : ennui, stress, solitude, téléphone au lit tard.',
    how: ['Téléphone hors de la chambre la nuit : c’est le moment le plus risqué.', 'Active un bloqueur de contenu (Temps d’écran, filtres DNS).', 'Repère ton déclencheur principal et prépare une réponse à l’avance.', 'Une envie monte puis redescend en quelques minutes : surfe-la au lieu de lutter.'],
    replace: ['Envie le soir → douche, sortir de la chambre, appeler quelqu’un.', 'Ennui → sport court (pompes, marche), projet perso.', 'Stress → respiration, méditation, écrire.'],
    fail: 'Rechute ? Pas de honte, pas de « tout est foutu » : regarde le déclencheur et repars dès aujourd’hui. Les compteurs de jours qui tombent à zéro poussent à abandonner : ici, c’est la régularité qui compte.',
    related: ['froid', 'marche', 'meditation'],
  },
  notabac: {
    body: 'Le manque de nicotine est le plus fort les premiers jours, surtout entre le 3e et le 5e jour, puis il s’atténue. Une envie dure en général 15 à 20 minutes avant de redescendre. Il y a deux dépendances : la nicotine (physique) et le geste (moments, rituels).',
    how: ['Réduis par étapes : d’abord pas avant midi, puis pas avant 18h, puis zéro.', 'Repère tes cigarettes « rituelles » (café, pause, après manger) et change le rituel.', 'Les substituts nicotiniques (patchs, gommes) aident à gérer le manque physique : demande à ton pharmacien.', 'Annonce-le à tes proches et évite les situations où tout le monde fume les premières semaines.'],
    replace: ['Envie → 10 respirations lentes ou un grand verre d’eau.', 'La pause clope → une marche de 5 min ou des pompes.', 'Le geste en main → chewing-gum, cure-dent, balle anti-stress.', 'Après le repas → te brosser les dents tout de suite.'],
    fail: 'Une cigarette ne t’a pas fait rechuter : c’est la deuxième qui compte. Reprends tout de suite. La plupart des gens réussissent après plusieurs essais.',
    warn: 'Aide gratuite en Belgique : Tabacstop, 0800 111 00 (tabacologues, coaching gratuit), tabacstop.be.',
    related: ['marche', 'eau', 'pauses'],
  },
  gaming: {
    body: 'Les jeux sont faits pour qu’on ait toujours « une dernière partie ». Ce n’est pas mauvais en soi : le but est que ce soit toi qui décides.',
    how: ['Minuteur lancé au début de la session.', 'Joue après tes quêtes du jour, comme une récompense.', 'Console ou PC hors de la chambre si tu joues tard.'],
    replace: ['Le jeu par ennui → sport ou une activité avec des gens.', 'La compétition du jeu → un vrai défi physique (pompes, course).'],
    fail: 'Dépassé ? Ce n’est pas grave. Demain, minuteur dès le début et arrêt en fin de partie, pas au milieu d’une nouvelle.',
    related: ['seance', 'reve'],
  },
  nodrug: {
    body: 'Le cannabis et les autres drogues jouent sur le circuit de la récompense : le cerveau apprend à associer des moments (soirée, ennui, stress, potes) au produit, et l’envie revient surtout dans ces moments-là. À l’arrêt, sommeil agité, irritabilité et rêves intenses sont fréquents les premières semaines, puis ça se calme.',
    how: ['Repère tes moments de consommation (seul le soir ? avec qui ? pour dormir ? pour fuir le stress ?) : c’est là qu’il faut un plan.', 'Commence par les jours de semaine, puis élargis.', 'Ne garde pas de produit chez toi : la distance est ta meilleure alliée.', 'Prépare une phrase pour refuser sans te justifier.'],
    replace: ['Pour dormir → routine du soir : écrans coupés, étirements, lecture.', 'Contre le stress → sport, marche, respiration lente.', 'L’ennui du soir → un projet, un jeu avec des gens, un appel.', 'Le moment entre potes → proposer une activité (sport, ciné, foot).'],
    fail: 'Un écart ne remet pas tout à zéro. Note ce qui l’a déclenché et ajuste ton plan pour ce moment-là.',
    warn: 'Infor-Drogues & Addictions répond aux questions et accompagne, anonymement : 02 227 52 52. Si tu consommes beaucoup ou d’autres produits, parles-en à un médecin avant d’arrêter d’un coup.',
    related: ['marche', 'coucher', 'meditation'],
  },
  alcool: {
    body: 'L’alcool aide à s’endormir mais dégrade la qualité du sommeil et la récupération, et fait baisser le moral les jours suivants.',
    how: ['Décide avant de sortir combien tu bois (ou zéro).', 'Alterne avec de l’eau ou des softs.', 'Prépare ta réponse : « je conduis », « je m’entraîne demain ».'],
    replace: ['Le verre du soir → une boisson spéciale sans alcool (bière 0 %, kombucha).', 'Sortie bar → sport, ciné, activité.'],
    fail: 'Écart ? Bois de l’eau, dors, et reprends le lendemain sans culpabiliser.',
    warn: 'Si tu bois beaucoup tous les jours, ne t’arrête pas d’un coup sans en parler à un médecin : le sevrage brutal peut être dangereux.',
    related: ['eau', 'coucher'],
  },
  soleil: {
    body: 'La lumière du matin dans les yeux est le signal le plus fort pour caler ton horloge interne : plus d’énergie le matin, et sommeil plus facile le soir.',
    how: ['Dans les 30 min après le réveil, dehors ou à une fenêtre ouverte.', 'Même par temps gris, la lumière extérieure est bien plus forte qu’à l’intérieur.', 'Combine avec la marche ou le café dehors.'],
    fail: 'Impossible de sortir ? Le plus de lumière possible : rideaux ouverts, bureau près de la fenêtre.',
    related: ['marche', 'reveil'],
  },
  gratitude: {
    body: 'Le cerveau remarque naturellement le négatif (c’est un réflexe de survie). Noter ce qui va bien entraîne ton attention à voir aussi le reste.',
    how: ['Le soir au lit : 1 à 3 choses précises (pas « ma famille » mais « mon frère m’a fait rire au repas »).', 'Un carnet sur la table de nuit.'],
    fail: 'Rien de positif aujourd’hui ? Note une chose que tu as évitée ou une chose que tu as faite malgré tout.',
    related: ['journal', 'meditation'],
  },
  sincere: {
    body: 'Les relations se nourrissent de petits gestes réguliers plus que de grands moments. Exprimer sa reconnaissance renforce le lien des deux côtés.',
    how: ['Un message précis : « j’ai repensé à… », « merci pour… ».', 'Pense à quelqu’un que tu n’as pas contacté depuis longtemps.'],
    fail: 'Mal à l’aise ? Commence par un simple « je pensais à toi ».',
    related: ['gentil', 'famille'],
  },
  gentil: {
    body: 'Aider quelqu’un fait aussi du bien à celui qui aide : c’est un des moyens les plus fiables d’améliorer son humeur.',
    how: ['Petit et concret : tenir une porte, aider à porter, rendre un service sans qu’on le demande.', 'Sans attendre de retour.'],
    fail: 'Pas d’occasion ? Un message gentil compte aussi.',
    related: ['sincere'],
  },
  journal: {
    body: 'Écrire ce qu’on ressent aide à le digérer : mettre des mots sur une émotion la rend moins envahissante.',
    how: ['Juste avant de dormir, 3 lignes suffisent.', 'Questions : qu’est-ce qui s’est passé ? qu’est-ce que j’ai ressenti ? qu’est-ce que j’ai appris ?'],
    fail: 'Rien à dire ? Écris « rien à dire aujourd’hui ». L’habitude reste vivante.',
    related: ['gratitude', 'meditation'],
  },
  famille: {
    body: 'Le temps de qualité avec les proches protège contre le stress et la solitude. Sans écran, l’attention est vraiment là.',
    how: ['Repas sans téléphone sur la table.', 'Une activité simple : balade, jeu de société, cuisiner ensemble.'],
    fail: 'Pas possible cette fois ? Un appel ou un message vocal compte.',
    related: ['sincere', 'gentil'],
  },
};

/** Conseils personnalisés selon tes réponses. */
export function personalTips(key: string, p: Profile): string[] {
  const t: string[] = [];
  const a = p.answers || {};
  if (p.chrono === 'soir' && ['meditation', 'pompes', 'reveil', 'froid', 'soleil'].includes(key))
    t.push('Tu es plutôt du soir : garde cette quête courte le matin, et ne la rends pas plus dure tant que le réveil n’est pas stable.');
  if (p.busyDays.length && ['seance', 'course', 'deepwork', 'etudier', 'reve'].includes(key))
    t.push('Tes jours chargés ont été évités pour cette quête. Si ton emploi du temps change, modifie les jours dans Réglages.');
  if (p.weaknesses.includes('telephone') && ['lecture', 'coucher', 'deepwork', 'meditation', 'noporn'].includes(key))
    t.push('Le téléphone est ton point faible : pour cette quête, il doit être dans une autre pièce. C’est la règle qui fait tout.');
  if (p.weaknesses.includes('constance'))
    t.push('Tu as tendance à lâcher après un bon départ : le jour où tu n’as pas envie, fais la version minimum (2 minutes). Ne casse jamais deux jours de suite.');
  if (p.weaknesses.includes('stress') && ['meditation', 'pauses', 'marche', 'journal'].includes(key))
    t.push('Tu rumines souvent : cette quête est ton outil principal, garde-la même les jours où tu lâches le reste.');
  if (Number(a.confidence ?? 5) <= 4)
    t.push('Ta confiance de départ est basse, c’est normal. Chaque coche est une preuve : regarde ta série, pas ce qu’il reste à faire.');
  if (a.free === 'dehors' && ['marche', 'course', 'soleil'].includes(key))
    t.push('Tu passes ton temps libre dehors : relie cette quête à tes sorties.');
  if (Number(a.predict ?? 0) >= 3)
    t.push('Tes journées sont imprévisibles : accroche la quête à quelque chose qui arrive tous les jours (réveil, repas, douche) plutôt qu’à une heure.');
  return t.slice(0, 3);
}

export const RELATED: Record<string, string[]> = Object.fromEntries(Object.entries(GUIDES).map(([k, g]) => [k, g.related || []]));
