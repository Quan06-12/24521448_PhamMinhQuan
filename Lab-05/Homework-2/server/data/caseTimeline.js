// Case data from the Lab 05 brief (Homework 1–2). Course scenario data, not an official ruling.
// The brief only gives the date (23 Sep 2026); the ban-log time below is a labelled scenario value
// so that compareBanTimeline has something concrete to compare against.
export const CASE_FILE = {
  caseId: 'JFHT-2026-09-23',
  title: '#JusticeForHimassTanVuu – community appeal',
  source: 'UIT S3T Lab 05 homework brief (course scenario)',
  banLog: { loggedAt: '2026-09-23T15:30:00Z', accounts: ['Himass', 'TanVuu'], source: 'scenario value (brief gives the date only)' },
  timeline: [
    { at: '2026-09-23T00:00:00Z', label: 'Server ban log entry for both accounts (date given in the brief)' },
    { at: '2026-09-23T00:00:00Z', label: 'Community starts collecting 60fps handcam POV evidence' },
    { at: '2026-09-23T00:00:00Z', label: 'Appeal hub opens; endorsements counted one per signed-in voter' },
  ],
  thresholds: { nominalFps: 59.4, marginalFps: 55, maxSyncOffsetMs: 40 },
};