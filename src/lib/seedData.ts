import { doc, getDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, auth } from './firebase';

/**
 * Seeds a clearly labeled starter showcase tournament ("Cric-Arena Premier Cup")
 * into Firestore strictly once when explicitly triggered by an authenticated user.
 * Zero fake live timers or client-side mock ticks are created.
 */
export async function seedStarterShowcase(): Promise<{ seeded: boolean; message: string }> {
  const user = auth.currentUser;
  if (!user) return { seeded: false, message: 'Please sign in with Google first to load starter showcase data.' };

  const sentinelRef = doc(db, 'meta', 'starterSeeded');
  const sentinel = await getDoc(sentinelRef);
  if (sentinel.exists()) {
    return { seeded: false, message: 'Starter showcase data is already loaded in your database.' };
  }

  const batch = writeBatch(db);
  const uid = user.uid;

  const teams = [
    { id: 'team-navy-titans', name: 'Harbor Titans', shortCode: 'HT', city: 'Mumbai', primaryColor: '#2563EB', secondaryColor: '#39FF88', captainName: 'Rohan Mehta' },
    { id: 'team-emerald-kings', name: 'Emerald Strikers', shortCode: 'ES', city: 'Bengaluru', primaryColor: '#10B981', secondaryColor: '#0F1A2E', captainName: 'Aarav Nair' },
    { id: 'team-apex-blazers', name: 'Apex Blazers', shortCode: 'AB', city: 'Chennai', primaryColor: '#38BDF8', secondaryColor: '#1E293B', captainName: 'Karthik Iyer' },
    { id: 'team-metro-falcons', name: 'Metro Falcons', shortCode: 'MF', city: 'Hyderabad', primaryColor: '#F59E0B', secondaryColor: '#0F172A', captainName: 'Zaid Khan' },
  ];

  for (const t of teams) {
    batch.set(doc(db, 'teams', t.id), {
      name: t.name,
      shortCode: t.shortCode,
      city: t.city,
      primaryColor: t.primaryColor,
      secondaryColor: t.secondaryColor,
      captainName: t.captainName,
      ownerId: uid,
      isSeeded: true,
      createdAt: serverTimestamp(),
    });
  }

  const players = [
    { id: 'pl-rohan-mehta', name: 'Rohan Mehta', teamId: 'team-navy-titans', teamName: 'Harbor Titans', jerseyNumber: 7, role: 'Batter', battingStyle: 'Right-hand bat', bowlingStyle: 'Off-break', isCaptain: true, matches: 14, inningsBatted: 14, notOuts: 3, runs: 542, ballsFaced: 378, fours: 54, sixes: 22, fifties: 4, hundreds: 1, highestScore: 104, wickets: 2, runsConceded: 68, ballsBowled: 48, bestBowlingWickets: 1, bestBowlingRuns: 12, catches: 9 },
    { id: 'pl-vikram-das', name: 'Vikram Das', teamId: 'team-navy-titans', teamName: 'Harbor Titans', jerseyNumber: 18, role: 'All-Rounder', battingStyle: 'Left-hand bat', bowlingStyle: 'Left-arm fast', matches: 14, inningsBatted: 13, notOuts: 2, runs: 318, ballsFaced: 225, fours: 28, sixes: 16, fifties: 2, hundreds: 0, highestScore: 67, wickets: 19, runsConceded: 368, ballsBowled: 288, bestBowlingWickets: 4, bestBowlingRuns: 19, catches: 7 },
    { id: 'pl-aarav-nair', name: 'Aarav Nair', teamId: 'team-emerald-kings', teamName: 'Emerald Strikers', jerseyNumber: 11, role: 'Batter', battingStyle: 'Right-hand bat', bowlingStyle: 'Leg-break', isCaptain: true, matches: 12, inningsBatted: 12, notOuts: 2, runs: 489, ballsFaced: 342, fours: 46, sixes: 19, fifties: 5, hundreds: 0, highestScore: 88, wickets: 4, runsConceded: 96, ballsBowled: 72, bestBowlingWickets: 2, bestBowlingRuns: 18, catches: 6 },
    { id: 'pl-dev-patel', name: 'Dev Patel', teamId: 'team-emerald-kings', teamName: 'Emerald Strikers', jerseyNumber: 24, role: 'Bowler', battingStyle: 'Right-hand bat', bowlingStyle: 'Right-arm fast', matches: 12, inningsBatted: 7, notOuts: 3, runs: 76, ballsFaced: 62, fours: 7, sixes: 2, fifties: 0, hundreds: 0, highestScore: 24, wickets: 23, runsConceded: 332, ballsBowled: 276, bestBowlingWickets: 5, bestBowlingRuns: 14, catches: 4 },
    { id: 'pl-karthik-iyer', name: 'Karthik Iyer', teamId: 'team-apex-blazers', teamName: 'Apex Blazers', jerseyNumber: 9, role: 'Wicketkeeper', battingStyle: 'Right-hand bat', bowlingStyle: 'None', isCaptain: true, isKeeper: true, matches: 11, inningsBatted: 11, notOuts: 1, runs: 405, ballsFaced: 298, fours: 39, sixes: 14, fifties: 3, hundreds: 0, highestScore: 76, wickets: 0, runsConceded: 0, ballsBowled: 0, bestBowlingWickets: 0, bestBowlingRuns: 0, catches: 15 },
    { id: 'pl-zaid-khan', name: 'Zaid Khan', teamId: 'team-metro-falcons', teamName: 'Metro Falcons', jerseyNumber: 45, role: 'All-Rounder', battingStyle: 'Left-hand bat', bowlingStyle: 'Right-arm medium', isCaptain: true, matches: 13, inningsBatted: 12, notOuts: 2, runs: 364, ballsFaced: 266, fours: 31, sixes: 17, fifties: 2, hundreds: 0, highestScore: 72, wickets: 16, runsConceded: 340, ballsBowled: 258, bestBowlingWickets: 3, bestBowlingRuns: 21, catches: 8 },
  ];

  for (const p of players) {
    batch.set(doc(db, 'players', p.id), {
      name: p.name,
      teamId: p.teamId,
      teamName: p.teamName,
      jerseyNumber: p.jerseyNumber,
      role: p.role,
      battingStyle: p.battingStyle,
      bowlingStyle: p.bowlingStyle,
      isCaptain: Boolean(p.isCaptain),
      isKeeper: Boolean(p.isKeeper),
      ownerId: uid,
      isSeeded: true,
      matches: p.matches,
      inningsBatted: p.inningsBatted,
      notOuts: p.notOuts,
      runs: p.runs,
      ballsFaced: p.ballsFaced,
      fours: p.fours,
      sixes: p.sixes,
      fifties: p.fifties,
      hundreds: p.hundreds,
      highestScore: p.highestScore,
      wickets: p.wickets,
      runsConceded: p.runsConceded,
      ballsBowled: p.ballsBowled,
      bestBowlingWickets: p.bestBowlingWickets,
      bestBowlingRuns: p.bestBowlingRuns,
      catches: p.catches,
      createdAt: serverTimestamp(),
    });
  }

  batch.set(doc(db, 'tournaments', 'tour-premier-cup'), {
    name: 'Cric-Arena Premier Cup (Sample)',
    format: 'T20',
    structure: 'Round-Robin',
    status: 'live',
    city: 'Mumbai',
    startDate: '2026-12-20',
    endDate: '2027-01-05',
    oversPerSide: 20,
    organizerId: uid,
    teamIds: teams.map((t) => t.id),
    venues: ['Marine Oval Ground', 'Arena Floodlight Stadium'],
    umpires: ['S. Deshmukh', 'R. Krishnan'],
    description: 'Sample regional T20 tournament demonstrating fixtures, NRR standings, leaderboards, and analytics.',
    isSeeded: true,
    createdAt: serverTimestamp(),
  });

  // 1 completed T10 showcase match with authentic event-driven ball ledger
  const compMatchId = 'match-sample-completed';
  batch.set(doc(db, 'matches', compMatchId), {
    title: 'Harbor Titans vs Emerald Strikers',
    tournamentId: 'tour-premier-cup',
    roundLabel: 'Match 1 (Sample)',
    format: 'T10',
    oversLimit: 2,
    ballsPerOver: 6,
    powerplayOvers: 1,
    status: 'completed',
    teamAId: 'team-navy-titans',
    teamBId: 'team-emerald-kings',
    teamAName: 'Harbor Titans',
    teamBName: 'Emerald Strikers',
    teamAShort: 'HT',
    teamBShort: 'ES',
    venue: 'Marine Oval Ground',
    city: 'Mumbai',
    scheduledAt: '2026-12-21T18:30',
    umpireName: 'S. Deshmukh',
    scorerName: 'Sample Archive',
    ownerId: uid,
    scorerIds: [uid],
    tossWinnerId: 'team-navy-titans',
    tossDecision: 'bat',
    resultText: 'Harbor Titans won by 6 runs',
    winnerTeamId: 'team-navy-titans',
    playerOfMatch: 'Rohan Mehta',
    summary: {
      innings1Score: '29/1',
      innings1Overs: '2.0',
      innings2Score: '23/2',
      innings2Overs: '2.0',
      currentScore: '23/2',
      currentOvers: '2.0',
      battingShort: 'ES',
      target: 30,
      innings1Runs: 29,
      innings1Balls: 12,
      innings1Wickets: 1,
      innings1OversQuota: 2,
      innings1AllOut: false,
      innings2Runs: 23,
      innings2Balls: 12,
      innings2Wickets: 2,
      innings2OversQuota: 2,
      innings2AllOut: false,
      innings1TeamId: 'team-navy-titans',
      innings2TeamId: 'team-emerald-kings',
    },
    activePlayers: ['Rohan Mehta', 'Vikram Das', 'Karthik Iyer', 'Aarav Nair', 'Dev Patel', 'Zaid Khan'],
    liveState: {
      striker: 'Karthik Iyer',
      nonStriker: 'Aarav Nair',
      bowler: 'Rohan Mehta',
      innings: 2,
      runRate: 11.5,
      isFreeHit: false,
    },
    isSeeded: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // Ball events for the sample completed match (12 balls inn1 + 12 balls inn2)
  const sampleEvents = [
    // Innings 1: Harbor Titans 29/1 (2.0 ov)
    { seq: 1, inn: 1, str: 'Rohan Mehta', non: 'Vikram Das', bwl: 'Dev Patel', bat: 4, ext: 'none', exr: 0, wkt: '', ang: 48, dst: 88, px: 38, py: 32, comm: 'FOUR! Driven crisply through extra cover.', stk: 'FOUR' },
    { seq: 2, inn: 1, str: 'Rohan Mehta', non: 'Vikram Das', bwl: 'Dev Patel', bat: 2, ext: 'none', exr: 0, wkt: '', ang: 130, dst: 54, px: 42, py: 44, comm: 'Clipped into the deep gap for two.', stk: '' },
    { seq: 3, inn: 1, str: 'Rohan Mehta', non: 'Vikram Das', bwl: 'Dev Patel', bat: 6, ext: 'none', exr: 0, wkt: '', ang: 215, dst: 96, px: 54, py: 28, comm: 'SIX! Clean loft over long-on under the lights!', stk: 'SIX' },
    { seq: 4, inn: 1, str: 'Rohan Mehta', non: 'Vikram Das', bwl: 'Dev Patel', bat: 0, ext: 'none', exr: 0, wkt: '', ang: 0, dst: 18, px: 36, py: 52, comm: 'Dot ball. Good length outside off.', stk: 'DOT_BALL' },
    { seq: 5, inn: 1, str: 'Rohan Mehta', non: 'Vikram Das', bwl: 'Dev Patel', bat: 1, ext: 'none', exr: 0, wkt: '', ang: 295, dst: 36, px: 48, py: 40, comm: 'Guided past short third for a single.', stk: '' },
    { seq: 6, inn: 1, str: 'Vikram Das', non: 'Rohan Mehta', bwl: 'Dev Patel', bat: 4, ext: 'none', exr: 0, wkt: '', ang: 165, dst: 86, px: 60, py: 36, comm: 'FOUR! Swept fiercely to square leg.', stk: 'FOUR' },
    { seq: 7, inn: 1, str: 'Rohan Mehta', non: 'Vikram Das', bwl: 'Aarav Nair', bat: 1, ext: 'none', exr: 0, wkt: '', ang: 85, dst: 42, px: 44, py: 58, comm: 'Worked down to long-off.', stk: '' },
    { seq: 8, inn: 1, str: 'Vikram Das', non: 'Rohan Mehta', bwl: 'Aarav Nair', bat: 0, ext: 'none', exr: 0, wkt: 'Caught', dis: 'Vikram Das', fld: 'Dev Patel', nxt: 'Karthik Iyer', ang: 250, dst: 64, px: 50, py: 48, comm: 'OUT! Caught cleanly at deep mid-wicket!', stk: 'WICKET' },
    { seq: 9, inn: 1, str: 'Karthik Iyer', non: 'Rohan Mehta', bwl: 'Aarav Nair', bat: 4, ext: 'none', exr: 0, wkt: '', ang: 320, dst: 90, px: 46, py: 34, comm: 'FOUR! Off the mark with a razor-sharp cut.', stk: 'FOUR' },
    { seq: 10, inn: 1, str: 'Karthik Iyer', non: 'Rohan Mehta', bwl: 'Aarav Nair', bat: 1, ext: 'wide', exr: 1, wkt: '', ang: 0, dst: 0, px: 76, py: 42, comm: 'Wide ball down leg.', stk: '' },
    { seq: 11, inn: 1, str: 'Karthik Iyer', non: 'Rohan Mehta', bwl: 'Aarav Nair', bat: 0, ext: 'none', exr: 0, wkt: '', ang: 20, dst: 20, px: 40, py: 62, comm: 'Blocked firmly to mid-off.', stk: 'DOT_BALL' },
    { seq: 12, inn: 1, str: 'Karthik Iyer', non: 'Rohan Mehta', bwl: 'Aarav Nair', bat: 6, ext: 'none', exr: 0, wkt: '', ang: 195, dst: 98, px: 52, py: 26, comm: 'SIX! Huge strike down the ground to close the innings!', stk: 'SIX' },
    // Innings 2: Emerald Strikers 23/2 (2.0 ov)
    { seq: 13, inn: 2, str: 'Aarav Nair', non: 'Dev Patel', bwl: 'Vikram Das', bat: 4, ext: 'none', exr: 0, wkt: '', ang: 60, dst: 88, px: 40, py: 36, comm: 'FOUR! Glorious cover drive to open the chase.', stk: 'FOUR' },
    { seq: 14, inn: 2, str: 'Aarav Nair', non: 'Dev Patel', bwl: 'Vikram Das', bat: 1, ext: 'none', exr: 0, wkt: '', ang: 280, dst: 42, px: 55, py: 52, comm: 'Quick single into the ring.', stk: '' },
    { seq: 15, inn: 2, str: 'Dev Patel', non: 'Aarav Nair', bwl: 'Vikram Das', bat: 0, ext: 'none', exr: 0, wkt: 'Bowled', dis: 'Dev Patel', fld: '', nxt: 'Zaid Khan', ang: 0, dst: 0, px: 49, py: 22, comm: 'OUT! Clean bowled — middle stump rattled!', stk: 'WICKET' },
    { seq: 16, inn: 2, str: 'Zaid Khan', non: 'Aarav Nair', bwl: 'Vikram Das', bat: 2, ext: 'none', exr: 0, wkt: '', ang: 140, dst: 58, px: 42, py: 46, comm: 'Driven back past the bowler for two.', stk: '' },
    { seq: 17, inn: 2, str: 'Zaid Khan', non: 'Aarav Nair', bwl: 'Vikram Das', bat: 0, ext: 'none', exr: 0, wkt: '', ang: 0, dst: 15, px: 38, py: 60, comm: 'Sharp yorker, defended cleanly.', stk: 'DOT_BALL' },
    { seq: 18, inn: 2, str: 'Zaid Khan', non: 'Aarav Nair', bwl: 'Vikram Das', bat: 4, ext: 'none', exr: 0, wkt: '', ang: 230, dst: 88, px: 58, py: 32, comm: 'FOUR! Slashed through point.', stk: 'FOUR' },
    { seq: 19, inn: 2, str: 'Aarav Nair', non: 'Zaid Khan', bwl: 'Rohan Mehta', bat: 6, ext: 'none', exr: 0, wkt: '', ang: 190, dst: 95, px: 46, py: 28, comm: 'SIX! Massive swing over deep mid-wicket!', stk: 'SIX' },
    { seq: 20, inn: 2, str: 'Aarav Nair', non: 'Zaid Khan', bwl: 'Rohan Mehta', bat: 1, ext: 'none', exr: 0, wkt: '', ang: 95, dst: 38, px: 52, py: 54, comm: 'Tapped down to long-on.', stk: '' },
    { seq: 21, inn: 2, str: 'Zaid Khan', non: 'Aarav Nair', bwl: 'Rohan Mehta', bat: 2, ext: 'none', exr: 0, wkt: '', ang: 300, dst: 56, px: 40, py: 42, comm: 'Hustled back for two great runs.', stk: '' },
    { seq: 22, inn: 2, str: 'Zaid Khan', non: 'Aarav Nair', bwl: 'Rohan Mehta', bat: 0, ext: 'none', exr: 0, wkt: 'LBW', dis: 'Zaid Khan', fld: '', nxt: 'Karthik Iyer', ang: 0, dst: 0, px: 50, py: 30, comm: 'OUT! Trapped plumb in front!', stk: 'WICKET' },
    { seq: 23, inn: 2, str: 'Karthik Iyer', non: 'Aarav Nair', bwl: 'Rohan Mehta', bat: 2, ext: 'none', exr: 0, wkt: '', ang: 120, dst: 52, px: 58, py: 48, comm: 'Flicked cleanly to deep square for two.', stk: '' },
    { seq: 24, inn: 2, str: 'Karthik Iyer', non: 'Aarav Nair', bwl: 'Rohan Mehta', bat: 1, ext: 'none', exr: 0, wkt: '', ang: 25, dst: 36, px: 44, py: 66, comm: 'Only a single — Harbor Titans take the win!', stk: 'MATCH_WON' },
  ];

  for (const e of sampleEvents) {
    batch.set(doc(db, 'matches', compMatchId, 'events', `ev-${String(e.seq).padStart(3, '0')}`), {
      sequence: e.seq,
      innings: e.inn,
      isLegal: e.ext !== 'wide' && e.ext !== 'noball',
      isSuperOver: false,
      isFreeHit: false,
      isUndone: false,
      strikerName: e.str,
      nonStrikerName: e.non,
      bowlerName: e.bwl,
      runsBat: e.bat,
      extraType: e.ext,
      extraRuns: e.exr,
      penaltyRuns: 0,
      wicketType: e.wkt,
      dismissedPlayerName: e.dis || '',
      fielderName: e.fld || '',
      nextBatterName: e.nxt || '',
      shotAngle: e.ang,
      shotDistance: e.dst,
      pitchX: e.px,
      pitchY: e.py,
      commentary: e.comm,
      stickerKey: e.stk,
      recordedBy: uid,
      createdAt: serverTimestamp(),
    });
  }

  // 1 upcoming fixture ready to toss & score live
  batch.set(doc(db, 'matches', 'match-sample-upcoming'), {
    title: 'Apex Blazers vs Metro Falcons',
    tournamentId: 'tour-premier-cup',
    roundLabel: 'Match 2 (Ready to Score)',
    format: 'T20',
    oversLimit: 20,
    ballsPerOver: 6,
    powerplayOvers: 6,
    status: 'upcoming',
    teamAId: 'team-apex-blazers',
    teamBId: 'team-metro-falcons',
    teamAName: 'Apex Blazers',
    teamBName: 'Metro Falcons',
    teamAShort: 'AB',
    teamBShort: 'MF',
    venue: 'Arena Floodlight Stadium',
    city: 'Mumbai',
    scheduledAt: '2026-12-23T19:00',
    umpireName: 'R. Krishnan',
    scorerName: user.displayName || 'Scorer',
    ownerId: uid,
    scorerIds: [uid],
    tossWinnerId: '',
    tossDecision: '',
    activePlayers: ['Karthik Iyer', 'Zaid Khan'],
    isSeeded: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // 2 sample community posts
  batch.set(doc(db, 'posts', 'post-sample-result'), {
    authorId: uid,
    authorName: 'Cric-Arena Highlights',
    authorAvatar: '',
    postType: 'match_result',
    caption: 'Harbor Titans edged out Emerald Strikers by 6 runs under the floodlights at Marine Oval Ground! Rohan Mehta took home Player of the Match with a blistering start and decisive final over.',
    matchId: compMatchId,
    stickerKey: 'MATCH_WON',
    likesCount: 0,
    commentsCount: 0,
    isSeeded: true,
    createdAt: serverTimestamp(),
  });

  batch.set(doc(db, 'posts', 'post-sample-tournament'), {
    authorId: uid,
    authorName: 'Cric-Arena Desk',
    authorAvatar: '',
    postType: 'tournament',
    caption: 'Welcome to the Cric-Arena Premier Cup! Create your own match, open the live scoring console, and watch real-time scoreboards, wagon wheels, and NRR standings update automatically.',
    matchId: 'match-sample-upcoming',
    stickerKey: 'SUPER_OVER',
    likesCount: 0,
    commentsCount: 0,
    isSeeded: true,
    createdAt: serverTimestamp(),
  });

  batch.set(sentinelRef, {
    seededBy: uid,
    seededAt: serverTimestamp(),
  });

  await batch.commit();
  return { seeded: true, message: 'Loaded Cric-Arena Premier Cup sample teams, players, match scorecard, and fixtures.' };
}
