import { useState, useEffect } from 'react';
import type { SocialStory } from '../types';
import { useApp } from '../state/store';
import { playFanfare } from '../lib/audio';

interface StoryViewerModalProps {
  stories: SocialStory[];
  initialIndex?: number;
  isOpen: boolean;
  onClose: () => void;
}

export default function StoryViewerModal({ stories, initialIndex = 0, isOpen, onClose }: StoryViewerModalProps) {
  const { sendDirectMessage, toast } = useApp();
  const [index, setIndex] = useState(initialIndex);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [replyText, setReplyText] = useState('');

  const story = stories[index];

  useEffect(() => {
    setIndex(initialIndex);
    setProgress(0);
  }, [initialIndex]);

  useEffect(() => {
    if (!isOpen || paused || !story) return;

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          if (index < stories.length - 1) {
            setIndex((i) => i + 1);
            return 0;
          } else {
            onClose();
            return 100;
          }
        }
        return prev + 2;
      });
    }, 100);

    return () => clearInterval(interval);
  }, [isOpen, paused, index, stories.length, story, onClose]);

  if (!isOpen || !story) return null;

  const handleNext = () => {
    if (index < stories.length - 1) {
      setIndex((i) => i + 1);
      setProgress(0);
    } else {
      onClose();
    }
  };

  const handlePrev = () => {
    if (index > 0) {
      setIndex((i) => i - 1);
      setProgress(0);
    }
  };

  const handleReaction = (emoji: string) => {
    playFanfare();
    toast(`Sent ${emoji} to ${story.author.name}!`, emoji);
    sendDirectMessage(`chat-${story.author.handle.replace('@', '')}`, `Sent ${emoji} in response to your story moment!`);
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    sendDirectMessage(`chat-${story.author.handle.replace('@', '')}`, replyText.trim());
    toast(`Sent reply to ${story.author.name}`, '💬');
    setReplyText('');
  };

  return (
    <div className="modal-backdrop story-viewer-backdrop" onClick={onClose}>
      <div
        className="story-viewer-card"
        style={{ background: story.backgroundGradient || 'linear-gradient(135deg, #1e3a8a, #3b82f6)' }}
        onClick={(e) => e.stopPropagation()}
        onMouseDown={() => setPaused(true)}
        onMouseUp={() => setPaused(false)}
        onTouchStart={() => setPaused(true)}
        onTouchEnd={() => setPaused(false)}
      >
        {/* Progress Bars */}
        <div className="story-progress-strip">
          {stories.map((s, i) => (
            <div key={s.id} className="story-bar-track">
              <div
                className="story-bar-fill"
                style={{
                  width: i < index ? '100%' : i === index ? `${progress}%` : '0%',
                }}
              />
            </div>
          ))}
        </div>

        {/* Story Header */}
        <div className="story-header row between">
          <div className="row gap-sm items-center">
            <span className="story-avatar">{story.author.avatarEmoji}</span>
            <div>
              <b className="story-author-name">{story.author.name}</b>
              {story.author.clan && <span className="story-clan">{story.author.clan}</span>}
            </div>
          </div>
          <button className="icon-btn story-close-btn" onClick={onClose} aria-label="Close story">
            ✕
          </button>
        </div>

        {/* Story Body */}
        <div className="story-body">
          <p className="story-caption">{story.caption}</p>
          {story.audioNote && (
            <div className="story-audio-tag">
              <span>🎙️ Voice recitation ({story.audioNote.durationSec}s)</span>
            </div>
          )}
        </div>

        {/* Tap navigation hot-spots */}
        <div className="story-nav-prev" onClick={handlePrev} title="Previous story" />
        <div className="story-nav-next" onClick={handleNext} title="Next story" />

        {/* Reaction and Reply Bar */}
        <div className="story-footer stack-xs" onClick={(e) => e.stopPropagation()}>
          <div className="story-reactions-row">
            <button className="story-reaction-btn" onClick={() => handleReaction('👏')}>👏</button>
            <button className="story-reaction-btn" onClick={() => handleReaction('💎')}>💎</button>
            <button className="story-reaction-btn" onClick={() => handleReaction('❤️')}>❤️</button>
            <button className="story-reaction-btn" onClick={() => handleReaction('🔥')}>🔥</button>
          </div>

          <form onSubmit={handleSendReply} className="story-reply-form row gap-xs">
            <input
              type="text"
              placeholder={`Reply to ${story.author.name}…`}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              onFocus={() => setPaused(true)}
              onBlur={() => setPaused(false)}
            />
            <button type="submit" className="btn small primary">Send</button>
          </form>
        </div>
      </div>
    </div>
  );
}
