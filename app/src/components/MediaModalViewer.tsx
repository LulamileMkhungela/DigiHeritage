import { useState, useEffect, useRef, useMemo } from 'react';
import { useApp } from '../state/store';
import { playClick, playFanfare } from '../lib/audio';
import type { LangCode, MediaScene } from '../types';

export interface MediaViewerItem {
  id: string;
  title: string;
  nativeTitle?: string;
  subtitle?: string;
  author?: string;
  category?: 'intsomi' | 'fairytale' | 'folktale' | 'book' | 'novel' | 'poem' | 'game' | 'myth' | 'legend';
  origin?: string;
  culture?: string;
  year?: number;
  emoji?: string;
  coverColor?: string;
  lang?: LangCode;
  body?: string[];
  paragraphs?: string[];
  chapters?: { id: string; title: string; subtitle?: string; paragraphs: string[] }[];
  moral?: string;
  rules?: {
    players: string;
    where: string;
    goal: string;
    setup: string[];
    steps: string[];
    winning: string;
  };
  digitalGameId?: string;
  audioNarration?: {
    durationSec: number;
    speaker?: string;
    ambientSound?: 'fire' | 'drums' | 'nature';
  };
  videoDemonstration?: {
    durationSec: number;
    title: string;
    scenes?: MediaScene[];
  };
  questions?: { q: string; options: string[]; answer: number }[];
}

interface MediaModalViewerProps {
  isOpen: boolean;
  onClose: () => void;
  item: MediaViewerItem | null;
  initialMode?: 'read' | 'listen' | 'video';
}

type ReaderTheme = 'sepia' | 'paper' | 'night' | 'sand';

export default function MediaModalViewer({
  isOpen,
  onClose,
  item,
  initialMode = 'read',
}: MediaModalViewerProps) {
  const { profile, award, toast, savePost } = useApp();

  const [mode, setMode] = useState<'read' | 'listen' | 'video'>(initialMode);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);

  // Read Mode Settings
  const [fontSize, setFontSize] = useState(18);
  const [fontFace, setFontFace] = useState<'serif' | 'sans'>('serif');
  const [theme, setTheme] = useState<ReaderTheme>('sepia');
  const [selectedWord, setSelectedWord] = useState<{ word: string; note: string } | null>(null);

  // Listen Mode State
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioProgressSec, setAudioProgressSec] = useState(0);
  const [audioSpeed, setAudioSpeed] = useState<number>(1.0);
  const [narratorVoice, setNarratorVoice] = useState<'gogo' | 'jobe' | 'griot'>('gogo');
  const [ambientSound, setAmbientSound] = useState<'fire' | 'drums' | 'nature' | 'none'>('fire');
  const [activeSentenceIdx, setActiveSentenceIdx] = useState<number>(-1);

  // Video Mode State
  const [isPlayingVideo, setIsPlayingVideo] = useState(false);
  const [videoProgressSec, setVideoProgressSec] = useState(0);
  const [activeSceneIdx, setActiveSceneIdx] = useState(0);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [videoSpeed, setVideoSpeed] = useState<number>(1.0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Quiz State (if item has questions)
  const [quizIdx, setQuizIdx] = useState(0);
  const [pickedOption, setPickedOption] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizCompleted, setQuizCompleted] = useState(false);

  const audioTimerRef = useRef<number>();
  const videoTimerRef = useRef<number>();
  const speechRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (initialMode) setMode(initialMode);
  }, [initialMode, item?.id]);

  // Reset audio & video on item or mode change
  useEffect(() => {
    stopAudio();
    stopVideo();
    setAudioProgressSec(0);
    setVideoProgressSec(0);
    setActiveSentenceIdx(-1);
    setActiveSceneIdx(0);
    setPickedOption(null);
    setQuizScore(0);
    setQuizCompleted(false);
  }, [item?.id, mode]);

  const currentParagraphs: string[] = useMemo(() => {
    if (!item) return [];
    if (item.chapters && item.chapters.length > 0) {
      return item.chapters[activeChapterIdx]?.paragraphs || [];
    }
    if (item.body && item.body.length > 0) {
      return item.body;
    }
    if (item.paragraphs && item.paragraphs.length > 0) {
      return item.paragraphs;
    }
    if (item.rules) {
      return [
        `Goal: ${item.rules.goal}`,
        `Players: ${item.rules.players} · Playing Field: ${item.rules.where}`,
        ...item.rules.setup.map((s) => `Setup: ${s}`),
        ...item.rules.steps.map((s, i) => `Rule ${i + 1}: ${s}`),
        `Winning condition: ${item.rules.winning}`,
      ];
    }
    return [];
  }, [item, activeChapterIdx]);

  const allSentences: string[] = useMemo(() => {
    const list: string[] = [];
    currentParagraphs.forEach((p) => {
      const clean = p.replace(/\[\[([^|\]]+)\|([^|\]]+)\|([^\]]+)\]\]/g, '$1');
      clean.split(/(?<=[.!?])\s+/).forEach((s) => {
        if (s.trim()) list.push(s.trim());
      });
    });
    return list;
  }, [currentParagraphs]);

  const totalAudioSec = item?.audioNarration?.durationSec || Math.max(60, allSentences.length * 4);

  // Scenes for Video Mode
  const scenes: MediaScene[] = useMemo(() => {
    if (item?.videoDemonstration?.scenes && item.videoDemonstration.scenes.length > 0) {
      return item.videoDemonstration.scenes;
    }
    // Generate scenes automatically from paragraphs if not explicitly defined
    if (currentParagraphs.length > 0) {
      return currentParagraphs.slice(0, 5).map((p, idx) => ({
        time: idx * 25,
        title: `Scene ${idx + 1}`,
        visualDesc: `Dramatic illustration of ${item?.title || 'Cultural narrative'}`,
        caption: p.replace(/\[\[([^|\]]+)\|([^|\]]+)\|([^\]]+)\]\]/g, '$1'),
        character: idx % 2 === 0 ? 'Storyteller' : 'Hero',
        bgGradient: idx % 3 === 0 ? 'linear-gradient(135deg, #2d1810, #7a2e0e)' : idx % 3 === 1 ? 'linear-gradient(135deg, #1e293b, #0f172a)' : 'linear-gradient(135deg, #451a03, #9a3412)',
      }));
    }
    return [
      {
        time: 0,
        title: 'Prologue',
        visualDesc: 'Traditional fireside storytelling in South Africa',
        caption: item?.title || 'South African Cultural Heritage',
        character: 'Elder Narrator',
        bgGradient: 'linear-gradient(135deg, #2d1810, #7a2e0e)',
      },
    ];
  }, [item, currentParagraphs]);

  const totalVideoSec = item?.videoDemonstration?.durationSec || scenes.length * 25;

  // ------------------------------------------------------------- Audio Engine
  const startAudio = () => {
    playClick();
    setIsPlayingAudio(true);

    if (typeof window !== 'undefined' && 'speechSynthesis' in window && allSentences.length > 0) {
      window.speechSynthesis.cancel();
      const currentText = allSentences.slice(Math.max(0, activeSentenceIdx)).join(' ');
      const utterance = new SpeechSynthesisUtterance(currentText);
      utterance.rate = audioSpeed;
      utterance.pitch = narratorVoice === 'jobe' ? 0.8 : narratorVoice === 'gogo' ? 1.05 : 0.95;

      utterance.onboundary = (e) => {
        if (e.name === 'sentence') {
          setActiveSentenceIdx((prev) => Math.min(allSentences.length - 1, prev + 1));
        }
      };

      utterance.onend = () => {
        setIsPlayingAudio(false);
        setActiveSentenceIdx(allSentences.length - 1);
        toast('Audio narration complete!', '🎧');
        award(15, 'Completed audio listening');
      };

      speechRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    }

    // Progress timer
    window.clearInterval(audioTimerRef.current);
    audioTimerRef.current = window.setInterval(() => {
      setAudioProgressSec((prev) => {
        if (prev >= totalAudioSec) {
          stopAudio();
          return totalAudioSec;
        }
        return prev + 1;
      });
    }, 1000 / audioSpeed);
  };

  const stopAudio = () => {
    setIsPlayingAudio(false);
    window.clearInterval(audioTimerRef.current);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const togglePlayAudio = () => {
    if (isPlayingAudio) stopAudio();
    else startAudio();
  };

  const seekAudio = (sec: number) => {
    setAudioProgressSec(sec);
    const ratio = sec / totalAudioSec;
    const sIdx = Math.floor(ratio * allSentences.length);
    setActiveSentenceIdx(sIdx);
    if (isPlayingAudio) {
      stopAudio();
      startAudio();
    }
  };

  // ------------------------------------------------------------- Video Engine
  const startVideo = () => {
    playClick();
    setIsPlayingVideo(true);

    window.clearInterval(videoTimerRef.current);
    videoTimerRef.current = window.setInterval(() => {
      setVideoProgressSec((prev) => {
        const next = prev + 1;
        if (next >= totalVideoSec) {
          stopVideo();
          toast('Video dramatization complete!', '🎬');
          award(20, 'Completed video demonstration');
          return totalVideoSec;
        }

        // Calculate active scene
        const sIdx = scenes.findIndex((s, i) => {
          const nextScene = scenes[i + 1];
          const sTime = s.time ?? 0;
          const nextTime = nextScene?.time ?? totalVideoSec;
          return next >= sTime && (!nextScene || next < nextTime);
        });
        if (sIdx >= 0) setActiveSceneIdx(sIdx);

        return next;
      });
    }, 1000 / videoSpeed);
  };

  const stopVideo = () => {
    setIsPlayingVideo(false);
    window.clearInterval(videoTimerRef.current);
  };

  const togglePlayVideo = () => {
    if (isPlayingVideo) stopVideo();
    else startVideo();
  };

  const seekVideo = (sec: number) => {
    setVideoProgressSec(sec);
    const sIdx = scenes.findIndex((s, i) => {
      const nextScene = scenes[i + 1];
      const sTime = s.time ?? 0;
      const nextTime = nextScene?.time ?? totalVideoSec;
      return sec >= sTime && (!nextScene || sec < nextTime);
    });
    if (sIdx >= 0) setActiveSceneIdx(sIdx);
  };

  // ------------------------------------------------------------- Share to Feed
  const handleShareToFeed = () => {
    if (!item || !profile) return;
    playClick();
    void savePost({
      id: `post-media-${Date.now()}`,
      author: {
        name: profile.name,
        handle: profile.handle || `@${profile.name.toLowerCase().replace(/\s+/g, '_')}`,
        clan: profile.clan,
        avatarEmoji: item.emoji || '📖',
      },
      text: `Just explored "${item.title}" (${item.category || 'Cultural Heritage'}) in ${mode === 'read' ? '📖 Reading' : mode === 'listen' ? '🎧 Audio Narration' : '📹 Video Dramatization'} Mode! Highly recommend learning our South African oral heritage. ✨🇿🇦`,
      createdAt: new Date().toISOString(),
      category: item.category === 'game' ? 'games' : item.category === 'intsomi' || item.category === 'fairytale' ? 'stories' : 'literature',
      attachedItemId: item.id,
      attachedItemTitle: item.title,
      attachedItemKind: item.category === 'game' ? 'game' : item.category === 'poem' ? 'poem' : 'story',
      attachedItemExcerpt: item.moral || item.subtitle || `Interactive ${mode.toUpperCase()} experience on DigiHeritage`,
      reactions: { respect: 2, beads: 1, love: 1, fire: 1 },
      userReactions: ['respect'],
      comments: [],
      shares: 0,
    });
    toast(`"${item.title}" shared to The Kraal feed!`, '🚀');
  };

  if (!isOpen || !item) return null;

  const currentScene = scenes[activeSceneIdx] || scenes[0];

  const themeStyles = {
    sepia: { background: '#fbf0d9', color: '#433422', border: '1px solid #e7d8ba' },
    paper: { background: '#ffffff', color: '#1a1a1a', border: '1px solid #ced0d4' },
    night: { background: '#1c1e21', color: '#e4e6eb', border: '1px solid #3a3b3c' },
    sand: { background: '#f7ede2', color: '#2b1d0c', border: '1px solid #ebd4bc' },
  }[theme];

  return (
    <div className="fb-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className={`fb-modal-card ${isFullscreen ? 'fullscreen-mode' : ''}`}
        style={{
          maxWidth: isFullscreen ? '100vw' : 880,
          width: isFullscreen ? '100vw' : '95vw',
          maxHeight: isFullscreen ? '100vh' : '92vh',
          height: isFullscreen ? '100vh' : 'auto',
          borderRadius: isFullscreen ? 0 : 12,
          padding: 0,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: mode === 'video' ? '#0a0a0a' : '#ffffff',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ========================================================= TOPBAR */}
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 18px',
            borderBottom: '1px solid var(--fb-border)',
            background: mode === 'video' ? '#18191a' : '#ffffff',
            color: mode === 'video' ? '#ffffff' : 'var(--fb-text)',
            zIndex: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <span style={{ fontSize: '1.8rem' }}>{item.emoji || '📖'}</span>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <b style={{ fontSize: '1.15rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {item.title}
                </b>
                {item.nativeTitle && (
                  <span className="small muted" style={{ fontStyle: 'italic' }}>
                    ({item.nativeTitle})
                  </span>
                )}
                <span
                  className="chip small"
                  style={{
                    background: item.category === 'intsomi' ? '#fce7f3' : item.category === 'game' ? '#f3e8ff' : '#e0e7ff',
                    color: item.category === 'intsomi' ? '#9d174d' : item.category === 'game' ? '#6b21a8' : '#1e40af',
                    fontWeight: 700,
                    fontSize: '0.75rem',
                    padding: '2px 8px',
                  }}
                >
                  {item.category?.toUpperCase() || 'HERITAGE'}
                </span>
              </div>
              <span className="small muted" style={{ fontSize: '0.82rem' }}>
                {item.origin || item.culture || 'South African Cultural Treasure'} {item.year ? `· ${item.year}` : ''}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              className="fb-circle-btn"
              onClick={handleShareToFeed}
              title="Share this work to Kraal News Feed"
              style={{ width: 36, height: 36 }}
            >
              🚀
            </button>
            <button
              className="fb-circle-btn"
              onClick={onClose}
              title="Close viewer"
              style={{ width: 36, height: 36, fontSize: '1.2rem' }}
            >
              ✕
            </button>
          </div>
        </header>

        {/* ========================================================= 3-MODE SELECTOR TABS */}
        <nav
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            padding: '10px 16px',
            background: mode === 'video' ? '#121212' : '#f0f2f5',
            borderBottom: '1px solid var(--fb-border)',
          }}
        >
          <button
            className={`fb-nav-tab ${mode === 'read' ? 'active' : ''}`}
            onClick={() => {
              playClick();
              setMode('read');
            }}
            style={{
              padding: '8px 20px',
              height: 40,
              borderRadius: 20,
              background: mode === 'read' ? 'var(--fb-primary)' : mode === 'video' ? '#242526' : '#ffffff',
              color: mode === 'read' ? '#ffffff' : mode === 'video' ? '#e4e6eb' : 'var(--fb-text)',
              border: '1px solid var(--fb-border)',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <span>📖</span>
            <span>Read Text</span>
          </button>

          <button
            className={`fb-nav-tab ${mode === 'listen' ? 'active' : ''}`}
            onClick={() => {
              playClick();
              setMode('listen');
            }}
            style={{
              padding: '8px 20px',
              height: 40,
              borderRadius: 20,
              background: mode === 'listen' ? 'var(--fb-primary)' : mode === 'video' ? '#242526' : '#ffffff',
              color: mode === 'listen' ? '#ffffff' : mode === 'video' ? '#e4e6eb' : 'var(--fb-text)',
              border: '1px solid var(--fb-border)',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <span>🎧</span>
            <span>Listen (Audio)</span>
            {isPlayingAudio && <span className="freeze-dot" style={{ background: '#22c55e' }} />}
          </button>

          <button
            className={`fb-nav-tab ${mode === 'video' ? 'active' : ''}`}
            onClick={() => {
              playClick();
              setMode('video');
            }}
            style={{
              padding: '8px 20px',
              height: 40,
              borderRadius: 20,
              background: mode === 'video' ? '#b3261e' : '#ffffff',
              color: mode === 'video' ? '#ffffff' : 'var(--fb-text)',
              border: '1px solid var(--fb-border)',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <span>📹</span>
            <span>Watch (Video)</span>
            {isPlayingVideo && <span className="freeze-dot" style={{ background: '#ef4444' }} />}
          </button>
        </nav>

        {/* ========================================================= MAIN BODY VIEWER */}
        <div style={{ flex: 1, overflowY: 'auto', padding: mode === 'video' ? 0 : '16px 20px', display: 'flex', flexDirection: 'column' }}>
          
          {/* ======================================================= MODE 1: READ */}
          {mode === 'read' && (
            <div style={{ maxWidth: 740, width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Reader Settings Bar */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 14px',
                  background: '#f8f9fa',
                  borderRadius: 8,
                  border: '1px solid var(--fb-border)',
                  flexWrap: 'wrap',
                  gap: 8,
                }}
              >
                {/* Chapter selector if present */}
                {item.chapters && item.chapters.length > 1 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span className="small muted">Chapter:</span>
                    <select
                      value={activeChapterIdx}
                      onChange={(e) => setActiveChapterIdx(Number(e.target.value))}
                      style={{ padding: '4px 8px', borderRadius: 6, fontSize: '0.85rem' }}
                    >
                      {item.chapters.map((ch, idx) => (
                        <option key={ch.id} value={idx}>
                          {idx + 1}. {ch.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Font size and Theme toggles */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginLeft: 'auto' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <button
                      className="btn small"
                      onClick={() => setFontSize((s) => Math.max(14, s - 2))}
                      title="Decrease font size"
                      style={{ padding: '2px 8px', height: 28 }}
                    >
                      A-
                    </button>
                    <span className="small muted" style={{ minWidth: 28, textAlign: 'center' }}>{fontSize}px</span>
                    <button
                      className="btn small"
                      onClick={() => setFontSize((s) => Math.min(26, s + 2))}
                      title="Increase font size"
                      style={{ padding: '2px 8px', height: 28 }}
                    >
                      A+
                    </button>
                  </div>

                  <button
                    className="btn small"
                    onClick={() => setFontFace((f) => (f === 'serif' ? 'sans' : 'serif'))}
                    style={{ padding: '2px 10px', height: 28 }}
                  >
                    {fontFace === 'serif' ? 'Serif' : 'Sans'}
                  </button>

                  <div style={{ display: 'flex', gap: 4 }}>
                    {(['sepia', 'paper', 'night', 'sand'] as ReaderTheme[]).map((t) => (
                      <button
                        key={t}
                        onClick={() => setTheme(t)}
                        title={`Switch to ${t} theme`}
                        style={{
                          width: 22,
                          height: 22,
                          borderRadius: '50%',
                          border: theme === t ? '2px solid var(--fb-primary)' : '1px solid #ccc',
                          background: t === 'sepia' ? '#fbf0d9' : t === 'paper' ? '#fff' : t === 'night' ? '#1c1e21' : '#f7ede2',
                          cursor: 'pointer',
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Story / Book Text Container */}
              <article
                style={{
                  ...themeStyles,
                  borderRadius: 10,
                  padding: '24px 28px',
                  lineHeight: 1.8,
                  fontSize,
                  fontFamily: fontFace === 'serif' ? 'Georgia, Cambria, serif' : 'system-ui, -apple-system, sans-serif',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
                }}
              >
                {item.chapters && item.chapters[activeChapterIdx]?.subtitle && (
                  <h3 style={{ margin: '0 0 16px', color: 'var(--fb-primary)', fontSize: fontSize * 1.15 }}>
                    {item.chapters[activeChapterIdx].subtitle}
                  </h3>
                )}

                {currentParagraphs.map((para, pIdx) => {
                  // Render paragraph with clickable [[word|lang|meaning]] chips
                  const parts: React.ReactNode[] = [];
                  const re = /\[\[([^|\]]+)\|([^|\]]+)\|([^\]]+)\]\]/g;
                  let last = 0;
                  let m: RegExpExecArray | null;

                  while ((m = re.exec(para))) {
                    parts.push(para.slice(last, m.index));
                    const [, word, lang, meaning] = m;
                    parts.push(
                      <button
                        key={m.index}
                        onClick={() => setSelectedWord({ word, note: `${meaning} (${lang})` })}
                        style={{
                          background: '#fef3c7',
                          color: '#92400e',
                          border: 'none',
                          borderRadius: 4,
                          padding: '1px 6px',
                          cursor: 'pointer',
                          fontWeight: 700,
                          fontSize: '0.9em',
                          margin: '0 2px',
                        }}
                        title={`Click to learn meaning of "${word}"`}
                      >
                        {word} 💡
                      </button>
                    );
                    last = m.index + m[0].length;
                  }
                  parts.push(para.slice(last));

                  return (
                    <p
                      key={pIdx}
                      style={{
                        marginBottom: 16,
                        whiteSpace: para.includes('\n') ? 'pre-line' : 'normal',
                      }}
                    >
                      {parts}
                    </p>
                  );
                })}

                {/* Moral or Cultural Rule box */}
                {item.moral && (
                  <div
                    style={{
                      background: 'rgba(158, 61, 27, 0.08)',
                      borderLeft: '4px solid var(--fb-primary)',
                      padding: '12px 16px',
                      borderRadius: '0 8px 8px 0',
                      marginTop: 24,
                    }}
                  >
                    <b style={{ color: 'var(--fb-primary)', display: 'block', marginBottom: 4 }}>
                      🌟 Cultural Moral / Isifundo Sentlalo:
                    </b>
                    <span style={{ fontStyle: 'italic' }}>{item.moral}</span>
                  </div>
                )}
              </article>

              {/* Vocab tooltip modal if clicked */}
              {selectedWord && (
                <div
                  style={{
                    background: '#1f2937',
                    color: '#fff',
                    borderRadius: 8,
                    padding: '10px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <b>{selectedWord.word}</b>: <span>{selectedWord.note}</span>
                  </div>
                  <button
                    onClick={() => setSelectedWord(null)}
                    style={{ background: 'transparent', border: 0, color: '#fff', cursor: 'pointer', fontSize: '1rem' }}
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* Interactive Quiz Section if available */}
              {item.questions && item.questions.length > 0 && (
                <div className="fb-card" style={{ marginTop: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                    <b style={{ fontSize: '1.05rem', color: 'var(--fb-text)' }}>
                      🧠 Story Comprehension Challenge ({quizIdx + 1}/{item.questions.length})
                    </b>
                    <span className="chip small" style={{ background: '#fef3c7', color: '#92400e', fontWeight: 700 }}>
                      +25 XP
                    </span>
                  </div>

                  {!quizCompleted ? (
                    <div>
                      <p style={{ fontWeight: 600, fontSize: '0.95rem', marginBottom: 12 }}>
                        {item.questions[quizIdx].q}
                      </p>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {item.questions[quizIdx].options.map((opt, oIdx) => {
                          const isChosen = pickedOption === oIdx;
                          const isCorrect = oIdx === item.questions![quizIdx].answer;
                          let bg = '#f0f2f5';
                          if (pickedOption !== null) {
                            if (isCorrect) bg = '#dcfce7';
                            else if (isChosen) bg = '#fee2e2';
                          }
                          return (
                            <button
                              key={oIdx}
                              onClick={() => {
                                if (pickedOption !== null) return;
                                playClick();
                                setPickedOption(oIdx);
                                if (isCorrect) {
                                  playFanfare();
                                  setQuizScore((s) => s + 1);
                                }
                              }}
                              style={{
                                textAlign: 'left',
                                padding: '10px 14px',
                                borderRadius: 8,
                                border: '1px solid var(--fb-border)',
                                background: bg,
                                cursor: pickedOption !== null ? 'default' : 'pointer',
                                fontWeight: 500,
                              }}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>

                      {pickedOption !== null && (
                        <div style={{ marginTop: 12, textAlign: 'right' }}>
                          <button
                            className="btn primary"
                            onClick={() => {
                              playClick();
                              if (quizIdx + 1 < item.questions!.length) {
                                setQuizIdx((i) => i + 1);
                                setPickedOption(null);
                              } else {
                                setQuizCompleted(true);
                                award(30, 'Completed folklore quiz');
                                toast('Knowledge challenge complete! +30 XP', '🎉');
                              }
                            }}
                          >
                            {quizIdx + 1 < item.questions.length ? 'Next Question →' : 'See Results'}
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={{ textAlign: 'center', padding: '16px 0' }}>
                      <span style={{ fontSize: '2.5rem' }}>🎉</span>
                      <h4 style={{ margin: '8px 0 4px' }}>
                        Well done! You scored {quizScore} out of {item.questions.length}!
                      </h4>
                      <p className="small muted" style={{ marginBottom: 12 }}>
                        You honored the oral wisdom of this tale.
                      </p>
                      <button
                        className="btn"
                        onClick={() => {
                          setQuizIdx(0);
                          setPickedOption(null);
                          setQuizScore(0);
                          setQuizCompleted(false);
                        }}
                      >
                        Try Again ↺
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ======================================================= MODE 2: LISTEN */}
          {mode === 'listen' && (
            <div style={{ maxWidth: 680, width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
              {/* Audio Player Card */}
              <div
                style={{
                  background: 'linear-gradient(135deg, #2b1d0c, #7a2e0e)',
                  color: '#ffffff',
                  borderRadius: 14,
                  padding: '24px 28px',
                  boxShadow: '0 4px 14px rgba(0,0,0,0.2)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 18,
                }}
              >
                {/* Visualizer header */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: '50%',
                        background: 'rgba(255,255,255,0.15)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.8rem',
                      }}
                    >
                      {narratorVoice === 'gogo' ? '👵🏿' : narratorVoice === 'jobe' ? '👴🏿' : '🪕'}
                    </div>
                    <div>
                      <b style={{ fontSize: '1.1rem', display: 'block' }}>
                        {narratorVoice === 'gogo' ? 'Gogo Nomsa Khumalo' : narratorVoice === 'jobe' ? 'Elder Baba Jobe' : 'Basotho Praise Griot'}
                      </b>
                      <span style={{ fontSize: '0.82rem', opacity: 0.8 }}>
                        Oral Clan Storyteller · {item.culture || 'Southern Africa'}
                      </span>
                    </div>
                  </div>

                  {/* Animated sound bars */}
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 28 }}>
                    {[12, 24, 16, 28, 20, 14, 26, 18].map((h, i) => (
                      <div
                        key={i}
                        style={{
                          width: 4,
                          height: isPlayingAudio ? `${h}px` : '4px',
                          background: '#fef08a',
                          borderRadius: 2,
                          transition: 'height 0.2s ease',
                        }}
                      />
                    ))}
                  </div>
                </div>

                {/* Scrubber & Time */}
                <div>
                  <input
                    type="range"
                    min={0}
                    max={totalAudioSec}
                    value={audioProgressSec}
                    onChange={(e) => seekAudio(Number(e.target.value))}
                    style={{ width: '100%', accentColor: '#fef08a', cursor: 'pointer' }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', opacity: 0.8, marginTop: 4 }}>
                    <span>
                      {Math.floor(audioProgressSec / 60)}:{(audioProgressSec % 60).toString().padStart(2, '0')}
                    </span>
                    <span>
                      {Math.floor(totalAudioSec / 60)}:{(totalAudioSec % 60).toString().padStart(2, '0')}
                    </span>
                  </div>
                </div>

                {/* Controls Bar */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
                  <button
                    onClick={() => seekAudio(Math.max(0, audioProgressSec - 10))}
                    style={{ background: 'transparent', border: 0, color: '#fff', fontSize: '1.2rem', cursor: 'pointer' }}
                    title="Rewind 10 seconds"
                  >
                    ↺ 10s
                  </button>

                  <button
                    onClick={togglePlayAudio}
                    style={{
                      width: 58,
                      height: 58,
                      borderRadius: '50%',
                      background: '#fef08a',
                      color: '#050505',
                      border: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.6rem',
                      cursor: 'pointer',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                    }}
                    title={isPlayingAudio ? 'Pause Narration' : 'Play Oral Narration'}
                  >
                    {isPlayingAudio ? '⏸' : '▶'}
                  </button>

                  <button
                    onClick={() => seekAudio(Math.min(totalAudioSec, audioProgressSec + 10))}
                    style={{ background: 'transparent', border: 0, color: '#fff', fontSize: '1.2rem', cursor: 'pointer' }}
                    title="Forward 10 seconds"
                  >
                    ↻ 10s
                  </button>

                  <button
                    onClick={() => setAudioSpeed((s) => (s === 1.0 ? 1.25 : s === 1.25 ? 1.5 : s === 1.5 ? 0.8 : 1.0))}
                    style={{
                      background: 'rgba(255,255,255,0.2)',
                      border: 0,
                      color: '#fff',
                      borderRadius: 14,
                      padding: '4px 10px',
                      fontSize: '0.82rem',
                      cursor: 'pointer',
                      fontWeight: 700,
                    }}
                    title="Playback speed"
                  >
                    {audioSpeed}x
                  </button>
                </div>
              </div>

              {/* Storyteller Voice & Ambience Settings */}
              <div className="fb-card" style={{ padding: '16px 20px' }}>
                <b style={{ fontSize: '0.95rem', color: 'var(--fb-text)', display: 'block', marginBottom: 12 }}>
                  🎙️ Choose Voice & Fireside Ambience
                </b>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginBottom: 14 }}>
                  {[
                    { id: 'gogo', label: '👵🏿 Gogo Nomsa', desc: 'Warm maternal fireside voice' },
                    { id: 'jobe', label: '👴🏿 Baba Jobe', desc: 'Resonant elder baritone' },
                    { id: 'griot', label: '🪕 Basotho Griot', desc: 'Rhythmic praise cadence' },
                  ].map((v) => (
                    <button
                      key={v.id}
                      onClick={() => {
                        playClick();
                        setNarratorVoice(v.id as never);
                      }}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 8,
                        border: narratorVoice === v.id ? '2px solid var(--fb-primary)' : '1px solid var(--fb-border)',
                        background: narratorVoice === v.id ? '#fdf2e9' : '#ffffff',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <b style={{ display: 'block', fontSize: '0.9rem', color: narratorVoice === v.id ? 'var(--fb-primary)' : 'inherit' }}>
                        {v.label}
                      </b>
                      <span className="small muted" style={{ fontSize: '0.78rem' }}>{v.desc}</span>
                    </button>
                  ))}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span className="small muted" style={{ fontWeight: 600 }}>Ambience:</span>
                  {[
                    { id: 'fire', label: '🪵 Crackling Fire' },
                    { id: 'drums', label: '🪘 Subtle Drums' },
                    { id: 'nature', label: '🌾 Night Savannah' },
                    { id: 'none', label: '🔇 Voice Only' },
                  ].map((amb) => (
                    <button
                      key={amb.id}
                      onClick={() => {
                        playClick();
                        setAmbientSound(amb.id as never);
                      }}
                      className="chip small"
                      style={{
                        background: ambientSound === amb.id ? 'var(--fb-primary)' : '#e4e6eb',
                        color: ambientSound === amb.id ? '#fff' : '#050505',
                        fontWeight: 600,
                      }}
                    >
                      {amb.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Karaoke Transcript Highlighting */}
              <div
                className="fb-card"
                style={{
                  padding: '18px 22px',
                  maxHeight: 280,
                  overflowY: 'auto',
                  lineHeight: 1.8,
                  fontSize: '1.05rem',
                }}
              >
                <b className="small muted block" style={{ marginBottom: 10 }}>
                  📜 Spoken Oral Transcript (Live Highlighting):
                </b>
                {allSentences.map((s, idx) => {
                  const isActive = idx === activeSentenceIdx;
                  return (
                    <span
                      key={idx}
                      style={{
                        background: isActive ? '#fef08a' : 'transparent',
                        color: isActive ? '#854d0e' : 'inherit',
                        padding: isActive ? '2px 4px' : 0,
                        borderRadius: 4,
                        transition: 'background 0.2s ease',
                        cursor: 'pointer',
                      }}
                      onClick={() => seekAudio((idx / allSentences.length) * totalAudioSec)}
                      title="Jump to this sentence"
                    >
                      {s}{' '}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* ======================================================= MODE 3: VIDEO */}
          {mode === 'video' && (
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                background: '#000000',
                position: 'relative',
              }}
            >
              {/* 16:9 Video Canvas Screen */}
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  aspectRatio: '16 / 9',
                  maxHeight: isFullscreen ? 'calc(100vh - 80px)' : '480px',
                  background: currentScene.bgGradient || 'linear-gradient(135deg, #1c1917, #78350f)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  padding: '24px',
                  boxSizing: 'border-box',
                  overflow: 'hidden',
                }}
              >
                {/* Floating Story/Game Scene Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', zIndex: 2 }}>
                  <div>
                    <span className="badge" style={{ background: 'rgba(0,0,0,0.6)', color: '#fef08a', border: '1px solid #fef08a', fontSize: '0.8rem' }}>
                      {currentScene.title}
                    </span>
                    <h3 style={{ color: '#ffffff', margin: '6px 0 0', textShadow: '0 2px 6px rgba(0,0,0,0.8)' }}>
                      {item.title}
                    </h3>
                  </div>

                  <span className="chip small" style={{ background: 'rgba(0,0,0,0.6)', color: '#fff' }}>
                    Scene {activeSceneIdx + 1} of {scenes.length}
                  </span>
                </div>

                {/* Animated Character Stage & Dialogue Bubble */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 2, margin: 'auto 0' }}>
                  {/* Character speech bubble */}
                  <div
                    style={{
                      background: 'rgba(255, 255, 255, 0.95)',
                      color: '#050505',
                      padding: '12px 18px',
                      borderRadius: 16,
                      maxWidth: '80%',
                      boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
                      marginBottom: 16,
                      animation: 'pop 0.25s ease',
                      position: 'relative',
                    }}
                  >
                    <b style={{ color: 'var(--fb-primary)', fontSize: '0.85rem', display: 'block', marginBottom: 2 }}>
                      {currentScene.character || 'Elder Storyteller'}
                    </b>
                    <span style={{ fontSize: '1rem', lineHeight: 1.5 }}>
                      "{currentScene.caption}"
                    </span>
                  </div>

                  {/* Animated Stage Silhouettes */}
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: 32 }}>
                    <div style={{ fontSize: '3.5rem', filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.6))', animation: isPlayingVideo ? 'bounce 2s infinite ease-in-out' : 'none' }}>
                      {item.category === 'game' ? '🏃🏿' : '🦁'}
                    </div>
                    <div style={{ fontSize: '2.5rem', filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.6))' }}>
                      {item.category === 'game' ? '🎯' : '🔥'}
                    </div>
                    <div style={{ fontSize: '3.2rem', filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.6))', animation: isPlayingVideo ? 'bounce 2.2s infinite ease-in-out' : 'none' }}>
                      {item.category === 'game' ? '🏃🏾' : '🐇'}
                    </div>
                  </div>
                </div>

                {/* Subtitles Overlay Bar */}
                {showSubtitles && (
                  <div
                    style={{
                      background: 'rgba(0, 0, 0, 0.75)',
                      color: '#ffffff',
                      padding: '6px 14px',
                      borderRadius: 6,
                      textAlign: 'center',
                      fontSize: '0.92rem',
                      zIndex: 2,
                      maxWidth: '90%',
                      margin: '0 auto',
                    }}
                  >
                    {currentScene.caption}
                  </div>
                )}
              </div>

              {/* Video Bottom Player Controls Bar */}
              <div
                style={{
                  background: '#18191a',
                  padding: '12px 18px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                {/* Scrubber bar */}
                <input
                  type="range"
                  min={0}
                  max={totalVideoSec}
                  value={videoProgressSec}
                  onChange={(e) => seekVideo(Number(e.target.value))}
                  style={{ width: '100%', accentColor: '#ef4444', cursor: 'pointer' }}
                />

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#ffffff' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <button
                      onClick={togglePlayVideo}
                      style={{
                        background: '#ef4444',
                        border: 0,
                        color: '#fff',
                        width: 36,
                        height: 36,
                        borderRadius: '50%',
                        fontSize: '1.1rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                      title={isPlayingVideo ? 'Pause Video' : 'Play Video'}
                    >
                      {isPlayingVideo ? '⏸' : '▶'}
                    </button>

                    <button
                      onClick={() => seekVideo(Math.max(0, videoProgressSec - 10))}
                      style={{ background: 'transparent', border: 0, color: '#fff', cursor: 'pointer' }}
                      title="Rewind 10s"
                    >
                      ↺ 10s
                    </button>

                    <button
                      onClick={() => seekVideo(Math.min(totalVideoSec, videoProgressSec + 10))}
                      style={{ background: 'transparent', border: 0, color: '#fff', cursor: 'pointer' }}
                      title="Forward 10s"
                    >
                      ↻ 10s
                    </button>

                    <span style={{ fontSize: '0.82rem', opacity: 0.85 }}>
                      {Math.floor(videoProgressSec / 60)}:{(videoProgressSec % 60).toString().padStart(2, '0')} / {Math.floor(totalVideoSec / 60)}:{(totalVideoSec % 60).toString().padStart(2, '0')}
                    </span>
                  </div>

                  {/* Right tools */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button
                      className="chip small"
                      onClick={() => setShowSubtitles((s) => !s)}
                      style={{
                        background: showSubtitles ? '#ef4444' : 'rgba(255,255,255,0.2)',
                        color: '#fff',
                        fontWeight: 700,
                      }}
                      title="Toggle Closed Captions"
                    >
                      CC
                    </button>

                    <button
                      className="chip small"
                      onClick={() => setVideoSpeed((s) => (s === 1.0 ? 1.5 : s === 1.5 ? 2.0 : 1.0))}
                      style={{ background: 'rgba(255,255,255,0.2)', color: '#fff' }}
                      title="Playback Speed"
                    >
                      {videoSpeed}x
                    </button>

                    <button
                      onClick={() => setIsFullscreen((f) => !f)}
                      style={{ background: 'transparent', border: 0, color: '#fff', fontSize: '1.2rem', cursor: 'pointer' }}
                      title="Toggle Fullscreen"
                    >
                      {isFullscreen ? '⤦' : '⛶'}
                    </button>
                  </div>
                </div>

                {/* Chapter scene jump pills */}
                <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingTop: 4 }}>
                  {scenes.map((s, idx) => (
                    <button
                      key={idx}
                      onClick={() => seekVideo(s.time ?? 0)}
                      className="chip small"
                      style={{
                        background: activeSceneIdx === idx ? 'rgba(239, 68, 68, 0.4)' : 'rgba(255, 255, 255, 0.1)',
                        color: activeSceneIdx === idx ? '#f87171' : '#ffffff',
                        border: activeSceneIdx === idx ? '1px solid #ef4444' : '1px solid transparent',
                        fontSize: '0.75rem',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {s.title}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
