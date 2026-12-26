export type ScreenId =
  | 'landing'
  | 'login'
  | 'dashboard'
  | 'live-matches'
  | 'scoring'
  | 'scorecard'
  | 'analytics'
  | 'create-match'
  | 'teams'
  | 'player-profile'
  | 'tournaments'
  | 'points-table'
  | 'leaderboard'
  | 'community'
  | 'notifications'
  | 'stickers'
  | 'settings'
  | 'admin';

export type MatchFormat = 'T20' | 'ODI' | 'Test' | 'T10' | 'Box Cricket' | 'Custom';
export type TournamentStructure = 'Round-Robin' | 'Knockout' | 'League' | 'Custom';
export type ExtraType = 'none' | 'wide' | 'noball' | 'bye' | 'legbye' | 'penalty';
export type DismissalType =
  | ''
  | 'Bowled'
  | 'Caught'
  | 'LBW'
  | 'Run Out'
  | 'Stumped'
  | 'Hit Wicket'
  | 'Caught & Bowled'
  | 'Obstructing the Field'
  | 'Timed Out'
  | 'Retired Out'
  | 'Retired Hurt';

export type StickerKey =
  | 'FOUR'
  | 'SIX'
  | 'WICKET'
  | 'DOT_BALL'
  | 'HAT_TRICK'
  | 'HALF_CENTURY'
  | 'CENTURY'
  | 'MAIDEN_OVER'
  | 'FREE_HIT'
  | 'MATCH_WON'
  | 'PLAYER_OF_MATCH'
  | 'SUPER_OVER'
  | 'NEW_RECORD';

export type ThemePreference = 'system' | 'light' | 'dark';

export interface UserSettings {
  role: 'user' | 'scorer' | 'organizer' | 'admin';
  themePreference: ThemePreference;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  reducedMotion: boolean;
  lowEndMode: boolean;
  sfxVolume: number;
}

export interface TeamDoc {
  id: string;
  name: string;
  shortCode: string;
  city: string;
  primaryColor?: string;
  secondaryColor?: string;
  logoDataUrl?: string;
  captainName?: string;
  ownerId: string;
  isSeeded?: boolean;
  createdAt?: unknown;
}

export interface PlayerDoc {
  id: string;
  name: string;
  teamId: string;
  teamName?: string;
  jerseyNumber?: number;
  role: 'Batter' | 'Bowler' | 'All-Rounder' | 'Wicketkeeper';
  battingStyle?: string;
  bowlingStyle?: string;
  photoDataUrl?: string;
  isCaptain?: boolean;
  isKeeper?: boolean;
  ownerId: string;
  isSeeded?: boolean;
  matches?: number;
  inningsBatted?: number;
  notOuts?: number;
  runs?: number;
  ballsFaced?: number;
  fours?: number;
  sixes?: number;
  fifties?: number;
  hundreds?: number;
  highestScore?: number;
  wickets?: number;
  runsConceded?: number;
  ballsBowled?: number;
  bestBowlingWickets?: number;
  bestBowlingRuns?: number;
  catches?: number;
  createdAt?: unknown;
}

export interface TournamentDoc {
  id: string;
  name: string;
  format: MatchFormat;
  structure: TournamentStructure;
  status: 'upcoming' | 'live' | 'completed';
  city?: string;
  startDate?: string;
  endDate?: string;
  oversPerSide?: number;
  powerplayOvers?: number;
  maxOversPerBowler?: number;
  pointsForWin?: number;
  pointsForTie?: number;
  pointsForNoResult?: number;
  organizerId: string;
  teamIds?: string[];
  venues?: string[];
  umpires?: string[];
  description?: string;
  logoDataUrl?: string;
  isSeeded?: boolean;
  createdAt?: unknown;
}

export interface MatchSummary {
  innings1Score?: string;
  innings1Overs?: string;
  innings2Score?: string;
  innings2Overs?: string;
  currentScore?: string;
  currentOvers?: string;
  battingShort?: string;
  target?: number;
  innings1Runs?: number;
  innings1Balls?: number;
  innings1Wickets?: number;
  innings1BowlerWickets?: number;
  innings1OversQuota?: number;
  innings1AllOut?: boolean;
  innings2Runs?: number;
  innings2Balls?: number;
  innings2Wickets?: number;
  innings2BowlerWickets?: number;
  innings2OversQuota?: number;
  innings2AllOut?: boolean;
  innings1TeamId?: string;
  innings2TeamId?: string;
  isDlsRevised?: boolean;
  hasSuperOver?: boolean;
}

export interface MatchLiveState {
  striker: string;
  nonStriker: string;
  bowler: string;
  innings: number;
  runRate: number;
  requiredRunRate?: number;
  isFreeHit?: boolean;
}

export interface OfficialBatterRow {
  name: string;
  dismissal: string;
  isOut: boolean;
  isRetiredHurt?: boolean;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
}

export interface OfficialBowlerRow {
  name: string;
  overs: string;
  balls: number;
  maidens: number;
  runs: number;
  wickets: number;
  dots: number;
  fours: number;
  sixes: number;
  wides: number;
  noBalls: number;
  economy: number;
  average: number | null;
  bowlingStrikeRate: number | null;
}

export interface OfficialFoWRow {
  wicketNumber: number;
  score: number;
  overLabel: string;
  batterName: string;
}

export interface OfficialInningsCard {
  innings: 1 | 2;
  teamId: string;
  teamName: string;
  captainName: string;
  runs: number;
  wickets: number;
  legalBalls: number;
  oversFormatted: string;
  runRate: number;
  extras: {
    total: number;
    wides: number;
    noBalls: number;
    byes: number;
    legByes: number;
    penalties: number;
  };
  batters: OfficialBatterRow[];
  bowlers: OfficialBowlerRow[];
  fallOfWickets: OfficialFoWRow[];
  didNotBat: string[];
}

export interface OfficialScorecard {
  source: string;
  innings1: OfficialInningsCard;
  innings2: OfficialInningsCard;
}

export interface MatchDoc {
  id: string;
  title: string;
  tournamentId?: string;
  roundLabel?: string;
  format: MatchFormat;
  oversLimit: number;
  ballsPerOver?: number;
  powerplayOvers?: number;
  maxOversPerBowler?: number;
  status: 'upcoming' | 'live' | 'completed' | 'abandoned';
  teamAId: string;
  teamBId: string;
  teamAName?: string;
  teamBName?: string;
  teamAShort?: string;
  teamBShort?: string;
  venue?: string;
  city?: string;
  scheduledAt?: string;
  umpireName?: string;
  scorerName?: string;
  ownerId: string;
  scorerIds?: string[];
  tossWinnerId?: string;
  tossDecision?: 'bat' | 'bowl' | '';
  playingXIA?: string[];
  playingXIB?: string[];
  resultText?: string;
  winnerTeamId?: string;
  playerOfMatch?: string;
  revisedTarget?: {
    targetRuns: number;
    overs: number;
    reason: string;
  };
  summary?: MatchSummary;
  activePlayers?: string[];
  liveState?: MatchLiveState;
  officialScorecard?: OfficialScorecard;
  isSeeded?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BallEventDoc {
  id: string;
  sequence: number;
  innings: number;
  overNo?: number;
  ballInOver?: number;
  isLegal: boolean;
  isSuperOver?: boolean;
  isFreeHit?: boolean;
  isUndone?: boolean;
  strikerId?: string;
  strikerName: string;
  nonStrikerId?: string;
  nonStrikerName?: string;
  bowlerId?: string;
  bowlerName: string;
  runsBat: number;
  extraType: ExtraType;
  extraRuns: number;
  penaltyRuns?: number;
  wicketType?: DismissalType | string;
  dismissedPlayerId?: string;
  dismissedPlayerName?: string;
  fielderName?: string;
  nextBatterId?: string;
  nextBatterName?: string;
  shotAngle?: number;
  shotDistance?: number;
  pitchX?: number;
  pitchY?: number;
  commentary?: string;
  stickerKey?: StickerKey | '';
  recordedBy: string;
  createdAt?: unknown;
}

export interface PostDoc {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  postType: 'update' | 'match_result' | 'milestone' | 'tournament' | 'highlight';
  caption: string;
  matchId?: string;
  stickerKey?: StickerKey | '';
  likesCount: number;
  commentsCount: number;
  isSeeded?: boolean;
  createdAt?: unknown;
}

export interface CommentDoc {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  stickerKey?: string;
  createdAt?: unknown;
}

export interface NotificationDoc {
  id: string;
  recipientId: string;
  title: string;
  body: string;
  category: 'match' | 'wicket' | 'milestone' | 'tournament' | 'social' | 'system';
  isRead: boolean;
  linkScreen?: ScreenId | string;
  linkId?: string;
  createdAt?: unknown;
}

export interface ReportDoc {
  id: string;
  reporterId: string;
  targetType: 'post' | 'comment' | 'user' | 'match';
  targetId: string;
  reason: string;
  status: 'open' | 'resolved' | 'dismissed';
  moderatorNote?: string;
  createdAt?: unknown;
}

export interface FollowDoc {
  id: string;
  userId: string;
  targetType: 'player' | 'team' | 'tournament';
  targetId: string;
  targetName?: string;
  createdAt?: unknown;
}

export interface BatterLine {
  id: string;
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  isOut: boolean;
  isRetiredHurt?: boolean;
  dismissalText: string;
  isOnStrike?: boolean;
}

export interface BowlerLine {
  id: string;
  name: string;
  balls: number;
  overs: string;
  maidens: number;
  runs: number;
  wickets: number;
  economy: number;
  average: number | null;
  bowlingStrikeRate: number | null;
  wides: number;
  noBalls: number;
  dots: number;
}

export interface FallOfWicket {
  wicketNumber: number;
  score: number;
  overLabel: string;
  batterName: string;
  dismissal: string;
}

export interface PartnershipLine {
  wicketNumber: number;
  batterA: string;
  batterB: string;
  runs: number;
  balls: number;
}

export interface OverSummary {
  overNumber: number;
  bowlerName: string;
  runs: number;
  bowlerRuns: number;
  wickets: number;
  isMaiden: boolean;
  balls: Array<{
    label: string;
    runs: number;
    isWicket: boolean;
    isBoundary: boolean;
    isExtra: boolean;
    isLegal: boolean;
  }>;
}

export interface PhaseSplit {
  label: string;
  oversRange: string;
  runs: number;
  wickets: number;
  legalBalls: number;
  oversFormatted: string;
  runRate: number;
  boundaries: number;
  dots: number;
}

export interface ComputedInnings {
  innings: number;
  runs: number;
  wickets: number;
  legalBalls: number;
  oversFormatted: string;
  extras: {
    total: number;
    wides: number;
    noBalls: number;
    byes: number;
    legByes: number;
    penalties: number;
  };
  runRate: number;
  projectedScore: number;
  boundaryPct: number;
  dotPct: number;
  phaseSplits: PhaseSplit[];
  batters: BatterLine[];
  bowlers: BowlerLine[];
  fallOfWickets: FallOfWicket[];
  partnerships: PartnershipLine[];
  overs: OverSummary[];
  lastSixBalls: Array<{
    label: string;
    isWicket: boolean;
    isFour: boolean;
    isSix: boolean;
    isExtra: boolean;
    isDot: boolean;
  }>;
  currentStrikerName: string;
  currentStrikerId: string;
  currentNonStrikerName: string;
  currentNonStrikerId: string;
  currentBowlerName: string;
  currentBowlerId: string;
  isNextBallFreeHit: boolean;
  isSuperOver: boolean;
  wormPoints: Array<{ over: number; runs: number; wickets: number }>;
  manhattanBars: Array<{ over: string; runs: number; wickets: number; runRate: number }>;
  shots: Array<{ angle: number; distance: number; runs: number; batter: string; isWicket: boolean }>;
  pitchPoints: Array<{ x: number; y: number; runs: number; isWicket: boolean; bowler: string; label: string }>;
  activeEvents: BallEventDoc[];
}

export type TieBreakCriterion =
  | 'Points'
  | 'Wins'
  | 'H2H'
  | 'NRR'
  | 'Bowl SR'
  | 'Shared';

export interface TieBreakStepDetail {
  criterion: TieBreakCriterion;
  status: 'decided' | 'tied' | 'unresolved' | 'skipped';
  summary: string;
}

export interface H2HMiniRow {
  teamId: string;
  teamName: string;
  shortCode: string;
  played: number;
  won: number;
  lost: number;
  tied: number;
  nr: number;
  points: number;
  runsFor: number;
  ballsFor: number;
  runsAgainst: number;
  ballsAgainst: number;
  h2hNrr: number;
}

export interface TiedGroupSummary {
  groupKey: string;
  points: number;
  won: number;
  teamIds: string[];
  isScheduleComplete: boolean;
  h2hApplied: boolean;
  reason: string;
  pendingPairs: Array<{
    teamAId: string;
    teamBId: string;
    teamAName: string;
    teamBName: string;
  }>;
  miniTable: H2HMiniRow[];
}

export interface PointsRow {
  rank: number;
  isSharedRank: boolean;
  teamId: string;
  teamName: string;
  shortCode: string;
  played: number;
  won: number;
  lost: number;
  tied: number;
  nr: number;
  points: number;
  runsFor: number;
  ballsFor: number;
  oversFor: number;
  runsAgainst: number;
  ballsAgainst: number;
  oversAgainst: number;
  nrr: number;
  nrrRaw: number;
  headToHeadWins: number;
  headToHeadPoints: number;
  wicketsTaken: number;
  ballsBowled: number;
  bowlingStrikeRate: number | null;
  bowlingStrikeRateRaw: number | null;
  tieBreakCriterion: TieBreakCriterion | '';
  tieBreakReason: string;
  tieBreakDetailText: string;
  tieBreakSteps: TieBreakStepDetail[];
  form: Array<'W' | 'L' | 'T' | 'N'>;
}

export interface StandingsComputationResult {
  rows: PointsRow[];
  tiedGroups: TiedGroupSummary[];
  eligibleMatchesCount: number;
  excludedMatchesCount: number;
  lastCalculatedAt: string;
  rulesApplied: string[];
}
