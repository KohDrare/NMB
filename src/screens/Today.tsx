import { useEffect, useState } from 'react';
import { QuestArt } from '../components/QuestArt';
import { applyProposal, proposals, type Proposal } from '../lib/adapt';
import { QuestDetail } from '../components/QuestDetail';
import { Modal, Portal } from '../components/ui';
import type { Quest, State } from '../lib/types';
import type { Computed } from '../lib/game';
import { MILESTONES, RANK_XP, STATS, byDayOrder, changesOn, evalDay, isDone, nextUnlock, questsForDay, systemMessage } from '../lib/game';
import { PHASES, phaseOf } from '../lib/program';
import { citationOfDate } from '../lib/code';
import { addDays, prettyDate } from '../lib/dates';
import { buzz } from '../lib/store';
import { Bar, Panel, RankBadge, Ring } from '../components/ui';
import { ProgramBuilder } from '../components/ProgramBuilder';
import { QuestEditor } from '../components/QuestEditor';
import { WhyCards } from '../components/WhyCards';
import { arcsOf, classCourse, courseOf, fmtH, getStudy, nextExam } from '../lib/study';
import { InAppNotif, type Notice } from '../components/InAppNotif';
import { whyCards } from '../lib/why';
import { uid } from '../lib/store';
import { isAllDay, isMissed, nowMinute, pickNow, questKind, systemLine } from '../lib/focus';

const MOODS = ['😞', '😕', '😐', '🙂', '😄'];

export function Today({ state, c, update, onXp, onSettings, onCode }: {
  state: State; c: Computed; onSettings: () => void; onCode: () => void;
  update: (fn: (s: State) => State) => void;
  onXp: (amount: number, x: number, y: number, label?: string) => void;
}) {
  const offset = 0;   // Day montre toujours aujourd'hui (les jours passés se voient dans l'Agenda)
  const [detail, setDetail] = useState<Quest | null>(null);
  const props = proposals(state, c);
  const [tuneOpen, setTuneOpen] = useState(false);
  const [builder, setBuilder] = useState(false);
  const [custom, setCustom] = useState(false);
  const noProgram = state.quests.filter(q => !q.archived).length === 0;
  const downs = props.filter(p => p.kind === 'down').length;
  useEffect(() => {
    if (downs && state.adaptSeen !== c.today) { const t = setTimeout(() => setTuneOpen(true), 900); return () => clearTimeout(t); }
  }, [downs, state.adaptSeen, c.today]);
  /* 5 fois réussie d'affilée → le Système propose de renforcer la quête, en notification */
  const upP = offset === 0 ? props.find(p => p.kind === 'up' && p.options[0]?.id === 'level') : undefined;
  const [notif, setNotif] = useState<string | null>(null);
  useEffect(() => {
    if (!upP) { setNotif(null); return; }
    const t = setTimeout(() => setNotif(upP.q.id), 1200); return () => clearTimeout(t);
  }, [upP?.q.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const closeTune = () => { setTuneOpen(false); update(s => ({ ...s, adaptSeen: c.today })); };
  const choose = (p: Proposal, o: Proposal['options'][number]) => { buzz([10, 30, 10]); update(s => applyProposal({ ...s, adaptSeen: c.today }, p, o, c.today)); };
  const day = addDays(c.today, -offset);
  const inArc = day >= state.arc.start;
  const quests = questsForDay(state, day);
  const log = state.log[day] || {};
  const res = evalDay(state, day);
  const nextMs = Object.keys(MILESTONES).map(Number).find(n => n > c.arcDay);
  const journal = state.journal[day] || {};
  const ch = changesOn(state, day);
  const nu = nextUnlock(state, day);
  const phase = phaseOf(Math.max(0, c.arcDay - 1), state.arc.length);
  const parole = citationOfDate(c.today);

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
  const sorted = byDayOrder(quests);   // dans l'ordre de la journée : du réveil au coucher

  /* ---- Le tri intelligent : maintenant, ensuite, à tenir, fait ---- */
  const [showDone, setShowDone] = useState(false);
  const [now, setNow] = useState(nowMinute);
  useEffect(() => { const t = setInterval(() => setNow(nowMinute()), 60000); return () => clearInterval(t); }, []);
  const live = offset === 0;
  const doneOf = (q: Quest) => isDone(q, log[q.id]);
  const holds = sorted.filter(q => questKind(q) === 'hold');
  const actions = sorted.filter(q => questKind(q) !== 'hold');
  const allDay = live ? actions.filter(isAllDay) : [];              // compteurs de toute la journée : l'eau…
  const missed = live ? actions.filter(q => !doneOf(q) && !isAllDay(q) && isMissed(q, now)) : [];   // heure limite passée
  const todo = actions.filter(q => !doneOf(q) && !allDay.includes(q) && !missed.includes(q));
  const doneList = actions.filter(q => doneOf(q) && !allDay.includes(q));
  const focus = live ? pickNow(state, c, todo, now) : null;
  const next = todo.filter(q => q.id !== focus?.q.id);
  const evening = now >= 20 * 60;
  const sys = live && inArc && !noProgram ? systemLine(state, c, quests.filter(q => !doneOf(q)).length, quests.length, now) : null;

  const card = (q: Quest, mode: 'now' | 'compact' | 'full') => {
    const v = log[q.id] || 0;
    const done = isDone(q, v);
    const st = STATS[q.stat];
    const qs = c.questStats[q.id];
    return (
      <div key={q.id} className={`quest ${done ? 'done' : ''} ${!done && missed.includes(q) ? 'missed' : ''} ${mode}`} style={{ ['--stat' as string]: st.color }}>
        <div role="button" tabIndex={0} className="quest-main" onClick={e => q.kind === 'check' ? setVal(q, done ? 0 : 1, e.currentTarget) : setVal(q, done ? 0 : q.target || 1, e.currentTarget)}>
          <span className="q-body">
            <span className="q-name">{q.name}</span>
            {q.when && !done && mode !== 'compact' && <span className="q-when">⏰ {q.when}</span>}
            <span className="q-meta">
              {mode === 'compact' && !done && missed.includes(q) && <span className="q-per">Ratée</span>}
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
          <QuestArt q={q} vice={state.ui === 'vice'} onClick={e => { e.stopPropagation(); setDetail(q); }} />
          {q.kind === 'count' && !done && mode === 'compact'
            ? <button className="q-plus" onClick={e => { e.stopPropagation(); setVal(q, v + 1, e.currentTarget); }}>+1</button>
            : <span className="q-check">{done ? '✓' : ''}</span>}
        </div>
        {q.kind === 'count' && !done && mode !== 'compact' && (
          <div className="q-step">
            <button onClick={() => setVal(q, Math.max(0, v - 1))}>−</button>
            <button onClick={e => setVal(q, v + 1, e.currentTarget)}>+1</button>
            {(q.target || 0) >= 10 && <button onClick={e => setVal(q, v + Math.round((q.target || 10) / 4), e.currentTarget)}>+{Math.round((q.target || 10) / 4)}</button>}
          </div>
        )}
      </div>
    );
  };

  const heldN = holds.filter(doneOf).length;
  const holdStrip = holds.length > 0 && (
    <div className={`rules ${evening && live && heldN < holds.length ? 'eve' : ''}`}>
      <div className="rules-h">
        <b>🛡️ À tenir aujourd’hui</b>
        <small>{heldN === holds.length ? 'Tout tenu ✓' : evening || !live ? 'Valide ce que tu as tenu' : `${heldN} / ${holds.length} validée${heldN > 1 ? 's' : ''}`}</small>
      </div>
      {holds.map(q => {
        const done = doneOf(q);
        return (
          <div key={q.id} role="button" tabIndex={0} className={`rule ${done ? 'on' : ''}`} style={{ ['--stat' as string]: STATS[q.stat].color }} onClick={e => setVal(q, done ? 0 : 1, e.currentTarget)}>
            <QuestArt q={q} vice={state.ui === 'vice'} onClick={e => { e.stopPropagation(); setDetail(q); }} />
            <span className="rule-name">{q.name}</span>
            <span className="rule-st">{done ? 'Tenu ✓' : evening || !live ? 'Valider' : 'En cours'}</span>
          </div>
        );
      })}
    </div>
  );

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
        {(() => {
          const ev = (state.calendars || []).filter(cal => !/session de janvier/i.test(cal.name)).flatMap(cal => cal.items.filter(i => i.date === day && !i.allDay).map(i => { const cc = classCourse(getStudy(state), day, i.time); return { ...i, title: cc ? cc.short : i.title, color: cc?.color || cal.color }; }))
            .sort((a, b) => (a.allDay ? '' : a.time || '').localeCompare(b.allDay ? '' : b.time || ''));
          const tune = props.length > 0 && offset === 0;
          const st = getStudy(state), sb = st?.plan.find(b => b.d === day), sco = st && sb ? courseOf(st, sb.c) : undefined;
          const nx = nextExam(st, day), nco = st && nx ? courseOf(st, nx.c) : undefined;
          const jx = nx ? Math.round((new Date(nx.d + 'T12:00').getTime() - new Date(day + 'T12:00').getTime()) / 864e5) : 0;
          const sk = sb ? `${sb.d}:${sb.c}` : '', sok = !!(sk && st?.done?.[sk]);
          if (!sys && !ev.length && !tune && !sb) return null;
          return (
            <div className="hero-sub">
              {sb && sco && (
                <button className={`hero-study ${sok ? 'ok' : ''}`} style={{ ['--ac' as string]: sco.color }} onClick={() => { buzz(12); update(s => ({ ...s, studyDone: { ...(s.studyDone || {}), [sk]: !sok } })); }}>
                  <span className="hs-ck">{sok ? '✓' : ''}</span>
                  <span className="hs-t"><b>📚 {(() => { const an = arcsOf(st!, addDays).find(a => a.c === sb.c && a.from <= day && a.to >= day); return an ? `Arc ${an.name}` : sco.short; })()} · {fmtH(sb.h)}</b><span>{sb.note}</span></span>
                  {nx && nco && nx.c === sb.c && jx >= 0 && <span className="hs-x">{jx === 0 ? 'examen auj.' : `exam J-${jx}`}</span>}
                </button>
              )}
              {nx && nco && (!sb || nx.c !== sb.c) && jx >= 0 && jx <= 45 && <p className="hero-msg"><span>📝</span>{jx === 0 ? `Examen de ${nco.short} aujourd’hui, ${nx.s.replace(':', 'h')}` : `Prochain examen : ${nco.short} dans ${jx} jour${jx > 1 ? 's' : ''}`}</p>}
              {sys && <p className={`hero-msg ${sys.tone}`}><span>{sys.icon}</span>{sys.text}</p>}
              {tune && <button className="hero-tune" onClick={() => setTuneOpen(true)}>⚙️ {props.length} ajustement{props.length > 1 ? 's' : ''} proposé{props.length > 1 ? 's' : ''} <span>›</span></button>}
              {ev.length > 0 && (
                <div className="hero-cal" aria-label="Aujourd’hui dans ton calendrier">
                  {ev.map((e, i) => (
                    <span key={i} className="hc-ev" style={{ ['--ec' as string]: e.color }}>
                      <b>{e.allDay ? 'Journée' : e.time}</b>{e.title}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })()}
      </div>

      {offset === 0 && <InAppNotif notices={[
        ...ch.unlocked.map((q): Notice => ({ key: `unlock:${day}:${q.id}`, icon: q.icon, kicker: 'Nouvelle quête débloquée', title: `${q.name}${q.target ? ` ${q.target} ${q.unit || ''}` : ''}`, sub: `Rang ${q.rank}, +${RANK_XP[q.rank]} XP, ${STATS[q.stat].label}` })),
      ]} />}

      {/* ---- Quêtes ---- */}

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


      {live ? (<>
        {focus && (
          <div className="now-box">
            <div className="now-h"><b>Maintenant</b><small>{focus.why}</small></div>
            <div className="quests">{card(focus.q, 'now')}</div>
          </div>
        )}
        {next.length > 0 && (<>
          <h3 className="day-h">Ensuite</h3>
          <div className="panel qgroup"><div className="quests compact">{next.map(q => card(q, 'compact'))}</div></div>
        </>)}
        {allDay.length > 0 && <h3 className="day-h">Toute la journée</h3>}
        {allDay.length > 0 && <div className="panel qgroup"><div className="quests compact">{allDay.map(q => card(q, 'compact'))}</div></div>}
        {holdStrip}
        {(doneList.length > 0 || missed.length > 0) && (<>
          <button className="done-fold" onClick={() => setShowDone(v => !v)}>
            <span>{doneList.length > 0 && `✓ ${doneList.length} faite${doneList.length > 1 ? 's' : ''}`}{doneList.length > 0 && missed.length > 0 && '  ·  '}{missed.length > 0 && <em>✗ {missed.length} ratée{missed.length > 1 ? 's' : ''}</em>}</span>
            <span className="chev">{showDone ? '⌃' : '⌄'}</span>
          </button>
          {showDone && <div className="panel qgroup"><div className="quests compact">{[...doneList, ...missed].map(q => card(q, 'compact'))}</div></div>}
        </>)}
      </>) : (<>
        <div className="quests">{actions.map(q => card(q, 'full'))}</div>
        {holdStrip}
      </>)}

      <div className="mantra-card" style={{ ['--mc' as string]: parole.m.color }} onClick={onCode}>
        <p>« {parole.text} »</p>
        <small className="q-by">{parole.m.name}</small>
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

      {upP && notif === upP.q.id && (
        <Portal><div className="sys-notif" role="dialog" aria-label="Proposition du Système">
          <div className="sn-top"><span className="sn-ic">{upP.q.icon}</span><div><small>Système</small><b>5 fois d’affilée, bravo</b></div></div>
          <p>Tu tiens « {upP.q.name} ». On passe au niveau suivant ?</p>
          <p className="sn-next">{upP.options[0].sub}</p>
          <div className="sn-actions">
            <button className="btn ghost" onClick={() => { setNotif(null); choose(upP, upP.options.find(o => o.id === 'keep') || { id: 'keep', label: '' }); }}>Plus tard</button>
            <button className="btn primary" onClick={() => { setNotif(null); choose(upP, upP.options[0]); }}>Renforcer</button>
          </div>
        </div></Portal>
      )}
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
