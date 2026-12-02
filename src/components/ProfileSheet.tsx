import { useState } from 'react';
import type { Profile, Quest } from '../lib/types';
import { QuestDetail } from './QuestDetail';
import { STATS } from '../lib/game';
import { DAY_SHORT } from '../lib/dates';
import { PHASES, PROGRAM_RULES, phaseStarts } from '../lib/program';
import { CLASSES, QUESTIONS, derive, labelOf, type Answers } from '../lib/quiz';
import { RankBadge } from './ui';

const ORDER = [1, 2, 3, 4, 5, 6, 0];
const INT_LABEL = { doux: 'Douce', equilibre: 'Équilibrée', hardcore: 'Intense', extreme: 'Extrême' };
const daysTxt = (d: number[]) => d.length === 7 ? 'tous les jours' : ORDER.filter(x => d.includes(x)).map(x => DAY_SHORT[x]).join(' · ');

const SUMMARY: { id: string; label: string }[] = [
  { id: 'life', label: 'Ta vie en ce moment' }, { id: 'areas', label: 'Domaines prioritaires' }, { id: 'habit', label: 'Mauvaises habitudes' },
  { id: 'mental', label: 'Ce qui pèse sur ton mental' }, { id: 'need', label: 'Ton besoin' }, { id: 'activity', label: 'Activité physique' },
  { id: 'body', label: 'Pour ton corps' }, { id: 'sleep', label: 'Sommeil' }, { id: 'level', label: 'Ton niveau' }, { id: 'attempts', label: 'Tentatives passées' },
  { id: 'confidence', label: 'Confiance pour 7 jours' }, { id: 'challenge', label: 'Défi souhaité' }, { id: 'minutes', label: 'Temps par jour' }, { id: 'predict', label: 'Tes journées' },
];

function answerText(a: Answers, id: string): string | null {
  const v = a[id];
  if (v === undefined || (Array.isArray(v) && !v.length)) return null;
  if (id === 'confidence') return `${v}/10`;
  if (Array.isArray(v)) return v.map(x => labelOf(id, x)).join(', ');
  return labelOf(id, String(v));
}

export function ProfileSheet({ profile, quests, length }: { profile: Profile; quests: Quest[]; length: number }) {
  const [guide, setGuide] = useState<Quest | null>(null);
  const a = profile.answers || {};
  const hasAnswers = Object.keys(a).length > 3;
  const d = hasAnswers ? derive(a) : null;
  const cls = CLASSES[profile.classKey || ''] || CLASSES.eveille;
  const staged = quests.filter(q => !q.archived && q.stages?.length).sort((x, y) => x.stages![0].from - y.stages![0].from);
  const start = staged.filter(q => q.stages![0].from === 0).length;
  const lastUnlock = Math.max(0, ...staged.map(q => q.stages![0].from)) + 1;
  const gaps = staged.map(q => q.stages![0].from).filter(f => f > 0);
  const every = gaps.length > 1 ? Math.round((gaps[gaps.length - 1] - gaps[0]) / (gaps.length - 1)) : gaps[0] || 0;
  const starts = phaseStarts(length);

  return (
    <div className="sheet">
      <div className="sheet-head">
        <span className="sh-sigil">{cls.sigil}</span>
        <div><small className="mono">FICHE JOUEUR</small><h3>{profile.avatar} {profile.name} · {cls.name}</h3><p className="muted small">{cls.text}</p></div>
      </div>

      {hasAnswers && (
        <section>
          <h4>01 · Ce que tu as répondu</h4>
          <div className="sh-answers">
            {SUMMARY.map(s => { const t = answerText(a, s.id); return t ? <div key={s.id} className="sh-row"><span>{s.label}</span><b>{t}</b></div> : null; })}
            {profile.busyDays.length > 0 && <div className="sh-row"><span>Jours chargés</span><b>{ORDER.filter(x => profile.busyDays.includes(x)).map(x => DAY_SHORT[x]).join(', ')}</b></div>}
            <div className="sh-row"><span>Jour de repos</span><b>{profile.restDay === null ? 'aucun' : DAY_SHORT[profile.restDay]}</b></div>
          </div>
        </section>
      )}

      <section>
        <h4>02 · Comment le Système a réglé ton programme</h4>
        <div className="sh-facts">
          <div><b>{INT_LABEL[profile.intensity]}</b><small>intensité</small></div>
          <div><b>{staged.length}</b><small>quêtes au total</small></div>
          <div><b>{start}</b><small>dès le jour 1</small></div>
          <div><b>~{every || '–'} j</b><small>entre 2 déblocages</small></div>
        </div>
        {d && <ul className="sh-list">{d.intensityWhy.map((t, i) => <li key={i}>{t}</li>)}</ul>}
        <ul className="sh-list">
          <li>Tu commences avec <b>{start} quêtes</b> seulement : changer trop de choses d’un coup est la première cause d’abandon.</li>
          <li>Ensuite, une nouvelle quête arrive environ <b>tous les {every || 5} jours</b> (jamais plus de 2 par semaine). La dernière arrive au <b>jour {lastUnlock}</b> : la fin de l’arc sert à consolider.</li>
          <li>Une quête ne se renforce qu’au début d’une phase, et seulement après <b>au moins {PROGRAM_RULES.minDaysBeforeLevelUp} jours</b> de pratique.</li>
          {profile.busyDays.length > 0 && <li>Les quêtes longues évitent tes jours chargés ; le sport n’est jamais deux jours d’affilée{profile.restDay !== null ? ` et jamais le ${DAY_SHORT[profile.restDay].toLowerCase()}` : ''}.</li>}
          {d?.notes.map((t, i) => <li key={`n${i}`}>{t}</li>)}
        </ul>
      </section>

      <section>
        <h4>03 · Pourquoi ces quêtes</h4>
        <div className="sh-quests">
          {staged.map(q => {
            const st = q.stages!;
            return (
              <div key={q.id} className="shq">
                <div className="shq-top"><span className="shq-ic">{q.icon}</span><b>{st[0].name}</b><RankBadge rank={st[0].rank} size="sm" /><span className="mono shq-day">J{st[0].from + 1}</span><button className="g-btn" onClick={() => setGuide(q)} aria-label="Guide">📖</button></div>
                <p className="shq-why">{q.reason || 'Choisie pour compléter ton programme.'}</p>
                {q.when && <p className="shq-when">⏰ {q.when}</p>}
                <p className="shq-evo mono">
                  {st.map((s, i) => <span key={i}>{i > 0 && ' → '}J{s.from + 1} {s.name.replace(/\s*\(.*\)/, '')}{s.target ? ` ${s.target}` : ''} ({daysTxt(s.days)})</span>)}
                </p>
                <small style={{ color: STATS[q.stat].color }}>{STATS[q.stat].icon} {STATS[q.stat].label}</small>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h4>04 · Les phases</h4>
        {PHASES.map((ph, i) => <div key={i} className="sh-row"><span>{i + 1}. {ph.name} · J{starts[i] + 1}–{starts[i + 1] ?? length}</span><b>{staged.filter(q => q.stages![0].from >= starts[i] && q.stages![0].from < (starts[i + 1] ?? length)).length} nouvelle(s)</b></div>)}
      </section>

      <section>
        <h4>05 · Sur quoi c’est basé</h4>
        <ul className="sh-list">
          <li><b>66 jours en moyenne</b> pour qu’une habitude devienne automatique (de 18 à 254 jours selon les gens) : étude de Phillippa Lally, UCL.</li>
          <li><b>Rater un jour n’efface rien</b> : dans la même étude, un oubli isolé n’a pas freiné la formation de l’habitude. C’est la répétition qui compte.</li>
          <li><b>Petit d’abord</b> : commencer par des versions minuscules et peu d’habitudes à la fois (BJ Fogg, James Clear).</li>
          <li><b>Quand et où</b> : décider à l’avance du moment et du lieu multiplie par 2 à 3 les chances de tenir. C’est pour ça que chaque quête a un moment conseillé (⏰).</li>
        </ul>
      </section>
      {!hasAnswers && <p className="muted small">Refais le questionnaire (onglet Quêtes → Refaire le questionnaire) pour voir le détail de tes réponses.</p>}
      <p className="muted small" style={{ display: 'none' }}>{QUESTIONS.length}</p>
      {guide && <QuestDetail q={guide} state={{ quests, profile }} onClose={() => setGuide(null)} />}
    </div>
  );
}
