import { useApp } from '../state/store';
import { back, go } from '../router';
import type { LangCode } from '../types';
import { LANG_BY_CODE } from '../content/languages';
import { CONCEPT_BY_ID, UNITS, phrasesFor } from '../content/phrases';
import { findPronunciation } from '../lib/audio';
import SpeakButton from '../components/SpeakButton';

export default function Phrasebook({ lang }: { lang: LangCode }) {
  const { items, progress } = useApp();
  const language = LANG_BY_CODE[lang];
  if (!language) return null;
  const recordedCount = phrasesFor(lang).filter((p) => findPronunciation(items, p.id)).length;

  return (
    <div className="stack">
      <div className="row between">
        <button className="btn ghost" onClick={() => back('learn')}>‹ Back</button>
        <span className="small muted">{recordedCount}/{phrasesFor(lang).length} phrases have a human voice</span>
      </div>
      <section className="card">
        <h1>📒 {language.name} phrasebook</h1>
        <p className="muted small">
          Tap 🎙️ to record how <i>you</i> say a phrase. Recordings from first-language speakers become the audio for everyone’s lessons
          once shared — and earn you XP.
        </p>
      </section>
      {UNITS.map((u) => (
        <section key={u.id} className="card">
          <h3>{u.emoji} {u.title}</h3>
          <ul className="phrase-list">
            {phrasesFor(lang, u.conceptIds).map((p) => {
              const box = progress.phraseStats[p.id]?.box ?? 0;
              return (
                <li key={p.id}>
                  <span className="emoji">{CONCEPT_BY_ID[p.conceptId].emoji}</span>
                  <span className="grow">
                    <b>{p.text}</b>
                    <span className="muted small block">{p.english}</span>
                    {p.note && <span className="small block note">{p.note}</span>}
                  </span>
                  <span className="dots" title={`Strength ${box}/5`}>
                    {[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= box ? 'on' : ''} />)}
                  </span>
                  <SpeakButton phrase={p} />
                  <button className="icon-btn" title="Record your pronunciation" onClick={() => go(`contribute?kind=pronunciation&phrase=${encodeURIComponent(p.id)}`)}>
                    🎙️
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <p className="muted small center">
        Seed phrases are drafts awaiting verification by language custodians. Spot a mistake or a regional variant? Record it and add a note.
      </p>
    </div>
  );
}
