import { useEffect, useMemo, useState } from 'react';
import { go } from '../../router';
import { useApp } from '../../state/store';
import {
  complete,
  explainEdit,
  registerHints,
  reviewSubmission,
  suggestCorrections,
  suggestCultureNote,
  exampleFor,
  nearHomophones,
  tidy,
  useNotebook,
  type ReviewResult,
} from '../../lib/ai';
import type { ArchiveItem } from '../../types';

/**
 * Composition Copilot — lives inside the contribution form the way Copilot
 * lives inside an editor: it watches what you are typing and offers
 * completions, corrections and a pre-publish review, without ever taking the
 * keyboard over.
 *
 * The suggestions are drawn from the notebook itself, so each one is also a
 * citation. That is the difference between this and a generic model: it cannot
 * offer you a fluent isiZulu sentence it invented, because it only offers what
 * your own archive already says.
 */
export interface CopilotDraft {
  title: string;
  description: string;
  transcript: string;
  translation: string;
  speaker: string;
  tags: string;
  access: ArchiveItem['access'];
  consent: ArchiveItem['consent'];
  lang?: string;
  region?: string;
  audioSeconds?: number;
  kind?: string;
}

export default function CopilotPanel({
  draft,
  onApply,
  onTidy,
}: {
  draft: CopilotDraft;
  onApply: (patch: Partial<CopilotDraft>) => void;
  onTidy?: (field: 'transcript' | 'description') => void;
}) {
  const { items, questions } = useApp();
  const nb = useNotebook(items, questions);
  const [tab, setTab] = useState<'assist' | 'review' | 'enrich'>('assist');
  const [focusText, setFocusText] = useState('');
  const [prevText, setPrevText] = useState('');
  const [notes, setNotes] = useState<string[]>([]);

  const working = draft.transcript || draft.description;

  // Track edits so we can explain what changed in grounding terms.
  useEffect(() => {
    if (!working) return;
    const t = setTimeout(() => {
      if (prevText && prevText !== working) {
        setNotes(explainEdit(nb.corpus, prevText, working).slice(0, 4));
      }
      setPrevText(working);
    }, 700);
    return () => clearTimeout(t);
  }, [working, prevText, nb]);

  const completions = useMemo(() => (focusText.trim() ? complete(nb.corpus, nb.model, focusText, 5) : []), [nb, focusText]);
  const corrections = useMemo(() => (working ? suggestCorrections(nb.corpus, nb.model, working, 6) : []), [nb, working]);
  const register = useMemo(() => (working ? registerHints(nb.corpus, working) : []), [nb, working]);
  const enrich = useMemo(() => (working ? suggestCultureNote(nb.corpus, working, 3) : []), [nb, working]);
  const review: ReviewResult = useMemo(
    () =>
      reviewSubmission({
        title: draft.title,
        description: draft.description,
        transcript: draft.transcript,
        translation: draft.translation,
        speaker: draft.speaker,
        region: draft.region,
        lang: draft.lang,
        tags: draft.tags.split(',').map((t) => t.trim()).filter(Boolean),
        access: draft.access,
        consent: draft.consent,
        kind: draft.kind,
        audioSeconds: draft.audioSeconds,
      }),
    [draft],
  );

  const applyCorrection = (from: string, to: string) => {
    const patch: Partial<CopilotDraft> = {};
    if (draft.transcript.includes(from)) patch.transcript = replaceWord(draft.transcript, from, to);
    if (draft.description.includes(from)) patch.description = replaceWord(draft.description, from, to);
    onApply(patch);
  };

  return (
    <aside className="iq-copilot" aria-label="Composition copilot">
      <div className="iq-copilot-head">
        <strong>🪶 Copilot</strong>
        <span className="iq-mode-badge">On-device</span>
      </div>

      <div className="iq-studio-tabs iq-copilot-tabs" role="tablist">
        {(
          [
            { id: 'assist', label: 'Assist', emoji: '✍️' },
            { id: 'review', label: `Review ${review.verdict === 'blocked' ? '⛔' : review.verdict === 'needs-work' ? '⚠️' : '✅'}`, emoji: '🛡️' },
            { id: 'enrich', label: 'Enrich', emoji: '🌍' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={`iq-studio-tab ${tab === t.id ? 'active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            <span aria-hidden>{t.emoji}</span> {t.label}
          </button>
        ))}
      </div>

      {tab === 'assist' && (
        <div className="iq-copilot-body">
          <label className="iq-field">
            <span>Continue this sentence</span>
            <input
              className="input"
              value={focusText}
              onChange={(e) => setFocusText(e.target.value)}
              placeholder="Type the start of a sentence…"
              aria-label="Text to complete"
            />
          </label>
          {completions.length > 0 && (
            <div className="iq-completions">
              {completions.map((c, i) => (
                <button
                  key={i}
                  type="button"
                  className="iq-completion"
                  onClick={() => {
                    onApply({ transcript: `${draft.transcript}${draft.transcript && !/\s$/.test(draft.transcript) ? ' ' : ''}${c.text}` });
                    setFocusText(`${focusText} ${c.text}`.trim());
                  }}
                  title={c.why}
                >
                  <span className="iq-completion-text">{c.text}</span>
                  <span className="iq-completion-why">{c.why}</span>
                  {c.cite && (
                    <span
                      className="iq-completion-cite"
                      role="link"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        go(c.cite!.route.replace(/^#\/?/, ''));
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.stopPropagation();
                          go(c.cite!.route.replace(/^#\/?/, ''));
                        }
                      }}
                    >
                      {c.cite.title} ↗
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}

          {corrections.length > 0 && (
            <div className="iq-corrections">
              <h4>Spelling &amp; diacritics</h4>
              {corrections.map((c, i) => (
                <div className="iq-correction" key={i}>
                  <span className="iq-correction-pair">
                    <s>{c.from}</s> → <strong>{c.to}</strong>
                  </span>
                  <span className={`iq-correction-kind ${c.kind}`}>{c.kind}</span>
                  <p>{c.reason}</p>
                  <div className="iq-wb-actions">
                    <button type="button" className="btn btn-xs btn-primary" onClick={() => applyCorrection(c.from, c.to)}>
                      Apply
                    </button>
                    {c.cite && (
                      <button type="button" className="btn btn-xs btn-ghost" onClick={() => go(c.cite!.route.replace(/^#\/?/, ''))}>
                        See it in {c.cite.title} ↗
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {register.length > 0 && (
            <div className="iq-register">
              <h4>Respect register</h4>
              {register.map((h, i) => (
                <div className="iq-register-item" key={i}>
                  <span>
                    You wrote <strong>“{h.found}”</strong>. Consider <strong>{h.suggest}</strong>.
                  </span>
                  <p>{h.why}</p>
                  {h.cite && (
                    <button type="button" className="btn btn-xs btn-ghost" onClick={() => go(h.cite!.route.replace(/^#\/?/, ''))}>
                      Attested in {h.cite.title} ↗
                    </button>
                  )}
                </div>
              ))}
              <p className="iq-mode-note">Copilot never rewrites your words. It shows the attested formal form and you decide.</p>
            </div>
          )}

          {notes.length > 0 && (
            <div className="iq-edit-notes">
              <h4>About your last edit</h4>
              <ul>
                {notes.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="iq-wb-actions">
            <button
              type="button"
              className="btn btn-xs btn-ghost"
              onClick={() => {
                if (onTidy) onTidy(draft.transcript ? 'transcript' : 'description');
                else
                  onApply({
                    transcript: draft.transcript ? tidy(draft.transcript) : draft.transcript,
                    description: draft.description ? tidy(draft.description) : draft.description,
                  });
              }}
              title="Normalise spacing and punctuation only — never your words"
            >
              🧹 Tidy spacing &amp; punctuation
            </button>
          </div>
        </div>
      )}

      {tab === 'review' && (
        <div className="iq-copilot-body">
          <div className={`iq-review-verdict ${review.verdict}`}>
            <span className="iq-review-score">{review.score}</span>
            <span>
              <strong>
                {review.verdict === 'ready' ? '✅ Ready to submit' : review.verdict === 'needs-work' ? '⚠️ Needs work' : '⛔ Blocked'}
              </strong>
              <span className="iq-mode-note">
                {review.issues.filter((i) => i.severity === 'blocker').length} blocker(s),{' '}
                {review.issues.filter((i) => i.severity === 'warning').length} warning(s)
              </span>
            </span>
          </div>
          {review.issues.length > 0 && (
            <ul className="iq-review-issues">
              {review.issues.map((i) => (
                <li key={i.id} className={`iq-review-${i.severity}`}>
                  <strong>{i.title}</strong>
                  <p>{i.detail}</p>
                  {i.fix && <p className="iq-review-fix">→ {i.fix}</p>}
                  <span className="mono iq-review-rule">{i.rule}</span>
                </li>
              ))}
            </ul>
          )}
          {review.passed.length > 0 && (
            <details className="iq-review-passed">
              <summary>{review.passed.length} checks passed</summary>
              <ul>
                {review.passed.map((p, i) => (
                  <li key={i}>✓ {p}</li>
                ))}
              </ul>
            </details>
          )}
          <p className="iq-mode-note">
            These are the governance rules from the app's own ethics policy, run against your draft before you submit — POPIA consent, IK Act
            restricted content, CARE attribution.
          </p>
        </div>
      )}

      {tab === 'enrich' && (
        <div className="iq-copilot-body">
          <ExampleLookup nb={nb} />
          {enrich.length > 0 ? (
            <div className="iq-enrich">
              <h4>Cited context you could add</h4>
              {enrich.map((e, i) => (
                <div className="iq-enrich-item" key={i}>
                  <strong>{e.label}</strong>
                  <p>“{e.text}”</p>
                  <div className="iq-wb-actions">
                    <button
                      type="button"
                      className="btn btn-xs"
                      onClick={() => onApply({ description: `${draft.description}${draft.description ? ' ' : ''}${e.text}` })}
                    >
                      Append to description
                    </button>
                    <button type="button" className="btn btn-xs btn-ghost" onClick={() => go(e.cite.route.replace(/^#\/?/, ''))}>
                      {e.cite.title} ↗
                    </button>
                  </div>
                  <span className="iq-mode-note">{e.cite.trust}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="iq-mode-note">
              Write a little more and Copilot will look for culture notes, respect protocols and morals in your notebook that back up what you are
              recording.
            </p>
          )}
        </div>
      )}
    </aside>
  );
}

function ExampleLookup({ nb }: { nb: ReturnType<typeof useNotebook> }) {
  const [term, setTerm] = useState('');
  const example = useMemo(() => (term.trim().length > 2 ? exampleFor(nb.corpus, term.trim()) : undefined), [nb, term]);
  const homophones = useMemo(() => (term.trim().length > 2 ? nearHomophones(nb.corpus, term.trim(), 4) : []), [nb, term]);
  return (
    <div className="iq-lookup">
      <label className="iq-field">
        <span>Look up a word in your notebook</span>
        <input className="input" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="e.g. ilobolo, umngqusho, sawubona" aria-label="Word to look up" />
      </label>
      {example && (
        <p className="iq-lookup-example">
          “{example.sentence}”
          <button type="button" className="btn btn-xs btn-ghost" onClick={() => go(example.cite.route.replace(/^#\/?/, ''))}>
            {example.cite.title} ↗
          </button>
        </p>
      )}
      {homophones.length > 0 && (
        <p className="iq-mode-note">
          Similar in your notebook: {homophones.map((h) => `${h.word} (${Math.round(h.similarity * 100)}%)`).join(', ')} — useful if you are unsure of
          the spelling.
        </p>
      )}
    </div>
  );
}

function replaceWord(text: string, from: string, to: string): string {
  const esc = from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return text.replace(new RegExp(`\\b${esc}\\b`, 'g'), to);
}
