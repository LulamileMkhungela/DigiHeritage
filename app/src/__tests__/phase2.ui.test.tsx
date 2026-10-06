// @vitest-environment jsdom
import { describe, expect, it, beforeAll } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import App from '../App';
import { AppProvider } from '../state/store';
import { dailyWord } from '../lib/puzzle';
import { dayKey } from '../lib/ids';
import { QUEST_BEADS } from '../lib/engage';
import { SCENARIOS } from '../content/conversations';
import { CONCEPT_BY_ID, phrasesFor } from '../content/phrases';

beforeAll(() => {
  window.scrollTo = () => undefined;
  window.confirm = () => true;
});

const wait = (ms = 20) => act(() => new Promise((r) => setTimeout(r, ms)));

async function goto(hash: string) {
  await act(async () => {
    window.location.hash = hash;
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    await new Promise((r) => setTimeout(r, 30));
  });
}

function typeWord(word: string) {
  for (const ch of Array.from(word)) fireEvent.keyDown(window, { key: ch });
  fireEvent.keyDown(window, { key: 'Enter' });
}

const beads = () => Number(document.querySelector('.topbar')!.textContent!.match(/📿 (\d+)/)![1]);

describe('phase 2 features (click-through)', () => {
  it('plays every new feature end to end', async () => {
    render(<AppProvider><App /></AppProvider>);
    fireEvent.click(await screen.findByText('Get started'));
    fireEvent.change(screen.getByPlaceholderText('Your name or nickname'), { target: { value: 'Thandi' } });
    fireEvent.click(screen.getByText('Next'));
    fireEvent.click(screen.getByText('Start learning'));
    expect(await screen.findByText('Molo, Thandi!')).toBeTruthy();

    // ---- home: quests, calendar prompt, tabs
    expect(screen.getByText(/Daily quests/)).toBeTruthy();
    expect(screen.getByText(/Complete all 3 quests/)).toBeTruthy();
    expect(document.querySelector('.heritage-day')).toBeTruthy();
    expect(screen.getByText('Play')).toBeTruthy();
    const startBeads = beads();

    // ---- Igama: one wrong guess, then the right word
    await goto('#/play/igama');
    const { word, phrase } = dailyWord('xh', dayKey());
    const wrong = Array.from({ length: word.length }, (_, i) => (word[i] === 'z' ? 'q' : 'z')).join('');
    await act(async () => typeWord(wrong));
    expect(document.querySelectorAll('.tile.absent, .tile.present, .tile.correct').length).toBe(word.length);
    await act(async () => typeWord(word));
    expect(await screen.findByText(/Solved in 2!/)).toBeTruthy();
    expect(screen.getAllByText(phrase.text).length).toBeGreaterThan(0);
    expect(screen.getByText(/Share result/)).toBeTruthy();
    expect(beads()).toBeGreaterThan(startBeads);

    // ---- conversation: answer every turn correctly
    await goto('#/play/talk');
    expect(screen.getByText('Visiting Gogo')).toBeTruthy();
    await goto('#/play/talk/visit-gogo');
    const scenario = SCENARIOS.find((s) => s.id === 'visit-gogo')!;
    const xh = phrasesFor('xh');
    for (const t of scenario.turns) {
      const label = t.type === 'speak' ? xh.find((p) => p.conceptId === t.answer)!.text : `${CONCEPT_BY_ID[t.answer].emoji} ${CONCEPT_BY_ID[t.answer].english}`;
      const btn = Array.from(document.querySelectorAll('.options .option')).find((b) => b.textContent === label) as HTMLElement;
      expect(btn, label).toBeTruthy();
      fireEvent.click(btn);
      fireEvent.click(await screen.findByText('Continue'));
    }
    expect(await screen.findByText('Conversation complete!')).toBeTruthy();
    expect(screen.getByText(`${scenario.turns.length} of ${scenario.turns.length} responses spot on`)).toBeTruthy();

    // ---- family game night: 2 players × 2 questions
    await goto('#/play/gamenight');
    fireEvent.change(screen.getByLabelText('Player 2 name'), { target: { value: 'Gogo' } });
    fireEvent.change(screen.getByDisplayValue('3'), { target: { value: '2' } });
    fireEvent.click(screen.getByText('Start with 2 players'));
    for (let i = 0; i < 4; i++) {
      fireEvent.click(await screen.findByText('I’m ready'));
      fireEvent.click(document.querySelector('.options .option') as HTMLElement);
      fireEvent.click(await screen.findByText(i === 3 ? 'See results' : 'Next player'));
    }
    expect(await screen.findByText(/wins!/)).toBeTruthy();
    expect(screen.getByText('Rematch')).toBeTruthy();

    // ---- picture match: answer one
    await goto('#/play/pictures');
    fireEvent.click(document.querySelector('.options .option') as HTMLElement);
    expect(await screen.findByText('Continue')).toBeTruthy();
    fireEvent.click(screen.getByText(/Dictionary \(/));
    expect(screen.getByText(/No picture words yet/)).toBeTruthy();

    // ---- drum circle starts (visual-only without Web Audio)
    await goto('#/play/drum');
    fireEvent.click(screen.getByText('▶ Start'));
    expect(await screen.findByText(/Listen to the call/)).toBeTruthy();
    expect(screen.getByText(/Sound isn’t available/)).toBeTruthy();

    // ---- echo coach renders with no reference → self-review path
    await goto('#/play/echo');
    expect(screen.getByText(/Echo pronunciation coach/)).toBeTruthy();
    expect(screen.getByText(/Record the reference/)).toBeTruthy();
    expect(screen.getByText(/Click consonant guide/)).toBeTruthy();

    // ---- ask the community
    await goto('#/requests');
    fireEvent.click(screen.getByText('+ New request'));
    fireEvent.change(screen.getByPlaceholderText(/rainbow/), { target: { value: 'How do you say rainbow?' } });
    fireEvent.click(screen.getByText('Post request'));
    expect(await screen.findByText('How do you say rainbow?')).toBeTruthy();
    fireEvent.click(screen.getByText(/Answer with a recording/));
    await wait();
    expect(await screen.findByText(/Answering:/)).toBeTruthy();

    // ---- interview mode with chapters UI
    await goto('#/contribute?kind=oral-history&interview=1');
    expect(screen.getByText('🎤 Interview Mode')).toBeTruthy();
    expect(screen.getByText('Question 1 of 5')).toBeTruthy();
    fireEvent.click(screen.getByText('Next question ›'));
    expect(screen.getByText('Question 2 of 5')).toBeTruthy();

    // ---- picture word form
    await goto('#/contribute?kind=picture');
    expect(screen.getByText(/Take or choose a photo/)).toBeTruthy();
    expect(screen.getByText('Confirm consent to save')).toBeTruthy();
    fireEvent.click(screen.getByLabelText(/I took this photo/));
    expect(screen.getByText('Add a photo first')).toBeTruthy();

    // ---- family roots: add a grandmother then a child
    await goto('#/roots');
    fireEvent.click(screen.getByText('+ Add a person'));
    fireEvent.change(screen.getByPlaceholderText('e.g. Gogo Nomsa'), { target: { value: 'Gogo Nomsa' } });
    fireEvent.change(screen.getByPlaceholderText('e.g. Mkhize'), { target: { value: 'Mkhize' } });
    fireEvent.click(screen.getByText('Save'));
    expect(await screen.findByRole('heading', { name: 'Gogo Nomsa' })).toBeTruthy();
    fireEvent.click(screen.getByText('+ Add a child'));
    fireEvent.change(screen.getByPlaceholderText('e.g. Gogo Nomsa'), { target: { value: 'Mama Zodwa' } });
    fireEvent.click(screen.getByText('Save'));
    expect(await screen.findByRole('heading', { name: 'Mama Zodwa' })).toBeTruthy();
    expect(screen.getByText('Gogo Nomsa')).toBeTruthy(); // listed as parent
    await goto('#/roots');
    expect(document.querySelectorAll('.tree-gen').length).toBe(2);

    // ---- shop: avatar editor saves
    await goto('#/shop');
    fireEvent.click(screen.getByLabelText(/Bead 1:/));
    fireEvent.click(screen.getByText('Save avatar'));
    expect(await screen.findByText('Avatar saved')).toBeTruthy();
    expect(screen.getByText(/Buy a freeze/)).toBeTruthy();

    // ---- remaining screens render
    const checks: [string, RegExp][] = [
      ['#/calendar', /Coming up/],
      ['#/wrapped', /Share as image/],
      ['#/circles', /Create a circle/],
      ['#/play', /Family Game Night/],
      ['#/share', /Gift a streak freeze/],
      ['#/archive', /Community requests/],
      ['#/profile', /Weekly recap/],
    ];
    for (const [hash, text] of checks) {
      await goto(hash);
      expect((await screen.findAllByText(text)).length, hash).toBeGreaterThan(0);
    }

    // ---- quests progressed today (puzzle/convo/ask/roots/picture all bump counters)
    await goto('#/');
    const quests = Array.from(document.querySelectorAll('.quest'));
    expect(quests.length).toBe(3);
    const claimable = quests.map((q) => q.querySelector('button.btn')).filter((b): b is HTMLButtonElement => !!b && !b.disabled);
    expect(claimable.length, 'at least the XP quest is done after all that play').toBeGreaterThan(0);
    const before = beads();
    for (const b of claimable) fireEvent.click(b);
    await wait();
    expect(beads()).toBe(before + claimable.length * QUEST_BEADS);
    expect(document.querySelectorAll('.quest.claimed').length).toBe(claimable.length);
    if (claimable.length === 3) {
      fireEvent.click(screen.getByText('🎁 Open your reward chest!'));
      expect(await screen.findByText(/Chest opened/)).toBeTruthy();
    }
  }, 30_000);
});
