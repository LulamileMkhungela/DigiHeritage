// @vitest-environment jsdom
import { describe, expect, it, beforeAll } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import App from '../App';
import { AppProvider } from '../state/store';

beforeAll(() => {
  window.scrollTo = () => undefined;
  window.confirm = () => true;
});

const wait = (ms = 30) => act(() => new Promise((r) => setTimeout(r, ms)));

async function goto(hash: string) {
  await act(async () => {
    window.location.hash = hash;
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    await new Promise((r) => setTimeout(r, 40));
  });
}

describe('Phase 3 features (comprehensive click-through)', () => {
  it('exercises Explore, Kitchen, Games, Morabaraba, Library, Reader, Indaba, and Write end to end', async () => {
    render(
      <AppProvider>
        <App />
      </AppProvider>,
    );

    // Onboard user
    fireEvent.click(await screen.findByText('Get started'));
    fireEvent.change(screen.getByPlaceholderText('Your name or nickname'), { target: { value: 'Kagiso' } });
    fireEvent.click(screen.getByText('Next'));
    fireEvent.click(screen.getByText('Start learning'));
    await wait(50);

    // 1. ---- EXPLORE (Peoples & Cultures)
    await goto('#/explore');
    expect((await screen.findAllByText(/Peoples & Cultures/)).length).toBeGreaterThan(0);
    // Search for a culture
    const searchInput = screen.getByPlaceholderText(/Search by culture/);
    fireEvent.change(searchInput, { target: { value: 'Zulu' } });
    await wait(20);
    expect(screen.getByText('amaZulu')).toBeDefined();

    // Open amaZulu detail
    await goto('#/explore/zulu');
    expect((await screen.findAllByText('amaZulu')).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Sawubona/).length).toBeGreaterThan(0);
    // Answer culture quiz question
    const option = screen.getByText('We see you');
    fireEvent.click(option);
    await wait(30);
    expect(screen.getByText(/Correct/)).toBeDefined();

    // 2. ---- THE KITCHEN (Traditional Food & Recipes)
    await goto('#/kitchen');
    expect((await screen.findAllByText(/The Heritage Kitchen/)).length).toBeGreaterThan(0);
    expect(screen.getByText('Samp and beans')).toBeDefined();

    // Open recipe detail
    await goto('#/kitchen/umngqusho');
    expect((await screen.findAllByText('Umngqusho')).length).toBeGreaterThan(0);
    // Toggle ingredient checkbox
    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes.length).toBeGreaterThan(0);
    fireEvent.click(checkboxes[0]);
    // Enter Cook Mode
    fireEvent.click(screen.getByText('👨‍🍳 Start Cook Mode'));
    await wait(30);
    expect(screen.getByText(/Exit Cook Mode/)).toBeDefined();
    expect(screen.getByText(/Step 1 of/)).toBeDefined();
    fireEvent.click(screen.getByText(/Next step/));
    await wait(20);
    expect(screen.getByText(/Step 2 of/)).toBeDefined();
    fireEvent.click(screen.getByText(/Exit Cook Mode/));
    await wait(20);

    // 3. ---- HERITAGE GAMES
    await goto('#/games');
    expect((await screen.findAllByText(/Heritage Games/)).length).toBeGreaterThan(0);
    expect(screen.getByText('Diketo')).toBeDefined();
    expect(screen.getByText('Morabaraba')).toBeDefined();

    // Open a game detail
    await goto('#/games/diketo');
    expect((await screen.findAllByText('Diketo')).length).toBeGreaterThan(0);
    expect(screen.getByText(/How to play/)).toBeDefined();
    // Click "I played this!"
    const playedBtn = screen.getByText(/I played this!/);
    fireEvent.click(playedBtn);
    await wait(30);
    expect(screen.getByText(/Logged today/)).toBeDefined();

    // 4. ---- MORABARABA DIGITAL GAME
    await goto('#/games/morabaraba');
    expect((await screen.findAllByText(/Dark places a cow/)).length).toBeGreaterThan(0);
    // Switch to 2-player pass-and-play mode
    fireEvent.click(screen.getByText('👥 2 Players'));
    await wait(20);
    // Click junction E1 (first junction text)
    const e1Text = screen.getByText('E1');
    fireEvent.click(e1Text);
    await wait(50);
    // Dark placed on E1 -> Light places a cow
    expect(screen.getByText(/Light places a cow/)).toBeDefined();

    // 5. ---- THE LIBRARY & READER
    await goto('#/library');
    expect((await screen.findAllByText(/The Heritage Library/)).length).toBeGreaterThan(0);
    expect(screen.getByText('Native Life in South Africa')).toBeDefined();
    expect(screen.getByText('The Story of an African Farm')).toBeDefined();
    expect(screen.getByText('Winternag')).toBeDefined();

    // Open Reader for Sol Plaatje
    await goto('#/read/native-life/c1');
    expect((await screen.findAllByText(/Native Life in South Africa/)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Awaking on Friday morning, June 20, 1913/).length).toBeGreaterThan(0);

    // Toggle reading settings
    const fontBtn = screen.getByTitle('Reading settings');
    fireEvent.click(fontBtn);
    await wait(20);
    expect(screen.getByText('Text size')).toBeDefined();
    const plusBtn = screen.getByText('A+');
    fireEvent.click(plusBtn);

    // Add bookmark
    const bookmarkBtn = screen.getByTitle('Add Bookmark');
    fireEvent.click(bookmarkBtn);
    await wait(20);

    // Mark chapter finished
    const finishChapterBtn = screen.getByText(/Mark finished/);
    fireEvent.click(finishChapterBtn);
    await wait(30);
    expect(screen.getByText('✓ Completed')).toBeDefined();

    // 6. ---- INDABA COMMUNITY Q&A
    await goto('#/indaba');
    expect((await screen.findAllByText(/Indaba Community Q&A/)).length).toBeGreaterThan(0);
    expect(screen.getByText(/What is the respectful way to use clan names/)).toBeDefined();

    // Open asking form
    fireEvent.click(screen.getByText('＋ Ask a question'));
    await wait(20);
    fireEvent.change(screen.getByPlaceholderText(/How do you properly greet in-laws/), {
      target: { value: 'How is traditional ginger beer brewed?' },
    });
    fireEvent.click(screen.getByText(/Post question/));
    await wait(50);
    expect((await screen.findAllByText(/How is traditional ginger beer brewed/)).length).toBeGreaterThan(0);

    // Post an answer
    const answerInput = screen.getByPlaceholderText('Write your answer here…');
    fireEvent.change(answerInput, {
      target: { value: 'Use crushed fresh ginger, cream of tartar, tartaric acid, sugar, raisins and active yeast! Leave in the sun for 24 hours.' },
    });
    fireEvent.click(screen.getByText(/Post answer/));
    await wait(50);
    expect(screen.getByText(/Use crushed fresh ginger/)).toBeDefined();

    // 7. ---- WRITE / POETRY STUDIO
    await goto('#/write');
    expect((await screen.findAllByText(/The Writers’ Studio/)).length).toBeGreaterThan(0);
    fireEvent.change(screen.getByPlaceholderText(/e.g. Dawn over the Maloti/), {
      target: { value: 'Sunrise at Inanda' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Write your verses here/), {
      target: { value: 'The morning mist rises over the dam,\nGolden light touches the green hills,\nGrandmothers walk to the morning bus,\nAnd the country wakes up singing.' },
    });
    fireEvent.click(screen.getByText(/Publish poem to Archive/));
    await wait(50);
    expect((await screen.findAllByText('Sunrise at Inanda')).length).toBeGreaterThan(0);
  });
});
