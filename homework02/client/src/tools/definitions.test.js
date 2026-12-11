import { describe, expect, it, vi } from 'vitest';
import { createDraftToolDefinition, createReadToolDefinitions } from './definitions.js';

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

  it('does not create a session or write when the person cancels the appeal draft', async () => {
    const requestApproval = vi.fn().mockResolvedValue(false);
    const readJson = vi.fn().mockResolvedValue({ item: { _id: '0123456789abcdef01234567', title: 'Test evidence', verificationStatus: 'simulated' } });
    const writeJson = vi.fn();
    const draft = createDraftToolDefinition(requestApproval, readJson, writeJson);
    expect(draft.annotations.readOnlyHint).toBe(false);
    const result = await draft.execute({
      title: 'Appeal draft', body: 'This text is unverified and intended for review.', evidenceReelIds: ['0123456789abcdef01234567'],
    }, {});
    expect(result.status).toBe('cancelled');
    expect(requestApproval).toHaveBeenCalledWith(
      expect.objectContaining({ evidence: [expect.objectContaining({ verificationStatus: 'simulated' })] }),
      undefined,
    );
    expect(readJson).toHaveBeenCalledTimes(1);
    expect(writeJson).not.toHaveBeenCalled();
  });

  it('posts a draft only after explicit approval and a server session response', async () => {
    const requestApproval = vi.fn().mockResolvedValue(true);
    const readJson = vi.fn()
      .mockResolvedValueOnce({ item: { _id: '0123456789abcdef01234567', verificationStatus: 'simulated' } })
      .mockResolvedValueOnce({ mode: 'demo' });
    const writeJson = vi.fn().mockResolvedValue({ item: { _id: 'draft-1' } });
    const draft = createDraftToolDefinition(requestApproval, readJson, writeJson);
    const result = await draft.execute({
      title: 'Appeal draft', body: 'This text is unverified and intended for review.', evidenceReelIds: ['0123456789abcdef01234567'],
    }, {});
    expect(readJson).toHaveBeenLastCalledWith('/api/v2/demo-session', undefined);
    expect(writeJson).toHaveBeenCalledWith('/api/v2/appeal-drafts', expect.objectContaining({
      title: 'Appeal draft', evidenceReelIds: ['0123456789abcdef01234567'],
    }), { 'X-Human-Consent': 'approved' }, undefined);
    expect(result.status).toBe('staged');
  });

  it('rejects malformed draft input before showing the approval dialog', async () => {
    const requestApproval = vi.fn();
    const draft = createDraftToolDefinition(requestApproval, vi.fn(), vi.fn());
    expect(await draft.execute({ title: 'x', body: 'short', evidenceReelIds: [], extra: 'ignored' }, {})).toHaveProperty('error');
    expect(requestApproval).not.toHaveBeenCalled();
  });

  it('stops a cancelled WebMCP draft call before creating a session or sending a write', async () => {
    const controller = new AbortController();
    const requestApproval = vi.fn((_draft, signal) => new Promise((resolve) => {
      signal.addEventListener('abort', () => resolve(false), { once: true });
    }));
    const readJson = vi.fn().mockResolvedValue({ item: { _id: '0123456789abcdef01234567' } });
    const writeJson = vi.fn();
    const draft = createDraftToolDefinition(requestApproval, readJson, writeJson);
    const execution = draft.execute({
      title: 'Appeal draft', body: 'This text is unverified and intended for review.', evidenceReelIds: ['0123456789abcdef01234567'],
    }, { signal: controller.signal });
    await vi.waitFor(() => expect(requestApproval).toHaveBeenCalled());
    controller.abort();
    await expect(execution).rejects.toThrow('cancelled');
    expect(writeJson).not.toHaveBeenCalled();
  });

  it('does not mutate if the consent UI is missing or the demo session cannot be created', async () => {
    const input = { title: 'Appeal draft', body: 'This text is unverified and intended for review.', evidenceReelIds: [] };
    const missingUiWrite = vi.fn();
    const missingUi = createDraftToolDefinition(() => { throw new Error('Consent UI unavailable.'); }, vi.fn(), missingUiWrite);
    expect(await missingUi.execute(input, {})).toHaveProperty('error', 'Consent UI unavailable.');
    expect(missingUiWrite).not.toHaveBeenCalled();

    const failedSessionRead = vi.fn().mockRejectedValue(new Error('Demo session unavailable.'));
    const failedSessionWrite = vi.fn();
    const failedSession = createDraftToolDefinition(vi.fn().mockResolvedValue(true), failedSessionRead, failedSessionWrite);
    expect(await failedSession.execute(input, {})).toHaveProperty('error', 'Demo session unavailable.');
    expect(failedSessionWrite).not.toHaveBeenCalled();
  });
});
