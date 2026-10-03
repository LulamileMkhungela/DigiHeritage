import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../state/store';
import { back, go } from '../router';
import type { LangCode, Phrase } from '../types';
import { LANG_BY_CODE, STARTER_LANGS } from '../content/languages';
import { SCENARIOS, buildScenario } from '../content/conversations';
import { canSpeak, speak } from '../lib/audio';
import { bump, recordAnswer } from '../lib/progress';

function NpcLine({ phrase, who, emoji, autoPlay }: { phrase: Phrase; who: string; emoji: string; autoPlay?: boolean }) {
  const { items } = useApp();
  const [showEn, setShowEn] = useState(false);
  const mode = canSpeak(items, phrase.id, phrase.lang);
  useEffect(() => {
    if (autoPlay && mode === 'recording') speak(items, phrase.id, phrase.lang, phrase.text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phrase.id]);
  return (
    <div className="bubble npc">
      <span className="bubble-who">{emoji} {who}</span>
      <span className="bubble-text">{phrase.text}</span>
      <span className="row gap">
        {mode && <button className="link small" onClick={() => speak(items, phrase.id, phrase.lang, phrase.text)}>🔊 {mode === 'recording' ? 'Hear it' : 'Hear (TTS)'}</button>}
        <button className="link small" onClick={() => setShowEn((s) => !s)}>{showEn ? phrase.english : 'Translate'}</button>
      </span>
    </div>
  );
}

export function ConversationList() {
  const { profile, progress, saveProfile } = useApp();
  if (!profile) return null;
  const lang = LANG_BY_CODE[profile.learningLang];
  return (
    <div className="stack">
      <button className="btn ghost self-start" onClick={() => back('play')}>‹ Play</button>
      <section className="card">
        <h1>💬 Conversations</h1>
        <p className="muted small">Role-play real situations in {lang.name}. The other person speaks with a community recording when one exists. No hearts, no penalties — just practice.</p>
        <div className="lang-switch">
          {STARTER_LANGS.map((l) => (
            <button key={l.code} className={`chip ${l.code === lang.code ? 'on' : ''}`} style={{ ['--lc' as string]: l.color }} onClick={() => saveProfile({ ...profile, learningLang: l.code })}>{l.name}</button>
          ))}
        </div>
      </section>
      {SCENARIOS.map((s) => {
        const best = progress.completedUnits[`${lang.code}:talk-${s.id}`];
        return (
          <button key={s.id} className="card action-card" onClick={() => go(`play/talk/${s.id}`)}>
            <span className="big-emoji">{s.emoji}</span>
            <span className="grow left">
              <b>{s.title}</b>
              <span className="small muted block">{s.setting}</span>
            </span>
            <span className="small muted">{best ? `✓ ×${best}` : 'Start'}</span>
          </button>
        );
      })}
    </div>
  );
}

export default function Conversation({ id }: { id: string }) {
  const { profile, award } = useApp();
  const scenario = SCENARIOS.find((s) => s.id === id);
  const lang = (profile?.learningLang ?? 'zu') as LangCode;
  const [seed] = useState(() => String(Date.now()));
  const built = useMemo(() => (scenario ? buildScenario(scenario, lang, seed) : undefined), [scenario, lang, seed]);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string>();
  const [results, setResults] = useState<boolean[]>([]);
  const [done, setDone] = useState(false);

  if (!scenario || !built || !profile) return <div className="card center"><p>Conversation not found.</p><button className="btn" onClick={() => go('play/talk')}>All conversations</button></div>;

  const turn = built.turns[idx];
  const answered = picked !== undefined;
  const correct = results.filter(Boolean).length;

  const choose = (conceptId: string) => {
    if (answered) return;
    setPicked(conceptId);
    setResults((r) => [...r, conceptId === turn.answer]);
  };

  const next = () => {
    if (idx + 1 < built.turns.length) {
      setIdx(idx + 1);
      setPicked(undefined);
      return;
    }
    const all = results;
    const ok = all.filter(Boolean).length;
    award(ok * 10 + 20, 'Conversation complete', (p) => {
      let n = bump(p, 'convo');
      built.turns.forEach((t, i) => {
        n = recordAnswer(n, `${lang}:${t.answer}`, all[i]);
      });
      const key = `${lang}:talk-${scenario.id}`;
      return { ...n, completedUnits: { ...n.completedUnits, [key]: (n.completedUnits[key] ?? 0) + 1 }, counters: { ...n.counters, conversations: (n.counters.conversations ?? 0) + 1 } };
    });
    setDone(true);
  };

  // chat history of finished turns
  const history = built.turns.slice(0, idx);

  return (
    <div className="stack">
      <div className="lesson-top">
        <button className="icon-btn" onClick={() => back('play/talk')} aria-label="Quit">✕</button>
        <div className="bar grow"><span style={{ width: `${((done ? built.turns.length : idx) / built.turns.length) * 100}%` }} /></div>
        <span className="small muted">{Math.min(idx + 1, built.turns.length)}/{built.turns.length}</span>
      </div>
      <section className="card">
        <p className="eyebrow">{scenario.emoji} {scenario.title} · {LANG_BY_CODE[lang].name}</p>
        <p className="small muted">{scenario.setting}</p>
      </section>

      <div className="chat">
        {history.map((t, i) => (
          <div key={i} className="stack-sm">
            {t.npcPhrase && <NpcLine phrase={t.npcPhrase} who={scenario.npc.name} emoji={scenario.npc.emoji} />}
            {t.type === 'speak' && <div className={`bubble you ${results[i] ? '' : 'missed'}`}>{t.options.find((o) => o.correct)?.label}</div>}
          </div>
        ))}

        {!done && (
          <>
            {turn.npcPhrase && <NpcLine key={idx} phrase={turn.npcPhrase} who={scenario.npc.name} emoji={scenario.npc.emoji} autoPlay />}
            <p className="situation">{turn.situation}</p>
            <div className="options">
              {turn.options.map((o) => {
                const cls = !answered ? '' : o.correct ? 'right' : o.conceptId === picked ? 'wrong' : 'dim';
                return (
                  <button key={o.conceptId} className={`option ${cls}`} onClick={() => choose(o.conceptId)} disabled={answered}>
                    {o.label}
                  </button>
                );
              })}
            </div>
            {answered && (
              <div className={`feedback ${results[results.length - 1] ? 'ok' : 'bad'}`}>
                <b>{results[results.length - 1] ? 'Yebo! Well said.' : `Not quite — the answer is “${turn.options.find((o) => o.correct)?.label}”.`}</b>
                {turn.tip && <p className="small">💡 {turn.tip}</p>}
                <button className="btn primary" onClick={next} autoFocus>Continue</button>
              </div>
            )}
          </>
        )}

        {done && (
          <>
            {built.closing && <NpcLine phrase={built.closing} who={scenario.npc.name} emoji={scenario.npc.emoji} autoPlay />}
            <section className="card center celebrate">
              <div className="confetti" aria-hidden>🎉</div>
              <h2>Conversation complete!</h2>
              <p>{correct} of {built.turns.length} responses spot on</p>
              <div className="row gap center">
                <button className="btn" onClick={() => go('play/talk')}>More conversations</button>
                <button className="btn primary" onClick={() => go('play')}>Done</button>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
