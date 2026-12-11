import { useEffect, useMemo } from 'react';
import { useAppDispatch, useAppState } from '../state/AppStateContext.jsx';
import { selectEvidence } from '../state/selectors.js';
import { getJson } from '../lib/api.js';
import EvidenceCard from './EvidenceCard.jsx';

export default function EvidenceDashboard() {
  const state = useAppState();
  const dispatch = useAppDispatch();

  useEffect(() => {
    const controller = new AbortController();
    dispatch({ type: 'evidence/load-started' });
    Promise.all([
      getJson('/api/v2/reels?limit=100', controller.signal),
      getJson('/api/v2/ban-timeline?limit=100', controller.signal),
    ]).then(([reels, timeline]) => {
      dispatch({ type: 'evidence/load-succeeded', reels: reels.items, banTimeline: timeline.items });
    }).catch((error) => {
      if (error.name !== 'AbortError') dispatch({ type: 'evidence/load-failed', message: error.message });
    });
    return () => controller.abort();
  }, [dispatch]);

  const evidence = selectEvidence(state);
  const players = useMemo(() => [...new Set(state.reels.map((reel) => reel.player))].sort(), [state.reels]);
  const stages = useMemo(() => [...new Set(state.reels.map((reel) => reel.tournamentStage))].sort(), [state.reels]);
  const selectedReel = state.reels.find((reel) => reel._id === state.selectedReelId);
  const relatedTimeline = selectedReel
    ? state.banTimeline.filter((entry) => entry.player === selectedReel.player)
    : [];

  function setFilter(event) {
    dispatch({ type: 'filters/changed', name: event.target.name, value: event.target.value });
  }

  return (
    <main id="main-content" className="page-shell">
      <header className="site-header">
        <a className="brand" href="#top" aria-label="Evidence Copilot home"><span className="brand-icon" aria-hidden="true">E</span>Fieldnotes<span className="brand-dot">.</span></a>
        <nav aria-label="Main navigation" className="main-nav">
          <a href="#evidence">Evidence</a>
          <a href="#timeline">Timeline</a>
          <a href="#agent-tools">Agent tools</a>
        </nav>
        <span className="connection-label"><span className="connection-dot" aria-hidden="true" /> Evidence workspace</span>
      </header>

      <section className="hero" id="top" aria-labelledby="page-title">
        <div>
          <p className="eyebrow">LAB 05 · EVIDENCE REVIEW</p>
          <h1 id="page-title">Context before conclusions.</h1>
          <p className="hero-copy">Review sourced material and telemetry with clear verification labels.</p>
        </div>
        <div className="hero-stat" aria-label={`${state.reels.length} evidence records loaded`}>
          <strong>{state.reels.length.toString().padStart(2, '0')}</strong><span>records loaded</span>
        </div>
      </section>

      {state.status === 'loading' && <p className="notice" role="status">Loading evidence…</p>}
      {state.status === 'error' && <div className="notice notice-error" role="alert"><p>{state.error}</p><button className="secondary-button" onClick={() => window.location.reload()}>Try again</button></div>}

      <section className="filter-panel" aria-label="Evidence filters">
        <label>Player
          <select name="player" value={state.filters.player} onChange={setFilter}>
            <option value="">All players</option>
            {players.map((player) => <option key={player} value={player}>{player}</option>)}
          </select>
        </label>
        <label>Tournament stage
          <select name="tournamentStage" value={state.filters.tournamentStage} onChange={setFilter}>
            <option value="">All stages</option>
            {stages.map((stage) => <option key={stage} value={stage}>{stage}</option>)}
          </select>
        </label>
        <label>Verification
          <select name="verificationStatus" value={state.filters.verificationStatus} onChange={setFilter}>
            <option value="">Any status</option>
            <option value="verified">Verified</option>
            <option value="unverified">Unverified</option>
            <option value="simulated">Simulated</option>
          </select>
        </label>
        <span className="result-count">{evidence.filtered.length} results</span>
      </section>

      <section className="content-section" id="evidence" aria-labelledby="evidence-heading">
        <div className="section-heading">
          <div><p className="eyebrow">THE REVIEW QUEUE</p><h2 id="evidence-heading">Evidence reels</h2></div>
          <span className="section-count">{evidence.filtered.length.toString().padStart(2, '0')} items</span>
        </div>
        {state.status === 'ready' && evidence.visibleItems.length === 0
          ? <div className="empty-state"><h3>No matching evidence</h3><p>Adjust the filters to see other records.</p></div>
          : <div className="evidence-grid">{evidence.visibleItems.map((reel) => (
            <EvidenceCard key={reel._id} reel={reel} selected={reel._id === state.selectedReelId}
              onSelect={(id) => dispatch({ type: 'reel/selected', id })} />
          ))}</div>}
        {evidence.totalPages > 1 && <nav className="pagination" aria-label="Evidence pages">
          <button className="secondary-button" type="button" disabled={evidence.page <= 1} onClick={() => dispatch({ type: 'page/changed', page: evidence.page - 1 })}>Previous</button>
          <span aria-live="polite">Page {evidence.page} of {evidence.totalPages}</span>
          <button className="secondary-button" type="button" disabled={evidence.page >= evidence.totalPages} onClick={() => dispatch({ type: 'page/changed', page: evidence.page + 1 })}>Next</button>
        </nav>}
      </section>

      <section className="timeline-section" id="timeline" aria-labelledby="timeline-heading">
        <div className="section-heading"><div><p className="eyebrow">SOURCE-AWARE CONTEXT</p><h2 id="timeline-heading">Ban timeline</h2></div></div>
        {!selectedReel
          ? <p className="empty-state">Select an evidence reel to inspect related timeline records.</p>
          : relatedTimeline.length === 0
            ? <p className="empty-state">No timeline entries have been supplied for {selectedReel.player}. No conclusion can be drawn from missing records.</p>
            : <ol className="timeline-list">{relatedTimeline.map((entry) => <li key={entry._id}>
              <span className={`status-pill status-${entry.verificationStatus}`}>{entry.verificationStatus}</span>
              <div><h3>{entry.eventType}</h3><p>{entry.summary}</p><small>{entry.eventDate ? new Date(entry.eventDate).toLocaleDateString() : 'Date unknown'} · {entry.sourceName || 'Source not provided'}</small></div>
            </li>)}</ol>}
      </section>

      <section className="agent-placeholder" id="agent-tools" aria-labelledby="agent-heading">
        <div><p className="eyebrow">HUMAN-CONTROLLED</p><h2 id="agent-heading">Agent tools</h2><p>Browser agent tools are being prepared. This evidence interface remains available independently.</p></div>
        <span className="coming-soon">Integration pending</span>
      </section>
      <footer className="page-footer"><span>FIELDNOTES · EVIDENCE COPILOT</span><span>Unverified data stays labeled.</span></footer>
    </main>
  );
}
