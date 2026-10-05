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

describe('Traditional Ceremonies, Lobola & Weddings, Books, Food & Play activities Hub', () => {
  it('exercises Ceremonies Hub, Lobola protocols, step checklists, and creating/grouping items end to end', async () => {
    render(
      <AppProvider>
        <App />
      </AppProvider>,
    );

    // Onboard user
    fireEvent.click(await screen.findByText('Get started'));
    fireEvent.change(screen.getByPlaceholderText('Your name or nickname'), { target: { value: 'Sipho' } });
    fireEvent.click(screen.getByText('Next'));
    fireEvent.click(screen.getByText('Start learning'));
    await wait(50);

    // Verify Facebook Left Sidebar has shortcuts
    expect(screen.getByText(/Lobola & Wedding Ceremonies/)).toBeDefined();
    expect(screen.getByText(/Books, Novels & Literature/)).toBeDefined();
    expect(screen.getByText(/Traditional Food & Recipes/)).toBeDefined();
    expect(screen.getByText(/Play Activities & Indigenous Games/)).toBeDefined();

    // Verify Feed Filter has ceremony, literature, food, games tabs
    expect(screen.getByText('💍 Lobola & Weddings')).toBeDefined();
    expect(screen.getByText('📚 Books & Poetry')).toBeDefined();
    expect(screen.getByText('🍲 Food & Recipes')).toBeDefined();
    expect(screen.getByText('🎮 Games & Play')).toBeDefined();

    // 1. ---- NAVIGATE TO CEREMONIES HUB
    await goto('#ceremonies');
    await wait(50);

    expect(screen.getByText(/Traditional Marriage & Lobola Hub/)).toBeDefined();
    expect(screen.getByText(/Zulu Lobola Negotiation/)).toBeDefined();
    expect(screen.getByText(/Umgcagco & Umabo/)).toBeDefined();

    // 2. ---- FILTER BY LOBOLA ONLY
    fireEvent.click(screen.getByText('🐂 Lobola & Bogadi'));
    await wait(30);
    expect(screen.getByText(/Zulu Lobola Negotiation/)).toBeDefined();

    // 3. ---- FILTER BY WEDDING ONLY
    fireEvent.click(screen.getByText('👰 Traditional Weddings'));
    await wait(30);
    expect(screen.getByText(/Umgcagco & Umabo/)).toBeDefined();

    // 4. ---- SEARCH CUSTOMS
    fireEvent.click(screen.getByText('🌟 All Protocols'));
    const searchInput = screen.getByPlaceholderText(/Search customs, terms/);
    fireEvent.change(searchInput, { target: { value: 'amasi' } });
    await wait(30);
    const amasiMatches = screen.getAllByText(/Ukutyiswa Amasi/);
    expect(amasiMatches.length).toBeGreaterThan(0);

    // 5. ---- OPEN CEREMONY PROTOCOL MODAL
    fireEvent.click(amasiMatches[0]);
    await wait(30);

    expect(screen.getByText(/Customary Participants/)).toBeDefined();
    expect(screen.getByText(/Sacred Inhlonipho & Customary Taboos/)).toBeDefined();
    expect(screen.getByText(/Traditional Attire & Regalia Guide/)).toBeDefined();

    // Check off an interactive stage
    const stepButtons = screen.getAllByTitle(/Mark completed/);
    if (stepButtons.length > 0) {
      fireEvent.click(stepButtons[0]);
      await wait(30);
      expect(screen.getByText(/Completed ✓/)).toBeDefined();
    }

    // Share ceremony guide to Kraal feed
    fireEvent.click(screen.getByText(/Share this Guide to Kraal Feed/));
    await wait(30);

    // Close ceremony modal
    fireEvent.click(screen.getByText('Close'));
    await wait(30);

    // 6. ---- RETURN TO HOME FEED AND VERIFY SHARED CEREMONY POST
    await goto('#/');
    await wait(50);
    expect(screen.getAllByText(/Preserving our sacred traditions/).length).toBeGreaterThan(0);

    // 7. ---- TEST COMPOSER CREATING A NOVEL / LITERATURE ITEM
    fireEvent.click(screen.getByText(/Book \/ Novel/));
    await wait(30);

    expect(screen.getByText('Make a Cultural Treasure')).toBeDefined();
    fireEvent.change(screen.getByPlaceholderText(/e.g. Native Life in South Africa/), {
      target: { value: 'Mhudi by Sol T. Plaatje (Chapter 1)' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Paste or write the literary text/), {
      target: { value: 'Two hundred years ago the Bechuana tribes inhabited the plateau north of the Vaal River...' },
    });

    // Select a group or collection
    fireEvent.click(screen.getByText('Publish & Share to Kraal'));
    await wait(50);

    expect(screen.getAllByText(/Mhudi by Sol T. Plaatje/).length).toBeGreaterThan(0);

    // 8. ---- TEST NAVIGATING TO LIBRARY & READER
    await goto('#library');
    await wait(50);
    expect(screen.getByText(/Heritage Library/)).toBeDefined();
    expect(screen.getAllByText(/Sol T. Plaatje/).length).toBeGreaterThan(0);

    // 9. ---- TEST NAVIGATING TO KITCHEN
    await goto('#kitchen');
    await wait(50);
    expect(screen.getByText(/Heritage Kitchen/)).toBeDefined();

    // 10. ---- TEST NAVIGATING TO GAMES
    await goto('#games');
    await wait(50);
    expect(screen.getAllByText(/Morabaraba/).length).toBeGreaterThan(0);
  });
});
