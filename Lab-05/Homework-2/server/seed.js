import mongoose from 'mongoose';
import { EvidenceReel } from './models/EvidenceReel.js';
import { AppealSignature } from './models/AppealSignature.js';
import { CommunityAppeal } from './models/CommunityAppeal.js';

await mongoose.connect(process.env.MONGODB_URI);

await AppealSignature.deleteMany({});
await CommunityAppeal.deleteMany({});
await EvidenceReel.deleteMany({});

// Sample telemetry for the course scenario; three local H.264 clips are reused.
const day = (h) => new Date(Date.UTC(2026, 8, 23, h)); // 23 Sep 2026
await EvidenceReel.insertMany([
  { title: 'Himass Grand Final Handcam POV', playerTag: 'Himass', stage: 'Grand Final', zone: 'VN',
    videoUrl: '/videos/sample-1.mp4', recordedAt: day(14), telemetry: { fps: 60, verticalRecoilDeg: 13.8, syncOffsetMs: 0 } },
  { title: 'TanVuu Grand Final Spray Control', playerTag: 'TanVuu', stage: 'Grand Final', zone: 'VN',
    videoUrl: '/videos/sample-2.mp4', recordedAt: day(13), telemetry: { fps: 59.6, verticalRecoilDeg: 14.2, syncOffsetMs: 8 } },
  { title: 'Himass Playoffs Close-Range Flick', playerTag: 'Himass', stage: 'Playoffs', zone: 'SEA',
    videoUrl: '/videos/sample-3.mp4', recordedAt: day(9), telemetry: { fps: 57.2, verticalRecoilDeg: 15.1, syncOffsetMs: 22 } },
  { title: 'TanVuu Playoffs Long-Range Burst', playerTag: 'TanVuu', stage: 'Playoffs', zone: 'SEA',
    videoUrl: '/videos/sample-1.mp4', recordedAt: day(8), telemetry: { fps: 60, verticalRecoilDeg: 13.9, syncOffsetMs: 4 } },
  { title: 'Himass Group Stage Re-upload (frame drops)', playerTag: 'Himass', stage: 'Group Stage', zone: 'KR',
    videoUrl: '/videos/sample-2.mp4', recordedAt: day(3), telemetry: { fps: 52.4, verticalRecoilDeg: 16.3, syncOffsetMs: 61 } },
  { title: 'TanVuu Qualifier Handcam POV', playerTag: 'TanVuu', stage: 'Qualifier', zone: 'VN',
    videoUrl: '/videos/sample-3.mp4', recordedAt: day(1), telemetry: { fps: 59.9, verticalRecoilDeg: 14.0, syncOffsetMs: 2 } },
]);

console.log('Seeded 6 EvidenceReels, cleared AppealSignatures and CommunityAppeals');
await mongoose.disconnect();