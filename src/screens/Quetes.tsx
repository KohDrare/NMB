import { useState } from 'react';
import type { State } from '../lib/types';
import type { Computed } from '../lib/game';
import type { Who } from '../lib/account';
import type { SyncState } from '../lib/store';
import { PageHead } from '../components/PageHead';
import { Settings } from './Settings';
import { Agenda } from './Agenda';

/* Quêtes : ton programme. La liste de tes quêtes et tes objectifs. */
export function Quetes(p: { state: State; c: Computed; update: (fn: (s: State) => State) => void; replace: (s: State) => void; acct: { user: Who; sync: SyncState } }) {
  const [seg, setSeg] = useState<'quetes' | 'objectifs'>('quetes');
  return (
    <div className="screen">
      <PageHead title="Quêtes" sub="Ton programme : tes quêtes et tes objectifs." />
      <div className="seg">
        <button className={seg === 'quetes' ? 'on' : ''} onClick={() => setSeg('quetes')}>Mes quêtes</button>
        <button className={seg === 'objectifs' ? 'on' : ''} onClick={() => setSeg('objectifs')}>Objectifs</button>
      </div>
      {seg === 'quetes' ? <Settings {...p} part="quetes" /> : <Agenda state={p.state} c={p.c} update={p.update} part="objectifs" />}
    </div>
  );
}
