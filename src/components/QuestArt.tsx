import type { ReactNode } from 'react';
import type { Quest, StatKey } from '../lib/types';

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

const INK = '#0b0d14';

export function QuestArt({ q, color }: { q: Quest; color: string }) {
  const scene = guess(q);
  const id = `qa-${q.id}`;
  return (
    <svg className="q-art" viewBox="0 0 200 120" preserveAspectRatio="xMaxYMid slice" aria-hidden>
      <defs>
        {/* trame manga */}
        <pattern id={`${id}-dots`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
          <circle cx="2.5" cy="2.5" r="1.05" fill={color} />
        </pattern>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity=".55" />
          <stop offset="1" stopColor={color} stopOpacity=".08" />
        </linearGradient>
        <radialGradient id={`${id}-sun`}>
          <stop offset="0" stopColor="#fff" stopOpacity=".95" />
          <stop offset=".55" stopColor={color} stopOpacity=".9" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="200" height="120" fill={`url(#${id}-sky)`} />
      <rect width="200" height="120" fill={`url(#${id}-dots)`} opacity=".22" />
      {SCENES[scene](id, color)}
    </svg>
  );
}

/* lignes de vitesse en éventail depuis un point */
const burst = (cx: number, cy: number, n: number, r0: number, r1: number, stroke: string, op = .5) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + (i % 2) * .05, w = i % 3 === 0 ? 1.6 : .8;
    return <line key={i} x1={cx + Math.cos(a) * r0} y1={cy + Math.sin(a) * r0} x2={cx + Math.cos(a) * r1} y2={cy + Math.sin(a) * r1} stroke={stroke} strokeWidth={w} opacity={op} />;
  });

const petals = (pts: [number, number, number][], fill: string) =>
  pts.map(([x, y, r], i) => <ellipse key={i} cx={x} cy={y} rx={2.6} ry={1.4} transform={`rotate(${r} ${x} ${y})`} fill={fill} opacity=".85" />);

const SCENES: Record<Scene, (id: string, c: string) => ReactNode> = {
  /* poing / effort : explosion de lignes de vitesse, montagne, soleil */
  combat: (id, c) => <>
    {burst(150, 52, 36, 18, 140, '#fff', .35)}
    <circle cx="150" cy="52" r="22" fill={`url(#${id}-sun)`} />
    <path d="M95 120 L135 66 L150 82 L168 58 L200 98 L200 120 Z" fill={INK} />
    <path d="M135 66 L141 74 L134 76 Z M168 58 L175 68 L166 70 Z" fill="#fff" opacity=".8" />
    {/* poing levé */}
    <path d="M176 120 L176 96 Q175 86 182 84 L192 84 Q199 85 198 93 L197 102 L193 120 Z" fill={INK} />
    <path d="M179 88 h16 M179 92 h16" stroke={c} strokeWidth="1" opacity=".7" />
  </>,
  /* course : horizon, route qui file, soleil, lignes horizontales */
  run: (id, c) => <>
    <circle cx="160" cy="58" r="26" fill={`url(#${id}-sun)`} />
    {Array.from({ length: 9 }, (_, i) => <line key={i} x1={70 + i * 9} y1={30 + i * 7} x2="200" y2={30 + i * 7} stroke="#fff" strokeWidth=".7" opacity={.18 + i * .03} />)}
    <path d="M60 120 L200 120 L200 84 Q150 76 60 92 Z" fill={INK} />
    <path d="M150 120 L166 86 L170 86 L176 120 Z" fill={c} opacity=".55" />
    <path d="M164 104 l3 -6 M167 112 l3 -7" stroke="#fff" strokeWidth="1.2" opacity=".8" />
    {/* coureur */}
    <g fill={INK}><circle cx="131" cy="64" r="4" /><path d="M129 69 L136 69 L140 80 L147 86 L145 89 L136 83 L131 92 L126 90 L131 80 L124 76 L127 72 Z" /></g>
  </>,
  /* eau : la grande vague */
  water: (_id, c) => <>
    <path d="M70 120 Q90 70 140 58 Q186 50 196 84 Q186 72 170 76 Q186 80 182 96 Q170 84 156 92 L200 120 Z" fill={INK} />
    <path d="M140 58 Q186 50 196 84 Q186 72 170 76 Q186 80 182 96" fill="none" stroke="#fff" strokeWidth="2" opacity=".9" />
    {[[150, 62], [162, 60], [174, 64], [186, 72], [192, 80]].map(([x, y], i) => <circle key={i} cx={x} cy={y - 4} r="2.2" fill="#fff" opacity=".9" />)}
    <path d="M60 110 Q90 100 120 108 T200 106" fill="none" stroke={c} strokeWidth="1.5" opacity=".7" />
    {[[110, 40], [124, 30], [96, 52]].map(([x, y], i) => <path key={i} d={`M${x} ${y} q3 -6 6 0 q-3 4 -6 0`} fill={c} opacity=".8" />)}
  </>,
  /* zen : torii, soleil levant, pétales */
  zen: (id, c) => <>
    <circle cx="150" cy="64" r="30" fill={`url(#${id}-sun)`} />
    <g fill={INK}>
      <rect x="114" y="46" width="76" height="6" rx="2" /><path d="M108 44 Q152 36 196 44 L196 47 Q152 40 108 47 Z" />
      <rect x="120" y="58" width="64" height="4" />
      <rect x="126" y="50" width="6" height="70" /><rect x="172" y="50" width="6" height="70" />
    </g>
    <rect x="60" y="112" width="140" height="8" fill={INK} />
    {petals([[96, 30, 20], [108, 70, 70], [84, 88, 120], [194, 26, 40], [100, 104, 10]], c)}
  </>,
  /* nuit : lune, ville, étoiles */
  night: (_id, c) => <>
    <circle cx="160" cy="36" r="17" fill="#fff" opacity=".92" />
    <circle cx="167" cy="31" r="15" fill={c} opacity=".55" />
    {[[100, 20], [118, 44], [190, 66], [132, 18], [86, 50], [196, 14]].map(([x, y], i) => <path key={i} d={`M${x} ${y - 3} L${x + .8} ${y} L${x} ${y + 3} L${x - .8} ${y} Z M${x - 3} ${y} L${x} ${y - .8} L${x + 3} ${y} L${x} ${y + .8} Z`} fill="#fff" opacity=".8" />)}
    <g fill={INK}>
      <path d="M70 120 V96 H84 V86 H96 V100 H106 V74 H122 V92 H130 V80 H146 V98 H156 V70 H170 V90 H180 V82 H200 V120 Z" />
    </g>
    {[[110, 80], [114, 86], [160, 76], [164, 84], [136, 86], [186, 90], [90, 92]].map(([x, y], i) => <rect key={i} x={x} y={y} width="2.5" height="3" fill={c} opacity=".9" />)}
  </>,
  /* étude : pile de livres, lampe, étincelles */
  study: (id, c) => <>
    <circle cx="164" cy="44" r="30" fill={`url(#${id}-sun)`} opacity=".8" />
    {burst(164, 44, 20, 30, 70, '#fff', .25)}
    <g fill={INK}>
      <rect x="112" y="100" width="70" height="12" rx="1.5" /><rect x="118" y="88" width="60" height="12" rx="1.5" /><rect x="110" y="76" width="64" height="12" rx="1.5" />
      <rect x="100" y="112" width="100" height="8" />
      {/* lampe */}
      <path d="M186 112 V70 L176 56" stroke={INK} strokeWidth="3" fill="none" /><path d="M164 48 L184 52 L176 64 Z" />
    </g>
    <path d="M114 82 h56 M122 94 h52 M116 106 h62" stroke={c} strokeWidth="1.4" opacity=".8" />
    <path d="M168 62 L150 100" stroke={c} strokeWidth="14" opacity=".18" />
    {[[132, 56], [146, 40], [120, 64]].map(([x, y], i) => <path key={i} d={`M${x} ${y - 4} L${x + 1} ${y} L${x} ${y + 4} L${x - 1} ${y} Z M${x - 4} ${y} L${x} ${y - 1} L${x + 4} ${y} L${x} ${y + 1} Z`} fill="#fff" />)}
  </>,
  /* lien : cerisier en fleurs, pétales */
  bond: (id, c) => <>
    <circle cx="170" cy="40" r="22" fill={`url(#${id}-sun)`} opacity=".7" />
    <path d="M150 120 Q152 96 146 84 Q140 74 128 70 M146 84 Q156 72 168 70 M150 100 Q164 92 176 94" stroke={INK} strokeWidth="5" fill="none" strokeLinecap="round" />
    {[[126, 64, 14], [140, 56, 16], [158, 58, 14], [172, 66, 13], [180, 88, 12], [118, 78, 10], [164, 46, 11]].map(([x, y, r], i) =>
      <circle key={i} cx={x} cy={y} r={r} fill={c} opacity={.45 + (i % 3) * .12} />)}
    {petals([[100, 40, 30], [110, 96, 80], [94, 70, 140], [196, 110, 20], [120, 110, 60], [190, 30, 100]], '#fff')}
    <rect x="60" y="114" width="140" height="6" fill={INK} />
  </>,
  /* aube : soleil levant à rayons, mont Fuji */
  dawn: (id, c) => <>
    {Array.from({ length: 16 }, (_, i) => { const a = Math.PI + (i / 15) * Math.PI; return <path key={i} d={`M150 92 L${150 + Math.cos(a - .07) * 150} ${92 + Math.sin(a - .07) * 150} L${150 + Math.cos(a + .07) * 150} ${92 + Math.sin(a + .07) * 150} Z`} fill="#fff" opacity={i % 2 ? .0 : .16} />; })}
    <circle cx="150" cy="92" r="30" fill={`url(#${id}-sun)`} />
    <path d="M70 120 L128 70 Q150 62 172 70 L200 92 L200 120 Z" fill={INK} />
    <path d="M128 70 Q150 62 172 70 L164 78 L156 72 L148 80 L140 72 L134 78 Z" fill="#fff" opacity=".9" />
    <path d="M60 112 Q100 104 140 112 T200 110" fill="none" stroke={c} strokeWidth="1.2" opacity=".6" />
  </>,
};
