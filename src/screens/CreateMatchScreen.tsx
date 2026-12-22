import { useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { ArrowRight, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { MatchFormat } from '../types';
import { TeamBadge } from '../components/TeamBadge';

const FORMAT_DEFAULTS: Record<MatchFormat, { overs: number; pp: number; bpo: number; maxBowler: number }> = {
  T20: { overs: 20, pp: 6, bpo: 6, maxBowler: 4 },
  ODI: { overs: 50, pp: 10, bpo: 6, maxBowler: 10 },
  Test: { overs: 90, pp: 0, bpo: 6, maxBowler: 0 },
  T10: { overs: 10, pp: 3, bpo: 6, maxBowler: 2 },
  'Box Cricket': { overs: 8, pp: 2, bpo: 6, maxBowler: 2 },
  Custom: { overs: 6, pp: 1, bpo: 6, maxBowler: 2 },
};

export function CreateMatchScreen() {
  const { user, teams, players, tournaments, navigate, showToast } = useApp();

  const [format, setFormat] = useState<MatchFormat>('T20');
  const [oversLimit, setOversLimit] = useState(20);
  const [ballsPerOver, setBallsPerOver] = useState(6);
  const [powerplayOvers, setPowerplayOvers] = useState(6);
  const [maxOversPerBowler, setMaxOversPerBowler] = useState(4);
  const [tournamentId, setTournamentId] = useState('');
  const [venue, setVenue] = useState('');
  const [city, setCity] = useState('');
  const [umpireName, setUmpireName] = useState('');

  const [teamAId, setTeamAId] = useState(teams[0]?.id || '');
  const [teamBId, setTeamBId] = useState(teams[1]?.id || '');
  const [customTeamA, setCustomTeamA] = useState('');
  const [customTeamB, setCustomTeamB] = useState('');

  const [tossWinner, setTossWinner] = useState<'A' | 'B'>('A');
  const [tossDecision, setTossDecision] = useState<'bat' | 'bowl'>('bat');
  const [selectedXIA, setSelectedXIA] = useState<string[]>([]);
  const [selectedXIB, setSelectedXIB] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const handleFormatPick = (f: MatchFormat) => {
    setFormat(f);
    setOversLimit(FORMAT_DEFAULTS[f].overs);
    setPowerplayOvers(FORMAT_DEFAULTS[f].pp);
    setBallsPerOver(FORMAT_DEFAULTS[f].bpo);
    setMaxOversPerBowler(FORMAT_DEFAULTS[f].maxBowler);
  };

  const teamAObj = teams.find((t) => t.id === teamAId);
  const teamBObj = teams.find((t) => t.id === teamBId);
  const rosterA = players.filter((p) => p.teamId === teamAId);
  const rosterB = players.filter((p) => p.teamId === teamBId);

  const togglePlayer = (list: string[], setList: (v: string[]) => void, id: string) => {
    if (list.includes(id)) setList(list.filter((x) => x !== id));
    else if (list.length < 11) setList([...list, id]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('login');
      return;
    }

    const nameA = (teamAObj?.name || customTeamA.trim()).slice(0, 64);
    const nameB = (teamBObj?.name || customTeamB.trim()).slice(0, 64);
    if (!nameA || !nameB) {
      showToast('Please select or enter both team names.', 'error');
      return;
    }

    const idA = teamAObj?.id || `quick-a-${Date.now()}`;
    const idB = teamBObj?.id || `quick-b-${Date.now()}`;
    const shortA = (teamAObj?.shortCode || nameA.slice(0, 3).toUpperCase()).slice(0, 6);
    const shortB = (teamBObj?.shortCode || nameB.slice(0, 3).toUpperCase()).slice(0, 6);
    const matchId = `match-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    setSubmitting(true);
    try {
      await setDoc(doc(db, 'matches', matchId), {
        title: `${nameA} vs ${nameB}`.slice(0, 100),
        tournamentId: tournamentId || '',
        roundLabel: format,
        format,
        oversLimit: Math.max(1, Math.min(450, Number(oversLimit) || 20)),
        ballsPerOver: Math.max(4, Math.min(8, Number(ballsPerOver) || 6)),
        powerplayOvers: Math.max(0, Math.min(20, Number(powerplayOvers) || 0)),
        maxOversPerBowler: Math.max(0, Math.min(90, Number(maxOversPerBowler) || 0)),
        status: 'live',
        teamAId: idA,
        teamBId: idB,
        teamAName: nameA,
        teamBName: nameB,
        teamAShort: shortA,
        teamBShort: shortB,
        venue: venue.trim().slice(0, 100) || 'Arena Ground',
        city: city.trim().slice(0, 64),
        scheduledAt: new Date().toISOString().slice(0, 16),
        umpireName: umpireName.trim().slice(0, 64),
        scorerName: (user.displayName || 'Scorer').slice(0, 64),
        ownerId: user.uid,
        scorerIds: [user.uid],
        tossWinnerId: tossWinner === 'A' ? idA : idB,
        tossDecision,
        playingXIA: selectedXIA,
        playingXIB: selectedXIB,
        summary: {
          innings1Score: '0/0',
          innings1Overs: '0.0',
          currentScore: '0/0',
          currentOvers: '0.0',
          battingShort: tossDecision === 'bat' ? (tossWinner === 'A' ? shortA : shortB) : tossWinner === 'A' ? shortB : shortA,
          innings1TeamId: tossDecision === 'bat' ? (tossWinner === 'A' ? idA : idB) : tossWinner === 'A' ? idB : idA,
        },
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      showToast('Match created! Launching Live Scoring Console.', 'success');
      navigate('scoring', { matchId });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `matches/${matchId}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold sm:text-3xl">Create Match</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Configure format, rules, teams, Playing XI, and toss to begin ball-by-ball scoring.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Format & Rules */}
        <div className="glass-panel rounded-[22px] p-6">
          <h2 className="font-display text-base font-bold">1. Format & Match Rules</h2>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {(['T20', 'ODI', 'Test', 'T10', 'Box Cricket', 'Custom'] as MatchFormat[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => handleFormatPick(f)}
                className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                  format === f
                    ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-[#39FF88] dark:bg-[#39FF88]/10 dark:text-[#39FF88]'
                    : 'border-slate-200 text-slate-600 dark:border-white/10 dark:text-slate-300'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Overs per innings
              <input
                type="number"
                min={1}
                max={450}
                value={oversLimit}
                onChange={(e) => setOversLimit(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2 font-mono text-sm text-slate-900 dark:border-white/15 dark:text-white"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Balls per over
              <input
                type="number"
                min={4}
                max={8}
                value={ballsPerOver}
                onChange={(e) => setBallsPerOver(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2 font-mono text-sm text-slate-900 dark:border-white/15 dark:text-white"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Powerplay overs
              <input
                type="number"
                min={0}
                max={20}
                value={powerplayOvers}
                onChange={(e) => setPowerplayOvers(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2 font-mono text-sm text-slate-900 dark:border-white/15 dark:text-white"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Max overs / bowler (0 = none)
              <input
                type="number"
                min={0}
                max={90}
                value={maxOversPerBowler}
                onChange={(e) => setMaxOversPerBowler(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2 font-mono text-sm text-slate-900 dark:border-white/15 dark:text-white"
              />
            </label>
          </div>
        </div>

        {/* Teams & Playing XI */}
        <div className="glass-panel rounded-[22px] p-6">
          <h2 className="font-display text-base font-bold">2. Teams & Playing XI</h2>
          <div className="mt-4 grid gap-6 md:grid-cols-2">
            <div className="space-y-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Team A
                <div className="mt-1.5 flex items-center gap-2.5">
                  {teamAObj && <TeamBadge team={teamAObj} size="sm" />}
                  <select
                    value={teamAId}
                    onChange={(e) => {
                      setTeamAId(e.target.value);
                      setSelectedXIA([]);
                    }}
                    className="w-full glass-input rounded-xl px-3 py-2 text-sm outline-none"
                  >
                    <option value="">-- Enter quick team name --</option>
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.shortCode})
                      </option>
                    ))}
                  </select>
                </div>
              </label>
              {!teamAId && (
                <input
                  type="text"
                  value={customTeamA}
                  onChange={(e) => setCustomTeamA(e.target.value)}
                  placeholder="e.g. City Challengers"
                  className="w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-white/15"
                />
              )}
              {rosterA.length > 0 && (
                <div className="space-y-1">
                  <p className="text-[11px] font-medium text-slate-500">Playing XI ({selectedXIA.length}/11 optional)</p>
                  <div className="flex flex-wrap gap-1.5">
                    {rosterA.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => togglePlayer(selectedXIA, setSelectedXIA, p.id)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs ${
                          selectedXIA.includes(p.id)
                            ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-[#39FF88] dark:bg-[#39FF88]/10 dark:text-[#39FF88]'
                            : 'border-slate-200 text-slate-600 dark:border-white/10 dark:text-slate-300'
                        }`}
                      >
                        {selectedXIA.includes(p.id) && <Check className="h-3 w-3" />}
                        {p.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Team B
                <div className="mt-1.5 flex items-center gap-2.5">
                  {teamBObj && <TeamBadge team={teamBObj} size="sm" />}
                  <select
                    value={teamBId}
                    onChange={(e) => {
                      setTeamBId(e.target.value);
                      setSelectedXIB([]);
                    }}
                    className="w-full glass-input rounded-xl px-3 py-2 text-sm outline-none"
                  >
                    <option value="">-- Enter quick team name --</option>
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.shortCode})
                      </option>
                    ))}
                  </select>
                </div>
              </label>
              {!teamBId && (
                <input
                  type="text"
                  value={customTeamB}
                  onChange={(e) => setCustomTeamB(e.target.value)}
                  placeholder="e.g. Harbor Royals"
                  className="w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-white/15"
                />
              )}
              {rosterB.length > 0 && (
                <div className="space-y-1">
                  <p className="text-[11px] font-medium text-slate-500">Playing XI ({selectedXIB.length}/11 optional)</p>
                  <div className="flex flex-wrap gap-1.5">
                    {rosterB.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => togglePlayer(selectedXIB, setSelectedXIB, p.id)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs ${
                          selectedXIB.includes(p.id)
                            ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-[#39FF88] dark:bg-[#39FF88]/10 dark:text-[#39FF88]'
                            : 'border-slate-200 text-slate-600 dark:border-white/10 dark:text-slate-300'
                        }`}
                      >
                        {selectedXIB.includes(p.id) && <Check className="h-3 w-3" />}
                        {p.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Venue & Toss */}
        <div className="glass-panel rounded-[22px] p-6">
          <h2 className="font-display text-base font-bold">3. Venue, Officials & Toss</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Ground / Venue
              <input
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="Marine Oval"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-white/15"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              City
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Mumbai"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-white/15"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Umpire
              <input
                type="text"
                value={umpireName}
                onChange={(e) => setUmpireName(e.target.value)}
                placeholder="Lead Umpire"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-white/15"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Tournament (optional)
              <select
                value={tournamentId}
                onChange={(e) => {
                  const nextTid = e.target.value;
                  setTournamentId(nextTid);
                  const tr = tournaments.find((x) => x.id === nextTid);
                  if (tr) {
                    setFormat(tr.format);
                    const ov = tr.oversPerSide || oversLimit;
                    setOversLimit(ov);
                    setPowerplayOvers(tr.powerplayOvers ?? Math.min(6, Math.floor(ov / 3)));
                    setMaxOversPerBowler(tr.maxOversPerBowler ?? Math.ceil(ov / 5));
                    if (!city && tr.city) setCity(tr.city);
                  }
                }}
                className="mt-1.5 w-full glass-input rounded-xl px-3 py-2 text-sm outline-none"
              >
                <option value="">Friendly / Standalone</option>
                {tournaments.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {tr.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-6 border-t border-slate-100 pt-5 dark:border-white/10">
            <div>
              <p className="text-xs font-medium text-slate-500">Toss winner</p>
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setTossWinner('A')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    tossWinner === 'A'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                  }`}
                >
                  {teamAObj?.shortCode || customTeamA || 'Team A'}
                </button>
                <button
                  type="button"
                  onClick={() => setTossWinner('B')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    tossWinner === 'B'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                  }`}
                >
                  {teamBObj?.shortCode || customTeamB || 'Team B'}
                </button>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-500">Elected to</p>
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setTossDecision('bat')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                    tossDecision === 'bat'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                  }`}
                >
                  Bat first
                </button>
                <button
                  type="button"
                  onClick={() => setTossDecision('bowl')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                    tossDecision === 'bowl'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                  }`}
                >
                  Bowl first
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-blue-700 disabled:opacity-50 dark:bg-[#39FF88] dark:text-[#070E1A]"
          >
            <span>{submitting ? 'Starting match...' : 'Create & Open Scoring Console'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
