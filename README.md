# NMB — 66 jours pour level up

App d'habitudes gamifiée, inspirée de Solo Leveling : chaque habitude est une quête, chaque jour tenu fait monter ton niveau.
Gratuite. Sans compte, les données restent sur le téléphone (localStorage) ; avec un compte (Supabase), elles sont sauvegardées et synchronisées sur tous tes appareils. Installable comme une app (PWA).

## Lancer

```bash
npm install
npm run dev          # développement → http://localhost:5173
npm run build        # version PWA dans dist/ (à héberger : GitHub Pages, Netlify, Vercel…)
npm run build:single # un seul fichier HTML autonome dans dist-single/
```

Pour l'installer sur un téléphone : héberger `dist/` en HTTPS (ex. GitHub Pages), ouvrir le lien,
puis « Ajouter à l'écran d'accueil » (Safari → Partager / Chrome → menu).

## Ce qu'il y a dedans

- **Onboarding** « Système » : nom, emblème, pourquoi, choix des quêtes, durée de l'arc (21 / 30 / 66 / 90 j)
- **Quêtes** : rang de difficulté E→S (10 à 60 XP), attribut entraîné, jours de la semaine, type « fait/pas fait » ou quantité (pages, km, verres…)
- **XP, niveaux, rang de chasseur** (E → S), level-up animé, bonus +20 % pour une journée parfaite
- **Série** : un jour est « tenu » à partir de 70 % des quêtes ; possibilité de compléter hier / avant-hier
- **Carte de l'arc** : les 66 jours en grille, paliers (jours 7, 21, 33, 50, 66), détail de chaque jour
- **Fenêtre de statut** : 6 attributs (Force, Vitalité, Focus, Discipline, Sagesse, Confiance) + radar, classe qui évolue selon ce que tu fais (« Moine inflexible », « Sage lucide »…)
- **Stats humaines** : phrases générées à partir de tes données (meilleur jour, quête la plus solide, celle qui coince, tendance, totaux réels)
- **18 succès cachés**, note du jour (humeur + phrase), 5 thèmes, export / import JSON
- **Questionnaire en 6 modules façon NMB** (`src/lib/quiz.ts`) : FOCUS · CORPS · OBJECTIFS · REPOS · CLASSE · RYTHME, questions adaptatives, classe attribuée
- **Programme progressif** (`src/lib/program.ts`) : 8 à 15 quêtes selon le profil, 2-4 au départ, une nouvelle tous les ~5 jours, renforcement après ≥ 10 jours, moment conseillé par quête, raison de chaque choix (fiche joueur)
- **LE CODE** (`src/lib/code.ts`, onglet Code) : guide des maîtres (Luffy, Goku, Onizuka, le Sage du présent), paroles, « qu’est-ce qui se passe ? », 23 réflexes, Jedi vs Sith, rituel, boussole — aucune quête ni XP
- **Comprendre** (`src/components/Understand.tsx`) : carte des liens entre objectifs (racines → fondations → résultats) et guide de l’addiction (mécanisme, autotest, comment en sortir, aide en Belgique)
- **Agenda** : calendrier, objectifs (catalogue + quêtes liées), rappels, import du Calendrier Apple en .ics (`src/lib/icsimport.ts`)
- **Guides de quête** (`src/lib/tips.ts`) accessibles partout (📖) et **mise au point adaptative** (`src/lib/adapt.ts`)

## Structure

```
src/lib/game.ts      règles du jeu (XP, niveaux, stats, succès, messages du Système)
src/lib/store.ts     état + sauvegarde locale + thèmes
src/screens/         Onboarding, Today (quêtes), ArcMap, Status, Settings
src/components/      UI (panneaux, badges de rang, anneaux, modals), éditeur de quête
```

## Comptes (sauvegarde en ligne)
1. Crée un projet Supabase, puis colle `supabase/setup.sql` dans le SQL Editor et lance-le.
2. Dans GitHub → Settings → Secrets and variables → Actions → onglet **Variables**, ajoute `SUPABASE_URL` et `SUPABASE_KEY` (la clé *publishable*).
3. Relance le déploiement (onglet Actions → Run workflow, ou un nouveau commit).
Sans ces variables, l'app marche comme avant, 100 % locale.
