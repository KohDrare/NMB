import { useState } from 'react';
import type { State } from '../lib/types';
import { Panel } from './ui';
import { disablePush, enablePush, isIOS, isStandalone, loadPrefs, pushSupported, resetPushSig, savePrefs, syncPush, testPush, type NotifPrefs } from '../lib/notify';

/** Réglages des notifications : activer, choisir quels rappels, tester. */
export function NotifPanel({ state }: { state: State }) {
  const [p, setP] = useState<NotifPrefs>(loadPrefs);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const granted = pushSupported() && Notification.permission === 'granted';
  const set = (patch: Partial<NotifPrefs>) => { const n = { ...p, ...patch }; setP(n); savePrefs(n); resetPushSig(); syncPush(state).catch(() => {}); };
  const toggle = async () => {
    setBusy(true); setMsg('');
    try {
      if (p.on) { await disablePush(); set({ on: false }); setMsg('Notifications coupées.'); }
      else { await enablePush(); const n = { ...p, on: true }; setP(n); savePrefs(n); resetPushSig(); await syncPush(state); setMsg('C’est activé. Tes rappels arriveront même app fermée.'); }
    } catch (e) { setMsg((e as Error).message); }
    setBusy(false);
  };
  const Row = ({ k, label, sub }: { k: 'events' | 'deadlines' | 'morning' | 'evening'; label: string; sub: string }) => (
    <button className={`nt-row ${p[k] ? 'on' : ''}`} onClick={() => set({ [k]: !p[k] } as Partial<NotifPrefs>)}>
      <span><b>{label}</b><small>{sub}</small></span><i className="nt-sw" />
    </button>
  );
  return (
    <Panel label="NOTIFICATIONS">
      {isIOS() && !isStandalone() && <p className="muted small">Sur iPhone, les notifications ne marchent que si NMB est ajoutée à l’écran d’accueil (Partager → Sur l’écran d’accueil) et ouverte depuis l’icône.</p>}
      <button className={`btn ${p.on && granted ? 'ghost' : 'primary'}`} style={{ width: '100%' }} disabled={busy} onClick={toggle}>
        {busy ? '…' : p.on && granted ? '🔕 Couper les notifications' : '🔔 Activer les notifications'}
      </button>
      {msg && <p className="small" style={{ marginTop: 8, color: 'var(--accent)' }}>{msg}</p>}
      {p.on && granted && <>
        <div className="nt-rows">
          <Row k="events" label="Rendez-vous et rappels" sub={`${p.before} min avant ce que tu as mis dans le calendrier`} />
          {p.events && <div className="chips nt-chips">{[0, 5, 15, 30, 60].map(m => <button key={m} className={`chip ${p.before === m ? 'on' : ''}`} onClick={() => set({ before: m })}>{m === 0 ? 'À l’heure' : m === 60 ? '1 h avant' : `${m} min`}</button>)}</div>}
          {p.events && <div className="chips nt-chips"><span className="muted small">Calendriers importés :</span>{([['fort', '★ Importants seulement'], ['tous', 'Tous sauf discrets']] as const).map(([k, l]) => <button key={k} className={`chip ${p.imports === k ? 'on' : ''}`} onClick={() => set({ imports: k })}>{l}</button>)}</div>}
          <Row k="deadlines" label="Quêtes avec une heure limite" sub="30 min avant (se lever avant 8h, pas de tabac avant midi…)" />
          <Row k="morning" label="Le programme du matin" sub={`À ${p.morningAt}, tes quêtes du jour`} />
          {p.morning && <label className="field mini nt-time"><span>Heure</span><input type="time" value={p.morningAt} onChange={e => e.target.value && set({ morningAt: e.target.value })} /></label>}
          <Row k="evening" label="Le point du soir" sub={`À ${p.eveningAt}, s’il te reste des quêtes`} />
          {p.evening && <label className="field mini nt-time"><span>Heure</span><input type="time" value={p.eveningAt} onChange={e => e.target.value && set({ eveningAt: e.target.value })} /></label>}
        </div>
        <button className="btn ghost" style={{ width: '100%', marginTop: 10 }} disabled={busy} onClick={async () => { setBusy(true); setMsg(''); try { await testPush(); setMsg('Notification de test envoyée.'); } catch (e) { setMsg((e as Error).message); } setBusy(false); }}>Envoyer une notification de test</button>
      </>}
    </Panel>
  );
}
