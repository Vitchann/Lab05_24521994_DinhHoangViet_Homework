import { telemetryStatus } from '../context/appReducer.js';

function metric(value, suffix = '') {
  return Number.isFinite(value) ? value.toLocaleString('en-US', { maximumFractionDigits: 2 }) + suffix : 'Unknown';
}
export function TelemetryHud({ reel }) {
  const status = telemetryStatus(reel.fps);
  return <div className="telemetry-hud">
    <div className="hud-title"><span>TELEMETRY</span><span className={'status status-' + status.toLowerCase()}>{status}</span></div>
    <dl className="metrics">
      <div><dt>Frame rate</dt><dd>{metric(reel.fps)} <small>FPS</small></dd></div>
      <div><dt>Vertical recoil</dt><dd>{metric(reel.verticalRecoilDeg, '°')}</dd></div>
      <div><dt>Sync offset</dt><dd>{metric(reel.syncOffsetMs)} <small>ms</small></dd></div>
    </dl>
  </div>;
}
