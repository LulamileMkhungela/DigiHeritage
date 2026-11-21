// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import FamilyTime from '../screens/FamilyTime';

let utterance: FakeSpeech | undefined;
class FakeSpeech {
  text: string; lang = ''; onend: (() => void) | null = null; onerror: (() => void) | null = null;
  constructor(text: string) { this.text = text; utterance = this; }
}
const speech = { speak: vi.fn(), cancel: vi.fn(), pause: vi.fn(), resume: vi.fn() };
beforeEach(() => { localStorage.clear(); utterance = undefined; vi.clearAllMocks(); Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: speech }); Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: FakeSpeech }); });
afterEach(() => { cleanup(); delete (window as any).speechSynthesis; delete (window as any).SpeechSynthesisUtterance; });

describe('Family time', () => {
  it('offers original stories, a working story activity, feelings and reading tips', () => {
    render(<FamilyTime />);
    expect(screen.getByText(/not traditional tales/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    fireEvent.change(screen.getByLabelText('Who?'), { target: { value: 'a clever bird' } });
    fireEvent.change(screen.getByLabelText('Where?'), { target: { value: 'a river' } });
    fireEvent.change(screen.getByLabelText('What happened?'), { target: { value: 'heard a new song' } });
    fireEvent.click(screen.getByRole('button', { name: 'Start our story' }));
    expect(screen.getByRole('status').textContent).toContain('a clever bird was in a river and heard a new song');
    fireEvent.change(screen.getByLabelText('Who?'), { target: { value: 'a child' } });
    expect(screen.queryByRole('status')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Worried' }));
    expect(screen.getByRole('status').textContent).toContain('feel worried');
    fireEvent.click(screen.getByRole('button', { name: 'Tips' }));
    expect(screen.getByText(/Let your child help choose a story/)).toBeTruthy();
  });
  it('reads a story, talks about it, and supports actual device speech controls', () => {
    const { unmount } = render(<FamilyTime storyId="seeds-for-everyone" />);
    expect(screen.getByText(/They had one pot and two ideas/)).toBeTruthy();
    expect(within(screen.getByRole('region', { name: 'Talk about it' })).getAllByRole('listitem')).toHaveLength(3);
    fireEvent.click(screen.getByRole('button', { name: 'Listen' }));
    expect(speech.speak).toHaveBeenCalledTimes(1);
    expect(utterance?.text).toContain('Lebo found a small packet of seeds');
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(speech.pause).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Resume' }));
    expect(speech.resume).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    const count = speech.cancel.mock.calls.length;
    act(() => utterance?.onend?.());
    unmount();
    expect(speech.cancel.mock.calls.length).toBeGreaterThan(count);
  });
  it('explains unsupported speech and reports playback failures', () => {
    delete (window as any).speechSynthesis;
    const { unmount } = render(<FamilyTime storyId="the-family-song" />);
    expect(screen.getByRole('status').textContent).toContain('not available');
    expect((screen.getByRole('button', { name: 'Listen' }) as HTMLButtonElement).disabled).toBe(true);
    unmount();
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: speech });
    render(<FamilyTime storyId="the-family-song" />);
    fireEvent.click(screen.getByRole('button', { name: 'Listen' }));
    act(() => utterance?.onerror?.());
    expect(screen.getByRole('alert').textContent).toContain('Could not play');
  });
  it('plays the counting game with helpful retries, next questions, finish and replay', () => {
    render(<FamilyTime />);
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    fireEvent.click(screen.getByRole('button', { name: /Count together/ }));
    expect(screen.getByRole('img', { name: '2 dots' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '1', exact: true }));
    expect(screen.getByRole('status').textContent).toContain('Not quite');
    fireEvent.click(screen.getByRole('button', { name: '2', exact: true }));
    expect(screen.getByRole('status').textContent).toContain('right');
    fireEvent.click(screen.getByRole('button', { name: 'Next question' }));
    expect(screen.getByRole('img', { name: '3 dots' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '3', exact: true }));
    fireEvent.click(screen.getByRole('button', { name: 'Next question' }));
    fireEvent.click(screen.getByRole('button', { name: '4', exact: true }));
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }));
    expect(screen.getByText(/You finished all 3 questions/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Play again' }));
    expect(screen.getByText('Question 1 of 3')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /All activities/ }));
    fireEvent.click(screen.getByRole('button', { name: /Find the first letter/ }));
    fireEvent.click(screen.getByRole('button', { name: 'S', exact: true }));
    fireEvent.click(screen.getByRole('button', { name: 'Next question' }));
    expect(screen.getByText(/word POT/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'P', exact: true }));
    fireEvent.click(screen.getByRole('button', { name: 'Next question' }));
    fireEvent.click(screen.getByRole('button', { name: 'C', exact: true }));
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }));
    expect(screen.getByText(/You finished all 3 questions/)).toBeTruthy();
  });
  it('saves optional read marks locally and allows removing them', () => {
    const { unmount } = render(<FamilyTime storyId="seeds-for-everyone" />);
    fireEvent.click(screen.getByRole('button', { name: 'Mark as read' }));
    expect(screen.getByText('Marked as read on this browser.')).toBeTruthy();
    unmount();
    const list = render(<FamilyTime />);
    expect(screen.getByRole('button', { name: /Seeds for everyone/ }).textContent).toContain('Read');
    list.unmount();
    render(<FamilyTime storyId="seeds-for-everyone" />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove read mark' }));
    expect(screen.queryByText('Marked as read on this browser.')).toBeNull();
    expect(JSON.parse(localStorage.getItem('digiheritage-family-read-v1') || '[]')).toEqual([]);
  });
  it('explains if a read mark cannot be saved', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => { throw new Error('storage unavailable'); });
    render(<FamilyTime storyId="seeds-for-everyone" />);
    fireEvent.click(screen.getByRole('button', { name: 'Mark as read' }));
    expect(screen.getByRole('alert').textContent).toContain('Could not save');
    expect(screen.getByRole('button', { name: 'Mark as read' }).getAttribute('aria-pressed')).toBe('false');
    vi.restoreAllMocks();
  });

});
