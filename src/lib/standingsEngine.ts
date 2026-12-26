import type {
  BallEventDoc,
  MatchDoc,
  OfficialInningsCard,
  PointsRow,
  StandingsComputationResult,
  TeamDoc,
  TieBreakCriterion,
  TieBreakStepDetail,
} from '../types';

export interface StandingsRulesOptions {
  ballsPerOver?: number;
  winPoints?: number;
  tiePoints?: number;
  noResultPoints?: number;
  abandonedPoints?: number;
  maxWickets?: number;
  includePlayoffs?: boolean;
  /** Optional tournament-authorized point adjustments (e.g., over-rate penalties) keyed by teamId */
  pointAdjustments?: Record<string, number>;
  /** Optional pre-fetched ball events keyed by matchId for live matches without officialScorecard */
  eventsByMatchId?: Record<string, BallEventDoc[]>;
}

const EPSILON = 1e-12;
const NON_BOWLER_DISMISSAL_RE =
  /\b(run\s*out|retired\s*out|retired\s*hurt|timed\s*out|obstruct(?:ing)?(?:\s+the\s+field)?|absent\s*hurt)\b/i;
const PLAYOFF_STAGE_RE =
  /(qualifier|eliminator|semi[-\s]?final|quarter[-\s]?final|\bfinal\b|playoff|3rd\s*place|third\s*place)/i;

interface NormalizedMatchOutcome {
  id: string;
  teamAId: string;
  teamBId: string;
  bpo: number;
  sortKeyTime: number;
  outcome: 'win' | 'tie' | 'nr';
  winnerTeamId: string;
  loserTeamId: string;
  isSuperOver: boolean;
  innings1TeamId?: string;
  innings2TeamId?: string;
  innings1Runs: number;
  innings2Runs: number;
  innings1ActualBalls: number;
  innings2ActualBalls: number;
  innings1EffectiveBalls: number;
  innings2EffectiveBalls: number;
  innings1BowlerWickets: number;
  innings2BowlerWickets: number;
}

interface TeamAccumulator extends PointsRow {
  nrrGroupBucket: string;
  decidedByCriterion: TieBreakCriterion | '';
  decidedByDetail: string;
  h2hContextNote: string;
}

/**
 * Converts cricket overs notation (e.g. "10.3" or 10.3 -> 10 overs + 3 balls = 63 legal balls)
 * into exact integer legal balls. Never treats "10.3" as mathematical decimal 10.3.
 */
export function parseCricketOversToLegalBalls(
  overs: number | string | undefined,
  ballsPerOver = 6
): number {
  if (overs === undefined || overs === null || overs === '') return 0;
  const bpo = Math.max(1, Math.round(ballsPerOver));
  const raw = String(overs).trim();
  if (!raw) return 0;
  const parts = raw.split('.');
  const wholeOvers = Math.max(0, parseInt(parts[0] || '0', 10) || 0);
  if (parts.length === 1) {
    return wholeOvers * bpo;
  }
  const ballPart = parts[1].trim();
  const remBalls = Math.max(0, parseInt(ballPart, 10) || 0);
  // Standard cricket notation has 0..(bpo-1) in the fractional digit
  if (remBalls < bpo) {
    return wholeOvers * bpo + remBalls;
  }
  // Defensive fallback if someone stored e.g. "10.50" or overflowing ball digit
  const extraOvers = Math.floor(remBalls / bpo);
  return (wholeOvers + extraOvers) * bpo + (remBalls % bpo);
}

export function isNonBowlerDismissalText(dismissal?: string): boolean {
  if (!dismissal) return false;
  return NON_BOWLER_DISMISSAL_RE.test(dismissal);
}

export function isPlayoffOrKnockoutMatch(m: MatchDoc): boolean {
  const stage = (m as MatchDoc & { stage?: string }).stage;
  if (stage && /playoff|knockout|final|qualifier|eliminator/i.test(stage)) return true;
  if (m.roundLabel && PLAYOFF_STAGE_RE.test(m.roundLabel)) return true;
  return false;
}

function parseMatchTimestamp(m: MatchDoc): number {
  if (m.scheduledAt) {
    const isoLike = m.scheduledAt.includes('T')
      ? m.scheduledAt
      : m.scheduledAt.replace(' ', 'T');
    const parsed = Date.parse(isoLike);
    if (!Number.isNaN(parsed)) return parsed;
  }
  const ca = m.createdAt as
    | { toMillis?: () => number; seconds?: number }
    | number
    | string
    | undefined;
  if (typeof ca === 'number') return ca;
  if (typeof ca === 'string') {
    const p = Date.parse(ca);
    if (!Number.isNaN(p)) return p;
  }
  if (ca && typeof ca === 'object') {
    if (typeof ca.toMillis === 'function') return ca.toMillis();
    if (typeof ca.seconds === 'number') return ca.seconds * 1000;
  }
  return 0;
}

function extractBowlerWickets(
  officialCard: OfficialInningsCard | undefined,
  summaryBowlerWkts: number | undefined,
  summaryTotalWkts: number | undefined,
  matchEvents?: BallEventDoc[],
  inningsNumber?: 1 | 2
): number {
  if (officialCard?.bowlers && officialCard.bowlers.length > 0) {
    return officialCard.bowlers.reduce((sum, bw) => sum + (bw.wickets || 0), 0);
  }
  if (typeof summaryBowlerWkts === 'number' && summaryBowlerWkts >= 0) {
    return summaryBowlerWkts;
  }
  if (officialCard?.batters && officialCard.batters.length > 0) {
    return officialCard.batters.filter(
      (b) => b.isOut && !b.isRetiredHurt && !isNonBowlerDismissalText(b.dismissal)
    ).length;
  }
  if (matchEvents && matchEvents.length > 0 && inningsNumber) {
    return matchEvents.filter(
      (ev) =>
        !ev.isUndone &&
        !ev.isSuperOver &&
        ev.innings === inningsNumber &&
        Boolean(ev.wicketType) &&
        !isNonBowlerDismissalText(ev.wicketType)
    ).length;
  }
  return summaryTotalWkts || 0;
}

function normalizeNrrDisplay(nrrRaw: number): number {
  if (!Number.isFinite(nrrRaw) || Math.abs(nrrRaw) < EPSILON) return 0;
  const rounded = Number(nrrRaw.toFixed(3));
  return Object.is(rounded, -0) || rounded === 0 ? 0 : rounded;
}

export function formatStandingsNrr(nrr: number): string {
  const safe = !Number.isFinite(nrr) || Math.abs(nrr) < 0.0005 ? 0 : nrr;
  if (safe === 0) return '0.000';
  return `${safe > 0 ? '+' : ''}${safe.toFixed(3)}`;
}

export function formatBowlingStrikeRate(srRaw: number | null): string {
  if (srRaw === null || !Number.isFinite(srRaw)) return '—';
  // Round directly from full internal precision to avoid double-rounding drift (e.g., 13.35 -> 13.4)
  return (Math.round((srRaw + Number.EPSILON) * 10) / 10).toFixed(1);
}

function resolveNormalizedMatch(
  m: MatchDoc,
  rules: Required<
    Pick<StandingsRulesOptions, 'ballsPerOver' | 'maxWickets' | 'includePlayoffs'>
  > & { eventsByMatchId?: Record<string, BallEventDoc[]> }
): NormalizedMatchOutcome | null {
  const extMatch = m as MatchDoc & { isDeleted?: boolean; isVoid?: boolean; status: string };
  const statusStr = String(extMatch.status || '');
  if (extMatch.isDeleted || extMatch.isVoid) return null;
  if (statusStr === 'cancelled' || statusStr === 'void') return null;
  if (statusStr === 'upcoming' || statusStr === 'live') return null;
  if (statusStr !== 'completed' && statusStr !== 'abandoned' && statusStr !== 'no_result') {
    return null;
  }
  if (!rules.includePlayoffs && isPlayoffOrKnockoutMatch(m)) return null;
  if (!m.teamAId || !m.teamBId || m.teamAId === m.teamBId) return null;

  const bpo = Math.max(1, m.ballsPerOver || rules.ballsPerOver || 6);
  const sortKeyTime = parseMatchTimestamp(m);

  const isNoResultStatus =
    statusStr === 'abandoned' ||
    statusStr === 'no_result' ||
    (!m.winnerTeamId &&
      Boolean(m.resultText) &&
      /\b(no\s*result|abandoned|wash\s*out|washed\s*out|nr)\b/i.test(m.resultText || ''));

  if (isNoResultStatus) {
    return {
      id: m.id,
      teamAId: m.teamAId,
      teamBId: m.teamBId,
      bpo,
      sortKeyTime,
      outcome: 'nr',
      winnerTeamId: '',
      loserTeamId: '',
      isSuperOver: false,
      innings1Runs: 0,
      innings2Runs: 0,
      innings1ActualBalls: 0,
      innings2ActualBalls: 0,
      innings1EffectiveBalls: 0,
      innings2EffectiveBalls: 0,
      innings1BowlerWickets: 0,
      innings2BowlerWickets: 0,
    };
  }

  const hasValidWinner =
    Boolean(m.winnerTeamId) &&
    (m.winnerTeamId === m.teamAId || m.winnerTeamId === m.teamBId);
  const outcome: 'win' | 'tie' = hasValidWinner ? 'win' : 'tie';
  const winnerTeamId = hasValidWinner ? (m.winnerTeamId as string) : '';
  const loserTeamId = hasValidWinner
    ? winnerTeamId === m.teamAId
      ? m.teamBId
      : m.teamAId
    : '';

  const s = m.summary;
  const card1 = m.officialScorecard?.innings1;
  const card2 = m.officialScorecard?.innings2;

  const innings1TeamId = s?.innings1TeamId || card1?.teamId;
  const innings2TeamId = s?.innings2TeamId || card2?.teamId;

  const rawI1Runs = s?.innings1Runs ?? card1?.runs ?? 0;
  const rawI2Runs = s?.innings2Runs ?? card2?.runs ?? 0;
  const rawI1Wkts = s?.innings1Wickets ?? card1?.wickets ?? 0;
  const rawI2Wkts = s?.innings2Wickets ?? card2?.wickets ?? 0;
  const rawI1Balls =
    s?.innings1Balls ??
    card1?.legalBalls ??
    (card1?.oversFormatted ? parseCricketOversToLegalBalls(card1.oversFormatted, bpo) : 0);
  const rawI2Balls =
    s?.innings2Balls ??
    card2?.legalBalls ??
    (card2?.oversFormatted ? parseCricketOversToLegalBalls(card2.oversFormatted, bpo) : 0);

  const i1QuotaBalls = parseCricketOversToLegalBalls(
    s?.innings1OversQuota ?? m.oversLimit,
    bpo
  );
  const i2QuotaBalls = parseCricketOversToLegalBalls(
    s?.innings2OversQuota ?? m.revisedTarget?.overs ?? m.oversLimit,
    bpo
  );

  const i1AllOut = Boolean(s?.innings1AllOut || rawI1Wkts >= rules.maxWickets);
  const i2AllOut = Boolean(s?.innings2AllOut || rawI2Wkts >= rules.maxWickets);

  const isDlsRevised = Boolean(
    (s?.isDlsRevised || m.revisedTarget?.targetRuns) && m.revisedTarget?.targetRuns
  );

  // ICC DLS rule: Team 1 is credited with (revisedTarget - 1) runs over Team 2's revised overs quota
  const innings1Runs =
    isDlsRevised && m.revisedTarget?.targetRuns
      ? Math.max(0, m.revisedTarget.targetRuns - 1)
      : rawI1Runs;
  const innings2Runs = rawI2Runs;

  const innings1EffectiveBalls =
    isDlsRevised && m.revisedTarget?.overs
      ? parseCricketOversToLegalBalls(m.revisedTarget.overs, bpo)
      : i1AllOut
      ? i1QuotaBalls
      : rawI1Balls;
  const innings2EffectiveBalls = i2AllOut ? i2QuotaBalls : rawI2Balls;

  const matchEvents = rules.eventsByMatchId?.[m.id];
  const innings1BowlerWickets = extractBowlerWickets(
    card1,
    s?.innings1BowlerWickets,
    rawI1Wkts,
    matchEvents,
    1
  );
  const innings2BowlerWickets = extractBowlerWickets(
    card2,
    s?.innings2BowlerWickets,
    rawI2Wkts,
    matchEvents,
    2
  );

  return {
    id: m.id,
    teamAId: m.teamAId,
    teamBId: m.teamBId,
    bpo,
    sortKeyTime,
    outcome,
    winnerTeamId,
    loserTeamId,
    isSuperOver: Boolean(s?.hasSuperOver),
    innings1TeamId,
    innings2TeamId,
    innings1Runs,
    innings2Runs,
    innings1ActualBalls: rawI1Balls,
    innings2ActualBalls: rawI2Balls,
    innings1EffectiveBalls,
    innings2EffectiveBalls,
    innings1BowlerWickets,
    innings2BowlerWickets,
  };
}

function compareByPointsThenNrr(a: TeamAccumulator, b: TeamAccumulator): number {
  if (b.points !== a.points) return b.points - a.points;

  const nrrDiff = b.nrrRaw - a.nrrRaw;
  if (Math.abs(nrrDiff) > EPSILON) return nrrDiff;

  // Stable final display ordering only when both Points and NRR are genuinely tied
  return a.teamId.localeCompare(b.teamId);
}

function arePointsAndNrrTied(a: PointsRow, b: PointsRow): boolean {
  if (a.points !== b.points) return false;
  return Math.abs(a.nrrRaw - b.nrrRaw) <= EPSILON;
}

export function computeTournamentStandings(
  teams: TeamDoc[],
  matches: MatchDoc[],
  options: StandingsRulesOptions = {}
): StandingsComputationResult {
  const bpoDefault = Math.max(1, options.ballsPerOver || 6);
  const winPoints = options.winPoints ?? 2;
  const tiePoints = options.tiePoints ?? 1;
  const noResultPoints = options.noResultPoints ?? 1;
  const abandonedPoints = options.abandonedPoints ?? noResultPoints;
  const maxWickets = options.maxWickets ?? 10;
  const includePlayoffs = Boolean(options.includePlayoffs);

  // 1. Canonicalize & deduplicate teams by ID so output never depends on input array order
  const canonicalTeams = new Map<string, TeamDoc>();
  for (const t of teams) {
    if (!t?.id || canonicalTeams.has(t.id)) continue;
    canonicalTeams.set(t.id, t);
  }
  const orderedTeams = Array.from(canonicalTeams.values()).sort((a, b) =>
    a.id.localeCompare(b.id)
  );

  const accMap = new Map<string, TeamAccumulator>();
  for (const t of orderedTeams) {
    const adj = options.pointAdjustments?.[t.id] || 0;
    accMap.set(t.id, {
      rank: 1,
      isSharedRank: false,
      teamId: t.id,
      teamName: t.name,
      shortCode: t.shortCode,
      played: 0,
      won: 0,
      lost: 0,
      tied: 0,
      nr: 0,
      points: adj,
      runsFor: 0,
      ballsFor: 0,
      oversFor: 0,
      runsAgainst: 0,
      ballsAgainst: 0,
      oversAgainst: 0,
      nrr: 0,
      nrrRaw: 0,
      headToHeadWins: 0,
      headToHeadPoints: 0,
      wicketsTaken: 0,
      ballsBowled: 0,
      bowlingStrikeRate: null,
      bowlingStrikeRateRaw: null,
      tieBreakCriterion: '',
      tieBreakReason: '',
      tieBreakDetailText: '',
      tieBreakSteps: [],
      form: [],
      nrrGroupBucket: '',
      decidedByCriterion: '',
      decidedByDetail: '',
      h2hContextNote: '',
    });
  }

  // 2. Deduplicate matches by ID, validate teams, filter eligible league matches, sort chronologically
  const uniqueMatches = new Map<string, MatchDoc>();
  for (const m of matches) {
    if (!m?.id || uniqueMatches.has(m.id)) continue;
    uniqueMatches.set(m.id, m);
  }

  const eligibleOutcomes: NormalizedMatchOutcome[] = [];
  let excludedMatchesCount = 0;

  for (const m of uniqueMatches.values()) {
    const bothInScope = accMap.has(m.teamAId) && accMap.has(m.teamBId) && m.teamAId !== m.teamBId;
    if (!bothInScope) {
      excludedMatchesCount += 1;
      continue;
    }
    const normalized = resolveNormalizedMatch(m, {
      ballsPerOver: bpoDefault,
      maxWickets,
      includePlayoffs,
      eventsByMatchId: options.eventsByMatchId,
    });
    if (!normalized) {
      excludedMatchesCount += 1;
      continue;
    }
    eligibleOutcomes.push(normalized);
  }

  // Deterministic chronological ordering for Recent Form & processing
  eligibleOutcomes.sort((a, b) => {
    if (a.sortKeyTime !== b.sortKeyTime) return a.sortKeyTime - b.sortKeyTime;
    return a.id.localeCompare(b.id);
  });

  // 3. Accumulate match points, aggregate runs/effective legal balls, bowler wickets/balls, and chronological Form
  for (const m of eligibleOutcomes) {
    const rowA = accMap.get(m.teamAId)!;
    const rowB = accMap.get(m.teamBId)!;

    rowA.played += 1;
    rowB.played += 1;

    if (m.outcome === 'nr') {
      rowA.nr += 1;
      rowB.nr += 1;
      rowA.points += abandonedPoints;
      rowB.points += abandonedPoints;
      rowA.form.push('N');
      rowB.form.push('N');
      continue;
    }

    if (m.outcome === 'tie') {
      rowA.tied += 1;
      rowB.tied += 1;
      rowA.points += tiePoints;
      rowB.points += tiePoints;
      rowA.form.push('T');
      rowB.form.push('T');
    } else if (m.winnerTeamId === m.teamAId) {
      rowA.won += 1;
      rowA.points += winPoints;
      rowA.form.push('W');
      rowB.lost += 1;
      rowB.form.push('L');
    } else {
      rowB.won += 1;
      rowB.points += winPoints;
      rowB.form.push('W');
      rowA.lost += 1;
      rowA.form.push('L');
    }

    // Super Over runs/balls/wickets are strictly excluded from NRR & Bowling SR;
    // Regulation innings (1 & 2) contribute to NRR & Bowling SR even when decided by a Super Over.
    if (
      m.innings1TeamId &&
      m.innings2TeamId &&
      accMap.has(m.innings1TeamId) &&
      accMap.has(m.innings2TeamId) &&
      m.innings1EffectiveBalls > 0 &&
      m.innings2EffectiveBalls > 0
    ) {
      const i1Row = accMap.get(m.innings1TeamId)!;
      const i2Row = accMap.get(m.innings2TeamId)!;

      i1Row.runsFor += m.innings1Runs;
      i1Row.ballsFor += m.innings1EffectiveBalls;
      i1Row.oversFor = Number((i1Row.ballsFor / bpoDefault).toFixed(4));
      i1Row.runsAgainst += m.innings2Runs;
      i1Row.ballsAgainst += m.innings2EffectiveBalls;
      i1Row.oversAgainst = Number((i1Row.ballsAgainst / bpoDefault).toFixed(4));
      i1Row.wicketsTaken += m.innings2BowlerWickets;
      i1Row.ballsBowled += m.innings2ActualBalls;

      i2Row.runsFor += m.innings2Runs;
      i2Row.ballsFor += m.innings2EffectiveBalls;
      i2Row.oversFor = Number((i2Row.ballsFor / bpoDefault).toFixed(4));
      i2Row.runsAgainst += m.innings1Runs;
      i2Row.ballsAgainst += m.innings1EffectiveBalls;
      i2Row.oversAgainst = Number((i2Row.ballsAgainst / bpoDefault).toFixed(4));
      i2Row.wicketsTaken += m.innings1BowlerWickets;
      i2Row.ballsBowled += m.innings1ActualBalls;
    }
  }

  for (const r of accMap.values()) {
    const forRate = r.ballsFor > 0 ? (bpoDefault * r.runsFor) / r.ballsFor : 0;
    const againstRate = r.ballsAgainst > 0 ? (bpoDefault * r.runsAgainst) / r.ballsAgainst : 0;
    const nrrRaw = Math.abs(forRate - againstRate) < EPSILON ? 0 : forRate - againstRate;
    r.nrrRaw = nrrRaw;
    r.nrr = normalizeNrrDisplay(nrrRaw);
    r.bowlingStrikeRateRaw = r.wicketsTaken > 0 ? r.ballsBowled / r.wicketsTaken : null;
    r.bowlingStrikeRate =
      r.bowlingStrikeRateRaw !== null ? Number(r.bowlingStrikeRateRaw.toFixed(2)) : null;
    r.form = r.form.slice(-5);
  }

  // 4. Deterministic ranking:
  //    Points (desc) -> Aggregate NRR (desc, full precision) -> Shared Sporting Rank (=Pos if both tied)
  const finalSorted = Array.from(accMap.values()).sort(compareByPointsThenNrr);

  // 5. Assign sporting ranks (handling shared ranks cleanly) and compute per-team tie-break audit trail
  for (let i = 0; i < finalSorted.length; i++) {
    const curr = finalSorted[i];
    if (i === 0) {
      curr.rank = 1;
    } else {
      const prev = finalSorted[i - 1];
      if (arePointsAndNrrTied(prev, curr)) {
        curr.rank = prev.rank;
        prev.isSharedRank = true;
        curr.isSharedRank = true;
      } else {
        curr.rank = i + 1;
      }
    }
  }

  for (let i = 0; i < finalSorted.length; i++) {
    const r = finalSorted[i];
    const samePointsPeers = finalSorted.filter(
      (o, idx) => idx !== i && o.points === r.points && (o.played > 0 || r.played > 0)
    );

    const steps: TieBreakStepDetail[] = [];

    if (samePointsPeers.length === 0) {
      steps.push({
        criterion: 'Points',
        status: 'decided',
        summary: `Clear on ${r.points} points (no other team shares ${r.points} pts).`,
      });
      r.tieBreakCriterion = '';
      r.tieBreakReason = '';
      r.tieBreakDetailText = '';
      r.tieBreakSteps = steps;
      continue;
    }

    steps.push({
      criterion: 'Points',
      status: 'tied',
      summary: `Tied at ${r.points} pts with ${samePointsPeers.map((p) => p.teamName).join(', ')}.`,
    });

    const nrrStillTiedPeers = samePointsPeers.filter(
      (o) => Math.abs(o.nrrRaw - r.nrrRaw) <= EPSILON
    );
    const nrrStr = formatStandingsNrr(r.nrrRaw);

    if (nrrStillTiedPeers.length === 0) {
      steps.push({
        criterion: 'NRR',
        status: 'decided',
        summary: `Ranked solely by Net Run Rate (${nrrStr}; ${r.runsFor}/${r.ballsFor}b vs ${r.runsAgainst}/${r.ballsAgainst}b).`,
      });
      r.tieBreakCriterion = 'NRR';
      r.tieBreakReason = 'NRR';
      r.tieBreakDetailText = `NRR (${nrrStr})`;
      r.tieBreakSteps = steps;
      continue;
    }

    steps.push({
      criterion: 'NRR',
      status: 'tied',
      summary: `Also tied on Net Run Rate (${nrrStr}) with ${nrrStillTiedPeers.map((p) => p.teamName).join(', ')}.`,
    });

    steps.push({
      criterion: 'Shared',
      status: 'decided',
      summary: `Points and NRR are tied; sharing rank #${r.rank} with ${nrrStillTiedPeers.map((p) => p.teamName).join(', ')}.`,
    });
    r.tieBreakCriterion = 'Shared';
    r.tieBreakReason = 'Tied (Shared Rank)';
    r.tieBreakDetailText = `Shared #${r.rank} (Points & NRR tied)`;
    r.tieBreakSteps = steps;
  }

  const rows: PointsRow[] = finalSorted.map((acc) => {
    const {
      nrrGroupBucket: _ngb,
      decidedByCriterion: _dbc,
      decidedByDetail: _dbd,
      h2hContextNote: _hcn,
      ...row
    } = acc;
    return row;
  });

  return {
    rows,
    tiedGroups: [],
    eligibleMatchesCount: eligibleOutcomes.length,
    excludedMatchesCount,
    lastCalculatedAt: new Date().toISOString(),
    rulesApplied: [
      `Points: Win = ${winPoints} · Tie = ${tiePoints} · No Result / Abandoned = ${abandonedPoints} · Loss = 0`,
      'Ranking Priority: Total Points (desc) → Net Run Rate (desc) → Shared Rank (=Pos when both Points and NRR are tied)',
      'Net Run Rate: Aggregate legal-ball formula; all-out uses full allotted/DLS quota; DLS sets Team 1 runs to (Target − 1); Super Overs & NR excluded',
      'Bowling Strike Rate (informational): Legal balls bowled ÷ bowler-credited wickets (excludes run-outs & retired-out)',
    ],
  };
}
