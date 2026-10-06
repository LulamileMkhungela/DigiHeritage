import { useMemo, useState } from 'react';
import { useApp } from '../state/store';
import { back, go } from '../router';
import type { ArchiveItem, LangCode } from '../types';
import { LANG_BY_CODE } from '../content/languages';
import { CONCEPT_BY_ID, phrasesFor } from '../content/phrases';
import { shuffle } from '../lib/ids';
import { blobUrl } from '../lib/image';
import { bump } from '../lib/progress';
import { speak } from '../lib/audio';

interface Q {
  image?: Blob;
  emoji?: string;
  answer: string;
  english: string;
  options: string[];
  phraseId?: string;
  item?: ArchiveItem;
}

function buildQuestions(lang: LangCode, items: ArchiveItem[], n = 8): Q[] {
  const phrases = phrasesFor(lang).filter((p) => CONCEPT_BY_ID[p.conceptId]?.emoji && !p.text.includes('…'));
  const pics = items.filter((i) => i.kind === 'picture' && i.image?.blob && i.lang === lang);
  const words = Array.from(new Set([...phrases.map((p) => p.text), ...pics.map((p) => p.title)]));
  const distract = (answer: string) => shuffle(words.filter((w) => w !== answer)).slice(0, 3);
  const fromPics: Q[] = pics.map((i) => ({ image: i.image!.blob, answer: i.title, english: i.translation ?? '', options: shuffle([i.title, ...distract(i.title)]), item: i }));
  const fromEmoji: Q[] = phrases.map((p) => ({ emoji: CONCEPT_BY_ID[p.conceptId].emoji, answer: p.text, english: p.english, options: shuffle([p.text, ...distract(p.text)]), phraseId: p.id }));
  // community photos first (they are the point), topped up with picture-concepts
  return [...shuffle(fromPics), ...shuffle(fromEmoji)].slice(0, n).sort(() => Math.random() - 0.5);
}

export default function Pictures() {
  const { profile, items, award } = useApp();
  const lang = (profile?.learningLang ?? 'zu') as LangCode;
  const [tab, setTab] = useState<'play' | 'dictionary'>('play');
  const [round, setRound] = useState(0);
  const questions = useMemo(() => buildQuestions(lang, items), [lang, round]); // eslint-disable-line react-hooks/exhaustive-deps
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string>();
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);
  const pictures = items.filter((i) => i.kind === 'picture' && i.image?.blob);

  const q = questions[idx];

  const choose = (o: string) => {
    if (picked) return;
    setPicked(o);
    const ok = o === q.answer;
    if (ok) {
      setCorrect((c) => c + 1);
      award(0, undefined, (p) => bump(p, 'picture'));
      if (q.phraseId) speak(items, q.phraseId, lang, q.answer);
    }
  };

  const next = () => {
    if (idx + 1 < questions.length) {
      setIdx(idx + 1);
      setPicked(undefined);
    } else {
      award(correct * 5 + 10, 'Picture Match complete');
      setDone(true);
    }
  };

  const restart = () => {
    setRound((r) => r + 1);
    setIdx(0);
    setPicked(undefined);
    setCorrect(0);
    setDone(false);
  };

  return (
    <div className="stack">
      <button className="btn ghost self-start" onClick={() => back('play')}>‹ Play</button>
      <section className="card">
        <h1>🖼️ Picture Dictionary</h1>
        <p className="small muted">A community-made visual dictionary: snap an everyday object, name it in your language, record how it’s said. No AI and no internet needed — and it works for every language, including ones big tech doesn’t support.</p>
        <div className="chip-row">
          <button className={`chip ${tab === 'play' ? 'on' : ''}`} onClick={() => setTab('play')}>🎮 Picture Match</button>
          <button className={`chip ${tab === 'dictionary' ? 'on' : ''}`} onClick={() => setTab('dictionary')}>📖 Dictionary ({pictures.length})</button>
          <button className="chip" onClick={() => go('contribute?kind=picture')}>📸 Add a picture word</button>
        </div>
      </section>

      {tab === 'play' && !done && q && (
        <section className="card exercise">
          <p className="eyebrow">{idx + 1}/{questions.length} · What is this in {LANG_BY_CODE[lang].name}?</p>
          <div className="prompt">
            {q.image ? <img src={blobUrl(q.image)} alt="Guess the word" className="quiz-photo" /> : <span className="giant-emoji" aria-label="picture">{q.emoji}</span>}
          </div>
          <div className="options">
            {q.options.map((o) => {
              const cls = !picked ? '' : o === q.answer ? 'right' : o === picked ? 'wrong' : 'dim';
              return <button key={o} className={`option ${cls}`} onClick={() => choose(o)} disabled={!!picked}>{o}</button>;
            })}
          </div>
          {picked && (
            <div className={`feedback ${picked === q.answer ? 'ok' : 'bad'}`}>
              <b>{picked === q.answer ? 'Correct!' : `It’s “${q.answer}”`}</b>{q.english && <span className="small"> — {q.english}</span>}
              {q.item && <button className="link small" onClick={() => go(`item/${q.item!.id}`)}>View entry</button>}
              <button className="btn primary" onClick={next} autoFocus>Continue</button>
            </div>
          )}
        </section>
      )}

      {tab === 'play' && done && (
        <section className="card center celebrate">
          <div className="confetti" aria-hidden>🖼️</div>
          <h2>{correct}/{questions.length} correct</h2>
          <div className="row gap center">
            <button className="btn primary" onClick={restart}>Play again</button>
            <button className="btn" onClick={() => go('contribute?kind=picture')}>📸 Add a picture word</button>
          </div>
        </section>
      )}

      {tab === 'dictionary' && (
        <section className="card">
          {pictures.length === 0 ? (
            <div className="center stack-sm">
              <p>No picture words yet. Be the first — photograph a pot, a plant, a tool, a dish…</p>
              <button className="btn primary" onClick={() => go('contribute?kind=picture')}>📸 Add a picture word</button>
            </div>
          ) : (
            <div className="pic-grid">
              {pictures.map((p) => (
                <button key={p.id} className="pic" onClick={() => go(`item/${p.id}`)}>
                  <img src={blobUrl(p.image!.blob)} alt={p.title} loading="lazy" />
                  <b>{p.title}</b>
                  <span className="small muted">{LANG_BY_CODE[p.lang]?.name}{p.translation ? ` · ${p.translation}` : ''}</span>
                </button>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
