import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';

/* Compte NMB : connexion e-mail + mot de passe, sauvegarde de toutes tes données dans le cloud.
   Table `saves` (une ligne par joueur, protégée : chacun ne voit que la sienne).
   L'URL et la clé publique (faite pour être dans l'app) viennent de la config du projet Supabase. */

const URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || '';
const KEY = (import.meta.env.VITE_SUPABASE_KEY as string | undefined) || '';

export const accountsEnabled = !!(URL && KEY);
let sb: SupabaseClient | null = null;
const client = () => (sb ??= accountsEnabled ? createClient(URL, KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'rise.auth' } }) : null);

export type Who = { id: string; email: string; wallet?: string } | null;
const short = (a: string) => a.length > 12 ? `${a.slice(0, 4)}…${a.slice(-4)}` : a;
function walletOf(s: Session): string | undefined {
  const u: any = s.user;
  const id = (u.identities || []).find((i: any) => i.provider === 'web3' || /solana|web3/.test(i.provider));
  const raw = u.user_metadata?.custom_claims?.address || id?.identity_data?.custom_claims?.address || id?.identity_data?.address
    || (typeof id?.identity_data?.sub === 'string' ? id.identity_data.sub.split(':').pop() : undefined);
  return raw || (id ? 'Solana' : undefined);
}
const who = (s: Session | null): Who => {
  if (!s?.user) return null;
  const w = s.user.email ? undefined : walletOf(s);
  return { id: s.user.id, email: s.user.email || (w ? `Wallet ${short(w)}` : 'Wallet'), wallet: w };
};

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
  : /signature/i.test(m) ? 'La signature n’a pas pu être vérifiée. Réessaie depuis Phantom.'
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

/* ---------- Connexion avec un wallet Solana (Phantom…) ---------- */
const solana = (): any => (window as any).phantom?.solana || (window as any).solana || null;
const isMobile = () => /iphone|ipad|ipod|android/i.test(navigator.userAgent);
export const hasWallet = () => !!solana();

/** Sur téléphone sans wallet dans le navigateur : ouvre NMB dans le navigateur intégré de Phantom. */
export const phantomBrowseUrl = () => `https://phantom.app/ul/browse/${encodeURIComponent(location.href)}?ref=${encodeURIComponent(location.origin)}`;

export async function signInWallet(): Promise<{ ok: boolean; msg: string; redirect?: string }> {
  const c = client(); if (!c) return { ok: false, msg: 'Comptes pas encore activés.' };
  const w = solana();
  if (!w) return isMobile()
    ? { ok: false, msg: 'On ouvre NMB dans Phantom…', redirect: phantomBrowseUrl() }
    : { ok: false, msg: 'Aucun wallet trouvé : installe l’extension Phantom pour ton navigateur, puis réessaie.' };
  try {
    // Phantom sait faire « Sign in with Solana » directement (signIn). Sinon on se connecte
    // et on adapte signMessage, qui renvoie { signature } alors que Supabase attend les octets.
    let wallet: any = w;
    if (typeof w.signIn !== 'function') {
      if (!w.isConnected || !w.publicKey) await w.connect();
      wallet = { publicKey: w.publicKey, signMessage: async (m: Uint8Array) => { const r = await w.signMessage(m, 'utf8'); return r instanceof Uint8Array ? r : r?.signature; } };
    }
    const { error } = await c.auth.signInWithWeb3({ chain: 'solana', wallet, statement: 'Je me connecte à NMB avec mon wallet. Cette signature ne coûte rien et ne donne accès à aucun fonds.' });
    if (error) return { ok: false, msg: /disabled|not enabled/i.test(error.message) ? 'La connexion wallet n’est pas activée côté serveur.' : fr(error.message) };
    return { ok: true, msg: 'Connecté avec ton wallet ✓' };
  } catch (e: any) {
    const m = String(e?.message || e);
    return { ok: false, msg: /reject|denied|cancel|4001/i.test(m) ? 'Signature annulée dans le wallet.' : fr(m) };
  }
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
