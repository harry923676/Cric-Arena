import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Info,
  Minus,
  Scale,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  formatBowlingStrikeRate,
  formatOvers,
  formatStandingsNrr,
} from '../lib/cricketEngine';
import { computeTournamentStandings } from '../lib/standingsEngine';
import { TeamBadge } from '../components/TeamBadge';
import type { PointsRow } from '../types';

function formatCriterionLabel(row: PointsRow): string {
  if (row.tieBreakDetailText) return row.tieBreakDetailText;
  if (row.tieBreakReason) return row.tieBreakReason;
  return '';
}

function getFormTokenClass(code: 'W' | 'L' | 'T' | 'N'): string {
  switch (code) {
    case 'W':
      return 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-400/12 dark:text-[#39FF88]';
    case 'L':
      return 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:border-rose-400/25 dark:bg-rose-400/10 dark:text-rose-300';
    case 'T':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:border-amber-400/25 dark:bg-amber-400/10 dark:text-amber-300';
    case 'N':
    default:
      return 'border-slate-400/30 bg-slate-500/10 text-slate-600 dark:border-white/15 dark:bg-white/5 dark:text-slate-300';
  }
}

export function PointsTableScreen() {
  const { tournaments, teams, matches, activeTournamentId, navigate } = useApp();
  const [selectedTourId, setSelectedTourId] = useState(
    activeTournamentId || tournaments[0]?.id || 'all'
  );
  const [inspectedRow, setInspectedRow] = useState<PointsRow | null>(null);
  const [showRulesPanel, setShowRulesPanel] = useState(false);

  const selectedTournament = useMemo(
    () => tournaments.find((x) => x.id === selectedTourId) || null,
    [tournaments, selectedTourId]
  );

  const filteredMatches = useMemo(() => {
    if (selectedTourId === 'all') return matches;
    return matches.filter((m) => m.tournamentId === selectedTourId);
  }, [matches, selectedTourId]);

  const scopedTeams = useMemo(() => {
    if (selectedTourId === 'all') return teams;
    if (!selectedTournament?.teamIds?.length) return teams;
    return teams.filter((tm) => selectedTournament.teamIds?.includes(tm.id));
  }, [teams, selectedTournament, selectedTourId]);

  const standings = useMemo(
    () =>
      computeTournamentStandings(scopedTeams, filteredMatches, {
        winPoints: selectedTournament?.pointsForWin,
        tiePoints: selectedTournament?.pointsForTie,
        noResultPoints: selectedTournament?.pointsForNoResult,
      }),
    [scopedTeams, filteredMatches, selectedTournament]
  );

  const { rows, eligibleMatchesCount, excludedMatchesCount, lastCalculatedAt, rulesApplied } =
    standings;

  useEffect(() => {
    if (!inspectedRow) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setInspectedRow(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inspectedRow]);

  const calculatedTimeLabel = useMemo(() => {
    const dt = new Date(lastCalculatedAt);
    if (Number.isNaN(dt.getTime())) return 'Just now';
    return dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }, [lastCalculatedAt]);

  return (
    <div className="space-y-6">
      {/* Header & Tournament Scope */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Points Table &amp; NRR</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Cric-Arena Ranking: Total Points (desc) · Net Run Rate (desc) · Shared Rank on equal NRR.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="text-right text-xs text-slate-500 dark:text-slate-400">
            <div>
              {eligibleMatchesCount} league match{eligibleMatchesCount === 1 ? '' : 'es'} counted
              {excludedMatchesCount > 0 ? ` · ${excludedMatchesCount} non-league/pending excluded` : ''}
            </div>
            <div className="font-mono text-[11px] opacity-80">
              Recalculated {calculatedTimeLabel}
            </div>
          </div>
          <select
            aria-label="Select tournament"
            value={selectedTourId}
            onChange={(e) => setSelectedTourId(e.target.value)}
            className="glass-input rounded-xl px-4 py-2 text-sm font-medium outline-none"
          >
            <option value="all">All Matches Combined</option>
            {tournaments.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Standings Table */}
      <div className="glass-panel overflow-hidden rounded-[22px]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-900/8 text-xs text-slate-600 dark:border-white/10 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3.5 font-medium">Pos</th>
                <th className="px-4 py-3.5 font-medium">Team</th>
                <th className="px-3 py-3.5 text-right font-medium" title="League Matches Played">
                  M
                </th>
                <th className="px-3 py-3.5 text-right font-medium" title="Wins (2 pts each)">
                  W
                </th>
                <th className="px-3 py-3.5 text-right font-medium" title="Losses (0 pts)">
                  L
                </th>
                <th className="px-3 py-3.5 text-right font-medium" title="Ties without Super Over winner (1 pt each)">
                  T
                </th>
                <th className="px-3 py-3.5 text-right font-medium" title="No Result / Abandoned (1 pt each)">
                  NR
                </th>
                <th
                  className="px-3 py-3.5 text-right font-medium"
                  title="Net Run Rate: (Runs For / Effective Overs Faced) − (Runs Against / Effective Overs Bowled)"
                >
                  <span className="inline-flex items-center justify-end gap-1">
                    NRR
                    <Info className="h-3.5 w-3.5 opacity-60" />
                  </span>
                </th>
                <th
                  className="hidden px-3 py-3.5 text-right font-medium md:table-cell"
                  title="Bowling Strike Rate (informational only): Legal balls bowled ÷ Bowler-credited wickets (excludes run-outs & retired-out)"
                >
                  <span className="inline-flex items-center justify-end gap-1">
                    Bowl SR
                    <Info className="h-3.5 w-3.5 opacity-60" />
                  </span>
                </th>
                <th className="px-4 py-3.5 text-right font-medium">Pts</th>
                <th className="px-5 py-3.5 text-right font-medium" title="Recent League Form (chronological, oldest → latest)">
                  Form
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/6 dark:divide-white/6">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-5 py-10 text-center text-sm text-slate-500">
                    No teams registered yet. Create teams and complete a match to populate Cric-Arena standings.
                  </td>
                </tr>
              ) : (
                rows.map((r) => {
                  const showDistinctShort =
                    Boolean(r.shortCode) &&
                    r.shortCode.trim().toLowerCase() !== r.teamName.trim().toLowerCase();
                  const tieSummary = formatCriterionLabel(r);
                  const nrrText = formatStandingsNrr(r.nrrRaw);
                  const nrrTone =
                    Math.abs(r.nrrRaw) < 0.0005
                      ? 'text-slate-600 dark:text-slate-300'
                      : r.nrrRaw > 0
                      ? 'text-emerald-700 dark:text-[#39FF88]'
                      : 'text-rose-600 dark:text-rose-400';

                  return (
                    <tr
                      key={r.teamId}
                      className="transition hover:bg-slate-900/3 dark:hover:bg-white/4"
                    >
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                        {r.isSharedRank ? `=${r.rank}` : r.rank}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <TeamBadge
                            team={teams.find((tm) => tm.id === r.teamId) || null}
                            teamId={r.teamId}
                            name={r.teamName}
                            shortCode={r.shortCode}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2">
                              <button
                                type="button"
                                onClick={() => navigate('teams')}
                                className="font-semibold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-[#39FF88]"
                              >
                                {r.teamName}
                              </button>
                              {showDistinctShort && (
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                  {r.shortCode}
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                              {tieSummary && (
                                <span className="text-[11px] font-medium text-blue-600 dark:text-[#38BDF8]">
                                  {tieSummary}
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => setInspectedRow(r)}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 underline decoration-slate-400/50 underline-offset-2 hover:text-blue-600 dark:text-slate-400 dark:hover:text-[#38BDF8]"
                              >
                                <HelpCircle className="h-3 w-3" />
                                Why this rank?
                              </button>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono tabular-nums">{r.played}</td>
                      <td className="px-3 py-3.5 text-right font-mono tabular-nums">{r.won}</td>
                      <td className="px-3 py-3.5 text-right font-mono tabular-nums">{r.lost}</td>
                      <td className="px-3 py-3.5 text-right font-mono tabular-nums">{r.tied}</td>
                      <td className="px-3 py-3.5 text-right font-mono tabular-nums">{r.nr}</td>
                      <td
                        className={`px-3 py-3.5 text-right font-mono font-semibold tabular-nums ${nrrTone}`}
                        title={`For: ${r.runsFor} runs in ${formatOvers(r.ballsFor)} ov (${r.ballsFor}b) | Against: ${r.runsAgainst} runs in ${formatOvers(r.ballsAgainst)} ov (${r.ballsAgainst}b)`}
                      >
                        {nrrText}
                      </td>
                      <td
                        className="hidden px-3 py-3.5 text-right font-mono text-xs tabular-nums text-slate-600 md:table-cell dark:text-slate-300"
                        title={`${r.ballsBowled} legal balls bowled ÷ ${r.wicketsTaken} bowler-credited wickets`}
                      >
                        {formatBowlingStrikeRate(r.bowlingStrikeRateRaw)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-base font-bold tabular-nums">
                        {r.points}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {r.form.length === 0 ? (
                          <span className="font-mono text-xs text-slate-400">—</span>
                        ) : (
                          <div className="inline-flex items-center justify-end gap-1">
                            {r.form.map((f, idx) => (
                              <span
                                key={`${r.teamId}-form-${idx}`}
                                className={`inline-flex h-5 w-5 items-center justify-center rounded border font-mono text-[11px] font-semibold ${getFormTokenClass(f)}`}
                                title={
                                  f === 'W'
                                    ? 'Win'
                                    : f === 'L'
                                    ? 'Loss'
                                    : f === 'T'
                                    ? 'Tie'
                                    : 'No Result'
                                }
                              >
                                {f}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Collapsible Rules Bar */}
        <div className="border-t border-slate-900/6 px-5 py-3 dark:border-white/8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Tie-breaker: Net Run Rate only (Shared Rank if Points &amp; NRR both tie) · All-out uses full quota · Super Overs &amp; NR excluded from NRR.
            </p>
            <button
              type="button"
              onClick={() => setShowRulesPanel((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-[#38BDF8]"
            >
              <Scale className="h-3.5 w-3.5" />
              {showRulesPanel ? 'Hide Rules' : 'Ranking & NRR Rules'}
              {showRulesPanel ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
          {showRulesPanel && (
            <ul className="mt-3 space-y-1.5 border-t border-slate-900/6 pt-3 text-xs text-slate-600 dark:border-white/8 dark:text-slate-300">
              {rulesApplied.map((rule, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-0.5 font-mono text-[11px] text-blue-600 dark:text-[#38BDF8]">
                    {idx + 1}.
                  </span>
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* "Why This Rank?" Explanation & Breakdown Modal */}
      {inspectedRow && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onClick={() => setInspectedRow(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="rank-modal-title"
            className="glass-modal max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-[24px] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-900/8 pb-4 dark:border-white/10">
              <div className="flex items-center gap-3">
                <TeamBadge
                  team={teams.find((tm) => tm.id === inspectedRow.teamId) || null}
                  teamId={inspectedRow.teamId}
                  name={inspectedRow.teamName}
                  shortCode={inspectedRow.shortCode}
                  size="md"
                />
                <div>
                  <h3
                    id="rank-modal-title"
                    className="font-display text-lg font-bold text-slate-900 dark:text-white"
                  >
                    #{inspectedRow.isSharedRank ? `=${inspectedRow.rank}` : inspectedRow.rank} ·{' '}
                    {inspectedRow.teamName}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {inspectedRow.points} Points · {inspectedRow.won}W – {inspectedRow.lost}L
                    {inspectedRow.tied > 0 ? ` – ${inspectedRow.tied}T` : ''}
                    {inspectedRow.nr > 0 ? ` – ${inspectedRow.nr}NR` : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close ranking details"
                onClick={() => setInspectedRow(null)}
                className="glass-control rounded-xl p-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              {/* Step-by-step tie-break evaluation */}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Ranking Decision Trail
                </h4>
                <div className="mt-2.5 space-y-2">
                  {inspectedRow.tieBreakSteps.map((step, idx) => (
                    <div
                      key={`${step.criterion}-${idx}`}
                      className="flex items-start gap-2.5 rounded-xl border border-slate-900/8 bg-white/50 px-3.5 py-2.5 text-xs dark:border-white/10 dark:bg-white/4"
                    >
                      {step.status === 'decided' ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-[#39FF88]" />
                      ) : step.status === 'unresolved' ? (
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
                      ) : (
                        <Minus className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      )}
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {step.criterion}:{' '}
                        </span>
                        <span className="text-slate-700 dark:text-slate-300">{step.summary}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Exact NRR & Bowling SR Audit Metrics */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-900/8 bg-white/50 p-3.5 text-xs dark:border-white/10 dark:bg-white/4">
                  <div className="font-semibold text-slate-900 dark:text-white">
                    Aggregate NRR Breakdown
                  </div>
                  <dl className="mt-2 space-y-1.5 text-slate-600 dark:text-slate-300">
                    <div className="flex justify-between">
                      <dt>Runs Scored / Effective Overs</dt>
                      <dd className="font-mono font-semibold tabular-nums">
                        {inspectedRow.runsFor} / {formatOvers(inspectedRow.ballsFor)} ({inspectedRow.ballsFor}b)
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Runs Conceded / Effective Overs</dt>
                      <dd className="font-mono font-semibold tabular-nums">
                        {inspectedRow.runsAgainst} / {formatOvers(inspectedRow.ballsAgainst)} ({inspectedRow.ballsAgainst}b)
                      </dd>
                    </div>
                    <div className="flex justify-between border-t border-slate-900/8 pt-1.5 dark:border-white/10">
                      <dt>Net Run Rate (displayed / exact)</dt>
                      <dd className="font-mono font-bold tabular-nums">
                        {formatStandingsNrr(inspectedRow.nrrRaw)} ({inspectedRow.nrrRaw.toFixed(6)})
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="rounded-xl border border-slate-900/8 bg-white/50 p-3.5 text-xs dark:border-white/10 dark:bg-white/4">
                  <div className="font-semibold text-slate-900 dark:text-white">
                    Bowling Strike Rate (Informational)
                  </div>
                  <dl className="mt-2 space-y-1.5 text-slate-600 dark:text-slate-300">
                    <div className="flex justify-between">
                      <dt>Legal Balls Bowled</dt>
                      <dd className="font-mono font-semibold tabular-nums">
                        {inspectedRow.ballsBowled} ({formatOvers(inspectedRow.ballsBowled)} ov)
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Bowler-Credited Wickets</dt>
                      <dd className="font-mono font-semibold tabular-nums">
                        {inspectedRow.wicketsTaken}
                      </dd>
                    </div>
                    <div className="flex justify-between border-t border-slate-900/8 pt-1.5 dark:border-white/10">
                      <dt>Bowling Strike Rate</dt>
                      <dd className="font-mono font-bold tabular-nums">
                        {formatBowlingStrikeRate(inspectedRow.bowlingStrikeRateRaw)}
                        {inspectedRow.bowlingStrikeRateRaw !== null
                          ? ` (${inspectedRow.bowlingStrikeRateRaw.toFixed(4)})`
                          : ''}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
