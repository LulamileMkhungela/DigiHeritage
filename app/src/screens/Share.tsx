import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../state/store';
import { go } from '../router';
import type { ArchiveItem } from '../types';
import { KIND_INFO } from '../components/meta';
import { ACCESS_INFO, PackError, acceptableGifts, canLeaveDevice, createPack, mergePack, mergeRequests, mergeRoots, parsePack, type MergeResult, type PackFile } from '../lib/pack';
import { shareOrDownload } from '../lib/share';
import { serverAvailable, syncCandidates, syncNow, syncRequests, type SyncSummary } from '../lib/sync';
import { XP, bump, todayCount } from '../lib/progress';
import { SHOP } from '../lib/engage';
import { db } from '../lib/db';
import { formatBytes, uid } from '../lib/ids';

export default function Share() {
  const { items, profile, progress, saveItems, saveItem, award, update, toast, lastPull, setLastPull, online, requests, saveRequests, roots, saveRoots } = useApp();
  const [includeRequests, setIncludeRequests] = useState(true);
  const [includeRoots, setIncludeRoots] = useState(false);
  const [giftTo, setGiftTo] = useState('');
  const [extras, setExtras] = useState<string[]>([]);
  const shareable = useMemo(
    () => items.filter((i) => i.access !== 'restricted').sort((a, b) => Number(b.origin === 'local') - Number(a.origin === 'local') || b.createdAt.localeCompare(a.createdAt)),
    [items],
  );
  const [selected, setSelected] = useState<Set<string>>(() => new Set(items.filter((i) => i.origin === 'local' && canLeaveDevice(i.access, 'peer')).map((i) => i.id)));
  const [allowFamily, setAllowFamily] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const [incoming, setIncoming] = useState<PackFile>();
  const [importResult, setImportResult] = useState<MergeResult>();
  const [importError, setImportError] = useState<string>();

  const [server, setServer] = useState<'checking' | 'up' | 'down'>('checking');
  const [syncResult, setSyncResult] = useState<SyncSummary>();

  useEffect(() => {
    const ctl = new AbortController();
    setServer('checking');
    serverAvailable(ctl.signal).then((ok) => setServer(ok ? 'up' : 'down'));
    return () => ctl.abort();
  }, [online]);

  const chosen = shareable.filter((i) => selected.has(i.id));
  const blocked = chosen.filter((i) => !canLeaveDevice(i.access, 'peer', allowFamily));
  const estBytes = chosen.reduce((s, i) => s + (i.audio?.blob.size ?? 0) * 1.37 + 2000, 0);

  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const send = async () => {
    if (!profile || !chosen.length) return;
    setBusy(true);
    try {
      const { pack, excluded } = await createPack(chosen, profile, {
        allowFamily,
        note: note.trim() || undefined,
        requests: includeRequests ? requests : undefined,
        roots: includeRoots ? roots : undefined,
      });
      if (!pack.items.length) return toast('None of the selected items may be shared.', '🔒');
      const res = await shareOrDownload(pack);
      if (res === 'cancelled') return;
      award(XP.shareOut, res === 'shared' ? 'Pack shared' : 'Pack saved', (p) => bump({ ...p, counters: { ...p.counters, sharedPacks: p.counters.sharedPacks + 1 } }, 'share'));
      if (excluded.length) toast(`${excluded.length} private item(s) were left out.`, '🔒');
    } finally {
      setBusy(false);
    }
  };

  const onFile = async (f?: File) => {
    setImportError(undefined);
    setImportResult(undefined);
    setExtras([]);
    setIncoming(undefined);
    if (!f) return;
    try {
      setIncoming(parsePack(await f.text()));
    } catch (e) {
      setImportError(e instanceof PackError ? e.message : 'Could not read this file.');
    }
  };

  const sendGift = async () => {
    if (!profile) return;
    if (progress.beads < SHOP.giftFreeze) return toast(`A gift costs ${SHOP.giftFreeze} beads`, '📿');
    setBusy(true);
    try {
      const gift = { id: uid('gift'), kind: 'freeze' as const, from: profile.name, device: profile.deviceId, to: giftTo.trim() || undefined, createdAt: new Date().toISOString() };
      const { pack } = await createPack([], profile, { gifts: [gift], note: `🎁 A streak freeze from ${profile.name}`, requests: includeRequests ? requests : undefined });
      const res = await shareOrDownload(pack);
      if (res === 'cancelled') return;
      update((p) => bump({ ...p, beads: p.beads - SHOP.giftFreeze }, 'gift'));
      toast('Gift sent — Ubuntu!', '🎁');
      setGiftTo('');
    } finally {
      setBusy(false);
    }
  };

  const doImport = async () => {
    if (!incoming || !profile) return;
    setBusy(true);
    try {
      const res = await mergePack(incoming, new Map(items.map((i) => [i.id, i])), profile);
      await saveItems([...res.added, ...res.updated]);
      setImportResult(res);
      const notes: string[] = [];
      if (incoming.requests?.length) {
        const r = mergeRequests(requests, incoming.requests, 'peer');
        if (r.added) await saveRequests(r.list);
        notes.push(`📣 ${r.added} new community request(s)`);
      }
      if (incoming.roots?.length) {
        const r = mergeRoots(roots, incoming.roots);
        await saveRoots(r.list);
        notes.push(`🌳 family tree merged (${r.added} new people)`);
      }
      const gifts = acceptableGifts(incoming.gifts, profile, progress.giftsReceived ?? []);
      if (gifts.length) {
        update((p) => ({
          ...p,
          freezes: Math.min(SHOP.maxFreezes, p.freezes + gifts.length),
          beads: p.beads + Math.max(0, p.freezes + gifts.length - SHOP.maxFreezes) * SHOP.freeze,
          giftsReceived: [...(p.giftsReceived ?? []), ...gifts.map((g) => g.id)],
        }));
        notes.push(`🎁 ${gifts.map((g) => g.from).join(', ')} gifted you a streak freeze!`);
      } else if (incoming.gifts?.length) notes.push('🎁 This gift was already received or isn’t for you.');
      setExtras(notes);
      if (res.added.length)
        award(res.added.length * XP.importItem, `${res.added.length} items received`, (p) => ({ ...p, counters: { ...p.counters, importedItems: p.counters.importedItems + res.added.length } }));
      setIncoming(undefined);
    } finally {
      setBusy(false);
    }
  };

  const doSync = async () => {
    if (!profile) return;
    setBusy(true);
    setSyncResult(undefined);
    try {
      const res = await syncNow(items, profile, lastPull, (it: ArchiveItem) => saveItem(it));
      await setLastPull(res.pulledAt);
      try {
        const rq = await syncRequests(requests, await db.get<string>('lastRequestsPull'));
        await saveRequests(rq.list);
        await db.set('lastRequestsPull', rq.serverTime);
      } catch {
        /* requests are best-effort */
      }
      setSyncResult(res);
      if (res.uploaded || res.downloaded)
        award(XP.sync, 'Synced with community', (p) => ({ ...p, counters: { ...p.counters, synced: p.counters.synced + res.uploaded } }));
      else toast('Already up to date', '✅');
    } catch (e) {
      setSyncResult({ uploaded: 0, downloaded: 0, pending: 0, skippedPrivate: 0, error: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(false);
    }
  };

  const { upload, skippedPrivate } = syncCandidates(items);

  return (
    <div className="stack">
      <section className="card">
        <h1>🔄 Share heritage — no internet needed</h1>
        <p className="small muted">
          Bundle stories, recipes and recordings into a <b>heritage pack</b> and pass it phone-to-phone using Quick Share / Nearby Share,
          Bluetooth, WhatsApp, an SD card or a USB stick. When you do find Wi-Fi, sync public items with the community archive.
        </p>
      </section>

      {/* ---------------- SEND */}
      <section className="card">
        <h2>📤 Send a pack</h2>
        {shareable.length === 0 ? (
          <p className="muted">Nothing to share yet. <button className="link" onClick={() => go('contribute')}>Add something</button></p>
        ) : (
          <>
            <div className="row between small">
              <span>{chosen.length} selected · ~{formatBytes(estBytes)}</span>
              <span className="row gap">
                <button className="link" onClick={() => setSelected(new Set(shareable.map((i) => i.id)))}>All</button>
                <button className="link" onClick={() => setSelected(new Set())}>None</button>
              </span>
            </div>
            <ul className="select-list">
              {shareable.map((i) => (
                <li key={i.id}>
                  <label className="check">
                    <input type="checkbox" checked={selected.has(i.id)} onChange={() => toggle(i.id)} />
                    <span className="grow">
                      {KIND_INFO[i.kind].emoji} {i.title}
                      <span className="small muted block">{ACCESS_INFO[i.access].emoji} {ACCESS_INFO[i.access].label}{i.audio ? ` · 🔊 ${formatBytes(i.audio.blob.size)}` : ''}</span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
            {chosen.some((i) => i.access === 'family') && (
              <label className="check small">
                <input type="checkbox" checked={allowFamily} onChange={(e) => setAllowFamily(e.target.checked)} />
                <span>I’m sharing with family — include items marked 👪 Family.</span>
              </label>
            )}
            {blocked.length > 0 && <p className="small warn">{blocked.length} item(s) will be left out because of their access level.</p>}
            {requests.length > 0 && (
              <label className="check small">
                <input type="checkbox" checked={includeRequests} onChange={(e) => setIncludeRequests(e.target.checked)} />
                <span>Include {requests.length} community request(s) so others can answer them</span>
              </label>
            )}
            {allowFamily && roots.length > 0 && (
              <label className="check small">
                <input type="checkbox" checked={includeRoots} onChange={(e) => setIncludeRoots(e.target.checked)} />
                <span>Include our family tree ({roots.length} people)</span>
              </label>
            )}
            <input className="input" placeholder="Add a note (optional), e.g. “Gogo’s songs for the cousins”" value={note} onChange={(e) => setNote(e.target.value)} maxLength={140} />
            <button className="btn primary big" disabled={!chosen.length || busy} onClick={send}>📲 Create pack & share</button>
          </>
        )}
      </section>

      {/* ---------------- GIFT */}
      <section className="card">
        <h2>🎁 Gift a streak freeze</h2>
        <p className="small muted">Protect a friend’s streak — Ubuntu style. The gift travels as a tiny pack (Bluetooth, Quick Share, WhatsApp…). Costs {SHOP.giftFreeze} beads; you have {progress.beads}.</p>
        <div className="row gap">
          <input className="input grow" placeholder="Friend’s name (optional — leave blank for anyone)" value={giftTo} onChange={(e) => setGiftTo(e.target.value)} maxLength={40} />
          <button className="btn primary" disabled={busy || progress.beads < SHOP.giftFreeze || todayCount(progress, 'gift') >= 1} onClick={sendGift}>Send gift</button>
        </div>
        {todayCount(progress, 'gift') >= 1 && <p className="small muted">One gift per day — send another tomorrow.</p>}
      </section>

      <section className="card action-card" onClick={() => go('circles')} role="button">
        <span className="big-emoji">⭕</span>
        <div className="grow">
          <h3>Circles</h3>
          <p className="muted small">Weekly leaderboards & shared goals for your class or family</p>
        </div>
        <span className="chev">›</span>
      </section>

      {/* ---------------- RECEIVE */}
      <section className="card">
        <h2>📥 Receive a pack</h2>
        <p className="small muted">Open a <code>.dhpack</code> file someone sent you. Duplicates are skipped automatically and damaged items are rejected.</p>
        <label className="btn file-btn">
          Choose pack file
          <input type="file" accept=".dhpack,application/json,.json" onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ''; }} />
        </label>
        {importError && <p className="warn small">{importError}</p>}
        {incoming && (
          <div className="preview">
            <p>
              <b>{incoming.items.length} items</b> from <b>{incoming.sender.name}</b> · {new Date(incoming.createdAt).toLocaleDateString()}
            </p>
            {incoming.note && <p className="small"><i>“{incoming.note}”</i></p>}
            <ul className="small">
              {incoming.items.slice(0, 8).map((i) => <li key={i.id}>{KIND_INFO[i.kind]?.emoji} {i.title}</li>)}
              {incoming.items.length > 8 && <li>…and {incoming.items.length - 8} more</li>}
              {incoming.requests?.length ? <li>📣 {incoming.requests.length} community request(s)</li> : null}
              {incoming.gifts?.length ? <li>🎁 a gift from {incoming.gifts[0].from}</li> : null}
              {incoming.roots?.length ? <li>🌳 a family tree ({incoming.roots.length} people)</li> : null}
            </ul>
            <button className="btn primary" disabled={busy} onClick={doImport}>Import to my archive</button>
          </div>
        )}
        {importResult && (
          <div className="result">
            <p>✅ {importResult.added.length} new · 🔁 {importResult.updated.length} updated · {importResult.duplicates} already had</p>
            {importResult.rejected.map((r) => <p key={r.title} className="small warn">✖ {r.title}: {r.reason}</p>)}
            {extras.map((x) => <p key={x} className="small">{x}</p>)}
          </div>
        )}
      </section>

      {/* ---------------- SYNC */}
      <section className="card">
        <h2>☁️ Community archive sync</h2>
        <p className="small">
          Status:{' '}
          {server === 'checking' ? 'checking…' : server === 'up' ? <b className="ok">server reachable</b> : <b className="muted">not reachable — that’s fine, everything works offline</b>}
        </p>
        <p className="small muted">
          {upload.length} public item(s) ready to upload · {skippedPrivate} private item(s) stay on this phone.
          {lastPull && <> Last sync {new Date(lastPull).toLocaleString()}.</>}
        </p>
        <button className="btn" disabled={server !== 'up' || busy} onClick={doSync}>🔄 Sync now</button>
        {syncResult && (
          <p className={`small ${syncResult.error ? 'warn' : ''}`}>
            {syncResult.error ? `Sync failed: ${syncResult.error}` : `⬆️ ${syncResult.uploaded} uploaded (${syncResult.pending} awaiting moderation) · ⬇️ ${syncResult.downloaded} downloaded`}
          </p>
        )}
      </section>

      <section className="card how">
        <h3>How offline sharing works</h3>
        <ol className="small">
          <li><b>Pick items</b> and tap <i>Create pack</i>. Restricted (🔒) items can never be included.</li>
          <li>Your phone’s share sheet opens — choose <b>Quick Share / Nearby Share</b> or <b>Bluetooth</b> to send directly, no data bundle needed.</li>
          <li>Your friend opens DigiHeritage → Share → <b>Receive a pack</b> and picks the file.</li>
          <li>Every item keeps its <b>provenance</b>: who recorded it and every phone it passed through.</li>
        </ol>
      </section>
    </div>
  );
}
