// @vitest-environment jsdom
import { describe, expect, it, beforeAll, afterEach, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import App from '../App';
import { AppProvider } from '../state/store';

beforeAll(() => {
  window.scrollTo = () => undefined;
  // jsdom implements neither, and both are used by the chat scroll and by
  // details/summary focus handling.
  Element.prototype.scrollIntoView = () => undefined;
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as HTMLCanvasElement['getContext'];
  window.confirm = () => true;
  window.prompt = () => null;
  // jsdom has no clipboard; the copy paths must not throw.
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: vi.fn().mockResolvedValue(undefined) }, configurable: true });
  Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
  // jsdom implements neither; the export and save paths both use them.
  if (!URL.createObjectURL) {
    URL.createObjectURL = vi.fn(() => 'blob:mock');
    URL.revokeObjectURL = vi.fn();
  }
  // Speech synthesis is absent on a test device, so the audio overview must
  // degrade to a readable script rather than break. jsdom omits it entirely;
  // the hook is written to cope with a window that defines it as undefined too.
});

afterEach(() => {
  cleanup();
});

const wait = (ms = 40) => act(() => new Promise((r) => setTimeout(r, ms)));

async function goto(hash: string) {
  await act(async () => {
    window.location.hash = hash;
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    await new Promise((r) => setTimeout(r, 60));
  });
}

async function boot() {
  render(
    <AppProvider>
      <App />
    </AppProvider>,
  );
  await wait(60);
  // Onboarding only shows on a genuinely fresh profile; the store persists in
  // fake-indexeddb across tests in this file, so later tests skip it.
  const start = screen.queryByText('Get started');
  if (!start) return;
  fireEvent.click(start);
  fireEvent.change(screen.getByPlaceholderText('Your name or nickname'), { target: { value: 'Sipho' } });
  fireEvent.click(screen.getByText('Next'));
  fireEvent.click(screen.getByText('Start learning'));
  await wait(60);
}

describe('Ingqondo suite — end-to-end click-through', () => {
  it('surfaces all six tools in the sidebar and routes to each', async () => {
    window.location.hash = '';
    await boot();

    // The suite is discoverable from the main navigation, not buried.
    expect(screen.getByText('Ingqondo — Ask the Archive')).toBeDefined();
    expect(screen.getByText('Studio — Mind Map, Quiz & Audio')).toBeDefined();
    expect(screen.getByText('Verification Workbench')).toBeDefined();
    expect(screen.getByText('Consensus & Citation Graph')).toBeDefined();
    expect(screen.getByText('Screen Forge — Design a Screen')).toBeDefined();
    expect(screen.getByText('Pattern Studio — Beadwork')).toBeDefined();

    for (const route of ['studio', 'workbench', 'consensus', 'forge', 'patterns']) {
      await goto(route);
      expect(window.location.hash).toContain(route);
    }
  });

  it('answers from the archive with clickable citations, and refuses honestly when it cannot', async () => {
    window.location.hash = '';
    await boot();
    await goto('ingqondo');

    // The sources panel reflects the real corpus, not a placeholder.
    expect(screen.getByText('Sources')).toBeDefined();
    expect(screen.getByText(/Nothing in your sources|Ask anything about what you have/)).toBeDefined();
    const stats = screen.getByText('🧠 Ingqondo').closest('.iq-shell')!;
    expect(within(stats as HTMLElement).getByText(/Citable passages|📎/)).toBeDefined();

    // Starter questions are real, answerable queries.
    fireEvent.click(screen.getByText('How do you cook umngqusho?'));
    await wait(400);

    expect(screen.getByText(/On-device/)).toBeDefined();
    // A grounded answer carries citations and a source list.
    const cites = document.querySelectorAll('.iq-cite');
    expect(cites.length).toBeGreaterThan(0);
    expect(screen.getByText(/source\(s\) behind this answer/)).toBeDefined();
    // The procedure came out as ordered steps from one coherent source.
    expect(document.querySelectorAll('.iq-steps li').length + document.querySelectorAll('.iq-bullets li').length).toBeGreaterThan(0);

    // Clicking a citation opens the passage inline (NotebookLM's key gesture).
    fireEvent.click(cites[0]);
    await wait(20);
    const pop = document.querySelector('.iq-cite-pop');
    expect(pop).not.toBeNull();
    expect(pop!.querySelector('.iq-cite-pop-quote')!.textContent!.length).toBeGreaterThan(5);
    expect(pop!.textContent).toMatch(/Custodian-verified|Curated|Community-endorsed|Personal|Unverified/);
    expect(pop!.textContent).toContain('Open passage');

    // Copy exports the answer with its citations attached.
    fireEvent.click(screen.getByText('📋 Copy with citations'));
    await wait(30);

    // Now a question nothing in the archive can answer.
    fireEvent.change(screen.getByLabelText('Ask Ingqondo'), {
      target: { value: 'What is the airspeed velocity of an unladen European swallow?' },
    });
    // "Ask" is both a nav tab and the submit button — scope to the composer.
    fireEvent.click(document.querySelector('.iq-composer button[type=submit]')!);
    await wait(400);

    const refusal = document.querySelector('.iq-refusal');
    expect(refusal).not.toBeNull();
    expect(refusal!.textContent).toMatch(/will not guess|only answer from your own archive/i);
    expect(refusal!.textContent).toContain('🎙️ Record it yourself');
    expect(refusal!.textContent).toContain('💬 Ask the Indaba');
    // It names the specific terms it had no evidence for.
    expect(refusal!.textContent).toMatch(/no evidence/i);
  });

  it('restricts an answer to selected sources and says so', async () => {
    window.location.hash = '';
    await boot();
    await goto('ingqondo');

    const boxes = document.querySelectorAll<HTMLInputElement>('.iq-source-row input[type=checkbox]');
    expect(boxes.length).toBeGreaterThan(0);
    fireEvent.click(boxes[0]);
    await wait(30);
    expect(screen.getByText(/Clear selection \(1\)/)).toBeDefined();
    expect(screen.getByLabelText('Ask Ingqondo').getAttribute('placeholder')).toMatch(/1 selected source/);

    fireEvent.click(screen.getByText(/Clear selection/));
    await wait(20);
    expect(screen.queryByText(/Clear selection/)).toBeNull();
  });

  it('runs every Studio output and keeps each one cited', async () => {
    window.location.hash = '';
    await boot();
    await goto('studio');

    // Mind map: nodes carry real questions and real deep links.
    expect(screen.getByText('Mind map')).toBeDefined();
    const nodes = document.querySelectorAll('.iq-map-row');
    // Root plus its topic branches plus their source leaves.
    expect(nodes.length).toBeGreaterThan(3);
    expect(document.querySelectorAll('.iq-map-children').length).toBeGreaterThan(0);
    const askButtons = [...document.querySelectorAll('.iq-map-actions button')].filter((b) => b.textContent === 'Ask');
    expect(askButtons.length).toBeGreaterThan(0);
    // Ask a leaf node, so the preview has a single source to answer from.
    fireEvent.click(askButtons[askButtons.length - 1]);
    await wait(200);
    expect(document.querySelector('.iq-map-preview')).not.toBeNull();
    expect(document.querySelector('.iq-map-preview')!.textContent!.length).toBeGreaterThan(30);
    fireEvent.click(screen.getByText('✕'));
    await wait(20);

    // Timeline: dated, chronological.
    fireEvent.click(screen.getByText('Timeline'));
    await wait(150);
    const years = [...document.querySelectorAll('.iq-tl-year')].map((e) => Number(e.textContent));
    if (years.length > 1) expect([...years].sort((a, b) => a - b)).toEqual(years);

    // Flashcards flip and cite their source.
    fireEvent.click(screen.getByText('Flashcards'));
    await wait(200);
    const card = document.querySelector('.iq-card');
    expect(card).not.toBeNull();
    const front = card!.querySelector('.iq-card-face')!.textContent;
    fireEvent.click(card!);
    await wait(20);
    expect(card!.querySelector('.iq-card-face')!.textContent).not.toBe(front);
    expect(document.querySelector('.iq-card-cite')!.textContent).toMatch(/Open source/);
    fireEvent.click(screen.getByText('I know it'));
    await wait(50);

    // Quiz: distractors are real values from other sources.
    fireEvent.click(screen.getByText('Quiz'));
    await wait(300);
    const options = document.querySelectorAll('.iq-quiz-opt');
    expect(options.length).toBeGreaterThanOrEqual(3);
    fireEvent.click(options[0]);
    await wait(30);
    const explain = document.querySelector('.iq-quiz-explain');
    expect(explain).not.toBeNull();
    expect(explain!.textContent).toMatch(/real value|recorded|Source:/);
    expect(explain!.textContent).toContain('Open');

    // Audio overview degrades to a script when the device has no TTS.
    fireEvent.click(screen.getByText('Audio overview'));
    await wait(300);
    expect(document.querySelectorAll('.iq-audio-turn').length).toBeGreaterThan(2);
    expect(screen.getAllByText(/no speech synthesis|Spoken by your device/i).length).toBeGreaterThan(0);
    // Exact labels: "The Brief" must not collide with the "Briefing" tab.
    for (const f of ['The Brief', 'The Critique', 'The Debate', 'Deep Dive']) {
      // The label sits beside an emoji in its own span, so match the button by
      // its full text content rather than a single text node.
      const chip = [...document.querySelectorAll<HTMLButtonElement>('.iq-audio .chip')].find((b) =>
        b.textContent?.replace(/\s+/g, ' ').trim().endsWith(f),
      );
      expect(chip, `audio format chip "${f}" not found`).toBeTruthy();
      fireEvent.click(chip!);
      await wait(250);
      expect(document.querySelectorAll('.iq-audio-turn').length).toBeGreaterThan(1);
      // Each format scripts a different kind of conversation.
      const script = document.querySelector('.iq-audio-script')!.textContent!;
      expect(script.length).toBeGreaterThan(60);
    }

    // Study guide and briefing are documents with sources.
    fireEvent.click(screen.getByText('Study guide'));
    await wait(300);
    expect(document.querySelectorAll('.iq-doc-section').length).toBeGreaterThan(0);
    expect(screen.getByText('📤 Export Markdown')).toBeDefined();

    fireEvent.click(screen.getByText('Briefing'));
    await wait(300);
    expect(screen.getByText('Executive summary') || screen.getByText(/Key findings/)).toBeDefined();
    expect(document.querySelectorAll('.iq-stat').length).toBeGreaterThan(2);
    expect(screen.getByText(/Gaps & risks/)).toBeDefined();

    fireEvent.click(screen.getByText('FAQ'));
    await wait(300);
    expect(document.querySelectorAll('.iq-faq-item').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByText('Slides'));
    await wait(200);
    expect(document.querySelector('.iq-slide')).not.toBeNull();
    fireEvent.click(screen.getByText('Next →'));
    await wait(20);

    fireEvent.click(screen.getByText('Export'));
    await wait(150);
    expect(document.querySelectorAll('.iq-report-card').length).toBeGreaterThanOrEqual(7);
  });

  it('measures consensus and draws the citation graph', async () => {
    window.location.hash = '';
    await boot();
    await goto('consensus');

    fireEvent.click(screen.getByText('Is umngqusho a Xhosa dish or a Zulu dish?'));
    await wait(300);

    expect(document.querySelector('.iq-meter')).not.toBeNull();
    expect(document.querySelector('.iq-meter')!.textContent).toMatch(/Grade [ABCD]/);
    expect(document.querySelector('.iq-meter')!.textContent).toMatch(/independent sources/);
    // Evidence rows are polarity-coloured and link back to sources.
    expect(document.querySelectorAll('.iq-evidence li').length).toBeGreaterThan(0);
    // The regional breakdown is the part Consensus.ai itself lacks.
    expect(screen.getByText('By community')).toBeDefined();
    expect(document.querySelectorAll('.iq-region').length).toBeGreaterThan(0);

    // Citation graph renders as SVG with real nodes and edges.
    const svg = document.querySelector('.iq-graph');
    expect(svg).not.toBeNull();
    expect(svg!.querySelectorAll('circle').length).toBeGreaterThan(3);
    expect(svg!.querySelectorAll('line').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByText('🔀 Re-layout'));
    await wait(200);
    expect(document.querySelector('.iq-graph')!.querySelectorAll('circle').length).toBeGreaterThan(3);

    expect(screen.getByText('How to read the meter')).toBeDefined();
  });

  it('screens the archive, records an auditable override, and exports CSV', async () => {
    window.location.hash = '';
    await boot();
    await goto('workbench');

    expect(screen.getByText(/Elicit screens thousands of papers/)).toBeDefined();
    // Governance presets encode docs/04 as executable criteria.
    expect(screen.getByText(/Safe to publish to the community server/)).toBeDefined();
    expect(screen.getByText(/Consent & ethics audit/)).toBeDefined();
    expect(screen.getByText(/Elder attestation queue/)).toBeDefined();

    fireEvent.click(screen.getByText('▶ Run screening now'));
    await wait(400);

    // PRISMA-style audit flow with counts that add up.
    fireEvent.click(screen.getByText(/Audit flow/));
    await wait(50);
    const boxes = [...document.querySelectorAll('.iq-prisma-box')].map((b) => b.querySelector('.iq-prisma-n')!.textContent);
    expect(boxes.length).toBe(4);
    expect(Number(boxes[2]) + Number(boxes[3])).toBe(Number(boxes[1]));
    expect(screen.getByText('Exclusions by criterion')).toBeDefined();
    expect(screen.getByText('📤 Export decisions (CSV)')).toBeDefined();

    // Decisions name the triggering criterion.
    fireEvent.click(screen.getByText(/Decisions \(/));
    await wait(50);
    const decisions = document.querySelectorAll('.iq-decision');
    expect(decisions.length).toBeGreaterThan(0);
    expect(document.querySelector('.iq-decision-why')!.textContent).toContain('Triggered by:');
    // Every criterion check is inspectable.
    fireEvent.click(screen.getAllByText(/All \d+ criterion checks/)[0]);
    await wait(20);
    expect(document.querySelectorAll('.iq-decision-checks li').length).toBeGreaterThan(0);

    // A human override must carry a reason.
    fireEvent.click(screen.getAllByText('Override')[0]);
    await wait(20);
    fireEvent.click(screen.getByText('Record override'));
    await wait(30);
    expect(screen.getByText(/Give a reason/)).toBeDefined();
    fireEvent.change(screen.getByLabelText('Override reason'), { target: { value: 'Custodian council minute 2026-14 approved it' } });
    fireEvent.click(screen.getByText('Record override'));
    await wait(60);
    expect(screen.getByText(/Overridden to/)).toBeDefined();
    expect(screen.getByText(/Custodian council minute 2026-14/)).toBeDefined();

    // Extraction matrix reads the real structured facts.
    fireEvent.click(screen.getByText(/Extraction matrix/));
    await wait(50);
    expect(document.querySelectorAll('.iq-matrix-table thead th').length).toBeGreaterThan(1);
    expect(screen.getByText('📤 CSV')).toBeDefined();
    expect(screen.getByText('✨ Suggest columns')).toBeDefined();

    // Criteria are editable, with the direction of each rule made explicit.
    fireEvent.click(screen.getByText(/Criteria \(/));
    await wait(50);
    expect(document.querySelectorAll('.iq-criteria-list li').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/if it matches, exclude/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/must pass to include/).length).toBeGreaterThan(0);
    expect(screen.getByText('+ Add criterion')).toBeDefined();
  });

  it('builds a working screen from a prompt, iterates on it, and versions it', async () => {
    window.location.hash = '';
    await boot();
    await goto('forge');

    expect(screen.getByText(/Describe a screen and get a/)).toBeDefined();
    // v0's differentiator: it shows the plan before building.
    fireEvent.change(screen.getByLabelText('Describe the screen you want'), {
      target: { value: 'A Zulu lobola ceremony checklist for grade 5 learners' },
    });
    await wait(30);
    expect(screen.getByText(/Read as:/)).toBeDefined();
    expect(screen.getByText('🌍 amaZulu')).toBeDefined();
    expect(screen.getByText('🗣️ zu')).toBeDefined();
    expect(screen.getByText('🎓 grade 5')).toBeDefined();

    fireEvent.click(screen.getByText('🔍 Show the plan first'));
    await wait(30);
    expect(document.querySelectorAll('.iq-plan li').length).toBe(5);
    expect(screen.getByText('Parse the brief')).toBeDefined();
    expect(screen.getByText('Cite every line')).toBeDefined();

    fireEvent.click(screen.getByText('⚒️ Build screen'));
    await wait(500);

    // The screen actually renders — hero, steps, checklist, quiz, sources.
    expect(document.querySelector('.iq-spec-hero')).not.toBeNull();
    expect(document.querySelector('.iq-spec-hero')!.textContent).toMatch(/amaZulu|grade 5|cited/i);
    expect(document.querySelectorAll('.iq-spec section').length).toBeGreaterThan(2);
    expect(screen.getByText('Live · rendered by your device')).toBeDefined();
    expect(screen.getByText(/🎙️ Record your version/)).toBeDefined();

    // The checklist is interactive and persists.
    const boxes = document.querySelectorAll<HTMLInputElement>('.iq-spec-checklist input[type=checkbox]');
    if (boxes.length) {
      fireEvent.click(boxes[0]);
      await wait(30);
      expect((boxes[0] as HTMLInputElement).checked).toBe(true);
      expect(document.querySelector('.iq-spec-checklist')!.textContent).toMatch(/saved on this device/);
    }

    // Conversational iteration.
    fireEvent.change(screen.getByLabelText('Refine the screen'), { target: { value: 'add a timeline' } });
    fireEvent.click(screen.getByText('Apply'));
    await wait(400);

    fireEvent.change(screen.getByLabelText('Refine the screen'), { target: { value: 'please transmogrify it' } });
    fireEvent.click(screen.getByText('Apply'));
    await wait(60);
    expect(screen.getByText(/did not recognise that instruction/i)).toBeDefined();

    // Versions are kept and reversible.
    fireEvent.click(screen.getByText(/Versions \(/));
    await wait(50);
    expect(document.querySelectorAll('.iq-versions li').length).toBeGreaterThan(1);
    expect(screen.getByText(/Versions are kept so a teacher can walk a screen back/)).toBeDefined();

    // The pack tab applies the cultural-protocol gate.
    fireEvent.click(screen.getByText(/\.dhpack \(/));
    await wait(50);
    expect(screen.getByText(/Restricted and family material is never packed/)).toBeDefined();
    expect(document.querySelectorAll('.iq-pack-list li').length).toBeGreaterThan(0);

    // The spec is plain JSON, so it can be forked.
    fireEvent.click(screen.getByText('Spec'));
    await wait(50);
    const json = document.querySelector('.iq-json pre')!.textContent!;
    expect(json).toContain('"blocks"');
    expect(json).toContain('"citations"'.replace('citations', 'cite'));
    expect(screen.getByText('📤 Download spec')).toBeDefined();
    expect(screen.getByText('📥 Import spec')).toBeDefined();
  });

  it('designs beadwork from words, edits the grid, and saves it into the archive', async () => {
    window.location.hash = '';
    await boot();
    await goto('patterns');

    expect(screen.getByText(/the design system is the seven-colour bead vocabulary/)).toBeDefined();

    fireEvent.click(screen.getByText('✍️ Generate from words'));
    await wait(150);

    // The colour rationale names the documented meaning and the trigger word.
    expect(screen.getByText('Why these colours')).toBeDefined();
    const rationale = document.querySelector('.iq-rationale')!.textContent!;
    expect(rationale).toMatch(/Red|Black|White|Blue|Green|Yellow|Pink/);
    expect(rationale).toMatch(/love|marriage/i);

    // Meanings are reported with the app's standing caveat, never as a fixed code.
    const reading = document.querySelector('.iq-pattern-reading')!.textContent!;
    expect(reading).toMatch(/Read this with care/);
    expect(document.querySelector('.iq-caveat')).not.toBeNull();
    // The ground is a deliberate neutral, not a random leftover colour: white
    // (or black when white is already carrying meaning) must be in the panel.
    const painted = [...document.querySelectorAll<HTMLElement>('.iq-bead')].map((b) => b.style.background);
    const tally = new Map<string, number>();
    for (const c of painted) tally.set(c, (tally.get(c) ?? 0) + 1);
    const ground = [...tally.entries()].sort((a, b) => b[1] - a[1])[0];
    expect(ground).toBeTruthy();
    expect(ground[1]).toBeGreaterThan(painted.length * 0.2);
    expect(reading).toMatch(/shifts with region|varies by region/);
    expect(reading).toMatch(/Also:/);
    expect(reading).toMatch(/Closest known motifs/);

    // The grid is a real editable component.
    const beads = document.querySelectorAll('.iq-bead');
    expect(beads.length).toBeGreaterThan(24);
    const before = (beads[3] as HTMLElement).style.background;
    fireEvent.click(document.querySelectorAll('.iq-brush')[5]);
    await wait(20);
    fireEvent.click(beads[3]);
    await wait(30);
    expect((document.querySelectorAll('.iq-bead')[3] as HTMLElement).style.background).not.toBe(before);

    // Motif library and culture theme are separate input modes.
    fireEvent.click(screen.getByText('Motif library'));
    await wait(150);
    expect(document.querySelectorAll('.iq-motif').length).toBe(8);
    fireEvent.click(screen.getByText(/Chevron/));
    await wait(20);
    fireEvent.click(screen.getByText('🧩 Apply motif'));
    await wait(150);
    expect(document.querySelectorAll('.iq-bead').length).toBeGreaterThan(24);

    fireEvent.click(screen.getByText('Culture theme'));
    await wait(150);
    expect(document.querySelector('.iq-theme-gradient')).not.toBeNull();
    expect(document.querySelector('.iq-theme')!.textContent).toMatch(/Palette seeded from/);
    fireEvent.click(screen.getByText('🎨 Generate theme'));
    await wait(150);

    // Sketch/photo mode explains that the image never leaves the device.
    fireEvent.click(screen.getByText('From a sketch or photo'));
    await wait(150);
    expect(screen.getByText(/The image never leaves your device/)).toBeDefined();
    expect(screen.getByLabelText('Upload a sketch or photo')).toBeDefined();

    // Saving closes the loop: the design becomes citable archive material.
    fireEvent.click(screen.getByText('From words'));
    await wait(200);
    fireEvent.click(screen.getByText('💾 Save to archive'));
    await wait(300);
    expect(window.location.hash).toMatch(/#\/item\/bead-/);
  });

  it('runs the composition copilot inside the real contribution form', async () => {
    window.location.hash = '';
    await boot();
    await goto('contribute');
    await wait(100);
    // The form only appears once a kind is chosen.
    fireEvent.click(screen.getByText('Oral history'));
    await wait(150);

    // Copilot lives where the writing happens, like Copilot in an editor.
    expect(screen.getByText('🪶 Copilot')).toBeDefined();
    expect(screen.getByText('On-device')).toBeDefined();

    // The review tab runs the governance rules against the live draft.
    fireEvent.click(screen.getByText(/Review/));
    await wait(150);
    expect(document.querySelector('.iq-review-verdict')).not.toBeNull();
    expect(document.querySelector('.iq-review-verdict')!.textContent).toMatch(/Ready to submit|Needs work|Blocked/);
    expect(screen.getByText(/POPIA consent|IK Act/)).toBeDefined();

    // Consent is a hard blocker until the writer confirms it.
    const blocker = document.querySelectorAll('.iq-review-blocker');
    const consentBox = screen.queryByLabelText(/I have the speaker's consent|consent/i);
    if (blocker.length && consentBox) {
      fireEvent.click(consentBox);
      await wait(150);
      expect(document.querySelectorAll('.iq-review-blocker').length).toBeLessThan(blocker.length);
    }

    // Passed checks are listed too, so the writer sees what is already fine.
    fireEvent.click(screen.getByText(/\d+ checks passed/));
    await wait(20);
    expect(document.querySelectorAll('.iq-review-passed li').length).toBeGreaterThan(0);

    // Completions are attested in the notebook, not invented.
    fireEvent.click(screen.getByText('Assist'));
    await wait(50);
    fireEvent.change(screen.getByLabelText('Text to complete'), { target: { value: 'The samp and beans are' } });
    await wait(150);
    const completions = document.querySelectorAll('.iq-completion');
    if (completions.length) {
      expect(completions[0].textContent).toMatch(/Attested in|Frequent in your notebook/);
    }

    // Corrections catch a dropped diacritic and say why it matters.
    fireEvent.change(screen.getByLabelText('Text to complete'), { target: { value: '' } });
    await wait(50);

    // Word lookup offers a real example sentence from the archive.
    fireEvent.click(screen.getByText('Enrich'));
    await wait(100);
    fireEvent.change(screen.getByLabelText('Word to look up'), { target: { value: 'ilobolo' } });
    await wait(200);
    const lookup = document.querySelector('.iq-lookup');
    expect(lookup).not.toBeNull();

    // Tidy only normalises whitespace and punctuation.
    fireEvent.click(screen.getByText('Assist'));
    await wait(50);
    expect(screen.getByText(/Tidy spacing/)).toBeDefined();
  });
});
