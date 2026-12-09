import { TelemetryHud } from './TelemetryHud.jsx';
import { EndorseButton } from './EndorseButton.jsx';

export function EvidenceCard({ reel, index }) {
  return <article className="evidence-card" aria-labelledby={'reel-title-' + reel._id}>
    <div className="evidence-cover">
      <span className="card-sequence">{String(index + 1).padStart(2, '0')} / ARCHIVE</span>
      <span className="verification">{reel.verificationStatus}</span>
      <div className="cover-mark" aria-hidden="true"><span>+</span><span>{reel.player.toUpperCase()}</span><span>+</span></div>
      <p>{reel.videoUrl ? 'Video available in Reels' : 'Footage not supplied'}</p>
    </div>
    <div className="card-body">
      <p className="eyebrow">{reel.player} <span aria-hidden="true">/</span> {reel.tournamentStage}</p>
      <h3 id={'reel-title-' + reel._id}>{reel.title}</h3>
      <p className="description">{reel.description}</p>
      <TelemetryHud reel={reel} />
      <div className="card-footer">
        <EndorseButton reel={reel} />
        {reel.sourceUrl ? <a className="source-link" href={reel.sourceUrl} target="_blank" rel="noreferrer">Source ↗</a> :
          <span className="source-note">No verified source</span>}
      </div>
    </div>
  </article>;
}
