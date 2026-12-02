import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import type { Quest, State } from '../lib/types';
import type { Computed } from '../lib/game';
import { ACHIEVEMENTS, MILESTONES, STATS, STAT_KEYS } from '../lib/game';
import { RankBadge } from '../components/ui';
import type { Who } from '../lib/account';
import type { SyncState } from '../lib/store';
import { buzz } from '../lib/store';
import { PageHead } from '../components/PageHead';
import { AccountPanel } from '../components/AccountPanel';
import { Panel } from '../components/ui';
import { questIcon } from '../components/QuestArt';
import {
  accept, ago, cleanHandle, decline, findPlayer, friends, inviteLink, publish, requests, sendRequest, unfriend, validHandle,
  type Card, type Player, type Request,
} from '../lib/social';

type Sort = 'serie' | 'niveau' | 'jour';

/* Social : ton profil partagé, tes potes, leurs journées. */
export function Social({ state, c, update, acct, onBack }: {
  state: State; c: Computed; update: (fn: (s: State) => State) => void; acct: { user: Who; sync: SyncState }; onBack: () => void;
}) {
  const user = acct.user;
  const handle = state.social?.handle;
  const [list, setList] = useState<Player[]>([]);
  const [reqs, setReqs] = useState<Request[]>([]);
  const [open, setOpen] = useState<Player | null>(null);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState<Sort>('serie');
  const vice = state.ui === 'vice';

  const uid = user?.id;
  const refresh = useCallback(async () => {
    if (!uid || !handle) { setLoading(false); return; }
    const [f, r] = await Promise.all([friends(uid), requests()]);
    setList(f); setReqs(r); setLoading(false);
  }, [uid, handle]);
  useEffect(() => { refresh(); }, [refresh]);

  if (open) return <FriendView p={open} vice={vice} me={c} onBack={() => { setOpen(null); scrollTo(0, 0); }}
    onRemove={async () => { if (user && confirm(`Retirer ${open.name} de tes amis ?`)) { await unfriend(user.id, open.user_id); setOpen(null); refresh(); } }} />;

  const head = <PageHead title="Social" back="Moi" onBack={onBack} />;

  if (!user) return (
    <div className="screen">{head}
      <div className="soc-empty"><span>👥</span><p>Connecte-toi pour retrouver tes potes et voir leur progression.</p></div>
      <AccountPanel user={user} sync={acct.sync} />
    </div>
  );

  if (!handle) return <div className="screen">{head}<ClaimHandle uid={user.id} state={state} c={c} update={update} /></div>;

  const sorted = [...list].sort((a, b) => {
    const A = a.card, B = b.card;
    if (sort === 'niveau') return b.level - a.level;
    if (sort === 'jour') return rate(B) - rate(A);
    return (B?.streak ?? 0) - (A?.streak ?? 0);
  });
  const incoming = reqs.filter(r => r.incoming), outgoing = reqs.filter(r => !r.incoming);

  return (
    <div className="screen">
      {head}

      <MeCard handle={handle} />

      {incoming.length > 0 && (
        <Panel label={`Demandes (${incoming.length})`}>
          <div className="lg-rows">
            {incoming.map(r => (
              <div key={r.id} className="lg-row soc-req">
                <span className="soc-av">{r.avatar}</span>
                <div className="lg-txt"><b>{r.name}</b><small>@{r.handle}, niveau {r.level}</small></div>
                <button className="btn primary sm" onClick={async () => { await accept(r.id); buzz([10, 40, 10]); refresh(); }}>Accepter</button>
                <button className="icon-btn" aria-label="Refuser" onClick={async () => { await decline(r.id); refresh(); }}>✕</button>
              </div>
            ))}
          </div>
        </Panel>
      )}

      <Panel label="Mes potes" right={list.length > 1 ? <span className="mono small muted">{list.length}</span> : undefined}>
        {list.length > 1 && (
          <div className="chips soc-sort">
            {([['serie', '🔥 Série'], ['niveau', '⭐ Niveau'], ['jour', '✅ Aujourd’hui']] as const).map(([k, l]) =>
              <button key={k} className={`chip ${sort === k ? 'on' : ''}`} onClick={() => setSort(k)}>{l}</button>)}
          </div>
        )}
        {loading ? <p className="muted small">Chargement…</p>
          : list.length === 0 ? <p className="muted small">Pas encore de potes ici. Envoie ton lien ou ajoute un pseudo.</p>
          : (
            <div className="lg-rows">
              {sorted.map(p => <FriendRow key={p.user_id} p={p} pos={0} onClick={() => { setOpen(p); scrollTo(0, 0); buzz(6); }} />)}
            </div>
          )}
      </Panel>

      <AddFriend uid={user.id} onSent={refresh} />

      {outgoing.length > 0 && (
        <Panel label="En attente">
          <div className="lg-rows">
            {outgoing.map(r => (
              <div key={r.id} className="lg-row">
                <span className="soc-av">{r.avatar}</span>
                <div className="lg-txt"><b>{r.name}</b><small>@{r.handle}</small></div>
                <button className="btn ghost sm" onClick={async () => { await decline(r.id); refresh(); }}>Annuler</button>
              </div>
            ))}
          </div>
        </Panel>
      )}

      <Panel label="Ce que tes potes voient">
        <div className="lg-rows">
          <Toggle on={state.social?.shareQuests !== false} label="Mes quêtes du jour" sub="Le nom de tes quêtes et si elles sont faites"
            set={v => update(s => ({ ...s, social: { ...s.social, shareQuests: v } }))} />
          <Toggle on={!!state.social?.shareWhy} label="Mon pourquoi" sub={state.profile.why ? `« ${state.profile.why} »` : 'Tu ne l’as pas encore écrit'}
            set={v => update(s => ({ ...s, social: { ...s.social, shareWhy: v } }))} />
        </div>
        <p className="muted small" style={{ marginTop: 8 }}>Ton niveau, ta série et tes attributs sont toujours visibles par tes amis, et seulement par eux.</p>
      </Panel>
    </div>
  );
}

const rate = (k?: Card) => (k && k.today.total ? k.today.done / k.today.total : -1);
const isToday = (k?: Card) => !!k && k.day === new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

function MeCard({ handle }: { handle: string }) {
  const [msg, setMsg] = useState('');
  const link = inviteLink(handle);
  const share = async () => {
    const text = `Rejoins-moi sur NMB, mon pseudo : @${handle}`;
    try {
      if (navigator.share) { await navigator.share({ title: 'NMB', text, url: link }); return; }
      await navigator.clipboard.writeText(`${text}\n${link}`); setMsg('Lien copié ✓');
    } catch { /* partage annulé */ }
  };
  return (
    <div className="soc-me">
      <div><small>Ton pseudo</small><b>@{handle}</b></div>
      <button className="btn primary sm" onClick={share}>Inviter un pote</button>
      {msg && <span className="soc-msg">{msg}</span>}
    </div>
  );
}

function FriendRow({ p, pos, onClick }: { p: Player; pos: number; onClick: () => void }) {
  const k = p.card, today = isToday(k);
  return (
    <button className="lg-row soc-row" onClick={onClick}>
      {pos > 0 && <span className={`soc-pos p${pos}`}>{pos}</span>}
      <span className="soc-av">{p.avatar}</span>
      <div className="lg-txt">
        <b>{p.name}</b>
        <small>Niv. {p.level} · 🔥 {k?.streak ?? 0} j{today && k?.today.total ? ` · ${k.today.done}/${k.today.total} aujourd’hui` : ''}</small>
        {today && k?.today.total ? <span className="soc-bar"><i style={{ width: `${(k.today.done / k.today.total) * 100}%` }} /></span> : <small className="soc-ago">{ago(p.updated_at)}</small>}
      </div>
      <span className="chev">›</span>
    </button>
  );
}

function AddFriend({ uid, onSent }: { uid: string; onSent: () => void }) {
  const [q, setQ] = useState(() => sessionStorage.getItem('nmb.ami') || '');
  const [found, setFound] = useState<Player | null | undefined>(undefined);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const search = async (h = q) => {
    setMsg(null); const r = await findPlayer(h); setFound(r);
    if (!r) setMsg({ ok: false, t: 'Personne avec ce pseudo.' });
  };
  useEffect(() => { if (q) { search(q); sessionStorage.removeItem('nmb.ami'); } }, []); // lien d'invitation
  return (
    <Panel label="Ajouter un pote">
      <div className="soc-add">
        <input value={q} onChange={e => { setQ(cleanHandle(e.target.value)); setFound(undefined); }} placeholder="pseudo" autoCapitalize="none" autoCorrect="off"
          onKeyDown={e => e.key === 'Enter' && validHandle(q) && search()} />
        <button className="btn primary sm" disabled={!validHandle(q)} onClick={() => search()}>Chercher</button>
      </div>
      {found && (
        <div className="lg-rows" style={{ marginTop: 10 }}>
          <div className="lg-row">
            <span className="soc-av">{found.avatar}</span>
            <div className="lg-txt"><b>{found.name}</b><small>@{found.handle}, niveau {found.level}</small></div>
            <button className="btn primary sm" onClick={async () => {
              const e = await sendRequest(uid, found.user_id);
              setMsg(e ? { ok: false, t: e } : { ok: true, t: 'Demande envoyée ✓' }); if (!e) { setFound(null); setQ(''); buzz(10); onSent(); }
            }}>Ajouter</button>
          </div>
        </div>
      )}
      {msg && <p className="small" style={{ marginTop: 8, color: msg.ok ? 'var(--good)' : 'var(--bad)' }}>{msg.t}</p>}
    </Panel>
  );
}

function ClaimHandle({ uid, state, c, update }: { uid: string; state: State; c: Computed; update: (fn: (s: State) => State) => void }) {
  const [h, setH] = useState(() => cleanHandle(state.profile.name || ''));
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true); setMsg('');
    const e = await publish(uid, h, state, c);
    setBusy(false);
    if (e) setMsg(e); else { update(s => ({ ...s, social: { shareQuests: true, ...s.social, handle: h } })); buzz([10, 40, 10]); }
  };
  return (
    <>
      <div className="soc-empty"><span>👥</span><p>Choisis ton pseudo. C’est avec lui que tes potes te trouvent.</p></div>
      <Panel label="Ton pseudo">
        <div className="soc-add">
          <span className="soc-at">@</span>
          <input value={h} onChange={e => setH(cleanHandle(e.target.value))} placeholder="ton_pseudo" autoCapitalize="none" autoCorrect="off" maxLength={20}
            onKeyDown={e => e.key === 'Enter' && validHandle(h) && go()} />
        </div>
        <p className="muted small" style={{ marginTop: 6 }}>3 à 20 caractères : lettres, chiffres, point ou tiret bas.</p>
        <button className="btn primary" style={{ width: '100%', marginTop: 10 }} disabled={!validHandle(h) || busy} onClick={go}>{busy ? '…' : 'C’est parti'}</button>
        {msg && <p className="small" style={{ marginTop: 8, color: 'var(--bad)' }}>{msg}</p>}
      </Panel>
    </>
  );
}

function Toggle({ on, label, sub, set }: { on: boolean; label: string; sub: string; set: (v: boolean) => void }) {
  return (
    <button className="lg-row soc-tg" onClick={() => { set(!on); buzz(6); }} role="switch" aria-checked={on}>
      <div className="lg-txt"><b>{label}</b><small>{sub}</small></div>
      <span className={`switch ${on ? 'on' : ''}`}><i /></span>
    </button>
  );
}

/* ---------- Profil d'un pote ---------- */
const MAP_CLS: Record<string, string> = { P: 'perfect', H: 'held', p: 'partial', m: 'missed', r: 'rest', '.': 'future' };

/* La page d'un pote : la même que la tienne (héros, chiffres, journée, arc, attributs, succès), sans classement. */
function FriendView({ p, vice, me, onBack, onRemove }: { p: Player; vice: boolean; me: Computed; onBack: () => void; onRemove: () => void }) {
  const k = p.card;
  const today = isToday(k);
  const top = k?.top || (k ? (STAT_KEYS.slice().sort((a, b) => (k.stats[b] ?? 0) - (k.stats[a] ?? 0))[0]) : 'focus');
  const hc = STATS[top].color;
  const [into, need] = k?.xp || [0, 1];
  const pct = need ? into / need : 0;
  const maxS = k ? Math.max(10, ...STAT_KEYS.map(s => k.stats[s] ?? 0)) : 10;
  const tdone = today ? k!.today.done : 0, ttotal = today ? k!.today.total : 0;
  const unlocked = new Set(k?.ach || []);
  const both = today && ttotal > 0 && tdone >= Math.ceil(ttotal * .7) && me.days.length > 0 && me.days[me.days.length - 1].held;
  return (
    <div className="screen me">
      <PageHead title="" back="Social" onBack={onBack} />

      <section className="me-hero" style={{ ['--hc' as string]: hc }}>
        <div className="me-hero-glow" />
        <div className="me-hero-top">
          <div className="me-av">
            <svg viewBox="0 0 100 100" className="me-av-ring"><circle cx="50" cy="50" r="46" className="bg" /><circle cx="50" cy="50" r="46" className="fg" style={{ strokeDasharray: `${pct * 289} 289` }} /></svg>
            <span className="me-av-ic">{p.avatar}</span>
          </div>
          <div className="me-id">
            <small className="me-cls">@{p.handle}</small>
            <b className="me-name">{p.name}</b>
            <span className="me-title">{k?.cls || ago(p.updated_at)}</span>
          </div>
          <div className="me-lvl"><small>NIV.</small><b>{p.level}</b>{k && <RankBadge rank={k.rank as never} size="sm" />}</div>
        </div>
        {k?.xp && <div className="me-xp"><div className="me-xp-bar"><i style={{ width: `${pct * 100}%` }} /></div><div className="me-xp-t"><span>{into} / {need} XP</span><span>{ago(p.updated_at)}</span></div></div>}
        {k?.why && <p className="me-why">« {k.why} »</p>}
      </section>

      {!k ? <p className="muted">Ce joueur n’a encore rien partagé.</p> : (<>
        {both && <div className="me-in good soc-both"><span>🤝</span><p>Vous avez tenu tous les deux aujourd’hui. Continuez comme ça.</p></div>}

        <div className="me-hud">
          <div className="me-tile fire"><span>🔥</span><b>{k.streak}</b><small>jours de série</small></div>
          <div className="me-tile"><span>🏆</span><b>{k.best}</b><small>record</small></div>
          <div className="me-tile"><span>⭐</span><b>{k.perfect}</b><small>jours parfaits</small></div>
          <div className="me-tile"><span>⚔️</span><b>{k.total}</b><small>quêtes faites</small></div>
        </div>

        <div className="me-now">
          <div className="me-now-ring" style={{ ['--p' as string]: String(ttotal ? tdone / ttotal : 0) }}><b>{tdone}<small>/{ttotal}</small></b></div>
          <div className="me-now-txt">
            <b>{!today ? 'Pas encore venu aujourd’hui' : ttotal && tdone === ttotal ? 'Journée parfaite' : 'Sa journée'}</b>
            <small>{today ? `${tdone} quête${tdone > 1 ? 's' : ''} sur ${ttotal}` : `Dernière visite ${ago(p.updated_at)}`}</small>
            <div className="me-arc"><div className="me-arc-bar"><i style={{ width: `${(k.arcDay / k.arcLen) * 100}%` }} /></div><span>Jour {k.arcDay} / {k.arcLen}</span></div>
          </div>
        </div>

        {today && k.today.quests && k.today.quests.length > 0 && (
          <div className="soc-quests">
            {k.today.quests.map((q, i) => {
              const src = questIcon({ name: q.n, libKey: q.k, stat: q.s, icon: q.i } as Quest, vice);
              return (
                <div key={i} className={`soc-q ${q.d ? 'done' : ''}`} style={{ '--stat': STATS[q.s]?.color } as CSSProperties}>
                  {src ? <img src={src} alt="" /> : <span>{q.i}</span>}
                  <b>{q.n}</b>
                  <span className="soc-ck">{q.d ? '✓' : ''}</span>
                </div>
              );
            })}
          </div>
        )}

        {<>
          <h2 className="me-h">{k.arcName || 'Son arc'}</h2>
          <Panel label="CARTE DE L’ARC">
            <div className="arc-grid">
              {[...(k.map || '.'.repeat(k.arcLen))].map((ch, i) => {
                const n = i + 1, ms = MILESTONES[n];
                return <span key={n} className={`cell ${MAP_CLS[ch] || 'future'} ${n === k.arcDay ? 'today' : ''} ${ms ? 'ms' : ''}`}>{ms ? '★' : n}</span>;
              })}
            </div>
            {!k.map && <p className="muted small" style={{ margin: '8px 0 0' }}>Ses jours se coloreront dès qu’il aura ouvert la dernière version de l’app.</p>}
            <div className="legend">
              <span><i className="cell perfect" />Parfait</span><span><i className="cell held" />Tenu</span><span><i className="cell partial" />Partiel</span><span><i className="cell missed" />Manqué</span><span><i className="cell rest" />Repos</span>
            </div>
          </Panel>
        </>}

        <h2 className="me-h">Attributs</h2>
        <div className="me-attrs">
          {STAT_KEYS.map(s => {
            const st = STATS[s], v = k.stats[s] ?? 0;
            return (
              <div key={s} className={`me-attr ${s === top ? 'top' : ''}`} style={{ ['--ac' as string]: st.color }}>
                <div className="me-attr-h"><span className="me-attr-ic">{st.icon}</span><b>{v}</b></div>
                <span className="me-attr-n">{st.label}</span>
                <div className="me-attr-bar"><i style={{ width: `${Math.max(4, v / maxS * 100)}%` }} /></div>
                {s === top && <em>Point fort</em>}
              </div>
            );
          })}
        </div>

        <div className="me-h-row"><h2 className="me-h">Succès</h2><span className="me-count">{k.ach ? k.ach.length : k.badges} / {ACHIEVEMENTS.length}</span></div>
        <div className="me-ach">
          {ACHIEVEMENTS.filter(a => unlocked.has(a.id)).map(a => <div key={a.id} className="me-badge on"><span>{a.icon}</span><small>{a.title}</small></div>)}
          {ACHIEVEMENTS.filter(a => !unlocked.has(a.id)).map(a => <div key={a.id} className="me-badge"><span>🔒</span><small>???</small></div>)}
        </div>
      </>)}

      <button className="btn ghost danger" style={{ marginTop: 14 }} onClick={onRemove}>Retirer de mes amis</button>
    </div>
  );
}
