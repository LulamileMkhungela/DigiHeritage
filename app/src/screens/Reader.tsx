import { useState, useEffect, useRef } from 'react';
import { useApp } from '../state/store';
import { go, back } from '../router';
import { WORK_BY_ID } from '../content/library';
import MediaModalViewer from '../components/MediaModalViewer';

type Theme = 'sand' | 'sepia' | 'night' | 'white';
type FontFace = 'serif' | 'sans';

export default function Reader({ workId, chapterId }: { workId: string; chapterId?: string }) {
  const { profile, progress, award, update, toast } = useApp();
  const work = WORK_BY_ID[workId];

  // Reader settings (persisted in localStorage)
  const [fontSize, setFontSize] = useState<number>(() => {
    return Number(localStorage.getItem('dh_reader_fontsize') || 18);
  });
  const [fontFace, setFontFace] = useState<FontFace>(() => {
    return (localStorage.getItem('dh_reader_font') as FontFace) || 'serif';
  });
  const [theme, setTheme] = useState<Theme>(() => {
    return (localStorage.getItem('dh_reader_theme') as Theme) || 'sepia';
  });
  const [showToc, setShowToc] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [mediaModalMode, setMediaModalMode] = useState<'read' | 'listen' | 'video' | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem('dh_reader_fontsize', String(fontSize));
    localStorage.setItem('dh_reader_font', fontFace);
    localStorage.setItem('dh_reader_theme', theme);
  }, [fontSize, fontFace, theme]);

  if (!work || !profile) {
    return (
      <div className="card center">
        <p>Book not found.</p>
        <button className="btn" onClick={() => go('library')}>Return to Library</button>
      </div>
    );
  }

  const chapters = work.chapters;
  const currentChapterIdx = Math.max(
    0,
    chapters.findIndex((c) => c.id === chapterId),
  );
  const chapter = chapters[currentChapterIdx] || chapters[0];

  const readingState = progress.reading?.[work.id];
  const isChapterCompleted = readingState?.chaptersRead?.includes(currentChapterIdx);

  const completeChapter = () => {
    if (isChapterCompleted) return;
    award(20, 'Chapter completed', (p) => {
      const prev = p.reading?.[work.id] ?? {
        chapter: currentChapterIdx,
        pos: 1,
        done: false,
        bookmarks: [],
        chaptersRead: [],
        updatedAt: new Date().toISOString(),
      };
      const chaptersRead = Array.from(new Set([...prev.chaptersRead, currentChapterIdx]));
      const allDone = chaptersRead.length === work.chapters.length;
      return {
        ...p,
        reading: {
          ...p.reading,
          [work.id]: {
            ...prev,
            chaptersRead,
            done: allDone,
            updatedAt: new Date().toISOString(),
          },
        },
      };
    });
    toast('Chapter marked complete! +20 XP', '📖');
  };

  const addBookmark = () => {
    const label = `${chapter.title.slice(0, 30)}…`;
    update((p) => {
      const prev = p.reading?.[work.id] ?? {
        chapter: currentChapterIdx,
        pos: 0,
        done: false,
        bookmarks: [],
        chaptersRead: [],
        updatedAt: new Date().toISOString(),
      };
      return {
        ...p,
        reading: {
          ...p.reading,
          [work.id]: {
            ...prev,
            bookmarks: [...prev.bookmarks, { chapter: currentChapterIdx, pos: 0, label, at: new Date().toISOString() }],
          },
        },
      };
    });
    toast('Bookmark saved', '🔖');
  };

  const themeStyles: Record<Theme, { bg: string; color: string; cardBg: string; border: string }> = {
    sand: { bg: '#fdf6ec', color: '#2b1d14', cardBg: '#ffffff', border: '#ecdcc8' },
    sepia: { bg: '#f4ebd9', color: '#2b1f14', cardBg: '#fcf8f0', border: '#e6dac3' },
    night: { bg: '#1c1714', color: '#e5d7c8', cardBg: '#27201c', border: '#3a322c' },
    white: { bg: '#ffffff', color: '#222222', cardBg: '#f9f9f9', border: '#eeeeee' },
  };

  const currentTheme = themeStyles[theme];

  return (
    <div
      ref={containerRef}
      className="reader-shell"
      style={{
        background: currentTheme.bg,
        color: currentTheme.color,
        minHeight: '100vh',
        margin: '-18px -14px',
        padding: '18px 14px 60px',
        transition: 'background 0.2s, color 0.2s',
      }}
    >
      {/* Top Reading Bar */}
      <div
        className="row between items-center wrap-sm"
        style={{
          position: 'sticky',
          top: 0,
          background: currentTheme.bg,
          padding: '8px 0',
          borderBottom: `1px solid ${currentTheme.border}`,
          zIndex: 10,
        }}
      >
        <button className="btn ghost small" onClick={() => back('library')}>
          ‹ Library
        </button>

        {/* Multi-modal choices */}
        <div className="row gap-xs">
          <button
            className="btn small"
            style={{ fontWeight: 700, background: currentTheme.cardBg, borderColor: currentTheme.border }}
            title="Read text"
          >
            📖 Read
          </button>
          <button
            className="btn small"
            onClick={() => setMediaModalMode('listen')}
            style={{ fontWeight: 700, background: '#fef3c7', color: '#92400e', borderColor: '#fde68a' }}
            title="Listen to synthesized or recorded narration"
          >
            🎧 Listen
          </button>
          <button
            className="btn small"
            onClick={() => setMediaModalMode('video')}
            style={{ fontWeight: 700, background: '#fee2e2', color: '#991b1b', borderColor: '#fecaca' }}
            title="Check video availability"
          >
            📹 Video info
          </button>
        </div>

        <div className="row gap">
          <button className="btn ghost small" onClick={() => setShowToc(!showToc)}>
            📑 Chapters ({currentChapterIdx + 1}/{chapters.length})
          </button>
          <button className="btn ghost small" onClick={addBookmark} title="Add Bookmark">
            🔖
          </button>
          <button className="btn ghost small" onClick={() => setShowSettings(!showSettings)} title="Reading settings">
            Aa
          </button>
        </div>
      </div>

      {/* Reader Settings Drawer */}
      {showSettings && (
        <section
          className="card"
          style={{
            background: currentTheme.cardBg,
            borderColor: currentTheme.border,
            color: currentTheme.color,
            margin: '12px 0',
          }}
        >
          <div className="row between center" style={{ marginBottom: 10 }}>
            <b>Appearance</b>
            <button className="btn ghost small" onClick={() => setShowSettings(false)}>✕</button>
          </div>

          <div className="stack-sm">
            {/* Font size */}
            <div className="row between center">
              <span className="small">Text size</span>
              <div className="row gap center">
                <button className="chip small" onClick={() => setFontSize((s) => Math.max(14, s - 2))} disabled={fontSize <= 14}>A-</button>
                <span className="small mono">{fontSize}px</span>
                <button className="chip small" onClick={() => setFontSize((s) => Math.min(28, s + 2))} disabled={fontSize >= 28}>A+</button>
              </div>
            </div>

            {/* Font style */}
            <div className="row between center">
              <span className="small">Font style</span>
              <div className="row gap center">
                <button className={`chip small ${fontFace === 'serif' ? 'on' : ''}`} onClick={() => setFontFace('serif')}>
                  Serif (Book)
                </button>
                <button className={`chip small ${fontFace === 'sans' ? 'on' : ''}`} onClick={() => setFontFace('sans')}>
                  Sans (Modern)
                </button>
              </div>
            </div>

            {/* Color theme */}
            <div className="row between center">
              <span className="small">Theme</span>
              <div className="row gap center">
                <button className={`chip small ${theme === 'sepia' ? 'on' : ''}`} onClick={() => setTheme('sepia')}>Sepia</button>
                <button className={`chip small ${theme === 'sand' ? 'on' : ''}`} onClick={() => setTheme('sand')}>Sand</button>
                <button className={`chip small ${theme === 'night' ? 'on' : ''}`} onClick={() => setTheme('night')}>Night</button>
                <button className={`chip small ${theme === 'white' ? 'on' : ''}`} onClick={() => setTheme('white')}>White</button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Table of Contents Modal */}
      {showToc && (
        <section
          className="card"
          style={{
            background: currentTheme.cardBg,
            borderColor: currentTheme.border,
            color: currentTheme.color,
            margin: '12px 0',
          }}
        >
          <div className="row between center" style={{ marginBottom: 10 }}>
            <b>Table of Contents</b>
            <button className="btn ghost small" onClick={() => setShowToc(false)}>✕</button>
          </div>
          <ul className="select-list" style={{ border: 0, maxHeight: 280 }}>
            {chapters.map((ch, idx) => (
              <li key={ch.id} style={{ padding: '8px 0', borderBottom: `1px solid ${currentTheme.border}` }}>
                <button
                  className="link left grow"
                  style={{ color: currentTheme.color, fontWeight: idx === currentChapterIdx ? 800 : 500 }}
                  onClick={() => {
                    go(`read/${work.id}/${ch.id}`);
                    setShowToc(false);
                  }}
                >
                  <span className="small muted block">Chapter {idx + 1}</span>
                  {ch.title}
                </button>
                {readingState?.chaptersRead?.includes(idx) && <span className="small" style={{ color: '#2f7d4f' }}>✓ Read</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Chapter Content */}
      <article
        style={{
          maxWidth: 680,
          margin: '24px auto',
          fontSize: `${fontSize}px`,
          fontFamily: fontFace === 'serif' ? 'Georgia, Cambria, "Times New Roman", serif' : 'system-ui, -apple-system, sans-serif',
          lineHeight: 1.75,
        }}
      >
        <p className="eyebrow" style={{ color: 'var(--accent)', fontFamily: 'system-ui, sans-serif' }}>
          {work.title} · by {work.author}
        </p>
        <h1 style={{ fontSize: `${fontSize * 1.55}px`, marginBottom: 6, lineHeight: 1.25 }}>
          {chapter.title}
        </h1>
        {chapter.subtitle && (
          <p className="muted" style={{ fontSize: `${fontSize * 0.9}px`, fontStyle: 'italic', marginBottom: 24 }}>
            {chapter.subtitle}
          </p>
        )}

        {chapter.paragraphs.map((p, idx) => (
          <p key={idx} style={{ marginBottom: '1.4em', whiteSpace: 'pre-wrap' }}>
            {p}
          </p>
        ))}
      </article>

      {/* Bottom Completion & Navigation */}
      <section
        className="card"
        style={{
          background: currentTheme.cardBg,
          borderColor: currentTheme.border,
          color: currentTheme.color,
          maxWidth: 680,
          margin: '30px auto 0',
        }}
      >
        <div className="row between center">
          <div>
            <b>Finished this chapter?</b>
            <p className="small muted" style={{ margin: 0 }}>Mark as completed to track your reading journey.</p>
          </div>
          <button className="btn primary" onClick={completeChapter} disabled={isChapterCompleted}>
            {isChapterCompleted ? '✓ Completed' : 'Mark finished (+20 XP)'}
          </button>
        </div>

        <div className="row between" style={{ marginTop: 20 }}>
          <button
            className="btn"
            onClick={() => go(`read/${work.id}/${chapters[currentChapterIdx - 1].id}`)}
            disabled={currentChapterIdx === 0}
          >
            ‹ Previous Chapter
          </button>
          {currentChapterIdx + 1 < chapters.length ? (
            <button
              className="btn primary"
              onClick={() => go(`read/${work.id}/${chapters[currentChapterIdx + 1].id}`)}
            >
              Next Chapter ›
            </button>
          ) : (
            <button className="btn primary" onClick={() => go('library')}>
              Back to Library ›
            </button>
          )}
        </div>
      </section>

      {/* Historical Context / Colophon */}
      <details
        className="card small"
        style={{
          background: currentTheme.cardBg,
          borderColor: currentTheme.border,
          color: currentTheme.color,
          maxWidth: 680,
          margin: '16px auto',
        }}
      >
        <summary><b>About this work & author</b></summary>
        <p style={{ marginTop: 8 }}>{work.historicalContext}</p>
        <p className="muted">Source: <a href={work.source.url} target="_blank" rel="noreferrer">{work.source.title}</a> ({work.source.rights})</p>
      </details>

      {/* Universal Multi-Modal Media Modal */}
      {mediaModalMode && (
        <MediaModalViewer
          isOpen={true}
          onClose={() => setMediaModalMode(null)}
          item={{
            id: work.id,
            title: work.title,
            author: work.author,
            category: work.kind === 'folklore' ? 'folktale' : work.kind === 'poem' ? 'poem' : 'book',
            year: work.year,
            emoji: work.emoji,
            coverColor: work.coverColor,
            lang: work.lang,
            chapters: work.chapters.map((c) => ({
              id: c.id,
              title: c.title,
              subtitle: c.subtitle,
              paragraphs: c.paragraphs,
            })),
            paragraphs: chapter.paragraphs,
            audioNarration: work.audioNarration,
            videoDemonstration: work.videoDemonstration,
          }}
          initialMode={mediaModalMode}
          initialChapter={currentChapterIdx}
        />
      )}
    </div>
  );
}
