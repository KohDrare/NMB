import { useEffect, useState } from 'react';
import { applyProposal, proposals, type Proposal } from '../lib/adapt';
import { QuestDetail } from '../components/QuestDetail';
import { Modal } from '../components/ui';
import type { Quest, State } from '../lib/types';
import type { Computed } from '../lib/game';
import { MILESTONES, RANK_XP, STATS, changesOn, evalDay, isDone, nextUnlock, questsForDay, systemMessage } from '../lib/game';
import { PHASES, phaseOf } from '../lib/program';
import { paroleOfDay } from '../lib/code';
import { addDays, prettyDate } from '../lib/dates';
import { buzz } from '../lib/store';
import { Bar, Panel, RankBadge, Ring } from '../components/ui';
import { ProgramBuilder } from '../components/ProgramBuilder';
import { QuestEditor } from '../components/QuestEditor';
import { WhyCards } from '../components/WhyCards';
import { whyCards } from '../lib/why';
import { uid } from '../lib/store';

const MOODS = ['😞', '😕', '😐', '🙂', '😄'];

export function Today({ state, c, update, onXp, onSettings, onCode }: {
  state: State; c: Computed; onSettings: () => void; onCode: () => void;
  update: (fn: (s: State) => State) => void;
  onXp: (amount: number, x: number, y: number, label?: string) => void;
}) {
  const [offset, setOffset] = useState(0);
  const [detail, setDetail] = useState<Quest | null>(null);
  const props = proposals(state, c);
  const [tuneOpen, setTuneOpen] = useState(false);
  const [builder, setBuilder] = useState(false);
  const [custom, setCustom] = useState(false);
  const noProgram = state.quests.filter(q => !q.archived).length === 0;
  useEffect(() => {
    if (props.length && state.adaptSeen !== c.today) { const t = setTimeout(() => setTuneOpen(true), 900); return () => clearTimeout(t); }
  }, [props.length, state.adaptSeen, c.today]);
  const closeTune = () => { setTuneOpen(false); update(s => ({ ...s, adaptSeen: c.today })); };
  const choose = (p: Proposal, o: Proposal['options'][number]) => { buzz([10, 30, 10]); update(s => applyProposal({ ...s, adaptSeen: c.today }, p, o, c.today)); };
  const day = addDays(c.today, -offset);
  const inArc = day >= state.arc.start;
  const quests = questsForDay(state, day);
  const log = state.log[day] || {};
  const res = evalDay(state, day);
  const msg = systemMessage(state, c);
  const nextMs = Object.keys(MILESTONES).map(Number).find(n => n > c.arcDay);
  const journal = state.journal[day] || {};
  const ch = changesOn(state, day);
  const nu = nextUnlock(state, day);
  const phase = phaseOf(Math.max(0, c.arcDay - 1), state.arc.length);
  const parole = paroleOfDay(c.arcDay * 7 + 3);

  const setVal = (q: Quest, v: number, el?: HTMLElement) => {
    const before = isDone(q, log[q.id]);
    const after = isDone(q, v);
    update(s => {
      const dl = { ...(s.log[day] || {}) };
      if (v <= 0) delete dl[q.id]; else dl[q.id] = v;
      return { ...s, log: { ...s.log, [day]: dl } };
    });
    if (!before && after) {
      buzz([15, 30, 15]);
      const r = el?.getBoundingClientRect();
      onXp(RANK_XP[q.rank], r ? r.right - 50 : innerWidth / 2, r ? r.top + r.height / 2 : innerHeight / 2, STATS[q.stat].label);
      // bonus journée parfaite
      const doneCount = quests.filter(x => x.id === q.id ? true : isDone(x, log[x.id])).length;
      if (doneCount === quests.length) setTimeout(() => onXp(0, innerWidth / 2, innerHeight / 2, 'PERFECT'), 450);
    } else buzz(8);
  };

  const setJournal = (p: Partial<{ mood: number; note: string }>) =>
    update(s => ({ ...s, journal: { ...s.journal, [day]: { ...s.journal[day], ...p } } }));

  const arcPct = Math.min(1, c.arcDay / state.arc.length);
  const sorted = quests;

  return (
    <div className="screen">
      {/* ---- En-tête joueur ---- */}
      <div className="player-head">
        <Ring value={c.into / c.need} size={58} stroke={4}>
          <span className="avatar">{state.profile.avatar}</span>
        </Ring>
        <div className="ph-body">
          <div className="ph-name">{state.profile.name}</div>
          <div className="ph-class">{c.className}</div>
        </div>
        <div className="ph-stats">
          <div className="pill"><span className="flame">🔥</span><b>{c.streak}</b></div>
          <div className="pill lvl"><small>NIV.</small><b>{c.level}</b></div>
          <RankBadge rank={c.rank} />
          <button className="icon-btn gear" onClick={onSettings} aria-label="Réglages">⚙</button>
        </div>
      </div>

      {/* ---- Arc ---- */}
      <div className="arc-hero">
        <div className="arc-day">
          <span className="arc-label">JOUR</span>
          <span className="arc-num">{Math.min(c.arcDay, state.arc.length)}</span>
          <span className="arc-of">/ {state.arc.length}</span>
        </div>
        <div className="arc-side">
          <Ring value={res.scheduled ? res.done / res.scheduled : 0} size={74} stroke={6}>
            <b className="ring-big">{res.done}<small>/{res.scheduled}</small></b>
          </Ring>
        </div>
      </div>
      <div className="arc-track">
        <div className="arc-fill" style={{ width: `${arcPct * 100}%` }} />
        {Object.keys(MILESTONES).map(Number).filter(n => n <= state.arc.length).map(n => (
          <i key={n} className={`arc-ms ${c.arcDay >= n ? 'on' : ''}`} style={{ left: `${(n / state.arc.length) * 100}%` }} />
        ))}
      </div>
      <div className="arc-next">
        <span className="phase-pill">Phase {phase + 1} · {PHASES[phase].name}</span>
        {nextMs && nextMs <= state.arc.length && <span>Palier <b>{MILESTONES[nextMs].title}</b> dans {nextMs - c.arcDay} j</span>}
      </div>

      {(() => {
        const ev = (state.calendars || []).flatMap(cal => cal.items.filter(i => i.date === day).map(i => ({ ...i, color: cal.color })));
        return ev.length > 0 ? (
          <div className="today-cal">
            <small className="mono">📅 {offset === 0 ? 'AUJOURD’HUI' : prettyDate(day).toUpperCase()} DANS TON CALENDRIER</small>
            {ev.map((e, i) => <p key={i}><i style={{ background: e.color }} />{e.allDay ? 'Toute la journée' : `${e.time}${e.end ? `–${e.end}` : ''}`} · <b>{e.title}</b></p>)}
          </div>
        ) : null;
      })()}

      {/* ---- Message système ---- */}
      <Panel label={msg.title} className={`sys sys-${msg.tone}`}>
        <p className="sys-text">{msg.text}</p>
      </Panel>

      {ch.unlocked.length > 0 && (
        <Panel label="NOUVELLE QUÊTE DÉBLOQUÉE" className="unlock">
          {ch.unlocked.map(q => (
            <div key={q.id} className="ul-row"><span className="ul-ic">{q.icon}</span><div><b>{q.name}{q.target ? ` ${q.target} ${q.unit}` : ''}</b><small className="muted">Rang {q.rank} · +{RANK_XP[q.rank]} XP · {STATS[q.stat].label}</small></div></div>
          ))}
        </Panel>
      )}
      {ch.upgraded.length > 0 && (
        <Panel label="QUÊTE RENFORCÉE" className="unlock up">
          {ch.upgraded.map(u => (
            <div key={u.q.id} className="ul-row"><span className="ul-ic">{u.q.icon}</span><div><small className="muted strike">{u.from}</small><b>→ {u.to}</b></div></div>
          ))}
        </Panel>
      )}

      {props.length > 0 && offset === 0 && (
        <button className="tune-banner" onClick={() => setTuneOpen(true)}>
          <span>⚙️</span><div><b>Mise au point disponible</b><small>{props.length} ajustement{props.length > 1 ? 's' : ''} proposé{props.length > 1 ? 's' : ''} selon tes derniers jours</small></div><span className="chev">›</span>
        </button>
      )}

      {/* ---- Sélecteur de jour ---- */}
      <div className="day-tabs">
        {[2, 1, 0].map(o => {
          const d = addDays(c.today, -o);
          if (d < state.arc.start) return null;
          return (
            <button key={o} className={`day-tab ${offset === o ? 'on' : ''}`} onClick={() => setOffset(o)}>
              {o === 0 ? 'Aujourd’hui' : o === 1 ? 'Hier' : 'Avant-hier'}
            </button>
          );
        })}
      </div>
      {offset > 0 && <p className="muted small center">Tu complètes {prettyDate(day)}. Sois honnête, c’est ton arc.</p>}

      {/* ---- Quêtes ---- */}
      <div className="quest-head">
        <h3>QUÊTES DU JOUR</h3>
        <span className="mono">+{res.xp} XP{res.perfect ? ' · PARFAIT' : ''}</span>
      </div>

      {!inArc && <p className="muted center">Ce jour est avant le début de ton arc.</p>}
      {noProgram && (
        <Panel label="TON PROGRAMME EST VIDE" className="empty-prog">
          <p>Construis ton programme toi-même : choisis tes quêtes, leurs jours, quand elles commencent, et tes objectifs. Ou laisse le Système le faire avec le questionnaire.</p>
          <div className="row-btns">
            <button className="btn primary" onClick={() => setBuilder(true)}>🛠️ Construire mon programme</button>
            <button className="btn ghost" onClick={() => update(s => ({ ...s, onboarded: false }))}>Faire le questionnaire</button>
          </div>
        </Panel>
      )}
      {inArc && !noProgram && quests.length === 0 && (
        <Panel className="rest"><p className="center">🌙 Aucune quête prévue. <b>Jour de repos.</b><br /><span className="muted">La récupération fait aussi partie de l’entraînement.</span></p></Panel>
      )}

      <div className="quests">
        {sorted.map(q => {
          const v = log[q.id] || 0;
          const done = isDone(q, v);
          const st = STATS[q.stat];
          const qs = c.questStats[q.id];
          return (
            <div key={q.id} className={`quest ${done ? 'done' : ''}`} style={{ ['--stat' as string]: st.color }}>
              <div role="button" tabIndex={0} className="quest-main" onClick={e => q.kind === 'check' ? setVal(q, done ? 0 : 1, e.currentTarget) : setVal(q, done ? 0 : q.target || 1, e.currentTarget)}>
                <span className="q-icon">{q.icon}</span>
                <span className="q-body">
                  <span className="q-name">{q.name}</span>
                  {q.when && !done && <span className="q-when">⏰ {q.when}</span>}
                  <span className="q-meta">
                    <span style={{ color: st.color }}>{st.short}</span>
                    <span>+{RANK_XP[q.rank]} XP</span>
                    {qs && qs.streak > 1 && <span>🔥 {qs.streak}j</span>}
                  </span>
                  {q.kind === 'count' && (
                    <span className="q-count">
                      <Bar value={v} max={q.target || 1} color={st.color} thin />
                      <span className="mono">{v}/{q.target} {q.unit}</span>
                    </span>
                  )}
                </span>
                <RankBadge rank={q.rank} size="sm" />
                <button className="g-btn" onClick={e => { e.stopPropagation(); setDetail(q); }} aria-label="Guide">📖</button>
                <span className="q-check">{done ? '✓' : ''}</span>
              </div>
              {q.kind === 'count' && !done && (
                <div className="q-step">
                  <button onClick={() => setVal(q, Math.max(0, v - 1))}>−</button>
                  <button onClick={e => setVal(q, v + 1, e.currentTarget)}>+1</button>
                  {(q.target || 0) >= 10 && <button onClick={e => setVal(q, v + Math.round((q.target || 10) / 4), e.currentTarget)}>+{Math.round((q.target || 10) / 4)}</button>}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {offset === 0 && nu !== null && (
        <div className="teaser"><span>🔒</span><p>Une nouvelle quête se débloque dans <b>{nu} jour{nu > 1 ? 's' : ''}</b>. Le Système attend de voir si tu tiens.</p></div>
      )}

      {offset === 0 && quests.length > 0 && (() => {
        const q = quests[c.arcDay % quests.length];
        return (
          <div className="why-today">
            <small className="mono">💭 RAPPEL · POURQUOI TU LE FAIS</small>
            <WhyCards key={q.id} cards={whyCards(q.libKey, q.myWhy)} color={STATS[q.stat].color} label={`${q.icon} ${q.name}`} />
          </div>
        );
      })()}

      <div className="mantra-card" style={{ ['--mc' as string]: parole.m.color }} onClick={onCode}>
        <small className="mono">PAROLE DU JOUR · {parole.m.name.toUpperCase()}</small>
        <p>« {parole.text} »</p>
      </div>

      {/* ---- Journal ---- */}
      {inArc && (
        <Panel label="NOTE DU JOUR" className="journal">
          <div className="moods">
            {MOODS.map((m, i) => (
              <button key={i} className={`mood ${journal.mood === i + 1 ? 'on' : ''}`} onClick={() => setJournal({ mood: journal.mood === i + 1 ? undefined : i + 1 })}>{m}</button>
            ))}
          </div>
          <textarea value={journal.note || ''} onChange={e => setJournal({ note: e.target.value })} placeholder="Une phrase sur ta journée (facultatif)" rows={2} maxLength={280} />
        </Panel>
      )}
      {detail && <QuestDetail q={detail} state={state} c={c} update={update} onClose={() => setDetail(null)} />}
      {builder && !custom && <ProgramBuilder state={state} update={update} onClose={() => setBuilder(false)} onCustom={() => setCustom(true)} />}
      {custom && <QuestEditor quest={{}} onClose={() => setCustom(false)} onSave={q => { update(s => ({ ...s, quests: [...s.quests, { ...(q as Quest), id: uid(), createdAt: c.today + new Date().toISOString().slice(10) }] })); setCustom(false); }} />}

      <Modal open={tuneOpen && props.length > 0} onClose={closeTune} title="[SYSTÈME] MISE AU POINT">
        <p className="muted small" style={{ marginBottom: 12 }}>Le Système a analysé tes derniers jours. C’est toi qui décides.</p>
        {props.map(p => (
          <div key={p.q.id} className={`tune ${p.kind}`}>
            <div className="tune-head"><span>{p.q.icon}</span><div><b>{p.q.name}{p.q.target ? ` ${p.q.target} ${p.q.unit || ''}` : ''}</b><small>{p.kind === 'up' ? '▲ ' : '▼ '}{p.text}</small></div></div>
            <div className="tune-opts">
              {p.options.map(o => (
                <button key={o.id} className={`tune-opt ${o.id}`} onClick={() => choose(p, o)}>
                  <b>{o.label}</b>{o.sub && <small>{o.sub}</small>}
                </button>
              ))}
              {p.kind === 'down' && <button className="tune-opt" onClick={() => { setTuneOpen(false); setDetail(p.q); }}><b>Voir les conseils</b><small>changer de moment, version minimum…</small></button>}
            </div>
          </div>
        ))}
        <div className="modal-actions"><button className="btn ghost" onClick={closeTune}>Plus tard</button></div>
      </Modal>
    </div>
  );
}
