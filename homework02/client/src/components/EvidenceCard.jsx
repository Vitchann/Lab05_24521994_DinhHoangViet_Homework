export default function EvidenceCard({ reel, selected, onSelect }) {
  const telemetry = reel.telemetry || {};
  return (
    <article className={`evidence-card${selected ? ' is-selected' : ''}`}>
      <div className="card-topline">
        <span className={`status-pill status-${reel.verificationStatus}`}>{reel.verificationStatus}</span>
        <span>{reel.tournamentStage}</span>
      </div>
      <h3>{reel.title}</h3>
      <p className="card-description">{reel.description}</p>
      <div className="player-line"><span className="player-mark" aria-hidden="true">{reel.player.slice(0, 1)}</span><span>{reel.player}</span></div>
      <dl className="telemetry-grid">
        <div><dt>FPS</dt><dd>{telemetry.fps ?? 'Unknown'}</dd></div>
        <div><dt>Recoil</dt><dd>{telemetry.verticalRecoilDeg == null ? 'Unknown' : `${telemetry.verticalRecoilDeg}°`}</dd></div>
        <div><dt>Sync</dt><dd>{telemetry.syncOffsetMs == null ? 'Unknown' : `${telemetry.syncOffsetMs} ms`}</dd></div>
      </dl>
      <p className="provenance-note">
        {reel.provenance?.sourceUrl
          ? <a href={reel.provenance.sourceUrl} target="_blank" rel="noreferrer">View source</a>
          : 'No source provided'}
      </p>
      <button className="secondary-button select-button" type="button" aria-pressed={selected} onClick={() => onSelect(reel._id)}>
        {selected ? 'Selected for review' : 'Review evidence'}
      </button>
    </article>
  );
}
