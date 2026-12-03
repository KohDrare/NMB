import { useEffect, useRef, useState, useCallback } from 'react';
import { cloudStore } from './platform';
import { currentUser, loadRemote, onAuth, saveRemote, type Who } from './account';
import { LIB, WHEN } from './library';
import type { Profile, State, ThemeKey } from './types';
import { todayKey } from './dates';

const KEY = 'arc.state.v1';

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const defaultProfile = (): Profile => ({
  name: '', why: '', avatar: '🗡️',
  goals: [], weaknesses: [], level: 0, chrono: 'matin', minutes: 30, busyDays: [], intensity: 'equilibre', voie: 'goku', restDay: 0,
});

export function freshState(): State {
  return {
    version: 2,
    onboarded: false,
    profile: defaultProfile(),
    theme: 'systeme',
    arc: { id: uid(), name: 'Arc 1', start: todayKey(), length: 66 },
    pastArcs: [],
    quests: [],
    log: {},
    journal: {},
    code: {},
    events: [],
    objectives: [],
    reminders: { morning: '08:00', evening: '21:30', enabled: true },
    seenAchievements: [],
    lastLevelSeen: 1,
  };
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return migrate(JSON.parse(raw));
  } catch { /* stockage indisponible */ }
  return freshState();
}

export function migrate(s: any): State {
  const f = freshState();
  const st: State = { ...f, ...s, version: 2, profile: { ...f.profile, ...(s.profile || {}) }, reminders: { ...f.reminders, ...(s.reminders || {}) } };
  // Recale les quêtes du programme sur les niveaux à jour de la bibliothèque (ex. méditation ≥ 10 min)
  st.quests = (st.quests || []).map(q => {
    const lib = q.libKey ? LIB[q.libKey] : undefined;
    if (!lib || !q.stages?.length) return q;
    const stages = q.stages.map(x => { if (x.custom) return x; const L = lib.levels[Math.min(x.level, lib.levels.length - 1)]; return { ...x, name: L.name, rank: L.rank, target: L.target }; });
    if (q.stages.some(x => x.custom)) return { ...q, stages, unit: q.unit || lib.unit, when: q.when || WHEN[lib.key] };   // renommée par le joueur : on garde son nom
    return { ...q, stages, name: stages[0].name, rank: stages[0].rank, target: stages[0].target, unit: lib.unit, when: q.when || WHEN[lib.key] };
  });
  return st;
}

export type SyncState = 'off' | 'syncing' | 'ok' | 'error';

export function useStore() {
  const [state, setState] = useState<State>(load);
  const cloud = useRef<Awaited<ReturnType<typeof cloudStore>>>(null);
  const timer = useRef<number | undefined>(undefined);
  const [user, setUser] = useState<Who>(null);
  const [sync, setSync] = useState<SyncState>('off');
  const userRef = useRef<Who>(null);
  const ready = useRef(false);       // a-t-on déjà comparé avec la sauvegarde du compte ?
  const stateRef = useRef(state); stateRef.current = state;

  // Synchro cloud (artifact Claude) si disponible : récupère la version la plus récente
  useEffect(() => {
    let alive = true;
    cloudStore().then(async c => {
      if (!alive || !c) return;
      cloud.current = c;
      try {
        const remote = await c.load();
        if (remote && alive) setState(local => (remote.updatedAt || 0) > (local.updatedAt || 0) ? migrate(remote) : local);
      } catch { /* hors ligne */ }
    });
    return () => { alive = false; };
  }, []);

  // Compte NMB : à la connexion, on garde la version la plus récente (compte ou téléphone)
  useEffect(() => {
    const attach = async (u: Who) => {
      const changed = u?.id !== userRef.current?.id;
      userRef.current = u; setUser(u);
      if (!u) { ready.current = false; setSync('off'); return; }
      if (!changed && ready.current) return;
      setSync('syncing');
      try {
        const remote = await loadRemote(u.id);
        const local = stateRef.current;
        if (remote && ((remote.updatedAt || 0) >= (local.updatedAt || 0) || !local.onboarded)) setState(migrate(remote));
        else if (local.onboarded) await saveRemote(u.id, local);
        ready.current = true; setSync('ok');
      } catch { setSync('error'); }
    };
    currentUser().then(attach);
    return onAuth(u => { attach(u); });
  }, []);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
    if (!state.updatedAt) return;
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      cloud.current?.save(state).catch(() => {});
      const u = userRef.current;
      if (u && ready.current) { setSync('syncing'); saveRemote(u.id, state).then(() => setSync('ok'), () => setSync('error')); }
    }, 1200);
  }, [state]);

  const update = useCallback((fn: (s: State) => State) => setState(s => ({ ...fn(s), updatedAt: Date.now() })), []);
  const replace = useCallback((s: State) => setState({ ...s, updatedAt: Date.now() }), []);
  return [state, update, replace, { user, sync }] as const;
}

export const THEMES: Record<ThemeKey, { name: string; accent: string; accent2: string; glow: string; bg: string }> = {
  systeme: { name: 'Système', accent: '#4cc9ff', accent2: '#8b7bff', glow: 'rgba(76,201,255,.45)', bg: '#05070d' },
  braise:  { name: 'Braise',  accent: '#ff7a2f', accent2: '#ffb347', glow: 'rgba(255,122,47,.45)', bg: '#0b0705' },
  ombre:   { name: 'Ombre',   accent: '#b06bff', accent2: '#ff5fd2', glow: 'rgba(176,107,255,.45)', bg: '#08050d' },
  jade:    { name: 'Jade',    accent: '#3ff0a6', accent2: '#c8ff5d', glow: 'rgba(63,240,166,.40)', bg: '#040a08' },
  sang:    { name: 'Monarque',accent: '#ff3d5a', accent2: '#ffd166', glow: 'rgba(255,61,90,.45)', bg: '#0b0406' },
};

/* mélange simple vers le noir, pour garder les couleurs lisibles sur fond clair */
const deepen = (hex: string, a: number) => { const h = hex.replace('#', ''); const c = [0, 2, 4].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - a))); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); };
const prefersLight = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: light)').matches;

/** Thème Vice : coucher de soleil rose-orange, il impose ses couleurs. */
const VICE = { accent: '#ff6fb5', accent2: '#4fe3c1', bg: '#33163f' };
/** Thème Cahier : papier, crayon, stylo bille bleu. */
const CAHIER = { accent: '#2346b8', accent2: '#c0392b', bg: '#1b1b1d' };
/** Thème Épure : simple, blanc, pastel, indigo. */
const EPURE = { accent: '#5b5ff0', accent2: '#2fb67c', bg: '#0f1116' };
/** Thème Game Boy : écran vert à 4 tons, coque en plastique, bouton A magenta. */
const GAMEBOY = { accent: '#306230', accent2: '#a8235a', bg: '#cfcdc6' };

export function applyTheme(t: ThemeKey, mode: 'dark' | 'light' | 'auto' = 'dark', ui?: string) {
  const th = ui === 'vice' ? { ...THEMES[t], ...VICE } : ui === 'cahier' ? { ...THEMES[t], ...CAHIER } : ui === 'epure' ? { ...THEMES[t], ...EPURE } : ui === 'gameboy' ? { ...THEMES[t], ...GAMEBOY } : THEMES[t];
  const light = ui === 'gameboy' || (ui !== 'vice' && (mode === 'light' || (mode === 'auto' && prefersLight())));
  const root = document.documentElement, r = root.style;
  root.classList.toggle('light', light);
  r.setProperty('--accent', ui === 'gameboy' ? th.accent : ui === 'epure' ? (light ? th.accent : '#8b8eff') : ui === 'cahier' ? (light ? th.accent : '#8fb0ff') : light ? deepen(th.accent, .32) : th.accent);
  r.setProperty('--accent2', ui === 'gameboy' ? th.accent2 : light ? deepen(th.accent2, .25) : th.accent2);
  r.setProperty('--glow', 'transparent');   // pas de halos décoratifs
  const bg = ui === 'gameboy' ? th.bg : light ? (ui === 'vice' ? '#fde3ef' : ui === 'cahier' ? '#f6f1e4' : ui === 'epure' ? '#eef1fb' : '#f2f2f7') : th.bg;
  r.setProperty('--bg', bg);
  r.setProperty('color-scheme', light ? 'light' : 'dark');
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', bg);
}

export const buzz = (ms: number | number[] = 12) => { try { navigator.vibrate?.(ms); } catch { /* */ } };
