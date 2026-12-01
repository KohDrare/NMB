/* NMB · Liquid Glass : effets qui demandent un peu de JavaScript.
   - classe `glass` sur <html> (le style ne s'applique que là : on pourra choisir Pixel / Liquid Glass)
   - vraie lentille (réfraction sur les bords) sur Chrome / Edge / Android via un filtre SVG
   - lueur intérieure qui suit le doigt
   - barre du haut compacte + barre d'onglets qui se réduit quand on fait défiler */

const GLASS_SEL = '.tabbar-pill, .btn, .chip, .seg, .day-tabs, .icon-btn, .g-btn, .pill, .whyc-nav button, .q-step button, .mh-btn, .tune-banner';

function lensMap(): string {
  // Carte de déplacement : neutre (128) au centre, rampe sur les bords → le verre « tord » le fond au bord, comme une lentille
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N;
  const ctx = c.getContext('2d')!; const img = ctx.createImageData(N, N);
  const edge = 0.22;
  const ramp = (t: number) => { // t de 0 à 1 dans la largeur
    if (t < edge) { const k = 1 - t / edge; return k * k; }
    if (t > 1 - edge) { const k = (t - (1 - edge)) / edge; return -k * k; }
    return 0;
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4;
    img.data[i] = 128 + 127 * ramp(x / (N - 1));
    img.data[i + 1] = 128 + 127 * ramp(y / (N - 1));
    img.data[i + 2] = 128; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL();
}

function injectLens() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true');
  svg.style.position = 'absolute';
  svg.innerHTML = `<filter id="lg-lens" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feImage href="${lensMap()}" x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="map"/>
      <feDisplacementMap in="SourceGraphic" in2="map" scale="38" xChannelSelector="R" yChannelSelector="G"/>
    </filter>`;
  document.body.appendChild(svg);
}

export function initGlass() {
  const root = document.documentElement;
  root.classList.add('glass');

  // La lentille SVG dans backdrop-filter ne marche que sur les navigateurs Chromium (pas Safari / iPhone)
  const brands: { brand: string }[] = (navigator as any).userAgentData?.brands || [];
  const chromium = brands.some(b => /Chromium|Google Chrome|Microsoft Edge/.test(b.brand));
  const reduce = matchMedia('(prefers-reduced-transparency: reduce)').matches;
  if (chromium && !reduce) { injectLens(); root.classList.add('lens'); }

  // Lueur intérieure : part du doigt
  const glow = (e: PointerEvent) => {
    const el = (e.target as Element | null)?.closest?.(GLASS_SEL) as HTMLElement | null;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
    el.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
  };
  addEventListener('pointerdown', glow, { passive: true });
  addEventListener('pointermove', glow, { passive: true });

  // Défilement : titre compact en haut, barre d'onglets réduite en descendant
  let last = scrollY, ticking = false;
  const onScroll = () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      const y = scrollY;
      root.classList.toggle('scrolled', y > 56);
      if (y > 140 && y > last + 6) root.classList.add('tb-min');
      else if (y < last - 6 || y < 140) root.classList.remove('tb-min');
      last = y; ticking = false;
    });
  };
  addEventListener('scroll', onScroll, { passive: true });
}
