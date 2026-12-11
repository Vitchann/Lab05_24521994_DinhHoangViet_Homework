import { StrictMode } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useEvidenceWebMCP } from './useEvidenceWebMCP.jsx';
import { ConsentProvider } from '../state/ConsentContext.jsx';

function ToolStatus() {
  const { telemetry, timeline } = useEvidenceWebMCP();
  return <output>{`${telemetry.supported}:${telemetry.registered}:${timeline.registered}`}</output>;
}

afterEach(() => {
  delete document.modelContext;
});

it('registers each read tool through the framework hook and aborts its lifecycle signals', async () => {
  const registrations = [];
  document.modelContext = {
    registerTool: vi.fn((tool, options = {}) => {
      registrations.push({ tool, signal: options.signal });
      return Promise.resolve();
    }),
  };

  const view = render(<ConsentProvider><StrictMode><ToolStatus /></StrictMode></ConsentProvider>);
  await waitFor(() => expect(screen.getByText('true:true:true')).toBeInTheDocument());
  expect(registrations.some(({ tool }) => tool.name === 'queryEvidenceTelemetry')).toBe(true);
  expect(registrations.some(({ tool }) => tool.name === 'compareBanTimeline')).toBe(true);
  const activeSignals = registrations.filter(({ signal }) => signal && !signal.aborted).map(({ signal }) => signal);
  expect(activeSignals).toHaveLength(3);
  view.unmount();
  expect(activeSignals.every((signal) => signal.aborted)).toBe(true);
});
