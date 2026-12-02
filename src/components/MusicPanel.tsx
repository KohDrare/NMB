import { useEffect, useRef, useState } from 'react';
import type { State } from '../lib/types';
import { Panel } from './ui';
import { addTracks, listTracks, nowPlaying, onMusic, refreshMusic, removeTrack, skip, type Track } from '../lib/music';

/* Style Vice : choisir sa musique de fond (fichiers du téléphone, gardés sur l'appareil). */
export function MusicPanel({ state, update }: { state: State; update: (fn: (s: State) => State) => void }) {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [, tick] = useState(0);
  const file = useRef<HTMLInputElement>(null);
  const reload = () => listTracks().then(setTracks);
  useEffect(() => { reload(); return onMusic(() => tick(n => n + 1)); }, []);
  const m = state.music || {};
  const set = (p: Partial<NonNullable<State['music']>>) => update(s => ({ ...s, music: { ...s.music, ...p } }));
  const playing = nowPlaying();

  return (
    <Panel label="Musique de fond">
      <p className="muted small">Choisis tes morceaux depuis ton téléphone. Ils restent sur cet appareil, rien n’est envoyé en ligne.</p>
      {tracks.length > 0 && (
        <div className="lg-rows mu-list">
          {tracks.map(t => (
            <div key={t.id} className={`lg-row mu-row ${m.track === t.id ? 'on' : ''}`}>
              <button className="mu-pick" onClick={() => set({ track: t.id, on: true })}>
                <span className="mu-ic">{playing === t.name ? '♫' : '♪'}</span>
                <span className="lg-txt"><b>{t.name}</b>{playing === t.name && <small>En lecture</small>}</span>
              </button>
              <button className="icon-btn" aria-label="Retirer" onClick={async () => { await removeTrack(t.id); if (m.track === t.id) set({ track: undefined }); reload(); }}>✕</button>
            </div>
          ))}
        </div>
      )}
      <input ref={file} type="file" accept=".mp3,.m4a,.aac,.wav,.ogg,.flac,audio/mpeg,audio/mp4,audio/x-m4a,audio/wav,audio/*" multiple hidden onChange={async e => { if (e.target.files?.length) { await addTracks(e.target.files); e.target.value = ''; await reload(); if (m.on) await refreshMusic(); else set({ on: true }); } }} />
      <div className="row-btns" style={{ marginTop: 10 }}>
        <button className="btn ghost" onClick={() => file.current?.click()}>＋ Ajouter des musiques</button>
        {tracks.length > 0 && <button className="btn primary" onClick={() => set({ on: !m.on })}>{m.on ? 'Couper' : 'Lancer'}</button>}
        {m.on && tracks.length > 1 && <button className="btn ghost" onClick={skip}>Suivante ›</button>}
      </div>
      <p className="muted small" style={{ marginTop: 8 }}>Le bouton ♪ à gauche du menu coupe et relance la musique partout dans l’app.</p>
    </Panel>
  );
}
