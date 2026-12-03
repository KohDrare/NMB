import { useRef, useState } from 'react';
import type { Quest, State, ThemeKey } from '../lib/types';
import type { Computed } from '../lib/game';
import { PRESETS, RANK_XP, STATS, effective } from '../lib/game';
import { PHASES, phaseOf } from '../lib/program';
import { DAY_SHORT, diffDays, todayKey } from '../lib/dates';
import { THEMES, freshState, migrate, uid } from '../lib/store';
import { Chip, Modal, Panel, RankBadge } from '../components/ui';
import { QuestEditor } from '../components/QuestEditor';
import { QuestDetail } from '../components/QuestDetail';
import { ProgramBuilder } from '../components/ProgramBuilder';
import { AccountPanel } from '../components/AccountPanel';
import { MusicPanel } from '../components/MusicPanel';
import { NotifPanel } from '../components/NotifPanel';
import type { Who } from '../lib/account';
import type { SyncState } from '../lib/store';

const AVATARS = ['🗡️', '🐺', '🐉', '🦅', '🦁', '🥷', '👁️', '⚡', '🌑', '🔥', '🌊', '🪐'];

const daysLabel = (d: number[]) => d.length === 7 ? 'Tous les jours'
  : [1, 2, 3, 4, 5].every(x => d.includes(x)) && d.length === 5 ? 'En semaine'
  : [1, 2, 3, 4, 5, 6, 0].filter(x => d.includes(x)).map(x => DAY_SHORT[x]).join(', ');

export function Settings({ state, c, update, replace, acct, part }: {
  part?: 'quetes' | 'profil';
  state: State; c: Computed; acct: { user: Who; sync: SyncState };
  update: (fn: (s: State) => State) => void;
  replace: (s: State) => void;
}) {
  const [editing, setEditing] = useState<Partial<Quest> | null>(null);
  const [guide, setGuide] = useState<Quest | null>(null);
  const [presetOpen, setPresetOpen] = useState(false);
  const [newArc, setNewArc] = useState(false);
  const [newLen, setNewLen] = useState(state.arc.length);
  const [resetOpen, setResetOpen] = useState(false);
  const [info, setInfo] = useState('');
  const flash = (m: string) => { setInfo(m); setTimeout(() => setInfo(''), 3000); };
  const fileRef = useRef<HTMLInputElement>(null);
  const active = state.quests.filter(q => !q.archived);
  const off = diffDays(state.arc.start, todayKey());
  const [redo, setRedo] = useState(false);
  const [builder, setBuilder] = useState(false);
  const restart = () => {
    const arcXp = c.days.reduce((s, d) => s + d.xp, 0);
    update(s => ({ ...s, onboarded: false, pastArcs: arcXp > 0 ? [...s.pastArcs, { ...s.arc, xp: arcXp, perfect: c.perfectDays }] : s.pastArcs, quests: [] }));
  };

  const save = (q: Partial<Quest>) => {
    const off = diffDays(state.arc.start, todayKey());
    if (q.id && q.stages?.length) {
      const st = { from: Math.max(0, off), name: q.name!, days: q.days!, rank: q.rank!, target: q.target, level: q.stages[q.stages.length - 1].level, custom: true };
      const kept = q.stages.filter(x => x.from < st.from);
      update(s => ({ ...s, quests: s.quests.map(x => x.id === q.id ? { ...x, ...q, stages: [...kept, st] } as Quest : x) }));
      setEditing(null); return;
    }
    update(s => q.id
      ? { ...s, quests: s.quests.map(x => x.id === q.id ? { ...x, ...q } as Quest : x) }
      : { ...s, quests: [...s.quests, { ...(q as Quest), id: uid(), createdAt: todayKey() + new Date().toISOString().slice(10) }] });
    setEditing(null);
  };
  const archive = (id: string) => { update(s => ({ ...s, quests: s.quests.map(x => x.id === id ? { ...x, archived: true } : x) })); setEditing(null); };

  const exportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `nmb-sauvegarde-${todayKey()}.json`;
    try { a.click(); } catch { /* téléchargement bloqué */ }
  };
  const copyData = () => {
    navigator.clipboard?.writeText(JSON.stringify(state)).then(() => flash('Sauvegarde copiée ✓'), () => flash('Copie impossible ici'));
  };
  const importData = (f: File) => {
    f.text().then(t => {
      try { const s = JSON.parse(t); if (s.arc && s.quests) { replace(migrate(s)); flash('Sauvegarde importée ✓'); } else flash('Fichier invalide'); }
      catch { flash('Fichier invalide'); }
    });
  };

  const startNewArc = () => {
    const arcXp = c.days.reduce((s, d) => s + d.xp, 0);
    update(s => ({
      ...s,
      pastArcs: [...s.pastArcs, { ...s.arc, xp: arcXp, perfect: c.perfectDays }],
      arc: { id: uid(), name: `Arc ${s.pastArcs.length + 2}`, start: todayKey(), length: newLen },
      quests: s.quests.map(q => ({ ...q, createdAt: q.archived ? q.createdAt : todayKey() + 'T00:00:00.000Z' })),
    }));
    setNewArc(false);
  };

  return (
    <div className="screen">
      {!part && <h1 className="screen-title">Réglages</h1>}
      {part !== 'quetes' && <AccountPanel user={acct.user} sync={acct.sync} />}
      {part !== 'profil' && <>

      <Panel label="QUÊTES" right={<span className="mono small">{active.length}</span>}>
        <div className="qlist">
          {active.map(q0 => {
            const locked = !!q0.stages && q0.stages[0].from > off;
            const q = (locked ? { ...q0, name: q0.stages![0].name, days: q0.stages![0].days, rank: q0.stages![0].rank, target: q0.stages![0].target } : effective(state, q0, todayKey())) || q0;
            const nextSt = q0.stages?.find(x => x.from > off && x !== q0.stages![0]);
            return (
              <div role="button" tabIndex={0} key={q.id} className={`qrow ${locked ? 'locked' : ''}`} onClick={() => setEditing(q)}>
                <span className="q-icon">{locked ? '🔒' : q.icon}</span>
                <span className="q-body">
                  <span className="q-name">{q.name}{q.kind === 'count' ? ` ${q.target} ${q.unit}` : ''}</span>
                  <span className="q-meta">
                    <span style={{ color: STATS[q.stat].color }}>{STATS[q.stat].label}</span>
                    <span>{daysLabel(q.days)}</span>
                    {locked && <span>débloquée J{q0.stages![0].from + 1}</span>}
                    {!locked && nextSt && <span>⬆ J{nextSt.from + 1}</span>}
                  </span>
                </span>
                <RankBadge rank={q.rank} size="sm" />
                <button className="g-btn" onClick={e => { e.stopPropagation(); setGuide(q); }} aria-label="Guide">📖</button>
                <span className="chev">›</span>
              </div>
            );
          })}
        </div>
        <div className="row-btns">
          <button className="btn primary" onClick={() => setEditing({})}>+ Créer une quête</button>
          <button className="btn ghost" onClick={() => setPresetOpen(true)}>Catalogue</button>
        </div>
      </Panel>

      <Panel label="MON PROGRAMME">
        <p className="muted small">Phase {phaseOf(Math.max(0, off), state.arc.length) + 1}, {PHASES[phaseOf(Math.max(0, off), state.arc.length)].name}. Intensité : {state.profile.intensity}. Le détail est dans Moi → Ma fiche joueur.</p>
        <div className="row-btns" style={{ marginTop: 10 }}>
          <button className="btn ghost" onClick={() => setBuilder(true)}>🛠️ Construire moi-même</button>
          <button className="btn ghost" onClick={() => setRedo(true)}>Refaire le questionnaire</button>
        </div>
      </Panel>

      </>}
      {part !== 'quetes' && <>
      <Panel label="PROFIL">
        <label className="field"><span>Nom</span>
          <input value={state.profile.name} onChange={e => update(s => ({ ...s, profile: { ...s.profile, name: e.target.value } }))} maxLength={20} />
        </label>
        <div className="field"><span>Emblème</span>
          <div className="icon-grid">
            {AVATARS.map(a => <button key={a} className={`icon-pick ${state.profile.avatar === a ? 'on' : ''}`} onClick={() => update(s => ({ ...s, profile: { ...s.profile, avatar: a } }))}>{a}</button>)}
          </div>
        </div>
        <label className="field"><span>Ton pourquoi</span>
          <textarea rows={2} value={state.profile.why} onChange={e => update(s => ({ ...s, profile: { ...s.profile, why: e.target.value } }))} maxLength={140} />
        </label>
      </Panel>

      <Panel label="STYLE DE L’INTERFACE">
        <p className="muted small">Ça ne change que l’apparence.</p>
        <div className="ui-styles">
          {([
            ['glass', 'Liquid Glass', 'Épuré façon Apple, verre et douceur.', '🫧'],
            ['vice', 'Vice', 'Coucher de soleil à Vice City, néons et palmiers.', '🌴'],
            ['pixel', 'Pixel', 'Le Système façon Solo Leveling.', '⚔️'],
            ['cahier', 'Cahier', 'Une feuille de cahier, au crayon et au stylo bille.', '✏️'],
            ['epure', 'Épure', 'Simple et efficace : cartes blanches, couleurs douces.', '☁️'],
            ['gameboy', 'Game Boy', 'L’écran vert à 4 tons, la coque en plastique et le bouton A.', '🎮'],
          ] as const).map(([k, name, desc, ic]) => (
            <button key={k} className={`ui-style ${(state.ui || 'glass') === k ? 'on' : ''} ui-${k}`} onClick={() => update(s => ({ ...s, ui: k }))}>
              <span className="ui-prev"><i /><i /><i /></span>
              <b>{ic} {name}</b>
              <small>{desc}</small>
            </button>
          ))}
        </div>
        {state.ui === 'vice' ? (
          <div className="field" style={{ marginTop: 14 }}><span>Fond</span>
            <div className="vbg-grid">
              {([['couchant', 'Couchant', '#33163f,#8e4687,#a4579a'], ['minuit', 'Minuit', '#0b0820,#2d1b5e,#3e2470'], ['neon', 'Néon', '#07060d,#3a0f3f,#0d3a4a'],
                ['plage', 'Plage', '#3b1530,#d4664a,#f2a65a'], ['ocean', 'Océan', '#061b2c,#127475,#2fa39a'], ['braise', 'Braise', '#1a0606,#8c1f1c,#c4432a']] as const).map(([k, l, g]) =>
                <button key={k} className={`vbg ${(state.viceBg || 'couchant') === k ? 'on' : ''}`} style={{ background: `linear-gradient(155deg, ${g})` }} onClick={() => update(s => ({ ...s, viceBg: k }))}><span>{l}</span></button>)}
            </div>
            <div className="seg" style={{ marginTop: 10 }}>
              {([['design', '🌴 Design'], ['uni', 'Uni']] as const).map(([k, l]) =>
                <button key={k} className={(state.viceDeco || 'design') === k ? 'on' : ''} onClick={() => update(s => ({ ...s, viceDeco: k }))}>{l}</button>)}
            </div>
          </div>
        ) : state.ui === 'gameboy' ? (
          <div className="field" style={{ marginTop: 14 }}><span>Coque</span>
            <div className="vbg-grid gb-shells">
              {([['dmg', 'Classique', '#d3d1ca'], ['atomic', 'Atomic', '#7a5fb0'], ['berry', 'Framboise', '#c8285e'], ['teal', 'Turquoise', '#1aa3a3'], ['kiwi', 'Kiwi', '#a9cf3a'], ['dandelion', 'Pissenlit', '#f4c51f'], ['noir', 'Noir', '#2b2b30'], ['pocket', 'Argent', '#b9bcc4']] as const).map(([k, l, c]) =>
                <button key={k} className={`vbg ${(state.gbShell || 'dmg') === k ? 'on' : ''}`} style={{ background: c }} onClick={() => update(s => ({ ...s, gbShell: k }))}><span>{l}</span></button>)}
            </div>
            <span style={{ marginTop: 12, display: 'block' }}>Écran</span>
            <div className="seg three" style={{ marginTop: 6 }}>
              {([['vert', 'Vert d’origine'], ['pocket', 'Pocket'], ['light', 'Light']] as const).map(([k, l]) =>
                <button key={k} className={(state.gbScreen || 'vert') === k ? 'on' : ''} onClick={() => update(s => ({ ...s, gbScreen: k }))}>{l}</button>)}
            </div>
          </div>
        ) : <>
        <div className="field" style={{ marginTop: 14 }}><span>Mode</span>
          <div className="seg three">
            {([['dark', '🌙 Nuit'], ['light', '☀️ Jour'], ['auto', 'Auto']] as const).map(([k, l]) =>
              <button key={k} className={(state.mode || 'dark') === k ? 'on' : ''} onClick={() => update(s => ({ ...s, mode: k }))}>{l}</button>)}
          </div>
        </div>
        <p className="muted small" style={{ marginTop: 6 }}>Auto suit le réglage de ton téléphone.</p>
        </>}
      </Panel>

      <NotifPanel state={state} />

      {state.ui === 'vice' && <MusicPanel state={state} update={update} />}

      {state.ui !== 'vice' && state.ui !== 'cahier' && state.ui !== 'epure' && state.ui !== 'gameboy' && <Panel label="THÈME">
        <div className="themes">
          {(Object.keys(THEMES) as ThemeKey[]).map(k => (
            <button key={k} className={`theme ${state.theme === k ? 'on' : ''}`} onClick={() => update(s => ({ ...s, theme: k }))}
              style={{ background: `linear-gradient(135deg, ${THEMES[k].bg}, ${THEMES[k].bg})`, borderColor: state.theme === k ? THEMES[k].accent : undefined }}>
              <span className="sw" style={{ background: `linear-gradient(135deg, ${THEMES[k].accent}, ${THEMES[k].accent2})`, boxShadow: `0 0 14px ${THEMES[k].glow}` }} />
              <b>{THEMES[k].name}</b>
            </button>
          ))}
        </div>
      </Panel>}

      <Panel label="ARC">
        <p className="muted small">{state.arc.name}, jour {Math.min(c.arcDay, state.arc.length)} / {state.arc.length}</p>
        <div className="field"><span>Durée de l’arc actuel</span>
          <div className="chips">
            {[21, 30, 66, 90, 100].map(n => <Chip key={n} active={state.arc.length === n} onClick={() => update(s => ({ ...s, arc: { ...s.arc, length: n } }))}>{n} j</Chip>)}
          </div>
        </div>
        <button className="btn ghost" onClick={() => setNewArc(true)}>Lancer un nouvel arc</button>
        {state.pastArcs.length > 0 && (
          <div className="past-arcs">
            {state.pastArcs.map(a => <div key={a.id} className="mq"><span>{a.name}, {a.length} j</span><span className="mono">{a.xp} XP</span></div>)}
          </div>
        )}
      </Panel>

      <Panel label="DONNÉES">
        <p className="muted small">Avec un compte, tout est sauvegardé automatiquement. Sans compte, tout reste sur cet appareil : exporte une sauvegarde de temps en temps.</p>
        <div className="row-btns">
          <button className="btn ghost" onClick={exportData}>Exporter</button>
          <button className="btn ghost" onClick={copyData}>Copier</button>
          <button className="btn ghost" onClick={() => fileRef.current?.click()}>Importer</button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={e => e.target.files?.[0] && importData(e.target.files[0])} />
        </div>
        <button className="btn ghost danger" onClick={() => setResetOpen(true)}>Tout réinitialiser</button>
        {info && <p className="mono" style={{ marginTop: 10, color: 'var(--accent)' }}>{info}</p>}
      </Panel>

      </>}
      {part !== 'quetes' && <p className="muted small center foot">NMB v0.2, fait maison</p>}

      {builder && !editing && <ProgramBuilder state={state} update={update} onClose={() => setBuilder(false)} onCustom={() => setEditing({})} />}
      {editing && <QuestEditor quest={editing} onClose={() => setEditing(null)} onSave={save} onArchive={editing.id ? () => archive(editing.id!) : undefined} />}

      <Modal open={presetOpen} onClose={() => setPresetOpen(false)} title="CATALOGUE DE QUÊTES">
        <div className="preset-list">
          {PRESETS.map((p, i) => {
            const has = active.some(q => q.name === p.name);
            return (
              <button key={i} className={`preset ${has ? 'on' : ''}`} disabled={has}
                onClick={() => update(s => ({ ...s, quests: [...s.quests, { ...p, id: uid(), createdAt: todayKey() + new Date().toISOString().slice(10) }] }))}>
                <span className="preset-ic">{p.icon}</span>
                <span className="preset-body"><b>{p.name}</b><small style={{ color: STATS[p.stat].color }}>{STATS[p.stat].label}, +{RANK_XP[p.rank]} XP</small></span>
                <RankBadge rank={p.rank} size="sm" />
                <span className="check">{has ? '✓' : '+'}</span>
              </button>
            );
          })}
        </div>
      </Modal>

      <Modal open={redo} onClose={() => setRedo(false)} title="NOUVEAU PROGRAMME">
        <p>Tu refais le questionnaire et le Système génère un nouveau programme, qui commence aujourd’hui (jour 1). Ton arc actuel est archivé : ton niveau, ton XP et tes succès sont gardés.</p>
        <div className="modal-actions"><button className="btn ghost" onClick={() => setRedo(false)}>Annuler</button><button className="btn primary" onClick={restart}>Refaire</button></div>
      </Modal>

      <Modal open={resetOpen} onClose={() => setResetOpen(false)} title="TOUT RÉINITIALISER">
        <p>Toutes tes quêtes, ton niveau, ton XP et ton historique seront effacés. C’est définitif : exporte une sauvegarde avant si tu veux garder une trace.</p>
        <div className="modal-actions">
          <button className="btn ghost" onClick={() => setResetOpen(false)}>Annuler</button>
          <button className="btn ghost danger" onClick={() => replace(freshState())}>Tout effacer</button>
        </div>
      </Modal>

      <Modal open={newArc} onClose={() => setNewArc(false)} title="NOUVEL ARC">
        <p>Ton arc actuel sera archivé. Ton niveau, ton XP et tes succès sont conservés. Le compteur repart au jour 1.</p>
        <div className="chips">{[21, 30, 66, 90].map(n => <Chip key={n} active={newLen === n} onClick={() => setNewLen(n)}>{n} jours</Chip>)}</div>
        <div className="modal-actions"><button className="btn primary" onClick={startNewArc}>Lancer</button></div>
      </Modal>
      {guide && <QuestDetail q={guide} state={state} c={c} update={update} onClose={() => setGuide(null)} onEdit={() => { setEditing(guide); setGuide(null); }} />}
    </div>
  );
}
