/* Musique de fond (style Vice) : les morceaux sont choisis depuis le téléphone
   et gardés uniquement sur cet appareil (IndexedDB). Rien n'est envoyé en ligne. */

export type Track = { id: string; name: string; blob: Blob };

const DB = 'nmb-music', STORE = 'tracks';
function db(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await db();
  return new Promise((res, rej) => {
    const q = fn(d.transaction(STORE, mode).objectStore(STORE));
    q.onsuccess = () => res(q.result);
    q.onerror = () => rej(q.error);
  });
}

export const listTracks = () => tx<Track[]>('readonly', s => s.getAll() as IDBRequest<Track[]>).catch(() => [] as Track[]);
export const removeTrack = (id: string) => tx('readwrite', s => s.delete(id));
export async function addTracks(files: FileList | File[]) {
  for (const f of Array.from(files).slice(0, 8)) {
    const name = f.name.replace(/\.[a-z0-9]+$/i, '').replace(/^[0-9a-f]{8}[-_ ]/i, '').replace(/[-_]+/g, ' ').replace(/\s*\((official|lyrics?|audio|video)[^)]*\)/ig, '').trim();
    await tx('readwrite', s => s.put({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, name, blob: f }));
  }
}

/* ---- Lecteur unique pour toute l'app ----
   Deux lecteurs qui se passent le relais : à la fin d'un morceau, le suivant monte
   pendant que l'autre descend (fondu enchaîné). */
const FADE = 4;                       // secondes de fondu entre deux morceaux
let players: HTMLAudioElement[] = [];
let cur = 0;                          // lecteur actif (0 ou 1)
let urls: string[] = ['', ''];
let queue: Track[] = [];
let idx = 0;
let wanted = false;
let fading = 0;                       // minuterie du fondu en cours
let vol = (() => { try { const v = Number(localStorage.getItem('nmb.musicVol')); return v > 0 && v <= 1 ? v : 0.18; } catch { return 0.18; } })();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(f => f());
export const onMusic = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

/* Sur iPhone, Safari ignore audio.volume : le son passe donc par Web Audio
   (un gain par lecteur pour les fondus + un gain général pour le volume). */
type Ctx = { ctx: AudioContext; master: GainNode; g: GainNode[] };
let web: Ctx | null = null;
function ensureCtx(): Ctx | null {
  if (web) { if (web.ctx.state === 'suspended') web.ctx.resume().catch(() => {}); return web; }
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  try {
    const ctx = new AC();
    const master = ctx.createGain(); master.gain.value = vol; master.connect(ctx.destination);
    const g = P().map(a => { const n = ctx.createGain(); n.gain.value = 0; ctx.createMediaElementSource(a).connect(n).connect(master); a.volume = 1; return n; });
    web = { ctx, master, g };
    return web;
  } catch { return null; }
}
/** Niveau d'un lecteur (0 → 1), sans le volume général. */
function level(k: number, v: number) {
  const w = web;
  if (w) w.g[k].gain.value = v; else P()[k].volume = v * vol;
}
const levelOf = (k: number) => web ? web.g[k].gain.value : (P()[k].volume / (vol || 1));

const P = () => {
  if (!players.length) players = [0, 1].map(() => { const a = new Audio(); a.preload = 'auto'; a.ontimeupdate = tick; a.onended = () => { if (!fading) next(0.2); }; return a; });
  return players;
};
const A = () => P()[cur];
function setSrc(k: number, i: number) {
  const a = P()[k];
  if (urls[k]) URL.revokeObjectURL(urls[k]);
  urls[k] = URL.createObjectURL(queue[i].blob);
  a.src = urls[k];
}
function tick() {
  const a = A();
  if (!wanted || fading || queue.length < 1 || !a.duration) return;
  if (a.duration - a.currentTime <= FADE) next(FADE);
}
/** Passe au morceau suivant (ou précédent) avec un fondu de `sec` secondes. */
function next(sec: number, dir = 1) {
  if (!queue.length) return;
  clearInterval(fading);
  const from = A(), k = 1 - cur;
  idx = (idx + dir + queue.length) % queue.length;
  setSrc(k, idx);
  const to = P()[k];
  const fk = cur;
  level(k, 0); to.currentTime = 0;
  cur = k;
  if (!wanted) { from.pause(); emit(); return; }
  ensureCtx();
  to.play().catch(() => {});
  const t0 = performance.now(), dur = Math.max(0.15, sec) * 1000, v0 = levelOf(fk);
  fading = window.setInterval(() => {
    const t = Math.min(1, (performance.now() - t0) / dur);
    level(k, t); level(fk, v0 * (1 - t));
    if (t >= 1) { clearInterval(fading); fading = 0; from.pause(); }
  }, 50);
  emit();
}
function tryPlay() {
  const a = A();
  if (!wanted || !a.src) return;
  ensureCtx(); level(cur, 1);
  a.play().then(emit).catch(() => {
    // le navigateur attend un toucher : on relance au prochain
    const go = () => { if (wanted) { ensureCtx(); A().play().then(emit).catch(() => {}); } };
    addEventListener('pointerdown', go, { once: true });
  });
}

/* Où on en était : morceau + moment, gardés pour reprendre au même endroit (même après avoir fermé l'app). */
const POS = 'nmb.musicPos';
const savePos = () => { const a = players.length ? A() : null; if (a && queue[idx]) try { localStorage.setItem(POS, JSON.stringify({ id: queue[idx].id, t: a.currentTime })); } catch { /* */ } };
const readPos = (): { id: string; t: number } | null => { try { return JSON.parse(localStorage.getItem(POS) || 'null'); } catch { return null; } };
setInterval(() => { if (wanted) savePos(); }, 5000);
addEventListener('pagehide', savePos);
let lastFirst: string | undefined;

/** Lance (ou arrête) la musique. `first` = morceau choisi dans les réglages. */
export async function setMusic(on: boolean, first?: string) {
  wanted = on;
  if (!on) { clearInterval(fading); fading = 0; savePos(); players.forEach(p => p.pause()); emit(); return; }
  const picked = first !== lastFirst && !!first;          // un nouveau morceau vient d'être choisi
  lastFirst = first;
  const old = queue[idx]?.id;
  queue = await listTracks();
  if (!queue.length) { emit(); return; }
  if (picked && queue.some(t => t.id === first)) {
    idx = queue.findIndex(t => t.id === first); setSrc(cur, idx);
  } else if (A().src && old && queue.some(t => t.id === old)) {
    idx = queue.findIndex(t => t.id === old);              // on reprend là où on avait coupé
  } else {
    const pos = readPos();                                  // première lecture : reprendre la dernière position connue
    const i = pos ? queue.findIndex(t => t.id === pos.id) : -1;
    idx = i >= 0 ? i : Math.max(0, queue.findIndex(t => t.id === first));
    setSrc(cur, idx);
    if (i >= 0 && pos!.t > 1) { const a = A(); const go = () => { a.currentTime = pos!.t; a.removeEventListener('loadedmetadata', go); }; a.addEventListener('loadedmetadata', go); }
  }
  tryPlay(); emit();
}
/** Recharge la liste (après un ajout) et lance si la musique est voulue. */
export async function refreshMusic() { const w = wanted; if (w) await setMusic(true); else { queue = await listTracks(); emit(); } }

export const skip = () => next(1.2, 1);
export const prev = () => { const a = A(); if (a.currentTime > 4) { a.currentTime = 0; emit(); } else next(1.2, -1); };
export function seek(t: number) { const a = A(); if (a.duration) { a.currentTime = Math.max(0, Math.min(a.duration - 0.5, t)); emit(); } }
export function setVolume(v: number) {
  vol = Math.max(0, Math.min(1, v));
  if (web) web.master.gain.value = vol; else if (!fading) A().volume = vol;
  try { localStorage.setItem('nmb.musicVol', String(vol)); } catch { /* */ }
  emit();
}
export const musicInfo = () => {
  const a = players.length ? A() : null;
  return { name: wanted && queue[idx] ? queue[idx].name : '', time: a?.currentTime || 0, dur: a?.duration || 0, playing: !!a && !a.paused && wanted, vol, count: queue.length };
};
export const nowPlaying = () => (wanted && queue[idx] ? queue[idx].name : '');
export const isPlaying = () => musicInfo().playing;
