import { useEffect, useMemo, useRef, useState } from 'react';
import type { Profile, State } from '../lib/types';
import { PHASES, generateProgram, phaseStarts } from '../lib/program';
import { PILLARS } from '../lib/code';
import { STATS } from '../lib/game';
import { DAY_SHORT, addDays, todayKey } from '../lib/dates';
import { OBJ, TIERS, causesOf, influence, type Tier } from '../lib/objectives';
import { uid, buzz, defaultProfile, migrate } from '../lib/store';
import { CLASSES, MODULES, derive, visibleQuestions, type Answers, type Question } from '../lib/quiz';
import { ProfileSheet } from '../components/ProfileSheet';
import { Panel, RankBadge } from '../components/ui';
import logo from '../logo.png';
import { AccountPanel } from '../components/AccountPanel';
import { accountsEnabled, type Who } from '../lib/account';
import type { SyncState } from '../lib/store';

const AVATARS = ['🗡️', '🐺', '🐉', '🦅', '🦁', '🥷', '👁️', '⚡', '🌑', '🔥', '🌊', '🪐'];
const WHY_EX = ['Devenir quelqu’un sur qui je peux compter.', 'Arrêter de remettre ma vie à demain.', 'Être en forme et fier de moi.', 'Réussir mes études sans stress.'];
const ORDER = [1, 2, 3, 4, 5, 6, 0];
const GLYPHS = '0<RVH=S6FY9EK#%&@$*+?/\\7X';

/* ---------- Son (petits bips façon Système) ---------- */
let actx: AudioContext | null = null;
function blip(on: boolean, f = 880, d = 0.06) {
  if (!on) return;
  try {
    actx ??= new (window.AudioContext || (window as any).webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = 'square'; o.frequency.value = f;
    g.gain.setValueAtTime(0.04, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + d);
    o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + d);
  } catch { /* pas de son */ }
}

function Scramble({ text, run = true }: { text: string; run?: boolean }) {
  const [t, setT] = useState(text);
  useEffect(() => {
    if (!run) { setT(text); return; }
    let i = 0;
    const id = setInterval(() => {
      i++;
      setT(text.split('').map((ch, k) => k < i / 2 || ch === ' ' ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]).join(''));
      if (i / 2 >= text.length) clearInterval(id);
    }, 40);
    return () => clearInterval(id);
  }, [text, run]);
  return <>{t}</>;
}

function LockedGlyph() {
  const [g, setG] = useState('');
  useEffect(() => {
    const mk = () => Array.from({ length: 9 }, () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)]).join('');
    setG(mk()); const id = setInterval(() => setG(mk()), 380); return () => clearInterval(id);
  }, []);
  return <span className="mh-glyph">{g}</span>;
}

function ModuleHeader({ mod, qIndex, qCount, onBack, sound, setSound }: { mod: number; qIndex: number; qCount: number; onBack: () => void; sound: boolean; setSound: (b: boolean) => void }) {
  const [decrypt, setDecrypt] = useState(false);
  const prev = useRef(mod);
  useEffect(() => {
    if (mod !== prev.current) { prev.current = mod; setDecrypt(true); const t = setTimeout(() => setDecrypt(false), 900); return () => clearTimeout(t); }
  }, [mod]);
  return (
    <div className="mhead">
      <i className="corner tl" /><i className="corner tr" /><i className="corner bl" /><i className="corner br" />
      <div className="mh-top">
        <button className="mh-btn" onClick={onBack} aria-label="Retour">‹</button>
        <span className="mh-title"><span><span className="mh-bars">▮▮▮▮▮</span> [SYSTÈME]</span><b>DÉCHIFFREMENT : <Scramble text={MODULES[mod].label} run={decrypt} /></b></span>
        <span className="mh-count"><b>{mod}</b>/6</span>
        <button className="mh-btn" onClick={() => setSound(!sound)} aria-label="Son">{sound ? '🔊' : '🔇'}</button>
      </div>
      <div className="mh-chain">
        {MODULES.map((m, i) => (
          <div key={m.k} className={`mh-node ${i < mod ? 'done' : i === mod ? 'cur' : 'lock'} ${i === mod && decrypt ? 'decrypt' : ''}`}>
            <div className="mh-hex">{i <= mod ? <span className="mh-ic">{m.icon}</span> : <LockedGlyph />}</div>
            <span className="mh-lbl">{m.label}</span>
          </div>
        ))}
      </div>
      <div className="mh-dots">{Array.from({ length: qCount }, (_, i) => <i key={i} className={i <= qIndex ? 'on' : ''} />)}</div>
    </div>
  );
}

export function Onboarding({ onDone, initial, acct }: { onDone: (s: (prev: State) => State) => void; initial?: Profile; acct?: { user: Who; sync: SyncState } }) {
  const [phase, setPhase] = useState<'intro' | 'name' | 'quiz' | 'why' | 'analyse' | 'reveal'>('intro');
  const [name, setName] = useState(initial?.name || '');
  const [avatar, setAvatar] = useState(initial?.avatar || '🗡️');
  const [why, setWhy] = useState(initial?.why || '');
  const [a, setA] = useState<Answers>({ confidence: 5, busy: [], rest: '0' });
  const [qi, setQi] = useState(0);
  const [removed, setRemoved] = useState<string[]>([]);
  const [sound, setSound] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [paste, setPaste] = useState('');
  const [importErr, setImportErr] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  // Passer le questionnaire : on arrive direct dans l'app, programme vide, à construire soi-même
  const skip = () => {
    buzz(10);
    onDone(s => ({ ...s, onboarded: true, profile: { ...s.profile, name: s.profile.name || name.trim() || 'Joueur', avatar: s.profile.avatar || avatar },
      arc: s.quests.length ? s.arc : { id: uid(), name: `Arc ${s.pastArcs.length + 1}`, start: todayKey(), length: 66 } }));
  };
  // Importer une sauvegarde (fichier ou texte copié depuis un autre navigateur / appareil)
  const doImport = (text: string) => {
    try {
      const s = JSON.parse(text.trim());
      if (!s || !s.arc || !Array.isArray(s.quests)) throw new Error();
      buzz([10, 30, 10]);
      onDone(() => ({ ...migrate(s), onboarded: true }));
    } catch { setImportErr('Ce n’est pas une sauvegarde NMB valide.'); }
  };

  const qs = useMemo(() => visibleQuestions(a), [a]);
  const q: Question | undefined = qs[Math.min(qi, qs.length - 1)];
  const modIdx = q ? MODULES.findIndex(m => m.k === q.module) : 0;
  const modQs = q ? qs.filter(x => x.module === q.module) : [];

  const setAns = (id: string, v: Answers[string]) => setA(o => ({ ...o, [id]: v }));
  const next = () => {
    blip(sound, 1320, 0.05); buzz(8);
    if (qi + 1 >= qs.length) { setPhase('why'); } else setQi(qi + 1);
    window.scrollTo(0, 0);
  };
  const back = () => { if (qi === 0) setPhase('name'); else setQi(qi - 1); };

  const pickSingle = (v: string) => {
    setAns(q!.id, v); blip(sound, 880); buzz(10);
    if (q!.id === 'life' && v === '4') return;               // on montre l'aide avant de continuer
    const total = visibleQuestions({ ...a, [q!.id]: v }).length;
    setTimeout(() => { if (qi + 1 >= total) setPhase('why'); else setQi(qi + 1); window.scrollTo(0, 0); }, 260);
  };
  const toggleMulti = (v: string) => {
    const cur = (a[q!.id] as string[]) || [];
    const exclusive = ['aucune', 'non'];
    let nx = cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v];
    if (exclusive.includes(v) && !cur.includes(v)) nx = [v]; else nx = nx.filter(x => !exclusive.includes(x) || x === v);
    if (nx.length > (q!.max || 3)) return;
    setAns(q!.id, nx); blip(sound, 700); buzz(8);
  };

  // ---- Profil + programme ----
  const d = useMemo(() => derive(a), [a]);
  const length = Number(a.length || 66);
  const profile: Profile = useMemo(() => ({
    ...defaultProfile(), ...(initial || {}),
    name: name.trim() || 'Joueur', avatar, why: why.trim(),
    goals: d.goals, weaknesses: d.weaknesses, level: d.level, intensity: d.intensity, focus: d.focus, reasons: d.reasons, classKey: d.classKey,
    chrono: (a.chrono as 'matin' | 'soir') || 'matin', minutes: Number(a.minutes || 30),
    busyDays: (a.busy as string[]).map(Number), restDay: a.rest === 'none' ? null : Number(a.rest),
    answers: a,
  }), [a, d, name, avatar, why, initial]);
  const start = todayKey();
  const program = useMemo(() => phase === 'reveal' ? generateProgram(profile, length, start) : null, [phase, profile, length, start]);

  useEffect(() => { if (phase === 'analyse') { const t = setTimeout(() => { setPhase('reveal'); blip(sound, 1760, 0.15); }, 2600); return () => clearTimeout(t); } }, [phase, sound]);

  const finish = () => {
    if (!program) return;
    buzz([20, 40, 60]);
    const end = addDays(start, length - 1);
    const objs = ((a.objs as string[]) || []).map(k => OBJ[k]).filter(Boolean)
      .map(o => ({ id: uid(), title: o.title, date: end, stat: o.stat, done: false, tpl: o.k }));
    onDone(s => ({ ...s, onboarded: true, profile, arc: { id: uid(), name: `Arc ${s.pastArcs.length + 1}`, start, length }, quests: program.quests.filter(x => !removed.includes(x.id)),
      objectives: [...s.objectives.filter(o => o.done || o.date < start), ...objs] }));
  };

  const cls = CLASSES[d.classKey] || CLASSES.eveille;
  const sugg: string = '';

  return (
    <div className="onb">
      {phase === 'intro' && (
        <div className="onb-step center">
          <div className="sys-pop">
            <img className="onb-logo" src={logo} alt="NMB" />
            <Panel label="SYSTÈME">
              <p className="sys-big">Tu as été sélectionné pour devenir <b>Joueur</b>.</p>
              <p className="muted">Le Système va déchiffrer 6 modules : ton focus, ton corps, tes objectifs, ton repos, ta classe et ton rythme. Il construira ensuite <b style={{ color: 'var(--text)' }}>ton</b> programme, qui commence petit et se renforce jour après jour.</p>
              <button className="btn primary big" onClick={() => { blip(true, 1320); setSound(true); setPhase('name'); }}>Accepter</button>
              {accountsEnabled && !acct?.user && <button className="btn ghost" style={{ width: '100%', marginTop: 12 }} onClick={() => setLoginOpen(o => !o)}>👤 J’ai déjà un compte</button>}
              <div className="onb-alt">
                <button className="btn ghost" onClick={() => { setImportOpen(true); setImportErr(''); }}>📥 Importer mes données</button>
                <button className="btn ghost" onClick={skip}>Passer le questionnaire</button>
              </div>
              <p className="muted small">Passer : tu arrives direct dans l’app et tu construis ton programme toi-même (quêtes, objectifs, dates).</p>
            </Panel>
            {loginOpen && acct && <AccountPanel user={acct.user} sync={acct.sync} compact />}
            {acct?.user && <p className="mono small center" style={{ marginTop: 10, color: 'var(--good)' }}>Connecté : {acct.user.email}. Pas de sauvegarde sur ce compte pour l’instant : lance-toi, elle se fera automatiquement.</p>}
            {importOpen && (
              <Panel label="IMPORTER">
                <p className="muted small">Depuis l’autre navigateur ou appareil : Réglages → Données → <b>Exporter</b> (fichier) ou <b>Copier</b> (texte). Puis importe-le ici.</p>
                <button className="btn ghost" style={{ width: '100%' }} onClick={() => fileRef.current?.click()}>Choisir le fichier .json</button>
                <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={e => { const f = e.target.files?.[0]; if (f) f.text().then(doImport); }} />
                <textarea rows={3} value={paste} onChange={e => { setPaste(e.target.value); setImportErr(''); }} placeholder="…ou colle ici le texte copié" style={{ marginTop: 8 }} />
                <div className="modal-actions"><button className="btn ghost" onClick={() => setImportOpen(false)}>Annuler</button><button className="btn primary" disabled={!paste.trim()} onClick={() => doImport(paste)}>Importer</button></div>
                {importErr && <p className="mono small" style={{ color: 'var(--bad)' }}>{importErr}</p>}
              </Panel>
            )}
          </div>
        </div>
      )}

      {phase === 'name' && (
        <div className="onb-step">
          <h2 className="onb-title">Qui es-tu, <em>Joueur</em> ?</h2>
          <label className="field"><span>Ton nom de joueur</span>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="ex : Arthur" maxLength={20} autoFocus />
          </label>
          <div className="field"><span>Ton emblème</span>
            <div className="icon-grid big">{AVATARS.map(x => <button key={x} className={`icon-pick ${avatar === x ? 'on' : ''}`} onClick={() => setAvatar(x)}>{x}</button>)}</div>
          </div>
          <button className="btn primary big" disabled={!name.trim()} onClick={() => { blip(sound, 1320); setPhase('quiz'); setQi(0); }}>Commencer le déchiffrement</button>
        </div>
      )}

      {phase === 'quiz' && q && (
        <>
          <ModuleHeader mod={modIdx} qIndex={modQs.indexOf(q)} qCount={modQs.length} onBack={back} sound={sound} setSound={setSound} />
          <div className="onb-step quiz" key={q.id}>
            <h2 className="q-title">{q.title}</h2>
            {q.sub && <p className="muted">{q.sub}</p>}

            {q.type === 'single' && (
              <div className="opts">
                {q.opts!.map(o => (
                  <button key={o.v} className={`opt ${a[q.id] === o.v ? 'on' : ''}`} onClick={() => pickSingle(o.v)}>
                    {o.icon && <span className="opt-ic">{o.icon}</span>}<span>{o.label}</span>
                  </button>
                ))}
              </div>
            )}
            {q.id === 'life' && a.life === '4' && (
              <div className="help-card">
                <b>Merci de l’avoir dit.</b>
                <p>Une app peut t’aider à remettre de la structure, mais elle ne remplace pas quelqu’un à qui parler. Si c’est lourd en ce moment, parles-en à une personne de confiance ou appelle une ligne d’écoute, gratuitement et anonymement.</p>
                <p className="mono">Belgique · Télé-Accueil <b>107</b> · Centre de Prévention du Suicide <b>0800 32 123</b> (24h/24)</p>
                <button className="btn primary" onClick={next}>Continuer</button>
              </div>
            )}

            {q.type === 'multi' && (
              <>
                <div className="opts">
                  {q.opts!.map((o, idx) => {
                    const cur = (a[q.id] as string[]) || [];
                    const on = cur.includes(o.v);
                    const full = !on && cur.length >= (q.max || 3);
                    const head = o.group && o.group !== q.opts![idx - 1]?.group ? TIERS[o.group as Tier] : null;
                    const inf = q.id === 'objs' ? influence(o.v).length : 0;
                    return (
                      <div key={o.v} className="opt-wrap">
                        {head && <div className="opt-group" style={{ color: head.color }}><b>{head.icon} {head.label}</b><small>{head.text}</small></div>}
                        <button className={`opt multi ${on ? 'on' : ''} ${full ? 'dim' : ''}`} onClick={() => toggleMulti(o.v)}>
                          {o.icon && <span className="opt-ic">{o.icon}</span>}
                          <span className="opt-txt">{o.label}{inf >= 3 && <small className="opt-inf">touche {inf} autres objectifs</small>}</span>
                          <span className="opt-box">{on ? '✓' : ''}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
                {q.id === 'objs' && (() => {
                  const cur = (a.objs as string[]) || [];
                  const sugg = cur.flatMap(k => causesOf(k).filter(c => c.from.tier === 'racine' && !cur.includes(c.from.k)).slice(0, 1).map(c => ({ k, c })))
                    .filter((x, i, arr) => arr.findIndex(y => y.c.from.k === x.c.from.k) === i).slice(0, 2);
                  return sugg.length > 0 ? (
                    <div className="root-sugg">
                      <small className="mono">[SYSTÈME] LIEN DÉTECTÉ</small>
                      {sugg.map(({ k, c }) => (
                        <div key={c.from.k} className="rs-row">
                          <p>Tu as choisi <b>« {OBJ[k].short} »</b>. Sa racine fréquente : <b>{c.from.icon} {c.from.short}</b>, car {c.why}.</p>
                          <button className="btn ghost" disabled={cur.length >= (q.max || 5)} onClick={() => toggleMulti(c.from.k)}>+ Ajouter « {c.from.short} »</button>
                        </div>
                      ))}
                      <small className="muted">Seulement si ça te concerne : sois honnête avec toi-même.</small>
                    </div>
                  ) : null;
                })()}
                <div className="sticky-cta"><button className="btn primary big" disabled={!((a[q.id] as string[]) || []).length} onClick={next}>Continuer</button></div>
              </>
            )}

            {q.type === 'slider' && (
              <>
                <div className="slider-num">{a[q.id] as number}</div>
                <input className="slider" type="range" min={1} max={10} value={a[q.id] as number} onChange={e => { setAns(q.id, +e.target.value); blip(sound, 400 + +e.target.value * 90, 0.03); }} />
                <div className="slider-lbl"><span>Pas confiant</span><span>Très confiant</span></div>
                <div className="sticky-cta"><button className="btn primary big" onClick={next}>Continuer</button></div>
              </>
            )}

            {q.type === 'days' && (
              <>
                <div className="chips days">{ORDER.map(dd => {
                  const cur = (a.busy as string[]).map(Number);
                  return <button key={dd} className={`chip ${cur.includes(dd) ? 'on' : ''}`} onClick={() => { setAns('busy', (cur.includes(dd) ? cur.filter(x => x !== dd) : [...cur, dd]).map(String)); blip(sound, 700); }}>{DAY_SHORT[dd]}</button>;
                })}</div>
                <div className="field" style={{ marginTop: 22 }}><span>Un jour de repos pour le corps ?</span>
                  <div className="chips days">
                    {ORDER.map(dd => <button key={dd} className={`chip ${a.rest === String(dd) ? 'on' : ''}`} onClick={() => setAns('rest', String(dd))}>{DAY_SHORT[dd]}</button>)}
                    <button className={`chip ${a.rest === 'none' ? 'on' : ''}`} onClick={() => setAns('rest', 'none')}>Aucun</button>
                  </div>
                </div>
                <div className="sticky-cta"><button className="btn primary big" onClick={next}>Continuer</button></div>
              </>
            )}

            {q.type === 'voie' && (
              <div className="opts">
                {(['luffy', 'goku', 'onizuka'] as const).map(k => (
                  <button key={k} className={`opt voie ${a.voie === k ? 'on' : ''}`} style={{ ['--tc' as string]: PILLARS[k].color }} onClick={() => pickSingle(k)}>
                    <span className="opt-ic">{PILLARS[k].icon}</span>
                    <span className="voie-body"><b>{PILLARS[k].name} · {PILLARS[k].role}</b><small>« {PILLARS[k].verb} »</small></span>
                    {sugg === k && <span className="reco">RECOMMANDÉ</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {phase === 'why' && (
        <div className="onb-step">
          <h2 className="onb-title">Pourquoi tu <em>fais ça</em> ?</h2>
          <p className="muted">Cette phrase s’affichera dans ta fenêtre de statut. Les jours sans envie, c’est elle qui te rappellera pourquoi tu as commencé.</p>
          <textarea className="why-input" value={why} onChange={e => setWhy(e.target.value)} placeholder="Écris-la avec tes mots…" maxLength={140} rows={3} />
          <div className="chips wrap">{WHY_EX.map(w => <button key={w} className="chip" onClick={() => setWhy(w)}>{w}</button>)}</div>
          <button className="btn primary big" onClick={() => { blip(sound, 1320); setPhase('analyse'); }}>Générer mon programme</button>
        </div>
      )}

      {phase === 'analyse' && (
        <div className="onb-step center">
          <div className="analyse">
            <div className="scan" />
            <p className="mono">[ SYSTÈME ] ANALYSE DU JOUEUR…</p>
            <ul className="analyse-lines mono">
              <li>Modules déchiffrés · 6/6</li>
              <li>Points faibles · {d.weaknesses.length} ciblés</li>
              <li>Quêtes prioritaires · {d.focus.length}</li>
              <li>Programme sur {length} jours · génération</li>
            </ul>
          </div>
        </div>
      )}

      {phase === 'reveal' && program && (
        <div className="onb-step">
          <div className="class-card">
            <i className="corner tl" /><i className="corner tr" /><i className="corner bl" /><i className="corner br" />
            <small className="mono">[SYSTÈME] CLASSE ATTRIBUÉE</small>
            <div className="cc-sigil">{cls.sigil}</div>
            <div className="cc-name"><Scramble text={cls.name} /></div>
            <p className="muted">{cls.text}</p>
          </div>

          <Panel label="POURQUOI CE PROGRAMME">
            <ProfileSheet profile={profile} quests={program.quests.filter(x => !removed.includes(x.id))} length={length} />
          </Panel>

          <Panel label="TES QUÊTES · ORDRE D’ARRIVÉE">
            <p className="muted small" style={{ marginBottom: 10 }}>{program.finalCount} quêtes au total, {program.startCount} dès le jour 1. Touche une quête pour la retirer. Tu pourras tout modifier plus tard.</p>
            <div className="preset-list">
              {program.quests.map(x => {
                const st = x.stages![0], last = x.stages![x.stages!.length - 1];
                const off = removed.includes(x.id);
                return (
                  <button key={x.id} className={`preset ${off ? '' : 'on'}`} onClick={() => setRemoved(r => off ? r.filter(y => y !== x.id) : [...r, x.id])}>
                    <span className="preset-ic">{x.icon}</span>
                    <span className="preset-body">
                      <b>{st.name}{st.target ? ` · ${st.target} ${x.unit}` : ''}</b>
                      <small style={{ color: STATS[x.stat].color }}>
                        {st.from === 0 ? 'Dès le jour 1' : `Débloquée jour ${st.from + 1}`} · {st.days.length}×/sem
                        {last.level > st.level ? ` → ${last.name}${last.target ? ` ${last.target}` : ''}` : ''}
                      </small>
                    </span>
                    <RankBadge rank={st.rank} size="sm" />
                    <span className="check">{off ? '' : '✓'}</span>
                  </button>
                );
              })}
            </div>
          </Panel>

          <Panel label="RÉPARTITION EN FIN DE PROGRAMME">
            <WeekLoad quests={program.quests.filter(x => !removed.includes(x.id))} busy={profile.busyDays} />
          </Panel>

          <div className="sticky-cta"><button className="btn primary big pulse" onClick={finish}>Lancer l’arc · Jour 1</button></div>
        </div>
      )}
    </div>
  );
}

export function WeekLoad({ quests, busy }: { quests: { icon: string; stages?: { days: number[] }[]; days: number[] }[]; busy: number[] }) {
  const counts = ORDER.map(d => quests.filter(q => (q.stages ? q.stages[q.stages.length - 1].days : q.days).includes(d)));
  const max = Math.max(1, ...counts.map(c => c.length));
  return (
    <div className="weekload">
      {ORDER.map((d, i) => (
        <div key={d} className="wl-col">
          <div className="wl-icons">{counts[i].map((q, j) => <span key={j}>{q.icon}</span>)}</div>
          <div className="wl-bar"><i style={{ height: `${(counts[i].length / max) * 100}%` }} /></div>
          <span className={`wl-d ${busy.includes(d) ? 'busy' : ''}`}>{DAY_SHORT[d]}</span>
        </div>
      ))}
    </div>
  );
}
