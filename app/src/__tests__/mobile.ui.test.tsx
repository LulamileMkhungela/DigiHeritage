// @vitest-environment jsdom
import { describe, it, expect, beforeAll } from 'vitest';
import { act, fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import App from '../App';
import { AppProvider } from '../state/store';

beforeAll(() => { window.scrollTo = () => undefined; });

describe('mobile-first experience', () => {
  it('lets a user post, react, comment, filter and navigate', async () => {
    window.location.hash = '';
    render(<AppProvider><App /></AppProvider>);
    fireEvent.click(await screen.findByRole('button', { name: 'Explore the app' }));
    expect(await screen.findByRole('heading', { name: 'The Kraal' })).toBeTruthy();
    expect(screen.getByText('Molo, Friend!')).toBeTruthy();
    const daily = screen.getByRole('region', { name: 'A little heritage today' });
    expect(within(daily).getAllByRole('button')).toHaveLength(3);
    expect(within(daily).getByText(/Preview stories before sharing with children/)).toBeTruthy();
    for (const [label, prefix] of [['READ A STORY', '#/stories/'], ['TRY A RECIPE', '#/kitchen/'], ['PLAY TOGETHER', '#/games/']] as const) {
      fireEvent.click(within(screen.getByRole('region', { name: 'A little heritage today' })).getByText(new RegExp(label)).closest('button')!);
      await act(() => new Promise(r => setTimeout(r, 20)));
      expect(window.location.hash.startsWith(prefix)).toBe(true);
      fireEvent.click(within(document.querySelector('.mobile-bottom-nav') as HTMLElement).getByRole('button', { name: 'Home' }));
      await act(() => new Promise(r => setTimeout(r, 20)));
    }

    fireEvent.click(screen.getByRole('button', { name: /Create post/ }));
    fireEvent.change(screen.getByLabelText('Your story'), { target: { value: 'A memory from home.' } });
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Post' }));
    expect(await screen.findByText('A memory from home.')).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const post = screen.getByText('A memory from home.').closest('article')!;
    fireEvent.click(within(post).getByRole('button', { name: /Show respect/ }));
    expect(within(post).getByRole('button', { name: /Remove respect/ }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(within(post).getByRole('button', { name: /Comment/ }));
    fireEvent.change(within(post).getByRole('textbox', { name: /Comment on/ }), { target: { value: 'Thank you for sharing' } });
    fireEvent.click(within(post).getByRole('button', { name: 'Post' }));
    expect(within(post).getByText('Thank you for sharing')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Food', pressed: false }));
    expect(screen.queryByText('A memory from home.')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'All', pressed: false }));
    expect(screen.getByText('A memory from home.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Start exploring/ }));
    await act(() => new Promise(r => setTimeout(r, 20)));
    expect(screen.getByRole('heading', { name: 'Explore' })).toBeTruthy();
    expect(screen.getByText(/not a complete account of South African heritage/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Family time/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Family time/ }));
    await act(() => new Promise(r => setTimeout(r, 20)));
    expect(window.location.hash).toBe('#/family');
    fireEvent.click(screen.getByRole('button', { name: /Seeds for everyone/ }));
    await act(() => new Promise(r => setTimeout(r, 20)));
    expect(window.location.hash).toBe('#/family/seeds-for-everyone');
    expect(screen.getByText(/They had one pot and two ideas/)).toBeTruthy();
    fireEvent.click(within(document.querySelector('.mobile-bottom-nav') as HTMLElement).getByRole('button', { name: 'Explore' }));
    await act(() => new Promise(r => setTimeout(r, 20)));
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search DigiHeritage' }), { target: { value: 'The Zulu Lobola Negotiation Process' } });
    fireEvent.click(screen.getByText('The Zulu Lobola Negotiation Process').closest('button')!);
    await act(() => new Promise(r => setTimeout(r, 20)));
    expect(window.location.hash).toBe('#/ceremonies/lobola-zulu');
    expect(within(screen.getByRole('dialog', { name: 'The Zulu Lobola Negotiation Process' })).getByText(/not been independently verified/)).toBeTruthy();
    fireEvent.click(within(document.querySelector('.mobile-bottom-nav') as HTMLElement).getByRole('button', { name: 'Explore' }));
    await act(() => new Promise(r => setTimeout(r, 20)));

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search DigiHeritage' }), { target: { value: 'umngqusho' } });
    expect(screen.getByText(/No live web sources are connected/)).toBeTruthy();
    expect(screen.getAllByText(/Umngqusho/i).length).toBeGreaterThan(1);
    expect(screen.getByText(/Source: Daily Maverick/)).toBeTruthy();
    fireEvent.click(screen.getByText(/Source: Daily Maverick/).closest('button')!);
    await act(() => new Promise(r => setTimeout(r, 20)));
    expect(window.location.hash).toBe('#/kitchen/umngqusho');
    const nav = document.querySelector('.mobile-bottom-nav') as HTMLElement;
    fireEvent.click(within(nav).getByRole('button', { name: 'Explore' }));
    await act(() => new Promise(r => setTimeout(r, 20)));
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search DigiHeritage' }), { target: { value: 'no-such-heritage-result' } });
    expect(screen.getByText(/No results for/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(screen.getByText('Heritage kitchen')).toBeTruthy();
    fireEvent.click(within(nav).getByRole('button', { name: 'Learn' }));
    await act(() => new Promise(r => setTimeout(r, 20)));
    expect(screen.getByText(/Unit 1:/)).toBeTruthy();
    expect(document.querySelector('.interior-header')?.textContent).toContain('Language learning');
    fireEvent.click(within(nav).getByRole('button', { name: 'Archive' }));
    await act(() => new Promise(r => setTimeout(r, 20)));
    expect(document.querySelector('.interior-header')?.textContent).toContain('Your archive');
    expect(screen.getByPlaceholderText(/Search stories, recipes/)).toBeTruthy();
    fireEvent.click(within(nav).getByRole('button', { name: 'Profile' }));
    await act(() => new Promise(r => setTimeout(r, 20)));
    expect(document.querySelector('.interior-header')?.textContent).toContain('Your profile');
    expect(screen.getByText('Settings')).toBeTruthy();
    // Exercise the actual Explore → Stories launch buttons, not just the viewer in isolation.
    fireEvent.click(within(nav).getByRole('button', { name: 'Explore' }));
    await act(() => new Promise(r => setTimeout(r, 20)));
    fireEvent.click(screen.getByText('Stories'));
    await act(() => new Promise(r => setTimeout(r, 20)));
    fireEvent.click(screen.getAllByTitle('Read full story text')[0]);
    let viewer = screen.getByRole('dialog', { name: /media viewer/ });
    expect(within(viewer).getByRole('navigation', { name: 'Media options' })).toBeTruthy();
    fireEvent.click(within(viewer).getByRole('button', { name: 'Close viewer' }));
    fireEvent.click(screen.getAllByTitle('Listen using your device voice')[0]);
    viewer = screen.getByRole('dialog', { name: /media viewer/ });
    expect(within(viewer).getByText(/Your device reads the text aloud/)).toBeTruthy();
    fireEvent.click(within(viewer).getByRole('button', { name: 'Close viewer' }));
    fireEvent.click(screen.getAllByTitle('Check video availability')[0]);
    viewer = screen.getByRole('dialog', { name: /media viewer/ });
    expect(within(viewer).getByText(/No video is available/)).toBeTruthy();
    fireEvent.click(within(viewer).getByRole('button', { name: 'Close viewer' }));

  });
});
