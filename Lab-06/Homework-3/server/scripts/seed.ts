import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { connectDb, disconnectDb } from '../src/db.js';
import { FOCUS_TEAM, LEAGUE_TEAMS, trackerSummary } from '../src/lib/league.js';
import { toMatchResult } from '../src/lib/serialize.js';
import { Match } from '../src/models/Match.js';
import { Reaction } from '../src/models/Reaction.js';
import { demoSeason, nextFocusFixture } from './season.js';

// npm run seed            -> inserts the demo season if the matches collection is empty
// npm run seed -- --reset -> deletes HW3 matches and reactions first, then inserts the season
const reset = process.argv.includes('--reset');

await connectDb();
try {
  // Safety: this script deletes data, so it only runs against an HW3 database.
  if (!/hw3/i.test(mongoose.connection.name)) {
    throw new Error(`Refusing to seed database "${mongoose.connection.name}": its name must contain "hw3"`);
  }
  await Promise.all([Match.syncIndexes(), Reaction.syncIndexes()]);

  if (reset) {
    const [m, r] = await Promise.all([Match.deleteMany({}), Reaction.deleteMany({})]);
    console.log(`[seed] removed ${m.deletedCount} matches and ${r.deletedCount} reactions`);
  } else if ((await Match.estimatedDocumentCount()) > 0) {
    console.log('[seed] matches already exist; run "npm run seed -- --reset" to start over');
    process.exitCode = 0;
  }

  if (reset || (await Match.estimatedDocumentCount()) === 0) {
    const season = demoSeason(new Date());
    await Match.insertMany(season.map((m) => ({ ...m, clientRequestId: randomUUID(), createdBy: 'seed' })));
    const docs = await Match.find().lean();
    const s = trackerSummary(LEAGUE_TEAMS, docs.map(toMatchResult));
    console.log(`[seed] inserted ${season.length} results (matchdays 1-${Math.max(...season.map((m) => m.matchday))})`);
    console.log(
      `[seed] ${FOCUS_TEAM}: position ${s.position}/${LEAGUE_TEAMS.length}, losing streak ${s.currentLosingStreak}, ` +
        `gap to 2nd from bottom ${s.pointsGapToSecondFromBottom}`,
    );
    const next = nextFocusFixture();
    console.log(`[seed] next fixture to record live: matchday ${next.matchday}, ${next.home} vs ${next.away}`);
  }
} catch (err) {
  // One line, never the driver's error object (rule W11: it can carry connection details).
  console.error(`[seed] failed: ${err instanceof Error ? err.message : 'unknown error'}`);
  process.exitCode = 1;
} finally {
  await disconnectDb();
}
