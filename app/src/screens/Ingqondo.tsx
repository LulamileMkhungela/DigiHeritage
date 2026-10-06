import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../state/store';
import { go, useRoute } from '../router';
import AiNav from '../components/ai/AiNav';
import { AnswerBlocks, CitationChip, ConfidenceBadge } from '../components/ai/Citations';
import {
  SOURCE_KIND_INFO,
  TRUST_LABEL,
  useIngqondo,
  toMarkdown,
  type ChatMessage,
  type GroundedAnswer,
  type Source,
  type SourceKind,
} from '../lib/ai';
import { uid } from '../lib/ids';
import { bump } from '../lib/progress';

const STARTERS = [
  'What happens at the gate during lobola negotiations?',
  'How do you cook umngqusho?',
  'What does the archive say about respect when recording elders?',
  'Which heritage games are played indoors?',
  'What is the difference between lobola and bogadi?',
  'When was South African literature first published?',
];

export default function Ingqondo() {
  const { items, questions, profile, award, toast, update } = useApp();
  const ai = useIngqondo(items, questions);
  const corpus = ai.notebook.corpus;

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [cloudMode, setCloudMode] = useState(false);
  const [sourceQuery, setSourceQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<SourceKind | 'all'>('all');
  const [showSources, setShowSources] = useState(true);
  const [openSource, setOpenSource] = useState<Source | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const askedRef = useRef(0);
  const route = useRoute();
  const autoAsked = useRef<string | null>(null);

  const stats = useMemo(() => corpus.stats(), [corpus]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, busy]);

  const filter = useMemo(
    () => (selected.size ? { sourceIds: [...selected] } : undefined),
    [selected],
  );

  const ask = useCallback(
    async (q: string) => {
      const question = q.trim();
      if (!question || busy) return;
      const userMsg: ChatMessage = { id: uid('m'), role: 'user', question, at: new Date().toISOString() };
      const pendingId = uid('m');
      setMessages((m) => [...m, userMsg, { id: pendingId, role: 'assistant', at: new Date().toISOString(), pending: true }]);
      setDraft('');
      setBusy(true);
      try {
        const res = await ai.ask(question, { filter, localOnly: !cloudMode });
        setMessages((m) =>
          m.map((x) =>
            x.id === pendingId
              ? {
                  ...x,
                  pending: false,
                  answer: res.answer,
                  mode: res.mode,
                  passages: res.passages,
                  validation: res.cloud?.validation,
                  cloudText: res.cloud?.text,
                }
              : x,
          ),
        );
        askedRef.current += 1;
        if (askedRef.current === 1 || askedRef.current % 5 === 0) {
          award(15, 'Asked the archive', (p) => bump(p, 'ingqondoAsks', askedRef.current === 1 ? 1 : 1));
        }
        if (!res.answer.grounded && askedRef.current === 1) {
          toast('Ingqondo only answers from your sources — try recording the answer', '🤲');
        }
      } catch (e) {
        setMessages((m) => m.map((x) => (x.id === pendingId ? { ...x, pending: false, error: e instanceof Error ? e.message : 'Failed' } : x)));
      } finally {
        setBusy(false);
      }
    },
    [ai, busy, cloudMode, filter, award, toast],
  );

  // A mind-map node in Studio hands its question over via ?q=.
  useEffect(() => {
    const q = route.query.get('q');
    if (q && autoAsked.current !== q && messages.length === 0) {
      autoAsked.current = q;
      void ask(q);
    }
  }, [route.query, ask, messages.length]);

  const visibleSources = useMemo(() => {
    const needle = sourceQuery.trim().toLowerCase();
    return corpus.sources
      .filter((s) => (kindFilter === 'all' ? true : s.kind === kindFilter))
      .filter((s) => (needle ? `${s.title} ${s.subtitle ?? ''} ${s.culture ?? ''}`.toLowerCase().includes(needle) : true));
  }, [corpus, kindFilter, sourceQuery]);

  const toggleSource = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const saveAsNote = (a: GroundedAnswer) => {
    const md = toMarkdown(a);
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(md).then(
        () => toast('Answer copied with its citations', '📋'),
        () => toast('Could not copy', '⚠️'),
      );
    }
  };

  const shareAnswer = async (a: GroundedAnswer) => {
    const text = toMarkdown(a);
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: a.question, text });
        return;
      } catch {
        /* cancelled */
      }
    }
    saveAsNote(a);
  };

  return (
    <div className="iq-shell">
      <AiNav active="ingqondo" />

      <header className="iq-header">
        <div>
          <h1>🧠 Ingqondo</h1>
          <p className="iq-sub">
            Ask your own archive. Every answer is grounded in a passage you can open — and if nothing in your sources answers it, Ingqondo says
            so instead of guessing.
          </p>
        </div>
        <div className="iq-header-stats">
          <span className="pill" title="Sources in the notebook">
            📚 {stats.sources}
          </span>
          <span className="pill" title="Citable passages">
            📎 {stats.spans.toLocaleString('en-ZA')}
          </span>
          <span className="pill" title="Indexed words">
            🔤 {stats.words.toLocaleString('en-ZA')}
          </span>
        </div>
      </header>

      <div className="iq-mode-row">
        <label className="iq-switch" title="Cloud grounding rephrases the same evidence with a hosted model. Citations are re-validated on your device before anything is shown.">
          <input type="checkbox" checked={cloudMode} onChange={(e) => setCloudMode(e.target.checked)} />
          <span>
            Cloud grounding {ai.status?.enabled ? `(${ai.status.model ?? 'provider'})` : '— unavailable'}
          </span>
        </label>
        {!ai.status?.enabled && <span className="iq-mode-note">Running fully on-device: {ai.status?.reason ?? 'no provider configured'}.</span>}
        {ai.status?.enabled && !cloudMode && <span className="iq-mode-note">On-device mode. Nothing leaves this phone.</span>}
        {selected.size > 0 && (
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => setSelected(new Set())}>
            Clear selection ({selected.size})
          </button>
        )}
      </div>

      <div className="iq-layout">
        {/* ------------------------------------------------ Sources panel */}
        <aside className={`iq-sources ${showSources ? 'open' : ''}`}>
          <div className="iq-panel-head">
            <h2>Sources</h2>
            <button type="button" className="btn btn-sm btn-ghost iq-sources-toggle" onClick={() => setShowSources((v) => !v)}>
              {showSources ? 'Hide' : 'Show'}
            </button>
          </div>
          <p className="iq-panel-hint">
            Tick sources to restrict an answer to them — the NotebookLM gesture. Unticked means “the whole notebook”.
          </p>
          <input
            className="input iq-source-search"
            placeholder="Filter sources…"
            value={sourceQuery}
            onChange={(e) => setSourceQuery(e.target.value)}
            aria-label="Filter sources"
          />
          <div className="iq-kind-chips">
            <button type="button" className={`chip ${kindFilter === 'all' ? 'chip-on' : ''}`} onClick={() => setKindFilter('all')}>
              All
            </button>
            {stats.byKind.map((k) => (
              <button
                key={k.kind}
                type="button"
                className={`chip ${kindFilter === k.kind ? 'chip-on' : ''}`}
                onClick={() => setKindFilter(kindFilter === k.kind ? 'all' : k.kind)}
              >
                {SOURCE_KIND_INFO[k.kind as SourceKind].emoji} {k.n}
              </button>
            ))}
          </div>
          <ul className="iq-source-list">
            {visibleSources.slice(0, 120).map((s) => (
              <li key={s.id} className={selected.has(s.id) ? 'sel' : ''}>
                <label className="iq-source-row">
                  <input type="checkbox" checked={selected.has(s.id)} onChange={() => toggleSource(s.id)} aria-label={`Select ${s.title}`} />
                  <span className="iq-source-emoji" aria-hidden>
                    {SOURCE_KIND_INFO[s.kind].emoji}
                  </span>
                  <span className="iq-source-meta">
                    <span className="iq-source-title">{s.title}</span>
                    <span className="iq-source-sub">
                      {s.spans.length} passages · {TRUST_LABEL[s.trust]}
                      {s.access && s.access !== 'public' ? ` · 🔒 ${s.access}` : ''}
                    </span>
                  </span>
                </label>
                <span className="iq-source-actions">
                  <button type="button" className="btn btn-xs btn-ghost" onClick={() => setOpenSource(s)} aria-label={`Inspect ${s.title}`}>
                    ⓘ
                  </button>
                  <button type="button" className="btn btn-xs btn-ghost" onClick={() => go(s.route.replace(/^#\/?/, ''))} aria-label={`Open ${s.title}`}>
                    ↗
                  </button>
                </span>
              </li>
            ))}
            {visibleSources.length === 0 && <li className="iq-empty">No sources match that filter.</li>}
          </ul>
          <div className="iq-trust-legend">
            {stats.byTrust.map((t) => (
              <span key={t.trust} className={`iq-trust iq-trust-${t.trust}`}>
                {TRUST_LABEL[t.trust]} · {t.n}
              </span>
            ))}
          </div>
        </aside>

        {/* ------------------------------------------------ Chat panel */}
        <section className="iq-chat">
          {messages.length === 0 && (
            <div className="iq-welcome">
              <h2>Ask anything about what you have</h2>
              <p>
                Ingqondo has indexed <strong>{stats.sources} sources</strong> and <strong>{stats.spans.toLocaleString('en-ZA')} passages</strong>{' '}
                from your archive and the curated library. It reads them with BM25 plus accent-aware fuzzy matching, reranks for diversity, and
                composes an answer out of passages it can point at.
              </p>
              <div className="iq-starters">
                {STARTERS.map((s) => (
                  <button key={s} type="button" className="iq-starter" onClick={() => void ask(s)}>
                    {s}
                  </button>
                ))}
              </div>
              <div className="iq-honest">
                <h3>What it will not do</h3>
                <ul>
                  <li>It will not invent a cultural fact, a translation or a date.</li>
                  <li>It will not flatten regional variation into one “correct” version.</li>
                  <li>It will not read out restricted material you have filtered away.</li>
                  <li>If your notebook is thin, it tells you to go and record it.</li>
                </ul>
              </div>
            </div>
          )}

          {messages.map((m) =>
            m.role === 'user' ? (
              <div className="iq-msg iq-msg-user" key={m.id}>
                <span className="iq-msg-avatar" aria-hidden>
                  {profile?.avatarEmoji ?? '🙂'}
                </span>
                <p>{m.question}</p>
              </div>
            ) : (
              <div className="iq-msg iq-msg-ai" key={m.id}>
                <span className="iq-msg-avatar" aria-hidden>
                  🧠
                </span>
                <div className="iq-msg-body">
                  {m.pending && (
                    <p className="iq-thinking">
                      Reading {filter ? `${selected.size} selected source(s)` : `${stats.sources} sources`}…
                    </p>
                  )}
                  {m.error && <p className="iq-error">{m.error}</p>}
                  {m.answer && (
                    <>
                      <div className="iq-answer-head">
                        <span className={`iq-mode-badge iq-mode-${m.mode}`}>
                          {m.mode === 'cloud-grounded' ? '☁️ Cloud-grounded' : m.mode === 'cloud-unavailable' ? '⚠️ Fell back to device' : '📵 On-device'}
                        </span>
                        {m.answer.grounded && <ConfidenceBadge value={m.answer.confidence} />}
                        <span className="pill" title="Retrieval time">
                          {m.answer.tookMs} ms
                        </span>
                        <span className="pill" title="Intent detected">
                          {m.answer.intent}
                        </span>
                      </div>
                      {m.mode === 'cloud-grounded' && m.validation && (
                        <p className="iq-validated">
                          ✅ Cloud text accepted: {Math.round(m.validation.groundedRatio * 100)}% of sentences cited,{' '}
                          {m.validation.citations.length} citation(s) resolved against supplied passages.
                        </p>
                      )}
                      {m.mode === 'on-device' && m.validation && !m.validation.ok && (
                        <p className="iq-rejected">
                          ⛔ Cloud draft rejected on your device: {m.validation.issues[0]?.detail} The extractive answer below is used instead.
                        </p>
                      )}
                      <AnswerBlocks a={m.answer} />
                      {m.answer.grounded && (
                        <details className="iq-source-list-detail">
                          <summary>
                            {m.answer.citations.length} source(s) behind this answer · {m.answer.independentSources} independent
                          </summary>
                          <ol className="iq-cite-list">
                            {m.answer.citations.map((c) => (
                              <li key={c.n}>
                                <CitationChip c={c} />
                                <span className="iq-cite-list-title">
                                  {c.kindEmoji} {c.sourceTitle} — {c.label}
                                </span>
                                <span className={`iq-trust iq-trust-${c.trust}`}>{c.trustLabel}</span>
                                <button type="button" className="btn btn-xs btn-ghost" onClick={() => go(c.route.replace(/^#\/?/, ''))}>
                                  Open ↗
                                </button>
                              </li>
                            ))}
                          </ol>
                        </details>
                      )}
                      <div className="iq-answer-actions">
                        <button type="button" className="btn btn-xs" onClick={() => saveAsNote(m.answer!)}>
                          📋 Copy with citations
                        </button>
                        <button type="button" className="btn btn-xs btn-ghost" onClick={() => void shareAnswer(m.answer!)}>
                          📤 Share
                        </button>
                        <button
                          type="button"
                          className="btn btn-xs btn-ghost"
                          onClick={() => {
                            update((p) => bump(p, 'ingqondoAsks'));
                            go(`studio?q=${encodeURIComponent(m.question ?? '')}`);
                          }}
                        >
                          🎛️ Turn into study material
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            ),
          )}
          <div ref={bottomRef} />

          <form
            className="iq-composer"
            onSubmit={(e) => {
              e.preventDefault();
              void ask(draft);
            }}
          >
            <input
              className="input iq-composer-input"
              placeholder={selected.size ? `Ask ${selected.size} selected source(s)…` : 'Ask your archive…'}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              aria-label="Ask Ingqondo"
              disabled={busy}
            />
            <button type="submit" className="btn btn-primary" disabled={busy || !draft.trim()}>
              {busy ? 'Reading…' : 'Ask'}
            </button>
          </form>
          <p className="iq-composer-hint">
            Grounded in your notebook only. Nothing is sent anywhere {cloudMode ? 'unless cloud grounding is on — and even then citations are re-checked here first' : 'in on-device mode'}.
          </p>
        </section>
      </div>

      {openSource && <SourceInspector source={openSource} onClose={() => setOpenSource(null)} />}
    </div>
  );
}

function SourceInspector({ source, onClose }: { source: Source; onClose: () => void }) {
  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div className="modal iq-inspector" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={`Source: ${source.title}`}>
        <div className="modal-head">
          <h2>
            {SOURCE_KIND_INFO[source.kind].emoji} {source.title}
          </h2>
          <button type="button" className="btn btn-sm btn-ghost" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <dl className="iq-inspect-facts">
          <dt>Type</dt>
          <dd>{SOURCE_KIND_INFO[source.kind].label}</dd>
          <dt>Trust</dt>
          <dd>{TRUST_LABEL[source.trust]}</dd>
          {source.culture && (
            <>
              <dt>Culture</dt>
              <dd>{source.culture}</dd>
            </>
          )}
          {source.region && (
            <>
              <dt>Region</dt>
              <dd>{source.region}</dd>
            </>
          )}
          {source.access && (
            <>
              <dt>Access</dt>
              <dd>{source.access}</dd>
            </>
          )}
          <dt>Passages</dt>
          <dd>{source.spans.length}</dd>
        </dl>
        <h3>Extractable facts</h3>
        <div className="iq-table-wrap">
          <table className="iq-table">
            <tbody>
              {Object.entries(source.facts)
                .filter(([, v]) => v !== '' && v !== false)
                .slice(0, 24)
                .map(([k, v]) => (
                  <tr key={k}>
                    <th>{k}</th>
                    <td>{String(v)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-primary" onClick={() => go(source.route.replace(/^#\/?/, ''))}>
            Open source ↗
          </button>
        </div>
      </div>
    </div>
  );
}
