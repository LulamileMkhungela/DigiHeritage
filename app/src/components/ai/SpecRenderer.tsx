import { useEffect, useMemo, useState } from 'react';
import { go } from '../../router';
import type { ScreenSpec, ScreenBlock, Flashcard, QuizQuestion, TimelineEntry } from '../../lib/ai';
import { SOURCE_KIND_INFO } from '../../lib/ai';

/**
 * Renders a ScreenSpec into a genuinely working screen.
 *
 * This is the part that makes the Forge more than a mockup generator: the
 * checklist ticks and persists, the flashcards flip, the quiz scores and shows
 * the provenance of every distractor, the step timer counts down. It is the
 * Claude-artifact gesture — the generated thing runs beside the prompt that
 * made it — but wired to the app's own router, storage and state.
 */
export default function SpecRenderer({ spec, onContribute }: { spec: ScreenSpec; onContribute?: (kind: string, prefill: Record<string, string>) => void }) {
  return (
    <article className="iq-spec" style={{ ['--spec-accent' as string]: spec.theme.accent }}>
      {spec.blocks.map((b, i) => (
        <SpecBlock key={i} block={b} spec={spec} onContribute={onContribute} />
      ))}
      {spec.notes.length > 0 && (
        <div className="iq-spec-notes">
          {spec.notes.map((n, i) => (
            <p key={i}>ℹ️ {n}</p>
          ))}
        </div>
      )}
    </article>
  );
}

function SpecBlock({
  block: b,
  spec,
  onContribute,
}: {
  block: ScreenBlock;
  spec: ScreenSpec;
  onContribute?: (kind: string, prefill: Record<string, string>) => void;
}) {
  switch (b.type) {
    case 'hero':
      return (
        <header className="iq-spec-hero" style={{ background: b.gradient }}>
          <span className="iq-spec-hero-emoji" aria-hidden>
            {b.emoji}
          </span>
          <h2>{b.title}</h2>
          <p>{b.subtitle}</p>
          <div className="iq-spec-badges">
            {b.badges.map((x, i) => (
              <span className="iq-spec-badge" key={i}>
                {x}
              </span>
            ))}
          </div>
        </header>
      );
    case 'text':
      return (
        <section className="iq-spec-text">
          <h3>{b.heading}</h3>
          <p>{b.body}</p>
          {b.cite && <CiteFoot cite={b.cite} />}
        </section>
      );
    case 'facts':
      return (
        <section className="iq-spec-facts">
          <h3>{b.heading}</h3>
          <dl>
            {b.items.map((it, i) => (
              <div key={i}>
                <dt>{it.label}</dt>
                <dd>{it.value}</dd>
              </div>
            ))}
          </dl>
          {b.cite && <CiteFoot cite={b.cite} />}
        </section>
      );
    case 'steps':
      return <StepsBlock heading={b.heading} items={b.items} />;
    case 'checklist':
      return <ChecklistBlock heading={b.heading} items={b.items} specId={spec.id} />;
    case 'flashcards':
      return <CardsBlock heading={b.heading} cards={b.cards} />;
    case 'quiz':
      return <QuizBlock heading={b.heading} questions={b.questions} />;
    case 'timeline':
      return <TimelineBlock heading={b.heading} items={b.items} />;
    case 'sources':
      return (
        <section className="iq-spec-sources">
          <h3>{b.heading}</h3>
          <ul>
            {b.items.map((s, i) => (
              <li key={i}>
                <span aria-hidden>{s.emoji}</span>
                <button type="button" className="btn btn-xs btn-ghost" onClick={() => go(s.route.replace(/^#\/?/, ''))}>
                  {s.title} ↗
                </button>
                <span className="iq-spec-source-meta">
                  {s.kind} · {s.trust}
                </span>
              </li>
            ))}
          </ul>
        </section>
      );
    case 'contribute':
      return (
        <section className="iq-spec-contribute">
          <h3>{b.heading}</h3>
          <p>{b.prompt}</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              onContribute
                ? onContribute(b.kind, b.prefill as Record<string, string>)
                : go(`contribute?kind=${encodeURIComponent(b.kind)}&culture=${encodeURIComponent(b.prefill.culture ?? '')}&category=${encodeURIComponent(b.prefill.category ?? '')}`)
            }
          >
            🎙️ Record your version
          </button>
        </section>
      );
    default:
      return null;
  }
}

function CiteFoot({ cite }: { cite: NonNullable<Extract<ScreenBlock, { type: 'text' }>['cite']> }) {
  return (
    <p className="iq-spec-cite">
      <span className={`iq-trust iq-trust-${cite.trust.toLowerCase().replace(/[^a-z-]/g, '')}`}>{cite.trust}</span>
      {SOURCE_KIND_INFO[cite.title ? 'archive' : 'archive'].emoji} {cite.title} — {cite.label}
      <button type="button" className="btn btn-xs btn-ghost" onClick={() => go(cite.route.replace(/^#\/?/, ''))}>
        Open passage ↗
      </button>
    </p>
  );
}

function StepsBlock({ heading, items }: { heading: string; items: Extract<ScreenBlock, { type: 'steps' }>['items'] }) {
  const [active, setActive] = useState<number | null>(null);
  const [left, setLeft] = useState(0);
  const [done, setDone] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (active === null || left <= 0) return;
    const t = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => clearInterval(t);
  }, [active, left]);

  const startTimer = (i: number, min?: number) => {
    setActive(i);
    setLeft((min ?? 0) * 60);
  };

  return (
    <section className="iq-spec-steps">
      <h3>{heading}</h3>
      <ol>
        {items.map((s) => (
          <li key={s.n} className={done.has(s.n) ? 'done' : ''}>
            <button
              type="button"
              className="iq-spec-step-tick"
              aria-label={done.has(s.n) ? `Mark step ${s.n} not done` : `Mark step ${s.n} done`}
              onClick={() =>
                setDone((prev) => {
                  const next = new Set(prev);
                  if (next.has(s.n)) next.delete(s.n);
                  else next.add(s.n);
                  return next;
                })
              }
            >
              {done.has(s.n) ? '✓' : s.n}
            </button>
            <span className="iq-spec-step-body">
              <span className="iq-spec-step-label">{s.label}</span>
              {s.text}
              <span className="iq-spec-step-actions">
                {s.timerMin ? (
                  <button type="button" className="btn btn-xs" onClick={() => startTimer(s.n, s.timerMin)}>
                    ⏱ {s.timerMin} min
                  </button>
                ) : null}
                <button type="button" className="btn btn-xs btn-ghost" onClick={() => go(s.cite.route.replace(/^#\/?/, ''))}>
                  Source ↗
                </button>
              </span>
            </span>
          </li>
        ))}
      </ol>
      {active !== null && left > 0 && (
        <div className="iq-timer" role="timer">
          <strong>
            {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
          </strong>{' '}
          left on step {active}
          <button type="button" className="btn btn-xs btn-ghost" onClick={() => setActive(null)}>
            Cancel
          </button>
        </div>
      )}
      <p className="iq-spec-progress">
        {done.size} of {items.length} steps done
      </p>
    </section>
  );
}

function ChecklistBlock({ heading, items, specId }: { heading: string; items: Extract<ScreenBlock, { type: 'checklist' }>['items']; specId: string }) {
  const key = `iq-checklist:${specId}`;
  const [checked, setChecked] = useState<Set<string>>(() => {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
      return new Set<string>(raw ? (JSON.parse(raw) as string[]) : []);
    } catch {
      return new Set();
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify([...checked]));
    } catch {
      /* private mode */
    }
  }, [checked, key]);

  return (
    <section className="iq-spec-checklist">
      <h3>{heading}</h3>
      <ul>
        {items.map((it) => (
          <li key={it.id}>
            <label>
              <input
                type="checkbox"
                checked={checked.has(it.id)}
                onChange={() =>
                  setChecked((prev) => {
                    const next = new Set(prev);
                    if (next.has(it.id)) next.delete(it.id);
                    else next.add(it.id);
                    return next;
                  })
                }
              />
              <span className={checked.has(it.id) ? 'struck' : ''}>{it.text}</span>
            </label>
            {it.cite && (
              <button type="button" className="btn btn-xs btn-ghost" onClick={() => go(it.cite!.route.replace(/^#\/?/, ''))} title={it.cite.title}>
                ↗
              </button>
            )}
          </li>
        ))}
      </ul>
      <p className="iq-spec-progress">
        {checked.size} of {items.length} ticked — saved on this device
      </p>
    </section>
  );
}

function CardsBlock({ heading, cards }: { heading: string; cards: Flashcard[] }) {
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);
  const card = cards[i];
  if (!card) return null;
  return (
    <section className="iq-spec-cards">
      <h3>{heading}</h3>
      <button type="button" className="iq-card" onClick={() => setFlip((f) => !f)}>
        <span className="iq-card-face">{flip ? card.back : card.front}</span>
        <span className="iq-card-hint">{flip ? 'Tap for the term' : 'Tap to reveal'}</span>
      </button>
      <p className="iq-spec-cite">
        {card.cite.title} — {card.cite.label} ({card.cite.trust})
        <button type="button" className="btn btn-xs btn-ghost" onClick={() => go(card.cite.route.replace(/^#\/?/, ''))}>
          Open ↗
        </button>
      </p>
      <div className="iq-spec-step-actions">
        <button type="button" className="btn btn-xs btn-ghost" onClick={() => { setFlip(false); setI((i - 1 + cards.length) % cards.length); }}>
          ← Previous
        </button>
        <span className="iq-spec-progress">
          {i + 1} / {cards.length}
        </span>
        <button type="button" className="btn btn-xs" onClick={() => { setFlip(false); setI((i + 1) % cards.length); }}>
          Next →
        </button>
      </div>
    </section>
  );
}

function QuizBlock({ heading, questions }: { heading: string; questions: QuizQuestion[] }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const q = questions[i];
  const explain = useMemo(() => (picked === null ? null : q?.explain ?? null), [picked, q]);
  if (!q) return null;

  if (finished)
    return (
      <section className="iq-spec-quiz">
        <h3>{heading}</h3>
        <p className="iq-spec-score">
          {score} / {questions.length}
        </p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setI(0);
            setScore(0);
            setPicked(null);
            setFinished(false);
          }}
        >
          Try again
        </button>
      </section>
    );

  return (
    <section className="iq-spec-quiz">
      <h3>{heading}</h3>
      <p className="iq-spec-progress">
        Question {i + 1} of {questions.length} · score {score}
      </p>
      <p className="iq-spec-stem">{q.stem}</p>
      <div className="iq-spec-options">
        {q.options.map((o, idx) => (
          <button
            key={idx}
            type="button"
            className={`iq-quiz-opt ${picked === null ? '' : o.correct ? 'iq-quiz-right' : picked === idx ? 'iq-quiz-wrong' : ''}`}
            disabled={picked !== null}
            onClick={() => {
              setPicked(idx);
              if (o.correct) setScore((s) => s + 1);
            }}
          >
            {o.text}
          </button>
        ))}
      </div>
      {explain && (
        <div className="iq-spec-explain">
          <p>{explain}</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setPicked(null);
              if (i + 1 >= questions.length) setFinished(true);
              else setI(i + 1);
            }}
          >
            {i + 1 >= questions.length ? 'Finish' : 'Next'}
          </button>
        </div>
      )}
    </section>
  );
}

function TimelineBlock({ heading, items }: { heading: string; items: TimelineEntry[] }) {
  if (!items.length) return null;
  return (
    <section className="iq-spec-timeline">
      <h3>{heading}</h3>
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
    </section>
  );
}
