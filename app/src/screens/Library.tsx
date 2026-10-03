import { useMemo, useState } from 'react';
import { useApp } from '../state/store';
import { go } from '../router';
import { LIBRARY_WORKS, WORK_KIND_INFO, type WorkKind } from '../content/library';
import { LANG_BY_CODE } from '../content/languages';

export default function Library() {
  const { profile, progress, items } = useApp();
  const [kindFilter, setKindFilter] = useState<WorkKind | 'community' | 'all'>('all');
  const [q, setQ] = useState('');

  if (!profile) return null;

  // Community-written poems and essays from the Archive
  const communityWritings = useMemo(
    () => items.filter((i) => i.kind === 'poem' || i.kind === 'writing'),
    [items],
  );

  const filteredClassic = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return LIBRARY_WORKS.filter((w) => {
      if (kindFilter !== 'all' && kindFilter !== 'community' && w.kind !== kindFilter) return false;
      if (needle) {
        const text = [w.title, w.author, w.blurb, w.historicalContext].join(' ').toLowerCase();
        return text.includes(needle);
      }
      return true;
    });
  }, [kindFilter, q]);

  const filteredCommunity = useMemo(() => {
    if (kindFilter !== 'all' && kindFilter !== 'community') return [];
    const needle = q.trim().toLowerCase();
    return communityWritings.filter((i) => {
      if (!needle) return true;
      return [i.title, i.speaker, i.description, i.transcript ?? ''].join(' ').toLowerCase().includes(needle);
    });
  }, [communityWritings, kindFilter, q]);

  const readingStateFor = (workId: string) => progress.reading?.[workId];

  return (
    <div className="stack">
      <section className="card">
        <div className="row between">
          <div>
            <h1>📚 The Heritage Library</h1>
            <p className="small muted">Read South African novels, history, poetry, and folktales — completely offline.</p>
          </div>
          <button className="btn primary" onClick={() => go('write')}>
            ✍️ Write / Compose
          </button>
        </div>

        <input
          className="input"
          placeholder="Search titles, authors, keywords (Plaatje, Schreiner, Winternag, Shaka)…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />

        <div className="chip-row">
          <button className={`chip ${kindFilter === 'all' ? 'on' : ''}`} onClick={() => setKindFilter('all')}>All</button>
          <button className={`chip ${kindFilter === 'book' ? 'on' : ''}`} onClick={() => setKindFilter('book')}>Books & Novels</button>
          <button className={`chip ${kindFilter === 'poem' ? 'on' : ''}`} onClick={() => setKindFilter('poem')}>Poetry</button>
          <button className={`chip ${kindFilter === 'folklore' ? 'on' : ''}`} onClick={() => setKindFilter('folklore')}>Folktales</button>
          <button className={`chip ${kindFilter === 'community' ? 'on' : ''}`} onClick={() => setKindFilter('community')}>
            🎙️ Community ({communityWritings.length})
          </button>
        </div>
      </section>

      {/* Classic Works Grid */}
      {filteredClassic.length > 0 && (
        <div className="kind-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))' }}>
          {filteredClassic.map((w) => {
            const rd = readingStateFor(w.id);
            const totalCh = w.chapters.length;
            const completedCh = rd?.chaptersRead?.length ?? 0;
            const pct = totalCh > 0 ? Math.round((completedCh / totalCh) * 100) : 0;

            return (
              <button
                key={w.id}
                className="kind"
                style={{ borderLeft: `6px solid ${w.coverColor}`, padding: '16px' }}
                onClick={() => go(`read/${w.id}/${w.chapters[0]?.id ?? 'c1'}`)}
              >
                <div className="row between">
                  <span className="big-emoji">{w.emoji}</span>
                  <span className="small muted">{w.year}</span>
                </div>
                <b>{w.title}</b>
                <span className="small" style={{ color: 'var(--accent)', fontWeight: 700 }}>by {w.author}</span>
                <span className="small muted" style={{ lineHeight: 1.4 }}>{w.blurb}</span>
                <div className="tags" style={{ marginTop: 8 }}>
                  <span className="tag">{WORK_KIND_INFO[w.kind].label}</span>
                  <span className="tag">{LANG_BY_CODE[w.lang]?.name ?? w.lang}</span>
                  <span className="tag">{w.chapters.length} chapter(s)</span>
                  {completedCh > 0 && (
                    <span className="tag" style={{ background: '#e5f4ea', color: '#137333' }}>
                      {pct === 100 ? '✓ Read' : `${pct}% done`}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Community writings from Archive */}
      {filteredCommunity.length > 0 && (
        <section className="card">
          <div className="row between">
            <h3>✍️ Written by the community</h3>
            <button className="link" onClick={() => go('write')}>Write yours</button>
          </div>
          <div className="list">
            {filteredCommunity.map((item) => (
              <button key={item.id} className="list-item" onClick={() => go(`item/${item.id}`)}>
                <span className="emoji">{item.kind === 'poem' ? '📜' : '✍️'}</span>
                <span className="grow left">
                  <b>{item.title}</b>
                  <span className="small muted block">
                    by {item.speaker || 'Anonymous'} · {LANG_BY_CODE[item.lang]?.name}
                  </span>
                  {item.description && <span className="small muted block">{item.description.slice(0, 90)}…</span>}
                </span>
                <span className="tag">{item.kind}</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
