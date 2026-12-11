import { getJson } from '../lib/api.js';

function strictObject(value, allowed, required) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Input must be a JSON object.');
  const unknown = Object.keys(value).filter((key) => !allowed.includes(key));
  if (unknown.length) throw new Error(`Unsupported input field: ${unknown[0]}.`);
  for (const key of required) if (!(key in value)) throw new Error(`Missing required field: ${key}.`);
  return value;
}

function validateReelIdInput(input) {
  const value = strictObject(input, ['reelId'], ['reelId']);
  if (typeof value.reelId !== 'string' || !/^[a-f\d]{24}$/i.test(value.reelId)) {
    throw new Error('reelId must be a 24-character hexadecimal database ID.');
  }
  return value.reelId;
}

function validatePlayerInput(input) {
  const value = strictObject(input, ['player'], ['player']);
  if (typeof value.player !== 'string' || !value.player.trim() || value.player.length > 80) {
    throw new Error('player must be a non-empty string of at most 80 characters.');
  }
  return value.player.trim();
}

async function asToolResult(signal, action) {
  try {
    return await action();
  } catch (error) {
    if (signal?.aborted) throw error;
    return { error: error.message || 'Tool request failed.' };
  }
}

export function createReadToolDefinitions(readJson = getJson) {
  return [
    {
      name: 'queryEvidenceTelemetry',
      description: 'Reads a telemetry record and its provenance for one evidence reel.',
      inputSchema: {
        type: 'object',
        properties: { reelId: { type: 'string', pattern: '^[a-fA-F0-9]{24}$', description: 'Database ID of the evidence reel.' } },
        required: ['reelId'],
        additionalProperties: false,
      },
      outputSchema: {
        anyOf: [
          { type: 'object', properties: { item: { type: 'object' } }, required: ['item'] },
          { type: 'object', properties: { error: { type: 'string' } }, required: ['error'] },
        ],
      },
      annotations: { readOnlyHint: true, untrustedContentHint: true },
      execute(input, { signal } = {}) {
        return asToolResult(signal, async () => {
          const reelId = validateReelIdInput(input);
          return readJson(`/api/v2/reels/${reelId}/telemetry`, signal);
        });
      },
    },
    {
      name: 'compareBanTimeline',
      description: 'Reads sourced timeline entries for a player and reports when records are absent.',
      inputSchema: {
        type: 'object',
        properties: { player: { type: 'string', minLength: 1, maxLength: 80, description: 'Player name to look up.' } },
        required: ['player'],
        additionalProperties: false,
      },
      outputSchema: {
        anyOf: [
          { type: 'object', properties: { items: { type: 'array' }, total: { type: 'number' }, caveat: { type: 'string' } }, required: ['items', 'total', 'caveat'] },
          { type: 'object', properties: { error: { type: 'string' } }, required: ['error'] },
        ],
      },
      annotations: { readOnlyHint: true, untrustedContentHint: true },
      execute(input, { signal } = {}) {
        return asToolResult(signal, async () => {
          const player = validatePlayerInput(input);
          const query = new URLSearchParams({ player, limit: '100' });
          const result = await readJson(`/api/v2/ban-timeline?${query}`, signal);
          return {
            items: result.items,
            total: result.total,
            caveat: result.total === 0
              ? 'No timeline entries were supplied; missing records do not support a conclusion.'
              : 'Entries reflect the listed source and verification status; timing alone does not establish causation.',
          };
        });
      },
    },
  ];
}
