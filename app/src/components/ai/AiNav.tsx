import { go, useRoute } from '../../router';

/**
 * The Ingqondo suite is seven tools that share one corpus. Rather than hide
 * them behind a menu, they get a persistent strip so moving between "ask the
 * archive" and "verify the archive" is one tap — the same reason NotebookLM
 * keeps Sources / Chat / Studio on screen at once.
 */
export const AI_TABS = [
  { id: 'ingqondo', label: 'Ask', emoji: '🧠', title: 'Ask the archive — grounded answers with clickable citations' },
  { id: 'studio', label: 'Studio', emoji: '🎛️', title: 'Generate mind maps, timelines, flashcards, quizzes, briefings and audio overviews' },
  { id: 'consensus', label: 'Consensus', emoji: '⚖️', title: 'Measure whether your sources agree, and map how they connect' },
  { id: 'workbench', label: 'Workbench', emoji: '🛡️', title: 'Screen the archive against governance criteria, like a systematic review' },
  { id: 'forge', label: 'Forge', emoji: '⚒️', title: 'Describe a screen and get a working, cited, shareable one' },
  { id: 'patterns', label: 'Patterns', emoji: '🧵', title: 'Design beadwork from text, a sketch or a photo' },
] as const;

export type AiTabId = (typeof AI_TABS)[number]['id'];

export default function AiNav({ active }: { active: AiTabId }) {
  const route = useRoute();
  return (
    <nav className="iq-nav" aria-label="Ingqondo tools">
      <div className="iq-nav-inner">
        {AI_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`iq-nav-tab ${active === t.id ? 'active' : ''}`}
            title={t.title}
            onClick={() => go(t.id)}
            aria-current={active === t.id ? 'page' : undefined}
          >
            <span aria-hidden>{t.emoji}</span>
            <span className="iq-nav-label">{t.label}</span>
          </button>
        ))}
      </div>
      {route.query.get('about') === '1' && <AboutStrip />}
    </nav>
  );
}

function AboutStrip() {
  return (
    <div className="iq-about">
      <p>
        <strong>Ingqondo</strong> answers only from your own archive and the curated heritage library. Every claim carries a citation you can
        click to open the exact passage. It runs entirely on your device — no data, no cloud, no model that can invent a cultural fact.
      </p>
    </div>
  );
}
