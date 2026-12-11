import { describe, expect, it, vi } from 'vitest';
import { createReadToolDefinitions } from './definitions.js';

describe('read-only agent tools', () => {
  it('declares the two reads read-only and forwards telemetry IDs to the API', async () => {
    const readJson = vi.fn().mockResolvedValue({ item: { telemetry: { fps: null }, verificationStatus: 'unverified' } });
    const [telemetry] = createReadToolDefinitions(readJson);
    expect(telemetry.annotations.readOnlyHint).toBe(true);
    const result = await telemetry.execute({ reelId: '0123456789abcdef01234567' }, { signal: new AbortController().signal });
    expect(readJson).toHaveBeenCalledWith('/api/v2/reels/0123456789abcdef01234567/telemetry', expect.any(AbortSignal));
    expect(result.item.verificationStatus).toBe('unverified');
  });

  it('rejects missing, malformed and unsupported telemetry input fields', async () => {
    const readJson = vi.fn();
    const [telemetry] = createReadToolDefinitions(readJson);
    expect(await telemetry.execute({}, {})).toHaveProperty('error');
    expect(await telemetry.execute({ reelId: 'bad' }, {})).toHaveProperty('error');
    expect(await telemetry.execute({ reelId: '0123456789abcdef01234567', uid: 'untrusted' }, {})).toHaveProperty('error');
    expect(readJson).not.toHaveBeenCalled();
  });

  it('returns an absence caveat for an empty player timeline', async () => {
    const readJson = vi.fn().mockResolvedValue({ items: [], total: 0 });
    const [, timeline] = createReadToolDefinitions(readJson);
    expect(timeline.annotations.readOnlyHint).toBe(true);
    const result = await timeline.execute({ player: 'Himass' }, {});
    expect(result.total).toBe(0);
    expect(result.caveat).toMatch(/do not support a conclusion/i);
    expect(readJson).toHaveBeenCalledWith('/api/v2/ban-timeline?player=Himass&limit=100', undefined);
  });

  it('rejects extra timeline input and respects execution cancellation', async () => {
    const readJson = vi.fn();
    const [, timeline] = createReadToolDefinitions(readJson);
    expect(await timeline.execute({ player: 'Himass', conclusion: 'guilty' }, {})).toHaveProperty('error');
    const controller = new AbortController();
    controller.abort();
    readJson.mockRejectedValue(new Error('cancelled'));
    await expect(timeline.execute({ player: 'Himass' }, { signal: controller.signal })).rejects.toThrow('cancelled');
  });
});
