import { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  ChevronRight,
  Moon,
  Play,
  Radio,
  Sun,
  Trophy,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ASSETS } from '../lib/assets';
import { SafeImage } from '../components/SafeImage';
import { MatchCard } from '../components/MatchCard';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { STICKER_CATALOG, StickerArtwork } from '../components/CricketStickers';
import { rankBatters, rankBowlers } from '../lib/cricketEngine';
import { getLatestCompletedMatch, sortMatchesBySequence } from '../lib/matchSorting';
import type { MatchDoc } from '../types';

function resolveBroadcastScore(
  match: MatchDoc,
  side: 'A' | 'B'
): { score: string; overs?: string; isBattingNow?: boolean } {
  const teamId = side === 'A' ? match.teamAId : match.teamBId;
  const teamShort = side === 'A' ? match.teamAShort : match.teamBShort;
  const s = match.summary;
  const isBattingNow =
    match.status === 'live' &&
    Boolean(s?.battingShort && teamShort && s.battingShort === teamShort);

  if (s?.innings1TeamId === teamId && s.innings1Score) {
    return { score: s.innings1Score, overs: s.innings1Overs, isBattingNow };
  }
  if (s?.innings2TeamId === teamId && s.innings2Score) {
    return { score: s.innings2Score, overs: s.innings2Overs, isBattingNow };
  }
  if (!s?.innings1TeamId && !s?.innings2TeamId) {
    if (side === 'A' && s?.innings1Score) {
      return { score: s.innings1Score, overs: s.innings1Overs, isBattingNow };
    }
    if (side === 'B' && s?.innings2Score) {
      return { score: s.innings2Score, overs: s.innings2Overs, isBattingNow };
    }
  }
  if (match.status === 'live' && s?.currentScore) {
    if (isBattingNow || (!s.battingShort && side === 'A' && !s.innings1Score)) {
      return { score: s.currentScore, overs: s.currentOvers, isBattingNow: true };
    }
  }
  return { score: '—', overs: undefined, isBattingNow };
}

export function LandingScreen() {
  const {
    user,
    matches,
    tournaments,
    players,
    navigate,
    resolvedTheme,
    updateSettings,
    isAdmin,
  } = useApp();

  const liveMatches = useMemo(
    () => sortMatchesBySequence(matches.filter((m) => m.status === 'live')),
    [matches]
  );

  const latestCompletedMatch = useMemo(() => getLatestCompletedMatch(matches), [matches]);

  const nextUpcomingMatch = useMemo(
    () => sortMatchesBySequence(matches.filter((m) => m.status === 'upcoming'))[0] || null,
    [matches]
  );

  const fallbackMatch = liveMatches.length === 0 ? latestCompletedMatch || nextUpcomingMatch : null;

  const orangeCap = useMemo(
    () => rankBatters(players, 'runs', false).slice(0, 4).map((m) => m.player),
    [players]
  );

  const purpleCap = useMemo(
    () => rankBowlers(players, 'wickets', false).slice(0, 4).map((m) => m.player),
    [players]
  );

  const recentMatches = sortMatchesBySequence(matches.filter((m) => m.status !== 'live')).slice(0, 6);

  return (
    <div className="min-h-screen text-[#0B1324] dark:text-[#F8FAFC]">
      {/* Hero Stadium Section */}
      <section className="relative overflow-hidden bg-[#070E1A] text-white">
        <div className="absolute inset-0">
          <SafeImage
            src={ASSETS.heroStadium}
            alt="Night cricket stadium under towering floodlights"
            className="h-full w-full object-cover opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070E1A] via-[#070E1A]/75 to-[#070E1A]/45" />
          {/* Subtle animated floodlight beams */}
          <div className="animate-ca-floodlight pointer-events-none absolute -top-24 left-[14%] h-[420px] w-44 rounded-full bg-sky-400/20 blur-3xl" />
          <div className="animate-ca-floodlight pointer-events-none absolute -top-24 right-[16%] h-[420px] w-44 rounded-full bg-[#39FF88]/15 blur-3xl" />
        </div>

        <div className="relative grid w-full items-stretch gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-10 lg:py-24">
          <div className="flex flex-col justify-center lg:col-span-7">
            <p className="text-sm font-semibold text-[#39FF88]">
              Live Cricket Scoring & Tournament Broadcast
            </p>
            <h1 className="mt-4 max-w-2xl font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Every delivery scored, charted, and felt live.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Run T20, ODI, Test, T10, and box cricket matches with an event-driven scoring console, offline sync, real-time wagon wheels, automated NRR tables, and animated match celebrations.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate(user ? 'create-match' : 'login')}
                className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-xl bg-[#39FF88] px-6 py-3 text-sm font-bold text-[#070E1A] transition hover:bg-[#2de377]"
              >
                <Play className="h-4 w-4 fill-current" />
                Start Scoring
              </button>
              <button
                type="button"
                onClick={() => navigate('live-matches')}
                className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                Explore Matches
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate(user ? 'tournaments' : 'login')}
                className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-xl border border-white/15 px-5 py-3 text-sm font-medium text-slate-200 transition hover:bg-white/10"
              >
                Create Tournament
              </button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-5 text-xs text-slate-400">
              <span>Event-driven audit ledger</span>
              <span aria-hidden="true">·</span>
              <span>Offline-first PWA</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => updateSettings({ themePreference: resolvedTheme === 'dark' ? 'light' : 'dark' })}
                className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white"
              >
                {resolvedTheme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                <span>Switch to {resolvedTheme === 'dark' ? 'light' : 'dark'} view</span>
              </button>
            </div>
          </div>

          {/* Interactive Scoreboard Spotlight Panel */}
          <div className="flex flex-col justify-center lg:col-span-5">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-3xl border border-white/15 bg-[#0F1A2E]/85 p-6 shadow-2xl backdrop-blur-xl"
            >
              {liveMatches.length > 0 ? (
                <>
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span className="font-semibold text-[#39FF88]">
                      {liveMatches.length > 1
                        ? `Live Broadcast · ${liveMatches.length} Matches`
                        : 'Live Broadcast'}
                    </span>
                    <span>
                      {liveMatches.length === 1
                        ? `${liveMatches[0].format} · ${liveMatches[0].oversLimit} ov`
                        : 'Active now'}
                    </span>
                  </div>

                  <div
                    className={
                      liveMatches.length > 1
                        ? 'mt-4 max-h-[430px] divide-y divide-white/10 overflow-y-auto pr-1'
                        : 'mt-5'
                    }
                  >
                    {liveMatches.map((liveMatch) => {
                      const scoreA = resolveBroadcastScore(liveMatch, 'A');
                      const scoreB = resolveBroadcastScore(liveMatch, 'B');
                      const liveCrease = liveMatch.liveState?.striker
                        ? `${liveMatch.liveState.striker}${
                            liveMatch.liveState.nonStriker ? ` & ${liveMatch.liveState.nonStriker}` : ''
                          }${liveMatch.liveState.bowler ? ` · b ${liveMatch.liveState.bowler}` : ''}`
                        : '';
                      const statusLine =
                        liveMatch.resultText ||
                        liveCrease ||
                        (liveMatch.summary?.target
                          ? `Target ${liveMatch.summary.target} · ${liveMatch.venue || 'Live Arena'}`
                          : liveMatch.venue || 'Open match centre for live updates.');

                      return (
                        <div
                          key={liveMatch.id}
                          className={liveMatches.length > 1 ? 'py-4 first:pt-0 last:pb-0' : ''}
                        >
                          {liveMatches.length > 1 && (
                            <div className="mb-3 flex items-center justify-between gap-2 text-xs text-slate-400">
                              <span className="truncate font-medium text-slate-300">
                                {liveMatch.roundLabel || liveMatch.title}
                              </span>
                              <span className="shrink-0">
                                {liveMatch.format} · {liveMatch.oversLimit} ov
                              </span>
                            </div>
                          )}

                          <div className="space-y-3.5">
                            <div className="flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <p className="truncate font-display text-lg font-bold">
                                  {liveMatch.teamAName}
                                </p>
                                <p className="text-xs text-slate-400">{liveMatch.teamAShort}</p>
                              </div>
                              <p
                                className={`shrink-0 font-mono text-2xl font-bold tabular-nums ${
                                  scoreA.isBattingNow ? 'text-[#39FF88]' : 'text-white'
                                }`}
                              >
                                {scoreA.score}
                                {scoreA.overs && (
                                  <span className="ml-2 text-xs font-normal text-slate-400">
                                    ({scoreA.overs})
                                  </span>
                                )}
                              </p>
                            </div>
                            <div className="h-px bg-white/10" />
                            <div className="flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <p className="truncate font-display text-lg font-bold">
                                  {liveMatch.teamBName}
                                </p>
                                <p className="text-xs text-slate-400">{liveMatch.teamBShort}</p>
                              </div>
                              <p
                                className={`shrink-0 font-mono text-2xl font-bold tabular-nums ${
                                  scoreB.isBattingNow || (!scoreA.isBattingNow && scoreB.score !== '—')
                                    ? 'text-[#39FF88]'
                                    : 'text-white'
                                }`}
                              >
                                {scoreB.score}
                                {scoreB.overs && (
                                  <span className="ml-2 text-xs font-normal text-slate-400">
                                    ({scoreB.overs})
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>

                          <p className="mt-4 truncate text-sm font-medium text-sky-300">
                            {statusLine}
                          </p>

                          <div className="mt-4 flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => navigate('scorecard', { matchId: liveMatch.id })}
                              className={`flex-1 whitespace-nowrap rounded-xl bg-blue-600 text-sm font-semibold text-white transition hover:bg-blue-700 ${
                                liveMatches.length > 1 ? 'py-2' : 'py-2.5'
                              }`}
                            >
                              Open Scorecard
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate('analytics', { matchId: liveMatch.id })}
                              className={`flex-1 whitespace-nowrap rounded-xl border border-white/15 bg-white/5 text-sm font-semibold text-white transition hover:bg-white/15 ${
                                liveMatches.length > 1 ? 'py-2' : 'py-2.5'
                              }`}
                            >
                              Match Analytics
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : fallbackMatch ? (
                <>
                  {(() => {
                    const scoreA = resolveBroadcastScore(fallbackMatch, 'A');
                    const scoreB = resolveBroadcastScore(fallbackMatch, 'B');
                    return (
                      <>
                        <div className="flex items-center justify-between text-xs text-slate-300">
                          <span className="font-semibold text-[#39FF88]">
                            {fallbackMatch.status === 'completed'
                              ? 'Latest Result'
                              : 'Featured Fixture'}
                          </span>
                          <span>
                            {fallbackMatch.format} · {fallbackMatch.oversLimit} ov
                          </span>
                        </div>

                        <div className="mt-5 space-y-4">
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate font-display text-lg font-bold">
                                {fallbackMatch.teamAName}
                              </p>
                              <p className="text-xs text-slate-400">{fallbackMatch.teamAShort}</p>
                            </div>
                            <p className="shrink-0 font-mono text-2xl font-bold tabular-nums text-white">
                              {scoreA.score}
                              {scoreA.overs && (
                                <span className="ml-2 text-xs font-normal text-slate-400">
                                  ({scoreA.overs})
                                </span>
                              )}
                            </p>
                          </div>
                          <div className="h-px bg-white/10" />
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate font-display text-lg font-bold">
                                {fallbackMatch.teamBName}
                              </p>
                              <p className="text-xs text-slate-400">{fallbackMatch.teamBShort}</p>
                            </div>
                            <p className="shrink-0 font-mono text-2xl font-bold tabular-nums text-[#39FF88]">
                              {scoreB.score}
                              {scoreB.overs && (
                                <span className="ml-2 text-xs font-normal text-slate-400">
                                  ({scoreB.overs})
                                </span>
                              )}
                            </p>
                          </div>
                        </div>

                        <p className="mt-5 text-sm font-medium text-sky-300">
                          {fallbackMatch.resultText ||
                            (fallbackMatch.scheduledAt
                              ? `${fallbackMatch.scheduledAt}${fallbackMatch.venue ? ` · ${fallbackMatch.venue}` : ''}`
                              : fallbackMatch.venue || 'Open match centre for live updates.')}
                        </p>

                        <div className="mt-5 flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => navigate('scorecard', { matchId: fallbackMatch.id })}
                            className="flex-1 whitespace-nowrap rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                          >
                            Open Scorecard
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate('analytics', { matchId: fallbackMatch.id })}
                            className="flex-1 whitespace-nowrap rounded-xl border border-white/15 bg-white/5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15"
                          >
                            Match Analytics
                          </button>
                        </div>
                      </>
                    );
                  })()}
                </>
              ) : (
                <div className="py-4 text-center">
                  {/* Animated cricket bat, ball & stumps SVG */}
                  <svg className="mx-auto h-28 w-28" viewBox="0 0 120 120" fill="none" aria-hidden="true">
                    <rect x="44" y="34" width="6" height="58" rx="2" fill="#E2E8F0" />
                    <rect x="57" y="34" width="6" height="58" rx="2" fill="#38BDF8" />
                    <rect x="70" y="34" width="6" height="58" rx="2" fill="#E2E8F0" />
                    <rect x="44" y="28" width="16" height="4" rx="2" fill="#39FF88" />
                    <rect x="61" y="28" width="15" height="4" rx="2" fill="#39FF88" />
                    <g className="animate-ca-float-slow">
                      <circle cx="94" cy="40" r="11" fill="#E11D48" stroke="#FFFFFF" strokeWidth="2" />
                      <path d="M86 33 L102 47" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="3 3" />
                    </g>
                    <rect x="18" y="42" width="12" height="44" rx="4" transform="rotate(-20 18 42)" fill="#F8FAFC" />
                    <rect x="16" y="22" width="6" height="22" rx="2" transform="rotate(-20 16 22)" fill="#2563EB" />
                  </svg>
                  <h2 className="mt-2 font-display text-xl font-bold">Ready for the first ball</h2>
                  <p className="mt-2 text-sm text-slate-300">
                    Sign in to create your first match, or load the sample Cric-Arena Premier Cup inside your dashboard to explore analytics immediately.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate(user ? 'dashboard' : 'login')}
                    className="mt-5 w-full rounded-xl bg-[#39FF88] py-2.5 text-sm font-bold text-[#070E1A]"
                  >
                    {user ? 'Go to Dashboard' : 'Sign in with Google'}
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </section>

      {/* Key Metrics Strip (derived from real DB counts) */}
      <section className="w-full px-4 pt-8 sm:px-6 lg:px-10">
        <div className="glass-panel grid grid-cols-2 divide-x divide-slate-900/6 overflow-hidden rounded-[22px] sm:grid-cols-4 dark:divide-white/8">
          {[
            { label: 'Active Matches', value: liveMatches.length, icon: Radio },
            { label: 'Tracked Fixtures', value: matches.length, icon: Zap },
            { label: 'Tournaments', value: tournaments.length, icon: Trophy },
            { label: 'Registered Players', value: players.length, icon: BarChart3 },
          ].map((stat) => (
            <div key={stat.label} className="px-6 py-6 text-center">
              <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 sm:text-3xl dark:text-white">
                {stat.value}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-400">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Matches Section */}
      <section className="w-full px-4 py-16 sm:px-6 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-blue-600 dark:text-[#38BDF8]">Match Centre</p>
            <h2 className="mt-1 font-display text-2xl font-bold sm:text-3xl">
              {liveMatches.length > 0 ? 'Live now & recent results' : 'Fixtures & match archive'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('live-matches')}
            className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:underline dark:text-[#39FF88]"
          >
            View all matches
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {matches.length === 0 ? (
          <div className="mt-8 glass-panel rounded-[22px] p-10 text-center">
            <p className="font-display text-lg font-semibold">No matches scheduled yet</p>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Sign in to create a T20, ODI, Test, T10, or box cricket match and start live ball-by-ball scoring.
            </p>
            <button
              type="button"
              onClick={() => navigate(user ? 'dashboard' : 'login')}
              className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
            >
              {user ? 'Open Dashboard' : 'Sign In to Begin'}
            </button>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[...liveMatches, ...recentMatches].slice(0, 6).map((m) => (
              <MatchCard
                key={m.id}
                match={m}
                canScore={Boolean(user && (m.ownerId === user.uid || isAdmin))}
                onOpenScorecard={(id) => navigate('scorecard', { matchId: id })}
                onOpenAnalytics={(id) => navigate('analytics', { matchId: id })}
                onOpenScoring={(id) => navigate('scoring', { matchId: id })}
              />
            ))}
          </div>
        )}
      </section>

      {/* Broadcast Features & Featured Player Split */}
      <section className="w-full px-4 py-8 sm:px-6 lg:px-10">
        <div className="glass-panel grid items-stretch gap-10 rounded-[28px] p-6 sm:p-10 lg:grid-cols-12">
          <div className="overflow-hidden rounded-3xl lg:col-span-5">
            <SafeImage
              src={ASSETS.playerPortrait}
              alt="Featured cricket batter under stadium floodlights"
              className="h-96 w-full object-cover object-top lg:h-full"
            />
          </div>

          <div className="flex flex-col justify-center lg:col-span-7">
            <p className="text-xs font-semibold text-emerald-600 dark:text-[#39FF88]">Cric-Arena Leaderboards &amp; Highlights</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-balance">
              Built for scorers, captains, and fans.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Every delivery powers live batting and bowling cards, partnership tracking, worm and Manhattan graphs, interactive wagon wheels, pitch maps, and strict Cric-Arena NRR tables automatically.
            </p>

            <div className="mt-8 grid gap-6 sm:grid-cols-2">
              <div className="glass-card rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">Orange Cap · Runs</h3>
                  <button
                    type="button"
                    onClick={() => navigate('leaderboard')}
                    className="text-xs font-semibold text-blue-600 dark:text-[#38BDF8]"
                  >
                    Full table
                  </button>
                </div>
                <div className="mt-4 divide-y divide-slate-900/6 dark:divide-white/10">
                  {orangeCap.length === 0 ? (
                    <p className="py-3 text-xs text-slate-500">Add players to track runs.</p>
                  ) : (
                    orangeCap.map((p, i) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => navigate('player-profile', { playerId: p.id })}
                        className="flex w-full items-center justify-between py-2.5 text-left text-sm transition hover:text-blue-600 dark:hover:text-[#39FF88]"
                      >
                        <span className="truncate">
                          <span className="mr-2 font-mono text-xs text-slate-400">{i + 1}</span>
                          {p.name}
                        </span>
                        <span className="font-mono font-bold tabular-nums">{p.runs || 0}</span>
                      </button>
                    ))
                  )}
                </div>
              </div>

              <div className="glass-card rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">Purple Cap · Wickets</h3>
                  <button
                    type="button"
                    onClick={() => navigate('leaderboard')}
                    className="text-xs font-semibold text-blue-600 dark:text-[#38BDF8]"
                  >
                    Full table
                  </button>
                </div>
                <div className="mt-4 divide-y divide-slate-200/70 dark:divide-white/10">
                  {purpleCap.length === 0 ? (
                    <p className="py-3 text-xs text-slate-500">Add players to track wickets.</p>
                  ) : (
                    purpleCap.map((p, i) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => navigate('player-profile', { playerId: p.id })}
                        className="flex w-full items-center justify-between py-2.5 text-left text-sm transition hover:text-blue-600 dark:hover:text-[#39FF88]"
                      >
                        <span className="truncate">
                          <span className="mr-2 font-mono text-xs text-slate-400">{i + 1}</span>
                          {p.name}
                        </span>
                        <span className="font-mono font-bold tabular-nums">{p.wickets || 0}</span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sticker Showcase Preview */}
      <section className="w-full px-4 py-16 sm:px-6 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-blue-600 dark:text-[#38BDF8]">Match Moments</p>
            <h2 className="mt-1 font-display text-2xl font-bold sm:text-3xl">
              Original animated celebration stickers
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('stickers')}
            className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:underline dark:text-[#39FF88]"
          >
            Explore all 13 stickers
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {STICKER_CATALOG.slice(0, 6).map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => navigate('stickers')}
              className={`flex flex-col items-center justify-center rounded-2xl bg-gradient-to-br ${s.bgClass} p-5 text-white transition hover:scale-[1.03]`}
            >
              <StickerArtwork stickerKey={s.key} size={56} />
              <span className="mt-2 font-display text-sm font-bold">{s.title}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Tournament Discovery + Gear Editorial Card */}
      <section className="grid w-full items-stretch gap-6 px-4 pb-16 sm:px-6 lg:grid-cols-2 lg:px-10">
        <div className="relative overflow-hidden rounded-3xl bg-[#0F1A2E] text-white">
          <SafeImage
            src={ASSETS.trophyGold}
            alt="Championship cricket trophy"
            className="h-full min-h-[280px] w-full object-cover opacity-60"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070E1A] via-[#070E1A]/50 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-7">
            <p className="text-xs font-semibold text-amber-400">Tournament Discovery</p>
            <h3 className="mt-1 font-display text-2xl font-bold">
              {tournaments[0]?.name || 'Launch your own league'}
            </h3>
            <p className="mt-2 text-sm text-slate-300">
              Auto-generate round-robin or knockout fixtures, track Cric-Arena Net Run Rate, and export winner certificates.
            </p>
            <button
              type="button"
              onClick={() => navigate('tournaments')}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#070E1A] hover:bg-slate-100"
            >
              Browse Tournaments
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl bg-[#0F1A2E] text-white">
          <SafeImage
            src={ASSETS.actionGear}
            alt="Crimson cricket ball, willow bat, and illuminated stumps"
            className="h-full min-h-[280px] w-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070E1A] via-[#070E1A]/55 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-7">
            <p className="text-xs font-semibold text-[#39FF88]">Installable Progressive Web App</p>
            <h3 className="mt-1 font-display text-2xl font-bold">Score offline from any ground</h3>
            <p className="mt-2 text-sm text-slate-300">
              Install Cric-Arena on Android, iOS, or desktop. Deliveries queue securely in IndexedDB and sync automatically when connectivity returns.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <PWAInstallButton
                label="Install Cric-Arena"
                className="inline-flex items-center gap-2 rounded-xl bg-[#39FF88] px-4 py-2 text-xs font-bold text-[#070E1A]"
              />
              <button
                type="button"
                onClick={() => navigate('settings')}
                className="rounded-xl border border-white/25 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
              >
                Accessibility & SFX Settings
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Clean Glass Footer */}
      <footer className="glass-topbar border-t border-b-0 pt-10 pb-24">
        <div className="flex w-full flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-10">
          <div>
            <p className="font-display text-lg font-extrabold text-slate-900 dark:text-white">Cric-Arena</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              © 2026 Cric-Arena · Independent live cricket scoring and tournament platform.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-600 dark:text-slate-400">
            <button type="button" onClick={() => navigate('dashboard')} className="hover:text-blue-600 dark:hover:text-white">Dashboard</button>
            <button type="button" onClick={() => navigate('teams')} className="hover:text-blue-600 dark:hover:text-white">Teams</button>
            <button type="button" onClick={() => navigate('points-table')} className="hover:text-blue-600 dark:hover:text-white">Points Table</button>
            <button type="button" onClick={() => navigate('community')} className="hover:text-blue-600 dark:hover:text-white">Community</button>
            <button type="button" onClick={() => navigate('settings')} className="hover:text-blue-600 dark:hover:text-white">Settings</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
