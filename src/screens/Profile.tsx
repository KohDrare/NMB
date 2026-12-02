import { useState } from 'react';
import type { State } from '../lib/types';
import type { Computed } from '../lib/game';
import type { Who } from '../lib/account';
import type { SyncState } from '../lib/store';
import { buzz } from '../lib/store';
import { PageHead } from '../components/PageHead';
import { Ring, RankBadge } from '../components/ui';
import { Status } from './Status';
import { ArcMap } from './ArcMap';
import { Settings } from './Settings';
import { Social } from './Social';

/* Profil : toi. Ton niveau, ta fiche joueur, ton arc. Les réglages sont une sous-page (roue en haut à droite). */
export function Profile(p: { state: State; c: Computed; update: (fn: (s: State) => State) => void; replace: (s: State) => void; acct: { user: Who; sync: SyncState }; startSettings?: boolean; startSocial?: boolean }) {
  const { state, c } = p;
  const [seg, setSeg] = useState<'moi' | 'arc'>('moi');
  const [settings, setSettings] = useState(!!p.startSettings);
  const [social, setSocial] = useState(!!p.startSocial);

  if (social) return <Social state={state} c={c} update={p.update} acct={p.acct} onBack={() => { setSocial(false); scrollTo(0, 0); }} />;

  if (settings) return (
    <div className="screen">
      <PageHead title="Réglages" sub="Ton compte, ton apparence et tes données." back="Moi" onBack={() => { setSettings(false); scrollTo(0, 0); }} />
      <Settings {...p} part="profil" />
    </div>
  );

  return (
    <div className="screen">
      <div className="ph-row profile-top">
        <h1 className="screen-title">Moi</h1>
        <button className="icon-btn gear" aria-label="Réglages" onClick={() => { setSettings(true); scrollTo(0, 0); buzz(6); }}>⚙</button>
      </div>

      {/* Carte d'identité du joueur */}
      <div className="me-card">
        <Ring value={c.into / c.need} size={78} stroke={5}><span className="avatar big">{state.profile.avatar}</span></Ring>
        <div className="me-txt">
          <b>{state.profile.name}</b>
          <span>{c.className}</span>
          <span className="me-xp">{c.into} / {c.need} XP vers le niveau {c.level + 1}</span>
          <span className="me-chips"><i>Niveau {c.level}</i><RankBadge rank={c.rank} size="sm" /><i>🔥 {c.streak} j</i></span>
        </div>
      </div>

      <button className="sheet-btn soc-open" onClick={() => { setSocial(true); scrollTo(0, 0); buzz(6); }}>
        <span>👥</span><div><b>Social</b><small>Tes potes et leur progression</small></div><span className="chev">›</span>
      </button>

      <div className="seg">
        <button className={seg === 'moi' ? 'on' : ''} onClick={() => setSeg('moi')}>Mon niveau</button>
        <button className={seg === 'arc' ? 'on' : ''} onClick={() => setSeg('arc')}>Mon programme</button>
      </div>
      {seg === 'moi' ? <Status state={state} c={c} onSettings={() => setSettings(true)} embedded /> : <ArcMap state={state} c={c} embedded />}
    </div>
  );
}
