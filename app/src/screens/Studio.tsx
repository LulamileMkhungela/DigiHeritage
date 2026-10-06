import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../state/store';
import { go, useRoute } from '../router';
import AiNav from '../components/ai/AiNav';
import { AnswerBlocks, CitationChip, ConfidenceBadge } from '../components/ai/Citations';
import {
  AUDIO_FORMAT_INFO,
  HOSTS,
  SOURCE_KIND_INFO,
  TRUST_LABEL,
  buildAudioOverview,
  buildBriefing,
  buildFaq,
  buildFlashcards,
  buildMindMap,
  buildQuiz,
  buildReport,
  buildStudyGuide,
  buildSlides,
  buildTimeline,
  download,
  answerQuestion,
  useAudioOverview,
  useNotebook,
  type AudioFormat,
  type Flashcard,
  type MindNode,
  type ReportKind,
} from '../lib/ai';
import { bump } from '../lib/progress';

type StudioTab = 'map' | 'timeline' | 'flashcards' | 'quiz' | 'audio' | 'guide' | 'briefing' | 'faq' | 'slides' | 'report';

const TABS: { id: StudioTab; label: string; emoji: string; hint: string }[] = [
  { id: 'map', label: 'Mind map', emoji: '🕸️', hint: 'Every node fires a real question into the grounded chat.' },
  { id: 'timeline', label: 'Timeline', emoji: '📅', hint: 'Dated events lifted verbatim from your sources.' },
  { id: 'flashcards', label: 'Flashcards', emoji: '🃏', hint: 'Terms, facts and cloze cards — each with its source.' },
  { id: 'quiz', label: 'Quiz', emoji: '❓', hint: 'Distractors are real values from other sources, never invented.' },
  { id: 'audio', label: 'Audio overview', emoji: '🎙️', hint: 'Two hosts discuss your sources, spoken by your device.' },
  { id: 'guide', label: 'Study guide', emoji: '📖', hint: 'Sections by topic, every point cited.' },
  { id: 'briefing', label: 'Briefing', emoji: '📋', hint: 'Findings, governance gaps and recommended actions.' },
  { id: 'faq', label: 'FAQ', emoji: '💬', hint: 'The questions your notebook can actually answer.' },
  { id: 'slides', label: 'Slides', emoji: '🖼️', hint: 'A deck outline you can teach from.' },
  { id: 'report', label: 'Export', emoji: '📤', hint: 'Any output as Markdown or CSV.' },
];

export default function Studio() {
  const { items, questions, award, toast, update } = useApp();
  const route = useRoute();
  const nb = useNotebook(items, questions);
  const [tab, setTab] = useState<StudioTab>('map');
  const [focus, setFocus] = useState(route.query.get('q') ?? '');
  const [difficulty, setDifficulty] = useState<1 | 2 | 3 | 'all'>('all');
  const [audioFormat, setAudioFormat] = useState<AudioFormat>('deep-dive');

  useEffect(() => {
    const q = route.query.get('q');
    if (q) setFocus(q);
    const t = route.query.get('tab') as StudioTab | null;
    if (t && TABS.some((x) => x.id === t)) setTab(t);
  }, [route.query]);

  const generated = useMemo(() => {
    switch (tab) {
      case 'map':
        return { kind: 'map' as const, value: buildMindMap(nb.corpus, focus || 'My heritage notebook') };
      case 'timeline':
        return { kind: 'timeline' as const, value: buildTimeline(nb.corpus) };
      case 'flashcards':
        return { kind: 'flashcards' as const, value: buildFlashcards(nb.corpus, { max: 24, difficulty: difficulty === 'all' ? undefined : difficulty }) };
      case 'quiz':
        return { kind: 'quiz' as const, value: buildQuiz(nb.corpus, { count: 8, title: focus || 'Heritage quiz' }) };
      case 'audio':
        return { kind: 'audio' as const, value: buildAudioOverview(nb.corpus, { format: audioFormat, focus }) };
      case 'guide':
        return { kind: 'guide' as const, value: buildStudyGuide(nb.corpus, focus || 'Heritage study guide') };
      case 'briefing':
        return { kind: 'briefing' as const, value: buildBriefing(nb.corpus, focus || 'Heritage briefing') };
      case 'faq':
        return { kind: 'faq' as const, value: buildFaq(nb.corpus, { max: 6 }) };
      case 'slides':
        return { kind: 'slides' as const, value: buildSlides(nb.corpus, focus || 'Heritage deck') };
      case 'report':
        return { kind: 'report' as const, value: null };
    }
  }, [tab, nb, focus, difficulty, audioFormat]);

  const bumpGen = () => {
    update((p) => bump(p, 'ingqondoGenerations'));
  };

  return (
    <div className="iq-shell">
      <AiNav active="studio" />
      <header className="iq-header">
        <div>
          <h1>🎛️ Studio</h1>
          <p className="iq-sub">
            Everything here is derived from the same cited corpus as the chat. A mind-map node, a flashcard, a quiz distractor and a podcast line
            all trace back to a passage you can open.
          </p>
        </div>
      </header>

      <div className="iq-studio-controls">
        <input
          className="input"
          placeholder="Focus the output (optional) — e.g. lobola, umngqusho, beads"
          value={focus}
          onChange={(e) => setFocus(e.target.value)}
          aria-label="Focus"
        />
        {tab === 'flashcards' && (
          <div className="chip-row" role="group" aria-label="Difficulty">
            {(['all', 1, 2, 3] as const).map((d) => (
              <button key={String(d)} type="button" className={`chip ${difficulty === d ? 'chip-on' : ''}`} onClick={() => setDifficulty(d)}>
                {d === 'all' ? 'All levels' : `Level ${d}`}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="iq-studio-tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={`iq-studio-tab ${tab === t.id ? 'active' : ''}`}
            onClick={() => {
              setTab(t.id);
              bumpGen();
            }}
            title={t.hint}
          >
            <span aria-hidden>{t.emoji}</span> {t.label}
          </button>
        ))}
      </div>
      <p className="iq-tab-hint">{TABS.find((t) => t.id === tab)?.hint}</p>

      <div className="iq-studio-body">
        {generated.kind === 'map' && (
          <MindMapView node={generated.value} onQuery={(q) => go(`ingqondo?q=${encodeURIComponent(q)}`)} />
        )}
        {generated.kind === 'timeline' && <TimelineView items={generated.value} />}
        {generated.kind === 'flashcards' && (
          <FlashcardView
            cards={generated.value}
            onDone={(n) => {
              award(Math.min(40, 5 * n), `Reviewed ${n} flashcards`, (p) => bump(p, 'ingqondoCards', n));
              toast(`Reviewed ${n} cards`, '🃏');
            }}
          />
        )}
        {generated.kind === 'quiz' && (
          <QuizView
            quiz={generated.value}
            onDone={(correct, total) => {
              award(correct * 8, `Quiz ${correct}/${total}`, (p) => bump(p, 'ingqondoQuizzes'));
              toast(`${correct}/${total} correct`, correct === total ? '🏆' : '✅');
            }}
          />
        )}
        {generated.kind === 'audio' && (
          <AudioView
            overview={generated.value}
            format={audioFormat}
            onFormat={(f) => {
              setAudioFormat(f);
              bumpGen();
            }}
          />
        )}
        {generated.kind === 'guide' && <GuideView guide={generated.value} />}
        {generated.kind === 'briefing' && <BriefingView doc={generated.value} />}
        {generated.kind === 'faq' && <FaqView entries={generated.value} />}
        {generated.kind === 'slides' && <SlidesView slides={generated.value} />}
        {generated.kind === 'report' && (
          <ReportView
            focus={focus}
            onExport={(kind, format) => {
              const title = focus || 'Heritage notebook';
              if (format === 'csv') {
                toast('CSV export lives in the Workbench', '📊');
                go('workbench');
                return;
              }
              const r = buildReport(nb.corpus, kind, { title });
              download(`${title.toLowerCase().replace(/\W+/g, '-')}-${kind}.md`, r.markdown, 'text/markdown;charset=utf-8');
              update((p) => bump(p, 'ingqondoGenerations'));
              toast(`Exported ${kind} as Markdown`, '📤');
            }}
          />
        )}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ mind map

function MindMapView({ node, onQuery }: { node: MindNode; onQuery: (q: string) => void }) {
  // The root must start expanded, otherwise the map renders as a single node.
  const [open, setOpen] = useState<Set<string>>(() => new Set(['root', ...node.children.map((c) => c.id)]));
  const [preview, setPreview] = useState<{ q: string; label: string } | null>(null);
  const { items, questions } = useApp();
  const nb = useNotebook(items, questions);

  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const renderNode = (n: MindNode) => (
    <li key={n.id} className="iq-map-node">
      <div className="iq-map-row" style={{ ['--map-color' as string]: n.color }}>
        <button
          type="button"
          className="iq-map-dot"
          onClick={() => n.children.length && toggle(n.id)}
          aria-expanded={n.children.length ? open.has(n.id) : undefined}
          aria-label={n.children.length ? `Expand ${n.label}` : n.label}
        >
          <span aria-hidden>{n.emoji}</span>
        </button>
        <span className="iq-map-label">
          {n.label}
          {n.count ? <em> ({n.count})</em> : null}
        </span>
        <span className="iq-map-actions">
          <button
            type="button"
            className="btn btn-xs"
            onClick={() => setPreview({ q: n.query, label: n.label })}
            title={`Ask: ${n.query}`}
          >
            Ask
          </button>
          {n.route && (
            <button type="button" className="btn btn-xs btn-ghost" onClick={() => go(n.route!.replace(/^#\/?/, ''))}>
              Open ↗
            </button>
          )}
        </span>
      </div>
      {n.children.length > 0 && open.has(n.id) && <ul className="iq-map-children">{n.children.map(renderNode)}</ul>}
    </li>
  );

  return (
    <div className="iq-map">
      <ul className="iq-map-root">{renderNode(node)}</ul>
      {preview && (
        <div className="iq-map-preview">
          <div className="iq-map-preview-head">
            <strong>{preview.label}</strong>
            <button type="button" className="btn btn-xs btn-ghost" onClick={() => setPreview(null)} aria-label="Close preview">
              ✕
            </button>
          </div>
          <p className="iq-map-preview-q">{preview.q}</p>
          <PreviewAnswer question={preview.q} nb={nb} />
          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                onQuery(preview.q);
                setPreview(null);
              }}
            >
              Continue in Ask →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function PreviewAnswer({ question, nb }: { question: string; nb: ReturnType<typeof useNotebook> }) {
  const a = useMemo(() => answerQuestion(nb.corpus, question, { k: 6 }), [nb, question]);
  return (
    <div className="iq-preview-answer">
      <div className="iq-answer-head">
        {a.grounded ? <ConfidenceBadge value={a.confidence} /> : <span className="iq-mode-badge">No grounded answer</span>}
      </div>
      <AnswerBlocks a={a} />
    </div>
  );
}

// ------------------------------------------------------------------ timeline

function TimelineView({ items }: { items: ReturnType<typeof buildTimeline> }) {
  if (!items.length) return <Empty text="No dated material in your notebook yet. Dates come from library publication years and from years mentioned in sources." />;
  return (
    <div className="iq-tl">
      {items.map((t, i) => (
        <div className="iq-tl-row" key={i}>
          <span className="iq-tl-year">{t.year}</span>
          <span className="iq-tl-dot" aria-hidden />
          <span className="iq-tl-body">
            <span className="iq-tl-text">{t.text}</span>
            <span className="iq-tl-src">
              {SOURCE_KIND_INFO[t.kind].emoji} {t.sourceTitle}
              <button type="button" className="btn btn-xs btn-ghost" onClick={() => go(t.route.replace(/^#\/?/, ''))}>
                Open ↗
              </button>
            </span>
          </span>
        </div>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ flashcards

function FlashcardView({ cards, onDone }: { cards: Flashcard[]; onDone: (reviewed: number) => void }) {
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState(0);
  if (!cards.length) return <Empty text="No flashcards could be built. Cards need glossary entries (term → meaning), structured facts, or sentences long enough to blank a word." />;
  const card = cards[i];
  const next = (got: boolean) => {
    if (got) setKnown((k) => k + 1);
    setFlipped(false);
    if (i + 1 >= cards.length) onDone(known + (got ? 1 : 0));
    setI((i + 1) % cards.length);
  };
  return (
    <div className="iq-cards">
      <div className="iq-cards-progress">
        Card {i + 1} of {cards.length} · known {known}
      </div>
      <button type="button" className="iq-card" onClick={() => setFlipped((f) => !f)} aria-label={flipped ? 'Show term' : 'Show meaning'}>
        <span className="iq-card-kind">{card.kind === 'term' ? '🗣️ Term' : card.kind === 'fact' ? '📌 Fact' : card.kind === 'cloze' ? '✍️ Cloze' : '🎧 Audio'}</span>
        <span className="iq-card-face">{flipped ? card.back : card.front}</span>
        <span className="iq-card-hint">{flipped ? 'Tap for the term' : 'Tap to reveal'}</span>
      </button>
      <div className="iq-card-cite">
        <span className="iq-trust" title={card.cite.trust}>
          {card.cite.trust}
        </span>
        {SOURCE_KIND_INFO[card.cite.title ? 'archive' : 'archive'].emoji} {card.cite.title} — {card.cite.label}
        <button type="button" className="btn btn-xs btn-ghost" onClick={() => go(card.cite.route.replace(/^#\/?/, ''))}>
          Open source ↗
        </button>
      </div>
      <div className="iq-card-actions">
        <button type="button" className="btn btn-ghost" onClick={() => next(false)}>
          Still learning
        </button>
        <button type="button" className="btn btn-primary" onClick={() => next(true)}>
          I know it
        </button>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ quiz

function QuizView({ quiz, onDone }: { quiz: ReturnType<typeof buildQuiz>; onDone: (correct: number, total: number) => void }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  if (!quiz.questions.length)
    return <Empty text="No quiz could be built. A question needs at least three sources that share a comparable field, so the wrong answers can be real values rather than nonsense." />;
  const q = quiz.questions[i];

  if (done)
    return (
      <div className="iq-quiz-done">
        <h2>
          {score}/{quiz.questions.length}
        </h2>
        <p>{score === quiz.questions.length ? 'Perfect — every answer traced to a source.' : 'Every question came with its source; go back and open the ones you missed.'}</p>
        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setI(0);
              setScore(0);
              setPicked(null);
              setDone(false);
            }}
          >
            Try again
          </button>
        </div>
      </div>
    );

  return (
    <div className="iq-quiz">
      <div className="iq-quiz-progress">
        Question {i + 1} of {quiz.questions.length} · score {score}
      </div>
      <h3 className="iq-quiz-stem">{q.stem}</h3>
      <div className="iq-quiz-options">
        {q.options.map((o, idx) => {
          const state = picked === null ? 'idle' : o.correct ? 'right' : picked === idx ? 'wrong' : 'idle';
          return (
            <button
              key={idx}
              type="button"
              className={`iq-quiz-opt iq-quiz-${state}`}
              disabled={picked !== null}
              onClick={() => {
                setPicked(idx);
                if (o.correct) setScore((s) => s + 1);
              }}
            >
              {o.text}
              {picked !== null && o.correct && <span aria-hidden> ✓</span>}
              {picked === idx && !o.correct && <span aria-hidden> ✗</span>}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div className="iq-quiz-explain">
          <p>{q.explain}</p>
          <p className="iq-quiz-cite">
            Source: {q.cite.title} — {q.cite.label} ({q.cite.trust})
            <button type="button" className="btn btn-xs btn-ghost" onClick={() => go(q.cite.route.replace(/^#\/?/, ''))}>
              Open ↗
            </button>
          </p>
          {q.options
            .filter((o) => !o.correct)
            .map((o, idx) => (
              <p className="iq-quiz-distractor" key={idx}>
                <em>“{o.text}”</em> is a real value from <strong>{o.from}</strong> — which is why this question is worth getting right.
              </p>
            ))}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setPicked(null);
              if (i + 1 >= quiz.questions.length) {
                setDone(true);
                onDone(score, quiz.questions.length);
              } else setI(i + 1);
            }}
          >
            {i + 1 >= quiz.questions.length ? 'Finish' : 'Next question'}
          </button>
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ audio

function AudioView({
  overview,
  format,
  onFormat,
}: {
  overview: ReturnType<typeof buildAudioOverview>;
  format: AudioFormat;
  onFormat: (f: AudioFormat) => void;
}) {
  const { state, play, stop } = useAudioOverview(overview);
  if (!overview.turns.length) return <Empty text="Not enough material to script a discussion." />;
  return (
    <div className="iq-audio">
      <div className="chip-row" role="group" aria-label="Audio format">
        {(Object.keys(AUDIO_FORMAT_INFO) as AudioFormat[]).map((f) => (
          <button
            key={f}
            type="button"
            className={`chip ${format === f ? 'chip-on' : ''}`}
            onClick={() => onFormat(f)}
            title={AUDIO_FORMAT_INFO[f].blurb}
          >
            {AUDIO_FORMAT_INFO[f].emoji} {AUDIO_FORMAT_INFO[f].label}
          </button>
        ))}
      </div>
      <p className="iq-audio-blurb">{AUDIO_FORMAT_INFO[format].blurb}</p>
      <div className="iq-audio-player">
        <button type="button" className="btn btn-primary" onClick={() => (state.playing ? stop() : void play(state.turn))} disabled={!state.supported}>
          {state.playing ? '⏹ Stop' : '▶ Play'}
        </button>
        <span className="iq-audio-meta">
          {overview.words} words · about {Math.max(1, Math.round(overview.estimatedSeconds / 60))} min · hosts {HOSTS.A} & {HOSTS.B}
        </span>
        {!state.supported && <span className="iq-mode-note">This device has no speech synthesis, so the script is read-only.</span>}
      </div>
      <div className="iq-audio-note">
        ℹ️ Spoken by your device's own voices, offline. No synthesis service, no data used — which matters when the phone is shared and the
        network is not.
      </div>
      <ol className="iq-audio-script">
        {overview.turns.map((t, i) => (
          <li key={i} className={`iq-audio-turn iq-audio-${t.speaker} ${state.playing && state.turn === i ? 'live' : ''}`}>
            <span className="iq-audio-host">{t.name}</span>
            <span className="iq-audio-text">{t.text}</span>
            {t.cite && (
              <button type="button" className="btn btn-xs btn-ghost iq-audio-cite" onClick={() => go(t.cite!.route.replace(/^#\/?/, ''))} title={t.cite.title}>
                📎 {t.cite.label}
              </button>
            )}
          </li>
        ))}
      </ol>
      <div className="modal-actions">
        <button
          type="button"
          className="btn"
          onClick={() =>
            download(
              `${overview.title.replace(/\W+/g, '-').toLowerCase()}.md`,
              `# ${overview.title}\n\n_Format: ${AUDIO_FORMAT_INFO[format].label} · ${overview.words} words_\n\n${overview.turns
                .map((t) => `**${t.name}:** ${t.text}${t.cite ? ` — _${t.cite.title}, ${t.cite.label}_` : ''}`)
                .join('\n\n')}`,
              'text/markdown;charset=utf-8',
            )
          }
        >
          📤 Export script
        </button>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ documents

function GuideView({ guide }: { guide: ReturnType<typeof buildStudyGuide> }) {
  if (!guide.sections.length) return <Empty text="Not enough distinct topics for a study guide yet." />;
  return (
    <div className="iq-doc">
      <h2>{guide.title}</h2>
      <p className="iq-doc-summary">{guide.summary}</p>
      {guide.sections.map((s) => (
        <section className="iq-doc-section" key={s.title} style={{ ['--sec-color' as string]: s.color }}>
          <h3>{s.title}</h3>
          <ul>
            {s.points.map((p, i) => (
              <li key={i}>
                {p.text}
                <span className="iq-doc-cite">
                  — {p.cite.title} · {p.cite.label}
                  <button type="button" className="btn btn-xs btn-ghost" onClick={() => go(p.cite.route.replace(/^#\/?/, ''))}>
                    ↗
                  </button>
                </span>
              </li>
            ))}
          </ul>
          {s.keyTerms.length > 0 && (
            <div className="iq-doc-terms">
              {s.keyTerms.map((k, i) => (
                <span className="pill" key={i}>
                  <strong>{k.term}</strong> — {k.gloss}
                </span>
              ))}
            </div>
          )}
        </section>
      ))}
      <h3>Sources</h3>
      <ol className="iq-cite-list">
        {guide.sources.map((s) => (
          <li key={s.n}>
            <CitationChip
              c={{
                n: s.n,
                spanId: '',
                sourceId: '',
                sourceTitle: s.title,
                sourceKind: s.kind,
                kindEmoji: SOURCE_KIND_INFO[s.kind].emoji,
                label: s.trust,
                quote: s.title,
                route: s.route,
                trust: 'curated',
                trustLabel: s.trust,
                score: 0,
              }}
            />
            <span className="iq-cite-list-title">
              {SOURCE_KIND_INFO[s.kind].emoji} {s.title}
            </span>
            <button type="button" className="btn btn-xs btn-ghost" onClick={() => go(s.route.replace(/^#\/?/, ''))}>
              Open ↗
            </button>
          </li>
        ))}
      </ol>
      <div className="modal-actions">
        <button type="button" className="btn btn-primary" onClick={() => download(`${guide.title.replace(/\W+/g, '-').toLowerCase()}.md`, guide.markdown, 'text/markdown;charset=utf-8')}>
          📤 Export Markdown
        </button>
      </div>
    </div>
  );
}

function BriefingView({ doc }: { doc: ReturnType<typeof buildBriefing> }) {
  return (
    <div className="iq-doc">
      <h2>{doc.title}</h2>
      <h3>Executive summary</h3>
      <p className="iq-doc-summary">{doc.executiveSummary}</p>
      <h3>At a glance</h3>
      <div className="iq-stat-grid">
        {doc.statistics.map((s) => (
          <div className="iq-stat" key={s.label}>
            <span className="iq-stat-value">{s.value}</span>
            <span className="iq-stat-label">{s.label}</span>
          </div>
        ))}
      </div>
      <h3>Key findings</h3>
      <ol>
        {doc.keyFindings.map((f, i) => (
          <li key={i}>
            {f.text}
            <span className="iq-doc-cite">
              — {f.source} ({f.trust})
              {f.route && (
                <button type="button" className="btn btn-xs btn-ghost" onClick={() => go(f.route.replace(/^#\/?/, ''))}>
                  ↗
                </button>
              )}
            </span>
          </li>
        ))}
      </ol>
      <h3>Gaps &amp; risks</h3>
      {doc.gaps.length === 0 && <p className="iq-tab-hint">No governance gaps detected in this notebook.</p>}
      <ul className="iq-gaps">
        {doc.gaps.map((g, i) => (
          <li key={i}>{g}</li>
        ))}
      </ul>
      <h3>Recommended actions</h3>
      <ol className="iq-actions">
        {doc.recommendedActions.map((a, i) => (
          <li key={i}>{a}</li>
        ))}
      </ol>
      <div className="modal-actions">
        <button type="button" className="btn btn-primary" onClick={() => download(`${doc.title.replace(/\W+/g, '-').toLowerCase()}.md`, doc.markdown, 'text/markdown;charset=utf-8')}>
          📤 Export Markdown
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => go('workbench')}>
          🛡️ Open Verification Workbench
        </button>
      </div>
    </div>
  );
}

function FaqView({ entries }: { entries: ReturnType<typeof buildFaq> }) {
  if (!entries.length) return <Empty text="No topics in the notebook produce an answer yet." />;
  return (
    <div className="iq-faq">
      {entries.map((f, i) => (
        <details key={i} className="iq-faq-item" open={i === 0}>
          <summary>
            <span className="iq-faq-q">{f.q}</span>
            <ConfidenceBadge value={f.a.confidence} />
          </summary>
          <AnswerBlocks a={f.a} />
          <div className="iq-faq-cites">
            {f.a.citations.map((c) => (
              <CitationChip key={c.n} c={c} compact />
            ))}
          </div>
        </details>
      ))}
    </div>
  );
}

function SlidesView({ slides }: { slides: ReturnType<typeof buildSlides> }) {
  const [i, setI] = useState(0);
  const s = slides[i];
  if (!s) return <Empty text="Nothing to build a deck from." />;
  return (
    <div className="iq-slides">
      <div className="iq-slide" data-kind={s.kind}>
        <h2>{s.title}</h2>
        <ul>
          {s.bullets.map((b, idx) => (
            <li key={idx}>{b}</li>
          ))}
        </ul>
        {s.cite && (
          <p className="iq-doc-cite">
            {s.cite.title}
            <button type="button" className="btn btn-xs btn-ghost" onClick={() => go(s.cite!.route.replace(/^#\/?/, ''))}>
              Open ↗
            </button>
          </p>
        )}
      </div>
      <div className="iq-slide-nav">
        <button type="button" className="btn btn-ghost" onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0}>
          ← Previous
        </button>
        <span>
          {i + 1} / {slides.length}
        </span>
        <button type="button" className="btn btn-ghost" onClick={() => setI(Math.min(slides.length - 1, i + 1))} disabled={i === slides.length - 1}>
          Next →
        </button>
      </div>
    </div>
  );
}

const REPORT_KINDS: { id: ReportKind; label: string; emoji: string }[] = [
  { id: 'study-guide', label: 'Study guide', emoji: '📖' },
  { id: 'briefing', label: 'Briefing document', emoji: '📋' },
  { id: 'faq', label: 'FAQ', emoji: '💬' },
  { id: 'timeline', label: 'Timeline', emoji: '📅' },
  { id: 'mind-map', label: 'Mind map', emoji: '🕸️' },
  { id: 'slides', label: 'Slide deck', emoji: '🖼️' },
  { id: 'audio', label: 'Audio script', emoji: '🎙️' },
];

function ReportView({ focus, onExport }: { focus: string; onExport: (kind: ReportKind, format: 'md' | 'csv') => void }) {
  const { items, questions } = useApp();
  const nb = useNotebook(items, questions);
  const stats = useMemo(() => nb.corpus.stats(), [nb]);
  return (
    <div className="iq-report">
      <p className="iq-doc-summary">
        Export any Studio output as Markdown, with its citations intact. CSV export of the evidence matrix lives in the Workbench, because that
        is where the screening decisions are.
      </p>
      <div className="iq-report-grid">
        {REPORT_KINDS.map((r) => (
          <button key={r.id} type="button" className="iq-report-card" onClick={() => onExport(r.id, 'md')}>
            <span className="iq-report-emoji" aria-hidden>
              {r.emoji}
            </span>
            <strong>{r.label}</strong>
            <span className="iq-report-note">Markdown, with citations</span>
          </button>
        ))}
      </div>
      <h3>What will be exported</h3>
      <div className="iq-stat-grid">
        <div className="iq-stat">
          <span className="iq-stat-value">{stats.sources}</span>
          <span className="iq-stat-label">Sources</span>
        </div>
        <div className="iq-stat">
          <span className="iq-stat-value">{stats.spans.toLocaleString('en-ZA')}</span>
          <span className="iq-stat-label">Passages</span>
        </div>
        <div className="iq-stat">
          <span className="iq-stat-value">{stats.words.toLocaleString('en-ZA')}</span>
          <span className="iq-stat-label">Words</span>
        </div>
        <div className="iq-stat">
          <span className="iq-stat-value">{stats.vocabulary.toLocaleString('en-ZA')}</span>
          <span className="iq-stat-label">Vocabulary</span>
        </div>
      </div>
      <div className="iq-trust-legend">
        {stats.byTrust.map((t) => (
          <span key={t.trust} className={`iq-trust iq-trust-${t.trust}`}>
            {TRUST_LABEL[t.trust]} · {t.n}
          </span>
        ))}
      </div>
      <p className="iq-tab-hint">{focus ? `Focused on “${focus}”.` : 'No focus term set — exports cover the whole notebook.'}</p>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="iq-empty-big">
      <span aria-hidden>🕳️</span>
      <p>{text}</p>
      <button type="button" className="btn btn-primary" onClick={() => go('contribute')}>
        🎙️ Record something
      </button>
    </div>
  );
}
