import { useApp } from '../state/store';
import { canSpeak, speak } from '../lib/audio';
import type { Phrase } from '../types';

export default function SpeakButton({ phrase, size = 'md' }: { phrase: Phrase; size?: 'md' | 'lg' }) {
  const { items } = useApp();
  const mode = canSpeak(items, phrase.id, phrase.lang);
  if (!mode) return null;
  return (
    <button
      type="button"
      className={`speak ${size}`}
      onClick={(e) => {
        e.stopPropagation();
        speak(items, phrase.id, phrase.lang, phrase.text);
      }}
      title={mode === 'recording' ? 'Play community recording' : 'Play device voice (may be imperfect)'}
      aria-label="Play pronunciation"
    >
      🔊{mode === 'tts' && <small>TTS</small>}
    </button>
  );
}
