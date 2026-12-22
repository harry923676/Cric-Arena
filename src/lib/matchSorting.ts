import type { MatchDoc } from '../types';

function getStatusRank(status: MatchDoc['status']): number {
  if (status === 'live') return 0;
  if (status === 'upcoming') return 1;
  return 2;
}

/**
 * Parses `scheduledAt` strings into a comparable local epoch timestamp.
 * Handles all common formats consistently across Chrome, Safari, and Firefox:
 *   - "2026-12-25 08:00" / "2026-12-25 8:00"
 *   - "2026-12-25T08:00" / "2026-12-25T8:00"
 *   - "2026-12-25 8:00 AM" / "2026-12-25 2:00 PM"
 *   - "2026-12-25" (treated as 00:00 local time)
 * Returns null for empty or unparseable values so TBD fixtures sort last.
 */
export function parseScheduledTimestamp(scheduledAt?: string): number | null {
  if (!scheduledAt) return null;
  const trimmed = scheduledAt.trim();
  if (!trimmed) return null;

  const explicit = trimmed.match(
    /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*(AM|PM))?)?$/i
  );
  if (explicit) {
    const year = Number(explicit[1]);
    const month = Number(explicit[2]) - 1;
    const day = Number(explicit[3]);
    let hour = explicit[4] !== undefined ? Number(explicit[4]) : 0;
    const minute = explicit[5] !== undefined ? Number(explicit[5]) : 0;
    const second = explicit[6] !== undefined ? Number(explicit[6]) : 0;
    const meridiem = explicit[7]?.toUpperCase();

    if (meridiem === 'PM' && hour < 12) hour += 12;
    if (meridiem === 'AM' && hour === 12) hour = 0;

    const dt = new Date(year, month, day, hour, minute, second, 0);
    return Number.isFinite(dt.getTime()) ? dt.getTime() : null;
  }

  const normalized = trimmed.replace(/^(\d{4}-\d{2}-\d{2})\s+(\d{1,2}:\d{2})/, '$1T$2').replace(/T(\d):/, 'T0$1:');
  const parsed = Date.parse(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Canonical fixture ordering:
 *   1. Live matches (soonest scheduled first)
 *   2. Upcoming matches (strict ascending date & clock time: e.g. 08:00 -> 11:00 -> 14:00)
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
