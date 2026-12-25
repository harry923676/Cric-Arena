import { useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Award, Calendar, CalendarClock, Download, FileCheck2, Plus, Trophy } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { generateFixtures } from '../lib/cricketEngine';
import { downloadPosterPng } from '../lib/exportPoster';
import {
  DCPL_POSTER_URL,
  DCPL_TOURNAMENT_ID,
  hasPendingDcplPostponement,
  hasPendingDcplScorecardSync,
  importDcpl2026Tournament,
  syncDcpl2026CompletedScorecards,
  syncDcpl2026PostponedMatches,
} from '../lib/importDcpl2026';
import type { MatchFormat, TournamentStructure } from '../types';
import { TournamentBadge } from '../components/TeamBadge';

export function TournamentsScreen() {
  const { user, isAdmin, tournaments, teams, matches, navigate, showToast, dcplImported } = useApp();
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [format, setFormat] = useState<MatchFormat>('T20');
  const [structure, setStructure] = useState<TournamentStructure>('Round-Robin');
  const [city, setCity] = useState('');
  const [overs, setOvers] = useState(20);
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [venueText, setVenueText] = useState('');
  const [umpireText, setUmpireText] = useState('');
  const [creating, setCreating] = useState(false);
  const [importingDcpl, setImportingDcpl] = useState(false);
  const [updatingSchedule, setUpdatingSchedule] = useState(false);
  const [syncingScorecards, setSyncingScorecards] = useState(false);

  const needsPostponeSync = dcplImported && hasPendingDcplPostponement(matches);
  const needsScorecardSync = dcplImported && hasPendingDcplScorecardSync(matches);

  const handleImportDcpl = async () => {
    if (!user) return navigate('login');
    setImportingDcpl(true);
    try {
      const res = await importDcpl2026Tournament();
      showToast(res.message, res.imported ? 'success' : 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to import DCPL-2026 Season-4.', 'error');
    } finally {
      setImportingDcpl(false);
    }
  };

  const handleApplyPostponement = async () => {
    if (!user) return navigate('login');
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
    if (!user) return navigate('login');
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

  const toggleTeam = (id: string) => {
    setSelectedTeams((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return navigate('login');
    if (name.trim().length < 2) return;
    setCreating(true);
    const tid = `tour-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    try {
      await setDoc(doc(db, 'tournaments', tid), {
        name: name.trim().slice(0, 80),
        format,
        structure,
        status: 'live',
        city: city.trim().slice(0, 64),
        startDate: new Date().toISOString().slice(0, 10),
        endDate: '',
        oversPerSide: overs,
        powerplayOvers: Math.min(6, Math.floor(overs / 3)),
        maxOversPerBowler: Math.ceil(overs / 5),
        organizerId: user.uid,
        teamIds: selectedTeams.slice(0, 32),
        venues: venueText.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 16),
        umpires: umpireText.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 20),
        description: `${structure} ${format} tournament managed on Cric-Arena.`,
        createdAt: serverTimestamp(),
      });

      // Automatically generate fixtures from chosen teams
      if (selectedTeams.length >= 2) {
        const fixtures = generateFixtures(selectedTeams, structure);
        for (const fx of fixtures) {
          const tA = teams.find((t) => t.id === fx.teamAId);
          const tB = teams.find((t) => t.id === fx.teamBId);
          const mid = `match-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          await setDoc(doc(db, 'matches', mid), {
            title: `${tA?.name || 'Team A'} vs ${tB?.name || 'Team B'}`.slice(0, 100),
            tournamentId: tid,
            roundLabel: fx.roundLabel,
            format,
            oversLimit: overs,
            ballsPerOver: 6,
            powerplayOvers: Math.min(6, Math.floor(overs / 3)),
            maxOversPerBowler: Math.ceil(overs / 5),
            status: 'upcoming',
            teamAId: fx.teamAId,
            teamBId: fx.teamBId,
            teamAName: tA?.name || 'Team A',
            teamBName: tB?.name || 'Team B',
            teamAShort: tA?.shortCode || 'TA',
            teamBShort: tB?.shortCode || 'TB',
            venue: venueText.split(',')[0]?.trim() || 'Arena Ground',
            city: city.trim(),
            ownerId: user.uid,
            scorerIds: [user.uid],
            tossDecision: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }

      setName('');
      setSelectedTeams([]);
      setShowCreate(false);
      showToast('Tournament created with automatic fixtures!', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `tournaments/${tid}`);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Tournaments</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Organize round-robin, league, and knockout cups with automated fixtures and certificates.
          </p>
        </div>
        <button
          type="button"
          onClick={() => (user ? setShowCreate((v) => !v) : navigate('login'))}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white dark:bg-[#39FF88] dark:text-[#070E1A]"
        >
          <Plus className="h-4 w-4" /> Create Tournament
        </button>
      </div>

      {needsScorecardSync && (
        <div className="glass-panel flex flex-col items-start justify-between gap-4 rounded-[22px] border border-emerald-500/30 bg-emerald-500/10 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <FileCheck2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-[#39FF88]" />
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                Sync 10 Completed Scorecards &amp; Official Player Names
              </p>
              <p className="mt-0.5 text-xs text-slate-700 dark:text-slate-300">
                Loads official match results for 13, 19, 20 &amp; 25 Dec (m01, m04–m12), updates all 90 player names &amp; stats, sets city to Hyderabad (Telangana), and refreshes strict Cric-Arena Points Table.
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

      {needsPostponeSync && (
        <div className="glass-panel flex flex-col items-start justify-between gap-4 rounded-[22px] border border-amber-500/30 bg-amber-500/10 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <CalendarClock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-300" />
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                Schedule Update: 12 Dec Matches Postponed to 25 Dec 2026
              </p>
              <p className="mt-0.5 text-xs text-slate-700 dark:text-slate-300">
                Moves all 3 opening-day fixtures to 25 Dec (08:30, 11:00, 14:00) with identical umpiring, scoring, water, ground, and DLOMI sound duties.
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

      {!dcplImported && (
        <div className="glass-panel flex flex-col gap-5 rounded-[22px] p-5 sm:flex-row sm:items-center sm:p-6">
          <img
            src={DCPL_POSTER_URL}
            alt="DCPL-2026 Season-4 schedule poster"
            className="h-32 w-24 shrink-0 rounded-2xl border border-slate-200/70 object-cover shadow-md dark:border-white/10"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-blue-600 dark:text-[#39FF88]">KV Ground · 13 Dec 2026 – 3 Jan 2027</p>
            <h2 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
              Import DCPL-2026 Season-4
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              One-click import for 6 teams, 90 squad players (including captains), and 19 Custom 15-over fixtures into your logged-in account (12 Dec matches moved to 25 Dec).
            </p>
          </div>
          <button
            type="button"
            disabled={importingDcpl}
            onClick={handleImportDcpl}
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-600 disabled:opacity-50 dark:bg-[#39FF88] dark:text-[#070E1A]"
          >
            <Download className="h-4 w-4" />
            {importingDcpl ? 'Importing...' : user ? 'Import DCPL-2026' : 'Sign In to Import'}
          </button>
        </div>
      )}

      {showCreate && (
        <form onSubmit={handleCreate} className="glass-panel rounded-[22px] p-6">
          <h2 className="font-display text-base font-bold">New Tournament</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Tournament name" className="rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-white/15" />
            <select value={format} onChange={(e) => setFormat(e.target.value as MatchFormat)} className="glass-input rounded-xl px-3 py-2 text-sm outline-none">
              <option>T20</option><option>ODI</option><option>T10</option><option>Test</option><option>Box Cricket</option><option>Custom</option>
            </select>
            <select value={structure} onChange={(e) => setStructure(e.target.value as TournamentStructure)} className="glass-input rounded-xl px-3 py-2 text-sm outline-none">
              <option>Round-Robin</option><option>Knockout</option><option>League</option><option>Custom</option>
            </select>
            <input type="number" min={1} max={100} value={overs} onChange={(e) => setOvers(Number(e.target.value))} placeholder="Overs per side" className="rounded-xl border border-slate-200 bg-transparent px-3 py-2 font-mono text-sm dark:border-white/15" />
            <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className="rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-white/15" />
            <input value={venueText} onChange={(e) => setVenueText(e.target.value)} placeholder="Venues (comma separated)" className="rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-white/15" />
            <input value={umpireText} onChange={(e) => setUmpireText(e.target.value)} placeholder="Umpires (comma separated)" className="rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm sm:col-span-2 dark:border-white/15" />
          </div>

          {teams.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-medium text-slate-500">Select participating teams (auto-generates fixtures)</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {teams.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => toggleTeam(t.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                      selectedTeams.includes(t.id)
                        ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-[#39FF88] dark:bg-[#39FF88]/10 dark:text-[#39FF88]'
                        : 'border-slate-200 dark:border-white/10'
                    }`}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-5 flex justify-end gap-2">
            <button type="button" onClick={() => setShowCreate(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold dark:border-white/15">Cancel</button>
            <button type="submit" disabled={creating} className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white">
              {creating ? 'Generating...' : 'Launch Tournament'}
            </button>
          </div>
        </form>
      )}

      {tournaments.length === 0 ? (
        <div className="glass-panel rounded-[22px] p-12 text-center">
          <Trophy className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 font-display text-lg font-bold">No tournaments yet</p>
          <p className="mt-1 text-sm text-slate-500">Create your first league or cup to generate fixtures automatically.</p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {tournaments.map((tr) => {
            const trMatches = matches.filter((m) => m.tournamentId === tr.id);
            const isDcpl = tr.id === DCPL_TOURNAMENT_ID;
            return (
              <div key={tr.id} className="glass-panel rounded-[22px] p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex min-w-0 flex-1 items-center gap-3.5">
                    <TournamentBadge tournament={tr} size="lg" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-blue-600 dark:text-[#39FF88]">
                        {tr.status} · {tr.format}{tr.oversPerSide ? ` (${tr.oversPerSide} ov)` : ''} · {tr.structure}
                      </p>
                      <h2 className="mt-1 truncate font-display text-xl font-bold">{tr.name}</h2>
                    </div>
                  </div>
                  {isDcpl && (
                    <img
                      src={DCPL_POSTER_URL}
                      alt="DCPL-2026 Season-4 official schedule"
                      className="h-20 w-14 shrink-0 rounded-xl border border-slate-200/70 object-cover shadow-sm dark:border-white/15"
                    />
                  )}
                </div>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{tr.description}</p>
                <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" /> {tr.startDate || 'TBD'}{tr.endDate ? ` – ${tr.endDate}` : ''}
                  </span>
                  <span>{tr.teamIds?.length || 0} teams</span>
                  <span>{trMatches.length} fixtures</span>
                  <span>{tr.city || 'Multi-venue'}</span>
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 dark:border-white/5">
                  <button
                    type="button"
                    onClick={() => navigate('points-table', { tournamentId: tr.id })}
                    className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white dark:bg-blue-600"
                  >
                    Points Table & NRR
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('leaderboard')}
                    className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold dark:border-white/15"
                  >
                    Caps & Stats
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      downloadPosterPng({
                        title: tr.name,
                        subtitle: 'Official Award Certificate',
                        headline: 'CHAMPION',
                        lines: [
                          `Format: ${tr.format} · ${tr.structure}`,
                          `Host City: ${tr.city || 'Cric-Arena'}`,
                          `Fixtures Tracked: ${trMatches.length}`,
                          `Authorized by: ${tr.umpires?.[0] || 'Tournament Committee'}`,
                        ],
                        accent: '#FACC15',
                        filename: `certificate-${tr.id}`,
                      });
                      showToast('Tournament certificate downloaded!', 'success');
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold dark:border-white/15"
                  >
                    <Award className="h-3.5 w-3.5" /> Certificate
                  </button>
                  {(isAdmin || tr.organizerId === user?.uid) && trMatches[0] && (
                    <button
                      type="button"
                      onClick={() => navigate('live-matches')}
                      className="text-xs font-semibold text-blue-600 dark:text-[#39FF88]"
                    >
                      View Fixtures
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
