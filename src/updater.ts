/* Mise à jour automatique : quand tu ouvres l'app ou reviens dessus, elle regarde s'il y a une
   nouvelle version en ligne. Si oui, elle se recharge (tes données restent, elles sont sauvegardées). */
declare const __BUILD_ID__: string;

let checking = false;
async function check() {
  if (checking || !navigator.onLine) return;
  checking = true;
  try {
    const r = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) return;
    const { v } = await r.json();
    if (v && v !== __BUILD_ID__) {
      // ne pas recharger en plein milieu d'une saisie
      const typing = document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName);
      if (typing) return;
      // une seule tentative par version (évite toute boucle si un vieux cache traîne)
      const key = 'nmb.update.tried';
      if (sessionStorage.getItem(key) === v) return;
      sessionStorage.setItem(key, v);
      const reg = await navigator.serviceWorker?.getRegistration();
      await reg?.update().catch(() => {});
      // une adresse propre à la version contourne le cache du navigateur pour la page
      const url = new URL(location.href); url.searchParams.set('v', v);
      location.replace(url.toString());
    }
  } catch { /* hors ligne */ } finally { checking = false; }
}

export function startUpdater() {
  if (location.protocol !== 'https:') return;
  if ('serviceWorker' in navigator) {
    addEventListener('load', () => navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {}));
  }
  addEventListener('load', () => setTimeout(check, 1500));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
  addEventListener('focus', check);
  setInterval(check, 15 * 60 * 1000);
}
