import type { MatchDoc } from '../types';

function getStatusRank(status: MatchDoc['status']): number {
  if (status === 'live') return 0;
  if (status === 'upcoming') return 1;
  return 2;
}

/**
 * Parses `scheduledAt` strings such as "2026-12-25 08:30", "2026-12-25T08:30",
 * or "2026-12-25" into a comparable epoch millisecond timestamp.
 * Returns null for empty or unparseable values so TBD fixtures sort last.
 */
export function parseScheduledTimestamp(scheduledAt?: string): number | null {
  if (!scheduledAt) return null;
  const trimmed = scheduledAt.trim();
  if (!trimmed) return null;

  // Normalize "YYYY-MM-DD HH:mm(:ss)" to ISO "YYYY-MM-DDTHH:mm(:ss)" for Safari compatibility
  let normalized = trimmed.replace(/^(\d{4}-\d{2}-\d{2})\s+(\d{1,2}:\d{2})/, '$1T$2');
  // Pad single-digit hours like "2026-12-25T8:30" -> "2026-12-25T08:30"
  normalized = normalized.replace(/T(\d):/, 'T0$1:');
  // Treat date-only strings as start of day local time
  if (/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
    normalized = `${normalized}T00:00`;
  }

  const parsed = Date.parse(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Canonical match ordering:
 *   1. Live matches (soonest scheduled first)
 *   2. Upcoming matches (soonest scheduled first — next match is #1)
 *   3. Completed / Abandoned matches (most recently played first)
 * Missing or TBD dates always fall to the bottom of their status group.
 */
export function compareMatchesBySequence(a: MatchDoc, b: MatchDoc): number {
  const rankA = getStatusRank(a.status);
  const rankB = getStatusRank(b.status);
  if (rankA !== rankB) return rankA - rankB;

  const isFinished = rankA === 2;
  const tsA = parseScheduledTimestamp(a.scheduledAt);
  const tsB = parseScheduledTimestamp(b.scheduledAt);

  if (tsA !== null && tsB !== null && tsA !== tsB) {
    return isFinished ? tsB - tsA : tsA - tsB;
  }
  if (tsA === null && tsB !== null) return 1;
  if (tsB === null && tsA !== null) return -1;

  // Secondary text comparison if both have unparseable strings
  const rawA = (a.scheduledAt || '').trim();
  const rawB = (b.scheduledAt || '').trim();
  if (rawA && rawB && rawA !== rawB) {
    return isFinished ? rawB.localeCompare(rawA) : rawA.localeCompare(rawB);
  }
  if (!rawA && rawB) return 1;
  if (!rawB && rawA) return -1;

  return a.title.localeCompare(b.title) || a.id.localeCompare(b.id);
}

export function sortMatchesBySequence(matches: MatchDoc[]): MatchDoc[] {
  return [...matches].sort(compareMatchesBySequence);
}
