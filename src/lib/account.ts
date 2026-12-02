import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';

/* Compte NMB : connexion e-mail + mot de passe, sauvegarde de toutes tes données dans le cloud.
   Table `saves` (une ligne par joueur, protégée : chacun ne voit que la sienne).
   L'URL et la clé publique (faite pour être dans l'app) viennent de la config du projet Supabase. */

const URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || '';
const KEY = (import.meta.env.VITE_SUPABASE_KEY as string | undefined) || '';

export const accountsEnabled = !!(URL && KEY);
let sb: SupabaseClient | null = null;
export const client = () => (sb ??= accountsEnabled ? createClient(URL, KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'nmb.auth' } }) : null);

export type Who = { id: string; email: string; google?: boolean } | null;
const who = (s: Session | null): Who => s?.user ? { id: s.user.id, email: s.user.email || '', google: s.user.app_metadata?.provider === 'google' } : null;

export async function currentUser(): Promise<Who> {
  const c = client(); if (!c) return null;
  const { data } = await c.auth.getSession();
  return who(data.session);
}

export function onAuth(fn: (u: Who) => void): () => void {
  const c = client(); if (!c) return () => {};
  const { data } = c.auth.onAuthStateChange((_e, s) => fn(who(s)));
  return () => data.subscription.unsubscribe();
}

const fr = (m: string) =>
  /invalid login/i.test(m) ? 'E-mail ou mot de passe incorrect.'
  : /already registered|already exists/i.test(m) ? 'Un compte existe déjà avec cet e-mail : connecte-toi.'
  : /password/i.test(m) && /6|short|least/i.test(m) ? 'Mot de passe trop court (6 caractères minimum).'
  : /email not confirmed/i.test(m) ? 'Confirme d’abord ton e-mail (regarde tes mails, aussi les spams).'
  : /rate|too many/i.test(m) ? 'Trop d’essais, réessaie dans quelques minutes.'
  : /fetch|network/i.test(m) ? 'Pas de connexion internet.'
  : m;

export async function signUp(email: string, password: string): Promise<{ ok: boolean; msg: string }> {
  const c = client(); if (!c) return { ok: false, msg: 'Comptes pas encore activés.' };
  const { data, error } = await c.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } });
  if (error) return { ok: false, msg: fr(error.message) };
  return data.session ? { ok: true, msg: 'Compte créé ✓' } : { ok: true, msg: 'Compte créé. Clique sur le lien reçu par e-mail pour le confirmer, puis connecte-toi.' };
}

export async function signIn(email: string, password: string): Promise<{ ok: boolean; msg: string }> {
  const c = client(); if (!c) return { ok: false, msg: 'Comptes pas encore activés.' };
  const { error } = await c.auth.signInWithPassword({ email, password });
  return error ? { ok: false, msg: fr(error.message) } : { ok: true, msg: 'Connecté ✓' };
}

export async function resetPassword(email: string): Promise<{ ok: boolean; msg: string }> {
  const c = client(); if (!c) return { ok: false, msg: 'Comptes pas encore activés.' };
  const { error } = await c.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
  return error ? { ok: false, msg: fr(error.message) } : { ok: true, msg: 'E-mail envoyé : suis le lien pour choisir un nouveau mot de passe.' };
}

/* ---------- Connexion avec Google ---------- */
export async function signInGoogle(): Promise<{ ok: boolean; msg: string }> {
  const c = client(); if (!c) return { ok: false, msg: 'Comptes pas encore activés.' };
  try {
    const r = await fetch(`${URL}/auth/v1/settings`, { headers: { apikey: KEY } });
    const st = await r.json();
    if (st?.external && !st.external.google) return { ok: false, msg: 'La connexion Google n’est pas encore activée. Utilise ton e-mail en attendant.' };
  } catch { return { ok: false, msg: 'Pas de connexion internet.' }; }
  const { error } = await c.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
  if (error) return { ok: false, msg: /not enabled|unsupported provider/i.test(error.message) ? 'La connexion Google n’est pas encore activée côté serveur.' : fr(error.message) };
  return { ok: true, msg: 'Redirection vers Google…' };
}

export async function signOut() { await client()?.auth.signOut(); }

export async function loadRemote(uid: string): Promise<any | null> {
  const c = client(); if (!c) return null;
  const { data, error } = await c.from('saves').select('data').eq('user_id', uid).maybeSingle();
  if (error) throw error;
  return data?.data ?? null;
}

export async function saveRemote(uid: string, state: any) {
  const c = client(); if (!c) return;
  const { error } = await c.from('saves').upsert({ user_id: uid, data: state, updated_at: new Date().toISOString() });
  if (error) throw error;
}

export async function deleteRemote(uid: string) {
  const c = client(); if (!c) return;
  await c.from('saves').delete().eq('user_id', uid);
}
