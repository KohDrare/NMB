import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore, applyTheme, buzz } from './lib/store';
import { publish } from './lib/social';
import { PageWheel } from './components/PageWheel';
import { setMusic } from './lib/music';
import { MusicButton } from './components/MusicButton';
import { setUiStyle, tabbarExpand } from './glassfx';
import { ACHIEVEMENTS, compute, hunterRank, type Achievement } from './lib/game';
import { Onboarding } from './screens/Onboarding';
import { Today } from './screens/Today';
import { Calendrier } from './screens/Calendrier';
import { RiseHub } from './screens/RiseHub';
import { Profile } from './screens/Profile';
import { ArcSpace } from './components/ArcSpace';
import { setArtUi } from './components/QuestArt';
import { resetPushSig, syncPush } from './lib/notify';
import { RankBadge } from './components/ui';

type Tab = 'today' | 'calendrier' | 'code' | 'arc' | 'profil';
interface Float { id: number; x: number; y: number; text: string; sub?: string }

const TABS: { k: Tab; label: string; icon: string }[] = [
  { k: 'today', label: 'Day', icon: '⚔' },
  { k: 'calendrier', label: 'Calendrier', icon: '▦' },
  { k: 'code', label: 'Rise', icon: '☯' },
  { k: 'arc', label: 'Arc', icon: '◈' },
  { k: 'profil', label: 'Moi', icon: '◉' },
];

/* sous-titres de la roue des pages (style Vice) */
const WHEEL_SUB: Record<Tab, string> = { today: 'Missions du jour', calendrier: 'Calendrier', code: 'Quêtes, maîtres et guides', arc: 'Ton arc', profil: 'Profil et potes' };

/* Icônes au trait façon SF Symbols */
const IC: Record<string, React.ReactElement> = {
  today: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M8 12.5l2.6 2.6L16.2 9.5" /></svg>,
  calendrier: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3.5" y="5" width="17" height="15.5" rx="3.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>,
  code: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 19.5l6.2-10.2 3.3 5 2.4-3.6 6.1 8.8z" /><path d="M7.3 12.4l1.9 1.3 1.6-1.1" /><circle cx="17.5" cy="5.5" r="1.8" /></svg>,
  quetes: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 6.5l1.6 1.6L8.5 5.2M4 12.5l1.6 1.6 2.9-2.9M4 18.5l1.6 1.6 2.9-2.9" /><path d="M11.5 7h8.5M11.5 13h8.5M11.5 19h8.5" /></svg>,
  arc: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3.2" /><circle cx="5.5" cy="7" r="2" /><circle cx="18.5" cy="7.5" r="2.4" /><circle cx="7" cy="18" r="2.2" /><circle cx="17.5" cy="17.5" r="1.7" /></svg>,
  profil: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8.2" r="3.8" /><path d="M4.5 20.2c1.2-3.6 4.2-5.4 7.5-5.4s6.3 1.8 7.5 5.4" /></svg>,
  progres: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5h16" /><path d="M7 16v-4M12 16V8M17 16V5" /></svg>,
};

export default function App() {
  const [state, update, replace, acct] = useStore();
  // lien d'invitation ?ami=pseudo : on ouvre directement le Social
  const [toSocial, setToSocial] = useState(() => {
    const h = new URLSearchParams(location.search).get('ami');
    if (!h) return false;
    sessionStorage.setItem('nmb.ami', h);
    history.replaceState(null, '', location.pathname);
    return true;
  });
  const [tab, setTab] = useState<Tab>(toSocial ? 'profil' : 'today');
  const [toSettings, setToSettings] = useState(false);
  /* Barre Liquid Glass : poser le pouce, glisser jusqu'à la page voulue, lâcher. */
  const pillRef = useRef<HTMLDivElement>(null);
  const [scrub, setScrub] = useState<{ x: number; i: number } | null>(null);
  const scrubInfo = useRef({ id: -1, fromMin: false, sx: 0, moved: false, i: -1 });
  const go = (k: Tab) => { if (k !== tab) { setJelly(true); setTimeout(() => setJelly(false), 560); scrollTo(0, 0); } setToSettings(false); setToSocial(false); setTab(k); buzz(6); };
  const hitTab = (cx: number) => {
    const pill = pillRef.current; if (!pill) return null;
    const pr = pill.getBoundingClientRect(), btns = [...pill.querySelectorAll<HTMLElement>(':scope > button')];
    let i = btns.findIndex(b => { const r = b.getBoundingClientRect(); return r.width > 4 && cx >= r.left && cx <= r.right; });
    if (i < 0) i = cx < pr.left + pr.width / 2 ? 0 : btns.length - 1;
    const indW = (pr.width - 8) / TABS.length;
    const x = Math.max(0, Math.min(pr.width - 8 - indW, cx - pr.left - 4 - indW / 2));
    return { x, i };
  };
  const scrubStart = (e: React.PointerEvent) => {
    const root = document.documentElement;
    scrubInfo.current = { id: e.pointerId, fromMin: root.classList.contains('tb-min'), sx: e.clientX, moved: false, i: -1 };
    root.classList.add('tb-scrub');
    tabbarExpand();
    try { pillRef.current?.setPointerCapture(e.pointerId); } catch { /* */ }
  };
  const scrubMove = (e: React.PointerEvent) => {
    const info = scrubInfo.current; if (info.id !== e.pointerId) return;
    if (!info.moved && Math.abs(e.clientX - info.sx) < 8) return;
    info.moved = true;
    const h = hitTab(e.clientX); if (!h) return;
    if (h.i !== info.i) { info.i = h.i; buzz(4); }
    setScrub(h);
  };
  const scrubFinish = (select: boolean, cx: number) => {
    const info = scrubInfo.current; info.id = -1;
    document.documentElement.classList.remove('tb-scrub');
    setScrub(null);
    // un simple toucher sur la barre rétractée l'ouvre seulement ; sinon on va sur l'onglet sous le doigt
    if (select && (info.moved || !info.fromMin)) { const h = hitTab(cx); if (h) go(TABS[h.i].k); }
    tabbarExpand();
  };
  const scrubEnd = (e: React.PointerEvent) => { if (scrubInfo.current.id === e.pointerId) scrubFinish(true, e.clientX); };
  const scrubCancel = (e: React.PointerEvent) => { if (scrubInfo.current.id === e.pointerId) scrubFinish(false, e.clientX); };
  const [jelly, setJelly] = useState(false);
  const [floats, setFloats] = useState<Float[]>([]);
  const [perfect, setPerfect] = useState(false);
  const [levelUp, setLevelUp] = useState<number | null>(null);
  const [toasts, setToasts] = useState<Achievement[]>([]);
  const c = useMemo(() => compute(state), [state]);

  useEffect(() => {
    applyTheme(state.theme, state.mode || 'dark', state.ui);
    if (state.mode !== 'auto') return;
    const mq = matchMedia('(prefers-color-scheme: light)'), on = () => applyTheme(state.theme, 'auto', state.ui);
    mq.addEventListener('change', on); return () => mq.removeEventListener('change', on);
  }, [state.theme, state.mode, state.ui]);
  // Social : ma carte est republiée quelques secondes après chaque changement
  const handle = state.social?.handle, uid = acct.user?.id;
  useEffect(() => {
    if (!uid || !handle) return;
    const t = setTimeout(() => { publish(uid, handle, state, c); }, 4000);
    return () => clearTimeout(t);
  }, [state, c, uid, handle]);
  const ui = state.ui || 'glass';        // Liquid Glass par défaut
  const glass = ui !== 'pixel';
  setArtUi(ui);
  useEffect(() => setUiStyle(ui), [ui]);
  useEffect(() => { document.documentElement.dataset.vbg = state.viceBg || 'couchant'; document.documentElement.dataset.vdeco = state.viceDeco || 'design'; }, [state.viceBg, state.viceDeco]);
  useEffect(() => { document.documentElement.dataset.gbshell = state.gbShell || 'dmg'; document.documentElement.dataset.gbscreen = state.gbScreen || 'vert'; }, [state.gbShell, state.gbScreen]);
  const stateRef = useRef(state); stateRef.current = state;
  /* notifications : renvoie les rappels au serveur quand l'état change (et à chaque retour dans l'app) */
  useEffect(() => { const t = setTimeout(() => { syncPush(state).catch(() => {}); }, 800); return () => clearTimeout(t); }, [state]);
  // aussi quand on quitte l'app : dernier envoi avant la mise en veille
  useEffect(() => { const v = () => { if (!document.hidden) resetPushSig(); syncPush(stateRef.current).catch(() => {}); }; document.addEventListener('visibilitychange', v); return () => document.removeEventListener('visibilitychange', v); }, []);
  // musique de fond : seulement en style Vice
  useEffect(() => { setMusic(ui === 'vice' && !!state.music?.on, state.music?.track); }, [ui, state.music?.on, state.music?.track]);
  useEffect(() => { window.scrollTo(0, 0); }, [tab]);

  // Level up
  useEffect(() => {
    if (!state.onboarded) return;
    if (c.level > state.lastLevelSeen) {
      setTimeout(() => { setLevelUp(c.level); buzz([30, 60, 30, 60, 90]); }, 700);
      update(s => ({ ...s, lastLevelSeen: c.level }));
    } else if (c.level < state.lastLevelSeen) update(s => ({ ...s, lastLevelSeen: c.level }));
  }, [c.level, state.lastLevelSeen, state.onboarded, update]);

  // Succès
  useEffect(() => {
    if (!state.onboarded) return;
    const fresh = ACHIEVEMENTS.filter(a => !state.seenAchievements.includes(a.id) && a.test(state, c));
    if (fresh.length) {
      update(s => ({ ...s, seenAchievements: [...s.seenAchievements, ...fresh.map(a => a.id)] }));
      setTimeout(() => setToasts(t => [...t, ...fresh]), 1200);
    }
  }, [c, state, update]);

  useEffect(() => {
    if (!toasts.length) return;
    const t = setTimeout(() => setToasts(x => x.slice(1)), 3800);
    return () => clearTimeout(t);
  }, [toasts]);

  const onXp = (amount: number, x: number, y: number, label?: string) => {
    if (label === 'PERFECT') { setPerfect(true); buzz([40, 50, 40, 50, 120]); setTimeout(() => setPerfect(false), 2600); return; }
    const id = Date.now() + Math.random();
    setFloats(f => [...f, { id, x, y, text: `+${amount} XP`, sub: label }]);
    setTimeout(() => setFloats(f => f.filter(z => z.id !== id)), 1300);
  };

  if (!state.onboarded) return <div className="app"><div className="bg-fx" /><Onboarding initial={state.profile} onDone={update} acct={acct} /></div>;

  return (
    <div className="app">
      <div className="bg-fx" />
      <main>
        {tab === 'today' && <Today state={state} c={c} update={update} onXp={onXp} onSettings={() => { setToSettings(true); setTab('profil'); }} onCode={() => setTab('code')} />}
        {tab === 'calendrier' && <Calendrier state={state} c={c} update={update} />}
        {tab === 'code' && <RiseHub key={tab} state={state} c={c} update={update} replace={replace} acct={acct} />}
        {tab === 'arc' && <div className="screen arc-screen"><ArcSpace state={state} c={c} update={update} /></div>}
        {tab === 'profil' && <Profile key={tab} startSettings={toSettings} startSocial={toSocial && !toSettings} state={state} c={c} update={update} replace={replace} acct={acct} />}
      </main>

      <div className="scroll-edge" />
      <div className="nav-compact"><span className="nav-compact-in">{TABS.find(t => t.k === tab)?.label || 'Réglages'}</span></div>
      {ui === 'vice' ? (
        <><MusicButton on={!!state.music?.on} toggle={() => update(s => ({ ...s, music: { ...s.music, on: !s.music?.on } }))} />
        <PageWheel current={tab} onGo={k => go(k as Tab)}
          items={TABS.map(t => ({ k: t.k, label: t.k === 'calendrier' ? 'Agenda' : t.label, sub: WHEEL_SUB[t.k], icon: IC[t.k] }))} /></>
      ) : glass ? (
        <nav className="tabbar">
          <div className="tabbar-pill" ref={pillRef} onPointerDown={scrubStart} onPointerMove={scrubMove} onPointerUp={scrubEnd} onPointerCancel={scrubCancel}>
            {TABS.findIndex(t => t.k === tab) >= 0 && <span className={`tb-ind ${jelly ? 'moving' : ''} ${scrub ? 'scrub' : ''}`} style={{ width: `calc((100% - 8px) / ${TABS.length})`, transform: scrub ? `translateX(${scrub.x}px) scale(1.14, 1.1)` : `translateX(${TABS.findIndex(t => t.k === tab) * 100}%)` }} />}
            {TABS.map((t, i) => (
              <button key={t.k} className={`${tab === t.k ? 'on' : ''} ${scrub && scrub.i === i ? 'hover' : ''}`} onClick={e => { if (e.detail !== 0) return; go(t.k); }}>
                {IC[t.k]}<span>{t.label}</span>
              </button>
            ))}
          </div>
        </nav>
      ) : (
      <nav className="tabbar">
          {TABS.map(t => (
            <button key={t.k} className={tab === t.k ? 'on' : ''} onClick={() => { setToSettings(false); setToSocial(false); setTab(t.k); buzz(6); }}>
              <span className="tb-ic">{t.icon}</span><span>{t.label}</span>
            </button>
          ))}
        </nav>
      )}

      {floats.map(f => (
        <div key={f.id} className="xp-float" style={{ left: f.x, top: f.y }}>
          <b>{f.text}</b>{f.sub && <small>{f.sub}</small>}
        </div>
      ))}

      {perfect && (
        <div className="perfect-fx">
          <div className="pf-box"><small>[ SYSTÈME ]</small><b>Quête journalière terminée</b><span>Bonus +20 % d’XP</span></div>
        </div>
      )}

      {levelUp && (
        <div className="levelup" onClick={() => setLevelUp(null)}>
          <div className="lu-rays" />
          <div className="lu-box">
            <small>[ SYSTÈME ]</small>
            <div className="lu-title">LEVEL UP</div>
            <div className="lu-n">{levelUp - 1} <span>→</span> <b>{levelUp}</b></div>
            {hunterRank(levelUp) !== hunterRank(levelUp - 1)
              ? <div className="lu-rank">Nouveau rang : <RankBadge rank={hunterRank(levelUp)} size="lg" /></div>
              : <p className="muted">Tous tes attributs se renforcent.</p>}
            <button className="btn primary">Continuer</button>
          </div>
        </div>
      )}

      {toasts[0] && (
        <div className="toast" key={toasts[0].id} onClick={() => setToasts(x => x.slice(1))}>
          <span className="toast-ic">{toasts[0].icon}</span>
          <div><small>Succès débloqué</small><b>{toasts[0].title}</b><p>{toasts[0].desc}</p></div>
        </div>
      )}
    </div>
  );
}
