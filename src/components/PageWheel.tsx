import type React from 'react';
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { createPortal } from 'react-dom';
import { buzz } from '../lib/store';

/* Style Vice : la barre d'onglets devient une « roue d'armes » de pages.
   Il faut garder le doigt appuyé : glisser vers une page puis relâcher y va ; relâcher sans glisser referme la roue. */

export type WheelItem = { k: string; label: string; sub: string; icon: ReactElement };

export function PageWheel({ items, current, onGo }: { items: WheelItem[]; current: string; onGo: (k: string) => void }) {
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(-1);
  const btn = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ sx: number; sy: number; moved: boolean } | null>(null);
  const hoverRef = useRef(-1);
  const cur = items.findIndex(i => i.k === current);
  const N = items.length;

  /* demi-roue : un arc au-dessus du bouton, de gauche (Day) à droite (Moi) */
  // centre de la roue : un peu au-dessus du bouton, pour que les deux bouts de l'arc ne touchent pas le bas de l'écran
  const center = () => { const b = btn.current?.getBoundingClientRect(); return b ? { x: b.left + b.width / 2, y: b.top - 14 } : { x: innerWidth / 2, y: innerHeight - 90 }; };
  const radius = () => { const r = Math.min(innerWidth / 2 - 44, 190); return { rx: r, ry: r }; };   // vrai demi-cercle
  const angleOf = (i: number) => 180 - i * (180 / Math.max(1, N - 1));   // en degrés, 0 = droite, 90 = haut
  const setH = (i: number) => { if (i !== hoverRef.current) { hoverRef.current = i; setHover(i); if (i >= 0) buzz(5); } };

  /* direction du doigt → case de la roue (0 = en haut, sens horaire) */
  const pick = (x: number, y: number) => {
    const c = center(), dx = x - c.x, dy = y - c.y;
    if (Math.hypot(dx, dy) < 46) return -1;
    const { rx, ry } = radius();
    const a = Math.atan2(-dy / ry, dx / rx) * 180 / Math.PI;                       // -180..180, 90 = vers le haut
    if (a < -25 && a > -155) return -1;                                   // doigt sous le bouton : rien
    const deg = a < -90 ? a + 360 : a;
    let best = -1, bd = 1e9;
    for (let i = 0; i < N; i++) { const d = Math.abs(angleOf(i) - deg); if (d < bd) { bd = d; best = i; } }
    return best;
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
    // lâcher = la roue se referme ; on ne change de page que si le doigt a glissé vers une case
    if (d?.moved && hoverRef.current >= 0) choose(hoverRef.current); else close();
  };

  const show = hover >= 0 ? hover : cur;
  const c = open ? center() : { x: 0, y: 0 }, R = open ? radius() : { rx: 0, ry: 0 };

  return (
    <>
      <button ref={btn} className="vw-btn" aria-label="Changer de page" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={close}
        onContextMenu={e => e.preventDefault()}>
        {items[cur]?.icon}<span>{items[cur]?.label ?? 'Menu'}</span>
      </button>

      {open && createPortal(
        <div className="vw" onClick={close} onPointerMove={e => !drag.current && e.pointerType === 'mouse' && setH(pick(e.clientX, e.clientY))}>
          {items.map((it, i) => {
            const a = angleOf(i) * Math.PI / 180;
            return (
              <button key={it.k} className={`vw-tile ${i === hover ? 'hover' : ''} ${i === cur ? 'cur' : ''}`}
                style={{ left: c.x + Math.cos(a) * R.rx, top: c.y - Math.sin(a) * R.ry, animationDelay: `${Math.abs(i - (N - 1) / 2) * 30}ms` }}
                onClick={e => { e.stopPropagation(); choose(i); }}>
                <span className="vw-ic">{it.icon}</span>
                <span className="vw-lbl">{it.label}</span>
              </button>
            );
          })}
          <svg className="vw-rail" style={{ left: c.x - R.rx - 2, top: c.y - R.ry - 2 }} width={R.rx * 2 + 4} height={R.ry + 4}>
            <path d={`M2 ${R.ry + 2} A${R.rx} ${R.ry} 0 0 1 ${R.rx * 2 + 2} ${R.ry + 2}`} />
            {hover >= 0 && (() => { const a = angleOf(hover) * Math.PI / 180; return <line x1={R.rx + 2 + Math.cos(a) * R.rx * .72} y1={R.ry + 2 - Math.sin(a) * R.ry * .72} x2={R.rx + 2 + Math.cos(a) * (R.rx - 40)} y2={R.ry + 2 - Math.sin(a) * (R.ry - 40)} />; })()}
          </svg>
          <div className="vw-center" style={{ top: c.y - R.ry * 0.5 }}>
            <b>{items[show]?.label}</b>
            <small>{items[show]?.sub}</small>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
