// Thresholds from the Slide 30 HUD contract.
export const NOMINAL_FPS = 59.4;
export const MARGINAL_FPS = 55;

export function badgeState(fps) {
  if (fps >= NOMINAL_FPS) return 'NOMINAL';
  if (fps >= MARGINAL_FPS) return 'MARGINAL';
  return 'DESYNC';
}

// Typical vertical recoil per tournament server zone (sample baselines for the course case).
const ZONE_BASELINE_DEG = { VN: 14.0, SEA: 14.2, KR: 13.6 };

export function calcZoneDelta(verticalRecoilDeg, zone) {
  const baseline = ZONE_BASELINE_DEG[zone] ?? 14.0;
  return Number((verticalRecoilDeg - baseline).toFixed(1));
}