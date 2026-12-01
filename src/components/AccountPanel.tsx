import { useState } from 'react';
import { accountsEnabled, resetPassword, signIn, signInWallet, signOut, signUp, type Who } from '../lib/account';
import type { SyncState } from '../lib/store';
import { Panel } from './ui';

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
      <p className="acct-who">{user.wallet ? '👻' : '👤'} <b>{user.email}</b></p>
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
  const wallet = async () => {
    setBusy(true); setMsg(null);
    const r = await signInWallet();
    setMsg({ ok: r.ok, t: r.msg }); setBusy(false);
    if (r.redirect) location.href = r.redirect;
  };

  return (
    <Panel label={compact ? 'J’AI DÉJÀ UN COMPTE' : 'COMPTE'}>
      {!compact && <p className="muted small">Crée un compte pour sauvegarder tout ton programme et le retrouver sur tous tes appareils. Gratuit.</p>}
      <div className="seg" style={{ margin: '10px 0' }}>
        <button className={mode === 'in' ? 'on' : ''} onClick={() => setMode('in')}>Se connecter</button>
        <button className={mode === 'up' ? 'on' : ''} onClick={() => setMode('up')}>Créer un compte</button>
      </div>
      <label className="field"><span>E-mail</span><input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="toi@exemple.com" /></label>
      <label className="field"><span>Mot de passe</span><input type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={pw} onChange={e => setPw(e.target.value)} placeholder="6 caractères minimum" onKeyDown={e => e.key === 'Enter' && valid && go()} /></label>
      <button className="btn primary" style={{ width: '100%' }} disabled={!valid || busy} onClick={go}>{busy ? '…' : mode === 'in' ? 'Se connecter' : 'Créer mon compte'}</button>
      {mode === 'in' && <button className="link-btn" onClick={async () => { if (!/\S+@\S+/.test(email)) { setMsg({ ok: false, t: 'Écris ton e-mail au-dessus d’abord.' }); return; } const r = await resetPassword(email.trim()); setMsg({ ok: r.ok, t: r.msg }); }}>Mot de passe oublié ?</button>}
      <div className="acct-or"><span>ou</span></div>
      <button className="btn wallet-btn" disabled={busy} onClick={wallet}>👻 Continuer avec Phantom (Solana)</button>
      <p className="muted small" style={{ marginTop: 6 }}>Tu signes un message, gratuit : ça prouve que le wallet est à toi, sans transaction et sans accès à tes fonds.</p>
      {msg && <p className="mono small" style={{ marginTop: 8, color: msg.ok ? 'var(--good)' : 'var(--bad)' }}>{msg.t}</p>}
    </Panel>
  );
}
