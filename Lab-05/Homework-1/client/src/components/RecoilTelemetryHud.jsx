import { useMemo } from 'react';
import { badgeState, calcZoneDelta } from '../lib/telemetry';

// Slide 30: derived telemetry overlay. Everything is computed during render.
export function RecoilTelemetryHud({ telemetry, zone }) {
  const { fps, verticalRecoilDeg, syncOffsetMs } = telemetry;
  const regionalVariance = useMemo(() => calcZoneDelta(verticalRecoilDeg, zone), [verticalRecoilDeg, zone]);
  const state = badgeState(fps);

  return (
    <section className="hud-overlay-canvas" aria-label="Recoil telemetry">
      {/* Text label + colour, so the state is not conveyed by colour alone */}
      <span className="hud-badge" data-state={state}>{state}</span>
      <dl className="hud-metrics">
        <div><dt>fps</dt><dd>{fps.toFixed(1)}</dd></div>
        <div><dt>recoil</dt><dd>{verticalRecoilDeg.toFixed(1)}°</dd></div>
        <div><dt>sync</dt><dd>{syncOffsetMs} ms</dd></div>
        <div><dt>{zone} Δ</dt><dd>{regionalVariance > 0 ? '+' : ''}{regionalVariance}°</dd></div>
      </dl>
    </section>
  );
}