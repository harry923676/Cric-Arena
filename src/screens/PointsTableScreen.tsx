import { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { computePointsTable, formatNrr } from '../lib/cricketEngine';
import { TeamBadge } from '../components/TeamBadge';

export function PointsTableScreen() {
  const { tournaments, teams, matches, activeTournamentId, navigate } = useApp();
  const [selectedTourId, setSelectedTourId] = useState(activeTournamentId || tournaments[0]?.id || 'all');

  const filteredMatches = useMemo(() => {
    if (selectedTourId === 'all') return matches;
    return matches.filter((m) => m.tournamentId === selectedTourId);
  }, [matches, selectedTourId]);

  const scopedTeams = useMemo(() => {
    if (selectedTourId === 'all') return teams;
    const t = tournaments.find((x) => x.id === selectedTourId);
    if (!t?.teamIds?.length) return teams;
    return teams.filter((tm) => t.teamIds?.includes(tm.id));
  }, [teams, tournaments, selectedTourId]);

  const rows = useMemo(
    () => computePointsTable(scopedTeams, filteredMatches),
    [scopedTeams, filteredMatches]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Points Table &amp; NRR</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Strict Cric-Arena order: Points · Wins · Head-to-Head · Net Run Rate · Bowling Strike Rate.
          </p>
        </div>

        <select
          value={selectedTourId}
          onChange={(e) => setSelectedTourId(e.target.value)}
          className="glass-input rounded-xl px-4 py-2 text-sm outline-none"
        >
          <option value="all">All Matches Combined</option>
          {tournaments.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
      </div>

      <div className="glass-panel overflow-hidden rounded-[22px]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-900/8 text-xs text-slate-600 dark:border-white/10 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3.5 font-medium">Pos</th>
                <th className="px-4 py-3.5 font-medium">Team</th>
                <th className="px-3 py-3.5 text-right font-medium">M</th>
                <th className="px-3 py-3.5 text-right font-medium">W</th>
                <th className="px-3 py-3.5 text-right font-medium">L</th>
                <th className="px-3 py-3.5 text-right font-medium">T</th>
                <th className="px-3 py-3.5 text-right font-medium">NR</th>
                <th className="px-3 py-3.5 text-right font-medium">NRR</th>
                <th className="hidden px-3 py-3.5 text-right font-medium md:table-cell">Bowl SR</th>
                <th className="px-4 py-3.5 text-right font-medium">Pts</th>
                <th className="px-5 py-3.5 text-right font-medium">Form</th>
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
                rows.map((r, i) => (
                  <tr key={r.teamId} className="transition hover:bg-slate-900/3 dark:hover:bg-white/4">
                    <td className="px-5 py-3.5 font-mono text-xs tabular-nums text-slate-500">{i + 1}</td>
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
                            <span className="text-xs text-slate-500 dark:text-slate-400">{r.shortCode}</span>
                          </div>
                          {r.tieBreakReason && (
                            <p className="text-[11px] font-medium text-blue-600 dark:text-[#38BDF8]">
                              Tie-break: {r.tieBreakReason}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono tabular-nums">{r.played}</td>
                    <td className="px-3 py-3.5 text-right font-mono tabular-nums">{r.won}</td>
                    <td className="px-3 py-3.5 text-right font-mono tabular-nums">{r.lost}</td>
                    <td className="px-3 py-3.5 text-right font-mono tabular-nums">{r.tied}</td>
                    <td className="px-3 py-3.5 text-right font-mono tabular-nums">{r.nr}</td>
                    <td className={`px-3 py-3.5 text-right font-mono font-semibold tabular-nums ${r.nrr >= 0 ? 'text-emerald-600 dark:text-[#39FF88]' : 'text-rose-600 dark:text-rose-400'}`}>
                      {formatNrr(r.nrr)}
                    </td>
                    <td className="hidden px-3 py-3.5 text-right font-mono text-xs tabular-nums text-slate-600 md:table-cell dark:text-slate-300">
                      {r.bowlingStrikeRate !== null ? r.bowlingStrikeRate.toFixed(1) : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-base font-bold tabular-nums">{r.points}</td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs">
                      {r.form.length === 0 ? '—' : r.form.join(' ')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-slate-900/6 px-5 py-3 text-xs text-slate-600 dark:border-white/8 dark:text-slate-400">
          Cric-Arena Rules applied: Win = 2 pts · Tie / No Result = 1 pt · All-out innings use full allotted or DLS-revised overs quota · Abandoned matches and Super Overs are excluded from NRR.
        </div>
      </div>
    </div>
  );
}
