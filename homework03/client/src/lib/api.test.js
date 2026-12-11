import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from './api.js';

afterEach(() => vi.unstubAllGlobals());

describe('apiRequest', () => {
  it('sends a verified-user bearer token and a JSON body', async () => {
    const user = { getIdToken: vi.fn().mockResolvedValue('short-lived-id-token') };
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ item: { _id: 'm1' } }) });
    vi.stubGlobal('fetch', fetchMock);
    const result = await apiRequest('/api/rooms/community-appeal-hub/messages', user, { method: 'POST', body: JSON.stringify({ text: 'Hello' }) });
    expect(result.item._id).toBe('m1');
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer short-lived-id-token');
    expect(fetchMock.mock.calls[0][1].headers['Content-Type']).toBe('application/json');
  });

  it('does not send caller identity after an API error', async () => {
    const user = { getIdToken: async () => 'token' };
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 401, json: async () => ({ error: { message: 'Authentication required.' } }) });
    vi.stubGlobal('fetch', fetchMock);
    await expect(apiRequest('/api/rooms', user)).rejects.toThrow('Authentication required.');
    expect(JSON.stringify(fetchMock.mock.calls[0][1].headers)).not.toContain('senderUid');
  });
});
