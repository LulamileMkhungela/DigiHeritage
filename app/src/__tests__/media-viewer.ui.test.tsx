// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import MediaModalViewer, { type MediaViewerItem } from '../components/MediaModalViewer';

const award = vi.fn();
vi.mock('../state/store', () => ({ useApp: () => ({ profile: null, award, toast: vi.fn(), savePost: vi.fn() }) }));
vi.mock('../lib/audio', () => ({ playClick: vi.fn(), playFanfare: vi.fn() }));

const item: MediaViewerItem = { id: 'story', title: 'A story', paragraphs: ['First sentence. Second sentence.'], videoDemonstration: { title: 'Scenes', durationSec: 20, scenes: [{ time: 0, title: 'Opening', visualDesc: 'A village', caption: 'A new day' }] } };
let utterances: FakeUtterance[];
class FakeUtterance {
  text: string;
  rate = 1;
  onend: (() => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  constructor(text: string) { this.text = text; utterances.push(this); }
}
const speech = { speak: vi.fn(), cancel: vi.fn(), pause: vi.fn(), resume: vi.fn() };

beforeEach(() => {
  utterances = [];
  vi.clearAllMocks();
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: speech });
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: FakeUtterance });
});
afterEach(() => { cleanup(); delete (window as any).speechSynthesis; delete (window as any).SpeechSynthesisUtterance; });

describe('media viewer', () => {
  it('reads text and honestly explains missing video and scene descriptions', () => {
    render(<MediaModalViewer isOpen onClose={() => {}} item={item} />);
    expect(screen.getByText('First sentence. Second sentence.')).toBeTruthy();
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Media options' })).getByRole('button', { name: /Video/ }));
    expect(screen.getByText(/No video is available/)).toBeTruthy();
    expect(document.querySelector('video')).toBeNull();
    fireEvent.click(screen.getByText('Read scene descriptions'));
    expect(screen.getByText('A village')).toBeTruthy();
    expect(award).not.toHaveBeenCalled();
  });

  it('uses actual speech events, pauses, resumes, jumps, and stops on mode change', () => {
    const { unmount } = render(<MediaModalViewer isOpen onClose={() => {}} item={item} initialMode="listen" />);
    fireEvent.click(screen.getByRole('button', { name: 'Play read-aloud' }));
    expect(speech.speak).toHaveBeenCalledTimes(1);
    expect(utterances[0].text).toBe('First sentence.');
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(speech.pause).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Resume' }));
    expect(speech.resume).toHaveBeenCalled();
    act(() => utterances[0].onend?.());
    expect(utterances[1].text).toBe('Second sentence.');
    fireEvent.click(screen.getByRole('button', { name: 'First sentence.' }));
    expect(utterances[2].text).toBe('First sentence.');
    act(() => utterances[1].onend?.()); // stale completion must not advance
    expect(utterances).toHaveLength(3);
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Media options' })).getByRole('button', { name: /Read/ }));
    act(() => utterances[2].onend?.());
    expect(award).not.toHaveBeenCalled();
    const count = speech.cancel.mock.calls.length;
    unmount();
    expect(speech.cancel.mock.calls.length).toBeGreaterThan(count);
  });

  it('reports missing speech support and playback errors', () => {
    delete (window as any).speechSynthesis;
    const { unmount } = render(<MediaModalViewer isOpen onClose={() => {}} item={item} initialMode="listen" />);
    expect(screen.getByRole('status').textContent).toContain('not available');
    expect((screen.getByRole('button', { name: 'Play read-aloud' }) as HTMLButtonElement).disabled).toBe(true);
    unmount();
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: speech });
    render(<MediaModalViewer isOpen onClose={() => {}} item={item} initialMode="listen" />);
    fireEvent.click(screen.getByRole('button', { name: 'Play read-aloud' }));
    act(() => utterances[0].onerror?.({ error: 'network' }));
    expect(screen.getByRole('alert').textContent).toContain('Unable to play speech');
    expect(award).not.toHaveBeenCalled();
  });

  it('renders real video only when a source is provided', () => {
    render(<MediaModalViewer isOpen onClose={() => {}} item={{ ...item, videoUrl: '/test.mp4' }} initialMode="video" />);
    expect(document.querySelector('video')?.getAttribute('src')).toBe('/test.mp4');
    expect(screen.queryByText(/No video is available/)).toBeNull();
  });
});
