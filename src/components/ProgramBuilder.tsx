import { useState } from 'react';
import type { Quest, Stage, State } from '../lib/types';
import { CAT_LABEL, CAT_OF, LIB, LIBRARY, WHEN, type Cat } from '../lib/library';
import { OBJECTIVES, TIERS } from '../lib/objectives';
import { STATS } from '../lib/game';
import { DAY_SHORT, addDays, diffDays, todayKey } from '../lib/dates';
import { buzz, uid } from '../lib/store';
import { Chip, RankBadge, Portal } from './ui';

/* Construire son programme soi-même : on choisit les quêtes, leurs jours, leur date de départ,
   et ses objectifs avec leur date. */

const ORDER = [1, 2, 3, 4, 5, 6, 0];
const CATS: Cat[] = ['esprit', 'corps', 'energie', 'discipline', 'reve', 'lien'];
const CAT_ICON: Record<Cat, string> = { esprit: '🧘', corps: '💪', energie: '⚡', discipline: '🔒', reve: '🏴‍☠️', lien: '🤝' };
const PREF = [1, 3, 5, 0, 2, 4, 6];
const daysFor = (freq: number, physical: boolean, rest: number | null) =>
  (freq >= 7 ? [0, 1, 2, 3, 4, 5, 6].filter(d => !(physical && rest === d)) : PREF.filter(d => !(physical && rest === d)).slice(0, freq)).sort();

interface Draft { key: string; level: number; days: number[]; from: string; grow: boolean }

function buildQuest(d: Draft, arcStart: string, length: number, rest: number | null): Quest {
  const lq = LIB[d.key];
  const off = Math.max(0, diffDays(arcStart, d.from));
  const stages: Stage[] = [];
  const first = lq.levels[d.level];
  stages.push({ from: off, name: first.name, days: d.days, rank: first.rank, target: first.target, level: d.level });
  if (d.grow) {
    // se renforce tout seul : un niveau de plus toutes les 2 semaines environ, tant que l'arc dure
    let at = off;
    for (let lv = d.level + 1; lv < lq.levels.length; lv++) {
      at += 14; if (at >= length - 7) break;
      const L = lq.levels[lv];
      const days = L.freq <= d.days.length ? d.days : daysFor(L.freq, !!lq.physical, rest);
      stages.push({ from: at, name: L.name, days, rank: L.rank, target: L.target, level: lv });
    }
  }
  return {
    id: `${lq.key}-${Math.random().toString(36).slice(2, 7)}`, libKey: lq.key, name: first.name, icon: lq.icon, stat: lq.stat, pillar: lq.pillar,
    rank: first.rank, days: d.days, kind: lq.kind, target: first.target, unit: lq.unit, slot: lq.slot, createdAt: todayKey() + 'T00:00:00.000Z',
    stages, reason: 'Choisie par toi.', when: WHEN[lq.key],
  };
}

export function ProgramBuilder({ state, update, onClose, onCustom }: { state: State; update: (fn: (s: State) => State) => void; onClose: () => void; onCustom?: () => void }) {
  const [tab, setTab] = useState<'quetes' | 'objectifs' | 'arc'>('quetes');
  const [cat, setCat] = useState<Cat>('esprit');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [objDates, setObjDates] = useState<Record<string, string>>({});
  const [flash, setFlash] = useState('');
  const arc = state.arc;
  const arcEnd = addDays(arc.start, arc.length - 1);
  const active = state.quests.filter(q => !q.archived);
  const have = new Set(active.map(q => q.libKey));
  const haveObj = new Set(state.objectives.filter(o => !o.done).map(o => o.tpl));
  const say = (m: string) => { setFlash(m); setTimeout(() => setFlash(''), 2200); };

  const open = (key: string) => {
    const lq = LIB[key];
    setDraft({ key, level: 0, days: daysFor(lq.levels[0].freq, !!lq.physical, state.profile.restDay), from: todayKey() > arc.start ? todayKey() : arc.start, grow: lq.levels.length > 1 });
    buzz(6);
  };
  const addDraft = () => {
    if (!draft || !draft.days.length) return;
    const q = buildQuest(draft, arc.start, arc.length, state.profile.restDay);
    update(s => ({ ...s, quests: [...s.quests, q] }));
    say(`${q.icon} ${q.name} ajoutée ✓`); setDraft(null); buzz([10, 30, 10]);
  };
  const addObj = (k: string) => {
    const o = OBJECTIVES.find(x => x.k === k)!;
    update(s => ({ ...s, objectives: [...s.objectives, { id: uid(), title: o.title, date: objDates[k] || arcEnd, stat: o.stat, done: false, tpl: k }] }));
    say(`${o.icon} Objectif ajouté ✓`); buzz([10, 30, 10]);
  };

  const lq = draft ? LIB[draft.key] : null;

  return (
    <Portal><div className="modal-back" onClick={onClose}>
      <div className="modal builder" onClick={e => e.stopPropagation()}>
        <header className="modal-head"><span>CONSTRUIRE MON PROGRAMME</span><button className="icon-btn" onClick={onClose} aria-label="Fermer">✕</button></header>
        <p className="muted small">Tu choisis tout toi-même : les quêtes, leurs jours, quand elles commencent, et tes objectifs. Tu peux revenir ici quand tu veux (Réglages).</p>
        <div className="seg three" style={{ margin: '10px 0' }}>
          <button className={tab === 'quetes' ? 'on' : ''} onClick={() => setTab('quetes')}>⚔️ Quêtes, {active.length}</button>
          <button className={tab === 'objectifs' ? 'on' : ''} onClick={() => setTab('objectifs')}>🏆 Objectifs</button>
          <button className={tab === 'arc' ? 'on' : ''} onClick={() => setTab('arc')}>🗓️ Arc</button>
        </div>

        {tab === 'quetes' && !draft && (
          <>
            <div className="chips wrap">{CATS.map(k => <Chip key={k} active={cat === k} onClick={() => setCat(k)}>{CAT_ICON[k]} {CAT_LABEL[k].replace(/^(ton|ta|tes) /, '').replace(/ \(.*\)/, '')}</Chip>)}</div>
            <div className="preset-list" style={{ marginTop: 10 }}>
              {LIBRARY.filter(l => CAT_OF[l.key] === cat).map(l => {
                const on = have.has(l.key);
                return (
                  <button key={l.key} className={`preset ${on ? 'on' : ''}`} onClick={() => open(l.key)}>
                    <span className="preset-ic">{l.icon}</span>
                    <span className="preset-body"><b>{l.levels[0].name}{l.levels[0].target ? ` ${l.levels[0].target} ${l.unit || ''}` : ''}</b><small style={{ color: STATS[l.stat].color }}>{STATS[l.stat].label}, {l.levels.length} niveaux{on ? ', déjà dans ton programme' : ''}</small></span>
                    <span className="check">{on ? '✓' : '+'}</span>
                  </button>
                );
              })}
            </div>
            {onCustom && <button className="btn ghost" style={{ marginTop: 10, width: '100%' }} onClick={onCustom}>+ Créer ma propre quête</button>}
          </>
        )}

        {tab === 'quetes' && draft && lq && (
          <div className="bq">
            <div className="bq-head"><span className="qd-ic">{lq.icon}</span><div><h3>{lq.levels[draft.level].name}</h3><small className="muted">{WHEN[lq.key]}</small></div></div>
            <div className="field"><span>Niveau de départ</span>
              <div className="bq-levels">
                {lq.levels.map((L, i) => (
                  <button key={i} className={`bq-lv ${draft.level === i ? 'on' : ''}`} onClick={() => setDraft({ ...draft, level: i, days: daysFor(L.freq, !!lq.physical, state.profile.restDay) })}>
                    <RankBadge rank={L.rank} size="sm" /><span>{L.name}{L.target ? `, ${L.target} ${lq.unit || ''}` : ''}</span><small className="mono">{L.freq >= 7 ? '7/7' : `${L.freq}×/sem`}</small>
                  </button>
                ))}
              </div>
            </div>
            <div className="field"><span>Jours</span>
              <div className="chips days">{ORDER.map(d => <Chip key={d} active={draft.days.includes(d)} onClick={() => setDraft({ ...draft, days: draft.days.includes(d) ? draft.days.filter(x => x !== d) : [...draft.days, d].sort() })}>{DAY_SHORT[d]}</Chip>)}</div>
            </div>
            <label className="field"><span>Elle commence le</span>
              <input type="date" value={draft.from} min={arc.start} max={arcEnd} onChange={e => e.target.value && setDraft({ ...draft, from: e.target.value })} />
            </label>
            {lq.levels.length > draft.level + 1 && (
              <button className={`add-q ${draft.grow ? 'on' : ''}`} onClick={() => setDraft({ ...draft, grow: !draft.grow })}>
                <span className="check">{draft.grow ? '✓' : ''}</span>
                <span>Se renforce toute seule : un niveau de plus environ toutes les 2 semaines.</span>
              </button>
            )}
            {lq.physical && <p className="muted small">Quête physique : garde au moins un jour de repos entre deux séances au début.</p>}
            <div className="modal-actions"><button className="btn ghost" onClick={() => setDraft(null)}>Retour</button><button className="btn primary" disabled={!draft.days.length} onClick={addDraft}>Ajouter</button></div>
          </div>
        )}

        {tab === 'objectifs' && (
          <div className="obj-cat">
            <p className="muted small">Choisis tes objectifs et leur date. Par défaut : la fin de ton arc.</p>
            {OBJECTIVES.map((o, i) => {
              const on = haveObj.has(o.k);
              return (
                <div key={o.k}>
                  {o.tier !== OBJECTIVES[i - 1]?.tier && <div className="opt-group" style={{ color: TIERS[o.tier].color }}><b>{TIERS[o.tier].icon} {TIERS[o.tier].label}</b></div>}
                  <div className={`bo ${on ? 'on' : ''}`}>
                    <span>{o.icon}</span><span className="bo-t">{o.title}</span>
                    {on ? <span className="mono" style={{ color: 'var(--good)' }}>✓</span> : <>
                      <input type="date" value={objDates[o.k] || arcEnd} min={todayKey()} onChange={e => setObjDates(x => ({ ...x, [o.k]: e.target.value }))} />
                      <button className="btn primary sm" onClick={() => addObj(o.k)}>+</button>
                    </>}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'arc' && (
          <>
            <label className="field"><span>Début de l’arc</span>
              <input type="date" value={arc.start} onChange={e => e.target.value && update(s => ({ ...s, arc: { ...s.arc, start: e.target.value } }))} />
            </label>
            <div className="field"><span>Durée</span>
              <div className="chips">{[21, 30, 66, 90, 100].map(n => <Chip key={n} active={arc.length === n} onClick={() => update(s => ({ ...s, arc: { ...s.arc, length: n } }))}>{n} j</Chip>)}</div>
            </div>
            <p className="muted small">Fin de l’arc : {arcEnd.split('-').reverse().join('/')}. 66 jours, c’est la durée moyenne pour qu’une habitude devienne automatique.</p>
          </>
        )}

        {flash && <p className="mono builder-flash">{flash}</p>}
        <div className="modal-actions"><button className="btn primary" onClick={onClose}>Terminé</button></div>
      </div>
    </div></Portal>
  );
}
