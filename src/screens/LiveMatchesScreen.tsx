import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MatchCard } from '../components/MatchCard';
import { sortMatchesBySequence } from '../lib/matchSorting';
import type { MatchDoc, MatchFormat } from '../types';

function computeMatchHint(m: MatchDoc, q: string): string | undefined {
  if (!q) return undefined;
  const teamHay = [m.teamAName, m.teamBName, m.teamAShort, m.teamBShort, m.title, m.venue, m.city]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  if (teamHay.includes(q)) return undefined;

  if (m.liveState) {
    for (const p of [m.liveState.striker, m.liveState.nonStriker, m.liveState.bowler]) {
      if (p && p.toLowerCase().includes(q)) return `Active on crease: ${p}`;
    }
  }
  const active = (m.activePlayers || []).find((p) => p.toLowerCase().includes(q));
  if (active) return `Playing in match: ${active}`;
  const xi = [...(m.playingXIA || []), ...(m.playingXIB || [])].find((p) => p.toLowerCase().includes(q));
  if (xi) return `In squad: ${xi}`;
  return undefined;
}

export function LiveMatchesScreen() {
  const { matches, user, isAdmin, navigate, dataLoading, setSpotlightOpen } = useApp();
  const [statusFilter, setStatusFilter] = useState<'all' | 'live' | 'upcoming' | 'completed'>('all');
  const [formatFilter, setFormatFilter] = useState<'all' | MatchFormat>('all');
  const [queryText, setQueryText] = useState('');

  const liveCount = useMemo(() => matches.filter((m) => m.status === 'live').length, [matches]);

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const matched = matches.filter((m) => {
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (formatFilter !== 'all' && m.format !== formatFilter) return false;
      if (q) {
        const hay = [
          m.title,
          m.teamAName,
          m.teamBName,
          m.teamAShort,
          m.teamBShort,
          m.venue,
          m.city,
          m.liveState?.striker,
          m.liveState?.nonStriker,
          m.liveState?.bowler,
          ...(m.activePlayers || []),
          ...(m.playingXIA || []),
          ...(m.playingXIB || []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return sortMatchesBySequence(matched).map((match) => ({ match, hint: computeMatchHint(match, q) }));
  }, [matches, statusFilter, formatFilter, queryText]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Live Match Finder</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {liveCount > 0 ? `${liveCount} live now · ` : ''}Search online by team name, venue, or any player currently batting or bowling.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSpotlightOpen(true)}
            className="glass-control hidden items-center gap-2 whitespace-nowrap shrink-0 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-700 sm:inline-flex dark:text-slate-200"
          >
            <Search className="h-4 w-4" />
            Spotlight
            <kbd className="rounded border border-slate-300/70 px-1 py-0.5 font-mono text-[10px] dark:border-white/15">
              ⌘K
            </kbd>
          </button>
          <button
            type="button"
            onClick={() => navigate(user ? 'create-match' : 'login')}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm dark:bg-[#39FF88] dark:text-[#070E1A]"
          >
            <Plus className="h-4 w-4" />
            Create Match
          </button>
        </div>
      </div>

      {/* macOS Frosted Glass Filter Bar */}
      <div className="glass-panel flex flex-col gap-3 rounded-2xl p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="glass-segmented flex flex-wrap items-center gap-1 rounded-xl p-1">
          {(['all', 'live', 'upcoming', 'completed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`whitespace-nowrap shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                statusFilter === tab
                  ? 'glass-segmented-active text-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {tab === 'live' && liveCount > 0 ? `Live (${liveCount})` : tab}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-72 sm:flex-initial">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Search team or active player..."
              className="glass-input w-full rounded-xl py-2 pr-3 pl-9 text-sm outline-none focus:border-blue-500"
            />
          </div>
          <select
            value={formatFilter}
            onChange={(e) => setFormatFilter(e.target.value as 'all' | MatchFormat)}
            className="glass-input rounded-xl px-3 py-2 text-sm outline-none"
          >
            <option value="all">All formats</option>
            <option value="T20">T20</option>
            <option value="ODI">ODI</option>
            <option value="Test">Test</option>
            <option value="T10">T10</option>
            <option value="Box Cricket">Box Cricket</option>
            <option value="Custom">Custom</option>
          </select>
        </div>
      </div>

      {dataLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="glass-card h-44 animate-pulse rounded-[20px]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-panel rounded-[22px] p-12 text-center">
          <p className="font-display text-lg font-bold">No matching fixtures found</p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Try searching another team, venue, or player currently playing, or create a new match.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map(({ match, hint }) => (
            <MatchCard
              key={match.id}
              match={match}
              matchHint={hint}
              canScore={Boolean(user && (match.ownerId === user.uid || isAdmin))}
              onOpenScorecard={(id) => navigate('scorecard', { matchId: id })}
              onOpenScoring={(id) => navigate('scoring', { matchId: id })}
              onOpenAnalytics={(id) => navigate('analytics', { matchId: id })}
            />
          ))}
        </div>
      )}
    </div>
  );
}
