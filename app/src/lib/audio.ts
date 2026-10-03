import { useCallback, useEffect, useRef, useState } from 'react';
import type { ArchiveItem, LangCode } from '../types';

const MIME_CANDIDATES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];

export function pickMime(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  return MIME_CANDIDATES.find((m) => MediaRecorder.isTypeSupported(m));
}

export const recordingSupported = () =>
  typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';

export interface Recording {
  blob: Blob;
  mime: string;
  durationSec: number;
  url: string;
}

/** Microphone recorder with a live input level (0..1) for a simple VU meter. */
export function useRecorder(maxSeconds = 15 * 60) {
  const [state, setState] = useState<'idle' | 'recording' | 'paused' | 'done' | 'error'>('idle');
  const [elapsed, setElapsed] = useState(0);
  const [level, setLevel] = useState(0);
  const [error, setError] = useState<string>();
  const [recording, setRecording] = useState<Recording>();

  const mediaRef = useRef<MediaRecorder>();
  const chunks = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream>();
  const timer = useRef<number>();
  const raf = useRef<number>();
  const ctxRef = useRef<AudioContext>();
  const startedAt = useRef(0);
  const accumulated = useRef(0);

  const cleanup = useCallback(() => {
    window.clearInterval(timer.current);
    if (raf.current) cancelAnimationFrame(raf.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    ctxRef.current?.close().catch(() => undefined);
    ctxRef.current = undefined;
    setLevel(0);
  }, []);

  useEffect(() => cleanup, [cleanup]);

  const start = useCallback(async () => {
    setError(undefined);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      streamRef.current = stream;
      const mime = pickMime();
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : undefined);
      chunks.current = [];
      rec.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      rec.onstop = () => {
        const type = rec.mimeType || mime || 'audio/webm';
        const blob = new Blob(chunks.current, { type });
        const durationSec = accumulated.current;
        setRecording({ blob, mime: type, durationSec, url: URL.createObjectURL(blob) });
        setState('done');
        cleanup();
      };
      mediaRef.current = rec;
      rec.start(1000);
      accumulated.current = 0;
      startedAt.current = performance.now();
      setElapsed(0);
      setState('recording');

      timer.current = window.setInterval(() => {
        if (mediaRef.current?.state !== 'recording') return;
        const secs = accumulated.current + (performance.now() - startedAt.current) / 1000;
        setElapsed(secs);
        if (secs >= maxSeconds) stop();
      }, 250);

      // Level meter
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        const ctx = new Ctx();
        ctxRef.current = ctx;
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        src.connect(analyser);
        const data = new Uint8Array(analyser.fftSize);
        const tick = () => {
          analyser.getByteTimeDomainData(data);
          let sum = 0;
          for (const v of data) sum += ((v - 128) / 128) ** 2;
          setLevel(Math.min(1, Math.sqrt(sum / data.length) * 4));
          raf.current = requestAnimationFrame(tick);
        };
        tick();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Microphone unavailable');
      setState('error');
      cleanup();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleanup, maxSeconds]);

  const pause = useCallback(() => {
    if (mediaRef.current?.state === 'recording') {
      mediaRef.current.pause();
      accumulated.current += (performance.now() - startedAt.current) / 1000;
      setState('paused');
    }
  }, []);

  const resume = useCallback(() => {
    if (mediaRef.current?.state === 'paused') {
      mediaRef.current.resume();
      startedAt.current = performance.now();
      setState('recording');
    }
  }, []);

  const stop = useCallback(() => {
    const rec = mediaRef.current;
    if (!rec || rec.state === 'inactive') return;
    if (rec.state === 'recording') accumulated.current += (performance.now() - startedAt.current) / 1000;
    rec.stop();
  }, []);

  const reset = useCallback(() => {
    if (recording) URL.revokeObjectURL(recording.url);
    setRecording(undefined);
    setElapsed(0);
    setState('idle');
  }, [recording]);

  return { state, elapsed, level, error, recording, start, pause, resume, stop, reset };
}

// ------------------------------------------------------------------ playback

const BCP47: Partial<Record<LangCode, string>> = {
  zu: 'zu-ZA', xh: 'xh-ZA', af: 'af-ZA', nso: 'nso-ZA', tn: 'tn-ZA', st: 'st-ZA', ts: 'ts-ZA', ss: 'ss-ZA', ve: 've-ZA', nr: 'nr-ZA', en: 'en-ZA',
};

export function findPronunciation(items: ArchiveItem[], phraseId: string): ArchiveItem | undefined {
  const rank = { 'custodian-verified': 2, 'community-endorsed': 1, unverified: 0 } as const;
  return items
    .filter((i) => i.kind === 'pronunciation' && i.phraseId === phraseId && i.audio?.blob)
    .sort((a, b) => rank[b.verification] - rank[a.verification] || b.endorsements - a.endorsements)[0];
}

function ttsVoice(lang: LangCode): SpeechSynthesisVoice | undefined {
  if (typeof speechSynthesis === 'undefined') return undefined;
  const tag = BCP47[lang]?.toLowerCase();
  if (!tag) return undefined;
  const base = tag.split('-')[0];
  return speechSynthesis.getVoices().find((v) => v.lang.toLowerCase() === tag || v.lang.toLowerCase().split(/[-_]/)[0] === base);
}

export function canSpeak(items: ArchiveItem[], phraseId: string, lang: LangCode): 'recording' | 'tts' | null {
  if (findPronunciation(items, phraseId)) return 'recording';
  if (ttsVoice(lang)) return 'tts';
  return null;
}

let current: HTMLAudioElement | undefined;

/** Play a human recording if the community has one; otherwise device TTS if it supports the language. */
export function speak(items: ArchiveItem[], phraseId: string, lang: LangCode, text: string): boolean {
  const rec = findPronunciation(items, phraseId);
  if (rec?.audio?.blob) {
    current?.pause();
    const url = URL.createObjectURL(rec.audio.blob);
    current = new Audio(url);
    current.onended = () => URL.revokeObjectURL(url);
    void current.play();
    return true;
  }
  const voice = ttsVoice(lang);
  if (voice) {
    const u = new SpeechSynthesisUtterance(text.replace('…', ''));
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = 0.85;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
    return true;
  }
  return false;
}

/** Gentle wooden board click sound via Web Audio API. */
export function playClick(): void {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.05);
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.06);
  } catch {
    // AudioContext blocked or not supported
  }
}

/** Celebratory win chime via Web Audio API. */
export function playFanfare(): void {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = ctx.currentTime + idx * 0.1;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.25, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  } catch {
    // AudioContext blocked
  }
}
