import { useMemo, useState } from 'react';
import { useApp } from '../state/store';
import { go, back } from '../router';
import type { CategoryId, Question, Answer, LangCode } from '../types';
import { CATEGORIES, CATEGORY_BY_ID } from '../content/categories';
import { CULTURES, CULTURE_BY_ID } from '../content/cultures';
import { LANG_BY_CODE } from '../content/languages';
import { uid } from '../lib/ids';
import { bump } from '../lib/progress';
import { syncQuestions } from '../lib/sync';
import { db } from '../lib/db';

export default function Indaba({ questionId }: { questionId?: string }) {
  const { profile, questions, saveQuestions, award, toast, online } = useApp();
  const [topicFilter, setTopicFilter] = useState<CategoryId | 'all'>('all');
  const [qSearch, setQSearch] = useState('');
  const [showAskForm, setShowAskForm] = useState(false);

  // New question form state
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [topic, setTopic] = useState<CategoryId>('language');
  const [culture, setCulture] = useState<string>('');
  const [lang] = useState<LangCode>(profile?.learningLang ?? 'zu');

  // Answer form state (when viewing single question)
  const [answerText, setAnswerText] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string>();

  const activeQuestion = questionId ? questions.find((q) => q.id === questionId) : undefined;

  const filtered = useMemo(() => {
    const needle = qSearch.trim().toLowerCase();
    return questions.filter((q) => {
      if (topicFilter !== 'all' && q.topic !== topicFilter) return false;
      if (needle) {
        const text = [q.title, q.body ?? '', q.askedBy, ...(q.answers?.map((a) => a.body) ?? [])].join(' ').toLowerCase();
        return text.includes(needle);
      }
      return true;
    });
  }, [questions, topicFilter, qSearch]);

  if (!profile) return null;

  const handleAsk = async () => {
    const t = title.trim();
    if (!t) return toast('Please enter a question title', '⚠️');

    const newQ: Question = {
      id: uid('q'),
      title: t,
      body: body.trim() || undefined,
      topic,
      culture: culture || undefined,
      lang,
      askedBy: profile.name,
      device: profile.deviceId,
      createdAt: new Date().toISOString(),
      answers: [],
      origin: 'local',
    };

    const next = [newQ, ...questions];
    await saveQuestions(next);
    award(10, 'Asked an Indaba question', (p) => bump(p, 'ask'));
    setTitle('');
    setBody('');
    setShowAskForm(false);
    toast('Question posted to Indaba', '💬');
    go(`indaba/${newQ.id}`);
  };

  const handlePostAnswer = async () => {
    if (!activeQuestion) return;
    const ans = answerText.trim();
    if (ans.length < 5) return toast('Answer is too short', '⚠️');

    const newA: Answer = {
      id: uid('ans'),
      questionId: activeQuestion.id,
      body: ans,
      by: profile.name,
      device: profile.deviceId,
      createdAt: new Date().toISOString(),
      votes: [profile.deviceId],
      origin: 'local',
    };

    const updatedQ: Question = {
      ...activeQuestion,
      answers: [...(activeQuestion.answers || []), newA],
    };

    const next = questions.map((q) => (q.id === activeQuestion.id ? updatedQ : q));
    await saveQuestions(next);
    award(20, 'Answered an Indaba question', (p) => {
      const b = bump(p, 'ask');
      return {
        ...b,
        counters: {
          ...b.counters,
          indabaAnswers: (b.counters.indabaAnswers ?? 0) + 1,
        },
      };
    });
    setAnswerText('');
    toast('Answer posted! +20 XP', '💡');
  };

  const handleVote = async (answerId: string) => {
    if (!activeQuestion) return;
    const updatedAnswers = (activeQuestion.answers || []).map((a) => {
      if (a.id !== answerId) return a;
      const hasVoted = a.votes?.includes(profile.deviceId);
      const votes = hasVoted
        ? (a.votes || []).filter((d) => d !== profile.deviceId)
        : [...(a.votes || []), profile.deviceId];
      return { ...a, votes };
    });

    const updatedQ = { ...activeQuestion, answers: updatedAnswers };
    await saveQuestions(questions.map((q) => (q.id === activeQuestion.id ? updatedQ : q)));
  };

  const handleAccept = async (answerId: string) => {
    if (!activeQuestion) return;
    const isAsker = activeQuestion.device === profile.deviceId;
    if (!isAsker && !profile.custodian) {
      return toast('Only the person who asked (or a custodian) can accept an answer', '⚠️');
    }

    const updatedQ: Question = {
      ...activeQuestion,
      acceptedId: activeQuestion.acceptedId === answerId ? undefined : answerId,
    };
    await saveQuestions(questions.map((q) => (q.id === activeQuestion.id ? updatedQ : q)));
    toast('Marked as accepted answer', '⭐');
  };

  const sync = async () => {
    setSyncing(true);
    setSyncMsg(undefined);
    try {
      const since = await db.get<string>('lastQuestionsPull');
      const res = await syncQuestions(questions, since);
      await saveQuestions(res.list);
      await db.set('lastQuestionsPull', res.serverTime);
      setSyncMsg(`Synced: sent ${res.pushed}, received ${res.pulled} question(s)/answer(s).`);
      toast('Indaba updated', '🔄');
    } catch (e) {
      setSyncMsg(`Sync unavailable offline: ${e instanceof Error ? e.message : e}. Questions travel in heritage packs.`);
    } finally {
      setSyncing(false);
    }
  };

  // Single Question & Answers view
  if (activeQuestion) {
    const topicInfo = CATEGORY_BY_ID[activeQuestion.topic];
    const cultInfo = activeQuestion.culture ? CULTURE_BY_ID[activeQuestion.culture] : undefined;
    const isAsker = activeQuestion.device === profile.deviceId;

    return (
      <div className="stack">
        <button className="btn ghost self-start" onClick={() => back('indaba')}>‹ All questions</button>

        {/* Question Header */}
        <article className="card">
          <div className="row between">
            <span className="tag" style={{ background: '#fef3e9', color: 'var(--accent)', fontWeight: 700 }}>
              {topicInfo?.emoji} {topicInfo?.label}
            </span>
            <span className="small muted">{new Date(activeQuestion.createdAt).toLocaleDateString()}</span>
          </div>

          <h1 style={{ fontSize: '1.35rem', margin: '8px 0' }}>{activeQuestion.title}</h1>
          {activeQuestion.body && <p className="pre" style={{ margin: '8px 0 12px' }}>{activeQuestion.body}</p>}

          <div className="row between center" style={{ borderTop: '1px solid var(--line)', paddingTop: 10, marginTop: 12 }}>
            <span className="small muted">Asked by <b>{activeQuestion.askedBy}</b> {cultInfo && `· ${cultInfo.name}`}</span>
            {activeQuestion.lang && <span className="tag">{LANG_BY_CODE[activeQuestion.lang]?.name}</span>}
          </div>
        </article>

        {/* Answers List */}
        <section className="card">
          <div className="row between">
            <h3>💬 Answers ({activeQuestion.answers?.length ?? 0})</h3>
            <span className="small muted">Community advice</span>
          </div>

          {(!activeQuestion.answers || activeQuestion.answers.length === 0) ? (
            <p className="small muted" style={{ margin: '12px 0' }}>No answers yet. Share your knowledge below!</p>
          ) : (
            <div className="stack-sm" style={{ marginTop: 12 }}>
              {activeQuestion.answers.map((ans) => {
                const isAccepted = activeQuestion.acceptedId === ans.id;
                const hasVoted = ans.votes?.includes(profile.deviceId);
                const voteCount = ans.votes?.length ?? 0;

                return (
                  <div
                    key={ans.id}
                    className="card"
                    style={{
                      background: isAccepted ? '#fbfdf8' : '#fff',
                      borderLeft: isAccepted ? '5px solid #2f7d4f' : '1px solid var(--line)',
                      padding: '14px',
                    }}
                  >
                    {isAccepted && (
                      <span className="tag" style={{ background: '#e5f4ea', color: '#137333', marginBottom: 6, display: 'inline-block' }}>
                        ⭐ Accepted Answer
                      </span>
                    )}

                    <p className="pre" style={{ margin: '4px 0 12px', lineHeight: 1.6 }}>{ans.body}</p>

                    <div className="row between center">
                      <span className="small muted">Answered by <b>{ans.by}</b> · {new Date(ans.createdAt).toLocaleDateString()}</span>
                      <div className="row gap center">
                        <button
                          className={`chip small ${hasVoted ? 'on' : ''}`}
                          style={{ padding: '3px 8px' }}
                          onClick={() => handleVote(ans.id)}
                          title="Vote this answer as helpful"
                        >
                          👍 {voteCount}
                        </button>
                        {(isAsker || profile.custodian) && (
                          <button
                            className="btn ghost small"
                            onClick={() => handleAccept(ans.id)}
                            title="Mark as accepted answer"
                          >
                            {isAccepted ? 'Unmark' : '⭐ Accept'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Post an Answer Form */}
        <section className="card form">
          <h3>Your Answer</h3>
          <p className="small muted">Share your family tradition, knowledge, or advice respectfully.</p>
          <textarea
            className="input"
            rows={4}
            value={answerText}
            onChange={(e) => setAnswerText(e.target.value)}
            placeholder="Write your answer here…"
          />
          <div className="row between">
            <button
              className="btn"
              onClick={() => go(`contribute?title=${encodeURIComponent(`Evidence for: ${activeQuestion.title}`)}`)}
            >
              🎙️ Record oral evidence
            </button>
            <button className="btn primary" onClick={handlePostAnswer} disabled={!answerText.trim()}>
              Post answer (+20 XP)
            </button>
          </div>
        </section>
      </div>
    );
  }

  // Browse all questions
  return (
    <div className="stack">
      <section className="card">
        <div className="row between">
          <div>
            <h1>💬 Indaba Community Q&A</h1>
            <p className="small muted">Ask cultural questions, share knowledge, and learn from elders and peers.</p>
          </div>
          <button className="btn primary" onClick={() => setShowAskForm(!showAskForm)}>
            {showAskForm ? '✕ Close' : '＋ Ask a question'}
          </button>
        </div>

        {/* Ask Question Form Drawer */}
        {showAskForm && (
          <section className="card form" style={{ background: '#fffdf9', borderColor: 'var(--accent)', marginTop: 14 }}>
            <h3>Ask the Community</h3>
            <label>
              Question title
              <input
                className="input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. How do you properly greet in-laws in Sepedi?"
              />
            </label>

            <label>
              More context (optional)
              <textarea
                className="input"
                rows={3}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Add any specific context, family background, or details…"
              />
            </label>

            <div className="grid2">
              <label>
                Topic category
                <select className="input" value={topic} onChange={(e) => setTopic(e.target.value as CategoryId)}>
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>{c.emoji} {c.label}</option>
                  ))}
                </select>
              </label>

              <label>
                Culture (optional)
                <select className="input" value={culture} onChange={(e) => setCulture(e.target.value)}>
                  <option value="">All cultures</option>
                  {CULTURES.map((c) => (
                    <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>
                  ))}
                </select>
              </label>
            </div>

            <button className="btn primary big" onClick={handleAsk} disabled={!title.trim()}>
              Post question (+10 XP)
            </button>
          </section>
        )}

        <input
          className="input"
          placeholder="Search questions (e.g. clan names, umngqusho, morabaraba rules)…"
          value={qSearch}
          onChange={(e) => setQSearch(e.target.value)}
        />

        <div className="chip-row">
          <button className={`chip ${topicFilter === 'all' ? 'on' : ''}`} onClick={() => setTopicFilter('all')}>All topics</button>
          {CATEGORIES.slice(0, 6).map((c) => (
            <button
              key={c.id}
              className={`chip ${topicFilter === c.id ? 'on' : ''}`}
              onClick={() => setTopicFilter(c.id)}
            >
              {c.emoji} {c.label}
            </button>
          ))}
        </div>
      </section>

      {/* Sync bar */}
      <div className="row between center" style={{ padding: '0 4px' }}>
        <span className="small muted">{filtered.length} question(s)</span>
        <div className="row gap center">
          {syncMsg && <span className="small muted">{syncMsg}</span>}
          {online && (
            <button className="btn ghost small" onClick={sync} disabled={syncing}>
              {syncing ? 'Syncing…' : '🔄 Sync with community'}
            </button>
          )}
        </div>
      </div>

      {/* Questions List */}
      <div className="list">
        {filtered.map((q) => {
          const topInfo = CATEGORY_BY_ID[q.topic];
          const ansCount = q.answers?.length ?? 0;
          const hasAccepted = !!q.acceptedId;

          return (
            <button key={q.id} className="list-item" onClick={() => go(`indaba/${q.id}`)}>
              <span className="emoji">{topInfo?.emoji ?? '💬'}</span>
              <span className="grow left">
                <b>{q.title}</b>
                <span className="small muted block">
                  Asked by {q.askedBy} · {topInfo?.label} {q.culture && `· ${CULTURE_BY_ID[q.culture]?.name}`}
                </span>
                <span className="tags" style={{ marginTop: 4 }}>
                  <span className="tag">{ansCount} answer(s)</span>
                  {hasAccepted && <span className="tag" style={{ background: '#e5f4ea', color: '#137333' }}>⭐ Answered</span>}
                </span>
              </span>
              <span className="chev">›</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
