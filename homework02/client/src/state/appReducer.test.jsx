import { describe, expect, it } from 'vitest';
import { appReducer, initialAppState } from './appReducer.js';
import { selectEvidence } from './selectors.js';

describe('appReducer', () => {
  it('returns a new state for loading without mutating the previous state', () => {
    const next = appReducer(initialAppState, { type: 'evidence/load-started' });
    expect(next.status).toBe('loading');
    expect(initialAppState.status).toBe('idle');
  });

  it('selects the first stable database ID when evidence loads', () => {
    const reels = [{ _id: 'reel-1' }, { _id: 'reel-2' }];
    const next = appReducer(initialAppState, {
      type: 'evidence/load-succeeded', reels, banTimeline: [],
    });
    expect(next.selectedReelId).toBe('reel-1');
    expect(next.status).toBe('ready');
  });

  it('resets the page on filter changes and clamps the displayed page as derived state', () => {
    const state = { ...initialAppState, page: 9 };
    const filteredState = appReducer(state, { type: 'filters/changed', name: 'player', value: 'Himass' });
    expect(filteredState.page).toBe(1);
    const reels = [{ _id: '1', player: 'Himass' }, { _id: '2', player: 'TanVuu' }];
    const result = selectEvidence({ ...filteredState, reels, page: 9, pageSize: 1 });
    expect(result.totalPages).toBe(1);
    expect(result.page).toBe(1);
    expect(result.visibleItems).toEqual([reels[0]]);
  });

  it('preserves selection only while the selected reel remains in refreshed results', () => {
    const state = { ...initialAppState, selectedReelId: 'old' };
    const next = appReducer(state, { type: 'evidence/load-succeeded', reels: [{ _id: 'new' }], banTimeline: [] });
    expect(next.selectedReelId).toBe('new');
  });
});
