import type React from 'react';
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { createPortal } from 'react-dom';
import { buzz } from '../lib/store';

/* Style Vice : la barre d'onglets devient une « roue d'armes » de pages.
   Toucher le bouton ouvre la roue ; garder le doigt appuyé et glisser vers une page, puis relâcher, y va directement. */

export type WheelItem = { k: string; label: string; sub: string; icon: ReactElement };

export function PageWheel({ items, current, onGo }: { items: WheelItem[]; current: string; onGo: (k: string) => void }) {
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(-1);
  const drag = useRef<{ sx: number; sy: number; moved: boolean } | null>(null);
  const hoverRef = useRef(-1);
  const cur = items.findIndex(i => i.k === current);
  const N = items.length;

  const center = () => ({ x: innerWidth / 2, y: innerHeight * 0.46 });
  const radius = () => Math.min(innerWidth * 0.34, 150);
  const setH = (i: number) => { if (i !== hoverRef.current) { hoverRef.current = i; setHover(i); if (i >= 0) buzz(5); } };

  /* direction du doigt → case de la roue (0 = en haut, sens horaire) */
  const pick = (x: number, y: number) => {
    const c = center(), dx = x - c.x, dy = y - c.y;
    if (Math.hypot(dx, dy) < 44) return -1;
    const a = (Math.atan2(dy, dx) * 180 / Math.PI + 90 + 360) % 360;
    return Math.round(a / (360 / N)) % N;
  };

  const close = () => { setOpen(false); setH(-1); drag.current = null; };
  const choose = (i: number) => { if (i >= 0) { onGo(items[i].k); buzz([8, 30, 8]); } close(); };

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && close();
    addEventListener('keydown', k);
    document.documentElement.classList.add('wheel-open');
    return () => { removeEventListener('keydown', k); document.documentElement.classList.remove('wheel-open'); };
  }, [open]);

  const down = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { sx: e.clientX, sy: e.clientY, moved: false };
    setOpen(true); setH(cur); buzz(10);
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 14) d.moved = true;
    if (d.moved) setH(pick(e.clientX, e.clientY));
  };
  const up = () => {
    const d = drag.current; drag.current = null;
    if (d?.moved) { if (hoverRef.current >= 0) choose(hoverRef.current); else close(); }
    // simple toucher : la roue reste ouverte, on choisit en touchant une case
  };

  const show = hover >= 0 ? hover : cur;
  const c = open ? center() : { x: 0, y: 0 }, R = open ? radius() : 0;

  return (
    <>
      <button className="vw-btn" aria-label="Changer de page" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={close}
        onContextMenu={e => e.preventDefault()}>
        {items[cur]?.icon}<span>{items[cur]?.label ?? 'Menu'}</span>
      </button>

      {open && createPortal(
        <div className="vw" onClick={close} onPointerMove={e => !drag.current && e.pointerType === 'mouse' && setH(pick(e.clientX, e.clientY))}>
          <div className="vw-top"><b>Pages</b></div>
          {items.map((it, i) => {
            const a = (i * 360 / N - 90) * Math.PI / 180;
            return (
              <button key={it.k} className={`vw-tile ${i === hover ? 'hover' : ''} ${i === cur ? 'cur' : ''}`}
                style={{ left: c.x + Math.cos(a) * R, top: c.y + Math.sin(a) * R, animationDelay: `${i * 22}ms` }}
                onClick={e => { e.stopPropagation(); choose(i); }}>
                <span className="vw-ic">{it.icon}</span>
                <span className="vw-lbl">{it.label}</span>
              </button>
            );
          })}
          <div className="vw-center" style={{ top: c.y }}>
            <b>{items[show]?.label}</b>
            <small>{items[show]?.sub}</small>
          </div>
          <p className="vw-hint">Glisse vers une page et relâche</p>
        </div>,
        document.body,
      )}
    </>
  );
}
