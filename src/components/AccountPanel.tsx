import { useState } from 'react';
import { accountsEnabled, resetPassword, signIn, signInGoogle, signOut, signUp, type Who } from '../lib/account';
import type { SyncState } from '../lib/store';
import { Panel } from './ui';

const GoogleG = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" style={{ verticalAlign: '-4px' }}>
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
  </svg>
);

const SYNC_TXT: Record<SyncState, string> = { off: '', syncing: 'Synchronisation…', ok: 'Tout est sauvegardé ✓', error: 'Hors ligne : ça se resynchronise dès que tu as du réseau.' };

/** Créer un compte / se connecter : tes données te suivent sur tous tes appareils. */
export function AccountPanel({ user, sync, compact }: { user: Who; sync: SyncState; compact?: boolean }) {
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);

  if (!accountsEnabled) return compact ? null : (
    <Panel label="COMPTE">
      <p className="muted small">Les comptes arrivent bientôt. En attendant, tes données restent sur cet appareil : pense à Exporter une sauvegarde.</p>
    </Panel>
  );

  if (user) return (
    <Panel label="COMPTE">
      <p className="acct-who">{user.google ? <GoogleG /> : '👤'} <b>{user.email}</b></p>
      <p className="mono small" style={{ color: sync === 'error' ? 'var(--warn)' : 'var(--good)' }}>{SYNC_TXT[sync]}</p>
      <p className="muted small">Connecte-toi avec le même compte sur ton téléphone ou ton ordi : tu retrouves tout.</p>
      <button className="btn ghost" style={{ marginTop: 10 }} onClick={() => signOut()}>Se déconnecter</button>
    </Panel>
  );

  const go = async () => {
    setBusy(true); setMsg(null);
    const r = mode === 'in' ? await signIn(email.trim(), pw) : await signUp(email.trim(), pw);
    setMsg({ ok: r.ok, t: r.msg }); setBusy(false);
  };
  const valid = /\S+@\S+\.\S+/.test(email) && pw.length >= 6;
  const google = async () => {
    setBusy(true); setMsg(null);
    const r = await signInGoogle();
    setMsg({ ok: r.ok, t: r.msg }); if (!r.ok) setBusy(false);
  };

  return (
    <Panel label={compact ? 'J’AI DÉJÀ UN COMPTE' : 'COMPTE'}>
      {!compact && <p className="muted small">Crée un compte pour sauvegarder tout ton programme et le retrouver sur tous tes appareils. Gratuit.</p>}
      <button className="btn google-btn" disabled={busy} onClick={google}><GoogleG /> Continuer avec Google</button>
      <div className="acct-or"><span>ou avec ton e-mail</span></div>
      <div className="seg" style={{ margin: '10px 0' }}>
        <button className={mode === 'in' ? 'on' : ''} onClick={() => setMode('in')}>Se connecter</button>
        <button className={mode === 'up' ? 'on' : ''} onClick={() => setMode('up')}>Créer un compte</button>
      </div>
      <label className="field"><span>E-mail</span><input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="toi@exemple.com" /></label>
      <label className="field"><span>Mot de passe</span><input type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={pw} onChange={e => setPw(e.target.value)} placeholder="6 caractères minimum" onKeyDown={e => e.key === 'Enter' && valid && go()} /></label>
      <button className="btn primary" style={{ width: '100%' }} disabled={!valid || busy} onClick={go}>{busy ? '…' : mode === 'in' ? 'Se connecter' : 'Créer mon compte'}</button>
      {mode === 'in' && <button className="link-btn" onClick={async () => { if (!/\S+@\S+/.test(email)) { setMsg({ ok: false, t: 'Écris ton e-mail au-dessus d’abord.' }); return; } const r = await resetPassword(email.trim()); setMsg({ ok: r.ok, t: r.msg }); }}>Mot de passe oublié ?</button>}
      {msg && <p className="mono small" style={{ marginTop: 8, color: msg.ok ? 'var(--good)' : 'var(--bad)' }}>{msg.t}</p>}
    </Panel>
  );
}
