import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeTournamentStandings,
  formatBowlingStrikeRate,
  formatStandingsNrr,
  isNonBowlerDismissalText,
  isPlayoffOrKnockoutMatch,
  parseCricketOversToLegalBalls,
} from '../src/lib/standingsEngine.ts';
import {
  buildMatchCompletionPayload,
  DCPL_COMPLETED_MATCHES,
} from '../src/lib/dcpl2026Scorecards.ts';
import type { BallEventDoc, MatchDoc, TeamDoc } from '../src/types.ts';

function makeTeam(id: string, name = id.toUpperCase(), shortCode = id.toUpperCase()): TeamDoc {
  return {
    id,
    name,
    shortCode,
    city: 'Test City',
    primaryColor: '#2563EB',
    secondaryColor: '#38BDF8',
    ownerId: 'test',
  };
}

function makeMatch(
  id: string,
  teamAId: string,
  teamBId: string,
  opts: Omit<Partial<MatchDoc>, 'status'> & {
    status?: string;
    i1Runs?: number;
    i1Balls?: number;
    i1Wkts?: number;
    i1AllOut?: boolean;
    i1BowlerWkts?: number;
    i2Runs?: number;
    i2Balls?: number;
    i2Wkts?: number;
    i2AllOut?: boolean;
    i2BowlerWkts?: number;
    i1Quota?: number;
    i2Quota?: number;
    hasSuperOver?: boolean;
    isDeleted?: boolean;
    isVoid?: boolean;
    stage?: string;
  } = {}
): MatchDoc {
  const oversLimit = opts.oversLimit ?? 10;
  const bpo = opts.ballsPerOver ?? 6;
  const i1Team = opts.summary?.innings1TeamId ?? teamAId;
  const i2Team = opts.summary?.innings2TeamId ?? teamBId;
  const i1Runs = opts.i1Runs ?? 100;
  const i2Runs = opts.i2Runs ?? 80;
  const i1Balls = opts.i1Balls ?? oversLimit * bpo;
  const i2Balls = opts.i2Balls ?? oversLimit * bpo;
  const i1Wkts = opts.i1Wkts ?? 4;
  const i2Wkts = opts.i2Wkts ?? 6;

  return {
    id,
    title: `${teamAId} vs ${teamBId}`,
    tournamentId: opts.tournamentId ?? 'tour-1',
    format: opts.format ?? 'Custom',
    ownerId: opts.ownerId ?? 'test',
    teamAId,
    teamBId,
    teamAName: teamAId,
    teamBName: teamBId,
    teamAShort: teamAId,
    teamBShort: teamBId,
    oversLimit,
    ballsPerOver: bpo,
    venue: 'Test Ground',
    status: (opts.status ?? 'completed') as MatchDoc['status'],
    winnerTeamId: opts.winnerTeamId,
    resultText: opts.resultText,
    roundLabel: opts.roundLabel,
    scheduledAt: opts.scheduledAt ?? '2026-12-10 10:00',
    revisedTarget: opts.revisedTarget,
    officialScorecard: opts.officialScorecard,
    summary: opts.summary ?? {
      innings1Score: `${i1Runs}/${i1Wkts}`,
      innings1Overs: `${Math.floor(i1Balls / bpo)}.${i1Balls % bpo}`,
      innings2Score: `${i2Runs}/${i2Wkts}`,
      innings2Overs: `${Math.floor(i2Balls / bpo)}.${i2Balls % bpo}`,
      currentScore: `${i2Runs}/${i2Wkts}`,
      currentOvers: `${Math.floor(i2Balls / bpo)}.${i2Balls % bpo}`,
      battingShort: i2Team,
      innings1Runs: i1Runs,
      innings1Balls: i1Balls,
      innings1Wickets: i1Wkts,
      innings1OversQuota: opts.i1Quota ?? oversLimit,
      innings1AllOut: opts.i1AllOut ?? i1Wkts >= 10,
      innings1BowlerWickets: opts.i1BowlerWkts,
      innings2Runs: i2Runs,
      innings2Balls: i2Balls,
      innings2Wickets: i2Wkts,
      innings2OversQuota: opts.i2Quota ?? oversLimit,
      innings2AllOut: opts.i2AllOut ?? i2Wkts >= 10,
      innings2BowlerWickets: opts.i2BowlerWkts,
      innings1TeamId: i1Team,
      innings2TeamId: i2Team,
      isDlsRevised: Boolean(opts.revisedTarget?.targetRuns),
      hasSuperOver: opts.hasSuperOver,
    },
    ...(opts.isDeleted !== undefined ? { isDeleted: opts.isDeleted } : {}),
    ...(opts.isVoid !== undefined ? { isVoid: opts.isVoid } : {}),
    ...(opts.stage !== undefined ? { stage: opts.stage } : {}),
  };
}

test('1. Cricket overs notation converts accurately to integer legal balls', () => {
  assert.equal(parseCricketOversToLegalBalls('10.1'), 61);
  assert.equal(parseCricketOversToLegalBalls('10.2'), 62);
  assert.equal(parseCricketOversToLegalBalls('10.3'), 63);
  assert.equal(parseCricketOversToLegalBalls('10.4'), 64);
  assert.equal(parseCricketOversToLegalBalls('10.5'), 65);
  assert.equal(parseCricketOversToLegalBalls(15), 90);
  assert.equal(parseCricketOversToLegalBalls('8.2'), 50);
  // Custom ballsPerOver (8-ball over)
  assert.equal(parseCricketOversToLegalBalls('5.6', 8), 46);
});

test('2. Points system: Win=2, Tie=1, NR=1, Abandoned=1, Loss=0, point adjustments, exclusions', () => {
  const teams = [makeTeam('A'), makeTeam('B'), makeTeam('C')];
  const matches: MatchDoc[] = [
    makeMatch('m1', 'A', 'B', { winnerTeamId: 'A', scheduledAt: '2026-12-01 09:00' }),
    makeMatch('m2', 'A', 'C', { winnerTeamId: '', resultText: 'Match Tied', scheduledAt: '2026-12-02 09:00' }),
    makeMatch('m3', 'B', 'C', { status: 'no_result', winnerTeamId: '', resultText: 'No Result (Rain)', scheduledAt: '2026-12-03 09:00' }),
    makeMatch('m4', 'A', 'B', { status: 'abandoned', winnerTeamId: '', resultText: 'Match Abandoned', scheduledAt: '2026-12-04 09:00' }),
    // Excluded statuses & stages & duplicate ID
    makeMatch('m1', 'A', 'B', { winnerTeamId: 'B', scheduledAt: '2026-12-01 09:00' }), // duplicate m1 ignored
    makeMatch('m5', 'B', 'C', { status: 'upcoming', winnerTeamId: '' }),
    makeMatch('m6', 'B', 'C', { status: 'live', winnerTeamId: '' }),
    makeMatch('m7', 'B', 'C', { status: 'cancelled', winnerTeamId: '' }),
    makeMatch('m8', 'B', 'C', { status: 'void', winnerTeamId: '' }),
    makeMatch('m9', 'B', 'C', { winnerTeamId: 'B', isDeleted: true }),
    makeMatch('m10', 'B', 'C', { winnerTeamId: 'B', isVoid: true }),
    makeMatch('m11', 'A', 'C', { winnerTeamId: 'C', roundLabel: 'Qualifier 1' }),
    makeMatch('m12', 'A', 'B', { winnerTeamId: 'B', roundLabel: 'Final' }),
  ];

  const res = computeTournamentStandings(teams, matches, {
    pointAdjustments: { B: -1 },
  });
  assert.equal(res.eligibleMatchesCount, 4);
  const byId = new Map(res.rows.map((r) => [r.teamId, r]));

  assert.equal(byId.get('A')!.played, 3);
  assert.equal(byId.get('A')!.won, 1);
  assert.equal(byId.get('A')!.tied, 1);
  assert.equal(byId.get('A')!.nr, 1);
  assert.equal(byId.get('A')!.points, 4); // 2 + 1 + 1

  assert.equal(byId.get('C')!.played, 2);
  assert.equal(byId.get('C')!.tied, 1);
  assert.equal(byId.get('C')!.nr, 1);
  assert.equal(byId.get('C')!.points, 2);

  assert.equal(byId.get('B')!.played, 3);
  assert.equal(byId.get('B')!.lost, 1);
  assert.equal(byId.get('B')!.nr, 2);
  assert.equal(byId.get('B')!.points, 1); // 2 NR - 1 penalty adjustment
});

test('3. Aggregate NRR (not averaged per-match NRR), All-Out full quota, Successful Chase actual balls, Exact Zero', () => {
  const teams = [makeTeam('A'), makeTeam('B')];
  const matches: MatchDoc[] = [
    // m1: A all out 80 in 8.2 overs (50 legal balls) of 10-over quota -> effective 60 balls (10 ov), run rate 8.000
    // B chases 81 in 6.3 overs (39 legal balls) -> actual 39 balls
    makeMatch('m1', 'A', 'B', {
      oversLimit: 10,
      winnerTeamId: 'B',
      i1Runs: 80,
      i1Balls: 50,
      i1Wkts: 10,
      i1AllOut: true,
      i2Runs: 81,
      i2Balls: 39,
      i2Wkts: 2,
      scheduledAt: '2026-12-01 09:00',
    }),
    // m2: B scores 120/4 in 10 overs (60 balls), A scores 110/5 in 10 overs (60 balls)
    makeMatch('m2', 'B', 'A', {
      oversLimit: 10,
      winnerTeamId: 'B',
      i1Runs: 120,
      i1Balls: 60,
      i1Wkts: 4,
      i2Runs: 110,
      i2Balls: 60,
      i2Wkts: 5,
      scheduledAt: '2026-12-02 09:00',
    }),
  ];

  const res = computeTournamentStandings(teams, matches);
  const a = res.rows.find((r) => r.teamId === 'A')!;
  const b = res.rows.find((r) => r.teamId === 'B')!;

  // A: scored 80+110 = 190 in 60+60 = 120 balls (rate 9.500); conceded 81+120 = 201 in 39+60 = 99 balls (rate 12.1818...)
  assert.equal(a.runsFor, 190);
  assert.equal(a.ballsFor, 120);
  assert.equal(a.runsAgainst, 201);
  assert.equal(a.ballsAgainst, 99);
  const expectedANrr = (6 * 190) / 120 - (6 * 201) / 99;
  const expectedBNrr = (6 * 201) / 99 - (6 * 190) / 120;
  assert.ok(Math.abs(a.nrrRaw - expectedANrr) < 1e-12);
  assert.ok(Math.abs(b.nrrRaw - expectedBNrr) < 1e-12);

  // Exact zero NRR formats cleanly as '0.000' without + or -
  assert.equal(formatStandingsNrr(0), '0.000');
  assert.equal(formatStandingsNrr(-0), '0.000');
  assert.equal(formatStandingsNrr(0.0001), '0.000');
});

test('4. DLS revised target uses (revisedTarget - 1) over revisedOvers, Super Over excluded from NRR & Bowl SR, NR excluded', () => {
  const teams = [makeTeam('A'), makeTeam('B'), makeTeam('C')];
  const matches: MatchDoc[] = [
    // m1: DLS revised match. Team A scored 160/5 in 15 overs originally,
    // B revised target = 110 in 10 overs; B scores 112/3 in 9.2 overs (56 balls).
    // ICC NRR rule: A credited with 109 runs in 10 overs (60 balls).
    makeMatch('m1', 'A', 'B', {
      oversLimit: 15,
      winnerTeamId: 'B',
      i1Runs: 160,
      i1Balls: 90,
      i1Wkts: 5,
      i1BowlerWkts: 5,
      i2Runs: 112,
      i2Balls: 56,
      i2Wkts: 3,
      i2BowlerWkts: 3,
      i2Quota: 10,
      revisedTarget: { targetRuns: 110, overs: 10, reason: 'Rain' },
      scheduledAt: '2026-12-01 09:00',
    }),
    // m2: Super Over match (B beats C in Super Over; regulation tied 90/6 vs 90/8 in 10 overs).
    // Super Over counts once for B (2 pts), C (0 pts), and ONLY regulation 10-over totals count for NRR & Bowl SR.
    makeMatch('m2', 'B', 'C', {
      oversLimit: 10,
      winnerTeamId: 'B',
      hasSuperOver: true,
      resultText: 'B won via Super Over',
      i1Runs: 90,
      i1Balls: 60,
      i1Wkts: 6,
      i1BowlerWkts: 5,
      i2Runs: 90,
      i2Balls: 60,
      i2Wkts: 8,
      i2BowlerWkts: 7,
      scheduledAt: '2026-12-02 09:00',
    }),
    // m3: No result -> excluded from NRR & Bowl SR
    makeMatch('m3', 'A', 'C', {
      status: 'no_result',
      winnerTeamId: '',
      resultText: 'No Result',
      scheduledAt: '2026-12-03 09:00',
    }),
  ];

  const res = computeTournamentStandings(teams, matches);
  const a = res.rows.find((r) => r.teamId === 'A')!;
  const b = res.rows.find((r) => r.teamId === 'B')!;
  const c = res.rows.find((r) => r.teamId === 'C')!;

  assert.equal(a.runsFor, 109);
  assert.equal(a.ballsFor, 60);
  assert.equal(a.runsAgainst, 112);
  assert.equal(a.ballsAgainst, 56);
  // A bowled 56 balls for 3 bowler wickets (from m1); m3 NR excluded
  assert.equal(a.ballsBowled, 56);
  assert.equal(a.wicketsTaken, 3);

  assert.equal(b.won, 2);
  assert.equal(b.points, 4);
  assert.equal(b.runsFor, 112 + 90);
  assert.equal(b.ballsFor, 56 + 60);
  assert.equal(b.runsAgainst, 109 + 90);
  assert.equal(b.ballsAgainst, 60 + 60);

  assert.equal(c.played, 2);
  assert.equal(c.lost, 1);
  assert.equal(c.nr, 1);
  assert.equal(c.points, 1);
  assert.equal(c.wicketsTaken, 5);
  assert.equal(c.ballsBowled, 60);
});

test('5. Bowling Strike Rate excludes Run Out / Retired Out / Retired Hurt / Timed Out / Obstructing, avoids double rounding', () => {
  assert.equal(isNonBowlerDismissalText('run out (Ravi)'), true);
  assert.equal(isNonBowlerDismissalText('Retired Out'), true);
  assert.equal(isNonBowlerDismissalText('retired hurt'), true);
  assert.equal(isNonBowlerDismissalText('Timed Out'), true);
  assert.equal(isNonBowlerDismissalText('obstructing the field'), true);
  assert.equal(isNonBowlerDismissalText('c Ravi b Arjun'), false);

  // Double-rounding regression test: 13.35 -> must round to 13.4, NOT 13.3
  assert.equal(formatBowlingStrikeRate(13.35), '13.4');
  assert.equal(formatBowlingStrikeRate(null), '—');

  const teams = [makeTeam('A'), makeTeam('B')];
  const ballEvents: BallEventDoc[] = [
    // B batting against A (innings 2): 2 wickets: 1 bowled, 1 run out -> only 1 bowler wicket
    {
      id: 'e1',
      sequence: 1,
      innings: 2,
      overNo: 1,
      ballInOver: 1,
      strikerName: 'B1',
      nonStrikerName: 'B2',
      bowlerName: 'A1',
      runsBat: 0,
      extraType: 'none',
      extraRuns: 0,
      wicketType: 'bowled',
      dismissedPlayerName: 'B1',
      isLegal: true,
      commentary: '',
      recordedBy: 'test',
    },
    {
      id: 'e2',
      sequence: 2,
      innings: 2,
      overNo: 1,
      ballInOver: 2,
      strikerName: 'B3',
      nonStrikerName: 'B2',
      bowlerName: 'A1',
      runsBat: 1,
      extraType: 'none',
      extraRuns: 0,
      wicketType: 'run out',
      dismissedPlayerName: 'B2',
      isLegal: true,
      commentary: '',
      recordedBy: 'test',
    },
  ];

  const mCard = makeMatch('m-card', 'A', 'B', {
    oversLimit: 10,
    winnerTeamId: 'A',
    i1Runs: 100,
    i1Balls: 60,
    i1Wkts: 4,
    i2Runs: 80,
    i2Balls: 50,
    i2Wkts: 10,
    i2AllOut: true,
    scheduledAt: '2026-12-01 09:00',
    officialScorecard: {
      source: 'test',
      innings1: {
        innings: 1,
        teamId: 'A',
        teamName: 'A',
        captainName: 'CapA',
        runs: 100,
        wickets: 4,
        legalBalls: 60,
        oversFormatted: '10.0',
        runRate: 10,
        extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalties: 0, total: 0 },
        batters: [
          { name: 'A1', dismissal: 'b B1', isOut: true, runs: 10, balls: 10, fours: 1, sixes: 0, strikeRate: 100 },
          { name: 'A2', dismissal: 'run out (B2)', isOut: true, runs: 10, balls: 10, fours: 1, sixes: 0, strikeRate: 100 },
          { name: 'A3', dismissal: 'retired out', isOut: true, runs: 10, balls: 10, fours: 1, sixes: 0, strikeRate: 100 },
          { name: 'A4', dismissal: 'c B2 b B1', isOut: true, runs: 10, balls: 10, fours: 1, sixes: 0, strikeRate: 100 },
        ],
        bowlers: [
          { name: 'B1', overs: '10.0', balls: 60, maidens: 0, runs: 100, wickets: 2, dots: 0, fours: 0, sixes: 0, wides: 0, noBalls: 0, economy: 10, average: 50, bowlingStrikeRate: 30 },
        ],
        fallOfWickets: [],
        didNotBat: [],
      },
      innings2: {
        innings: 2,
        teamId: 'B',
        teamName: 'B',
        captainName: 'CapB',
        runs: 80,
        wickets: 10,
        legalBalls: 50,
        oversFormatted: '8.2',
        runRate: 9.6,
        extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalties: 0, total: 0 },
        batters: [], // intentionally empty to verify bowlers sum + actual balls (50, NOT 60 all-out quota)
        bowlers: [
          { name: 'A1', overs: '8.2', balls: 50, maidens: 0, runs: 80, wickets: 7, dots: 0, fours: 0, sixes: 0, wides: 0, noBalls: 0, economy: 9.6, average: 11.43, bowlingStrikeRate: 7.14 },
        ],
        fallOfWickets: [],
        didNotBat: [],
      },
    },
  });

  const mEvents = makeMatch('m-ev', 'A', 'B', {
    oversLimit: 10,
    winnerTeamId: 'B',
    i1Runs: 90,
    i1Balls: 60,
    i1Wkts: 0, // B took 0 wickets -> Bowl SR stays null if only this match
    i2Runs: 91,
    i2Balls: 55,
    i2Wkts: 2,
    scheduledAt: '2026-12-02 09:00',
  });

  const res1 = computeTournamentStandings(teams, [mCard]);
  const a1 = res1.rows.find((r) => r.teamId === 'A')!;
  const b1 = res1.rows.find((r) => r.teamId === 'B')!;
  assert.equal(a1.wicketsTaken, 7);
  assert.equal(a1.ballsBowled, 50); // Actual balls bowled (50), not full all-out quota (60)
  assert.equal(b1.wicketsTaken, 2); // Excludes run-out & retired-out

  const res2 = computeTournamentStandings(teams, [mEvents], {
    eventsByMatchId: { 'm-ev': ballEvents },
  });
  const a2 = res2.rows.find((r) => r.teamId === 'A')!;
  const b2 = res2.rows.find((r) => r.teamId === 'B')!;
  assert.equal(a2.wicketsTaken, 1); // 1 bowled, 1 run out ignored
  assert.equal(b2.wicketsTaken, 0);
  assert.equal(b2.bowlingStrikeRateRaw, null);
});

test('6. Ranking hierarchy: Points first, then NRR only (ignores H2H), permutation-invariant across all orders', () => {
  // Two-team tie: Team Y has higher NRR than Team X despite Team X beating Team Y H2H -> Y ranks higher by NRR
  const t2 = [makeTeam('X'), makeTeam('Y'), makeTeam('Z')];
  const m2: MatchDoc[] = [
    makeMatch('g1', 'X', 'Y', { winnerTeamId: 'X', i1Runs: 101, i2Runs: 100, scheduledAt: '2026-12-01 09:00' }),
    makeMatch('g2', 'X', 'Z', { winnerTeamId: 'Z', i1Runs: 60, i2Runs: 120, i2Balls: 40, scheduledAt: '2026-12-02 09:00' }),
    makeMatch('g3', 'Y', 'Z', { winnerTeamId: 'Y', i1Runs: 160, i2Runs: 60, scheduledAt: '2026-12-03 09:00' }),
  ];
  const m2TwoTeam = [
    ...m2,
    makeMatch('g4', 'Z', 'W', { winnerTeamId: 'Z', scheduledAt: '2026-12-04 09:00' }),
  ];
  const resTwo = computeTournamentStandings([makeTeam('W'), ...t2], m2TwoTeam);
  assert.equal(resTwo.rows[0].teamId, 'Z'); // 4 pts
  assert.equal(resTwo.rows[1].teamId, 'Y'); // 2 pts, higher NRR beats X despite X winning H2H
  assert.equal(resTwo.rows[1].tieBreakCriterion, 'NRR');
  assert.equal(resTwo.rows[2].teamId, 'X');

  // Verify alphabetical reversal invariance: higher NRR always wins regardless of H2H or ID order
  const tRev = [makeTeam('A_EARLIER'), makeTeam('Z_LATER'), makeTeam('C_EXT'), makeTeam('D_EXT')];
  const mRev = [
    makeMatch('r1', 'Z_LATER', 'A_EARLIER', { winnerTeamId: 'Z_LATER', i1Runs: 100, i2Runs: 99, scheduledAt: '2026-12-01' }),
    makeMatch('r2', 'A_EARLIER', 'C_EXT', { winnerTeamId: 'A_EARLIER', i1Runs: 180, i2Runs: 60, scheduledAt: '2026-12-02' }),
    makeMatch('r3', 'Z_LATER', 'C_EXT', { winnerTeamId: 'C_EXT', i1Runs: 70, i2Runs: 120, scheduledAt: '2026-12-03' }),
    makeMatch('r4', 'C_EXT', 'D_EXT', { winnerTeamId: 'C_EXT', i1Runs: 110, i2Runs: 90, scheduledAt: '2026-12-04' }),
  ];
  const resRev = computeTournamentStandings(tRev, mRev);
  assert.deepEqual(resRev.rows.map((r) => r.teamId), ['C_EXT', 'A_EARLIER', 'Z_LATER', 'D_EXT']);
  assert.equal(resRev.rows[1].tieBreakCriterion, 'NRR');

  // Circular 3-team tie broken directly by Overall NRR across all permutations (Y > Z > X)
  const circularOrders = [
    [m2[0], m2[1], m2[2]],
    [m2[2], m2[1], m2[0]],
    [m2[1], m2[2], m2[0]],
    [m2[2], m2[0], m2[1]],
  ];
  const teamOrders = [
    [t2[0], t2[1], t2[2]],
    [t2[2], t2[0], t2[1]],
    [t2[1], t2[2], t2[0]],
  ];
  for (const ts of teamOrders) {
    for (const ms of circularOrders) {
      const r = computeTournamentStandings(ts, ms);
      assert.deepEqual(
        r.rows.map((x) => x.teamId),
        ['Y', 'Z', 'X']
      );
      assert.equal(r.tiedGroups.length, 0);
    }
  }
});

test('7. NRR overrides Wins on equal points, 4-team tie sorts purely by NRR, and Shared Rank on equal Points & NRR', () => {
  // Higher NRR with 0 wins + 2 ties (2 pts) ranks above 1 win + 0 ties (2 pts) with lower NRR
  const wTeams = [makeTeam('WINS_MORE'), makeTeam('NRR_HIGHER'), makeTeam('OPP1'), makeTeam('OPP2')];
  const wMatches: MatchDoc[] = [
    makeMatch('w1', 'WINS_MORE', 'OPP1', { winnerTeamId: 'WINS_MORE', i1Runs: 100, i2Runs: 95 }),
    // NRR_HIGHER ties twice via Super Over vs OPP2? Wait: regular ties = 1 pt each -> +2 pts total, 0 wins; give NRR_HIGHER 1 penalty? Easier: OPP2 vs NRR_HIGHER tie + NR -> 2 pts, 0 wins, high NRR:
    // Better: NRR_HIGHER beats OPP1 by 50 runs (+5.000 NRR) AND has -2 pt penalty? Or even cleaner:
    // WINS_MORE: 2 wins (4 pts), NRR +0.500.
    // NRR_HIGHER: 1 win (2 pts) + 2 ties (2 pts) = 4 pts, NRR +3.000!
    makeMatch('w2', 'WINS_MORE', 'OPP2', { winnerTeamId: 'WINS_MORE', i1Runs: 100, i2Runs: 95 }),
    makeMatch('w3', 'NRR_HIGHER', 'OPP1', { winnerTeamId: 'NRR_HIGHER', i1Runs: 140, i2Runs: 80 }),
    makeMatch('w4', 'NRR_HIGHER', 'OPP2', { winnerTeamId: '', resultText: 'Match Tied', i1Runs: 100, i2Runs: 100 }),
    makeMatch('w5', 'NRR_HIGHER', 'OPP2', { winnerTeamId: '', resultText: 'Match Tied', i1Runs: 100, i2Runs: 100 }),
  ];
  const resWinVsNrr = computeTournamentStandings(wTeams, wMatches);
  assert.equal(resWinVsNrr.rows[0].teamId, 'NRR_HIGHER'); // 4 pts (1W, 2T) beats 4 pts (2W, 0T) via NRR
  assert.equal(resWinVsNrr.rows[0].tieBreakCriterion, 'NRR');
  assert.equal(resWinVsNrr.rows[1].teamId, 'WINS_MORE');

  // 4-team tie at 6 pts sorts purely by Overall NRR (C > D > B > A), ignoring H2H results
  const teams4 = [makeTeam('A'), makeTeam('B'), makeTeam('C'), makeTeam('D'), makeTeam('E'), makeTeam('F')];
  const matchesClean4: MatchDoc[] = [
    makeMatch('c1', 'A', 'B', { winnerTeamId: 'A', i1Runs: 100, i2Runs: 99, scheduledAt: '2026-12-01' }),
    makeMatch('c2', 'A', 'C', { winnerTeamId: 'A', i1Runs: 100, i2Runs: 99, scheduledAt: '2026-12-02' }),
    makeMatch('c3', 'A', 'D', { winnerTeamId: 'A', i1Runs: 100, i2Runs: 99, scheduledAt: '2026-12-03' }),
    makeMatch('c4', 'B', 'C', { winnerTeamId: 'B', i1Runs: 105, i2Runs: 100, scheduledAt: '2026-12-04' }),
    makeMatch('c5', 'C', 'D', { winnerTeamId: 'C', i1Runs: 140, i2Runs: 70, scheduledAt: '2026-12-05' }),
    makeMatch('c6', 'D', 'B', { winnerTeamId: 'D', i1Runs: 120, i2Runs: 90, scheduledAt: '2026-12-06' }),
    makeMatch('c7', 'A', 'E', { winnerTeamId: 'E', i1Runs: 50, i2Runs: 150, scheduledAt: '2026-12-07' }),
    makeMatch('c8', 'B', 'E', { winnerTeamId: 'B', i1Runs: 110, i2Runs: 100, scheduledAt: '2026-12-08' }),
    makeMatch('c9', 'C', 'E', { winnerTeamId: 'C', i1Runs: 150, i2Runs: 50, scheduledAt: '2026-12-09' }),
    makeMatch('c10', 'D', 'E', { winnerTeamId: 'D', i1Runs: 160, i2Runs: 60, scheduledAt: '2026-12-10' }),
    makeMatch('c11', 'A', 'F', { winnerTeamId: 'F', i1Runs: 50, i2Runs: 120, scheduledAt: '2026-12-11' }),
    makeMatch('c12', 'B', 'F', { winnerTeamId: 'B', i1Runs: 110, i2Runs: 100, scheduledAt: '2026-12-12' }),
    makeMatch('c13', 'C', 'F', { winnerTeamId: 'C', i1Runs: 150, i2Runs: 50, scheduledAt: '2026-12-13' }),
    makeMatch('c14', 'D', 'F', { winnerTeamId: 'D', i1Runs: 155, i2Runs: 55, scheduledAt: '2026-12-14' }),
  ];
  const r4 = computeTournamentStandings(teams4, matchesClean4);
  assert.deepEqual(
    r4.rows.slice(0, 4).map((x) => x.teamId),
    ['C', 'D', 'B', 'A']
  );
  assert.equal(r4.rows[0].tieBreakCriterion, 'NRR');
  assert.equal(r4.rows[3].tieBreakCriterion, 'NRR');

  // Shared rank directly when Points & NRR are tied
  const tiedTeams = [makeTeam('T1'), makeTeam('T2'), makeTeam('T3')];
  const tiedMatches: MatchDoc[] = [
    makeMatch('t1', 'T1', 'T2', {
      winnerTeamId: '',
      resultText: 'Match Tied',
      i1Runs: 100,
      i1Balls: 60,
      i1Wkts: 4,
      i1BowlerWkts: 4,
      i2Runs: 100,
      i2Balls: 60,
      i2Wkts: 4,
      i2BowlerWkts: 4,
    }),
    makeMatch('t2', 'T3', 'T1', { winnerTeamId: 'T3', i1Runs: 100, i2Runs: 90 }),
    makeMatch('t3', 'T3', 'T2', { winnerTeamId: 'T3', i1Runs: 100, i2Runs: 90 }),
  ];
  const resShared = computeTournamentStandings(tiedTeams, tiedMatches);
  assert.equal(resShared.rows[0].rank, 1);
  assert.equal(resShared.rows[0].isSharedRank, false);
  assert.equal(resShared.rows[1].rank, 2);
  assert.equal(resShared.rows[1].isSharedRank, true);
  assert.equal(resShared.rows[2].rank, 2);
  assert.equal(resShared.rows[2].isSharedRank, true);
  assert.equal(resShared.rows[1].tieBreakCriterion, 'Shared');
});

test('8. High-precision NRR (+0.6344 vs +0.6341), playoff check, and direct Shared Rank ignoring Bowl SR', () => {
  assert.equal(isPlayoffOrKnockoutMatch(makeMatch('qf', 'A', 'B', { roundLabel: 'Qualifier 1' })), true);
  assert.equal(isPlayoffOrKnockoutMatch(makeMatch('lg', 'A', 'B', { roundLabel: 'League · M4' })), false);

  const precTeams = [makeTeam('H2_EARLY'), makeTeam('H1_LATER'), makeTeam('Z_OPP')];
  const precMatches: MatchDoc[] = [
    makeMatch('p2', 'H2_EARLY', 'Z_OPP', {
      winnerTeamId: 'H2_EARLY',
      oversLimit: 10000,
      i1Runs: 12341,
      i1Balls: 60000,
      i1Quota: 10000,
      i2Runs: 6000,
      i2Balls: 60000,
      i2Quota: 10000,
    }),
    makeMatch('p1', 'H1_LATER', 'Z_OPP', {
      winnerTeamId: 'H1_LATER',
      oversLimit: 10000,
      i1Runs: 12344,
      i1Balls: 60000,
      i1Quota: 10000,
      i2Runs: 6000,
      i2Balls: 60000,
      i2Quota: 10000,
    }),
  ];
  const resPrec = computeTournamentStandings(precTeams, precMatches);
  assert.equal(formatStandingsNrr(resPrec.rows[0].nrrRaw), '+0.634');
  assert.equal(formatStandingsNrr(resPrec.rows[1].nrrRaw), '+0.634');
  assert.equal(resPrec.rows[0].teamId, 'H1_LATER');
  assert.equal(resPrec.rows[0].tieBreakCriterion, 'NRR');

  const teams = [makeTeam('P'), makeTeam('Q'), makeTeam('R')];
  const matches: MatchDoc[] = [
    makeMatch('s1', 'P', 'R', {
      winnerTeamId: 'P',
      i1Runs: 100,
      i1Balls: 60,
      i1Wkts: 2,
      i1BowlerWkts: 2,
      i2Runs: 80,
      i2Balls: 60,
      i2Wkts: 8,
      i2BowlerWkts: 8,
    }),
    // Q has identical Points & NRR to P, even with different Bowl SR -> shares rank =1 directly
    makeMatch('s2', 'Q', 'R', {
      winnerTeamId: 'Q',
      i1Runs: 100,
      i1Balls: 60,
      i1Wkts: 2,
      i1BowlerWkts: 2,
      i2Runs: 80,
      i2Balls: 60,
      i2Wkts: 8,
      i2BowlerWkts: 4,
    }),
  ];
  const resSr = computeTournamentStandings(teams, matches);
  assert.equal(resSr.rows[0].rank, 1);
  assert.equal(resSr.rows[0].isSharedRank, true);
  assert.equal(resSr.rows[0].tieBreakCriterion, 'Shared');
  assert.equal(resSr.rows[1].rank, 1);
  assert.equal(resSr.rows[1].isSharedRank, true);
  assert.equal(resSr.rows[1].tieBreakCriterion, 'Shared');
  assert.equal(resSr.rows[2].rank, 3);
});

test('9. Real DCPL-2026 Season-4 dataset audit: Points -> NRR standings, exact NRR & informational Bowler SR', () => {
  const dcplTeams: TeamDoc[] = [
    makeTeam('dcpl26-team-vishnu', 'VISHNU', 'VISHNU'),
    makeTeam('dcpl26-team-rudram', 'RUDRAM', 'RUDRAM'),
    makeTeam('dcpl26-team-astra', 'ASTRA', 'ASTRA'),
    makeTeam('dcpl26-team-akash', 'AKASH', 'AKASH'),
    makeTeam('dcpl26-team-kusha', 'KUSHA', 'KUSHA'),
    makeTeam('dcpl26-team-star', 'STAR', 'STAR'),
  ];

  const dcplScheduleByMatchId: Record<string, string> = {
    'dcpl26-m04': '2026-12-13 08:30',
    'dcpl26-m05': '2026-12-13 11:00',
    'dcpl26-m06': '2026-12-13 14:00',
    'dcpl26-m07': '2026-12-19 08:30',
    'dcpl26-m08': '2026-12-19 11:00',
    'dcpl26-m09': '2026-12-19 14:00',
    'dcpl26-m10': '2026-12-20 08:30',
    'dcpl26-m11': '2026-12-20 11:00',
    'dcpl26-m12': '2026-12-20 14:00',
  };

  // m04..m12 seeded official scorecards
  const seededMatches: MatchDoc[] = DCPL_COMPLETED_MATCHES.map((seed) => {
    const payload = buildMatchCompletionPayload(seed);
    const i1Team = payload.officialScorecard.innings1.teamId;
    const i2Team = payload.officialScorecard.innings2.teamId;
    return {
      id: seed.matchId,
      title: `${seed.matchId}`,
      tournamentId: 'dcpl26-tour',
      format: 'Custom',
      ownerId: 'test',
      teamAId: i1Team,
      teamBId: i2Team,
      teamAName: i1Team,
      teamBName: i2Team,
      teamAShort: i1Team,
      teamBShort: i2Team,
      oversLimit: 15,
      ballsPerOver: 6,
      venue: 'KV Ground',
      scheduledAt: dcplScheduleByMatchId[seed.matchId] || '2026-12-13 08:30',
      roundLabel: 'League',
      ...payload,
    };
  });

  // m01, m02, m03, m13, m14 exact live-scored matches from DCPL-2026 Season-4 database
  const liveScoredCompleted: MatchDoc[] = [
    makeMatch('dcpl26-m01', 'dcpl26-team-astra', 'dcpl26-team-akash', {
      oversLimit: 15,
      scheduledAt: '2026-12-25 08:30',
      winnerTeamId: 'dcpl26-team-akash',
      summary: {
        innings1Score: '123/5', innings1Overs: '15.0', innings1Runs: 123, innings1Balls: 90, innings1Wickets: 5, innings1OversQuota: 15, innings1AllOut: false, innings1BowlerWickets: 3, innings1TeamId: 'dcpl26-team-akash',
        innings2Score: '100/8', innings2Overs: '15.0', innings2Runs: 100, innings2Balls: 90, innings2Wickets: 8, innings2OversQuota: 15, innings2AllOut: false, innings2BowlerWickets: 8, innings2TeamId: 'dcpl26-team-astra',
        currentScore: '100/8', currentOvers: '15.0', battingShort: 'ASTRA', isDlsRevised: false, hasSuperOver: false,
      },
    }),
    makeMatch('dcpl26-m02', 'dcpl26-team-kusha', 'dcpl26-team-vishnu', {
      oversLimit: 15,
      scheduledAt: '2026-12-25 11:00',
      winnerTeamId: 'dcpl26-team-kusha',
      summary: {
        innings1Score: '86/10', innings1Overs: '13.5', innings1Runs: 86, innings1Balls: 83, innings1Wickets: 10, innings1OversQuota: 15, innings1AllOut: true, innings1BowlerWickets: 8, innings1TeamId: 'dcpl26-team-vishnu',
        innings2Score: '90/7', innings2Overs: '14.2', innings2Runs: 90, innings2Balls: 86, innings2Wickets: 7, innings2OversQuota: 15, innings2AllOut: false, innings2BowlerWickets: 7, innings2TeamId: 'dcpl26-team-kusha',
        currentScore: '90/7', currentOvers: '14.2', battingShort: 'KUSHA', isDlsRevised: false, hasSuperOver: false,
      },
    }),
    makeMatch('dcpl26-m03', 'dcpl26-team-rudram', 'dcpl26-team-star', {
      oversLimit: 15,
      scheduledAt: '2026-12-25 14:00',
      winnerTeamId: 'dcpl26-team-rudram',
      summary: {
        innings1Score: '158/6', innings1Overs: '15.0', innings1Runs: 158, innings1Balls: 90, innings1Wickets: 6, innings1OversQuota: 15, innings1AllOut: false, innings1BowlerWickets: 5, innings1TeamId: 'dcpl26-team-rudram',
        innings2Score: '95/10', innings2Overs: '14.3', innings2Runs: 95, innings2Balls: 87, innings2Wickets: 10, innings2OversQuota: 15, innings2AllOut: true, innings2BowlerWickets: 9, innings2TeamId: 'dcpl26-team-star',
        currentScore: '95/10', currentOvers: '14.3', battingShort: 'STAR', isDlsRevised: false, hasSuperOver: false,
      },
    }),
    makeMatch('dcpl26-m13', 'dcpl26-team-star', 'dcpl26-team-vishnu', {
      oversLimit: 15,
      scheduledAt: '2026-12-26 08:30',
      winnerTeamId: 'dcpl26-team-vishnu',
      summary: {
        innings1Score: '124/6', innings1Overs: '15.0', innings1Runs: 124, innings1Balls: 90, innings1Wickets: 6, innings1OversQuota: 15, innings1AllOut: false, innings1BowlerWickets: 6, innings1TeamId: 'dcpl26-team-vishnu',
        innings2Score: '100/10', innings2Overs: '14.3', innings2Runs: 100, innings2Balls: 87, innings2Wickets: 10, innings2OversQuota: 15, innings2AllOut: true, innings2BowlerWickets: 9, innings2TeamId: 'dcpl26-team-star',
        currentScore: '100/10', currentOvers: '14.3', battingShort: 'STAR', isDlsRevised: false, hasSuperOver: false,
      },
    }),
    makeMatch('dcpl26-m14', 'dcpl26-team-astra', 'dcpl26-team-rudram', {
      oversLimit: 15,
      scheduledAt: '2026-12-26 11:00',
      winnerTeamId: 'dcpl26-team-rudram',
      summary: {
        innings1Score: '147/8', innings1Overs: '15.0', innings1Runs: 147, innings1Balls: 90, innings1Wickets: 8, innings1OversQuota: 15, innings1AllOut: false, innings1BowlerWickets: 7, innings1TeamId: 'dcpl26-team-rudram',
        innings2Score: '139/4', innings2Overs: '15.0', innings2Runs: 139, innings2Balls: 90, innings2Wickets: 4, innings2OversQuota: 15, innings2AllOut: false, innings2BowlerWickets: 3, innings2TeamId: 'dcpl26-team-astra',
        currentScore: '139/4', currentOvers: '15.0', battingShort: 'ASTRA', isDlsRevised: false, hasSuperOver: false,
      },
    }),
  ];

  // Add upcoming league match m15 (AKASH vs KUSHA) and playoff fixtures (m16..m19)
  const extraFixtures: MatchDoc[] = [
    makeMatch('dcpl26-m15', 'dcpl26-team-akash', 'dcpl26-team-kusha', {
      status: 'upcoming',
      winnerTeamId: '',
      scheduledAt: '2026-12-26 14:00',
      roundLabel: 'League · Day 5 · M15',
    }),
    makeMatch('dcpl26-m16', 'TBD-Q1-A', 'TBD-Q1-B', {
      status: 'upcoming',
      winnerTeamId: '',
      roundLabel: 'Qualifier 1',
      scheduledAt: '2026-12-27 09:00',
    }),
  ];

  const allMatches = [...seededMatches, ...liveScoredCompleted, ...extraFixtures];
  const res = computeTournamentStandings(dcplTeams, allMatches);

  assert.equal(res.eligibleMatchesCount, 14);

  // Strict Points -> NRR hierarchy verification:
  // 1. RUDRAM (6 pts, +0.621 NRR — ranked ahead of VISHNU solely by NRR)
  // 2. VISHNU (6 pts, -1.124 NRR)
  // 3. ASTRA  (4 pts, +1.310 NRR)
  // 4. AKASH  (4 pts, +0.811 NRR)
  // 5. KUSHA  (4 pts, -0.578 NRR)
  // 6. STAR   (4 pts, -0.999 NRR)
  assert.deepEqual(
    res.rows.map((r) => r.teamName),
    ['RUDRAM', 'VISHNU', 'ASTRA', 'AKASH', 'KUSHA', 'STAR']
  );

  // Verify exact NRR & Bowler-credited Strike Rates
  const byName = new Map(res.rows.map((r) => [r.teamName, r]));
  assert.equal(formatStandingsNrr(byName.get('VISHNU')!.nrrRaw), '-1.124');
  assert.equal(formatStandingsNrr(byName.get('RUDRAM')!.nrrRaw), '+0.621');
  assert.equal(formatStandingsNrr(byName.get('ASTRA')!.nrrRaw), '+1.310');
  assert.equal(formatStandingsNrr(byName.get('AKASH')!.nrrRaw), '+0.811');
  assert.equal(formatStandingsNrr(byName.get('KUSHA')!.nrrRaw), '-0.578');
  assert.equal(formatStandingsNrr(byName.get('STAR')!.nrrRaw), '-0.999');

  assert.equal(formatBowlingStrikeRate(byName.get('VISHNU')!.bowlingStrikeRateRaw), '11.7');
  assert.equal(formatBowlingStrikeRate(byName.get('RUDRAM')!.bowlingStrikeRateRaw), '15.9');
  assert.equal(formatBowlingStrikeRate(byName.get('ASTRA')!.bowlingStrikeRateRaw), '14.1');
  assert.equal(formatBowlingStrikeRate(byName.get('AKASH')!.bowlingStrikeRateRaw), '11.5');
  assert.equal(formatBowlingStrikeRate(byName.get('KUSHA')!.bowlingStrikeRateRaw), '12.5');
  assert.equal(formatBowlingStrikeRate(byName.get('STAR')!.bowlingStrikeRateRaw), '13.6');

  // Verify all tied teams show NRR as tie-break criterion and no H2H mini-tables are emitted
  assert.equal(res.tiedGroups.length, 0);
  assert.equal(byName.get('RUDRAM')!.tieBreakCriterion, 'NRR');
  assert.equal(byName.get('VISHNU')!.tieBreakCriterion, 'NRR');
  assert.equal(byName.get('ASTRA')!.tieBreakCriterion, 'NRR');
  assert.equal(byName.get('AKASH')!.tieBreakCriterion, 'NRR');
  assert.equal(byName.get('KUSHA')!.tieBreakCriterion, 'NRR');
  assert.equal(byName.get('STAR')!.tieBreakCriterion, 'NRR');

  // Verify chronological Recent Form for STAR (13 Dec m06 L, 19 Dec m08 W, 20 Dec m11 W, 25 Dec m03 L, 26 Dec m13 L)
  assert.deepEqual(byName.get('STAR')!.form, ['L', 'W', 'W', 'L', 'L']);

  // Verify permutation invariance: reverse & shuffle teams/matches multiple times
  const reversed = computeTournamentStandings([...dcplTeams].reverse(), [...allMatches].reverse());
  assert.deepEqual(
    reversed.rows.map((r) => ({ id: r.teamId, rank: r.rank, nrr: r.nrr, sr: r.bowlingStrikeRate, form: r.form })),
    res.rows.map((r) => ({ id: r.teamId, rank: r.rank, nrr: r.nrr, sr: r.bowlingStrikeRate, form: r.form }))
  );
});
