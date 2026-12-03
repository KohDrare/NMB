/* =====================================================================
   Icônes du thème Cahier : petits dessins au crayon, un par type de quête.
   Traits simples (viewBox 48), passés dans un filtre qui fait trembler la ligne
   comme un vrai crayon, avec un second passage plus léger à côté.
   ===================================================================== */

const S: Record<string, string> = {
  // réveil : réveil à cloches
  reveil: '<circle cx="24" cy="27" r="13"/><path d="M24 20v7l5 3"/><path d="M9 14l6-5M39 14l-6-5"/><path d="M15 39l-3 4M33 39l3 4"/>',
  // se coucher : lune + z
  coucher: '<path d="M30 9a14 14 0 1 0 9 24 12 12 0 0 1-9-24z"/><path d="M33 11h6l-6 7h6"/>',
  // courir : bonhomme qui court
  course: '<circle cx="29" cy="9" r="4"/><path d="M27 15l-4 12 7 6 1 10"/><path d="M23 27l-8 3-4 7"/><path d="M26 18l-8 2-4 6M27 17l6 6 7-1"/>',
  // créer : ampoule
  creer: '<path d="M17 25a10 10 0 1 1 14 0c-2 2-3 4-3 7h-8c0-3-1-5-3-7z"/><path d="M20 36h8M21 40h6"/><path d="M24 5v-2M10 12l-2-2M38 12l2-2"/>',
  // curiosité : loupe
  curiosite: '<circle cx="20" cy="20" r="11"/><path d="M28 28l12 12"/><path d="M15 17a6 6 0 0 1 5-4"/>',
  // deep work : ordinateur
  deepwork: '<rect x="9" y="11" width="30" height="20" rx="2"/><path d="M5 37h38l-3-6H8z"/><path d="M15 18h12M15 23h8"/>',
  // boire de l'eau : verre + goutte
  eau: '<path d="M13 10h22l-3 31H16z"/><path d="M15 22c4 2 14 2 18 0"/><path d="M24 27c-2 3-3 4-3 6a3 3 0 0 0 6 0c0-2-1-3-3-6z"/>',
  // écran : téléphone barré
  ecran: '<rect x="15" y="6" width="18" height="36" rx="3"/><path d="M22 37h4"/><path d="M8 40L40 8"/>',
  // étudier : chapeau de diplômé
  etudier: '<path d="M4 19l20-9 20 9-20 9z"/><path d="M12 23v9c4 4 20 4 24 0v-9"/><path d="M44 19v11"/>',
  // famille : maison + cœur
  famille: '<path d="M7 23L24 9l17 14"/><path d="M11 20v20h26V20"/><path d="M24 35c-6-4-8-7-6-10s5-1 6 1c1-2 4-4 6-1s0 6-6 10z"/>',
  // froid : flocon
  froid: '<path d="M24 5v38M7.5 14.5l33 19M7.5 33.5l33-19"/><path d="M19 8l5 5 5-5M19 40l5-5 5 5"/>',
  // jeux vidéo : manette
  gaming: '<path d="M14 16h20a9 9 0 0 1 8 13l-3 6a4 4 0 0 1-7 0l-2-4H18l-2 4a4 4 0 0 1-7 0l-3-6a9 9 0 0 1 8-13z"/><path d="M14 22v6M11 25h6"/><circle cx="32" cy="23" r="1.2"/><circle cx="35" cy="27" r="1.2"/>',
  // gentil : sourire
  gentil: '<circle cx="24" cy="24" r="17"/><path d="M17 28c3 5 11 5 14 0"/><path d="M18 19v2M30 19v2"/>',
  // gratitude : fleur
  gratitude: '<circle cx="24" cy="15" r="3"/><path d="M24 12c-3-5 3-8 3-3M27 14c5-2 6 4 1 4M26 18c2 5-4 6-3 1M22 18c-4 3-7-2-2-4M21 13c-4-4 1-7 3-3"/><path d="M24 20v23M24 35c-5 0-8-3-9-7 5 0 8 3 9 7zM24 39c4-1 7-3 8-7-4 0-7 3-8 7z"/>',
  // sortir de sa zone : montagne + drapeau
  inconfort: '<path d="M3 41l14-22 7 10 6-8 15 20z"/><path d="M30 21V7l8 3-8 3"/>',
  // parler à un inconnu : bulle
  inconnu: '<path d="M8 10h32a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H22l-9 8v-8H8a3 3 0 0 1-3-3V13a3 3 0 0 1 3-3z"/><path d="M14 19h20M14 25h12"/>',
  // journal : carnet + crayon
  journal: '<rect x="8" y="6" width="25" height="36" rx="2"/><path d="M13 6v36M18 15h10M18 21h10M18 27h6"/><path d="M42 12l-8 22-2 6 4-5 8-21z"/>',
  // lire : livre ouvert
  lecture: '<path d="M24 13c-5-4-13-4-19-2v27c6-2 14-2 19 2 5-4 13-4 19-2V11c-6-2-14-2-19 2z"/><path d="M24 13v27"/><path d="M10 18c3-1 7-1 9 0M10 24c3-1 7-1 9 0M29 18c3-1 7-1 9 0M29 24c3-1 7-1 9 0"/>',
  // manger sain : pomme
  manger: '<path d="M24 15c-4-3-14-3-15 8s7 20 15 18c8 2 16-7 15-18s-11-11-15-8z"/><path d="M24 15c0-4 1-7 4-9"/><path d="M26 10c3-3 7-3 9-1-3 3-6 3-9 1z"/>',
  // marcher : empreintes
  marche: '<path d="M14 10c3 0 5 4 5 9s-2 8-5 8-4-3-4-8 1-9 4-9z"/><path d="M11 31h6M12 35h4"/><path d="M33 16c3 0 4 4 4 9s-1 8-4 8-5-3-5-8 2-9 5-9z"/><path d="M31 37h6M32 41h4"/>',
  // méditer : bonhomme assis
  meditation: '<circle cx="24" cy="10" r="4.5"/><path d="M24 16v12"/><path d="M24 20l-9 7 5 3M24 20l9 7-5 3"/><path d="M8 37c5-6 27-6 32 0-6 3-26 3-32 0z"/>',
  // mobilité : bonhomme qui s'étire
  mobilite: '<circle cx="24" cy="8" r="4"/><path d="M24 13v15"/><path d="M24 17L12 6M24 17l12-11"/><path d="M24 28l-8 14M24 28l8 14"/>',
  // pas de drogue : gélule barrée
  nodrug: '<path d="M14 34a7 7 0 0 1 0-10l10-10a7 7 0 0 1 10 10L24 34a7 7 0 0 1-10 0z"/><path d="M19 19l10 10"/><path d="M8 40L40 8"/>',
  // pas de porno : œil barré
  noporn: '<path d="M4 24c6-9 13-13 20-13s14 4 20 13c-6 9-13 13-20 13S10 33 4 24z"/><circle cx="24" cy="24" r="6"/><path d="M8 40L40 8"/>',
  // pas de tabac : cigarette barrée
  notabac: '<rect x="5" y="25" width="32" height="7" rx="1"/><path d="M29 25v7"/><path d="M41 23c0-4-4-4-4-8s3-4 3-7"/><path d="M8 42L40 10"/>',
  // pauses : tasse
  pauses: '<path d="M10 18h24v12a10 10 0 0 1-10 10h-4a10 10 0 0 1-10-10z"/><path d="M34 21h3a5 5 0 0 1 0 10h-3"/><path d="M17 7c-2 3 2 4 0 7M24 6c-2 3 2 4 0 7"/>',
  // pompes : haltère
  pompes: '<path d="M14 24h20"/><rect x="7" y="15" width="7" height="18" rx="2"/><rect x="34" y="15" width="7" height="18" rx="2"/><path d="M4 20v8M44 20v8"/>',
  // préparer sa journée : liste cochée
  preparer: '<rect x="9" y="6" width="30" height="36" rx="2"/><path d="M14 15l2 2 4-4M14 24l2 2 4-4M14 33l2 2 4-4"/><path d="M24 16h10M24 25h10M24 34h6"/>',
  // rêve / vision : nuage + étoile
  reve: '<path d="M13 34a8 8 0 0 1 1-16 11 11 0 0 1 21 2 7 7 0 0 1 1 14z"/><path d="M38 6l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/>',
  // séance : kettlebell
  seance: '<path d="M16 21v-4a8 8 0 0 1 16 0v4"/><path d="M13 21h22c4 3 6 8 4 13-2 5-7 7-15 7s-13-2-15-7c-2-5 0-10 4-13z"/><path d="M19 31h10"/>',
  // sincère : main ouverte
  sincere: '<path d="M16 42c-5-3-8-9-8-14v-6a2.5 2.5 0 0 1 5 0v5V11a2.5 2.5 0 0 1 5 0v13V8a2.5 2.5 0 0 1 5 0v16V10a2.5 2.5 0 0 1 5 0v16-9a2.5 2.5 0 0 1 5 0v13c0 7-4 12-9 13z"/>',
  // soleil
  soleil: '<circle cx="24" cy="24" r="8"/><path d="M24 4v6M24 38v6M4 24h6M38 24h6M10 10l4 4M34 34l4 4M10 38l4-4M34 14l4-4"/>',
  // alcool : verre de vin barré
  alcool: '<path d="M15 6h18c0 10-3 16-9 16s-9-6-9-16z"/><path d="M24 22v15M17 42h14"/><path d="M15 13h18"/><path d="M8 40L40 8"/>',
};

const INK = '#1d1f24';
const cache = new Map<string, string>();

/** URL (data:) du dessin au crayon pour un type de quête. */
export function sketchUrl(key: string): string | undefined {
  const body = S[key];
  if (!body) return undefined;
  let u = cache.get(key);
  if (!u) {
    const seed = [...key].reduce((a, c) => a + c.charCodeAt(0), 0) % 50;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 56 56" fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">`
      + `<defs><filter id="p" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="${seed}"/><feDisplacementMap in="SourceGraphic" scale="1.6"/></filter>`
      + `<filter id="q" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".12" numOctaves="2" seed="${seed + 9}"/><feDisplacementMap in="SourceGraphic" scale="2.2"/></filter></defs>`
      + `<g filter="url(#q)" stroke-width="1.1" opacity=".35" transform="translate(.8 -.6) rotate(.8 24 24)">${body}</g>`
      + `<g filter="url(#p)" stroke-width="2.3">${body}</g></svg>`;
    u = 'data:image/svg+xml,' + encodeURIComponent(svg);
    cache.set(key, u);
  }
  return u;
}

/* Thème Épure : les mêmes dessins en version plate et nette, à la couleur de l'attribut */
const flatCache = new Map<string, string>();
export function flatUrl(key: string, color: string): string | undefined {
  const body = S[key];
  if (!body) return undefined;
  const id = key + color;
  let u = flatCache.get(id);
  if (!u) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 52 52" fill="none" stroke="${color}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
    u = 'data:image/svg+xml,' + encodeURIComponent(svg);
    flatCache.set(id, u);
  }
  return u;
}
