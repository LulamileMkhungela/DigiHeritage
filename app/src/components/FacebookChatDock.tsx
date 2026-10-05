import { useState, useRef, useEffect } from 'react';
import { useApp } from '../state/store';
import type { DirectMessage } from '../types';

export interface ChatDockTarget {
  name: string;
  clan?: string;
  avatar: string;
  handle: string;
}

interface Props {
  target: ChatDockTarget | null;
  onClose: () => void;
}

export default function FacebookChatDock({ target, onClose }: Props) {
  const { profile, chatThreads, messages, sendDirectMessage } = useApp();
  const [inputText, setInputText] = useState('');
  const [isMinimized, setIsMinimized] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  if (!target || !profile) return null;

  // Find or determine thread
  const thread = chatThreads.find(
    (t) => t.participant.handle === target.handle || t.participant.name === target.name
  );
  const threadId = thread ? thread.id : `chat-${target.handle.replace('@', '')}`;
  const threadMessages: DirectMessage[] = messages[threadId] || [
    {
      id: `seed-msg-${target.handle}`,
      threadId,
      fromUser: false,
      text: `Sawubona ${profile.name}! How can I assist you with customary knowledge, ceremonies, or folklore today?`,
      createdAt: new Date(Date.now() - 3600000).toISOString(),
    },
  ];

  useEffect(() => {
    if (!isMinimized) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [threadMessages, isMinimized]);

  const handleSend = () => {
    if (!inputText.trim()) return;
    sendDirectMessage(threadId, inputText.trim());
    setInputText('');
  };

  return (
    <div
      className={`fb-chat-dock ${isMinimized ? 'minimized' : ''}`}
      style={{
        position: 'fixed',
        bottom: 0,
        right: 80,
        width: 320,
        backgroundColor: '#ffffff',
        border: '1px solid #ced0d4',
        borderRadius: '8px 8px 0 0',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.2)',
        zIndex: 1050,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        transition: 'height 0.2s ease',
      }}
    >
      {/* Header */}
      <div
        className="fb-chat-dock-header row between items-center"
        style={{
          padding: '8px 12px',
          background: '#ffffff',
          borderBottom: isMinimized ? 'none' : '1px solid #e4e6eb',
          cursor: 'pointer',
        }}
        onClick={() => setIsMinimized(!isMinimized)}
      >
        <div className="row gap-xs items-center">
          <div style={{ position: 'relative' }}>
            <span style={{ fontSize: '1.3rem' }}>{target.avatar}</span>
            <span
              style={{
                position: 'absolute',
                bottom: 0,
                right: -2,
                width: 8,
                height: 8,
                backgroundColor: '#10b981',
                borderRadius: '50%',
                border: '2px solid #fff',
              }}
            />
          </div>
          <div>
            <b style={{ fontSize: '0.9rem', color: '#050505', display: 'block' }}>{target.name}</b>
            <span className="tiny muted">{target.clan || 'Elder / Custodian'} · Active</span>
          </div>
        </div>
        <div className="row gap-xs items-center">
          <button
            className="icon-btn small"
            onClick={(e) => {
              e.stopPropagation();
              setIsMinimized(!isMinimized);
            }}
            title={isMinimized ? 'Expand' : 'Minimize'}
            style={{ fontSize: '0.9rem', padding: '2px 6px', border: 'none', background: 'transparent' }}
          >
            {isMinimized ? '▲' : '—'}
          </button>
          <button
            className="icon-btn small"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            title="Close"
            style={{ fontSize: '1rem', padding: '2px 6px', border: 'none', background: 'transparent' }}
          >
            ✕
          </button>
        </div>
      </div>

      {/* Body & Messages */}
      {!isMinimized && (
        <>
          <div
            className="fb-chat-dock-messages"
            style={{
              padding: '12px',
              height: 260,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              backgroundColor: '#ffffff',
            }}
          >
            <div style={{ textAlign: 'center', margin: '8px 0' }}>
              <span style={{ fontSize: '2rem' }}>{target.avatar}</span>
              <p style={{ margin: '4px 0 0', fontWeight: 700, fontSize: '0.92rem' }}>{target.name}</p>
              <span className="tiny muted">{target.clan} · Fireplace Chit-Chat</span>
            </div>

            {threadMessages.map((msg, i) => {
              const isMine = msg.fromUser;
              return (
                <div
                  key={msg.id || i}
                  style={{
                    display: 'flex',
                    justifyContent: isMine ? 'flex-end' : 'flex-start',
                    alignItems: 'flex-end',
                    gap: 6,
                  }}
                >
                  {!isMine && <span style={{ fontSize: '1rem' }}>{target.avatar}</span>}
                  <div
                    style={{
                      maxWidth: '75%',
                      padding: '8px 12px',
                      borderRadius: isMine ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                      backgroundColor: isMine ? 'var(--fb-primary)' : '#f0f2f5',
                      color: isMine ? '#ffffff' : '#050505',
                      fontSize: '0.88rem',
                      lineHeight: 1.35,
                      wordBreak: 'break-word',
                    }}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Cultural Prompts */}
          <div
            style={{
              padding: '4px 8px',
              borderTop: '1px solid #f0f2f5',
              display: 'flex',
              gap: 4,
              overflowX: 'auto',
            }}
          >
            {['Sawubona! 🙏', 'How is the lobola done? 💍', 'Tell me a proverb ✨'].map((prompt) => (
              <button
                key={prompt}
                onClick={() => {
                  sendDirectMessage(threadId, prompt);
                }}
                style={{
                  fontSize: '0.75rem',
                  padding: '3px 8px',
                  borderRadius: 12,
                  border: '1px solid #e4e6eb',
                  background: '#f0f2f5',
                  whiteSpace: 'nowrap',
                  cursor: 'pointer',
                }}
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <div
            className="fb-chat-dock-input row items-center"
            style={{
              padding: '8px',
              borderTop: '1px solid #e4e6eb',
              background: '#ffffff',
              gap: 6,
            }}
          >
            <input
              type="text"
              placeholder="Aa"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSend();
              }}
              style={{
                flex: 1,
                padding: '8px 12px',
                borderRadius: 20,
                border: '1px solid #ced0d4',
                backgroundColor: '#f0f2f5',
                fontSize: '0.88rem',
                outline: 'none',
              }}
            />
            <button
              onClick={handleSend}
              disabled={!inputText.trim()}
              style={{
                border: 'none',
                background: 'transparent',
                color: inputText.trim() ? 'var(--fb-primary)' : '#bcc0c4',
                fontSize: '1.1rem',
                cursor: inputText.trim() ? 'pointer' : 'default',
                padding: '4px',
              }}
              title="Send"
            >
              ➤
            </button>
          </div>
        </>
      )}
    </div>
  );
}
