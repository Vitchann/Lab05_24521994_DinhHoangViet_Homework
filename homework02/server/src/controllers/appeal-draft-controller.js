import * as appealDraftService from '../services/appeal-draft-service.js';
import { createDemoSession } from '../middleware/demo-identity.js';

export { createDemoSession };

export async function listOwnDrafts(request, response) {
  response.json({ items: await appealDraftService.listOwnDrafts(request.demoOwnerHash) });
}

export async function createDraft(request, response) {
  const item = await appealDraftService.createDraft(request.body, request.demoOwnerHash);
  response.status(201).json({ item });
}
