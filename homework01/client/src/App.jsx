import { useMemo } from 'react';
import { useAppDispatch, useAppState } from './context/AppProvider.jsx';
import { PAGE_SIZE, selectEvidence } from './context/appReducer.js';
import { EvidenceCard } from './components/EvidenceCard.jsx';
import { ReelCard } from './components/ReelCard.jsx';
import { RefreshButton } from './components/RefreshButton.jsx';

export default function App() {
  const state = useAppState();
  const dispatch = useAppDispatch();
  const { stages, filtered, visibleItems, page, totalPages } = useMemo(() => selectEvidence(state),
    [state.reels, state.player, state.tournamentStage, state.page]);
  const simulated = state.reels.filter(reel => reel.verificationStatus !== 'verified').length;
  const count = filtered.length;
  return <>
    <a className="skip-link" href="#main">Skip to content</a>
    <header className="site-header">
      <a className="brand" href="#main" aria-label="Frame evidence archive"><span className="brand-mark" aria-hidden="true">F</span>
        <span>Frame<small>Evidence workspace</small></span></a>
      <nav aria-label="Primary navigation">
        <button type="button" aria-current={state.view === 'dashboard' ? 'page' : undefined}
          onClick={() => dispatch({ type: 'view/set', view: 'dashboard' })}>Evidence</button>
        <button type="button" aria-current={state.view === 'reels' ? 'page' : undefined}
          onClick={() => dispatch({ type: 'view/set', view: 'reels' })}>Vertical reels</button>
      </nav>
      <button className="theme-button" type="button" aria-label="Light theme" aria-pressed={state.theme === 'light'}
        onClick={() => dispatch({ type: 'theme/toggle' })}><span aria-hidden="true">{state.theme === 'dark' ? '☼' : '◐'}</span>
        {state.theme === 'dark' ? 'Light' : 'Dark'}</button>
    </header>
    <main id="main" tabIndex={-1}>
      <section className="hero" aria-labelledby="page-title">
        <div><p className="eyebrow">UIT / LAB 05</p>
          <h1 id="page-title">Your evidence, in focus.</h1>
          <p className="hero-description">Browse clips, review telemetry, and keep the source in context.</p>
        </div>
        <div className="archive-summary" aria-label="Archive summary">
          <span><strong>{state.reels.length}</strong> records</span>
          <span className="summary-note">{simulated} simulated / unverified</span>
        </div>
      </section>
      <aside className="evidence-notice" aria-label="Evidence limitations">
        <span className="notice-mark" aria-hidden="true">i</span>
        <p><strong>Demo archive.</strong> Simulated records are not verified evidence. FPS labels do not establish cheating or real desynchronization.</p>
      </aside>
      <section className="archive-section" aria-labelledby="archive-title">
        <div className="section-heading"><h2 id="archive-title">{state.view === 'dashboard' ? 'Evidence library' : 'Vertical reels'}</h2>
          <RefreshButton /></div>
        <div className="filter-bar">
          <div className="filter-field"><label htmlFor="player-filter">Player</label>
            <select id="player-filter" value={state.player} onChange={event => dispatch({ type: 'filter/player', value: event.target.value })}>
              <option value="">All players</option><option value="Himass">Himass</option><option value="TanVuu">TanVuu</option>
            </select></div>
          <div className="filter-field"><label htmlFor="stage-filter">Tournament stage</label>
            <select id="stage-filter" value={state.tournamentStage} onChange={event => dispatch({ type: 'filter/stage', value: event.target.value })}>
              <option value="">All stages</option>{stages.map(stage => <option key={stage} value={stage}>{stage}</option>)}
            </select></div>
          <p className="result-count" role="status">{state.loadStatus === 'loading' ? 'Loading archive…' : count + (count === 1 ? ' record' : ' records') + ' found'}</p>
        </div>
        {state.loadStatus === 'error' ? <div className="empty-state" role="alert"><h3>Archive unavailable</h3>
          <p>{state.loadError}</p><p>Check the API connection, then use Refresh archive.</p></div> :
          state.loadStatus === 'loading' ? <div className="empty-state"><span className="loading-mark" aria-hidden="true">+</span><p>Retrieving evidence records…</p></div> :
          !count ? <div className="empty-state"><h3>No matching evidence</h3><p>Try a different player or tournament stage.</p></div> :
          state.view === 'dashboard' ? <>
            <div className="evidence-grid">{visibleItems.map((reel, index) =>
              <EvidenceCard key={reel._id} reel={reel} index={(page - 1) * PAGE_SIZE + index} />)}</div>
            <nav className="pagination" aria-label="Evidence pagination">
              <button type="button" disabled={page === 1} onClick={() => dispatch({ type: 'page/set', page: page - 1 })}>← Previous</button>
              <p aria-live="polite">Page <strong>{page}</strong> of {totalPages}</p>
              <button type="button" disabled={page === totalPages} onClick={() => dispatch({ type: 'page/set', page: page + 1 })}>Next →</button>
            </nav>
          </> : <><p className="feed-instructions">Scroll or focus the feed and use arrow keys to move between records. Playback starts only at 75% visibility. Reduced motion keeps autoplay off.</p>
            <div className="reels-feed" role="region" aria-label="Scrollable vertical evidence reels" tabIndex={0}>
              {filtered.map(reel => <ReelCard key={reel._id} reel={reel} />)}
            </div></>}
      </section>
      <div className="marquee" aria-hidden="true"><div className="marquee-track">
        {[0, 1, 2, 3].map(index => <span key={index}>REVIEW THE SOURCE · KEEP TELEMETRY IN CONTEXT</span>)}
      </div></div>
    </main>
    <footer className="site-footer"><span>Frame <span aria-hidden="true">/</span> UIT Lab 05</span><span>Demo identity · Not a verified petition</span></footer>
  </>;
}
