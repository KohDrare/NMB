import { useEffect, useMemo, useState } from 'react';
import { useStore, applyTheme, buzz } from './lib/store';
import { ACHIEVEMENTS, compute, hunterRank, type Achievement } from './lib/game';
import { Onboarding } from './screens/Onboarding';
import { Today } from './screens/Today';
import { ArcMap } from './screens/ArcMap';
import { Status } from './screens/Status';
import { Settings } from './screens/Settings';
import { Agenda } from './screens/Agenda';
import { Code } from './screens/Code';
import { RankBadge } from './components/ui';

type Tab = 'today' | 'agenda' | 'code' | 'status' | 'arc' | 'settings';
interface Float { id: number; x: number; y: number; text: string; sub?: string }

const TABS: { k: Tab; label: string; icon: string }[] = [
  { k: 'today', label: 'Quêtes', icon: '⚔' },
  { k: 'agenda', label: 'Agenda', icon: '▦' },
  { k: 'code', label: 'Rise', icon: '☯' },
  { k: 'status', label: 'Statut', icon: '◉' },
  { k: 'arc', label: 'Arc', icon: '◈' },
];

export default function App() {
  const [state, update, replace, acct] = useStore();
  const [tab, setTab] = useState<Tab>('today');
  const [floats, setFloats] = useState<Float[]>([]);
  const [perfect, setPerfect] = useState(false);
  const [levelUp, setLevelUp] = useState<number | null>(null);
  const [toasts, setToasts] = useState<Achievement[]>([]);
  const c = useMemo(() => compute(state), [state]);

  useEffect(() => applyTheme(state.theme), [state.theme]);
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
        {tab === 'today' && <Today state={state} c={c} update={update} onXp={onXp} onSettings={() => setTab('settings')} onCode={() => setTab('code')} />}
        {tab === 'agenda' && <Agenda state={state} c={c} update={update} />}
        {tab === 'code' && <Code state={state} c={c} update={update} />}
        {tab === 'arc' && <ArcMap state={state} c={c} />}
        {tab === 'status' && <Status state={state} c={c} onSettings={() => setTab('settings')} />}
        {tab === 'settings' && <Settings state={state} c={c} update={update} replace={replace} acct={acct} />}
      </main>

      <nav className="tabbar">
        {TABS.map(t => (
          <button key={t.k} className={tab === t.k ? 'on' : ''} onClick={() => { setTab(t.k); buzz(6); }}>
            <span className="tb-ic">{t.icon}</span><span>{t.label}</span>
          </button>
        ))}
      </nav>

      {floats.map(f => (
        <div key={f.id} className="xp-float" style={{ left: f.x, top: f.y }}>
          <b>{f.text}</b>{f.sub && <small>{f.sub}</small>}
        </div>
      ))}

      {perfect && (
        <div className="perfect-fx">
          <div className="pf-box"><small>[ SYSTÈME ]</small><b>QUÊTE JOURNALIÈRE TERMINÉE</b><span>Bonus +20 % d’XP</span></div>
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
          <div><small>SUCCÈS DÉBLOQUÉ</small><b>{toasts[0].title}</b><p>{toasts[0].desc}</p></div>
        </div>
      )}
    </div>
  );
}
