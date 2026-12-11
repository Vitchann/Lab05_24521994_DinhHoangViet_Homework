import { useMemo } from 'react';
import { useWebMCP } from 'use-webmcp-tool';
import { createDraftToolDefinition, createReadToolDefinitions } from './definitions.js';
import { useConsentRequest } from '../state/ConsentContext.jsx';

export function useEvidenceWebMCP() {
  const requestApproval = useConsentRequest();
  const [telemetryDefinition, timelineDefinition, draftDefinition] = useMemo(
    () => [...createReadToolDefinitions(), createDraftToolDefinition(requestApproval)],
    [requestApproval],
  );
  const telemetry = useWebMCP(telemetryDefinition);
  const timeline = useWebMCP(timelineDefinition);
  const draft = useWebMCP(draftDefinition);
  return { telemetry, timeline, draft };
}
