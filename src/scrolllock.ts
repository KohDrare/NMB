/* Fenêtres (guides, éditeurs…) sur iPhone : la page derrière ne doit jamais bouger.
   - quand une fenêtre est ouverte, on fige la page (et on la remet au même endroit à la fermeture)
   - on bloque les gestes qui ne font pas défiler la fenêtre elle-même
   - avec le clavier, la fenêtre se cale sur la zone visible et le champ actif reste en vue */

const OVERLAY = '.modal-back';
let locked = false, savedY = 0;

function lock() {
  if (locked) return; locked = true;
  savedY = scrollY;
  const b = document.body.style;
  b.position = 'fixed'; b.top = `-${savedY}px`; b.left = '0'; b.right = '0'; b.width = '100%'; b.overflow = 'hidden';
  document.documentElement.classList.add('modal-open');
}
function unlock() {
  if (!locked) return; locked = false;
  const b = document.body.style;
  b.position = ''; b.top = ''; b.left = ''; b.right = ''; b.width = ''; b.overflow = '';
  document.documentElement.classList.remove('modal-open');
  scrollTo(0, savedY);
}
const sync = () => (document.querySelector(OVERLAY) ? lock() : unlock());

/* Trouve le conteneur qui peut défiler sous le doigt (dans la fenêtre). */
function scroller(el: Element | null): HTMLElement | null {
  while (el && el !== document.body) {
    if (el instanceof HTMLElement) {
      const st = getComputedStyle(el);
      if (/(auto|scroll)/.test(st.overflowY) && el.scrollHeight > el.clientHeight + 1) return el;
      if (el.matches(OVERLAY)) return null;
    }
    el = el.parentElement;
  }
  return null;
}

let startY = 0, startX = 0;
function onTouchStart(e: TouchEvent) { startY = e.touches[0]?.clientY ?? 0; startX = e.touches[0]?.clientX ?? 0; }
/* un vrai carrousel horizontal (fait exprès) sous le doigt ? */
function hScroller(el: Element | null): boolean {
  while (el && el !== document.body) {
    if (el instanceof HTMLElement) {
      if (el.matches(OVERLAY)) return false;
      const st = getComputedStyle(el);
      if (/(auto|scroll)/.test(st.overflowX) && el.scrollWidth > el.clientWidth + 1) return true;
    }
    el = el.parentElement;
  }
  return false;
}
function onTouchMove(e: TouchEvent) {
  if (!locked) return;
  const t = e.target as Element;
  if (!t.closest?.(OVERLAY)) { e.preventDefault(); return; }
  // geste de gauche à droite dans une fenêtre : bloqué (sauf vrai carrousel)
  const dx = (e.touches[0]?.clientX ?? 0) - startX, dy0 = (e.touches[0]?.clientY ?? 0) - startY;
  if (Math.abs(dx) > Math.abs(dy0) && !hScroller(t)) { e.preventDefault(); return; }
  const sc = scroller(t);
  if (!sc) { e.preventDefault(); return; }
  // au bord haut / bas de la fenêtre : on empêche le geste de « passer » à la page
  const dy = (e.touches[0]?.clientY ?? 0) - startY;
  const atTop = sc.scrollTop <= 0, atBottom = sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 1;
  if ((atTop && dy > 0) || (atBottom && dy < 0)) e.preventDefault();
}

/* Clavier : on suit la zone réellement visible de l'écran. */
function viewport() {
  const vv = window.visualViewport; const r = document.documentElement.style;
  if (!vv) return;
  r.setProperty('--vvh', `${vv.height}px`);
  r.setProperty('--vvt', `${vv.offsetTop}px`);
}

export function initScrollLock() {
  new MutationObserver(sync).observe(document.body, { childList: true, subtree: true });
  addEventListener('touchstart', onTouchStart, { passive: true });
  addEventListener('touchmove', onTouchMove, { passive: false });
  window.visualViewport?.addEventListener('resize', viewport);
  window.visualViewport?.addEventListener('scroll', viewport);
  viewport();
  // le champ où l'on écrit reste visible au-dessus du clavier
  document.addEventListener('focusin', e => {
    const el = e.target as HTMLElement;
    if (!el.closest?.(OVERLAY) || !/INPUT|TEXTAREA|SELECT/.test(el.tagName)) return;
    setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 320);
  });
}
