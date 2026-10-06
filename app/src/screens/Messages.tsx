import { useState } from 'react';
import { useApp } from '../state/store';
import { go, back } from '../router';

export default function Messages() {
  const { chatThreads, messages, sendDirectMessage } = useApp();
  const [selectedId, setSelectedId] = useState<string>(chatThreads[0]?.id || 'chat-gogo-nomsa');
  const [inputText, setInputText] = useState('');

  const activeThread = chatThreads.find((t) => t.id === selectedId) || chatThreads[0];
  const activeMessages = (activeThread && messages[activeThread.id]) || [];

  const handleSend = (text: string) => {
    if (!text.trim() || !activeThread) return;
    sendDirectMessage(activeThread.id, text.trim());
    setInputText('');
  };

  const praiseChips = [
    'Camagu! 🙌',
    'Halala! 👏',
    'Siyabonga! 🙏',
    'Shukran! ❤️',
    'Ahe! ☀️',
    'Pula! 🌧️',
  ];

  return (
    <div className="stack messages-screen">
      <div className="row between items-center">
        <div>
          <button className="link small" onClick={() => back('')}>← Back to Feed</button>
          <h2>🔥 Fireplace Chit-Chat (Inxoxo)</h2>
          <p className="muted small">Converse with cultural elders and custodians across South Africa.</p>
        </div>
      </div>

      <div className="chat-layout">
        {/* Thread Sidebar */}
        <div className="chat-threads-col card compact">
          <h4>Elders & Custodians</h4>
          <div className="threads-list">
            {chatThreads.map((t) => (
              <div
                key={t.id}
                className={`thread-item ${t.id === selectedId ? 'active' : ''}`}
                onClick={() => setSelectedId(t.id)}
                role="button"
              >
                <div className="thread-avatar-wrap">
                  <span className="thread-avatar">{t.participant.avatarEmoji}</span>
                  {t.participant.online && <span className="online-dot" />}
                </div>
                <div className="grow overflow-hidden">
                  <div className="row between">
                    <b className="thread-name">{t.participant.name}</b>
                    <span className="small muted">{t.participant.clan}</span>
                  </div>
                  <p className="thread-last-msg">{t.lastMessage}</p>
                </div>
                {t.unread > 0 && <span className="badge-dot">{t.unread}</span>}
              </div>
            ))}
          </div>
        </div>

        {/* Active Conversation */}
        <div className="chat-window card">
          {activeThread && (
            <>
              <div className="chat-win-head row between items-center">
                <div className="row gap-sm items-center">
                  <span className="big-emoji">{activeThread.participant.avatarEmoji}</span>
                  <div>
                    <h3>{activeThread.participant.name}</h3>
                    <p className="small muted">
                      {activeThread.participant.clan} · {activeThread.participant.role}
                      {activeThread.participant.online && <span className="online-text"> · Online</span>}
                    </p>
                  </div>
                </div>
                <button
                  className="btn small"
                  onClick={() => go(`explore/${activeThread.id.includes('nomsa') ? 'zulu' : activeThread.id.includes('sipho') ? 'all' : 'cape-malay'}`)}
                >
                  View Lore
                </button>
              </div>

              <div className="chat-messages-stream">
                {activeMessages.map((m) => (
                  <div key={m.id} className={`chat-bubble ${m.fromUser ? 'outgoing' : 'incoming'}`}>
                    <p>{m.text}</p>
                    {m.attachedItem && (
                      <div className="bubble-attached-card" onClick={() => go(`item/${m.attachedItem?.id}`)}>
                        <span>📁 {m.attachedItem.title}</span>
                      </div>
                    )}
                    <span className="chat-time">
                      {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))}
              </div>

              {/* Cultural Praise Chips */}
              <div className="chip-row chat-praise-strip">
                {praiseChips.map((chip) => (
                  <button key={chip} className="chip small" onClick={() => handleSend(chip)}>
                    {chip}
                  </button>
                ))}
              </div>

              {/* Message Composer */}
              <form
                className="chat-input-bar row gap-xs"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend(inputText);
                }}
              >
                <input
                  type="text"
                  placeholder={`Ask ${activeThread.participant.name} about recipes, games or folklore…`}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                />
                <button type="submit" className="btn primary">
                  Send
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
