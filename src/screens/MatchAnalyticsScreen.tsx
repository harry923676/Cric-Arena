import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { FileText, Info, Trophy } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useMatchEvents } from '../hooks/useMatchEvents';
import { estimateWinProbability } from '../lib/cricketEngine';
import { resolveDisplayedPotm } from '../lib/playerOfMatch';
import { PitchMapSvg, WagonWheelSvg } from '../components/CricketCharts';
import { TeamBadge } from '../components/TeamBadge';

export function MatchAnalyticsScreen() {
  const { matches, teams, activeMatchId, navigate } = useApp();
  const match = useMemo(
    () => matches.find((m) => m.id === activeMatchId) || matches[0] || null,
    [matches, activeMatchId]
  );
  const { inn1, inn2 } = useMatchEvents(match);
  const [selectedInn, setSelectedInn] = useState<1 | 2>(1);

  if (!match) {
    return (
      <div className="glass-panel rounded-[22px] p-12 text-center">
        <p className="font-display text-lg font-bold">No match selected for analytics</p>
        <button type="button" onClick={() => navigate('live-matches')} className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white">
          Select a Match
        </button>
      </div>
    );
  }

  const official = match.officialScorecard && inn1.activeEvents.length === 0 ? match.officialScorecard : null;
  const potm = match.status === 'completed' ? resolveDisplayedPotm(match, [inn1, inn2]) : null;
  const activeOfficial = official ? (selectedInn === 1 ? official.innings1 : official.innings2) : null;
  const offBoundaryRuns = activeOfficial
    ? activeOfficial.batters.reduce((s, b) => s + b.fours * 4 + b.sixes * 6, 0)
    : 0;
  const offBoundaryPct =
    activeOfficial && activeOfficial.runs > 0
      ? Number(((offBoundaryRuns / activeOfficial.runs) * 100).toFixed(1))
      : 0;
  const offDots = activeOfficial ? activeOfficial.bowlers.reduce((s, bw) => s + bw.dots, 0) : 0;
  const offDotPct =
    activeOfficial && activeOfficial.legalBalls > 0
      ? Number(((offDots / activeOfficial.legalBalls) * 100).toFixed(1))
      : 0;

  const active = selectedInn === 1 ? inn1 : inn2;
  const maxOvers = Math.max(inn1.wormPoints.length, inn2.wormPoints.length, 2);
  const wormCombined = Array.from({ length: maxOvers }, (_, idx) => ({
    over: `Ov ${idx}`,
    inn1: inn1.wormPoints[idx]?.runs ?? null,
    inn2: inn2.wormPoints[idx]?.runs ?? null,
  }));

  const rrMaxOvers = Math.max(inn1.manhattanBars.length, inn2.manhattanBars.length, 1);
  const runRateComparison = Array.from({ length: rrMaxOvers }, (_, idx) => ({
    over: `Ov ${idx + 1}`,
    rr1: inn1.manhattanBars[idx]?.runRate ?? null,
    rr2: inn2.manhattanBars[idx]?.runRate ?? null,
  }));

  const winProb = estimateWinProbability({
    innings: inn2.activeEvents.length > 0 ? 2 : 1,
    runs: inn2.activeEvents.length > 0 ? inn2.runs : inn1.runs,
    wickets: inn2.activeEvents.length > 0 ? inn2.wickets : inn1.wickets,
    legalBalls: inn2.activeEvents.length > 0 ? inn2.legalBalls : inn1.legalBalls,
    oversLimit: match.revisedTarget?.overs || match.oversLimit,
    ballsPerOver: match.ballsPerOver || 6,
    target: inn2.activeEvents.length > 0 ? (match.revisedTarget?.targetRuns || inn1.runs + 1) : undefined,
  });

  const i1Team = official ? official.innings1.teamName : (match.summary?.innings1TeamId === match.teamBId ? match.teamBShort : match.teamAShort);
  const i2Team = official ? official.innings2.teamName : (i1Team === match.teamAShort ? match.teamBShort : match.teamAShort);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex items-center -space-x-2">
            <TeamBadge
              team={teams.find((t) => t.id === match.teamAId) || null}
              teamId={match.teamAId}
              name={match.teamAName}
              shortCode={match.teamAShort}
              size="md"
            />
            <TeamBadge
              team={teams.find((t) => t.id === match.teamBId) || null}
              teamId={match.teamBId}
              name={match.teamBName}
              shortCode={match.teamBShort}
              size="md"
            />
          </div>
          <div>
            <p className="text-xs font-semibold text-blue-600 dark:text-[#38BDF8]">Cric-Arena Match Analytics</p>
            <h1 className="mt-0.5 font-display text-2xl font-bold sm:text-3xl">{match.title}</h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="glass-segmented flex gap-1 rounded-xl p-1">
            {[1, 2].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setSelectedInn(n as 1 | 2)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  selectedInn === n ? 'glass-segmented-active text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Inn {n}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => navigate('scorecard', { matchId: match.id })}
            className="glass-control inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
          >
            <FileText className="h-3.5 w-3.5" /> Scorecard
          </button>
        </div>
      </div>

      {potm && (
        <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-amber-500/30 bg-amber-500/10 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-300">
              <Trophy className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                Man of the Match
              </p>
              <p className="font-display text-base font-bold text-slate-900 dark:text-white">
                {potm.name}
              </p>
            </div>
          </div>
          {potm.summary && (
            <span className="font-mono text-xs font-bold tabular-nums text-amber-800 dark:text-amber-200">
              {potm.summary}
            </span>
          )}
        </div>
      )}

      {/* Win Probability Indicator or Official Summary Banner */}
      {official ? (
        <div className="glass-panel rounded-[22px] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold">Official Match Summary</h2>
            <span className="text-xs font-semibold text-blue-600 dark:text-[#39FF88]">
              {match.resultText}
            </span>
          </div>
          <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-600 dark:text-slate-400">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              Innings efficiency metrics below are computed from the official scorecard. Over-by-over Worm, Manhattan, Wagon Wheel, and Pitch Map charts appear for matches logged ball-by-ball.
            </span>
          </p>
        </div>
      ) : (
        <div className="glass-panel rounded-[22px] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold">Probability-Based Win Estimate</h2>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">{winProb.label}</span>
          </div>
          <div className="mt-3 flex h-4 overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
            <div
              className="bg-blue-600 transition-all duration-300"
              style={{ width: `${inn2.activeEvents.length > 0 ? winProb.bowlingWinPct : winProb.battingWinPct}%` }}
            />
            <div
              className="bg-[#10B981] transition-all duration-300 dark:bg-[#39FF88]"
              style={{ width: `${inn2.activeEvents.length > 0 ? winProb.battingWinPct : winProb.bowlingWinPct}%` }}
            />
          </div>
          <div className="mt-2 flex justify-between font-mono text-xs font-bold tabular-nums">
            <span className="text-blue-600 dark:text-[#38BDF8]">
              {i1Team}: {inn2.activeEvents.length > 0 ? winProb.bowlingWinPct : winProb.battingWinPct}%
            </span>
            <span className="text-emerald-600 dark:text-[#39FF88]">
              {i2Team}: {inn2.activeEvents.length > 0 ? winProb.battingWinPct : winProb.bowlingWinPct}%
            </span>
          </div>
          <p className="mt-3 flex items-start gap-1.5 text-[11px] text-slate-600 dark:text-slate-400">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              Statistical estimate derived from current runs, wickets in hand, overs remaining, and required rate. Does not model pitch wear, weather, player form, or betting odds.
            </span>
          </p>
        </div>
      )}

      {/* Cric-Arena Key Efficiency & Phase Splits */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="glass-panel rounded-[20px] p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Run Rate (Inn {selectedInn})</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
            {(activeOfficial ? activeOfficial.runRate : active.runRate).toFixed(2)}
          </p>
        </div>
        <div className="glass-panel rounded-[20px] p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Boundary % of Runs</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-blue-600 dark:text-[#38BDF8]">
            {activeOfficial ? offBoundaryPct : active.boundaryPct}%
          </p>
        </div>
        <div className="glass-panel rounded-[20px] p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Dot Ball % (Legal)</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-600 dark:text-[#39FF88]">
            {activeOfficial ? offDotPct : active.dotPct}%
          </p>
        </div>
        <div className="glass-panel rounded-[20px] p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">{activeOfficial ? 'Final Total' : 'Projected Total'}</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
            {activeOfficial ? `${activeOfficial.runs}/${activeOfficial.wickets}` : active.projectedScore}
          </p>
        </div>
      </div>

      {active.phaseSplits.length > 0 && (
        <div className="glass-panel overflow-hidden rounded-[22px]">
          <div className="border-b border-slate-900/6 px-5 py-3.5 dark:border-white/8">
            <h2 className="font-display text-sm font-bold">Cric-Arena Phase Breakdown · Innings {selectedInn}</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-900/6 text-xs text-slate-500 dark:border-white/8">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Phase</th>
                  <th className="px-3 py-2.5 text-right font-medium">Overs</th>
                  <th className="px-3 py-2.5 text-right font-medium">Runs/Wkts</th>
                  <th className="px-3 py-2.5 text-right font-medium">Run Rate</th>
                  <th className="px-3 py-2.5 text-right font-medium">Boundaries</th>
                  <th className="px-5 py-2.5 text-right font-medium">Dots</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/6 dark:divide-white/6">
                {active.phaseSplits.map((ph) => (
                  <tr key={ph.label}>
                    <td className="px-5 py-3 font-semibold">
                      {ph.label}
                      <span className="ml-2 text-xs font-normal text-slate-500">{ph.oversRange}</span>
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums">{ph.oversFormatted}</td>
                    <td className="px-3 py-3 text-right font-mono font-bold tabular-nums">{ph.runs}/{ph.wickets}</td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums">{ph.runRate.toFixed(2)}</td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums">{ph.boundaries}</td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">{ph.dots}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Worm, Manhattan & Run Rate Comparison */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass-panel rounded-[22px] p-5">
          <h2 className="font-display text-sm font-bold">Worm Chart · Cumulative Runs</h2>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={wormCombined}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                <XAxis dataKey="over" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: 'rgba(15,26,46,0.9)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 12, color: '#fff' }} />
                <Line type="monotone" dataKey="inn1" name={i1Team || 'Inn 1'} stroke="#38BDF8" strokeWidth={2.5} dot={{ r: 3 }} connectNulls />
                <Line type="monotone" dataKey="inn2" name={i2Team || 'Inn 2'} stroke="#39FF88" strokeWidth={2.5} dot={{ r: 3 }} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel rounded-[22px] p-5">
          <h2 className="font-display text-sm font-bold">Manhattan Chart · Runs per Over (Inn {selectedInn})</h2>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={active.manhattanBars}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                <XAxis dataKey="over" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: 'rgba(15,26,46,0.9)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 12, color: '#fff' }} />
                <Bar dataKey="runs" name="Runs" fill="#2563EB" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="glass-panel rounded-[22px] p-5">
        <h2 className="font-display text-sm font-bold">Run Rate Comparison · Over by Over</h2>
        <div className="mt-4 h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={runRateComparison}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
              <XAxis dataKey="over" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: 'rgba(15,26,46,0.9)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 12, color: '#fff' }} />
              <Line type="monotone" dataKey="rr1" name={`${i1Team || 'Inn 1'} RR`} stroke="#2563EB" strokeWidth={2.5} dot={{ r: 3 }} connectNulls />
              <Line type="monotone" dataKey="rr2" name={`${i2Team || 'Inn 2'} RR`} stroke="#10B981" strokeWidth={2.5} dot={{ r: 3 }} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Wagon Wheel & Pitch Map */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass-panel rounded-[22px] p-5 text-center">
          <h2 className="text-left font-display text-sm font-bold">Wagon Wheel · Innings {selectedInn}</h2>
          <div className="mt-4">
            <WagonWheelSvg shots={active.shots} size={270} />
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Green: Sixes · Blue: Fours · Crimson: Wickets · White: Singles/Doubles
          </p>
        </div>

        <div className="glass-panel rounded-[22px] p-5 text-center">
          <h2 className="text-left font-display text-sm font-bold">Pitch Map · Delivery Lengths</h2>
          <div className="mt-4">
            <PitchMapSvg points={active.pitchPoints} />
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Green: Dots/Singles · Blue: Boundaries · Crimson: Wicket deliveries
          </p>
        </div>
      </div>
    </div>
  );
}
