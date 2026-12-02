import { useMemo, useState } from 'react';
import type { State, WhyChain } from '../lib/types';
import { CHAIN_EXAMPLE, CHAIN_ROOTS, CHAIN_RULES, CHAIN_WHEN, GREAT_GOALS, MODE_EMPLOI, whyCards, type WhyCard } from '../lib/why';
import { STATS } from '../lib/game';
import { buzz, uid } from '../lib/store';
import { todayKey } from '../lib/dates';
import { Panel } from './ui';
import { WhyCards } from './WhyCards';

/* « Boussole » : se rappeler pourquoi on fait les choses, et des techniques pour avancer. */

export function GreatGoals({ state }: { state: State }) {
  const [open, setOpen] = useState<string | null>(null);
  const active = state.quests.filter(q => !q.archived);
  return (
    <div className="gg-grid">
      {GREAT_GOALS.map(g => {
        const qs = active.filter(q => q.libKey && g.keys.includes(q.libKey));
        const on = open === g.k;
        return (
          <button key={g.k} className={`gg ${on ? 'on' : ''}`} style={{ ['--gc' as string]: g.color }} onClick={() => { setOpen(on ? null : g.k); buzz(6); }}>
            <span className="gg-top"><span className="mono">{String(g.n).padStart(2, '0')}</span><span className="gg-ic">{g.icon}</span></span>
            <b>{g.title}</b>
            <span className="gg-bar">{Array.from({ length: 4 }, (_, i) => <i key={i} className={i < qs.length ? 'on' : ''} />)}</span>
            {on && (
              <span className="gg-more">
                <span>{g.text}</span>
                {qs.length
                  ? <span className="gg-qs">{qs.map(q => <span key={q.id}>{q.icon} {q.name}</span>)}</span>
                  : <em>Aucune quête ne nourrit ce domaine pour l’instant.</em>}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function Revision({ state }: { state: State }) {
  const [seed, setSeed] = useState(0);
  const cards = useMemo(() => {
    const all: (WhyCard & { color: string })[] = [];
    state.quests.filter(q => !q.archived).forEach(q => whyCards(q.libKey, q.myWhy).forEach(c => all.push({ q: `${q.icon} ${c.q}`, a: c.a, color: STATS[q.stat].color })));
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(((Math.sin(i * 99 + seed * 7) + 1) / 2) * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
    return all;
  }, [state.quests, seed]);
  if (!cards.length) return <p className="muted small">Ajoute des quêtes pour avoir tes cartes à réviser.</p>;
  return (
    <>
      <WhyCards key={seed} cards={cards} />
      <button className="link-btn" onClick={() => { setSeed(s => s + 1); buzz(8); }}>🔀 Mélanger</button>
    </>
  );
}

export function ModeEmploi() {
  const [open, setOpen] = useState<number>(1);
  return (
    <div className="mode">
      {MODE_EMPLOI.map(m => (
        <div key={m.n} className={`mode-step ${open === m.n ? 'on' : ''}`}>
          <button className="mode-h" onClick={() => setOpen(open === m.n ? 0 : m.n)}>
            <span className="mode-n">{m.n}</span><span className="mode-ic">{m.icon}</span><b>{m.title}</b><span className="chev">{open === m.n ? '−' : '+'}</span>
          </button>
          {open === m.n && (
            <div className="mode-b">
              <p><b>But :</b> {m.goal}</p>
              <ul>{m.items.map((t, i) => <li key={i}>{t}</li>)}</ul>
              <p className="mode-ex">📝 <b>Exercice :</b> {m.exercise}</p>
              {m.anchor && <p className="mode-anchor">« {m.anchor} »</p>}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export function WhyChainTool({ state, update }: { state: State; update: (fn: (s: State) => State) => void }) {
  const [topic, setTopic] = useState('');
  const [steps, setSteps] = useState<string[]>([]);
  const [cur, setCur] = useState('');
  const [root, setRoot] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [showEx, setShowEx] = useState(false);
  const started = steps.length > 0 || topic.trim().length > 0;
  const prompt = steps.length === 0 ? 'Pourquoi je veux faire ça ?' : 'Pourquoi cette réponse est importante ?';
  const add = () => { if (!cur.trim()) return; setSteps(s => [...s, cur.trim()]); setCur(''); buzz(10); };
  const reset = () => { setTopic(''); setSteps([]); setCur(''); setRoot(null); setSaved(false); };
  const save = () => {
    const ch: WhyChain = { id: uid(), date: todayKey(), topic: topic.trim(), steps, root: root || undefined };
    update(s => ({ ...s, whyChains: [ch, ...(s.whyChains || [])].slice(0, 30) })); setSaved(true); buzz([10, 30, 10]);
  };
  const past = state.whyChains || [];

  return (
    <>
      <p className="muted small">À utiliser en cas de : {CHAIN_WHEN.join(' · ')}. Le mieux reste d’écrire à la main ; ici c’est la version rapide.</p>
      <div className="chain">
        <label className="field"><span>Ce que je veux faire (ou arrêter)</span>
          <input value={topic} onChange={e => setTopic(e.target.value)} placeholder="ex : arrêter de scroller le soir" maxLength={80} disabled={steps.length > 0} />
        </label>
        {steps.map((s, i) => (
          <div key={i} className="chain-step"><span className="mono">{i === 0 ? 'POURQUOI ?' : `POURQUOI ? ×${i + 1}`}</span><p>{s}</p></div>
        ))}
        {topic.trim() && !root && steps.length < 7 && (
          <div className="chain-ask">
            <b>{prompt}</b>
            <div className="chain-in"><input value={cur} onChange={e => setCur(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} placeholder="Parce que…" maxLength={140} /><button className="btn primary" onClick={add} disabled={!cur.trim()}>→</button></div>
            {steps.length >= 2 && (
              <div className="chain-root">
                <small className="muted">Tu es arrivé à quelque chose qui te touche ? C’est…</small>
                <div className="chips">{CHAIN_ROOTS.map(r => <button key={r} className="chip" onClick={() => { setRoot(r); buzz([10, 40, 10]); }}>{r}</button>)}</div>
              </div>
            )}
            {steps.length > 0 && steps.length < 5 && <small className="muted">Continue jusqu’à environ 5 fois.</small>}
          </div>
        )}
        {root && (
          <div className="chain-done">
            <b>✅ Racine trouvée : {root}.</b>
            <p>« {steps[steps.length - 1]} »</p>
            <p className="muted small">Maintenant, tu travailles la racine, pas le symptôme.</p>
            <div className="row-btns">{!saved ? <button className="btn primary" onClick={save}>Garder cette chaîne</button> : <span className="mono" style={{ color: 'var(--good)' }}>Gardée ✓</span>}<button className="btn ghost" onClick={reset}>Nouvelle chaîne</button></div>
          </div>
        )}
        {started && !root && <button className="link-btn" onClick={reset}>Recommencer</button>}
      </div>

      <div className="chain-express">
        <small className="mono">VERSION EXPRESS · 30 SECONDES</small>
        <b>Avant une action importante : « Pourquoi je fais ça, vraiment ? »</b>
        <span>Réponse faible → tu simplifies. Réponse forte → tu agis.</span>
      </div>

      <div className="chain-rules">
        {CHAIN_RULES.map(r => <div key={r.when}><b>{r.when}</b><span>→ {r.do}</span></div>)}
      </div>

      <button className="link-btn" onClick={() => setShowEx(x => !x)}>{showEx ? 'Cacher l’exemple' : 'Voir un exemple'}</button>
      {showEx && <div className="chain-ex">{CHAIN_EXAMPLE.map((t, i) => <p key={i}>{i > 0 && <span className="mono">pourquoi ? → </span>}{t}{i === CHAIN_EXAMPLE.length - 1 && ' ✅'}</p>)}</div>}

      {past.length > 0 && (
        <div className="chain-past">
          <h5>Mes chaînes</h5>
          {past.slice(0, 6).map(ch => (
            <details key={ch.id}>
              <summary><span className="mono">{ch.date.slice(5).split('-').reverse().join('/')}</span> {ch.topic}</summary>
              {ch.steps.map((s, i) => <p key={i}>→ {s}</p>)}
              {ch.root && <p className="mono" style={{ color: 'var(--good)' }}>Racine : {ch.root}</p>}
            </details>
          ))}
        </div>
      )}
    </>
  );
}

export function Compass({ state, update }: { state: State; update: (fn: (s: State) => State) => void }) {
  return (
    <>
      <p className="code-intro">Ça paraît simple, mais c’est le plus important : <b>comprendre pourquoi tu fais les choses</b>, et avoir des techniques quand ça coince.</p>
      <h2 className="code-h">🌍 Les 8 Great Goals</h2>
      <p className="muted small">Les 8 domaines d’une vie pleine. Touche un domaine pour voir les quêtes qui le nourrissent.</p>
      <GreatGoals state={state} />
      <h2 className="code-h">💭 Réviser mes pourquoi</h2>
      <Panel label="CARTES"><Revision state={state} /></Panel>
      <h2 className="code-h">🧠 La chaîne des pourquoi</h2>
      <Panel label="BRAIN HACK"><WhyChainTool state={state} update={update} /></Panel>
      <h2 className="code-h">📝 Le mode d’emploi</h2>
      <p className="muted small">Pour commencer, changer, vivre pleinement.</p>
      <ModeEmploi />
    </>
  );
}
