// @vitest-environment jsdom
import { describe, expect, it, beforeAll } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import App from '../App';
import { AppProvider } from '../state/store';
import { PHRASES } from '../content/phrases';

beforeAll(() => {
  window.scrollTo = () => undefined;
});

async function goto(hash: string) {
  await act(async () => {
    window.location.hash = hash;
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    await new Promise((r) => setTimeout(r, 20));
  });
}

describe('DigiHeritage app (smoke)', () => {
  it('onboards, completes a lesson, and renders every screen', async () => {
    render(<AppProvider><App /></AppProvider>);

    // ---- onboarding
    fireEvent.click(await screen.findByText('Get started'));
    fireEvent.change(screen.getByPlaceholderText('Your name or nickname'), { target: { value: 'Thandi' } });
    fireEvent.click(screen.getByText('Next'));
    fireEvent.click(screen.getByText('Start learning'));
    expect(await screen.findByText('Molo, Thandi!')).toBeTruthy();
    expect(screen.getByText(/Proverb of the day/)).toBeTruthy();

    // ---- full lesson, answering correctly
    await goto('#/lesson/xh/greetings');
    fireEvent.click(await screen.findByText('Start practice'));
    const xh = PHRASES.filter((p) => p.lang === 'xh');
    for (let step = 0; step < 30; step++) {
      if (screen.queryByText('Perfect!') || screen.queryByText('Lesson complete!')) break;
      if (screen.queryByText('Tap the matching pairs')) {
        const card = screen.getByText('Tap the matching pairs').closest('section')!;
        const [left, right] = Array.from(card.querySelectorAll('.col'));
        for (const btn of Array.from(left.querySelectorAll('button'))) {
          const phrase = xh.find((p) => p.text === btn.textContent)!;
          fireEvent.click(btn);
          const target = Array.from(right.querySelectorAll('button')).find((b) => b.textContent === phrase.english)!;
          fireEvent.click(target);
        }
        await act(() => new Promise((r) => setTimeout(r, 600)));
        continue;
      }
      const prompt = document.querySelector('.exercise .prompt h2')!.textContent!;
      const phrase = xh.find((p) => p.text === prompt || p.english === prompt)!;
      const answer = phrase.text === prompt ? phrase.english : phrase.text;
      const options = document.querySelector('.options')! as HTMLElement;
      fireEvent.click(within(options).getByText(answer));
      fireEvent.click(await screen.findByText('Continue'));
    }
    expect(screen.getByText('Perfect!')).toBeTruthy();
    expect(document.querySelector('.mobile-header')!.textContent).toMatch(/\d+ XP/);
    expect(document.querySelector('.mobile-header')!.textContent).not.toMatch(/ 0 XP/);

    // ---- screens
    const checks: [string, string | RegExp][] = [
      ['#/learn', /Phrasebook/],
      ['#/phrasebook/zu', /isiZulu phrasebook/],
      ['#/stories', 'Hare and the Drought Well'],
      ['#/stories/hare-and-the-well', /Answer 3 questions/],
      ['#/archive', 'Umngqusho (samp and beans)'],
      ['#/item/seed-umngqusho', 'Ingredients'],
      ['#/contribute?kind=recipe', /Who can access this/],
      ['#/contribute', /What would you like to preserve/],
      ['#/share', /Send a pack/],
      ['#/profile', /Badges \(/],
    ];
    for (const [hash, text] of checks) {
      await goto(hash);
      expect((await screen.findAllByText(text)).length, hash).toBeGreaterThan(0);
    }
    // First Words badge was earned by finishing the lesson
    expect(document.querySelector('.badge.earned')?.textContent).toMatch(/First Words/);
  });
});
