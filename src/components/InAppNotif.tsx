import { useEffect, useRef, useState } from 'react';
import { Portal } from './ui';

/** Une annonce à montrer une seule fois (clé unique). */
export interface Notice { key: string; icon: string; kicker: string; title: string; sub?: string; onTap?: () => void }

const SEEN = 'nmb.seenNotices';
const seen = (): string[] => { try { return JSON.parse(localStorage.getItem(SEEN) || '[]'); } catch { return []; } };
const markSeen = (k: string) => { try { localStorage.setItem(SEEN, JSON.stringify([...seen().filter(x => x !== k), k].slice(-200))); } catch { /* rien */ } };

/** Notification dans l'app : glisse depuis le haut, une à la fois, vue une seule fois. */
export function InAppNotif({ notices }: { notices: Notice[] }) {
  const [cur, setCur] = useState<Notice | null>(null);
  const [out, setOut] = useState(false);
  const timer = useRef<number>(0);
  const startY = useRef<number | null>(null);

  useEffect(() => {
    if (cur) return;
    const done = seen();
    const n = notices.find(x => !done.includes(x.key));
    if (!n) return;
    const t = window.setTimeout(() => { markSeen(n.key); setOut(false); setCur(n); }, 700);
    return () => clearTimeout(t);
  }, [notices.map(n => n.key).join('|'), cur]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!cur) return;
    timer.current = window.setTimeout(close, 6500);
    return () => clearTimeout(timer.current);
  }, [cur]); // eslint-disable-line react-hooks/exhaustive-deps

  function close() { clearTimeout(timer.current); setOut(true); window.setTimeout(() => setCur(null), 320); }
  if (!cur) return null;
  return (
    <Portal>
      <div className={`ian ${out ? 'out' : ''}`} role="status"
        onTouchStart={e => { startY.current = e.touches[0].clientY; }}
        onTouchMove={e => { if (startY.current !== null && e.touches[0].clientY - startY.current < -20) { startY.current = null; close(); } }}
        onClick={() => { cur.onTap?.(); close(); }}>
        <span className="ian-ic">{cur.icon}</span>
        <div className="ian-t"><small>{cur.kicker}</small><b>{cur.title}</b>{cur.sub && <span>{cur.sub}</span>}</div>
        {cur.onTap && <span className="ian-go">›</span>}
      </div>
    </Portal>
  );
}
