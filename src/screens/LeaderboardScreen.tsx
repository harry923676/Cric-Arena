import { useMemo, useState } from 'react';
import { Award } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { rankBatters, rankBowlers, rankMvp, type PlayerIccMetrics } from '../lib/cricketEngine';
import { TeamBadge } from '../components/TeamBadge';

type BoardTab = 'orange' | 'purple' | 'bat-avg' | 'bat-sr' | 'bowl-econ' | 'bowl-avg' | 'best' | 'sixes' | 'mvp';

const TABS: Array<{ id: BoardTab; label: string }> = [
  { id: 'orange', label: 'Orange Cap' },
  { id: 'purple', label: 'Purple Cap' },
  { id: 'bat-avg', label: 'Bat Avg' },
  { id: 'bat-sr', label: 'Strike Rate' },
  { id: 'bowl-econ', label: 'Economy' },
  { id: 'bowl-avg', label: 'Bowl Avg' },
  { id: 'best', label: 'Best Figures' },
  { id: 'sixes', label: 'Sixes' },
  { id: 'mvp', label: 'Cric-Arena MVP' },
];

export function LeaderboardScreen() {
  const { players, teams, navigate } = useApp();
  const [tab, setTab] = useState<BoardTab>('orange');
  const [qualifiedOnly, setQualifiedOnly] = useState(true);

  const ranked = useMemo<PlayerIccMetrics[]>(() => {
    if (tab === 'orange') return rankBatters(players, 'runs', false);
    if (tab === 'bat-avg') return rankBatters(players, 'average', qualifiedOnly);
    if (tab === 'bat-sr') return rankBatters(players, 'strikeRate', qualifiedOnly);
    if (tab === 'sixes') return rankBatters(players, 'sixes', false);
    if (tab === 'purple') return rankBowlers(players, 'wickets', false);
    if (tab === 'bowl-econ') return rankBowlers(players, 'economy', qualifiedOnly);
    if (tab === 'bowl-avg') return rankBowlers(players, 'average', qualifiedOnly);
    if (tab === 'best') return rankBowlers(players, 'best', false);
    return rankMvp(players);
  }, [players, tab, qualifiedOnly]);

  const supportsQualification = tab === 'bat-avg' || tab === 'bat-sr' || tab === 'bowl-econ' || tab === 'bowl-avg';

  const qualHint =
    tab === 'bat-avg'
      ? 'Min 3 innings & 50 runs'
      : tab === 'bat-sr'
      ? 'Min 30 balls faced'
      : tab === 'bowl-econ'
      ? 'Min 4.0 overs bowled'
      : tab === 'bowl-avg'
      ? 'Min 3 wickets taken'
      : '';

  const metricLabel =
    tab === 'orange'
      ? 'Runs'
      : tab === 'purple'
      ? 'Wickets'
      : tab === 'bat-avg'
      ? 'Bat Avg'
      : tab === 'bat-sr'
      ? 'SR'
      : tab === 'bowl-econ'
      ? 'Econ'
      : tab === 'bowl-avg'
      ? 'Bowl Avg'
      : tab === 'best'
      ? 'Best'
      : tab === 'sixes'
      ? 'Sixes'
      : 'MVP Pts';

  const secondaryHeader =
    tab === 'purple' || tab === 'bowl-econ' || tab === 'bowl-avg' || tab === 'best'
      ? 'Ov · R · Econ'
      : 'Avg · SR';

  const formatPrimary = (m: PlayerIccMetrics) => {
    if (tab === 'orange') return String(m.player.runs || 0);
    if (tab === 'purple') return String(m.player.wickets || 0);
    if (tab === 'bat-avg') return m.battingAvg !== null ? m.battingAvg.toFixed(2) : 'NO';
    if (tab === 'bat-sr') return m.strikeRate.toFixed(1);
    if (tab === 'bowl-econ') return m.economy !== null ? m.economy.toFixed(2) : '—';
    if (tab === 'bowl-avg') return m.bowlingAvg !== null ? m.bowlingAvg.toFixed(2) : '—';
    if (tab === 'best') return m.bestBowlingLabel;
    if (tab === 'sixes') return String(m.player.sixes || 0);
    return m.mvpScore.toFixed(0);
  };

  const formatSecondary = (m: PlayerIccMetrics) => {
    if (tab === 'purple' || tab === 'bowl-econ' || tab === 'bowl-avg' || tab === 'best') {
      return `${m.oversBowledFormatted} · ${m.player.runsConceded || 0} · ${m.economy !== null ? m.economy.toFixed(2) : '—'}`;
    }
    return `${m.battingAvg !== null ? m.battingAvg.toFixed(1) : 'NO'} · ${m.strikeRate.toFixed(1)}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Cric-Arena Leaderboards</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Official tie-breakers across batting, bowling, best figures, and qualified efficiency boards.
          </p>
        </div>

        {supportsQualification && (
          <label className="glass-control inline-flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={qualifiedOnly}
              onChange={(e) => setQualifiedOnly(e.target.checked)}
              className="h-3.5 w-3.5 accent-blue-600 dark:accent-[#39FF88]"
            />
            <span>Qualified only ({qualHint})</span>
          </label>
        )}
      </div>

      <div className="glass-segmented flex flex-wrap gap-1 rounded-2xl p-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`whitespace-nowrap shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              tab === t.id
                ? 'glass-segmented-active text-slate-900 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="glass-panel overflow-hidden rounded-[22px]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-900/8 text-xs text-slate-600 dark:border-white/10 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3.5 font-medium">Rank</th>
                <th className="px-4 py-3.5 font-medium">Player</th>
                <th className="hidden px-3 py-3.5 text-right font-medium sm:table-cell">Mat</th>
                <th className="hidden px-3 py-3.5 text-right font-medium md:table-cell">{secondaryHeader}</th>
                <th className="px-5 py-3.5 text-right font-medium">{metricLabel}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/6 dark:divide-white/6">
              {ranked.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-sm text-slate-500">
                    {supportsQualification && qualifiedOnly
                      ? `No players meet the qualification threshold (${qualHint}) yet. Uncheck the toggle to view all players.`
                      : 'No player statistics recorded yet.'}
                  </td>
                </tr>
              ) : (
                ranked.map((m, idx) => (
                  <tr key={m.player.id} className="transition hover:bg-slate-900/3 dark:hover:bg-white/4">
                    <td className="px-5 py-3.5 font-mono text-xs tabular-nums">
                      {idx === 0 ? (
                        <span className="inline-flex items-center gap-1 font-bold text-amber-500">
                          <Award className="h-3.5 w-3.5" /> 1
                        </span>
                      ) : (
                        idx + 1
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <TeamBadge
                          team={teams.find((t) => t.id === m.player.teamId) || null}
                          teamId={m.player.teamId}
                          name={m.player.teamName}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => navigate('player-profile', { playerId: m.player.id })}
                            className="font-semibold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-[#39FF88]"
                          >
                            {m.player.name}
                          </button>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {m.player.teamName || 'Free Agent'} · {m.player.role}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="hidden px-3 py-3.5 text-right font-mono tabular-nums sm:table-cell">
                      {m.player.matches || 0}
                    </td>
                    <td className="hidden px-3 py-3.5 text-right font-mono text-xs tabular-nums text-slate-600 md:table-cell dark:text-slate-300">
                      {formatSecondary(m)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-base font-bold tabular-nums text-blue-600 dark:text-[#39FF88]">
                      {formatPrimary(m)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-slate-900/6 px-5 py-3 text-xs text-slate-600 dark:border-white/8 dark:text-slate-400">
          Tie-breakers: Runs → Avg → SR · Wickets → Bowl Avg → Econ → Bowl SR · Best Figures → Wickets desc, Runs asc · Batting Avg excludes Not Outs.
        </div>
      </div>
    </div>
  );
}
