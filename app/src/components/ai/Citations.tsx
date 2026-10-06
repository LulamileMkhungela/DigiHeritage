import { useMemo, useState } from 'react';
import { go } from '../../router';
import type { Citation, GroundedAnswer, Block } from '../../lib/ai';
import { VERDICT_INFO } from '../../lib/ai';
import type { ConsensusResult } from '../../lib/ai';

/**
 * A citation chip. Clicking it does two things at once: it opens the source at
 * the exact passage (NotebookLM's most useful gesture), and it shows the trust
 * level, because in heritage work *who said it* is part of the answer.
 */
export function CitationChip({ c, onOpen, compact }: { c: Citation; onOpen?: (c: Citation) => void; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="iq-cite-wrap">
      <button
        type="button"
        className={`iq-cite ${compact ? 'iq-cite-compact' : ''}`}
        title={`${c.sourceTitle} · ${c.label} · ${c.trustLabel}`}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
          onOpen?.(c);
        }}
        aria-label={`Citation ${c.n}: ${c.sourceTitle}, ${c.label}`}
      >
        {c.n}
      </button>
      {open && (
        <span className="iq-cite-pop" role="dialog" aria-label={`Source ${c.n}`}>
          <span className="iq-cite-pop-head">
            <span aria-hidden>{c.kindEmoji}</span>
            <strong>{c.sourceTitle}</strong>
          </span>
          <span className="iq-cite-pop-label">{c.label}</span>
          <span className="iq-cite-pop-quote">“{c.quote}”</span>
          <span className="iq-cite-pop-meta">
            <span className={`iq-trust iq-trust-${c.trust}`}>{c.trustLabel}</span>
            {c.culture && <span className="iq-cite-pop-culture">🌍 {c.culture}</span>}
            {c.year && <span className="iq-cite-pop-culture">📅 {c.year}</span>}
          </span>
          <button type="button" className="btn btn-sm" onClick={() => go(c.route.replace(/^#\/?/, ''))}>
            Open passage →
          </button>
        </span>
      )}
    </span>
  );
}

/** Inline `[n]` markers inside a sentence, rendered as chips. */
export function CitedText({ text, citations }: { text: string; citations: Citation[] }) {
  const parts = useMemo(() => text.split(/(\[\d{1,3}\])/g), [text]);
  return (
    <>
      {parts.map((p, i) => {
        const m = p.match(/^\[(\d{1,3})\]$/);
        if (!m) return <span key={i}>{renderBold(p)}</span>;
        const c = citations.find((x) => x.n === Number(m[1]));
        return c ? <CitationChip key={i} c={c} compact /> : <span key={i}>{p}</span>;
      })}
    </>
  );
}

function renderBold(s: string) {
  const parts = s.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) => (p.startsWith('**') && p.endsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong> : <span key={i}>{p}</span>));
}

export function ConfidenceBadge({ value, label }: { value: number; label?: string }) {
  const pct = Math.round(value * 100);
  const cls = pct >= 70 ? 'ok' : pct >= 40 ? 'mid' : 'low';
  return (
    <span className={`iq-confidence iq-confidence-${cls}`} title="How strongly the retrieved evidence supports this answer">
      <span className="iq-confidence-bar">
        <span style={{ width: `${pct}%` }} />
      </span>
      {label ?? `${pct}% evidence`}
    </span>
  );
}

/** Renders the blocks of a grounded answer. */
export function AnswerBlocks({ a }: { a: GroundedAnswer }) {
  if (!a.grounded) {
    return (
      <div className="iq-refusal">
        <div className="iq-refusal-emoji" aria-hidden>🤲</div>
        <p>{a.refusal}</p>
        {a.gaps.length > 0 && (
          <p className="iq-refusal-gaps">
            Terms with no evidence in your notebook: <strong>{a.gaps.join(', ')}</strong>
          </p>
        )}
        <div className="iq-refusal-actions">
          <button type="button" className="btn btn-sm" onClick={() => go('contribute?kind=oral-history')}>
            🎙️ Record it yourself
          </button>
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => go('indaba')}>
            💬 Ask the Indaba
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="iq-blocks">
      {a.blocks.map((b, i) => (
        <AnswerBlock key={i} block={b} a={a} />
      ))}
    </div>
  );
}

function AnswerBlock({ block: b, a }: { block: Block; a: GroundedAnswer }) {
  switch (b.type) {
    case 'lead':
      return (
        <p className="iq-lead">
          <CitedText text={b.text} citations={a.citations} />
        </p>
      );
    case 'bullets':
      return (
        <ul className="iq-bullets">
          {b.items.map((it, i) => (
            <li key={i}>
              <CitedText text={it.text} citations={a.citations} />
              {it.cites.map((n) => {
                const c = a.citations.find((x) => x.n === n);
                return c ? <CitationChip key={n} c={c} compact /> : null;
              })}
            </li>
          ))}
        </ul>
      );
    case 'steps':
      return (
        <ol className="iq-steps">
          {b.items.map((s) => (
            <li key={s.n}>
              <span className="iq-step-n">{s.n}</span>
              <span className="iq-step-body">
                <span className="iq-step-label">{s.label}</span>
                <CitedText text={s.text} citations={a.citations} />
                {s.cites.map((n) => {
                  const c = a.citations.find((x) => x.n === n);
                  return c ? <CitationChip key={n} c={c} compact /> : null;
                })}
              </span>
            </li>
          ))}
        </ol>
      );
    case 'timeline':
      return (
        <div className="iq-timeline">
          {b.items.map((t, i) => (
            <div className="iq-timeline-row" key={i}>
              <span className="iq-timeline-year">{t.year}</span>
              <span className="iq-timeline-text">
                {t.text}
                {t.cites.map((n) => {
                  const c = a.citations.find((x) => x.n === n);
                  return c ? <CitationChip key={n} c={c} compact /> : null;
                })}
              </span>
            </div>
          ))}
        </div>
      );
    case 'table':
      return (
        <div className="iq-table-wrap">
          <table className="iq-table">
            <thead>
              <tr>
                {b.head.map((h, i) => (
                  <th key={i}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((r, i) => (
                <tr key={i}>
                  {r.map((cell, j) => (
                    <td key={j}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'quote':
      return (
        <blockquote className="iq-quote">
          <p>{b.text}</p>
          <footer>
            — {b.attribution}
            {b.cites.map((n) => {
              const c = a.citations.find((x) => x.n === n);
              return c ? <CitationChip key={n} c={c} compact /> : null;
            })}
          </footer>
        </blockquote>
      );
    case 'conflict':
      return (
        <div className="iq-conflict">
          <div className="iq-conflict-head">⚖️ {b.text}</div>
          {b.sides.map((s, i) => (
            <div className="iq-conflict-side" key={i}>
              {s.label}
              {s.cites.map((n) => {
                const c = a.citations.find((x) => x.n === n);
                return c ? <CitationChip key={n} c={c} compact /> : null;
              })}
            </div>
          ))}
        </div>
      );
    case 'gap':
      return (
        <p className="iq-gap">
          <span aria-hidden>🕳️</span> {b.text}
        </p>
      );
    default:
      return null;
  }
}

export function ConsensusMeter({ result }: { result: ConsensusResult }) {
  const info = VERDICT_INFO[result.verdict];
  return (
    <div className="iq-meter">
      <div className="iq-meter-head">
        <span className="iq-meter-emoji" aria-hidden>
          {info.emoji}
        </span>
        <strong style={{ color: info.color }}>{info.label}</strong>
        <span className="iq-meter-grade" title={result.gradeWhy}>
          Grade {result.evidenceGrade}
        </span>
      </div>
      <div className="iq-meter-bar" role="img" aria-label={`${result.meter}% agreement`}>
        <span className="iq-meter-support" style={{ width: `${result.supportPct}%` }} />
        <span className="iq-meter-contrast" style={{ width: `${result.contrastPct}%` }} />
      </div>
      <div className="iq-meter-legend">
        <span>🟢 {result.supportPct}% support</span>
        <span>🔴 {result.contrastPct}% contrast</span>
      </div>
      <p className="iq-meter-blurb">{info.blurb}</p>
      {result.variationNotError && (
        <p className="iq-meter-variation">
          ℹ️ This looks like <strong>regional variation</strong>, not error. Different communities do it differently — record both rather than
          choosing one.
        </p>
      )}
      <div className="iq-meter-stats">
        <span>
          <strong>{result.independent}</strong> independent sources
        </span>
        <span>
          <strong>{result.corroboration}</strong> distinct speakers/regions
        </span>
        <span>
          <strong>{result.total}</strong> passages read
        </span>
      </div>
      <p className="iq-meter-why">{result.gradeWhy}</p>
    </div>
  );
}

export function TrustPill({ trust }: { trust: string }) {
  return <span className={`iq-trust iq-trust-${trust}`}>{label(trust)}</span>;
}

function label(trust: string): string {
  return (
    {
      'custodian-verified': 'Custodian-verified',
      curated: 'Curated & sourced',
      'community-endorsed': 'Community-endorsed',
      personal: 'Personal record',
      unverified: 'Unverified',
    } as Record<string, string>
  )[trust] ?? trust;
}
