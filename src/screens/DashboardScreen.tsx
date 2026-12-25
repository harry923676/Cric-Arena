import { useMemo, useState } from 'react';
import {
  BarChart3,
  CalendarClock,
  Download,
  FileCheck2,
  Play,
  Plus,
  Trophy,
  Users,
  WifiOff,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MatchCard } from '../components/MatchCard';
import {
  DCPL_POSTER_URL,
  hasPendingDcplPostponement,
  hasPendingDcplScorecardSync,
  importDcpl2026Tournament,
  syncDcpl2026CompletedScorecards,
  syncDcpl2026PostponedMatches,
} from '../lib/importDcpl2026';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { sortMatchesBySequence } from '../lib/matchSorting';

export function DashboardScreen() {
  const {
    user,
    isAdmin,
    matches,
    teams,
    players,
    tournaments,
    follows,
    navigate,
    isOnline,
    pendingSyncCount,
    showToast,
    dcplImported,
  } = useApp();
  const [importing, setImporting] = useState(false);
  const [updatingSchedule, setUpdatingSchedule] = useState(false);
  const [syncingScorecards, setSyncingScorecards] = useState(false);

  const needsPostponeSync = dcplImported && hasPendingDcplPostponement(matches);
  const needsScorecardSync = dcplImported && hasPendingDcplScorecardSync(matches);

  const handleImportDcpl = async () => {
    if (!user) {
      navigate('login');
      return;
    }
    setImporting(true);
    try {
      const res = await importDcpl2026Tournament();
      showToast(res.message, res.imported ? 'success' : 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to import DCPL-2026 Season-4.', 'error');
    } finally {
      setImporting(false);
    }
  };

  const handleApplyPostponement = async () => {
    if (!user) {
      navigate('login');
      return;
    }
    setUpdatingSchedule(true);
    try {
      const res = await syncDcpl2026PostponedMatches();
      showToast(res.message, res.updated ? 'success' : 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update schedule.', 'error');
    } finally {
      setUpdatingSchedule(false);
    }
  };

  const handleSyncScorecards = async () => {
    if (!user) {
      navigate('login');
      return;
    }
    setSyncingScorecards(true);
    try {
      const res = await syncDcpl2026CompletedScorecards();
      showToast(res.message, res.updated ? 'success' : 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to sync scorecards.', 'error');
    } finally {
      setSyncingScorecards(false);
    }
  };

  const myMatches = useMemo(
    () => (user ? sortMatchesBySequence(matches.filter((m) => m.ownerId === user.uid || isAdmin)) : []),
    [user, matches, isAdmin]
  );
  const displayedMatches = useMemo(
    () => (myMatches.length > 0 ? myMatches : sortMatchesBySequence(matches)),
    [myMatches, matches]
  );
  const liveCount = matches.filter((m) => m.status === 'live').length;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-blue-600 dark:text-[#38BDF8]">Workspace</p>
          <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">
            {user ? `Welcome back, ${user.displayName?.split(' ')[0] || 'Scorer'}` : 'Match Centre Dashboard'}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Launch matches, track active tournaments, and sync offline deliveries seamlessly.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <PWAInstallButton />
          <button
            type="button"
            onClick={() => navigate(user ? 'create-match' : 'login')}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 dark:bg-[#39FF88] dark:text-[#070E1A]"
          >
            <Plus className="h-4 w-4" />
            New Match
          </button>
        </div>
      </div>

      {(!isOnline || pendingSyncCount > 0) && (
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-3 text-sm text-amber-800 dark:text-amber-300">
          <div className="flex items-center gap-2.5">
            <WifiOff className="h-4 w-4 shrink-0" />
            <span>
              {!isOnline
                ? 'You are offline. Scoring events save locally and sync when back online.'
                : `${pendingSyncCount} offline delivery waiting to sync.`}
            </span>
          </div>
        </div>
      )}

      {/* Quick KPI row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Live Matches', value: liveCount, action: () => navigate('live-matches') },
          { label: 'Teams', value: teams.length, action: () => navigate('teams') },
          { label: 'Tournaments', value: tournaments.length, action: () => navigate('tournaments') },
          { label: 'Following', value: follows.length, action: () => navigate('community') },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={item.action}
            className="glass-card rounded-[20px] p-5 text-left transition hover:-translate-y-0.5"
          >
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">{item.label}</p>
            <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
              {item.value}
            </p>
          </button>
        ))}
      </div>

      {/* Quick Action Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { title: 'Start Live Scoring', desc: 'T20, ODI, Test, T10 & custom rules', icon: Play, target: 'create-match' as const },
          { title: 'Manage Teams', desc: 'Rosters, logos, transfers & captains', icon: Users, target: 'teams' as const },
          { title: 'Run a Tournament', desc: 'Fixtures, points table & NRR', icon: Trophy, target: 'tournaments' as const },
          { title: 'View Analytics', desc: 'Worm, Manhattan, wagon & pitch map', icon: BarChart3, target: 'analytics' as const },
        ].map((a) => (
          <button
            key={a.title}
            type="button"
            onClick={() => navigate(a.target, { matchId: matches[0]?.id })}
            className="glass-card flex flex-col items-start rounded-[20px] p-5 text-left transition hover:-translate-y-0.5"
          >
            <a.icon className="h-5 w-5 text-blue-600 dark:text-[#39FF88]" />
            <p className="mt-3 font-display text-base font-bold text-slate-900 dark:text-white">{a.title}</p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{a.desc}</p>
          </button>
        ))}
      </div>

      {/* One-click completed PDF scorecards & player names sync */}
      {needsScorecardSync && (
        <div className="glass-panel flex flex-col items-start justify-between gap-4 rounded-[22px] border border-emerald-500/30 bg-emerald-500/10 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <FileCheck2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-[#39FF88]" />
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                Sync 10 Completed Scorecards &amp; Official Player Names
              </p>
              <p className="mt-0.5 text-xs text-slate-700 dark:text-slate-300">
                Loads official match results for 13, 19, 20 &amp; 25 Dec (m01, m04–m12), renames all 90 squad players, updates city to Hyderabad (Telangana), computes Player of the Match, and updates Cric-Arena Points Table &amp; Leaderboards.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={syncingScorecards || !isAdmin}
            onClick={handleSyncScorecards}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-500 disabled:opacity-50 dark:bg-[#39FF88] dark:text-[#070E1A]"
          >
            {syncingScorecards ? 'Syncing...' : isAdmin ? 'Sync 10 Scorecards' : 'Admin Only'}
          </button>
        </div>
      )}

      {/* One-click schedule postponement sync for already-imported accounts */}
      {needsPostponeSync && (
        <div className="glass-panel flex flex-col items-start justify-between gap-4 rounded-[22px] border border-amber-500/30 bg-amber-500/10 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <CalendarClock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-300" />
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                Schedule Update: 12 Dec Matches Postponed to 25 Dec 2026
              </p>
              <p className="mt-0.5 text-xs text-slate-700 dark:text-slate-300">
                Moves ASTRA vs AKASH (08:30), KUSHA vs VISHNU (11:00), and RUDRAM vs STAR (14:00) to 25 Dec with the same duties and updates the opening day to 13 Dec.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={updatingSchedule || !isAdmin}
            onClick={handleApplyPostponement}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-50"
          >
            {updatingSchedule ? 'Updating...' : isAdmin ? 'Apply 25 Dec Update' : 'Admin Only'}
          </button>
        </div>
      )}

      {/* DCPL-2026 Season-4 One-Click Importer */}
      {!dcplImported && (
        <div className="glass-panel flex flex-col gap-5 rounded-[22px] p-5 sm:flex-row sm:items-center sm:p-6">
          <img
            src={DCPL_POSTER_URL}
            alt="DCPL-2026 Season-4 schedule poster"
            className="h-32 w-24 shrink-0 rounded-2xl border border-slate-200/70 object-cover shadow-md dark:border-white/10"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-blue-600 dark:text-[#39FF88]">Official League Import · KV Ground</p>
            <h2 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
              Import DCPL-2026 Season-4
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Adds all 6 teams (KUSHA, ASTRA, AKASH, VISHNU, STAR, RUDRAM), 90 players including captains, and 19 scheduled Custom 15-over fixtures with umpiring, scoring, water, ground, and DLOMI sound duties directly to your account.
            </p>
          </div>
          <button
            type="button"
            disabled={importing}
            onClick={handleImportDcpl}
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-600 disabled:opacity-50 dark:bg-[#39FF88] dark:text-[#070E1A]"
          >
            <Download className="h-4 w-4" />
            {importing ? 'Importing...' : user ? 'Import DCPL-2026' : 'Sign In to Import'}
          </button>
        </div>
      )}

      {/* Your Scoring Matches */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold">
            {myMatches.length > 0 ? 'Your Matches' : 'Recent Matches'}
          </h2>
          <button
            type="button"
            onClick={() => navigate('live-matches')}
            className="text-xs font-semibold text-blue-600 hover:underline dark:text-[#38BDF8]"
          >
            View all
          </button>
        </div>
        {displayedMatches.length === 0 ? (
          <div className="glass-panel rounded-[22px] p-8 text-center text-sm text-slate-600 dark:text-slate-400">
            {dcplImported
              ? 'No matches match the current filter.'
              : 'No matches yet. Import DCPL-2026 Season-4 above or tap New Match.'}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {displayedMatches.slice(0, 6).map((m) => (
              <MatchCard
                key={m.id}
                match={m}
                canScore={Boolean(user && (m.ownerId === user.uid || isAdmin))}
                onOpenScorecard={(id) => navigate('scorecard', { matchId: id })}
                onOpenScoring={(id) => navigate('scoring', { matchId: id })}
                onOpenAnalytics={(id) => navigate('analytics', { matchId: id })}
              />
            ))}
          </div>
        )}
      </section>

      {/* Top Players Snapshot */}
      {players.length > 0 && (
        <section>
          <h2 className="mb-4 font-display text-xl font-bold">Featured Players</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {players.slice(0, 6).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => navigate('player-profile', { playerId: p.id })}
                className="glass-card flex items-center justify-between rounded-[20px] p-4 text-left transition hover:-translate-y-0.5"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900 dark:text-white">{p.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {p.teamName || 'Free Agent'} · {p.role}
                  </p>
                </div>
                <div className="text-right font-mono text-xs tabular-nums">
                  <p className="font-bold text-slate-900 dark:text-[#39FF88]">{p.runs || 0} R</p>
                  <p className="text-slate-500 dark:text-slate-400">{p.wickets || 0} W</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
