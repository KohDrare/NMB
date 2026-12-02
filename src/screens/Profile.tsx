import { useState } from 'react';
import type { State } from '../lib/types';
import type { Computed } from '../lib/game';
import type { Who } from '../lib/account';
import type { SyncState } from '../lib/store';
import { buzz } from '../lib/store';
import { ACHIEVEMENTS, STATS, STAT_KEYS, evalDay, insights } from '../lib/game';
import { CLASSES } from '../lib/quiz';
import { PageHead } from '../components/PageHead';
import { Portal, RankBadge } from '../components/ui';
import { ProfileSheet } from '../components/ProfileSheet';
import { ArcMap } from './ArcMap';
import { Settings } from './Settings';
import { Social } from './Social';

/* =====================================================================
   Moi : l'écran du personnage, comme dans un jeu.
   Le héros (niveau, XP, rang) → les chiffres qui comptent → les 6 attributs
   → aujourd'hui → les succès à collectionner → ce que tes jours racontent → le menu.
   ===================================================================== */
type Sub = 'social' | 'settings' | 'programme' | null;

export function Profile(p: { state: State; c: Computed; update: (fn: (s: State) => State) => void; replace: (s: State) => void; acct: { user: Who; sync: SyncState }; startSettings?: boolean; startSocial?: boolean }) {
  const { state, c } = p;
  const [sub, setSub] = useState<Sub>(p.startSettings ? 'settings' : p.startSocial ? 'social' : null);
  const [sheet, setSheet] = useState(false);
  const [ach, setAch] = useState<string | null>(null);
  const go = (s: Sub) => { setSub(s); scrollTo(0, 0); buzz(6); };
  const back = () => { setSub(null); scrollTo(0, 0); };

  if (sub === 'social') return <Social state={state} c={c} update={p.update} acct={p.acct} onBack={back} />;
  if (sub === 'settings') return (
    <div className="screen">
      <PageHead title="Réglages" sub="Ton compte, ton apparence et tes données." back="Moi" onBack={back} />
      <Settings {...p} part="profil" />
    </div>
  );
  if (sub === 'programme') return (
    <div className="screen">
      <PageHead title="Mon programme" sub={`${state.arc.name}, ${state.arc.length} jours`} back="Moi" onBack={back} />
      <ArcMap state={state} c={c} embedded />
    </div>
  );

  const cls = CLASSES[state.profile.classKey || ''] || CLASSES.eveille;
  const top = STATS[c.topStat];
  const maxS = Math.max(10, ...STAT_KEYS.map(k => c.stats[k]));
  const weak = [...STAT_KEYS].sort((a, b) => c.stats[a] - c.stats[b])[0];
  const today = evalDay(state, c.today);
  const unlocked = ACHIEVEMENTS.filter(a => a.test(state, c));
  const locked = ACHIEVEMENTS.filter(a => !unlocked.includes(a));
  const ins = insights(state, c).slice(0, 3);
  const pct = c.need ? c.into / c.need : 0;
  const arcPct = Math.min(1, Math.max(0, c.arcDay / state.arc.length));

  return (
    <div className="screen me">
      <div className="ph-row profile-top">
        <h1 className="screen-title">Moi</h1>
        <button className="icon-btn gear" aria-label="Réglages" onClick={() => go('settings')}>⚙</button>
      </div>

      {/* ---------- Le héros ---------- */}
      <section className="me-hero" style={{ ['--hc' as string]: top.color }}>
        <div className="me-hero-glow" />
        <div className="me-hero-top">
          <div className="me-av">
            <svg viewBox="0 0 100 100" className="me-av-ring"><circle cx="50" cy="50" r="46" className="bg" /><circle cx="50" cy="50" r="46" className="fg" style={{ strokeDasharray: `${pct * 289} 289` }} /></svg>
            <span className="me-av-ic">{state.profile.avatar}</span>
          </div>
          <div className="me-id">
            <small className="me-cls">{cls.sigil} {cls.name}</small>
            <b className="me-name">{state.profile.name}</b>
            <span className="me-title">{c.className}</span>
          </div>
          <div className="me-lvl">
            <small>NIV.</small>
            <b>{c.level}</b>
            <RankBadge rank={c.rank} size="sm" />
          </div>
        </div>
        <div className="me-xp">
          <div className="me-xp-bar"><i style={{ width: `${pct * 100}%` }} /></div>
          <div className="me-xp-t"><span>{c.into} / {c.need} XP</span><span>{c.need - c.into} XP avant le niveau {c.level + 1}</span></div>
        </div>
        {state.profile.why && <p className="me-why">« {state.profile.why} »</p>}
      </section>

      {/* ---------- Les chiffres qui comptent ---------- */}
      <div className="me-hud">
        <div className="me-tile fire"><span>🔥</span><b>{c.streak}</b><small>jours de série</small></div>
        <div className="me-tile"><span>🏆</span><b>{c.bestStreak}</b><small>record</small></div>
        <div className="me-tile"><span>⭐</span><b>{c.perfectDays}</b><small>jours parfaits</small></div>
        <div className="me-tile"><span>⚔️</span><b>{c.totalQuests}</b><small>quêtes faites</small></div>
      </div>

      {/* ---------- Aujourd'hui + l'arc ---------- */}
      <div className="me-now">
        <div className="me-now-ring" style={{ ['--p' as string]: String(today.scheduled ? today.done / today.scheduled : 0) }}>
          <b>{today.done}<small>/{today.scheduled}</small></b>
        </div>
        <div className="me-now-txt">
          <b>{today.scheduled === 0 ? 'Jour de repos' : today.perfect ? 'Journée parfaite' : today.held ? 'Journée tenue' : 'Aujourd’hui'}</b>
          <small>{today.scheduled ? `${today.done} quête${today.done > 1 ? 's' : ''} sur ${today.scheduled}, +${today.xp} XP` : 'Rien de prévu, récupère.'}</small>
          <div className="me-arc"><div className="me-arc-bar"><i style={{ width: `${arcPct * 100}%` }} /></div><span>Jour {Math.min(c.arcDay, state.arc.length)} / {state.arc.length}</span></div>
        </div>
      </div>

      {/* ---------- L'arc : les chiffres et la carte jour par jour ---------- */}
      <h2 className="me-h">{state.arc.name}</h2>
      <ArcMap state={state} c={c} embedded />

      {/* ---------- Attributs ---------- */}
      <h2 className="me-h">Attributs</h2>
      <div className="me-attrs">
        {STAT_KEYS.map(k => {
          const s = STATS[k], v = c.stats[k];
          return (
            <div key={k} className={`me-attr ${k === c.topStat ? 'top' : ''} ${k === weak && k !== c.topStat ? 'weak' : ''}`} style={{ ['--ac' as string]: s.color }}>
              <div className="me-attr-h"><span className="me-attr-ic">{s.icon}</span><b>{v}</b></div>
              <span className="me-attr-n">{s.label}</span>
              <div className="me-attr-bar"><i style={{ width: `${Math.max(4, v / maxS * 100)}%` }} /></div>
              {k === c.topStat && <em>Point fort</em>}
              {k === weak && k !== c.topStat && <em>À travailler</em>}
            </div>
          );
        })}
      </div>

      {/* ---------- Succès ---------- */}
      <div className="me-h-row"><h2 className="me-h">Succès</h2><span className="me-count">{unlocked.length} / {ACHIEVEMENTS.length}</span></div>
      <div className="me-ach">
        {unlocked.map(a => <button key={a.id} className="me-badge on" onClick={() => setAch(ach === a.id ? null : a.id)}><span>{a.icon}</span><small>{a.title}</small></button>)}
        {locked.map(a => <button key={a.id} className="me-badge" onClick={() => setAch(ach === a.id ? null : a.id)}><span>🔒</span><small>???</small></button>)}
      </div>
      {ach && (() => { const a = ACHIEVEMENTS.find(x => x.id === ach)!; const on = unlocked.includes(a); return <p className="me-ach-d">{on ? <><b>{a.icon} {a.title}</b> · {a.desc}</> : 'Succès caché. Continue, tu le découvriras.'}</p>; })()}

      {/* ---------- Ce que tes jours racontent ---------- */}
      {ins.length > 0 && <>
        <h2 className="me-h">Ce que tes jours racontent</h2>
        <div className="me-ins">
          {ins.map((x, i) => <div key={i} className={`me-in ${x.tone || ''}`}><span>{x.icon}</span><p>{x.text}</p></div>)}
        </div>
      </>}

      {/* ---------- Menu ---------- */}
      <div className="me-menu">
        <button onClick={() => go('social')}><span>👥</span><div><b>Social</b><small>Tes potes et leur progression</small></div><i>›</i></button>
        <button onClick={() => setSheet(true)}><span>📋</span><div><b>Ma fiche joueur</b><small>Pourquoi ton programme est comme ça</small></div><i>›</i></button>
        <button onClick={() => go('settings')}><span>⚙️</span><div><b>Réglages</b><small>Compte, style, notifications, données</small></div><i>›</i></button>
      </div>

      {sheet && <Portal><div className="modal-back" onClick={() => setSheet(false)}><div className="modal" onClick={e => e.stopPropagation()}><header className="modal-head"><span>FICHE JOUEUR</span><button className="icon-btn" onClick={() => setSheet(false)}>✕</button></header><ProfileSheet profile={state.profile} quests={state.quests} length={state.arc.length} /></div></div></Portal>}
    </div>
  );
}
