import { useLayoutEffect, useRef, useState } from 'react';
import { OBJECTIVES, OBJ, TIERS, causesOf, influence, type Tier } from '../lib/objectives';
import { Panel } from './ui';

/* « Comprendre » : la carte des liens entre habitudes + le guide de l'addiction. */

const TIER_ORDER: Tier[] = ['racine', 'fondation', 'resultat'];

type Edge = { from: string; to: string; level: 1 | 2 };
const TIER_IX: Record<Tier, number> = { racine: 0, fondation: 1, resultat: 2 };

/** Les liens à dessiner : uniquement d'une colonne à la suivante (racine → fondation → résultat),
    pour que tout se lise comme une cascade qui part des racines. */
function cascade(sel: string): { edges: Edge[]; down: Set<string>; up: Set<string>; chains: string[][] } {
  const o = OBJ[sel]; const edges: Edge[] = []; const down = new Set<string>(); const up = new Set<string>(); const chains: string[][] = [];
  if (!o) return { edges, down, up, chains };
  const ti = TIER_IX[o.tier];
  const next = (k: string) => (OBJ[k]?.links || []).map(l => l.to).filter(t => TIER_IX[OBJ[t].tier] === TIER_IX[OBJ[k].tier] + 1);
  const prev = (k: string) => causesOf(k).map(c => c.from.k).filter(f => TIER_IX[OBJ[f].tier] === TIER_IX[OBJ[k].tier] - 1);
  // vers la droite
  const l1 = next(sel);
  l1.forEach(t => { edges.push({ from: sel, to: t, level: 1 }); down.add(t); });
  if (ti === 0) {
    const reached = new Set<string>();
    l1.forEach(f => next(f).forEach(r => { edges.push({ from: f, to: r, level: 2 }); down.add(r); reached.add(r); chains.push([sel, f, r]); }));
    // effets directs racine → résultat : on les fait passer par une fondation touchée
    o.links.map(l => l.to).filter(t => OBJ[t].tier === 'resultat' && !reached.has(t)).forEach(r => {
      const bridge = l1[0]; if (!bridge) return;
      edges.push({ from: bridge, to: r, level: 2 }); down.add(r); chains.push([sel, bridge, r]);
    });
  }
  // vers la gauche
  const p1 = prev(sel);
  p1.forEach(f => { edges.push({ from: f, to: sel, level: 1 }); up.add(f); });
  if (ti === 2) p1.forEach(f => prev(f).forEach(r => { edges.push({ from: r, to: f, level: 2 }); up.add(r); chains.push([r, f, sel]); }));
  if (ti === 1) p1.forEach(r => l1.forEach(x => chains.push([r, sel, x])));
  return { edges, down, up, chains };
}

export function HabitMap() {
  const [sel, setSel] = useState<string>('nophone');
  const box = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<{ x1: number; y1: number; x2: number; y2: number; kind: 'out' | 'in'; level: 1 | 2 }[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const cas = cascade(sel);

  useLayoutEffect(() => {
    const draw = () => {
      const root = box.current; if (!root) return;
      const r0 = root.getBoundingClientRect();
      const pos = (k: string) => { const el = root.querySelector(`[data-k="${k}"]`) as HTMLElement | null; if (!el) return null; const r = el.getBoundingClientRect(); return { l: r.left - r0.left, r: r.right - r0.left, y: r.top - r0.top + r.height / 2 }; };
      const L: typeof lines = [];
      for (const e of cascade(sel).edges) {
        const a = pos(e.from), b = pos(e.to); if (!a || !b) continue;
        const kind = cas.up.has(e.from) || (e.to === sel && e.from !== sel) ? 'in' : 'out';
        L.push({ x1: a.r, y1: a.y, x2: b.l - 4, y2: b.y, kind, level: e.level });
      }
      setLines(L); setSize({ w: root.clientWidth, h: root.clientHeight });
    };
    draw();
    const ro = new ResizeObserver(draw); if (box.current) ro.observe(box.current);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel]);

  const o = OBJ[sel];
  const inf = influence(sel);
  const nm = (k: string) => `${OBJ[k].icon} ${OBJ[k].short}`;
  return (
    <>
      <div className="hmap" ref={box}>
        <svg className="hmap-lines" width={size.w} height={size.h}>
          <defs>
            <marker id="arr-out" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" className="arr out" /></marker>
            <marker id="arr-in" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" className="arr in" /></marker>
          </defs>
          {lines.map((l, i) => {
            const mx = (l.x1 + l.x2) / 2;
            return <path key={i} d={`M${l.x1},${l.y1} C${mx},${l.y1} ${mx},${l.y2} ${l.x2},${l.y2}`} className={`${l.kind} lv${l.level}`} markerEnd={`url(#arr-${l.kind})`} />;
          })}
        </svg>
        {TIER_ORDER.map(t => (
          <div key={t} className="hcol">
            <div className="hcol-h" style={{ color: TIERS[t].color }}>{TIERS[t].icon} {TIERS[t].label}</div>
            {OBJECTIVES.filter(x => x.tier === t).map(x => (
              <button key={x.k} data-k={x.k}
                className={`hnode ${x.k === sel ? 'sel' : ''} ${cas.down.has(x.k) ? 'out' : ''} ${cas.up.has(x.k) ? 'in' : ''} ${x.k !== sel && !cas.down.has(x.k) && !cas.up.has(x.k) ? 'dim' : ''}`}
                style={{ ['--tc' as string]: TIERS[t].color }} onClick={() => setSel(x.k)}>
                <span>{x.icon}</span>{x.short}
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="hmap-legend"><span><i className="out" />agit sur</span><span><i className="in" />vient de</span><span><i className="lv2" />effet en cascade</span></div>
      {o && (
        <div className="hdetail" style={{ ['--tc' as string]: TIERS[o.tier].color }}>
          <h4>{o.icon} {o.title}</h4>
          <small style={{ color: TIERS[o.tier].color }}>{TIERS[o.tier].icon} {TIERS[o.tier].label}{inf.length ? ` · touche ${inf.length} objectif${inf.length > 1 ? 's' : ''} en tout (direct + indirect)` : ''}</small>
          {cas.chains.length > 0 && <><h5>La cascade</h5><div className="hchains">{[...new Set(cas.chains.map(c => c.join('>')))].slice(0, 8).map(c => <span key={c}>{c.split('>').map(nm).join('  →  ')}</span>)}</div></>}
          {o.links.length > 0 && <><h5>Agit sur</h5>{o.links.map(l => <p key={l.to}><b>{nm(l.to)}</b> : {l.why}</p>)}</>}
          {causesOf(sel).length > 0 && <><h5>Vient de</h5>{causesOf(sel).map(c => <p key={c.from.k}><b>{c.from.icon} {c.from.short}</b> : {c.why}</p>)}</>}
        </div>
      )}
    </>
  );
}

const SELF_TEST = [
  'J’y passe souvent plus de temps (ou j’en prends plus) que prévu.',
  'J’ai déjà essayé de réduire sans y arriver.',
  'J’y pense souvent quand je ne le fais pas.',
  'Ça me coûte : sommeil, études, argent, relations.',
  'Je le fais surtout pour ne pas ressentir quelque chose (stress, ennui, tristesse).',
  'Je deviens irritable ou mal quand je ne peux pas.',
  'Il m’en faut plus qu’avant pour le même effet.',
  'Je le cache ou je minimise quand on m’en parle.',
];

export function Addiction() {
  const [checks, setChecks] = useState<number[]>([]);
  const n = checks.length;
  const verdict = n <= 2 ? { t: 'Plutôt sous contrôle. Reste attentif aux moments où ça déborde.', c: 'var(--good)' }
    : n <= 4 ? { t: 'Des signes de perte de contrôle. C’est le bon moment pour agir : une quête « racine » est faite pour ça.', c: 'var(--warn)' }
    : { t: 'Beaucoup de signes. Ce n’est pas une faiblesse de caractère : c’est un mécanisme du cerveau. En parler aide vraiment (voir les contacts plus bas).', c: 'var(--bad)' };

  return (
    <>
      <Panel label="COMMENT ON DEVIENT ACCRO">
        <div className="loop">
          {['Déclencheur', 'Envie', 'Action', 'Récompense'].map((x, i) => <span key={x} className="loop-step"><b>{i + 1}</b>{x}</span>)}
          <span className="loop-back">↺ et le cerveau retient le lien</span>
        </div>
        <ul className="und-list">
          <li><b>Le désir n’est pas le plaisir.</b> La dopamine pousse surtout à <i>vouloir</i>, pas à apprécier. Avec le temps, on peut avoir de plus en plus envie de quelque chose qui fait de moins en moins plaisir.</li>
          <li><b>Les déclencheurs.</b> Un lieu, une heure, une personne, une émotion finissent par lancer l’envie tout seuls : le lit et le téléphone, la pause et la cigarette, la soirée et l’alcool.</li>
          <li><b>La récompense imprévisible</b> est la plus addictive : on ne sait jamais ce que le prochain scroll, la prochaine partie ou la prochaine vidéo va donner. C’est le principe des machines à sous.</li>
          <li><b>Le piège du soulagement.</b> On commence pour le plaisir, on continue pour fuir le stress, l’ennui ou le manque. L’émotion devient le déclencheur, et le stress amplifie l’envie.</li>
          <li><b>La tolérance.</b> Le cerveau s’adapte : il en faut plus pour le même effet, et le reste de la vie paraît plus fade.</li>
          <li><b>L’accès facile.</b> Plus c’est disponible (le téléphone en poche), plus c’est dur. C’est pour ça que changer l’environnement marche mieux que la volonté.</li>
        </ul>
      </Panel>

      <Panel label="TOUT PEUT LE DEVENIR, MÊME LE SPORT">
        <p className="und-p">Il y a les <b>produits</b> (tabac, alcool, cannabis, autres drogues) et les <b>comportements</b> (téléphone, réseaux, jeux vidéo, porno, jeux d’argent, achats, travail… et même le sport). Ce n’est pas l’activité qui compte, c’est la relation avec elle :</p>
        <div className="crit">
          <span>🎛️ Perte de contrôle</span><span>⚠️ Continuer malgré les conséquences</span><span>🕳️ Ça prend la place du reste</span><span>😣 Manque quand on arrête</span>
        </div>
        <p className="und-p"><b>Le sport aussi :</b> s’entraîner blessé, culpabiliser dès qu’on rate une séance, sacrifier le sommeil ou les proches pour s’entraîner, ne plus supporter un jour de repos. Le repos fait partie de l’entraînement.</p>
      </Panel>

      <Panel label="AUTOTEST" right={<span className="mono small">{n}/{SELF_TEST.length}</span>}>
        <p className="muted small" style={{ marginBottom: 8 }}>Pense à une habitude précise (téléphone, jeux, cannabis…) et coche ce qui est vrai. Ce n’est pas un diagnostic, juste un miroir. Rien n’est enregistré.</p>
        <div className="checks">
          {SELF_TEST.map((t, i) => (
            <button key={i} className={`chk ${checks.includes(i) ? 'done' : ''}`} onClick={() => setChecks(c => c.includes(i) ? c.filter(x => x !== i) : [...c, i])}>
              <span className="box">{checks.includes(i) ? '✓' : ''}</span><span className="lbl">{t}</span>
            </button>
          ))}
        </div>
        {n > 0 && <p className="verdict" style={{ borderColor: verdict.c, color: verdict.c }}>{verdict.t}</p>}
      </Panel>

      <Panel label="COMMENT EN SORTIR">
        <ol className="und-steps">
          <li><b>Repère ton déclencheur.</b> Quand exactement ? Où ? Avec qui ? Quelle émotion juste avant ? Le test « HALT » : est-ce que j’ai faim, je suis en colère, seul, fatigué ?</li>
          <li><b>Ajoute de la friction.</b> Rends-le plus difficile : téléphone hors de la chambre, apps supprimées, rien à la maison, bloqueurs.</li>
          <li><b>Remplace, ne supprime pas.</b> L’habitude répondait à un besoin (se détendre, s’occuper, oublier). Trouve une autre réponse au même besoin : chaque guide de quête « racine » propose des remplacements.</li>
          <li><b>Surfe l’envie.</b> Une envie monte, atteint un pic puis redescend, souvent en 15 à 20 minutes. Respire, bouge, attends : tu n’es pas obligé d’obéir.</li>
          <li><b>Ne rate jamais deux fois.</b> Un écart est un accident, pas un échec. C’est la reprise rapide qui compte.</li>
          <li><b>Commence par les racines.</b> Quand le téléphone ou un produit recule, le sommeil, la concentration et le moral remontent tout seuls (voir la carte au-dessus).</li>
          <li><b>Parles-en.</b> À quelqu’un de confiance, ou à un service spécialisé. C’est gratuit, anonyme, et ça marche mieux qu’en solo.</li>
        </ol>
      </Panel>

      <Panel label="AIDE GRATUITE EN BELGIQUE">
        <div className="helplines">
          <p><b>Infor-Drogues & Addictions</b> · drogues, alcool, écrans, jeux · <span className="mono">02 227 52 52</span></p>
          <p><b>Tabacstop</b> · tabac et vape, coaching gratuit · <span className="mono">0800 111 00</span></p>
          <p><b>Aide Alcool</b> · aide en ligne · <span className="mono">aide-alcool.be</span></p>
          <p><b>Jeux d’argent</b> · aide en ligne · <span className="mono">joueurs.aide-en-ligne.be</span></p>
          <p><b>Si ça va vraiment mal</b> · Centre de Prévention du Suicide · <span className="mono">0800 32 123</span></p>
        </div>
      </Panel>
    </>
  );
}

export function Understand() {
  return (
    <>
      <h2 className="code-h">La carte des habitudes</h2>
      <p className="muted">Tout est lié. Touche un objectif pour voir sa cascade : les <b style={{ color: TIERS.racine.color }}>racines</b> agissent sur les <b style={{ color: TIERS.fondation.color }}>fondations</b>, qui agissent sur les <b style={{ color: TIERS.resultat.color }}>résultats</b>. Au final, tout part d’une racine.</p>
      <HabitMap />
      <h2 className="code-h">L’addiction</h2>
      <p className="muted">Comprendre le mécanisme, c’est déjà reprendre un peu de contrôle.</p>
      <Addiction />
    </>
  );
}
