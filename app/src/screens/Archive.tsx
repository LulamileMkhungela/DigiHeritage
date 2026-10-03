import { useMemo, useState } from 'react';
import { useApp } from '../state/store';
import { go } from '../router';
import type { ItemKind, LangCode } from '../types';
import { LANGUAGES, LANG_BY_CODE } from '../content/languages';
import { KIND_INFO, VERIFICATION_INFO } from '../components/meta';
import { ACCESS_INFO } from '../lib/pack';
import { formatDuration } from '../lib/ids';
import { blobUrl } from '../lib/image';

export default function Archive() {
  const { items } = useApp();
  const [kind, setKind] = useState<ItemKind | 'all'>('all');
  const [lang, setLang] = useState<LangCode | 'all'>('all');
  const [q, setQ] = useState('');

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items
      .filter((i) => (kind === 'all' ? i.kind !== 'pronunciation' : i.kind === kind))
      .filter((i) => lang === 'all' || i.lang === lang)
      .filter((i) => !needle || [i.title, i.description, i.speaker, i.region, i.transcript, ...i.tags].join(' ').toLowerCase().includes(needle))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [items, kind, lang, q]);

  const usedLangs = LANGUAGES.filter((l) => items.some((i) => i.lang === l.code));

  return (
    <div className="stack">
      <section className="card">
        <div className="row between">
          <div>
            <h1>🎙️ Heritage archive</h1>
            <p className="muted small">Everything here lives on your phone and works offline.</p>
          </div>
          <button className="btn primary" onClick={() => go('contribute')}>＋ Add</button>
        </div>
        <div className="chip-row">
          <button className="chip" onClick={() => go('contribute?kind=oral-history&interview=1')}>🎤 Interview mode</button>
          <button className="chip" onClick={() => go('requests')}>📣 Community requests</button>
          <button className="chip" onClick={() => go('roots')}>🌳 Family Roots</button>
          <button className="chip" onClick={() => go('play/pictures')}>🖼️ Picture Dictionary</button>
        </div>
        <input className="input" placeholder="Search stories, recipes, speakers, places…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="chip-row">
          <button className={`chip ${kind === 'all' ? 'on' : ''}`} onClick={() => setKind('all')}>All</button>
          {(Object.keys(KIND_INFO) as ItemKind[]).map((k) => (
            <button key={k} className={`chip ${kind === k ? 'on' : ''}`} onClick={() => setKind(k)}>
              {KIND_INFO[k].emoji} {KIND_INFO[k].label}
            </button>
          ))}
        </div>
        {usedLangs.length > 1 && (
          <div className="chip-row">
            <button className={`chip ${lang === 'all' ? 'on' : ''}`} onClick={() => setLang('all')}>All languages</button>
            {usedLangs.map((l) => (
              <button key={l.code} className={`chip ${lang === l.code ? 'on' : ''}`} onClick={() => setLang(l.code)}>{l.name}</button>
            ))}
          </div>
        )}
      </section>

      {list.length === 0 ? (
        <div className="card center">
          <p>Nothing here yet.</p>
          <button className="btn primary" onClick={() => go(`contribute${kind !== 'all' ? `?kind=${kind}` : ''}`)}>Be the first to add one</button>
        </div>
      ) : (
        <div className="list">
          {list.map((i) => (
            <button key={i.id} className="list-item" onClick={() => go(`item/${i.id}`)}>
              {i.image?.blob ? <img className="thumb" src={blobUrl(i.image.blob)} alt="" /> : <span className="emoji">{KIND_INFO[i.kind].emoji}</span>}
              <span className="grow left">
                <b>{i.title}</b>
                <span className="small muted block">
                  {LANG_BY_CODE[i.lang]?.name} · {i.speaker || 'Unknown'} {i.region && `· ${i.region}`}
                </span>
                <span className="tags">
                  <span className="tag">{ACCESS_INFO[i.access].emoji} {ACCESS_INFO[i.access].label}</span>
                  <span className="tag">{VERIFICATION_INFO[i.verification].emoji} {VERIFICATION_INFO[i.verification].label}</span>
                  {i.origin === 'peer' && <span className="tag">📲 from a peer</span>}
                  {i.origin === 'server' && <span className="tag">☁️ community</span>}
                  {i.origin === 'seed' && <span className="tag">📦 example</span>}
                </span>
              </span>
              {i.audio && <span className="small muted">🔊 {formatDuration(i.audio.durationSec)}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
