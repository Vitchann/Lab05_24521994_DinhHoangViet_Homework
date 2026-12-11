import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProvider } from '../state/AppStateContext.jsx';
import { getJson, postJson } from '../lib/api.js';
import { ConsentProvider } from '../state/ConsentContext.jsx';
import EvidenceDashboard from './EvidenceDashboard.jsx';

vi.mock('../lib/api.js', () => ({ getJson: vi.fn(), postJson: vi.fn() }));

const records = Array.from({ length: 15 }, (_, index) => ({
  _id: `record-${index + 1}`,
  title: `Test evidence ${index + 1}`,
  description: 'Synthetic UI fixture for component tests.',
  player: index < 10 ? 'Himass' : 'TanVuu',
  tournamentStage: index % 2 === 0 ? 'Group stage' : 'Final',
  verificationStatus: index % 3 === 0 ? 'simulated' : 'unverified',
  telemetry: { fps: null, verticalRecoilDeg: null, syncOffsetMs: null },
  provenance: { sourceUrl: null },
}));

function renderDashboard() {
  return render(<AppProvider><ConsentProvider><EvidenceDashboard /></ConsentProvider></AppProvider>);
}

describe('EvidenceDashboard', () => {
  beforeEach(() => {
    getJson.mockReset();
    postJson.mockReset();
    postJson.mockResolvedValue({ item: { _id: 'draft-test' } });
    getJson.mockImplementation((path) => Promise.resolve(
      path.includes('ban-timeline') ? { items: [], total: 0 } : { items: records, total: records.length },
    ));
  });

  it('loads evidence and displays an explicit source-missing state', async () => {
    renderDashboard();
    expect(await screen.findByRole('heading', { name: 'Evidence reels' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute('href', '#main-content');
    expect(screen.getAllByText('No source provided')).toHaveLength(12);
    expect(screen.getAllByRole('article')).toHaveLength(12);
  });

  it('filters by player and stage without storing derived arrays', async () => {
    renderDashboard();
    await screen.findByRole('heading', { name: 'Evidence reels' });
    fireEvent.change(screen.getByLabelText('Player'), { target: { value: 'TanVuu' } });
    expect(screen.getAllByRole('article')).toHaveLength(5);
    fireEvent.change(screen.getByLabelText('Tournament stage'), { target: { value: 'Final' } });
    expect(screen.getAllByRole('article')).toHaveLength(2);
    expect(screen.getByText('2 results')).toBeInTheDocument();
  });

  it('paginates visible cards and resets to page one when filters change', async () => {
    renderDashboard();
    await screen.findByRole('heading', { name: 'Evidence reels' });
    const pagination = screen.getByRole('navigation', { name: 'Evidence pages' });
    fireEvent.click(within(pagination).getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(3);
    fireEvent.change(screen.getByLabelText('Player'), { target: { value: 'TanVuu' } });
    expect(screen.queryByRole('navigation', { name: 'Evidence pages' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(5);
  });

  it('keeps the interface usable when the backend request fails', async () => {
    getJson.mockRejectedValue(new Error('API unavailable'));
    renderDashboard();
    expect(await screen.findByRole('alert')).toHaveTextContent('API unavailable');
    await waitFor(() => expect(getJson).toHaveBeenCalledTimes(2));
  });

  it('aborts pending API requests when the dashboard unmounts', () => {
    const signals = [];
    getJson.mockImplementation((_path, signal) => {
      signals.push(signal);
      return new Promise(() => {});
    });
    const view = renderDashboard();
    expect(signals).toHaveLength(2);
    view.unmount();
    expect(signals.every((signal) => signal.aborted)).toBe(true);
  });

  it('keeps the manual read-tool tester usable when native WebMCP is unavailable', async () => {
    renderDashboard();
    expect(await screen.findByText('Native WebMCP unavailable in this browser')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Tool'), { target: { value: 'compareBanTimeline' } });
    fireEvent.change(screen.getByLabelText('JSON input'), { target: { value: '{"player":"Himass"}' } });
    fireEvent.click(screen.getByRole('button', { name: 'Run tool' }));
    await screen.findByLabelText('Tool output');
    expect(screen.getByLabelText('Tool output')).toHaveTextContent('No timeline entries were supplied');
  });
});
