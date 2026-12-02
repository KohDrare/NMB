import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { buzz } from '../lib/store';
import { musicInfo, onMusic, prev, seek, setVolume, skip } from '../lib/music';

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
        {on ? '♫' : '♪'}
      </button>
      {open && createPortal(
        <div className="mm-back" onClick={() => setOpen(false)}>
          <div className="mm" onClick={e => e.stopPropagation()}>
            <div className="mm-top">
              <span className={`mm-disc ${info.playing ? 'spin' : ''}`}>♫</span>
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
