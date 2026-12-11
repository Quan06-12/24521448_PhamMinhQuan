import { CASE_FILE } from '../data/caseTimeline.js';

const { nominalFps, marginalFps, maxSyncOffsetMs } = CASE_FILE.thresholds;

export function badgeState(fps) {
  if (fps >= nominalFps) return 'NOMINAL';
  if (fps >= marginalFps) return 'MARGINAL';
  return 'DESYNC';
}

// Derived metrics an agent can reason about without re-implementing the thresholds.
export function telemetryReport(reel) {
  const { fps, verticalRecoilDeg, syncOffsetMs } = reel.telemetry;
  return {
    reelId: reel._id.toString(),
    title: reel.title,
    playerTag: reel.playerTag,
    stage: reel.stage,
    zone: reel.zone,
    fps,
    verticalRecoilDeg,
    syncOffsetMs,
    frameDeltaMs: Number((1000 / fps).toFixed(2)), // time between frames
    fpsStability: badgeState(fps),
    audioVideoInSync: syncOffsetMs <= maxSyncOffsetMs,
  };
}

// Handcam recorded before the ban log entry = usable evidence for the appeal.
export function banTimelineReport(reel) {
  const banAt = new Date(CASE_FILE.banLog.loggedAt);
  const recordedAt = new Date(reel.recordedAt);
  const deltaMinutes = Math.round((banAt - recordedAt) / 60000);
  return {
    reelId: reel._id.toString(),
    playerTag: reel.playerTag,
    handcamRecordedAt: recordedAt.toISOString(),
    banLoggedAt: banAt.toISOString(),
    banSource: CASE_FILE.banLog.source,
    minutesBeforeBan: deltaMinutes,
    relation: deltaMinutes >= 0 ? 'handcam recorded before ban' : 'handcam recorded after ban',
    usableAsEvidence: deltaMinutes >= 0 && badgeState(reel.telemetry.fps) !== 'DESYNC',
  };
}