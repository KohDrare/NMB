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

/* ---- Lecteur unique pour toute l'app ---- */
let audio: HTMLAudioElement | null = null;
let url = '';
let queue: Track[] = [];
let idx = 0;
let wanted = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(f => f());
export const onMusic = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const nowPlaying = () => (wanted && queue[idx] ? queue[idx].name : '');
export const isPlaying = () => !!audio && !audio.paused;

function load(i: number) {
  if (!queue.length) return;
  idx = (i + queue.length) % queue.length;
  if (url) URL.revokeObjectURL(url);
  url = URL.createObjectURL(queue[idx].blob);
  audio ??= Object.assign(new Audio(), { volume: 0.35 });
  audio.src = url;
  audio.onended = () => { load(idx + 1); tryPlay(); };
}
function tryPlay() {
  if (!audio || !wanted) return;
  audio.play().then(emit).catch(() => {
    // le navigateur attend un toucher de l'utilisateur : on relance au prochain
    const go = () => { removeEventListener('pointerdown', go); if (wanted) audio?.play().then(emit).catch(() => {}); };
    addEventListener('pointerdown', go, { once: true });
  });
}

/** Lance (ou arrête) la musique. `first` = id du morceau choisi pour commencer. */
export async function setMusic(on: boolean, first?: string) {
  wanted = on;
  if (!on) { audio?.pause(); emit(); return; }
  queue = await listTracks();
  if (!queue.length) { wanted = false; emit(); return; }
  const start = Math.max(0, queue.findIndex(t => t.id === first));
  if (!audio || !queue[idx] || queue[idx].id !== queue[start].id || !audio.src) load(start);
  tryPlay(); emit();
}
export function skip() { if (!queue.length) return; load(idx + 1); tryPlay(); emit(); }
