import type { ComputedInnings, MatchDoc, OfficialScorecard } from '../types';

export interface PotmCandidate {
  name: string;
  score: number;
  summary: string;
  batRuns: number;
  batBalls: number;
  batNotOut: boolean;
  wickets: number;
  runsConceded: number;
}

interface AggregatedEntry {
  name: string;
  score: number;
  hasBat: boolean;
  batRuns: number;
  batBalls: number;
  batNotOut: boolean;
  hasBowl: boolean;
  wickets: number;
  runsConceded: number;
}

function buildSummary(entry: AggregatedEntry): string {
  const parts: string[] = [];
  if (entry.hasBat && (entry.batRuns > 0 || entry.batBalls > 0)) {
    parts.push(`${entry.batRuns}${entry.batNotOut ? '*' : ''} (${entry.batBalls})`);
  }
  if (entry.hasBowl && (entry.wickets > 0 || entry.runsConceded > 0)) {
    parts.push(`${entry.wickets}/${entry.runsConceded}`);
  }
  return parts.join(' & ') || 'Match contribution';
}

function addBatterLine(
  map: Map<string, AggregatedEntry>,
  name: string,
  runs: number,
  balls: number,
  fours: number,
  sixes: number,
  isOut: boolean
) {
  const cleanName = name.trim();
  if (!cleanName) return;
  const key = cleanName.toLowerCase();
  const prev: AggregatedEntry = map.get(key) || {
    name: cleanName,
    score: 0,
    hasBat: false,
    batRuns: 0,
    batBalls: 0,
    batNotOut: false,
    hasBowl: false,
    wickets: 0,
    runsConceded: 0,
  };
  let pts = runs + fours * 1 + sixes * 2;
  if (runs >= 50) pts += 12;
  else if (runs >= 30) pts += 6;
  if (balls >= 10 && runs / balls >= 1.5) pts += 6;
  if (!isOut && runs >= 15) pts += 4;

  map.set(key, {
    ...prev,
    score: prev.score + pts,
    hasBat: true,
    batRuns: prev.batRuns + runs,
    batBalls: prev.batBalls + balls,
    batNotOut: prev.batNotOut || !isOut,
  });
}

function addBowlerLine(
  map: Map<string, AggregatedEntry>,
  name: string,
  wickets: number,
  runs: number,
  maidens: number,
  balls: number
) {
  const cleanName = name.trim();
  if (!cleanName) return;
  const key = cleanName.toLowerCase();
  const prev: AggregatedEntry = map.get(key) || {
    name: cleanName,
    score: 0,
    hasBat: false,
    batRuns: 0,
    batBalls: 0,
    batNotOut: false,
    hasBowl: false,
    wickets: 0,
    runsConceded: 0,
  };
  const overs = balls / 6;
  const econ = overs > 0 ? runs / overs : 99;
  let pts = wickets * 25 + maidens * 10;
  if (wickets >= 4) pts += 15;
  else if (wickets >= 3) pts += 8;
  if (balls >= 12 && econ <= 6.0) pts += 8;
  else if (balls >= 12 && econ <= 7.5) pts += 4;

  map.set(key, {
    ...prev,
    score: prev.score + pts,
    hasBowl: true,
    wickets: prev.wickets + wickets,
    runsConceded: prev.runsConceded + runs,
  });
}

function finalizeRanking(map: Map<string, AggregatedEntry>): PotmCandidate[] {
  return [...map.values()]
    .map((entry) => ({
      name: entry.name,
      score: Math.round(entry.score),
      summary: buildSummary(entry),
      batRuns: entry.batRuns,
      batBalls: entry.batBalls,
      batNotOut: entry.batNotOut,
      wickets: entry.wickets,
      runsConceded: entry.runsConceded,
    }))
    .sort((a, b) => b.score - a.score || b.batRuns - a.batRuns || b.wickets - a.wickets);
}

/**
 * Ranks all participating players from live computed innings stats.
 */
export function rankPotmFromLiveInnings(
  inningsList: Array<ComputedInnings | null | undefined>
): PotmCandidate[] {
  const map = new Map<string, AggregatedEntry>();
  for (const inn of inningsList) {
    if (!inn) continue;
    for (const b of inn.batters) {
      addBatterLine(map, b.name, b.runs, b.balls, b.fours, b.sixes, b.isOut);
    }
    for (const bw of inn.bowlers) {
      addBowlerLine(map, bw.name, bw.wickets, bw.runs, bw.maidens, bw.balls);
    }
  }
  return finalizeRanking(map);
}

/**
 * Ranks all participating players from an official scorecard.
 */
export function rankPotmFromOfficialScorecard(scorecard?: OfficialScorecard): PotmCandidate[] {
  if (!scorecard) return [];
  const map = new Map<string, AggregatedEntry>();
  for (const inn of [scorecard.innings1, scorecard.innings2]) {
    if (!inn) continue;
    for (const b of inn.batters) {
      addBatterLine(map, b.name, b.runs, b.balls, b.fours, b.sixes, b.isOut);
    }
    for (const bw of inn.bowlers) {
      addBowlerLine(map, bw.name, bw.wickets, bw.runs, bw.maidens, bw.balls);
    }
  }
  return finalizeRanking(map);
}

/**
 * Resolves the Man of the Match display name & optional stat line for a completed match.
 * Always honors the saved `match.playerOfMatch` when present; otherwise falls back to
 * the #1 ranked performer from official or live innings stats.
 */
export function resolveDisplayedPotm(
  match: MatchDoc,
  liveInnings?: Array<ComputedInnings | null | undefined>
): { name: string; summary: string } | null {
  const candidates = match.officialScorecard
    ? rankPotmFromOfficialScorecard(match.officialScorecard)
    : liveInnings
    ? rankPotmFromLiveInnings(liveInnings)
    : [];

  const saved = (match.playerOfMatch || '').trim();
  if (saved) {
    const matched = candidates.find((c) => c.name.toLowerCase() === saved.toLowerCase());
    return { name: saved, summary: matched?.summary || '' };
  }

  if (match.status === 'completed' && candidates[0]) {
    return { name: candidates[0].name, summary: candidates[0].summary };
  }

  return null;
}
