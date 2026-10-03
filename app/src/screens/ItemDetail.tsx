import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../state/store';
import { back, go } from '../router';
import type { Access } from '../types';
import { LANG_BY_CODE } from '../content/languages';
import { PHRASE_BY_ID } from '../content/phrases';
import { KIND_INFO, VERIFICATION_INFO } from '../components/meta';
import { ACCESS_INFO, canLeaveDevice, createPack } from '../lib/pack';
import { shareOrDownload } from '../lib/share';
import { XP } from '../lib/progress';
import { formatDuration } from '../lib/ids';

export default function ItemDetail({ id }: { id: string }) {
  const { items, profile, saveItem, removeItem, award, toast } = useApp();
  const item = items.find((i) => i.id === id);
  const [endorsed, setEndorsed] = useState(false);
  const audioUrl = useMemo(() => (item?.audio?.blob ? URL.createObjectURL(item.audio.blob) : undefined), [item?.audio?.blob]);
  useEffect(() => () => { if (audioUrl) URL.revokeObjectURL(audioUrl); }, [audioUrl]);

  if (!item || !profile) return <div className="card center"><p>Item not found.</p><button className="btn" onClick={() => go('archive')}>Archive</button></div>;

  const mine = item.origin === 'local';
  const now = () => new Date().toISOString();

  const endorse = async () => {
    if (endorsed) return;
    setEndorsed(true);
    const endorsements = item.endorsements + 1;
    await saveItem({
      ...item,
      endorsements,
      verification: item.verification === 'unverified' && endorsements >= 3 ? 'community-endorsed' : item.verification,
      updatedAt: now(),
    });
    award(XP.endorse, 'Endorsed');
  };

  const verify = async () => {
    await saveItem({
      ...item,
      verification: 'custodian-verified',
      updatedAt: now(),
      provenance: [...item.provenance, { at: now(), event: 'verified', by: profile.name, device: profile.deviceId, note: 'Verified by language custodian' }],
    });
    award(XP.verify, 'Verified', (p) => ({ ...p, counters: { ...p.counters, verifications: p.counters.verifications + 1 } }));
  };

  const changeAccess = async (access: Access) => {
    await saveItem({ ...item, access, updatedAt: now(), provenance: [...item.provenance, { at: now(), event: 'edited', by: profile.name, device: profile.deviceId, note: `Access set to ${access}` }] });
    toast(`Access: ${ACCESS_INFO[access].label}`, ACCESS_INFO[access].emoji);
  };

  const shareOne = async () => {
    const allowFamily = item.access === 'family' && confirm('This item is marked Family. Share it with a family member?');
    const { pack, excluded } = await createPack([item], profile, { allowFamily });
    if (excluded.length) return toast('This item’s access level does not allow sharing.', '🔒');
    const res = await shareOrDownload(pack);
    if (res !== 'cancelled') award(XP.shareOut, 'Shared', (p) => ({ ...p, counters: { ...p.counters, sharedPacks: p.counters.sharedPacks + 1 } }));
  };

  const del = async () => {
    if (!confirm(`Delete “${item.title}” from this phone? This cannot be undone.`)) return;
    await removeItem(item.id);
    go('archive');
  };

  const lang = LANG_BY_CODE[item.lang];
  const phrase = item.phraseId ? PHRASE_BY_ID[item.phraseId] : undefined;

  return (
    <div className="stack">
      <button className="btn ghost self-start" onClick={() => back('archive')}>‹ Back</button>
      <article className="card">
        <p className="eyebrow">{KIND_INFO[item.kind].emoji} {KIND_INFO[item.kind].label} · {lang?.name}</p>
        <h1>{item.title}</h1>
        <div className="tags">
          <span className="tag">{ACCESS_INFO[item.access].emoji} {ACCESS_INFO[item.access].label}</span>
          <span className="tag">{VERIFICATION_INFO[item.verification].emoji} {VERIFICATION_INFO[item.verification].label}</span>
          {item.endorsements > 0 && <span className="tag">👍 {item.endorsements}</span>}
        </div>
        {audioUrl && (
          <div className="stack-sm">
            <audio controls src={audioUrl} className="player" />
            <span className="small muted">{formatDuration(item.audio!.durationSec)}</span>
          </div>
        )}
        {phrase && <p>Pronunciation of <b>{phrase.text}</b> ({phrase.english}).</p>}
        {item.description && <p className="pre">{item.description}</p>}
        {item.recipe && (
          <div className="recipe">
            <h3>Ingredients</h3>
            <ul>{item.recipe.ingredients.map((x) => <li key={x}>{x}</li>)}</ul>
            <h3>Method</h3>
            <ol>{item.recipe.steps.map((x) => <li key={x}>{x}</li>)}</ol>
          </div>
        )}
        {item.transcript && (<><h3>Words</h3><p className="pre transcript">{item.transcript}</p></>)}
        {item.translation && (<><h3>Translation</h3><p className="pre">{item.translation}</p></>)}
        <dl className="meta">
          <dt>Speaker</dt><dd>{item.speaker || '—'}</dd>
          <dt>Region</dt><dd>{item.region || '—'}</dd>
          <dt>Recorded by</dt><dd>{item.consent.recordedBy}</dd>
          <dt>Consent</dt><dd>{item.consent.speakerConsented ? '✅ Given' : '⚠️ Not recorded'}</dd>
          {item.tags.length > 0 && (<><dt>Tags</dt><dd>{item.tags.join(', ')}</dd></>)}
        </dl>
      </article>

      <section className="card">
        <h3>Actions</h3>
        <div className="row gap wrap">
          {canLeaveDevice(item.access, 'peer', true) && <button className="btn primary" onClick={shareOne}>📲 Share offline</button>}
          {!mine && <button className="btn" onClick={endorse} disabled={endorsed}>👍 {endorsed ? 'Endorsed' : 'This is accurate'}</button>}
          {profile.custodian && item.verification !== 'custodian-verified' && <button className="btn" onClick={verify}>🛡️ Verify as custodian</button>}
          <button className="btn danger ghost" onClick={del}>🗑 Delete</button>
        </div>
        {mine && (
          <>
            <h4>Change access</h4>
            <div className="chip-row">
              {(Object.keys(ACCESS_INFO) as Access[]).map((a) => (
                <button key={a} className={`chip ${item.access === a ? 'on' : ''}`} onClick={() => changeAccess(a)}>
                  {ACCESS_INFO[a].emoji} {ACCESS_INFO[a].label}
                </button>
              ))}
            </div>
          </>
        )}
        <p className="small muted">{ACCESS_INFO[item.access].help}</p>
      </section>

      <section className="card">
        <h3>Provenance (chain of custody)</h3>
        <ol className="timeline">
          {item.provenance.map((p, i) => (
            <li key={i}>
              <b>{p.event}</b> by {p.by} <span className="muted small">· {new Date(p.at).toLocaleString()}</span>
              {p.note && <div className="small muted">{p.note}</div>}
            </li>
          ))}
        </ol>
        {item.checksum && <p className="small muted mono">Checksum {item.checksum.slice(0, 24)}…</p>}
      </section>
    </div>
  );
}
