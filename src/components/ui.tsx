import { createPortal } from 'react-dom';
import type { ReactNode } from 'react';
import type { Rank } from '../lib/types';

/* « NOTE DU JOUR » → « Note du jour » : pas de surtitres en capitales */
const sentence = (t: string) => t === t.toUpperCase() ? t.charAt(0) + t.slice(1).toLowerCase() : t;

export function Panel({ label, children, className = '', right }: { label?: string; children: ReactNode; className?: string; right?: ReactNode }) {
  return (
    <section className={`panel ${className}`}>
      <i className="corner tl" /><i className="corner tr" /><i className="corner bl" /><i className="corner br" />
      {label && <header className="panel-label"><span>{sentence(label)}</span>{right}</header>}
      {children}
    </section>
  );
}

export function RankBadge({ rank, size = 'md' }: { rank: Rank; size?: 'sm' | 'md' | 'lg' }) {
  return <span className={`rank rank-${rank} rank-${size}`}>{rank}</span>;
}

export function Bar({ value, max = 1, color, thin }: { value: number; max?: number; color?: string; thin?: boolean }) {
  const p = Math.max(0, Math.min(1, max ? value / max : 0));
  return (
    <div className={`bar ${thin ? 'thin' : ''}`}>
      <div className="bar-fill" style={{ width: `${p * 100}%`, ...(color ? { background: color, boxShadow: `0 0 10px ${color}88` } : {}) }} />
    </div>
  );
}

export function Ring({ value, size = 64, stroke = 5, children }: { value: number; size?: number; stroke?: number; children?: ReactNode }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, value));
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,.08)" strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--accent)" strokeWidth={stroke} fill="none"
          strokeDasharray={c} strokeDashoffset={c * (1 - p)} strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset .6s cubic-bezier(.2,.8,.2,1)', filter: 'drop-shadow(0 0 4px var(--glow))' }}
          transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <div className="ring-inner">{children}</div>
    </div>
  );
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  if (!open) return null;
  // rendu au niveau de l'écran : un parent avec transform / filtre ne peut plus le coincer dans la page
  return createPortal(
    <div className="modal-back" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <i className="corner tl" /><i className="corner tr" /><i className="corner bl" /><i className="corner br" />
        {title && <header className="modal-head"><span>{title}</span><button className="icon-btn" onClick={onClose} aria-label="Fermer">✕</button></header>}
        <div className="modal-body">{children}</div>
      </div>
    </div>,
    document.body
  );
}

export function Chip({ active, onClick, children, color }: { active?: boolean; onClick?: () => void; children: ReactNode; color?: string }) {
  return (
    <button type="button" className={`chip ${active ? 'on' : ''}`} onClick={onClick}
      style={active && color ? { borderColor: color, color, boxShadow: `0 0 12px ${color}44 inset` } : undefined}>
      {children}
    </button>
  );
}

/** Affiche son contenu au niveau de l'écran (document.body) : une fenêtre ne reste jamais coincée dans un bloc. */
export function Portal({ children }: { children: ReactNode }) { return createPortal(children, document.body); }
