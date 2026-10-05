import { useState, useMemo } from 'react';
import { useApp } from '../state/store';
import { go } from '../router';
import { STORIES } from '../content/stories';
import { LANG_BY_CODE } from '../content/languages';
import MediaModalViewer, { type MediaViewerItem } from '../components/MediaModalViewer';
import { playClick } from '../lib/audio';

export default function Stories() {
  const { progress, items } = useApp();
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewerItem, setViewerItem] = useState<MediaViewerItem | null>(null);
  const [viewerMode, setViewerMode] = useState<'read' | 'listen' | 'video'>('read');

  const community = items.filter(
    (i) => i.kind === 'folklore' || i.kind === 'oral-history' || i.kind === 'song'
  );

  const filteredStories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return STORIES.filter((s) => {
      if (filterCategory !== 'all') {
        if (filterCategory === 'intsomi' && s.category !== 'intsomi') return false;
        if (filterCategory === 'fairytale' && s.category !== 'fairytale') return false;
        if (filterCategory === 'folktale' && s.category !== 'folktale') return false;
        if (filterCategory === 'legend' && s.category !== 'legend' && s.category !== 'myth') return false;
      }
      if (q) {
        const text = [s.title, s.nativeTitle || '', s.origin, s.culture || '', s.moral].join(' ').toLowerCase();
        return text.includes(q);
      }
      return true;
    });
  }, [filterCategory, searchQuery]);

  const openModal = (story: typeof STORIES[0], mode: 'read' | 'listen' | 'video') => {
    playClick();
    setViewerItem({
      id: story.id,
      title: story.title,
      nativeTitle: story.nativeTitle,
      category: story.category,
      culture: story.culture,
      origin: story.origin,
      emoji: story.emoji,
      lang: story.lang,
      body: story.body,
      moral: story.moral,
      questions: story.questions,
      audioNarration: story.audioNarration,
      videoDemonstration: story.videoDemonstration,
    });
    setViewerMode(mode);
  };

  return (
    <div className="stack stories-hub-screen" style={{ gap: 16 }}>
      {/* Top Banner Hero Card */}
      <section className="fb-card" style={{ padding: '22px 24px', marginBottom: 6 }}>
        <div className="row between items-center wrap-sm" style={{ gap: 16 }}>
          <div>
            <div className="row items-center gap-xs" style={{ marginBottom: 4 }}>
              <span className="badge badge-accent">Oral Heritage & Folktales</span>
              <span className="small muted">Intsomi · Izinganekwane · Ditsomo · Ngano</span>
            </div>
            <h1 className="fb-greeting-heading" style={{ fontSize: '1.65rem', margin: '4px 0', fontWeight: 800 }}>
              🦁 Fairytales, Intsomi & Folktales
            </h1>
            <p className="small muted" style={{ margin: '4px 0 0', maxWidth: 660, lineHeight: 1.5 }}>
              Immerse yourself in authentic South African oral lore. For every tale, choose how you want to experience it: <b>📖 Read the story</b>, <b>🎧 Listen to elder voice narration</b>, or <b>📹 Watch animated video dramatizations</b>!
            </p>
          </div>

          <button
            className="btn primary"
            onClick={() => go('contribute?kind=folklore')}
            style={{ borderRadius: 20, padding: '10px 18px', fontWeight: 700 }}
          >
            🎙️ Record Your Folktale
          </button>
        </div>

        {/* Search & Filter Bar */}
        <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="fb-search-pill" style={{ maxWidth: '100%', height: 42 }}>
            <span className="fb-search-icon">🔍</span>
            <input
              type="text"
              placeholder="Search Intsomi by title, culture (Xhosa, Zulu, Basotho, Venda), or hero..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="fb-search-field"
            />
          </div>

          {/* Category Filter Pills */}
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
            {[
              { id: 'all', label: '🌟 All Tales' },
              { id: 'intsomi', label: '🦁 Xhosa & Zulu Intsomi' },
              { id: 'fairytale', label: '👧🏾 Bedtime Fairytales' },
              { id: 'folktale', label: '🐇 Animal Trickster Fables' },
              { id: 'legend', label: '🐉 Heroic Epics & Myths' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  playClick();
                  setFilterCategory(tab.id);
                }}
                className={`chip ${filterCategory === tab.id ? 'on' : ''}`}
                style={{
                  fontWeight: 600,
                  fontSize: '0.86rem',
                  whiteSpace: 'nowrap',
                  cursor: 'pointer',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Stories Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
        {filteredStories.map((s) => {
          const isDone = progress.completedStories.includes(s.id);
          return (
            <div
              key={s.id}
              className="fb-card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                padding: '18px 20px',
                borderRadius: 12,
                boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
                border: '1px solid var(--fb-border)',
                transition: 'transform 0.15s ease, box-shadow 0.15s ease',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 12,
                        background: '#fef3c7',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.8rem',
                        flexShrink: 0,
                      }}
                    >
                      {s.emoji}
                    </div>
                    <div>
                      <b style={{ fontSize: '1.1rem', color: 'var(--fb-text)', display: 'block' }}>
                        {s.title}
                      </b>
                      {s.nativeTitle && (
                        <span className="small muted" style={{ fontStyle: 'italic', display: 'block', fontSize: '0.82rem' }}>
                          {s.nativeTitle}
                        </span>
                      )}
                    </div>
                  </div>

                  <span
                    className="chip small"
                    style={{
                      background: s.category === 'intsomi' ? '#fce7f3' : s.category === 'fairytale' ? '#e0e7ff' : '#f3e8ff',
                      color: s.category === 'intsomi' ? '#9d174d' : s.category === 'fairytale' ? '#1e40af' : '#6b21a8',
                      fontWeight: 700,
                      fontSize: '0.74rem',
                    }}
                  >
                    {s.category?.toUpperCase() || 'FOLKTALE'}
                  </span>
                </div>

                <p className="small muted" style={{ margin: '6px 0 10px', lineHeight: 1.45 }}>
                  {s.origin}
                </p>

                {s.moral && (
                  <div
                    style={{
                      background: '#f8fafc',
                      borderLeft: '3px solid var(--fb-primary)',
                      padding: '6px 10px',
                      borderRadius: '0 6px 6px 0',
                      fontSize: '0.82rem',
                      color: '#475569',
                      marginBottom: 14,
                    }}
                  >
                    <b>Moral:</b> {s.moral}
                  </div>
                )}
              </div>

              {/* Multi-Modal Choice Buttons (Read, Listen, Video) */}
              <div style={{ paddingTop: 12, borderTop: '1px solid var(--fb-border)' }}>
                <span className="small muted block" style={{ fontSize: '0.78rem', marginBottom: 8, fontWeight: 600 }}>
                  CHOOSE YOUR EXPERIENCE:
                </span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                  <button
                    className="btn small"
                    onClick={() => openModal(s, 'read')}
                    title="Read full story text"
                    style={{
                      background: '#f0f2f5',
                      color: 'var(--fb-text)',
                      borderRadius: 8,
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      padding: '6px 4px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 2,
                    }}
                  >
                    <span style={{ fontSize: '1.1rem' }}>📖</span>
                    <span>Read</span>
                  </button>

                  <button
                    className="btn small"
                    onClick={() => openModal(s, 'listen')}
                    title="Listen to voice narration"
                    style={{
                      background: '#fef3c7',
                      color: '#92400e',
                      borderRadius: 8,
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      padding: '6px 4px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 2,
                    }}
                  >
                    <span style={{ fontSize: '1.1rem' }}>🎧</span>
                    <span>Listen</span>
                  </button>

                  <button
                    className="btn small"
                    onClick={() => openModal(s, 'video')}
                    title="Watch animated video dramatization"
                    style={{
                      background: '#fee2e2',
                      color: '#991b1b',
                      borderRadius: 8,
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      padding: '6px 4px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 2,
                    }}
                  >
                    <span style={{ fontSize: '1.1rem' }}>📹</span>
                    <span>Video</span>
                  </button>
                </div>

                {isDone && (
                  <div style={{ marginTop: 8, textAlign: 'center' }}>
                    <span className="small" style={{ color: '#16a34a', fontWeight: 600, fontSize: '0.8rem' }}>
                      ✓ Completed (+XP awarded)
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Community Folktales Section */}
      <h2 className="section-title" style={{ marginTop: 16 }}>From the Community Living Archive</h2>
      {community.length === 0 ? (
        <div className="fb-card center" style={{ textAlign: 'center', padding: '24px' }}>
          <span style={{ fontSize: '2.5rem' }}>🎙️</span>
          <p style={{ margin: '8px 0 12px' }}>No community-recorded folktales yet on this device.</p>
          <button className="btn primary" onClick={() => go('contribute?kind=folklore')}>
            🎙️ Record an Elder Folktale
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
          {community.map((i) => (
            <div
              key={i.id}
              className="fb-card"
              onClick={() => go(`item/${i.id}`)}
              role="button"
              style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', cursor: 'pointer' }}
            >
              <span style={{ fontSize: '1.8rem' }}>{i.kind === 'song' ? '🎶' : i.kind === 'folklore' ? '🦁' : '👵🏾'}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <b style={{ display: 'block', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                  {i.title}
                </b>
                <span className="small muted">
                  {LANG_BY_CODE[i.lang]?.name} · {i.speaker || 'Elder Custodian'}
                </span>
              </div>
              {i.audio && <span className="chip small" style={{ background: '#dcfce7', color: '#15803d' }}>🔊 Audio</span>}
            </div>
          ))}
        </div>
      )}

      {/* Universal Multi-Modal Viewer Modal */}
      {viewerItem && (
        <MediaModalViewer
          isOpen={true}
          onClose={() => setViewerItem(null)}
          item={viewerItem}
          initialMode={viewerMode}
        />
      )}
    </div>
  );
}
