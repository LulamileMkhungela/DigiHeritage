import { useState } from 'react';
import { useApp } from '../state/store';
import { back, go } from '../router';
import type { CommunityRequest, LangCode } from '../types';
import { LANGUAGES, LANG_BY_CODE } from '../content/languages';
import { db } from '../lib/db';
import { uid } from '../lib/ids';
import { bump } from '../lib/progress';
import { syncRequests } from '../lib/sync';

const KINDS: { id: CommunityRequest['kind']; label: string; emoji: string; placeholder: string }[] = [
  { id: 'word', label: 'A word', emoji: '🔤', placeholder: 'How do you say “rainbow”?' },
  { id: 'phrase', label: 'A phrase', emoji: '💬', placeholder: 'How do I respectfully greet my in-laws?' },
  { id: 'story', label: 'A story', emoji: '📖', placeholder: 'Does anyone know the story of why the hare has long ears?' },
  { id: 'song', label: 'A song', emoji: '🎶', placeholder: 'Who can sing the lullaby “Thula Baba”?' },
];
const BOUNTIES = [0, 5, 10, 20];

export default function Requests() {
  const { profile, progress, items, requests, saveRequests, award, update, toast, online } = useApp();
  const [filter, setFilter] = useState<LangCode | 'all'>('all');
  const [showForm, setShowForm] = useState(false);
  const [lang, setLang] = useState<LangCode>(profile?.learningLang ?? 'zu');
  const [kind, setKind] = useState<CommunityRequest['kind']>('word');
  const [prompt, setPrompt] = useState('');
  const [context, setContext] = useState('');
  const [bounty, setBounty] = useState(0);
  const [busy, setBusy] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string>();

  if (!profile) return null;

  const answersFor = (id: string) => items.filter((i) => i.requestId === id);
  const list = requests
    .filter((r) => filter === 'all' || r.lang === filter)
    .sort((a, b) => answersFor(a.id).length - answersFor(b.id).length || (a.createdAt < b.createdAt ? 1 : -1));

  const create = async () => {
    const text = prompt.trim();
    if (!text) return;
    if (bounty > progress.beads) return toast('Not enough beads for that bounty', '📿');
    const r: CommunityRequest = {
      id: uid('req'),
      lang,
      kind,
      prompt: text.slice(0, 280),
      context: context.trim().slice(0, 500) || undefined,
      requestedBy: profile.name,
      device: profile.deviceId,
      createdAt: new Date().toISOString(),
      bounty,
      origin: 'local',
    };
    await saveRequests([r, ...requests]);
    award(10, 'Request posted', (p) => bump({ ...p, beads: p.beads - bounty }, 'ask'));
    setPrompt('');
    setContext('');
    setBounty(0);
    setShowForm(false);
  };

  const remove = async (r: CommunityRequest) => {
    if (!confirm('Remove this request from your phone?')) return;
    await saveRequests(requests.filter((x) => x.id !== r.id));
    // refund an unanswered, never-shared bounty
    if (r.device === profile.deviceId && !r.syncedAt && r.bounty && !answersFor(r.id).length) update((p) => ({ ...p, beads: p.beads + r.bounty }));
  };

  const sync = async () => {
    setBusy(true);
    setSyncMsg(undefined);
    try {
      const since = await db.get<string>('lastRequestsPull');
      const res = await syncRequests(requests, since);
      await saveRequests(res.list);
      await db.set('lastRequestsPull', res.serverTime);
      setSyncMsg(`Sent ${res.pushed}, received ${res.pulled} request(s).`);
    } catch (e) {
      setSyncMsg(`Couldn’t reach a community server: ${e instanceof Error ? e.message : e}. Requests also travel in heritage packs (Share tab).`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack">
      <button className="btn ghost self-start" onClick={() => back('archive')}>‹ Back</button>
      <section className="card">
        <h1>📣 Ask the Community</h1>
        <p className="small muted">Don’t know a word, a song or a story? Ask — speakers answer with a recording. Requests travel peer-to-peer inside heritage packs and through a community server or school hub when one is reachable.</p>
        <div className="row gap wrap">
          <button className="btn primary" onClick={() => setShowForm((s) => !s)}>{showForm ? 'Cancel' : '+ New request'}</button>
          <button className="btn" onClick={sync} disabled={busy || !online}>{busy ? 'Syncing…' : online ? '🔄 Sync requests' : 'Offline'}</button>
        </div>
        {syncMsg && <p className="small note">{syncMsg}</p>}
      </section>

      {showForm && (
        <section className="card form">
          <h3>What would you like to learn?</h3>
          <div className="chip-row">
            {KINDS.map((k) => <button key={k.id} className={`chip ${kind === k.id ? 'on' : ''}`} onClick={() => setKind(k.id)}>{k.emoji} {k.label}</button>)}
          </div>
          <label>Language
            <select className="input" value={lang} onChange={(e) => setLang(e.target.value as LangCode)}>
              {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
            </select>
          </label>
          <label>Your request<input className="input" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={KINDS.find((k) => k.id === kind)!.placeholder} maxLength={280} /></label>
          <label>Context <span className="muted small">(optional)</span><textarea className="input" rows={2} value={context} onChange={(e) => setContext(e.target.value)} placeholder="Where you heard it, which region, what it’s for…" maxLength={500} /></label>
          <label>Bounty <span className="muted small">(beads you give to whoever answers — you have {progress.beads})</span>
            <div className="chip-row">
              {BOUNTIES.map((b) => <button key={b} className={`chip ${bounty === b ? 'on' : ''}`} disabled={b > progress.beads} onClick={() => setBounty(b)}>{b ? `📿 ${b}` : 'None'}</button>)}
            </div>
          </label>
          <button className="btn primary big" disabled={!prompt.trim()} onClick={create}>Post request</button>
        </section>
      )}

      <div className="chip-row">
        <button className={`chip ${filter === 'all' ? 'on' : ''}`} onClick={() => setFilter('all')}>All ({requests.length})</button>
        {LANGUAGES.filter((l) => requests.some((r) => r.lang === l.code)).map((l) => (
          <button key={l.code} className={`chip ${filter === l.code ? 'on' : ''}`} onClick={() => setFilter(l.code)}>{l.name}</button>
        ))}
      </div>

      {list.length === 0 && (
        <section className="card center">
          <p>No requests yet. Ask the first question — or import a pack from a friend to see theirs.</p>
        </section>
      )}

      {list.map((r) => {
        const answers = answersFor(r.id);
        const k = KINDS.find((x) => x.id === r.kind)!;
        return (
          <section key={r.id} className="card request">
            <p className="eyebrow">{k.emoji} {k.label} · {LANG_BY_CODE[r.lang]?.name ?? r.lang}{r.bounty ? ` · 📿 ${r.bounty} bounty` : ''}</p>
            <h3>{r.prompt}</h3>
            {r.context && <p className="small muted">{r.context}</p>}
            <p className="small muted">Asked by {r.requestedBy} · {new Date(r.createdAt).toLocaleDateString()} · {r.origin === 'local' ? (r.syncedAt ? 'sent to server' : 'on this phone') : r.origin === 'peer' ? 'received from a peer' : 'from community server'}</p>
            {answers.length > 0 && (
              <ul className="list">
                {answers.map((a) => (
                  <li key={a.id}><button className="link" onClick={() => go(`item/${a.id}`)}>🎧 {a.title}</button> <span className="small muted">by {a.speaker || a.consent.recordedBy}</span></li>
                ))}
              </ul>
            )}
            <div className="row gap wrap">
              <button className="btn primary" onClick={() => go(`contribute?request=${encodeURIComponent(r.id)}`)}>🎙️ Answer with a recording</button>
              {r.device === profile.deviceId && <button className="btn ghost danger" onClick={() => remove(r)}>Remove</button>}
            </div>
          </section>
        );
      })}
    </div>
  );
}
