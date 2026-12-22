import { ChevronRight, Trophy } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { MatchDoc } from '../types';
import { TeamBadge } from './TeamBadge';
import { resolveDisplayedPotm } from '../lib/playerOfMatch';

export function MatchCard({
  match,
  onOpenScorecard,
  onOpenScoring,
  onOpenAnalytics,
  canScore = false,
  matchHint,
}: {
  match: MatchDoc;
  onOpenScorecard: (id: string) => void;
  onOpenScoring?: (id: string) => void;
  onOpenAnalytics?: (id: string) => void;
  canScore?: boolean;
  matchHint?: string;
}) {
  const { teams } = useApp();
  const teamA = teams.find((t) => t.id === match.teamAId) || null;
  const teamB = teams.find((t) => t.id === match.teamBId) || null;
  const s = match.summary;
  const live = match.liveState;
  const potm = match.status === 'completed' ? resolveDisplayedPotm(match) : null;
  const statusLabel =
    match.status === 'live'
      ? 'Live'
      : match.status === 'completed'
      ? 'Result'
      : match.status === 'abandoned'
      ? 'No Result'
      : 'Upcoming';

  const statusColor =
    match.status === 'live'
      ? 'text-emerald-600 dark:text-[#39FF88]'
      : match.status === 'completed'
      ? 'text-blue-600 dark:text-[#38BDF8]'
      : 'text-slate-500 dark:text-slate-400';

  const creaseLine =
    match.status === 'live' && live?.striker
      ? `${live.striker}${live.nonStriker ? ` & ${live.nonStriker}` : ''}${live.bowler ? ` · b ${live.bowler}` : ''}`
      : '';

  return (
    <div className="glass-card group flex flex-col justify-between rounded-[20px] p-5 transition duration-200 hover:-translate-y-0.5">
      <div>
        <div className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex min-w-0 items-center gap-1.5 truncate">
            <span className={`font-semibold ${statusColor}`}>{statusLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{match.format}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{match.roundLabel || `${match.oversLimit} ov`}</span>
          </div>
          {match.status === 'live' && live?.isFreeHit && (
            <span className="font-mono text-[10px] font-bold text-amber-600 dark:text-amber-300">
              FREE HIT
            </span>
          )}
        </div>

        <div className="mt-4 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <TeamBadge
                team={teamA}
                teamId={match.teamAId}
                name={match.teamAName}
                shortCode={match.teamAShort}
                size="sm"
              />
              <span className="truncate font-semibold text-slate-900 dark:text-white">
                {match.teamAName || 'Team A'}
              </span>
            </div>
            <span className="font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-white">
              {s?.innings1TeamId === match.teamAId
                ? `${s.innings1Score || '0/0'} (${s.innings1Overs || '0.0'})`
                : s?.innings2TeamId === match.teamAId
                ? `${s.innings2Score || '0/0'} (${s.innings2Overs || '0.0'})`
                : match.status === 'upcoming'
                ? '—'
                : s?.currentScore || '—'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <TeamBadge
                team={teamB}
                teamId={match.teamBId}
                name={match.teamBName}
                shortCode={match.teamBShort}
                size="sm"
              />
              <span className="truncate font-semibold text-slate-900 dark:text-white">
                {match.teamBName || 'Team B'}
              </span>
            </div>
            <span className="font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-white">
              {s?.innings1TeamId === match.teamBId
                ? `${s.innings1Score || '0/0'} (${s.innings1Overs || '0.0'})`
                : s?.innings2TeamId === match.teamBId
                ? `${s.innings2Score || '0/0'} (${s.innings2Overs || '0.0'})`
                : '—'}
            </span>
          </div>
        </div>

        <p className="mt-3.5 line-clamp-1 text-xs font-medium text-slate-700 dark:text-slate-300">
          {match.resultText ||
            (match.status === 'live'
              ? creaseLine || (s?.target ? `Target ${s.target} · ${match.venue || 'Live Arena'}` : `${match.venue || 'Live Arena'} · In progress`)
              : `${match.scheduledAt ? `${match.scheduledAt} · ` : ''}${match.venue || 'Venue TBD'}${match.city ? ` · ${match.city}` : ''}`)}
        </p>

        {match.status === 'upcoming' && (match.umpireName || match.scorerName) && (
          <p className="mt-1 line-clamp-1 text-[11px] text-slate-500 dark:text-slate-400">
            {match.umpireName ? `Umpire & Scoring: ${match.umpireName}` : ''}
            {match.umpireName && match.scorerName ? ' · ' : ''}
            {match.scorerName || ''}
          </p>
        )}

        {potm && (
          <p className="mt-1.5 flex items-center gap-1.5 truncate text-[11px] font-semibold text-amber-700 dark:text-amber-300">
            <Trophy className="h-3.5 w-3.5 shrink-0 text-amber-500 dark:text-amber-400" />
            <span className="truncate">
              Man of the Match: <span className="text-slate-900 dark:text-white">{potm.name}</span>
            </span>
          </p>
        )}

        {matchHint && (
          <p className="mt-1 truncate text-[11px] font-semibold text-blue-700 dark:text-[#39FF88]">
            {matchHint}
          </p>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-900/8 pt-3 dark:border-white/10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onOpenScorecard(match.id)}
            className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-xs font-semibold text-blue-600 hover:underline dark:text-[#38BDF8]"
          >
            Scorecard
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          {onOpenAnalytics && (
            <button
              type="button"
              onClick={() => onOpenAnalytics(match.id)}
              className="whitespace-nowrap shrink-0 text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            >
              Analytics
            </button>
          )}
        </div>

        {canScore && onOpenScoring && match.status !== 'completed' && (
          <button
            type="button"
            onClick={() => onOpenScoring(match.id)}
            className="whitespace-nowrap shrink-0 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-600 dark:bg-[#39FF88] dark:text-[#070E1A] dark:hover:bg-[#2be676]"
          >
            Score Live
          </button>
        )}
      </div>
    </div>
  );
}
