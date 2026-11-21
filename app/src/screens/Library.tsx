import { useMemo, useState } from 'react';
import { useApp } from '../state/store';
import { go } from '../router';
import { ALL_LIBRARY_WORKS, WORK_KIND_INFO, type WorkKind, type LibraryWork } from '../content/library';
import { LANG_BY_CODE } from '../content/languages';
import GroupItemModal from '../components/GroupItemModal';
import MediaModalViewer, { type MediaViewerItem } from '../components/MediaModalViewer';

export default function Library() {
  const { profile, progress, items } = useApp();
  const [kindFilter, setKindFilter] = useState<WorkKind | 'community' | 'all'>('all');
  const [eraFilter, setEraFilter] = useState<'all' | 'classic' | 'modern'>('all');
  const [q, setQ] = useState('');
  const [groupingWork, setGroupingWork] = useState<{ id: string; title: string; kind?: 'writing' | 'poem' } | null>(null);
  const [activeMediaItem, setActiveMediaItem] = useState<{ item: MediaViewerItem; mode: 'read' | 'listen' | 'video' } | null>(null);

  if (!profile) return null;

  // Community-written poems and essays from the Archive
  const communityWritings = useMemo(
    () => items.filter((i) => i.kind === 'poem' || i.kind === 'writing'),
    [items],
  );

  const filteredWorks = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return ALL_LIBRARY_WORKS.filter((w) => {
      if (kindFilter !== 'all' && kindFilter !== 'community' && w.kind !== kindFilter) return false;
      if (eraFilter !== 'all') {
        const isModern = w.era === 'contemporary' || w.year >= 1970;
        if (eraFilter === 'modern' && !isModern) return false;
        if (eraFilter === 'classic' && isModern) return false;
      }
      if (needle) {
        const text = [w.title, w.author, w.blurb, w.historicalContext].join(' ').toLowerCase();
        return text.includes(needle);
      }
      return true;
    });
  }, [kindFilter, eraFilter, q]);

  const filteredCommunity = useMemo(() => {
    if (kindFilter !== 'all' && kindFilter !== 'community') return [];
    const needle = q.trim().toLowerCase();
    return communityWritings.filter((i) => {
      if (!needle) return true;
      return [i.title, i.speaker, i.description, i.transcript ?? ''].join(' ').toLowerCase().includes(needle);
    });
  }, [communityWritings, kindFilter, q]);

  const readingStateFor = (workId: string) => progress.reading?.[workId];

  const openMediaModal = (w: LibraryWork, mode: 'read' | 'listen' | 'video') => {
    const item: MediaViewerItem = {
      id: w.id,
      title: w.title,
      author: w.author,
      category: w.kind === 'folklore' ? 'folktale' : w.kind === 'poem' ? 'poem' : 'book',
      year: w.year,
      emoji: w.emoji,
      coverColor: w.coverColor,
      lang: w.lang,
      paragraphs: w.chapters[0]?.paragraphs ?? [w.blurb],
      chapters: w.chapters.map((c) => ({
        id: c.id,
        title: c.title,
        subtitle: c.subtitle,
        paragraphs: c.paragraphs,
      })),
      audioNarration: w.audioNarration,
      videoDemonstration: w.videoDemonstration,
    };
    setActiveMediaItem({ item, mode });
  };

  return (
    <div className="stack library-screen">
      <section className="card fb-page-header-card fb-card">
        <div className="row between items-center wrap-sm" style={{ marginBottom: 12 }}>
          <div>
            <h1 className="fb-page-header-title">📚 The Heritage Library</h1>
            <p className="fb-page-header-subtitle" style={{ marginBottom: 0 }}>
              Browse literature and poetry. Read or use your device’s voice; video is available only when a recording has been supplied.
            </p>
          </div>
          <div className="row gap-xs">
            <button className="btn" onClick={() => go('stories')}>
              📖 Folklore & Intsomi
            </button>
            <button className="btn primary" onClick={() => go('write')}>
              ✍️ Write / Compose
            </button>
          </div>
        </div>

        <input
          className="input"
          placeholder="Search titles, authors, keywords (Plaatje, Steve Biko, Schreiner, Shaka, Don Mattera)…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ width: '100%', marginBottom: 12 }}
        />

        {/* Era selector */}
        <div className="chip-row" style={{ marginBottom: 8 }}>
          <span className="small muted" style={{ fontWeight: 700, alignSelf: 'center', marginRight: 4 }}>Era:</span>
          <button className={`chip ${eraFilter === 'all' ? 'on' : ''}`} onClick={() => setEraFilter('all')}>
            🏛️ All Eras ({ALL_LIBRARY_WORKS.length})
          </button>
          <button className={`chip ${eraFilter === 'classic' ? 'on' : ''}`} onClick={() => setEraFilter('classic')}>
            📜 Classic Heritage (Pre-1950)
          </button>
          <button className={`chip ${eraFilter === 'modern' ? 'on' : ''}`} onClick={() => setEraFilter('modern')}>
            ✨ Modern & Contemporary (Post-1970)
          </button>
        </div>

        {/* Kind filter */}
        <div className="chip-row">
          <button className={`chip ${kindFilter === 'all' ? 'on' : ''}`} onClick={() => setKindFilter('all')}>All Forms</button>
          <button className={`chip ${kindFilter === 'book' ? 'on' : ''}`} onClick={() => setKindFilter('book')}>Books & Novels</button>
          <button className={`chip ${kindFilter === 'poem' ? 'on' : ''}`} onClick={() => setKindFilter('poem')}>Poetry & Praises</button>
          <button className={`chip ${kindFilter === 'folklore' ? 'on' : ''}`} onClick={() => setKindFilter('folklore')}>Folktales</button>
          <button className={`chip ${kindFilter === 'community' ? 'on' : ''}`} onClick={() => setKindFilter('community')}>
            🎙️ Community ({communityWritings.length})
          </button>
        </div>
      </section>

      {/* Works Grid */}
      {filteredWorks.length > 0 && (
        <div className="kind-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))' }}>
          {filteredWorks.map((w) => {
            const rd = readingStateFor(w.id);
            const totalCh = w.chapters.length;
            const completedCh = rd?.chaptersRead?.length ?? 0;
            const pct = totalCh > 0 ? Math.round((completedCh / totalCh) * 100) : 0;
            const isModern = w.era === 'contemporary' || w.year >= 1970;

            return (
              <div
                key={w.id}
                className="fb-card"
                style={{
                  borderLeft: `6px solid ${w.coverColor}`,
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  position: 'relative',
                }}
              >
                <div className="row between items-center">
                  <span className="big-emoji">{w.emoji}</span>
                  <div className="row gap-xs">
                    <span className="tag small" style={{ background: isModern ? '#ecfdf5' : '#eff6ff', color: isModern ? '#065f46' : '#1e40af', fontWeight: 700 }}>
                      {isModern ? '✨ Modern' : '📜 Classic'} · {w.year}
                    </span>
                  </div>
                </div>

                <div
                  style={{ cursor: 'pointer' }}
                  onClick={() => go(`read/${w.id}/${w.chapters[0]?.id ?? 'c1'}`)}
                >
                  <b style={{ fontSize: '1.05rem', display: 'block', color: 'var(--fb-text)' }}>{w.title}</b>
                  <span className="small" style={{ color: 'var(--accent)', fontWeight: 700, display: 'block' }}>by {w.author}</span>
                  <span className="small muted" style={{ lineHeight: 1.4, display: 'block', margin: '4px 0' }}>{w.blurb}</span>
                </div>

                <div className="tags" style={{ marginTop: 'auto', paddingTop: 6 }}>
                  <span className="tag">{WORK_KIND_INFO[w.kind]?.label ?? w.kind}</span>
                  <span className="tag">{LANG_BY_CODE[w.lang]?.name ?? w.lang}</span>
                  <span className="tag">{w.chapters.length} ch.</span>
                  {completedCh > 0 && (
                    <span className="tag" style={{ background: '#e5f4ea', color: '#137333' }}>
                      {pct === 100 ? '✓ Read' : `${pct}% done`}
                    </span>
                  )}
                  <span
                    className="tag"
                    style={{ marginLeft: 'auto', background: 'var(--card)', cursor: 'pointer' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setGroupingWork({ id: `work-${w.id}`, title: w.title, kind: 'writing' });
                    }}
                  >
                    📁 Group
                  </span>
                </div>

                {/* Direct 3-Mode Action Bar */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr 1fr',
                    gap: 6,
                    marginTop: 8,
                    paddingTop: 8,
                    borderTop: '1px solid var(--fb-border)',
                  }}
                >
                  <button
                    className="btn small"
                    onClick={() => openMediaModal(w, 'read')}
                    title="Read formatted chapters"
                    style={{ padding: '6px 4px', fontSize: '0.82rem', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}
                  >
                    <span>📖</span> Read
                  </button>
                  <button
                    className="btn small"
                    onClick={() => openMediaModal(w, 'listen')}
                    title="Listen using your device voice"
                    style={{
                      padding: '6px 4px',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      background: '#fef3c7',
                      color: '#92400e',
                      borderColor: '#fde68a',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 4,
                    }}
                  >
                    <span>🎧</span> Listen
                  </button>
                  <button
                    className="btn small"
                    onClick={() => openMediaModal(w, 'video')}
                    title="Check video availability"
                    style={{
                      padding: '6px 4px',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      background: '#fee2e2',
                      color: '#991b1b',
                      borderColor: '#fecaca',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 4,
                    }}
                  >
                    <span>📹</span> Video info
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Community writings from Archive */}
      {filteredCommunity.length > 0 && (
        <section className="card fb-card">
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

      {groupingWork && (
        <GroupItemModal
          item={groupingWork}
          isOpen={true}
          onClose={() => setGroupingWork(null)}
        />
      )}

      {activeMediaItem && (
        <MediaModalViewer
          isOpen={true}
          onClose={() => setActiveMediaItem(null)}
          item={activeMediaItem.item}
          initialMode={activeMediaItem.mode}
        />
      )}
    </div>
  );
}
