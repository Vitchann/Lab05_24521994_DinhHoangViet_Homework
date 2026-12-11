import * as evidenceService from '../services/evidence-service.js';

export async function listReels(request, response) {
  response.json(await evidenceService.listReels(request.query));
}

export async function getReel(request, response) {
  response.json({ item: await evidenceService.getReel(request.params.id) });
}

export async function getTelemetry(request, response) {
  response.json({ item: await evidenceService.getTelemetry(request.params.id) });
}

export async function listBanTimeline(request, response) {
  response.json(await evidenceService.listBanTimeline(request.query));
}
