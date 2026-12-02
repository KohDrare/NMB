import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { buzz } from '../lib/store';
import { musicInfo, onMusic, prev, seek, setVolume, skip } from '../lib/music';

/* Vinyle façon coucher de soleil : sillons, étiquette rose-orange, reflet */
export const Vinyl = ({ size = 34 }: { size?: number }) => (
  <svg className="vinyl" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <radialGradient id="vnDisc" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#2a1036" /><stop offset="1" stopColor="#0c0310" /></radialGradient>
      <linearGradient id="vnLabel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff6fb5" /><stop offset=".6" stopColor="#ff9a5c" /><stop offset="1" stopColor="#ffc65c" /></linearGradient>
      <linearGradient id="vnShine" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".35" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /></linearGradient>
    </defs>
    <circle cx="32" cy="32" r="31" fill="url(#vnDisc)" />
    {[27, 24, 21, 18].map(r => <circle key={r} cx="32" cy="32" r={r} fill="none" stroke="#ffffff" strokeOpacity=".09" strokeWidth=".8" />)}
    <path d="M32 3 A29 29 0 0 1 59 24" fill="none" stroke="#ff6fb5" strokeOpacity=".45" strokeWidth="1.4" strokeLinecap="round" />
    <circle cx="32" cy="32" r="12" fill="url(#vnLabel)" />
    <path d="M23 30 h18 M24.5 34 h15" stroke="#1c0828" strokeOpacity=".35" strokeWidth="1.2" />
    <circle cx="32" cy="32" r="2.2" fill="#0c0310" />
    <circle cx="32" cy="32" r="31" fill="url(#vnShine)" />
  </svg>
);

const mmss = (t: number) => !isFinite(t) || t <= 0 ? '0:00' : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

/* Bouton ♪ (style Vice) : un toucher coupe / relance, un appui long ouvre le mini lecteur. */
export function MusicButton({ on, toggle }: { on: boolean; toggle: () => void }) {
  const [open, setOpen] = useState(false);
  const [info, setInfo] = useState(musicInfo);
  const [drag, setDrag] = useState<number | null>(null);
  const timer = useRef(0), long = useRef(false);

  useEffect(() => {
    const up = () => setInfo(musicInfo());
    const off = onMusic(up);
    const t = open ? setInterval(up, 400) : 0;
    return () => { off(); clearInterval(t); };
  }, [open]);

  const down = () => { long.current = false; timer.current = window.setTimeout(() => { long.current = true; setOpen(true); buzz([10, 30, 10]); }, 420); };
  const up = () => { clearTimeout(timer.current); if (!long.current) { toggle(); buzz(8); } };

  const t = drag ?? info.time;
  return (
    <>
      <button className={`vw-music ${on ? 'on' : ''}`} aria-label="Musique (appui long : lecteur)"
        onPointerDown={down} onPointerUp={up} onPointerLeave={() => clearTimeout(timer.current)} onContextMenu={e => e.preventDefault()}>
        <Vinyl />
      </button>
      {open && createPortal(
        <div className="mm-back" onClick={() => setOpen(false)}>
          <div className="mm" onClick={e => e.stopPropagation()}>
            <div className="mm-top">
              <span className={`mm-disc ${info.playing ? 'spin' : ''}`}><Vinyl size={46} /></span>
              <div className="mm-tx"><small>{info.playing ? 'En lecture' : on ? 'Touche l’écran pour lancer' : 'Musique coupée'}</small><b>{info.name || (info.count ? 'Prêt' : 'Aucun morceau')}</b></div>
              <button className="mm-x" aria-label="Fermer" onClick={() => setOpen(false)}>✕</button>
            </div>
            <input className="mm-seek" type="range" min={0} max={Math.max(1, info.dur)} step={0.5} value={Math.min(t, info.dur || 1)}
              onChange={e => setDrag(Number(e.target.value))} onPointerUp={() => { if (drag !== null) { seek(drag); setDrag(null); } }} onTouchEnd={() => { if (drag !== null) { seek(drag); setDrag(null); } }}
              style={{ ['--p' as string]: `${info.dur ? (t / info.dur) * 100 : 0}%` }} />
            <div className="mm-times"><span>{mmss(t)}</span><span>-{mmss(Math.max(0, info.dur - t))}</span></div>
            <div className="mm-ctrl">
              <button aria-label="Précédent" onClick={() => { prev(); buzz(6); }}>⏮</button>
              <button className="mm-play" aria-label={on ? 'Pause' : 'Lecture'} onClick={() => { toggle(); buzz(8); }}>{on ? '❚❚' : '▶'}</button>
              <button aria-label="Suivant" onClick={() => { skip(); buzz(6); }}>⏭</button>
            </div>
            <label className="mm-vol"><span>🔈</span>
              <input type="range" min={0} max={1} step={0.01} value={info.vol} onChange={e => { setVolume(Number(e.target.value)); setInfo(musicInfo()); }}
                style={{ ['--p' as string]: `${info.vol * 100}%` }} />
              <span>🔊</span>
            </label>
          </div>
        </div>, document.body)}
    </>
  );
}
