import { useState } from 'react';
import type { WhyCard } from '../lib/why';
import { buzz } from '../lib/store';

/** Cartes à retourner : la question devant, la réponse derrière. */
export function WhyCards({ cards, color, label }: { cards: WhyCard[]; color?: string; label?: string }) {
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);
  if (!cards.length) return null;
  const c = cards[i % cards.length];
  const go = (d: number) => { setFlip(false); setI(x => (x + d + cards.length) % cards.length); buzz(6); };
  return (
    <div className="whyc" style={{ ['--wc' as string]: color || 'var(--accent)' }}>
      <button className={`whyc-card ${flip ? 'flip' : ''}`} onClick={() => { setFlip(f => !f); buzz(8); }} aria-label="Retourner la carte">
        <span className="whyc-inner">
          <span className="whyc-face front"><small className="mono">{label ? `${label} · ` : ''}QUESTION</small><b>{c.q}</b><em>touche pour retourner</em></span>
          <span className="whyc-face back"><small className="mono">RÉPONSE</small><span>{c.a}</span></span>
        </span>
      </button>
      {cards.length > 1 && (
        <div className="whyc-nav">
          <button onClick={() => go(-1)} aria-label="Carte précédente">‹</button>
          <span className="mono">{(i % cards.length) + 1} / {cards.length}</span>
          <button onClick={() => go(1)} aria-label="Carte suivante">›</button>
        </div>
      )}
    </div>
  );
}
