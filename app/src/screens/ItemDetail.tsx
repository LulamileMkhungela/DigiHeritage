import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../state/store';
import { back, go } from '../router';
import type { Access } from '../types';
import { LANG_BY_CODE } from '../content/languages';
import { PHRASE_BY_ID } from '../content/phrases';
import { KIND_INFO, VERIFICATION_INFO } from '../components/meta';
import { CATEGORY_BY_ID, categoryOf } from '../content/categories';
import { CULTURE_BY_ID } from '../content/cultures';
import { ACCESS_INFO, canLeaveDevice, createPack } from '../lib/pack';
import { shareOrDownload } from '../lib/share';
import { XP, bump } from '../lib/progress';
import { formatDuration } from '../lib/ids';
import GroupItemModal from '../components/GroupItemModal';

export default function ItemDetail({ id }: { id: string }) {
  const { items, profile, saveItem, removeItem, savePost, award, toast, requests, roots } = useApp();
  const item = items.find((i) => i.id === id);
  const [endorsed, setEndorsed] = useState(false);
  const [time, setTime] = useState(0);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const audioUrl = useMemo(() => (item?.audio?.blob ? URL.createObjectURL(item.audio.blob) : undefined), [item?.audio?.blob]);
  const imageUrl = useMemo(() => (item?.image?.blob ? URL.createObjectURL(item.image.blob) : undefined), [item?.image?.blob]);
  const videoUrl = useMemo(() => (item?.video?.blob ? URL.createObjectURL(item.video.blob) : undefined), [item?.video?.blob]);
  const docUrl = useMemo(() => (item?.doc?.blob ? URL.createObjectURL(item.doc.blob) : undefined), [item?.doc?.blob]);
  useEffect(() => () => { if (audioUrl) URL.revokeObjectURL(audioUrl); }, [audioUrl]);
  useEffect(() => () => { if (imageUrl) URL.revokeObjectURL(imageUrl); }, [imageUrl]);
  useEffect(() => () => { if (videoUrl) URL.revokeObjectURL(videoUrl); }, [videoUrl]);
  useEffect(() => () => { if (docUrl) URL.revokeObjectURL(docUrl); }, [docUrl]);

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
    if (res !== 'cancelled') award(XP.shareOut, 'Shared', (p) => bump({ ...p, counters: { ...p.counters, sharedPacks: p.counters.sharedPacks + 1 } }, 'share'));
  };

  const del = async () => {
    if (!confirm(`Delete “${item.title}” from this phone? This cannot be undone.`)) return;
    await removeItem(item.id);
    go('archive');
  };

  const lang = LANG_BY_CODE[item.lang];
  const phrase = item.phraseId ? PHRASE_BY_ID[item.phraseId] : undefined;
  const request = item.requestId ? requests.find((r) => r.id === item.requestId) : undefined;
  const person = item.personId ? roots.find((p) => p.id === item.personId) : undefined;
  const chapters = item.chapters ?? [];
  const currentChapter = chapters.reduce((acc, c, i) => (time >= c.t ? i : acc), -1);
  const seek = (t: number) => {
    const a = audioRef.current;
    if (!a) return;
    a.currentTime = t;
    void a.play().catch(() => undefined);
  };

  return (
    <div className="stack">
      <button className="btn ghost self-start" onClick={() => back('archive')}>‹ Back</button>
      <article className="card">
        <p className="eyebrow">{KIND_INFO[item.kind].emoji} {KIND_INFO[item.kind].label} · {lang?.name}</p>
        <h1>{item.title}</h1>
        <div className="tags">
          <span className="tag" style={{ background: '#fef3e9', color: 'var(--accent)', fontWeight: 700 }}>
            {CATEGORY_BY_ID[categoryOf(item)].emoji} {CATEGORY_BY_ID[categoryOf(item)].label}
          </span>
          {item.culture && (
            <span className="tag" onClick={() => go(`explore/${item.culture}`)} style={{ cursor: 'pointer' }}>
              {CULTURE_BY_ID[item.culture]?.emoji} {CULTURE_BY_ID[item.culture]?.name}
            </span>
          )}
          <span className="tag">{ACCESS_INFO[item.access].emoji} {ACCESS_INFO[item.access].label}</span>
          <span className="tag">{VERIFICATION_INFO[item.verification].emoji} {VERIFICATION_INFO[item.verification].label}</span>
          {item.endorsements > 0 && <span className="tag">👍 {item.endorsements}</span>}
        </div>
        {imageUrl && <img src={imageUrl} alt={item.title} className="photo-full" />}
        {videoUrl && (
          <div className="stack-sm" style={{ margin: '10px 0' }}>
            <video controls src={videoUrl} style={{ width: '100%', maxHeight: 360, borderRadius: 12, background: '#000' }} />
            <span className="small muted">📹 Video demonstration ({formatDuration(item.video?.durationSec ?? 0)})</span>
          </div>
        )}
        {docUrl && (
          <div className="banner" style={{ background: '#f5f9fc', border: '1px solid #d0e4f5', padding: '12px 16px', borderRadius: 12, margin: '12px 0' }}>
            <div className="row between center">
              <div className="row gap center">
                <span style={{ fontSize: '1.8rem' }}>📄</span>
                <div>
                  <b>{item.doc?.name}</b>
                  <span className="small muted block">Attached document</span>
                </div>
              </div>
              <a href={docUrl} download={item.doc?.name ?? 'document.pdf'} className="btn small primary">
                Download / View
              </a>
            </div>
          </div>
        )}
        {audioUrl && (
          <div className="stack-sm">
            <audio ref={audioRef} controls src={audioUrl} className="player" onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)} />
            <span className="small muted">{formatDuration(item.audio!.durationSec)}</span>
          </div>
        )}
        {chapters.length > 0 && (
          <div className="chapters">
            <h3>Chapters</h3>
            <ol>
              {chapters.map((c, i) => (
                <li key={i}>
                  <button className={`chapter ${i === currentChapter ? 'on' : ''}`} onClick={() => seek(c.t)} disabled={!audioUrl}>
                    <span className="mono small">{formatDuration(c.t)}</span>
                    <span>{c.label}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        )}
        {request && <p className="note">📣 Answers the request: <b>{request.prompt}</b> <button className="link" onClick={() => go('requests')}>See requests</button></p>}
        {person && <p className="note">🌳 About <button className="link" onClick={() => go(`roots/${person.id}`)}>{person.name}</button> in your family tree</p>}
        {phrase && <p>Pronunciation of <b>{phrase.text}</b> ({phrase.english}).</p>}
        {item.description && <p className="pre">{item.description}</p>}
        {item.game && (
          <div className="recipe" style={{ margin: '12px 0' }}>
            <h3>How to play ({item.game.players})</h3>
            {item.game.equipment.length > 0 && (
              <>
                <b>What you need:</b>
                <ul>{item.game.equipment.map((e, idx) => <li key={idx}>{e}</li>)}</ul>
              </>
            )}
            <b>Steps:</b>
            <ol>{item.game.steps.map((st, idx) => <li key={idx}>{st}</li>)}</ol>
          </div>
        )}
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
        <h3>Actions & Grouping</h3>
        <div className="row gap wrap">
          <button className="btn primary" onClick={() => setShowGroupModal(true)}>📁 Group into collection</button>
          <button
            className="btn"
            onClick={async () => {
              await savePost({
                id: `post-share-${Date.now()}`,
                author: {
                  name: profile.name,
                  handle: profile.handle || `@${profile.name.toLowerCase().replace(/\s+/g, '_')}`,
                  clan: profile.clan,
                  avatarEmoji: profile.avatarEmoji || '👤',
                },
                text: `Sharing “${item.title}” (${item.kind}) from our living heritage archive.`,
                createdAt: new Date().toISOString(),
                category: categoryOf(item),
                culture: item.culture,
                attachedItemId: item.id,
                attachedItemKind: item.kind,
                attachedItemTitle: item.title,
                attachedItemExcerpt: item.description,
                reactions: { respect: 1, beads: 0, love: 1, fire: 0 },
                userReactions: ['respect'],
                comments: [],
                shares: 1,
              });
              toast('Shared to the Kraal feed!', '🚀');
            }}
          >
            🚀 Share to Kraal
          </button>
          {canLeaveDevice(item.access, 'peer', true) && <button className="btn" onClick={shareOne}>📲 Share offline</button>}
          {item.kind === 'pronunciation' && item.audio && <button className="btn" onClick={() => go(`play/echo?item=${encodeURIComponent(item.id)}`)}>🎧 Practise with Echo</button>}
          <button className="btn" onClick={() => go(`indaba?topic=${categoryOf(item)}`)}>💬 Ask on Indaba</button>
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

      {showGroupModal && (
        <GroupItemModal
          item={item}
          isOpen={true}
          onClose={() => setShowGroupModal(false)}
        />
      )}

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
