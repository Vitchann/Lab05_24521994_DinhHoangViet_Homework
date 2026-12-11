import test from 'node:test';
import assert from 'node:assert/strict';
import { EvidenceReel } from '../src/models/EvidenceReel.js';
import { BanTimelineRecord } from '../src/models/BanTimelineRecord.js';
import { CommunityAppealDraft } from '../src/models/CommunityAppealDraft.js';

test('evidence reels accept labeled simulated telemetry and allow unknown media', () => {
  const reel = new EvidenceReel({
    title: 'Demo evidence item',
    description: 'A clearly simulated fixture.',
    player: 'Himass',
    tournamentStage: 'Demo stage',
    verificationStatus: 'simulated',
  });

  assert.equal(reel.validateSync(), undefined);
  assert.equal(reel.videoUrl, null);
  assert.equal(reel.telemetry.units.fps, 'frames per second');
  assert.equal(EvidenceReel.schema.options.timestamps, true);
});

test('evidence reel validates telemetry bounds, status and URL schemes', () => {
  const reel = new EvidenceReel({
    title: 'Invalid evidence item',
    description: 'Invalid fixture',
    player: 'Himass',
    tournamentStage: 'Demo stage',
    verificationStatus: 'official',
    videoUrl: 'javascript:alert(1)',
    telemetry: { fps: -2 },
  });

  const error = reel.validateSync();
  assert.ok(error.errors.verificationStatus);
  assert.ok(error.errors.videoUrl);
  assert.ok(error.errors['telemetry.fps']);
});

test('ban timeline records require explicit verification state and use stable lookup indexes', () => {
  const defaultStatus = new BanTimelineRecord({ player: 'Himass', eventType: 'reported', summary: 'Test' });
  assert.equal(defaultStatus.verificationStatus, 'unverified');
  const invalidStatus = new BanTimelineRecord({
    player: 'Himass', eventType: 'reported', summary: 'Test', verificationStatus: 'official',
  });
  assert.ok(invalidStatus.validateSync().errors.verificationStatus);
  assert.ok(BanTimelineRecord.schema.indexes().some(([keys]) => keys.player === 1 && keys.eventDate === 1));
});

test('appeal claims require individual verification labels and titles have minimum length', () => {
  const draft = new CommunityAppealDraft({
    title: 'Hi',
    body: 'This body contains enough text to pass the minimum length check.',
    claims: [{ text: 'A claim without a status' }],
  });
  const error = draft.validateSync();
  assert.ok(error.errors.title);
  assert.ok(error.errors['claims.0.verificationStatus']);
});
