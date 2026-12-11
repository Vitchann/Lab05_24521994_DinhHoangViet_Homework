import { TelemetryHud } from './TelemetryHud.jsx';
import { EndorseButton } from './EndorseButton.jsx';

export function EvidenceCard({ reel, index }) {
  return <article className="evidence-card" aria-labelledby={'reel-title-' + reel._id}>
    <div className="evidence-cover">
      <div className="player-identity"><span className="player-avatar" aria-hidden="true">{reel.player.slice(0, 1)}</span>
        <div><strong>{reel.player}</strong><span className="card-sequence">Record {String(index + 1).padStart(2, '0')}</span></div></div>
      <span className="verification">{reel.verificationStatus}</span>
    </div>
    <div className="card-body">
      <p className="eyebrow">{reel.tournamentStage}</p>
      <h3 id={'reel-title-' + reel._id}>{reel.title}</h3>
      <p className="description">{reel.description}</p>
      <p className="media-note"><span aria-hidden="true">▷</span> {reel.videoUrl ? 'Video available in Reels' : 'Footage not supplied'}</p>
      <TelemetryHud reel={reel} />
      <div className="card-footer">
        <EndorseButton reel={reel} />
        {reel.sourceUrl ? <a className="source-link" href={reel.sourceUrl} target="_blank" rel="noreferrer">Source ↗</a> :
          <span className="source-note">No verified source</span>}
      </div>
    </div>
  </article>;
}
