import type { State } from '../lib/types';
import type { Computed } from '../lib/game';
import { Agenda } from './Agenda';

/* Calendrier : tes jours passés et à venir, tes rendez-vous. */
export function Calendrier(p: { state: State; c: Computed; update: (fn: (s: State) => State) => void }) {
  return (
    <div className="screen">
      <Agenda {...p} part="calendrier" />
    </div>
  );
}
