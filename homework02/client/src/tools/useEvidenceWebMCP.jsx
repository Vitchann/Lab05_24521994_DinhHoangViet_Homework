import { useMemo } from 'react';
import { useWebMCP } from 'use-webmcp-tool';
import { createReadToolDefinitions } from './definitions.js';

export function useEvidenceWebMCP() {
  const [telemetryDefinition, timelineDefinition] = useMemo(() => createReadToolDefinitions(), []);
  const telemetry = useWebMCP(telemetryDefinition);
  const timeline = useWebMCP(timelineDefinition);
  return { telemetry, timeline };
}
