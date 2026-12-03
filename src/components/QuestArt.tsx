import type React from 'react';
import type { Quest, StatKey } from '../lib/types';
import { flatUrl, sketchUrl } from '../lib/sketchIcons';
import { STATS } from '../lib/game';

/* style d'interface courant (réglé par App à chaque rendu) : le thème Cahier remplace les icônes par des dessins au crayon */
let UI = '';
/* couleurs plus franches pour les icônes plates sur fond blanc (thème Épure) */
const EP: Record<string, string> = { force: '#f0464b', vitalite: '#22a86d', focus: '#2f80ed', discipline: '#8b5cf6', sagesse: '#e89a12', confiance: '#f26b1d' };
export const setArtUi = (u: string) => { UI = u; };

/* =====================================================================
   Petites illustrations façon manga pour les cartes de quêtes :
   trames (points), lignes de vitesse, silhouettes à l'encre.
   Une scène par type de quête, dessinée en SVG (aucune image à charger).
   ===================================================================== */

type Scene = 'combat' | 'run' | 'water' | 'zen' | 'night' | 'study' | 'bond' | 'dawn';

const BY_KEY: Record<string, Scene> = {
  pompes: 'combat', seance: 'combat', inconfort: 'combat',
  marche: 'run', course: 'run', mobilite: 'run',
  eau: 'water', froid: 'water',
  meditation: 'zen', pauses: 'zen', gratitude: 'zen',
  coucher: 'night', ecran: 'night', gaming: 'night', noporn: 'night',
  deepwork: 'study', etudier: 'study', lecture: 'study', curiosite: 'study', journal: 'study', creer: 'study', preparer: 'study', reve: 'study',
  sincere: 'bond', gentil: 'bond', famille: 'bond', inconnu: 'bond',
  reveil: 'dawn', soleil: 'dawn', manger: 'dawn', notabac: 'dawn', alcool: 'dawn', nodrug: 'dawn',
};
const BY_STAT: Record<StatKey, Scene> = { force: 'combat', vitalite: 'dawn', focus: 'study', discipline: 'zen', sagesse: 'night', confiance: 'bond' };

/* Devine la scène aussi pour les quêtes créées à la main, d'après leur nom. */
function guess(q: Quest): Scene {
  if (q.libKey && BY_KEY[q.libKey]) return BY_KEY[q.libKey];
  const n = q.name.toLowerCase();
  const rules: [RegExp, Scene][] = [
    [/pompe|abdo|muscu|salle|gainage|traction|squat|boxe|combat/, 'combat'],
    [/cour|march|pas |vélo|velo|sport|étire|etire|yoga|mobil/, 'run'],
    [/eau|boire|douche|froid|nag/, 'water'],
    [/médit|medit|respir|calme|gratitude|pause/, 'zen'],
    [/dorm|couch|nuit|écran|ecran|téléphone|telephone|jeu/, 'night'],
    [/lire|lecture|livre|étud|etud|cours|travail|code|écri|ecri|journal|révis|revis|néerl|neerl|math/, 'study'],
    [/famille|ami|appel|maman|papa|frère|frere|gentil/, 'bond'],
    [/réveil|reveil|soleil|matin|manger|repas|tabac|vape|alcool/, 'dawn'],
  ];
  for (const [re, s] of rules) if (re.test(n)) return s;
  return BY_STAT[q.stat] || 'dawn';
}

/* icônes illustrées (style Apple), une par quête du catalogue */
const ICONS = import.meta.glob('../quest-icons/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const BY_SCENE_KEY: Record<Scene, string> = { combat: 'pompes', run: 'course', water: 'eau', zen: 'meditation', night: 'coucher', study: 'etudier', bond: 'famille', dawn: 'reveil' };
const STAT_KEY: Record<StatKey, string> = { force: 'seance', vitalite: 'eau', focus: 'deepwork', discipline: 'preparer', sagesse: 'lecture', confiance: 'inconfort' };

/* mêmes icônes en version néon coucher de soleil, pour le style Vice */
const VICE_ICONS = import.meta.glob('../quest-icons-vice/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

/* icônes en verre (style Apple, fond transparent) pour Liquid Glass et Épure */
const GLASS_ICONS = import.meta.glob('../quest-icons-glass/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const GLASS_ALIAS: Record<string, string> = { gratitude: 'coeur', marche: 'coeur' };
const glassIcon = (k: string) => GLASS_ICONS[`../quest-icons-glass/${GLASS_ALIAS[k] || k}.webp`];

/* icônes pixel 4 tons pour le thème Game Boy */
const GB_ICONS = import.meta.glob('../quest-icons-gb/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

const VICE_SET = new Set(Object.values(VICE_ICONS));

/** Icône Vice (tuile de carte du jeu) d'une quête, si elle existe. */
export function viceBlip(q: Quest): string | undefined { const u = questIcon(q, true); return u && VICE_SET.has(u) ? u : undefined; }

export function questIcon(q: Quest, vice = false): string | undefined {
  const k = q.libKey && ICONS[`../quest-icons/${q.libKey}.webp`] ? q.libKey : (() => { const g = guess(q); return g === BY_STAT[q.stat] && !q.libKey ? STAT_KEY[q.stat] : BY_SCENE_KEY[g]; })();
  if (UI === 'gameboy') { const gb = GB_ICONS[`../quest-icons-gb/${k}.png`]; if (gb) return gb; }
  if (UI === 'cahier') { const sk = sketchUrl(k); if (sk) return sk; }
  if (UI === 'glass' || UI === 'epure') { const gl = glassIcon(k); if (gl) return gl; }
  if (UI === 'epure') { const fl = flatUrl(k, EP[q.stat] || STATS[q.stat]?.color || '#5b5ff0'); if (fl) return fl; }
  return (vice && VICE_ICONS[`../quest-icons-vice/${k}.webp`]) || ICONS[`../quest-icons/${k}.webp`];
}

export function QuestArt({ q, onClick, vice }: { q: Quest; onClick?: (e: React.MouseEvent) => void; vice?: boolean }) {
  const src = questIcon(q, vice);
  if (!src) return null;
  // Vice : tuile façon icône de carte de jeu, remplie de la couleur de l'attribut
  if (vice && VICE_SET.has(src)) return (
    <button className="q-ill q-blip" onClick={onClick} aria-label="Guide de la quête"
      style={{ WebkitMaskImage: `url(${src})`, maskImage: `url(${src})`, backgroundImage: `url(${src})` }} />
  );
  return (
    <button className="q-ill" onClick={onClick} aria-label="Guide de la quête">
      <img src={src} alt="" draggable={false} />
    </button>
  );
}
