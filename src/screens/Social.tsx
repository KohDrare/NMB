import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import type { Quest, State } from '../lib/types';
import type { Computed } from '../lib/game';
import { STATS, STAT_KEYS } from '../lib/game';
import type { Who } from '../lib/account';
import type { SyncState } from '../lib/store';
import { buzz } from '../lib/store';
import { PageHead } from '../components/PageHead';
import { AccountPanel } from '../components/AccountPanel';
import { Panel, Ring } from '../components/ui';
import { questIcon } from '../components/QuestArt';
import { Radar } from './Status';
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

  if (open) return <FriendView p={open} vice={vice} onBack={() => { setOpen(null); scrollTo(0, 0); }}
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
              {sorted.map((p, i) => <FriendRow key={p.user_id} p={p} pos={list.length > 1 ? i + 1 : 0} onClick={() => { setOpen(p); scrollTo(0, 0); buzz(6); }} />)}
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
function FriendView({ p, vice, onBack, onRemove }: { p: Player; vice: boolean; onBack: () => void; onRemove: () => void }) {
  const k = p.card;
  const today = isToday(k);
  return (
    <div className="screen">
      <PageHead title="" back="Social" onBack={onBack} />
      <div className="me-card soc-hero">
        <Ring value={k ? k.arcDay / k.arcLen : 0} size={78} stroke={5}><span className="avatar big">{p.avatar}</span></Ring>
        <div className="me-txt">
          <b>{p.name}</b>
          <span>@{p.handle}{k ? `, ${k.cls}` : ''}</span>
          <span className="me-xp">{ago(p.updated_at)}</span>
        </div>
      </div>

      {!k ? <p className="muted">Ce joueur n’a encore rien partagé.</p> : (<>
        <div className="soc-kpis">
          <div><b>{p.level}</b><small>Niveau</small></div>
          <div><b>{k.rank}</b><small>Rang</small></div>
          <div><b>🔥 {k.streak}</b><small>Série</small></div>
          <div><b>{k.best}</b><small>Record</small></div>
        </div>

        <Panel label={k.arcName || 'Son arc'} right={<span className="mono small muted">Jour {k.arcDay} / {k.arcLen}</span>}>
          <span className="soc-bar big"><i style={{ width: `${(k.arcDay / k.arcLen) * 100}%` }} /></span>
          <div className="soc-mini">
            <span><b>{k.total}</b> quêtes faites</span>
            <span><b>{k.perfect}</b> jours parfaits</span>
            <span><b>{k.badges}</b> succès</span>
          </div>
        </Panel>

        <Panel label="Sa journée" right={today ? <span className="mono small muted">{k.today.done} / {k.today.total}</span> : undefined}>
          {!today ? <p className="muted small">Pas encore ouvert l’app aujourd’hui.</p>
            : k.today.quests ? (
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
            ) : <p className="muted small">{k.today.done} quête{k.today.done > 1 ? 's' : ''} faite{k.today.done > 1 ? 's' : ''} sur {k.today.total}. Le détail est privé.</p>}
        </Panel>

        {k.why && <div className="parole-day soc-why"><small>Son pourquoi</small><p>« {k.why} »</p></div>}

        <Panel label="Attributs">
          <Radar values={k.stats} />
          <div className="soc-mini">
            {STAT_KEYS.map(s => <span key={s} style={{ color: STATS[s].color }}>{STATS[s].icon} <b>{k.stats[s] ?? 0}</b></span>)}
          </div>
        </Panel>
      </>)}

      <button className="btn ghost danger" style={{ marginTop: 8 }} onClick={onRemove}>Retirer de mes amis</button>
    </div>
  );
}
