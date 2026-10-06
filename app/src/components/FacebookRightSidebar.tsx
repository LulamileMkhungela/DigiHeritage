import { useState } from 'react';
import { useApp } from '../state/store';
import { go } from '../router';
import { PROVERBS } from '../content/stories';
import { dayKey } from '../lib/ids';
import { QUEST_BEADS, canOpenChest, claimQuest, openChest, questStatus } from '../lib/engage';
import { dailyPrompt, monthTheme, upcoming } from '../lib/calendar';
import { playClick } from '../lib/audio';

export default function FacebookRightSidebar() {
  const { profile, progress, update, toast } = useApp();
  const [rsvps, setRsvps] = useState<Record<string, 'going' | 'interested' | null>>({});

  if (!profile) return null;

  const dayIndex = Math.floor(Date.now() / 86_400_000);
  const proverb = PROVERBS[dayIndex % PROVERBS.length];
  const quests = questStatus(progress);
  const chestReady = canOpenChest(progress);
  const chestOpened = progress.quests?.day === dayKey() && progress.quests.chest;
  const prompt = dailyPrompt();
  const theme = monthTheme();
  const nextDay = upcoming(dayKey(), 1)[0];

  const events = [
    {
      id: 'igf-2026',
      title: '18th National Indigenous Games Festival',
      date: 'Sept 24 - 28, 2026',
      location: 'Kings Park & Hoy Park, Durban',
      emoji: '🏆',
      goingCount: 284,
      interestedCount: 612,
    },
    {
      id: 'umgcagco-2026',
      title: 'Traditional Wedding Ceremony (Sithole & Khumalo)',
      date: 'Oct 17, 2026',
      location: 'Eshowe, KwaZulu-Natal',
      emoji: '💍',
      goingCount: 95,
      interestedCount: 210,
    },
    {
      id: 'motswako-indaba',
      title: 'Sol Plaatje Literature & Praise Poetry Indaba',
      date: 'Nov 02, 2026',
      location: 'Mahikeng Cultural Center',
      emoji: '📜',
      goingCount: 140,
      interestedCount: 320,
    },
  ];

  const handleToggleRsvp = (id: string, status: 'going' | 'interested') => {
    playClick();
    const current = rsvps[id];
    const nextStatus = current === status ? null : status;
    setRsvps((prev) => ({ ...prev, [id]: nextStatus }));
    if (nextStatus) {
      toast(`Marked ${nextStatus.toUpperCase()} for event! +10 XP`, '📅');
    }
  };

  const claim = (id: string) => {
    update((p) => claimQuest(p, id));
    toast(`+${QUEST_BEADS} beads`, '📿');
  };

  const chest = () => {
    let reward = { beads: 0, freeze: false };
    update((p) => {
      const r = openChest(p);
      reward = r.reward;
      return r.progress;
    });
    toast(`+${reward.beads} beads${reward.freeze ? ' and a streak freeze!' : ''}`, '🎁');
  };

  const onlineElders = [
    { name: 'Gogo Nomsa Khumalo', clan: 'Mntungwa', avatar: '👵🏿', handle: '@gogo_nomsa' },
    { name: 'Baba Sipho Sithole', clan: 'Jobe', avatar: '🧔🏿', handle: '@sipho_sithole' },
    { name: 'Prof. Kagiso Molefe', clan: 'Mmina Phuti', avatar: '👨🏾‍🏫', handle: '@kagiso_molefe' },
    { name: 'Fatima Adams', clan: 'Bo-Kaap', avatar: '🧕🏽', handle: '@tannie_fatima' },
    { name: 'Makhadzi Vho-Tshilidzi', clan: 'Vhadzimu', avatar: '🧕🏿', handle: '@makhadzi_venda' },
  ];

  return (
    <aside className="fb-sidebar-right" aria-label="Contacts & Widgets">
      {/* Daily Quests Card */}
      <section className="fb-card quests">
        <div className="row between items-center">
          <h3 style={{ margin: 0 }}>🎯 Daily quests</h3>
          <span className="small muted">Resets midnight</span>
        </div>
        <div className="quests-list stack-xs" style={{ margin: '8px 0' }}>
          {quests.map((q) => (
            <div key={q.id} className={`quest ${q.claimed ? 'claimed' : ''}`}>
              <span className="quest-emoji">{q.emoji}</span>
              <div className="grow">
                <button className="link quest-title" onClick={() => go(q.route)}>{q.title}</button>
                <div className="bar thin"><span style={{ width: `${(q.value / q.target) * 100}%` }} /></div>
                <span className="small muted">{q.value}/{q.target}</span>
              </div>
              {q.claimed ? (
                <span className="small">✓</span>
              ) : (
                <button className="btn small primary" disabled={!q.done} onClick={() => claim(q.id)}>
                  📿 {QUEST_BEADS}
                </button>
              )}
            </div>
          ))}
        </div>
        <button
          className={`btn chest ${chestReady ? 'primary' : ''}`}
          disabled={!chestReady}
          onClick={chest}
          style={{ width: '100%' }}
        >
          {chestOpened
            ? '🎁 Chest opened — come back tomorrow'
            : chestReady
            ? '🎁 Open your reward chest!'
            : '🎁 Complete all 3 quests to open the chest'}
        </button>
      </section>

      {/* Proverb of the Day Card */}
      <section className="fb-card card-proverb">
        <span className="eyebrow">✨ Proverb of the day</span>
        <blockquote className="proverb-quote">“{proverb.text}”</blockquote>
        <p className="proverb-literal small"><i>“{proverb.literal}”</i></p>
        <p className="proverb-meaning muted small">{proverb.meaning}</p>
      </section>

      {/* Heritage Day & Cultural Prompt Card */}
      <section className="fb-card card heritage-day" onClick={() => go('calendar')} role="button">
        <p className="eyebrow">{prompt.day ? `${prompt.day.emoji} Today: ${prompt.day.name}` : theme ? `${theme.emoji} ${theme.name}` : '🗓️ Today’s heritage prompt'}</p>
        <p>{prompt.text}</p>
        <div className="row between items-center">
          <button className="btn small primary" onClick={(e) => { e.stopPropagation(); go(prompt.action.route); }}>{prompt.action.label}</button>
          {nextDay && !prompt.day && <span className="small muted">Next: {nextDay.emoji} {nextDay.name} {nextDay.inDays === 0 ? 'today' : `in ${nextDay.inDays}d`}</span>}
        </div>
      </section>

      {/* Contacts (Elders & Knowledge Keepers) */}
      <section className="fb-card fb-contacts-card">
        <div className="row between items-center" style={{ marginBottom: 8 }}>
          <span className="fb-section-title">Contacts (Elders)</span>
          <span className="small text-btn" onClick={() => go('messages')} role="button" style={{ cursor: 'pointer', color: '#9e3d1b' }}>
            Messenger →
          </span>
        </div>
        <div className="fb-contacts-list stack-xs">
          {onlineElders.map((elder) => (
            <div
              key={elder.handle}
              className="fb-contact-item row items-center between"
              onClick={() => {
                window.dispatchEvent(new CustomEvent('open-chat-dock', { detail: elder }));
              }}
              role="button"
              style={{
                cursor: 'pointer',
                padding: '6px 8px',
                borderRadius: 8,
                transition: 'background 0.15s ease',
              }}
            >
              <div className="row items-center gap-xs">
                <div style={{ position: 'relative' }}>
                  <span style={{ fontSize: '1.4rem' }}>{elder.avatar}</span>
                  <span
                    style={{
                      position: 'absolute',
                      bottom: 0,
                      right: -2,
                      width: 9,
                      height: 9,
                      background: '#10b981',
                      borderRadius: '50%',
                      border: '2px solid #fff',
                    }}
                  />
                </div>
                <div>
                  <b className="small" style={{ display: 'block', color: '#1d1b1a' }}>
                    {elder.name}
                  </b>
                  <span className="tiny muted">{elder.clan}</span>
                </div>
              </div>
              <button
                className="icon-btn small"
                onClick={(e) => {
                  e.stopPropagation();
                  window.dispatchEvent(new CustomEvent('open-chat-dock', { detail: elder }));
                }}
                title="Send Message"
                style={{ fontSize: '0.85rem' }}
              >
                💬
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Cultural Events & Festivals (Facebook Events style) */}
      <section className="fb-card fb-events-card">
        <div className="row between items-center" style={{ marginBottom: 8 }}>
          <span className="fb-section-title">📅 Cultural Events & Festivals</span>
          <span className="small text-btn" onClick={() => go('calendar')} role="button" style={{ cursor: 'pointer', color: '#9e3d1b' }}>
            Calendar →
          </span>
        </div>
        <div className="stack-xs" style={{ gap: 8 }}>
          {events.map((evt) => (
            <div key={evt.id} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '8px 10px' }}>
              <div className="row gap-xs items-center" style={{ marginBottom: 4 }}>
                <span style={{ fontSize: '1.2rem' }}>{evt.emoji}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <b className="small" style={{ display: 'block', color: '#1d1b1a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {evt.title}
                  </b>
                  <span className="tiny muted block">{evt.date} · {evt.location}</span>
                </div>
              </div>
              <div className="row gap-xs" style={{ marginTop: 6 }}>
                <button
                  className={`btn small ${rsvps[evt.id] === 'going' ? 'primary' : ''}`}
                  onClick={() => handleToggleRsvp(evt.id, 'going')}
                  style={{ flex: 1, padding: '4px 6px', fontSize: '0.75rem' }}
                >
                  ✓ Going ({evt.goingCount + (rsvps[evt.id] === 'going' ? 1 : 0)})
                </button>
                <button
                  className={`btn small ${rsvps[evt.id] === 'interested' ? 'primary' : ''}`}
                  onClick={() => handleToggleRsvp(evt.id, 'interested')}
                  style={{ flex: 1, padding: '4px 6px', fontSize: '0.75rem' }}
                >
                  ⭐ Interested ({evt.interestedCount + (rsvps[evt.id] === 'interested' ? 1 : 0)})
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Trending in the Kraal */}
      <section className="fb-card fb-trending-card">
        <span className="fb-section-title">Trending in the Kraal</span>
        <div className="fb-trending-topics stack-xs" style={{ marginTop: 8 }}>
          <div
            className="fb-trend-item"
            onClick={() => go('ceremonies')}
            role="button"
            style={{ cursor: 'pointer', padding: '6px 4px', borderRadius: 6 }}
          >
            <span className="tiny muted block">Ceremonies & Lobola · Trending</span>
            <b className="small">#LobolaProtocol</b>
            <span className="tiny muted block">1.8k praises · Step-by-step guides</span>
          </div>
          <div
            className="fb-trend-item"
            onClick={() => go('library')}
            role="button"
            style={{ cursor: 'pointer', padding: '6px 4px', borderRadius: 6 }}
          >
            <span className="tiny muted block">Classic Literature · Trending</span>
            <b className="small">#SolPlaatje</b>
            <span className="tiny muted block">740 readers · Native Life & Mhudi</span>
          </div>
          <div
            className="fb-trend-item"
            onClick={() => go('kitchen')}
            role="button"
            style={{ cursor: 'pointer', padding: '6px 4px', borderRadius: 6 }}
          >
            <span className="tiny muted block">Traditional Cooking · Trending</span>
            <b className="small">#Umngqusho</b>
            <span className="tiny muted block">1.4k praises · Cook Mode active</span>
          </div>
          <div
            className="fb-trend-item"
            onClick={() => go('games')}
            role="button"
            style={{ cursor: 'pointer', padding: '6px 4px', borderRadius: 6 }}
          >
            <span className="tiny muted block">Indigenous Gaming · Trending</span>
            <b className="small">#MorabarabaChampionship</b>
            <span className="tiny muted block">890 players · Tactical cow-herding</span>
          </div>
        </div>
      </section>
    </aside>
  );
}
