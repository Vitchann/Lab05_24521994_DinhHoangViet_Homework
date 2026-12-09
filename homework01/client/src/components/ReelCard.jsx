import { TelemetryHud } from './TelemetryHud.jsx';
import { EndorseButton } from './EndorseButton.jsx';
import { useReelPlayback } from '../hooks/useReelPlayback.js';

export function ReelCard({ reel }) {
  const playback = useReelPlayback(reel.videoUrl);
  return <article className="reel-card" ref={playback.containerRef} aria-labelledby={'feed-title-' + reel._id}>
    {reel.videoUrl ? <video ref={playback.videoRef} src={reel.videoUrl} muted={playback.muted}
      playsInline loop preload="metadata" onPlay={playback.onPlay} onPause={playback.onPause}
      onError={playback.onError} aria-label={'Video: ' + reel.title} /> :
      <div className="missing-video"><span className="missing-cross" aria-hidden="true">+</span>
        <p>Footage not supplied</p><small>Simulated telemetry is not video evidence.</small></div>}
    <div className="reel-overlay">
      <div className="reel-top"><span className="verification">{reel.verificationStatus}</span><span>{reel.player}</span></div>
      <div className="reel-details">
        <p className="eyebrow">{reel.tournamentStage}</p>
        <h2 id={'feed-title-' + reel._id}>{reel.title}</h2>
        <p>{reel.description}</p>
        <TelemetryHud reel={reel} />
        <div className="playback-controls">
          <button type="button" onClick={playback.togglePlayback} aria-pressed={playback.playing}
            aria-label={(playback.playing ? 'Pause' : 'Play') + ' video: ' + reel.title} disabled={!reel.videoUrl}>
            {playback.playing ? 'Pause' : 'Play'}
          </button>
          <button type="button" onClick={playback.toggleMuted} aria-pressed={playback.muted}
            aria-label={'Mute video: ' + reel.title} disabled={!reel.videoUrl}>{playback.muted ? 'Muted' : 'Sound on'}</button>
          <EndorseButton reel={reel} />
        </div>
        <p className="media-feedback" role="status">{playback.error}</p>
        <p className="reel-disclaimer">FPS thresholds are a lab classification, not a finding about cheating or real desynchronization.</p>
      </div>
    </div>
  </article>;
}
