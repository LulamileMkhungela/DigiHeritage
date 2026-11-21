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

describe('Social Media App & Item Grouping (comprehensive click-through)', () => {
  it('exercises Social Feed, Stories, Reactions, Comments, Making Items, Grouping into Collections, Batch Grouping, Communities, and Direct Chat end to end', async () => {
    window.location.hash = '';
    render(
      <AppProvider>
        <App />
      </AppProvider>,
    );

    // Onboard user
    fireEvent.click(await screen.findByText('Get started'));
    fireEvent.change(screen.getByPlaceholderText('Your name or nickname'), { target: { value: 'Thandi' } });
    fireEvent.click(screen.getByText('Next'));
    fireEvent.click(screen.getByText('Start learning'));
    await wait(50);

    // 1. ---- THE KRAAL SOCIAL FEED
    await goto('#/feed');
    expect(await screen.findByText(/The Kraal/)).toBeDefined();
    expect(screen.getByText(/Our living South African cultural feed/)).toBeDefined();

    // Verify Stories are rendered
    expect(screen.getByText('Your Story')).toBeDefined();
    expect(screen.getByText('Gogo')).toBeDefined();
    expect(screen.getByText('Bra')).toBeDefined();

    // Open Gogo Nomsa's 24h Story
    fireEvent.click(screen.getByText('Gogo'));
    await wait(30);
    expect(await screen.findByText(/May your day be blessed/)).toBeDefined();
    // React to story
    const praiseStoryBtn = document.querySelector('.story-reaction-btn')!;
    fireEvent.click(praiseStoryBtn);
    await wait(20);
    // Close story
    fireEvent.click(screen.getByLabelText('Close story'));
    await wait(30);

    // 2. ---- SOCIAL FEED INTERACTIONS (Reactions & Comments)
    // React to Gogo Nomsa's Umngqusho post
    const respectBtns = screen.getAllByTitle('Ukuhlonipha (Respect)');
    expect(respectBtns.length).toBeGreaterThan(0);
    fireEvent.click(respectBtns[0]);
    await wait(30);

    // Gift Ubuhlalu (Heritage Beads)
    const beadBtns = screen.getAllByTitle('Gift Ubuhlalu (Heritage Beads)');
    expect(beadBtns.length).toBeGreaterThan(0);
    fireEvent.click(beadBtns[0]);
    await wait(30);

    // Expand comments and post a comment with a cultural praise chip
    const commentToggleBtns = screen.getAllByText(/💬 \d+/);
    expect(commentToggleBtns.length).toBeGreaterThan(0);
    fireEvent.click(commentToggleBtns[0]);
    await wait(30);
    // Click praise chip "Camagu! 🙌"
    const camaguChips = screen.getAllByText('Camagu! 🙌');
    expect(camaguChips.length).toBeGreaterThan(0);
    fireEvent.click(camaguChips[0]);
    await wait(30);
    expect(screen.getAllByText('Camagu! 🙌').length).toBeGreaterThan(0);

    // 3. ---- MAKE AN ITEM & GROUP IMMEDIATELY
    const makeItemBtn = screen.getByText('＋ Make Item');
    fireEvent.click(makeItemBtn);
    await wait(30);
    expect(await screen.findByText('Make a Cultural Treasure')).toBeDefined();

    // Select Recipe kind
    fireEvent.click(screen.getByText('🍲 Recipe'));
    await wait(20);

    // Fill in recipe details
    fireEvent.change(screen.getByPlaceholderText(/e.g. Ujeqe/), {
      target: { value: 'Amagwinya (Vetkoek)' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Tell the community how you learned this/), {
      target: { value: 'Crispy golden fried dough taught by my mother for rainy Sunday mornings.' },
    });

    // Publish item
    fireEvent.click(screen.getByText(/Publish & Share to Kraal/));
    await wait(50);
    expect(await screen.findByText('Amagwinya (Vetkoek)')).toBeDefined();

    // 4. ---- GROUPS & COLLECTIONS HUB
    await goto('#/groups');
    expect(await screen.findByText(/Groups & Collections/)).toBeDefined();
    expect(screen.getByText('Zulu Folklore & Wisdom Keepers')).toBeDefined();
    expect(screen.getByText('Township Indigenous Games League')).toBeDefined();

    // Join a cultural community group
    const joinButton = screen.getAllByRole('button', { name: /^Join / })[0];
    const groupName = joinButton.getAttribute('aria-label')!.replace(/^Join /, '');
    fireEvent.click(joinButton);
    await wait(30);
    expect(screen.getByRole('button', { name: `Leave ${groupName}` }).getAttribute('aria-pressed')).toBe('true');

    // Open a group detail
    fireEvent.click(screen.getByText('Township Indigenous Games League'));
    await wait(30);
    expect(screen.getByText(/kasi_games_sa/)).toBeDefined();
    expect(screen.getByText(/Grouped Items/)).toBeDefined();

    // Click back to all groups
    fireEvent.click(screen.getByText('← Back to All Groups'));
    await wait(30);

    // Switch to Curated Collections tab
    fireEvent.click(screen.getByRole('button', { name: /Collections/ }));
    await wait(30);
    expect(screen.getByText('Gogo Nomsa’s Sunday Feast')).toBeDefined();
    expect(screen.getByText('90s Kasi Street Games: Rules & Nostalgia')).toBeDefined();

    // Open collection detail
    fireEvent.click(screen.getByText('Gogo Nomsa’s Sunday Feast'));
    await wait(30);
    expect(screen.getByText(/Curated by/)).toBeDefined();
    expect(screen.getByText('Umngqusho (samp and beans)')).toBeDefined();

    // Creation remains usable through the compact overview and labelled form controls.
    fireEvent.click(screen.getByText('← Back to All Collections'));
    fireEvent.click(screen.getByRole('button', { name: /^Groups / }));
    fireEvent.click(screen.getByRole('button', { name: '+ Create group' }));
    fireEvent.change(screen.getByLabelText('Group Name'), { target: { value: 'Our Family Stories' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create Community Circle' }));
    expect(await screen.findByRole('heading', { name: 'Our Family Stories' })).toBeDefined();
    fireEvent.click(screen.getByText('← Back to All Groups'));
    fireEvent.click(screen.getByRole('button', { name: /Collections/ }));
    fireEvent.click(screen.getByRole('button', { name: '+ Create collection' }));
    fireEvent.change(screen.getByLabelText('Collection Title'), { target: { value: 'Family favourites' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create Collection', exact: true }));
    expect(await screen.findByRole('heading', { name: 'Family favourites' })).toBeDefined();

    // 5. ---- BATCH GROUPING IN ARCHIVE
    await goto('#/archive');
    expect(await screen.findByText(/Heritage archive/)).toBeDefined();
    // Enable Batch Group mode
    const batchBtn = screen.getByText('📁 Batch Group');
    fireEvent.click(batchBtn);
    await wait(30);
    expect(screen.getByText('Done Selecting')).toBeDefined();

    // Check multiple checkboxes
    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes.length).toBeGreaterThanOrEqual(2);
    fireEvent.click(checkboxes[0]);
    fireEvent.click(checkboxes[1]);
    await wait(20);
    expect(screen.getByText(/2 items selected/)).toBeDefined();

    // Click "Group Selected (2)"
    fireEvent.click(screen.getByText(/Group Selected \(2\)/));
    await wait(30);
    expect(screen.getByText(/Group “2 Selected Items”/)).toBeDefined();
    // Select existing collection
    const colChecks = screen.getAllByRole('checkbox');
    fireEvent.click(colChecks[0]);
    await wait(20);
    // Click Done
    fireEvent.click(screen.getByText('Done'));
    await wait(30);

    // 6. ---- FIREPLACE CHIT-CHAT (MESSAGES)
    await goto('#/messages');
    expect(await screen.findByText(/Fireplace Chit-Chat/)).toBeDefined();
    expect(screen.getAllByText('Gogo Nomsa Khumalo').length).toBeGreaterThanOrEqual(1);
    // Send a message to Gogo Nomsa
    const chatInput = screen.getByPlaceholderText(/Ask Gogo Nomsa/);
    fireEvent.change(chatInput, { target: { value: 'Gogo, how much water should I use for samp?' } });
    fireEvent.click(screen.getByText('Send'));
    await wait(50);
    expect(screen.getAllByText(/how much water should I use for samp/).length).toBeGreaterThanOrEqual(1);

    // 7. ---- SOCIAL PROFILE & FOLLOWING
    await goto('#/user/@gogo_nomsa');
    expect(await screen.findByText('Gogo Nomsa Khumalo')).toBeDefined();
    expect(screen.getByText(/Mntungwa/)).toBeDefined();
    // Follow elder
    const followBtn = screen.getByRole('button', { name: /Follow/ });
    fireEvent.click(followBtn);
    await wait(30);
  });
});
