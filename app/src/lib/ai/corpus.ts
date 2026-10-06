/**
 * Ingqondo corpus — one searchable, citable "notebook" built from every piece
 * of real content in the app plus the user's own archive.
 *
 * This is the NotebookLM/Elicit model applied to heritage: the intelligence
 * layer may only speak from sources that exist, and every claim it makes must
 * point back at an exact span the user can open. That matters more here than
 * in a research tool, because a plausible-sounding but invented cultural claim
 * is exactly the harm the app exists to prevent.
 */
import type { ArchiveItem, CategoryId, LangCode, Question } from '../../types';
import { categoryOf, CATEGORY_BY_ID } from '../../content/categories';
import { STORIES } from '../../content/stories';
import { RECIPES } from '../../content/recipes';
import { CEREMONIES } from '../../content/ceremonies';
import { ALL_LIBRARY_WORKS } from '../../content/library';
import { GAMES } from '../../content/games';
import { CULTURES } from '../../content/cultures';
import { PHRASES, CONCEPT_BY_ID } from '../../content/phrases';
import { LANG_BY_CODE } from '../../content/languages';
import { sentences, stripChips, tokenize, tokenizeFolded, isStopword } from './text';

export type SourceKind =
  | 'archive'
  | 'story'
  | 'recipe'
  | 'ceremony'
  | 'library'
  | 'game'
  | 'culture'
  | 'phrase'
  | 'indaba';

export const SOURCE_KIND_INFO: Record<SourceKind, { label: string; emoji: string }> = {
  archive: { label: 'Your archive', emoji: '🗃️' },
  story: { label: 'Story / intsomi', emoji: '🦁' },
  recipe: { label: 'Recipe', emoji: '🍲' },
  ceremony: { label: 'Ceremony', emoji: '💍' },
  library: { label: 'Library work', emoji: '📚' },
  game: { label: 'Heritage game', emoji: '🎯' },
  culture: { label: 'Culture profile', emoji: '🌍' },
  phrase: { label: 'Phrasebook', emoji: '🗣️' },
  indaba: { label: 'Indaba Q&A', emoji: '💬' },
};

/** How much a source may be trusted as evidence. Ordered best → worst. */
export type TrustLevel =
  | 'custodian-verified'
  | 'curated'
  | 'community-endorsed'
  | 'personal'
  | 'unverified';

export const TRUST_RANK: Record<TrustLevel, number> = {
  'custodian-verified': 4,
  curated: 3,
  'community-endorsed': 2,
  personal: 1,
  unverified: 0,
};

export const TRUST_LABEL: Record<TrustLevel, string> = {
  'custodian-verified': 'Custodian-verified',
  curated: 'Curated & sourced',
  'community-endorsed': 'Community-endorsed',
  personal: 'Personal record',
  unverified: 'Unverified',
};

export interface Span {
  id: string;
  /** Display text, vocab-chip markup resolved. */
  text: string;
  /** Human label shown on the citation chip, e.g. "Step 3 · Ivula-mnyango". */
  label: string;
  /** Structural field this span came from (used by the extraction matrix). */
  field: string;
  /** Character offsets into `source.text`, so the reader can highlight it. */
  from: number;
  to: number;
  order: number;
  /** Optional chapter for library works, so the deep link lands in place. */
  chapterId?: string;
  /** Year detected in the span, if any (drives the Timeline studio output). */
  year?: number;
  tokens: string[];
  folded: string[];
  /** Native-language term this span defines, when it looks like a glossary entry. */
  term?: string;
  gloss?: string;
}

export interface Source {
  id: string;
  kind: SourceKind;
  title: string;
  subtitle?: string;
  lang?: LangCode;
  culture?: string;
  category?: CategoryId;
  region?: string;
  trust: TrustLevel;
  endorsements: number;
  access?: ArchiveItem['access'];
  speaker?: string;
  tags: string[];
  /** Assembled plain text; spans index into this. */
  text: string;
  spans: Span[];
  /** Hash route a citation jumps to. */
  route: string;
  createdAt?: string;
  updatedAt?: string;
  /** Structured facts for the Elicit-style extraction matrix. */
  facts: Record<string, string | number | boolean>;
  /** Underlying record id (archive item, story, recipe…) for actions. */
  refId?: string;
}

// ------------------------------------------------------------------ assembly

interface Section {
  field: string;
  label: string;
  text: string;
  chapterId?: string;
}

class SourceBuilder {
  private parts: string[] = [];
  private cursor = 0;
  readonly spans: Span[] = [];

  add(section: Section, opts?: { term?: string; gloss?: string; year?: number }) {
    const text = stripChips(section.text).replace(/\s+/g, ' ').trim();
    if (!text) return this;
    const from = this.cursor;
    // Keep a small gap between sections so offsets stay unambiguous.
    this.parts.push(text);
    this.cursor += text.length + 2;

    const sents = sentences(text);
    const chunks = sents.length > 0 ? sents : [{ text, from: 0, to: text.length }];
    // Long sentences are split into readable ~35-word citation windows.
    for (const s of chunks) {
      const words = s.text.split(' ');
      if (words.length <= 40) {
        this.pushSpan(section, s.text, from + s.from, from + s.to, opts);
      } else {
        let off = s.from;
        for (let i = 0; i < words.length; i += 32) {
          const piece = words.slice(i, i + 32).join(' ');
          this.pushSpan(section, piece, from + off, from + off + piece.length, opts);
          off += piece.length + 1;
        }
      }
    }
    return this;
  }

  private pushSpan(
    section: Section,
    text: string,
    from: number,
    to: number,
    opts?: { term?: string; gloss?: string; year?: number },
  ) {
    const order = this.spans.length;
    const year = opts?.year ?? detectYear(text);
    this.spans.push({
      id: `#${order}`,
      text,
      label: section.label,
      field: section.field,
      from,
      to,
      order,
      chapterId: section.chapterId,
      year,
      tokens: tokenize(text).filter((w) => w.length > 1 && !isStopword(w)),
      folded: tokenizeFolded(text),
      term: opts?.term,
      gloss: opts?.gloss,
    });
  }

  text(): string {
    return this.parts.join('\n\n');
  }
}

const YEAR_RE = /\b(1[5-9]\d{2}|20[0-4]\d)\b/;

export function detectYear(text: string): number | undefined {
  const m = text.match(YEAR_RE);
  return m ? Number(m[1]) : undefined;
}

function trustOf(item: ArchiveItem): TrustLevel {
  if (item.verification === 'custodian-verified') return 'custodian-verified';
  if (item.verification === 'community-endorsed') return 'community-endorsed';
  return item.origin === 'seed' ? 'personal' : 'unverified';
}

// ------------------------------------------------------------------ builders

function archiveSource(item: ArchiveItem): Source {
  const b = new SourceBuilder();
  const cat = categoryOf(item);
  b.add({ field: 'title', label: 'Title', text: item.title });
  if (item.description) b.add({ field: 'description', label: 'Description', text: item.description });
  if (item.transcript) {
    item.transcript
      .split(/\n{2,}/)
      .forEach((para, i) =>
        b.add({ field: 'transcript', label: `Transcript · ¶${i + 1}`, text: para }),
      );
  }
  if (item.translation) b.add({ field: 'translation', label: 'Translation', text: item.translation });
  if (item.recipe) {
    if (item.recipe.ingredients.length)
      b.add({ field: 'ingredients', label: 'Ingredients', text: item.recipe.ingredients.join('; ') });
    item.recipe.steps.forEach((s, i) =>
      b.add({ field: 'steps', label: `Step ${i + 1}`, text: s }),
    );
  }
  if (item.game) {
    b.add({ field: 'players', label: 'Players', text: item.game.players });
    if (item.game.equipment.length)
      b.add({ field: 'equipment', label: 'Equipment', text: item.game.equipment.join('; ') });
    item.game.steps.forEach((s, i) => b.add({ field: 'steps', label: `Step ${i + 1}`, text: s }));
  }
  if (item.chapters?.length)
    b.add({
      field: 'chapters',
      label: 'Interview chapters',
      text: item.chapters.map((c) => `${formatClock(c.t)} ${c.label}`).join('; '),
    });
  if (item.tags.length) b.add({ field: 'tags', label: 'Tags', text: item.tags.join(', ') });

  return {
    id: `archive:${item.id}`,
    kind: 'archive',
    title: item.title,
    subtitle: `${item.speaker}${item.region ? ` · ${item.region}` : ''}`,
    lang: item.lang,
    culture: item.culture,
    category: cat,
    region: item.region,
    trust: trustOf(item),
    endorsements: item.endorsements,
    access: item.access,
    speaker: item.speaker,
    tags: item.tags,
    text: b.text(),
    spans: b.spans.map((s) => ({ ...s, id: `archive:${item.id}${s.id}` })),
    route: `#/item/${item.id}`,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    refId: item.id,
    facts: {
      Title: item.title,
      Kind: item.kind,
      Language: LANG_BY_CODE[item.lang]?.name ?? item.lang,
      Category: CATEGORY_BY_ID[cat]?.label ?? cat,
      Speaker: item.speaker,
      Region: item.region,
      Culture: item.culture ?? '',
      Access: item.access,
      Consent: item.consent.speakerConsented,
      'Consent recorded by': item.consent.recordedBy,
      'Consent date': item.consent.date,
      Verification: item.verification,
      Endorsements: item.endorsements,
      Origin: item.origin,
      Tags: item.tags.join('; '),
      'Has audio': Boolean(item.audio),
      'Audio seconds': item.audio?.durationSec ?? 0,
      'Has image': Boolean(item.image),
      'Has video': Boolean(item.video),
      'Has document': Boolean(item.doc),
      'Has transcript': Boolean(item.transcript?.trim()),
      'Has translation': Boolean(item.translation?.trim()),
      Chapters: item.chapters?.length ?? 0,
      Words: countWords(b.text()),
      'Created': item.createdAt.slice(0, 10),
      'Provenance events': item.provenance.length,
    },
  };
}

function countWords(t: string): number {
  return tokenize(t).length;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function storySources(): Source[] {
  return STORIES.map((st) => {
    const b = new SourceBuilder();
    b.add({ field: 'origin', label: 'Origin', text: st.origin });
    st.body.forEach((p, i) => b.add({ field: 'body', label: `Paragraph ${i + 1}`, text: p }));
    b.add({ field: 'moral', label: 'Moral / lesson', text: st.moral });
    st.questions.forEach((q, i) =>
      b.add({ field: 'questions', label: `Question ${i + 1}`, text: `${q.q} — ${q.options[q.answer]}` }),
    );
    if (st.audioNarration)
      b.add({
        field: 'narration',
        label: 'Narration',
        text: `Told by ${st.audioNarration.speaker}, ${st.audioNarration.durationSec}s`,
      });
    st.videoDemonstration?.scenes.forEach((s, i) =>
      b.add({ field: 'scenes', label: `Scene ${i + 1} · ${s.title}`, text: `${s.visualDesc ?? ''} ${s.caption ?? ''}` }),
    );
    return {
      id: `story:${st.id}`,
      kind: 'story',
      title: st.title,
      subtitle: st.nativeTitle ?? st.culture,
      lang: st.lang,
      culture: st.culture,
      category: 'stories',
      trust: 'curated',
      endorsements: 0,
      tags: [st.category ?? 'folktale', st.culture ?? ''].filter(Boolean),
      text: b.text(),
      spans: b.spans.map((s) => ({ ...s, id: `story:${st.id}${s.id}` })),
      route: `#/story/${st.id}`,
      refId: st.id,
      facts: {
        Title: st.title,
        'Native title': st.nativeTitle ?? '',
        Form: st.category ?? 'folktale',
        Culture: st.culture ?? '',
        Language: st.lang ? LANG_BY_CODE[st.lang].name : '',
        Origin: st.origin,
        Moral: st.moral,
        'Read minutes': st.minutes,
        'Has narration': Boolean(st.audioNarration),
        Narrator: st.audioNarration?.speaker ?? '',
        'Video scenes': st.videoDemonstration?.scenes.length ?? 0,
        Paragraphs: st.body.length,
        Questions: st.questions.length,
        Source: st.source,
      },
    };
  });
}

function recipeSources(): Source[] {
  return RECIPES.map((r) => {
    const b = new SourceBuilder();
    b.add({ field: 'story', label: 'Background', text: r.story });
    if (r.ahead) b.add({ field: 'ahead', label: 'Do ahead', text: r.ahead });
    b.add({
      field: 'ingredients',
      label: `Ingredients (serves ${r.servings})`,
      text: r.ingredients.map((i) => `${i.q ?? ''}${i.unit ? ' ' + i.unit : ''} ${i.item}${i.note ? ' — ' + i.note : ''}`.trim()).join('; '),
    });
    r.steps.forEach((s, i) =>
      b.add({ field: 'steps', label: `Step ${i + 1}${s.timer ? ` · ${s.timer} min` : ''}`, text: s.text }),
    );
    if (r.tips.length) b.add({ field: 'tips', label: 'Tips', text: r.tips.join(' ') });
    return {
      id: `recipe:${r.id}`,
      kind: 'recipe',
      title: r.title,
      subtitle: r.localName ?? r.cultures.join(' · '),
      culture: r.cultures[0],
      category: 'food',
      trust: 'curated',
      endorsements: 0,
      tags: r.tags,
      text: b.text(),
      spans: b.spans.map((s) => ({ ...s, id: `recipe:${r.id}${s.id}` })),
      route: `#/kitchen/${r.id}`,
      refId: r.id,
      facts: {
        Dish: r.title,
        'Local name': r.localName ?? '',
        Cultures: r.cultures.join('; '),
        Servings: r.servings,
        'Prep minutes': r.prepMin,
        'Cook minutes': r.cookMin,
        'Total minutes': r.prepMin + r.cookMin,
        Difficulty: r.difficulty,
        Steps: r.steps.length,
        Ingredients: r.ingredients.length,
        Tags: r.tags.join('; '),
        Source: r.source.title,
      },
    };
  });
}

function ceremonySources(): Source[] {
  return CEREMONIES.map((c) => {
    const b = new SourceBuilder();
    b.add({ field: 'description', label: 'Overview', text: c.description });
    if (c.importance) b.add({ field: 'importance', label: 'Why it matters', text: c.importance });
    b.add({ field: 'duration', label: 'Duration', text: c.duration });
    b.add({
      field: 'attire',
      label: 'Attire',
      text: `Bride: ${c.attire.bride} Groom: ${c.attire.groom} Elders: ${c.attire.elders}${c.attire.guests ? ` Guests: ${c.attire.guests}` : ''}`,
    });
    c.steps.forEach((s) =>
      b.add(
        { field: 'steps', label: `Step ${s.stepNumber} · ${s.nativeTerm}`, text: s.description },
        { term: s.nativeTerm },
      ),
    );
    c.steps.forEach((s) => {
      if (s.etiquette)
        b.add({ field: 'etiquette', label: `Etiquette · Step ${s.stepNumber}`, text: s.etiquette });
    });
    if (c.respectRules.length)
      b.add({ field: 'respect', label: 'Respect rules', text: c.respectRules.join(' ') });
    if (c.modernAdaptations) b.add({ field: 'modern', label: 'Modern adaptations', text: c.modernAdaptations });
    return {
      id: `ceremony:${c.id}`,
      kind: 'ceremony',
      title: c.title,
      subtitle: c.nativeName,
      culture: c.cultureName,
      category: 'ceremonies',
      trust: 'curated',
      endorsements: 0,
      tags: [c.type, c.cultureName],
      text: b.text(),
      spans: b.spans.map((s) => ({ ...s, id: `ceremony:${c.id}${s.id}` })),
      route: `#/ceremonies/${c.id}`,
      refId: c.id,
      facts: {
        Ceremony: c.title,
        'Native name': c.nativeName,
        Type: c.type,
        Culture: c.cultureName,
        Steps: c.steps.length,
        Duration: c.duration,
        'Respect rules': c.respectRules.length,
        Gifts: c.steps.flatMap((s) => s.itemsOrGifts ?? []).join('; '),
        'Modern adaptations': c.modernAdaptations,
      },
    };
  });
}

function librarySources(): Source[] {
  return ALL_LIBRARY_WORKS.map((w) => {
    const b = new SourceBuilder();
    b.add({ field: 'blurb', label: 'About this work', text: w.blurb });
    b.add({ field: 'context', label: 'Historical context', text: w.historicalContext });
    w.chapters.forEach((ch) =>
      ch.paragraphs.forEach((p, i) =>
        b.add({ field: 'chapter', label: `${ch.title} · ¶${i + 1}`, text: p, chapterId: ch.id }),
      ),
    );
    return {
      id: `library:${w.id}`,
      kind: 'library',
      title: w.title,
      subtitle: `${w.author}, ${w.year}`,
      lang: w.lang,
      culture: w.cultures[0],
      category: 'literature',
      trust: 'curated',
      endorsements: 0,
      tags: [w.kind, w.author],
      text: b.text(),
      spans: b.spans.map((s) => ({ ...s, id: `library:${w.id}${s.id}` })),
      route: `#/read/${w.id}`,
      refId: w.id,
      facts: {
        Work: w.title,
        Author: w.author,
        Year: w.year,
        Form: w.kind,
        Era: w.era ?? '',
        Language: LANG_BY_CODE[w.lang]?.name ?? w.lang,
        Cultures: w.cultures.join('; '),
        Chapters: w.chapters.length,
        Words: w.chapters.reduce((n, c) => n + tokenize(c.paragraphs.join(' ')).length, 0),
        Rights: w.source.rights,
        Source: w.source.title,
      },
    };
  });
}

function gameSources(): Source[] {
  return GAMES.map((g) => {
    const b = new SourceBuilder();
    b.add({ field: 'origin', label: 'Origin', text: g.origin });
    b.add({ field: 'names', label: 'Other names', text: g.names.join('; ') });
    b.add({ field: 'goal', label: 'Goal', text: g.goal });
    b.add({ field: 'players', label: 'Players & place', text: `${g.players}, played ${g.where}` });
    if (g.equipment.length) b.add({ field: 'equipment', label: 'Equipment', text: g.equipment.join('; ') });
    g.setup.forEach((s, i) => b.add({ field: 'setup', label: `Setup ${i + 1}`, text: s }));
    g.steps.forEach((s, i) => b.add({ field: 'steps', label: `Step ${i + 1}`, text: s }));
    b.add({ field: 'winning', label: 'Winning', text: g.winning });
    g.variations.forEach((v, i) => b.add({ field: 'variations', label: `Variation ${i + 1}`, text: v }));
    if (g.safety) b.add({ field: 'safety', label: 'Safety', text: g.safety });
    return {
      id: `game:${g.id}`,
      kind: 'game',
      title: g.name,
      subtitle: g.names[0],
      culture: g.cultures[0],
      category: 'games',
      trust: 'curated',
      endorsements: 0,
      tags: [g.era, ...g.cultures],
      text: b.text(),
      spans: b.spans.map((s) => ({ ...s, id: `game:${g.id}${s.id}` })),
      route: `#/games/${g.id}`,
      refId: g.id,
      facts: {
        Game: g.name,
        'Other names': g.names.join('; '),
        Era: g.era,
        Cultures: g.cultures.join('; '),
        Players: g.players,
        'Min players': g.minPlayers,
        Where: g.where,
        Equipment: g.equipment.join('; '),
        Steps: g.steps.length,
        Skills: g.skills.join('; '),
        'DSAC official code': Boolean(g.officialCode),
        'Playable in app': g.digital ?? '',
      },
    };
  });
}

function cultureSources(): Source[] {
  return CULTURES.map((c) => {
    const b = new SourceBuilder();
    b.add({ field: 'summary', label: 'Summary', text: c.summary });
    c.history.forEach((h, i) => b.add({ field: 'history', label: `History ${i + 1}`, text: h }));
    b.add({ field: 'values', label: 'Values', text: c.values }, { term: c.selfName });
    b.add({ field: 'dress', label: 'Dress & regalia', text: c.dress });
    b.add({ field: 'music', label: 'Music & dance', text: c.music });
    b.add({ field: 'ceremonies', label: 'Ceremonies', text: c.ceremonies });
    b.add({ field: 'crafts', label: 'Crafts', text: c.crafts });
    b.add({ field: 'food', label: 'Food', text: c.food });
    b.add({ field: 'places', label: 'Places', text: c.places.join('; ') });
    c.facts.forEach((f, i) => b.add({ field: 'facts', label: `Fact ${i + 1}`, text: f }));
    b.add({ field: 'respect', label: 'Recording protocol', text: c.respect });
    b.add({ field: 'greeting', label: 'Greeting', text: `${c.greeting.text} — ${c.greeting.meaning}` }, { term: c.greeting.text, gloss: c.greeting.meaning });
    return {
      id: `culture:${c.id}`,
      kind: 'culture',
      title: c.name,
      subtitle: c.selfName,
      lang: c.langs[0],
      culture: c.name,
      category: 'history',
      trust: 'curated',
      endorsements: 0,
      tags: [c.selfName, ...c.regions],
      text: b.text(),
      spans: b.spans.map((s) => ({ ...s, id: `culture:${c.id}${s.id}` })),
      route: `#/explore/${c.id}`,
      refId: c.id,
      facts: {
        People: c.name,
        'Self name': c.selfName,
        Languages: c.langs.map((l) => LANG_BY_CODE[l]?.name ?? l).join('; '),
        Regions: c.regions.join('; '),
        Greeting: c.greeting.text,
        'Greeting meaning': c.greeting.meaning,
        'Linked recipes': c.recipeIds.length,
        'Linked games': c.gameIds.length,
        Facts: c.facts.length,
        'Respect protocol': c.respect,
      },
    };
  });
}

function phraseSources(): Source[] {
  // One source per language so the phrasebook stays a citable corpus without
  // producing thousands of near-empty sources.
  const byLang = new Map<LangCode, typeof PHRASES>();
  for (const p of PHRASES) {
    const list = byLang.get(p.lang) ?? [];
    list.push(p);
    byLang.set(p.lang, list);
  }
  return [...byLang.entries()].map(([lang, list]) => {
    const b = new SourceBuilder();
    for (const p of list) {
      const concept = CONCEPT_BY_ID[p.conceptId];
      b.add(
        { field: 'phrase', label: `${concept?.emoji ?? ''} ${p.english}`.trim(), text: `${p.text} — ${p.english}${p.note ? `. ${p.note}` : ''}` },
        { term: p.text, gloss: p.english },
      );
    }
    return {
      id: `phrase:${lang}`,
      kind: 'phrase',
      title: `${LANG_BY_CODE[lang]?.name ?? lang} phrasebook`,
      subtitle: `${list.length} phrases`,
      lang,
      category: 'language',
      trust: 'curated',
      endorsements: 0,
      tags: [LANG_BY_CODE[lang]?.family ?? ''],
      text: b.text(),
      spans: b.spans.map((s) => ({ ...s, id: `phrase:${lang}${s.id}` })),
      route: `#/phrasebook/${lang}`,
      refId: lang,
      facts: {
        Language: LANG_BY_CODE[lang]?.name ?? lang,
        Family: LANG_BY_CODE[lang]?.family ?? '',
        Phrases: list.length,
        'Home language %': LANG_BY_CODE[lang]?.homePct ?? 0,
        Pack: LANG_BY_CODE[lang]?.pack ?? '',
      },
    };
  });
}

function indabaSources(questions: Question[]): Source[] {
  return questions.map((q) => {
    const b = new SourceBuilder();
    b.add({ field: 'question', label: 'Question', text: `${q.title}${q.body ? `. ${q.body}` : ''}` });
    q.answers.forEach((a, i) =>
      b.add({ field: 'answer', label: `Answer ${i + 1} · ${a.by} (${a.votes.length} 👍)`, text: a.body }),
    );
    const best = q.answers.reduce<typeof q.answers[number] | undefined>(
      (acc, a) => (!acc || a.votes.length > acc.votes.length ? a : acc),
      undefined,
    );
    return {
      id: `indaba:${q.id}`,
      kind: 'indaba',
      title: q.title,
      subtitle: `${q.answers.length} answers · asked by ${q.askedBy}`,
      lang: q.lang,
      culture: q.culture,
      category: q.topic,
      trust: best && best.votes.length >= 3 ? 'community-endorsed' : 'unverified',
      endorsements: q.answers.reduce((n, a) => n + a.votes.length, 0),
      tags: [q.topic, q.culture ?? ''].filter(Boolean),
      text: b.text(),
      spans: b.spans.map((s) => ({ ...s, id: `indaba:${q.id}${s.id}` })),
      route: `#/indaba/${q.id}`,
      refId: q.id,
      facts: {
        Question: q.title,
        Topic: CATEGORY_BY_ID[q.topic]?.label ?? q.topic,
        'Asked by': q.askedBy,
        Answers: q.answers.length,
        'Total votes': q.answers.reduce((n, a) => n + a.votes.length, 0),
        Accepted: q.answers.find((a) => a.id === q.acceptedId)?.by ?? '',
        Culture: q.culture ?? '',
      },
    };
  });
}

// ------------------------------------------------------------------ the corpus

export interface CorpusInput {
  items: ArchiveItem[];
  questions: Question[];
}

export class Corpus {
  readonly sources: Source[];
  private byId = new Map<string, Source>();
  /** Inverted index over the folded token field. */
  readonly postings: Map<string, Map<string, number>>;
  /** Inverted index over the exact token field (diacritic-sensitive). */
  readonly exactPostings: Map<string, Map<string, number>>;
  /** span id → span, for citation lookup. */
  readonly spanById: Map<string, Span>;
  readonly totalTokens: number;
  readonly avgDocLength: number;

  constructor(input: CorpusInput) {
    this.sources = [
      ...input.items.map(archiveSource),
      ...storySources(),
      ...recipeSources(),
      ...ceremonySources(),
      ...librarySources(),
      ...gameSources(),
      ...cultureSources(),
      ...phraseSources(),
      ...indabaSources(input.questions),
    ];
    for (const s of this.sources) this.byId.set(s.id, s);

    this.spanById = new Map();
    for (const s of this.sources) for (const sp of s.spans) this.spanById.set(sp.id, sp);

    this.postings = new Map();
    this.exactPostings = new Map();
    let total = 0;
    for (const s of this.sources) {
      const folded = new Map<string, number>();
      const exact = new Map<string, number>();
      for (const sp of s.spans) {
        for (const t of sp.folded) folded.set(t, (folded.get(t) ?? 0) + 1);
        for (const t of sp.tokens) exact.set(t, (exact.get(t) ?? 0) + 1);
      }
      for (const t of tokenize(s.title)) folded.set(t, (folded.get(t) ?? 0) + 3);
      total += [...folded.values()].reduce((a, b) => a + b, 0);
      for (const [t, f] of folded) {
        let m = this.postings.get(t);
        if (!m) this.postings.set(t, (m = new Map()));
        m.set(s.id, f);
      }
      for (const [t, f] of exact) {
        let m = this.exactPostings.get(t);
        if (!m) this.exactPostings.set(t, (m = new Map()));
        m.set(s.id, f);
      }
    }
    this.totalTokens = total;
    this.avgDocLength = this.sources.length ? total / this.sources.length : 0;
  }

  get size(): number {
    return this.sources.length;
  }

  get spanCount(): number {
    return this.spanById.size;
  }

  source(id: string): Source | undefined {
    return this.byId.get(id);
  }

  span(id: string): Span | undefined {
    return this.spanById.get(id);
  }

  /** Corpus statistics surfaced in the UI so the grounding is inspectable. */
  stats() {
    const byKind = new Map<SourceKind, number>();
    const byLang = new Map<string, number>();
    const byTrust = new Map<TrustLevel, number>();
    for (const s of this.sources) {
      byKind.set(s.kind, (byKind.get(s.kind) ?? 0) + 1);
      if (s.lang) byLang.set(s.lang, (byLang.get(s.lang) ?? 0) + 1);
      byTrust.set(s.trust, (byTrust.get(s.trust) ?? 0) + 1);
    }
    return {
      sources: this.sources.length,
      spans: this.spanById.size,
      words: this.totalTokens,
      vocabulary: this.postings.size,
      byKind: [...byKind.entries()].map(([kind, n]) => ({ kind, n })).sort((a, b) => b.n - a.n),
      byLang: [...byLang.entries()].map(([lang, n]) => ({ lang, n })).sort((a, b) => b.n - a.n),
      byTrust: [...byTrust.entries()].map(([trust, n]) => ({ trust, n })).sort((a, b) => b.n - a.n),
    };
  }
}

export function buildCorpus(input: CorpusInput): Corpus {
  return new Corpus(input);
}
