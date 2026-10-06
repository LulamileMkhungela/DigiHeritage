/**
 * Ingqondo — DigiHeritage's heritage-intelligence layer.
 *
 * One facade over the modules, plus the React hook that builds and caches the
 * corpus from live app state. Everything here runs on-device; the only network
 * call in the whole layer is the optional, validated cloud adapter in llm.ts.
 *
 * What was taken from where (see docs/13 for the full matrix):
 *   NotebookLM   → grounded chat with clickable citations, Studio outputs
 *                  (mind map, timeline, FAQ, study guide, briefing, flashcards,
 *                  quiz, audio overview, slides), source selection.
 *   Elicit       → systematic screening with inclusion/exclusion criteria,
 *                  auditable per-item decisions with triggering reason and
 *                  supporting quote, custom-column extraction matrix, PRISMA
 *                  counts, CSV export.
 *   Consensus    → agreement meter, evidence grading, citation graph, and a
 *                  regional-variation reading that Consensus itself lacks.
 *   Copilot      → inline completions from your own corpus, corrections against
 *                  your own vocabulary, respect-register hints, pre-publish
 *                  review, explain-this-edit.
 *   Figma AI     → motif/component library, theme generator, design system.
 *   Visily       → sketch/photo → editable design (here: bead grid).
 *   Uizard       → one prompt → a multi-block, multi-source artifact.
 *   v0           → prompt → a *working* screen, conversational iteration,
 *                  versioning, fork/export.
 *   Claude       → artifacts panel: generated output renders live beside the
 *                  chat and stays attached to its citations.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ArchiveItem, Question } from '../../types';
import { Corpus, buildCorpus, SOURCE_KIND_INFO, TRUST_LABEL, TRUST_RANK, type Source, type Span, type SourceKind, type TrustLevel } from './corpus';
import { retrieve, similarSources, pickProcedure, type RetrievalFilter, type SpanHit, type RetrievalResult } from './retrieve';
import { answerQuestion, detectIntent, detectConflict, toMarkdown, polarityOf, type GroundedAnswer, type Citation, type Block, type Intent } from './grounding';
import {
  measureConsensus,
  buildCitationGraph,
  VERDICT_INFO,
  type ConsensusResult,
  type CitationGraph,
  type GraphNode,
  type GraphEdge,
  type EvidenceItem,
  type RegionRow,
  type Verdict,
} from './consensus';
import {
  screen,
  applyOverride,
  extract,
  defaultColumns,
  toCsv,
  screeningToCsv,
  download,
  PRESETS,
  presetCriteria,
  type Criterion,
  type ScreeningRun,
  type ExtractionColumn,
  type ExtractionMatrix,
  type ScreeningDecision,
  type PrismaCounts,
  type CriterionCheck,
} from './screening';
import {
  extractTopics,
  buildMindMap,
  buildTimeline,
  buildFaq,
  buildStudyGuide,
  buildBriefing,
  buildFlashcards,
  buildQuiz,
  buildAudioOverview,
  buildSlides,
  buildReport,
  summarize,
  AUDIO_FORMAT_INFO,
  HOSTS,
  type Topic,
  type MindNode,
  type TimelineEntry,
  type FaqEntry,
  type StudyGuide,
  type StudySection,
  type BriefingDoc,
  type Flashcard,
  type Quiz,
  type QuizQuestion,
  type AudioOverview,
  type AudioFormat,
  type AudioTurn,
  type Slide,
  type ReportKind,
} from './studio';
import {
  NgramModel,
  complete,
  suggestCorrections,
  registerHints,
  reviewSubmission,
  diffWords,
  explainEdit,
  suggestCultureNote,
  exampleFor,
  nearHomophones,
  editDistance,
  diacriticVariants,
  tidy,
  type Completion,
  type Correction,
  type RegisterHint,
  type ReviewResult,
  type ReviewIssue,
  type DiffOp,
  type Enrichment,
} from './copilot';
import {
  parsePrompt,
  designScreen,
  refineScreen,
  versionOf,
  planFor,
  packPlanFor,
  specToJson,
  specFromJson,
  topicSuggestions,
  retrieveProgressive,
  type ScreenSpec,
  type SpecVersion,
  type PromptIntent,
  type Block as ScreenBlock,
  type BlockType,
} from './autodesign';
import {
  patternFromText,
  paletteFromText,
  patternFromImage,
  generatePattern,
  themeForCulture,
  readPattern,
  detectMotif,
  patternToSvg,
  patternToDataUrl,
  patternToPng,
  patternToText,
  patternFromText_,
  nearestBead,
  MOTIFS,
  colorById,
  type PatternSpec,
  type PatternReading,
  type BeadTheme,
  type MotifId,
} from './patterns';
import {
  ask,
  probeProvider,
  resetProviderProbe,
  buildContext,
  validateAnswer,
  SYSTEM_INSTRUCTIONS,
  DEFAULT_PROVIDER,
  type AiMode,
  type AiStatus,
  type ContextPassage,
  type ValidatedAnswer,
  type ValidationIssue,
  type AskResult,
} from './llm';

// ------------------------------------------------------------------ notebook

export interface Notebook {
  corpus: Corpus;
  model: NgramModel;
  builtAt: string;
  /** Signature used to decide whether a rebuild is needed. */
  signature: string;
}

export function signatureOf(items: ArchiveItem[], questions: Question[]): string {
  const itemSig = items
    .map((i) => `${i.id}:${i.updatedAt}:${i.verification}:${i.endorsements}:${i.title.length}:${(i.transcript ?? '').length}`)
    .join('|');
  const qSig = questions.map((q) => `${q.id}:${q.answers.length}:${q.answers.reduce((n, a) => n + a.votes.length, 0)}`).join('|');
  return `${items.length}:${questions.length}:${hash(itemSig)}:${hash(qSig)}`;
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) >>> 0;
  return h >>> 0;
}

export function buildNotebook(items: ArchiveItem[], questions: Question[]): Notebook {
  const corpus = buildCorpus({ items, questions });
  return { corpus, model: new NgramModel(corpus), builtAt: new Date().toISOString(), signature: signatureOf(items, questions) };
}

/**
 * The corpus is expensive to build (~30k words of content), so we cache it on
 * the signature and only rebuild when the archive actually changed.
 */
const cache = new Map<string, Notebook>();

export function useNotebook(items: ArchiveItem[], questions: Question[]): Notebook {
  const signature = useMemo(() => signatureOf(items, questions), [items, questions]);
  const ref = useRef<Notebook>();
  if (!ref.current || ref.current.signature !== signature) {
    const hit = cache.get(signature);
    ref.current = hit ?? buildNotebook(items, questions);
    cache.set(signature, ref.current);
    // Keep the cache small.
    if (cache.size > 4) {
      const oldest = cache.keys().next().value;
      if (oldest && oldest !== signature) cache.delete(oldest);
    }
  }
  return ref.current;
}

// ------------------------------------------------------------------ chat state

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  question?: string;
  answer?: GroundedAnswer;
  mode?: AiMode;
  validation?: ValidatedAnswer;
  cloudText?: string;
  passages?: ContextPassage[];
  at: string;
  pending?: boolean;
  error?: string;
}

export interface IngqondoApi {
  notebook: Notebook;
  /** Ask with cloud grounding when available, else on-device. */
  ask: (question: string, opts?: { filter?: RetrievalFilter; localOnly?: boolean }) => Promise<AskResult>;
  /** On-device only, synchronous. */
  askLocal: (question: string, opts?: { filter?: RetrievalFilter }) => GroundedAnswer;
  search: (query: string, opts?: { k?: number; filter?: RetrievalFilter }) => RetrievalResult;
  similar: (sourceId: string, limit?: number) => { id: string; score: number }[];
  consensus: (claim: string, filter?: RetrievalFilter) => ConsensusResult;
  graph: (opts?: { maxNodes?: number; seed?: string }) => CitationGraph;
  screen: (run: ScreeningRun, sourceId: string, to: 'include' | 'exclude', reason: string, by: string) => ScreeningRun;
  status: AiStatus | null;
}

export function useIngqondo(items: ArchiveItem[], questions: Question[]): IngqondoApi {
  const notebook = useNotebook(items, questions);
  const [status, setStatus] = useState<AiStatus | null>(null);

  useEffect(() => {
    let alive = true;
    void probeProvider().then((s) => {
      if (alive) setStatus(s);
    });
    return () => {
      alive = false;
    };
  }, [notebook.signature]);

  return useMemo<IngqondoApi>(
    () => ({
      notebook,
      ask: (question, opts) => ask(notebook.corpus, question, { filter: opts?.filter, localOnly: opts?.localOnly }),
      askLocal: (question, opts) => answerQuestion(notebook.corpus, question, { filter: opts?.filter }),
      search: (query, opts) => retrieve(notebook.corpus, query, opts),
      similar: (sourceId, limit) => similarSources(notebook.corpus, sourceId, limit),
      consensus: (claim, filter) => measureConsensus(notebook.corpus, claim, filter),
      graph: (opts) => buildCitationGraph(notebook.corpus, opts),
      screen: (run, sourceId, to, reason, by) => applyOverride(run, sourceId, to, reason, by),
      status,
    }),
    [notebook, status],
  );
}

// ------------------------------------------------------------------ audio playback

export interface AudioPlayerState {
  playing: boolean;
  turn: number;
  /** 0..1 within the current utterance. */
  progress: number;
  voiceA?: string;
  voiceB?: string;
  supported: boolean;
}

/**
 * Play an Audio Overview with two distinct device voices. This is the offline
 * equivalent of NotebookLM's Audio Overview: no synthesis service, no data,
 * and it works on a shared phone.
 */
export function useAudioOverview(overview: AudioOverview | null) {
  const [state, setState] = useState<AudioPlayerState>({
    playing: false,
    turn: 0,
    progress: 0,
    supported: canSpeakHere(),
  });
  const stopRef = useRef(false);

  useEffect(() => {
    return () => {
      stopRef.current = true;
      if (canSpeakHere()) window.speechSynthesis.cancel();
    };
  }, []);

  const voices = useMemo(() => {
    if (!canSpeakHere()) return { a: undefined, b: undefined };
    const all = window.speechSynthesis.getVoices();
    const en = all.filter((v) => v.lang.toLowerCase().startsWith('en'));
    const pool = en.length >= 2 ? en : all;
    // Prefer two different-sounding voices so the hosts are distinguishable.
    const a = pool.find((v) => /female|woman|zira|samantha|google uk english female|karen|mo/i.test(v.name)) ?? pool[0];
    const b = pool.find((v) => v !== a && /male|man|david|daniel|google uk english male|lee|guy/i.test(v.name)) ?? pool.find((v) => v !== a) ?? pool[0];
    return { a, b };
  }, [overview]);

  const play = async (from = 0) => {
    if (!overview || !state.supported) return;
    stopRef.current = false;
    setState((s) => ({ ...s, playing: true, turn: from, voiceA: voices.a?.name, voiceB: voices.b?.name }));
    for (let i = from; i < overview.turns.length; i++) {
      if (stopRef.current) break;
      const turn = overview.turns[i];
      setState((s) => ({ ...s, turn: i }));
      await speakTurn(turn, turn.speaker === 'A' ? voices.a : voices.b);
      if (stopRef.current) break;
    }
    setState((s) => ({ ...s, playing: false, progress: 1 }));
  };

  const stop = () => {
    stopRef.current = true;
    if (canSpeakHere()) window.speechSynthesis.cancel();
    setState((s) => ({ ...s, playing: false, progress: 0 }));
  };

  return { state, play, stop, resume: play };
}

/**
 * Some environments define `speechSynthesis` as undefined rather than omitting
 * it, so `'speechSynthesis' in window` is not a safe test on its own.
 */
function canSpeakHere(): boolean {
  return typeof window !== 'undefined' && typeof window.speechSynthesis !== 'undefined' && typeof window.SpeechSynthesisUtterance !== 'undefined';
}

function speakTurn(turn: AudioTurn, voice?: SpeechSynthesisVoice): Promise<void> {
  return new Promise((resolve) => {
    if (!canSpeakHere()) return resolve();
    const u = new SpeechSynthesisUtterance(turn.text);
    if (voice) {
      u.voice = voice;
      u.lang = voice.lang;
    }
    // Two hosts should not sound identical in rate either.
    u.rate = turn.speaker === 'A' ? 1.0 : 0.94;
    u.pitch = turn.speaker === 'A' ? 1.0 : 0.88;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    window.speechSynthesis.speak(u);
  });
}

// ------------------------------------------------------------------ re-exports

export {
  // corpus
  Corpus,
  buildCorpus,
  SOURCE_KIND_INFO,
  TRUST_LABEL,
  TRUST_RANK,
  // retrieval
  retrieve,
  similarSources,
  pickProcedure,
  retrieveProgressive,
  // grounding
  answerQuestion,
  detectIntent,
  detectConflict,
  toMarkdown,
  polarityOf,
  // consensus
  measureConsensus,
  buildCitationGraph,
  VERDICT_INFO,
  // screening
  screen,
  applyOverride,
  extract,
  defaultColumns,
  toCsv,
  screeningToCsv,
  download,
  PRESETS,
  presetCriteria,
  // studio
  extractTopics,
  buildMindMap,
  buildTimeline,
  buildFaq,
  buildStudyGuide,
  buildBriefing,
  buildFlashcards,
  buildQuiz,
  buildAudioOverview,
  buildSlides,
  buildReport,
  summarize,
  AUDIO_FORMAT_INFO,
  HOSTS,
  // copilot
  NgramModel,
  complete,
  suggestCorrections,
  registerHints,
  reviewSubmission,
  diffWords,
  explainEdit,
  suggestCultureNote,
  exampleFor,
  nearHomophones,
  editDistance,
  diacriticVariants,
  tidy,
  // autodesign
  parsePrompt,
  designScreen,
  refineScreen,
  versionOf,
  planFor,
  packPlanFor,
  specToJson,
  specFromJson,
  topicSuggestions,
  // patterns
  patternFromText,
  paletteFromText,
  patternFromImage,
  generatePattern,
  themeForCulture,
  readPattern,
  detectMotif,
  patternToSvg,
  patternToDataUrl,
  patternToPng,
  patternToText,
  patternFromText_,
  nearestBead,
  MOTIFS,
  colorById,
  // llm
  ask,
  probeProvider,
  resetProviderProbe,
  buildContext,
  validateAnswer,
  SYSTEM_INSTRUCTIONS,
  DEFAULT_PROVIDER,
};

export type {
  Source,
  Span,
  SourceKind,
  TrustLevel,
  SpanHit,
  RetrievalFilter,
  RetrievalResult,
  GroundedAnswer,
  Citation,
  Block,
  Intent,
  ConsensusResult,
  CitationGraph,
  GraphNode,
  GraphEdge,
  EvidenceItem,
  RegionRow,
  Verdict,
  Criterion,
  ScreeningRun,
  ScreeningDecision,
  PrismaCounts,
  CriterionCheck,
  ExtractionColumn,
  ExtractionMatrix,
  Topic,
  MindNode,
  TimelineEntry,
  FaqEntry,
  StudyGuide,
  BriefingDoc,
  Flashcard,
  Quiz,
  QuizQuestion,
  StudySection,
  AudioOverview,
  AudioFormat,
  AudioTurn,
  Slide,
  ReportKind,
  Completion,
  Correction,
  RegisterHint,
  ReviewResult,
  ReviewIssue,
  DiffOp,
  Enrichment,
  ScreenSpec,
  SpecVersion,
  PromptIntent,
  ScreenBlock,
  BlockType,
  PatternSpec,
  PatternReading,
  BeadTheme,
  MotifId,
  AiMode,
  AiStatus,
  ContextPassage,
  ValidatedAnswer,
  ValidationIssue,
  AskResult,
};
