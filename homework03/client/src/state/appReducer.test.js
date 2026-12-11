import { describe, expect, it } from 'vitest';
import { appReducer, initialState } from './appReducer.js';

const message = (id, roomId = 'community-appeal-hub') => ({ _id: id, roomId, senderName: 'A member', createdAt: '2026-01-01T00:00:00Z' });

describe('appReducer', () => {
  it('deduplicates history and live arrivals by stable database id', () => {
    const withHistory = appReducer(initialState, { type: 'history/succeeded', roomId: 'community-appeal-hub', page: 1, hasMore: false, items: [message('m1')] });
    const withDuplicate = appReducer(withHistory, { type: 'message/received', message: message('m1') });
    const withNewArrival = appReducer(withDuplicate, { type: 'message/received', message: message('m2') });
    expect(withNewArrival.messagesByRoom['community-appeal-hub'].map((item) => item._id)).toEqual(['m1', 'm2']);
  });

  it('stores messages by their room and keeps dispatch operations pure', () => {
    const next = appReducer(initialState, { type: 'message/received', message: message('other', 'hen-ho-nhung-khong-yeu') });
    expect(next.messagesByRoom['community-appeal-hub']).toBeUndefined();
    expect(next.messagesByRoom['hen-ho-nhung-khong-yeu'][0]._id).toBe('other');
    expect(appReducer(initialState, { type: 'unknown' })).toBe(initialState);
  });

  it('clears protected room history when the verified user signs out', () => {
    const signedIn = appReducer(initialState, { type: 'auth/changed', user: { uid: 'person' } });
    const withMessage = appReducer(signedIn, { type: 'message/received', message: message('secret') });
    const signedOut = appReducer(withMessage, { type: 'auth/changed', user: null });
    expect(signedOut.messagesByRoom).toEqual({});
    expect(signedOut.user).toBeNull();
  });
});
