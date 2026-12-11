import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { memo, Profiler } from 'react';
import { AppProvider, AppStateContext, AppDispatchContext, useAppDispatch, useAppState } from '../src/context/AppProvider.jsx';
import { appReducer, initialState, selectEvidence, telemetryStatus } from '../src/context/appReducer.js';
import { ReelCard } from '../src/components/ReelCard.jsx';
import { fetchReels } from '../src/api/reels.js';
import App from '../src/App.jsx';

const fixtures = Array.from({ length: 8 }, (_, index) => ({
  _id: String(index + 1), title: '[SIMULATED] Test record ' + (index + 1),
  description: 'Synthetic test fixture, not esports evidence.', player: index % 2 ? 'TanVuu' : 'Himass',
  tournamentStage: index < 4 ? 'simulated-stage-a' : 'simulated-stage-b',
  fps: index % 3 === 0 ? 60 : index % 3 === 1 ? 58 : 54,
  verticalRecoilDeg: 10, syncOffsetMs: 0, endorsements: 0,
  verificationStatus: 'simulated', videoUrl: null, sourceUrl: null
}));
function response(body, status = 200) {
  return { ok: status < 400, status, json: async () => body };
}
function appFetch() {
  return vi.fn(async () => response({ items: fixtures, totalPages: 1 }));
}
let observers;
beforeEach(() => {
  observers = [];
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback, options) { this.callback = callback; this.options = options; observers.push(this); }
    observe = vi.fn();
    disconnect = vi.fn();
  });
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function () {
    Object.defineProperty(this, 'paused', { configurable: true, value: false });
    this.dispatchEvent(new Event('play'));
    return Promise.resolve();
  });
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function () {
    Object.defineProperty(this, 'paused', { configurable: true, value: true });
    this.dispatchEvent(new Event('pause'));
  });
});
function renderReel() {
  return render(<AppStateContext.Provider value={{ ...initialState, reels: fixtures }}>
    <AppDispatchContext.Provider value={vi.fn()}>
      <ReelCard reel={{ ...fixtures[0], videoUrl: 'https://example.test/simulated.webm' }} />
    </AppDispatchContext.Provider>
  </AppStateContext.Provider>);
}

describe('pure reducer and derived data', () => {
  it('does not mutate previous state and resets page intent on filter changes', () => {
    const state = Object.freeze({ ...initialState, page: 2, reels: Object.freeze(fixtures) });
    const result = appReducer(state, { type: 'filter/player', value: 'Himass' });
    expect(state.page).toBe(2);
    expect(result.page).toBe(1);
    expect(result.reels).toBe(state.reels);
    expect(appReducer(state, { type: 'unknown' })).toBe(state);
  });
  it('derives filtering, pagination, stages, and empty/page bounds', () => {
    const state = { ...initialState, reels: fixtures, page: 2 };
    expect(selectEvidence(state).visibleItems).toHaveLength(2);
    expect(selectEvidence({ ...state, player: 'Himass' }).page).toBe(1);
    expect(selectEvidence({ ...state, player: 'Himass', tournamentStage: 'simulated-stage-b' }).filtered).toHaveLength(2);
    expect(selectEvidence({ ...state, tournamentStage: 'missing' }).visibleItems).toEqual([]);
    expect(selectEvidence(state).stages).toEqual(['simulated-stage-a', 'simulated-stage-b']);
  });
  it('uses the P02 FPS boundaries without interpreting esports evidence', () => {
    expect([60, 59.4, 59.39, 55, 54.99, 0, null, NaN, -1].map(telemetryStatus))
      .toEqual(['NOMINAL', 'NOMINAL', 'MARGINAL', 'MARGINAL', 'DESYNC', 'DESYNC', 'UNKNOWN', 'UNKNOWN', 'UNKNOWN']);
  });
  it('replaces counters only with successful server data', () => {
    const state = { ...initialState, reels: fixtures };
    const failed = appReducer(state, { type: 'endorse/error', id: '1', conflict: true, message: 'Already recorded' });
    expect(failed.reels).toBe(fixtures);
    const result = appReducer(state, { type: 'endorse/success', reel: { ...fixtures[0], endorsements: 17 } });
    expect(result.reels[0].endorsements).toBe(17);
    expect(fixtures[0].endorsements).toBe(0);
  });
});

it('fetches all API pages with credentials and the shared abort signal', async () => {
  const fetch = vi.fn()
    .mockResolvedValueOnce(response({ items: fixtures.slice(0, 6), totalPages: 2 }))
    .mockResolvedValueOnce(response({ items: [fixtures[5], ...fixtures.slice(6)], totalPages: 2 }));
  vi.stubGlobal('fetch', fetch);
  const controller = new AbortController();
  expect(await fetchReels(controller.signal)).toHaveLength(8);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(fetch.mock.calls[1][1]).toMatchObject({ credentials: 'include', signal: controller.signal });
});

it('isolates a memoized dispatch-only consumer from state updates', async () => {
  vi.stubGlobal('fetch', appFetch());
  let renders = 0;
  const commits = vi.fn();
  const DispatchOnly = memo(function DispatchOnly() {
    renders++;
    const dispatch = useAppDispatch();
    return <button onClick={() => dispatch({ type: 'theme/toggle' })}>Change theme</button>;
  });
  function ReadState() { return <span>{useAppState().theme}</span>; }
  render(<AppProvider><Profiler id="dispatch-consumer" onRender={commits}><DispatchOnly /></Profiler><ReadState /></AppProvider>);
  await waitFor(() => expect(screen.getByText('dark')).toBeInTheDocument());
  const before = renders;
  fireEvent.click(screen.getByText('Change theme'));
  expect(screen.getByText('light')).toBeInTheDocument();
  expect(renders).toBe(before);
  expect(commits).toHaveBeenCalled();
});

it('cleans up in-flight archive fetches on provider unmount', () => {
  const fetch = vi.fn(() => new Promise(() => {}));
  vi.stubGlobal('fetch', fetch);
  const view = render(<AppProvider><div>test</div></AppProvider>);
  const signal = fetch.mock.calls[0][1].signal;
  view.unmount();
  expect(signal.aborted).toBe(true);
});

it('clears a selected stage when refreshed records no longer contain it', () => {
  const state = { ...initialState, reels: fixtures, tournamentStage: 'simulated-stage-b' };
  const refreshed = appReducer(state, { type: 'load/success', reels: fixtures.slice(0, 4) });
  expect(refreshed.tournamentStage).toBe('');
  expect(selectEvidence(refreshed).filtered).toHaveLength(4);
});

it('resumes a visible reel when the user returns to the tab without overriding manual pause', async () => {
  let hidden = false;
  vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
  renderReel();
  const video = document.querySelector('video');
  await act(async () => observers[0].callback([{ isIntersecting: true, intersectionRatio: 1 }]));
  expect(video.play).toHaveBeenCalledTimes(1);
  hidden = true;
  fireEvent(document, new Event('visibilitychange'));
  expect(video.paused).toBe(true);
  hidden = false;
  await act(async () => document.dispatchEvent(new Event('visibilitychange')));
  expect(video.play).toHaveBeenCalledTimes(2);
  fireEvent.click(screen.getByRole('button', { name: /Pause video:/ }));
  hidden = true;
  fireEvent(document, new Event('visibilitychange'));
  hidden = false;
  await act(async () => document.dispatchEvent(new Event('visibilitychange')));
  expect(video.play).toHaveBeenCalledTimes(2);
});

it('renders filters, pagination, theme, and honest missing-video states', async () => {
  vi.stubGlobal('fetch', appFetch());
  render(<AppProvider><App /></AppProvider>);
  await screen.findByText('8 records found');
  expect(document.querySelectorAll('.evidence-card')).toHaveLength(6);
  fireEvent.click(screen.getByText('Next →'));
  expect(document.querySelectorAll('.evidence-card')).toHaveLength(2);
  fireEvent.change(screen.getByLabelText('Player'), { target: { value: 'Himass' } });
  expect(document.querySelectorAll('.evidence-card')).toHaveLength(4);
  expect(screen.getByText('Previous', { exact: false })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Light theme' }));
  expect(document.documentElement.dataset.theme).toBe('light');
  fireEvent.click(screen.getByRole('button', { name: 'Vertical reels' }));
  expect(screen.getAllByText('Footage not supplied')).toHaveLength(4);
});

it('displays server success, duplicate conflict, and server error without double increments', async () => {
  const fetch = appFetch();
  fetch.mockImplementation(async (url, options) => {
    if (options.method === 'PATCH') {
      const writes = fetch.mock.calls.filter(([, opts]) => opts?.method === 'PATCH').length;
      return writes === 1 ? response({ ...fixtures[0], endorsements: 1 }) :
        writes === 2 ? response({ error: 'Duplicate' }, 409) : response({ error: 'Database unavailable' }, 503);
    }
    return response({ items: fixtures, totalPages: 1 });
  });
  vi.stubGlobal('fetch', fetch);
  render(<AppProvider><App /></AppProvider>);
  const button = await screen.findByRole('button', { name: 'Endorse evidence: ' + fixtures[0].title });
  fireEvent.click(button);
  await screen.findByText('Endorsement recorded.');
  expect(button.querySelector('.counter')).toHaveTextContent('1');
  fireEvent.click(button);
  await screen.findByText('Your endorsement is already recorded.');
  expect(button.querySelector('.counter')).toHaveTextContent('1');
  fireEvent.click(button);
  await screen.findByText('Database unavailable');
  expect(button.querySelector('.counter')).toHaveTextContent('1');
});

it('uses ratio >= .75 for autoplay, pauses below threshold, and disconnects on unmount', async () => {
  const view = renderReel();
  const observer = observers[0];
  const video = document.querySelector('video');
  expect(observer.options.threshold).toBe(0.75);
  await act(async () => observer.callback([{ isIntersecting: true, intersectionRatio: 0.74 }]));
  expect(video.play).not.toHaveBeenCalled();
  await act(async () => observer.callback([{ isIntersecting: true, intersectionRatio: 0.75 }]));
  expect(video.play).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('button', { name: /Pause video:/ })).toHaveAttribute('aria-pressed', 'true');
  await act(async () => observer.callback([{ isIntersecting: true, intersectionRatio: 0.5 }]));
  expect(video.paused).toBe(true);
  view.unmount();
  expect(observer.disconnect).toHaveBeenCalledTimes(1);
  const playCalls = video.play.mock.calls.length;
  await act(async () => observer.callback([{ isIntersecting: true, intersectionRatio: 1 }]));
  expect(video.play).toHaveBeenCalledTimes(playCalls);
});

it('handles rejected autoplay and late play promises without leaving playback running', async () => {
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValueOnce(new Error('Policy blocked'));
  const view = renderReel();
  await act(async () => observers[0].callback([{ isIntersecting: true, intersectionRatio: 1 }]));
  expect(screen.getByText('Autoplay unavailable. Use the play button.')).toBeInTheDocument();
  let resolvePlay;
  play.mockImplementationOnce(() => new Promise(resolve => { resolvePlay = resolve; }));
  await act(async () => observers[0].callback([{ isIntersecting: true, intersectionRatio: 1 }]));
  const video = document.querySelector('video');
  view.unmount();
  const pauses = video.pause.mock.calls.length;
  await act(async () => resolvePlay());
  expect(video.pause.mock.calls.length).toBeGreaterThan(pauses);
});

it('respects reduced motion and provides manual playback and mute controls', async () => {
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
  renderReel();
  const video = document.querySelector('video');
  await act(async () => observers[0].callback([{ isIntersecting: true, intersectionRatio: 1 }]));
  expect(video.play).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: /Play video:/ }));
  await waitFor(() => expect(video.play).toHaveBeenCalledTimes(1));
  fireEvent.click(screen.getByRole('button', { name: /Mute video:/ }));
  expect(video.muted).toBe(false);
});
