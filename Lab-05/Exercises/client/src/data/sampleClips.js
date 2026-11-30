// Static evidence fixtures for the Archive tab (Ex 0.2).
// Kept outside components so the reducer can use them as initial state (no effect needed).
export const SAMPLE_CLIPS = Array.from({ length: 14 }, (_, i) => ({
  _id: `clip-${i + 1}`,
  title: `Handcam POV Match #${i + 1}`,
  tag: i % 2 === 0 ? 'Himass' : 'TanVuu',
  fps: 60,
  verticalRecoilDeg: Number((13.5 + (i % 4) * 0.4).toFixed(1)),
}));
