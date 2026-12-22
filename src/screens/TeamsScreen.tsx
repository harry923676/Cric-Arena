import { useState } from 'react';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { ArrowRightLeft, Plus, Upload, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { PlayerDoc } from '../types';

export function TeamsScreen() {
  const { user, isAdmin, teams, players, navigate, showToast } = useApp();

  const [selectedTeamId, setSelectedTeamId] = useState<string>(teams[0]?.id || '');
  const [showNewTeam, setShowNewTeam] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [shortCode, setShortCode] = useState('');
  const [city, setCity] = useState('');
  const [color, setColor] = useState('#2563EB');
  const [logoDataUrl, setLogoDataUrl] = useState('');

  const [showNewPlayer, setShowNewPlayer] = useState(false);
  const [pName, setPName] = useState('');
  const [pRole, setPRole] = useState<PlayerDoc['role']>('Batter');
  const [pJersey, setPJersey] = useState(10);
  const [pBat, setPBat] = useState('Right-hand bat');
  const [pBowl, setPBowl] = useState('Right-arm medium');

  const activeTeam = teams.find((t) => t.id === selectedTeamId) || teams[0] || null;
  const roster = activeTeam ? players.filter((p) => p.teamId === activeTeam.id) : [];

  const handleLogoFile = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      if (result.length > 170000) {
        showToast('Please choose a smaller logo image (under 120KB).', 'error');
        return;
      }
      setLogoDataUrl(result);
    };
    reader.readAsDataURL(file);
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return navigate('login');
    if (teamName.trim().length < 2) return;
    const id = `team-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    try {
      await setDoc(doc(db, 'teams', id), {
        name: teamName.trim().slice(0, 64),
        shortCode: (shortCode.trim() || teamName.trim().slice(0, 3)).toUpperCase().slice(0, 6),
        city: city.trim().slice(0, 64),
        primaryColor: color,
        secondaryColor: '#0F1A2E',
        logoDataUrl,
        ownerId: user.uid,
        createdAt: serverTimestamp(),
      });
      setSelectedTeamId(id);
      setTeamName('');
      setShortCode('');
      setCity('');
      setLogoDataUrl('');
      setShowNewTeam(false);
      showToast('Team created!', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `teams/${id}`);
    }
  };

  const handleAddPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activeTeam) return navigate('login');
    if (pName.trim().length < 2) return;
    const id = `pl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    try {
      await setDoc(doc(db, 'players', id), {
        name: pName.trim().slice(0, 64),
        teamId: activeTeam.id,
        teamName: activeTeam.name,
        jerseyNumber: pJersey,
        role: pRole,
        battingStyle: pBat,
        bowlingStyle: pBowl,
        isCaptain: false,
        isKeeper: pRole === 'Wicketkeeper',
        ownerId: user.uid,
        matches: 0,
        runs: 0,
        ballsFaced: 0,
        fours: 0,
        sixes: 0,
        fifties: 0,
        hundreds: 0,
        highestScore: 0,
        wickets: 0,
        runsConceded: 0,
        ballsBowled: 0,
        catches: 0,
        createdAt: serverTimestamp(),
      });
      setPName('');
      setShowNewPlayer(false);
      showToast('Player added to squad.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `players/${id}`);
    }
  };

  const handleTransfer = async (player: PlayerDoc, newTeamId: string) => {
    const dest = teams.find((t) => t.id === newTeamId);
    if (!dest || !user) return;
    try {
      await updateDoc(doc(db, 'players', player.id), {
        teamId: dest.id,
        teamName: dest.name,
      });
      showToast(`Transferred ${player.name} to ${dest.name}.`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `players/${player.id}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Teams & Squads</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Create clubs, upload logos, manage player rosters, and handle mid-season transfers.
          </p>
        </div>
        <button
          type="button"
          onClick={() => (user ? setShowNewTeam((v) => !v) : navigate('login'))}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white dark:bg-[#39FF88] dark:text-[#070E1A]"
        >
          <Plus className="h-4 w-4" /> New Team
        </button>
      </div>

      {showNewTeam && (
        <form onSubmit={handleCreateTeam} className="glass-panel rounded-[22px] p-6">
          <h2 className="font-display text-base font-bold">Create Cricket Team</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <input required value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder="Team name" className="rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-white/15" />
            <input value={shortCode} onChange={(e) => setShortCode(e.target.value)} maxLength={6} placeholder="Short code (e.g. HT)" className="rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm uppercase dark:border-white/15" />
            <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className="rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-white/15" />
            <div className="flex items-center gap-2">
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-10 w-12 cursor-pointer rounded-lg border-0 bg-transparent" />
              <label className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 px-3 py-2 text-xs font-medium dark:border-white/20">
                <Upload className="h-3.5 w-3.5" />
                <span>{logoDataUrl ? 'Logo ready' : 'Upload logo'}</span>
                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleLogoFile(e.target.files?.[0])} />
              </label>
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" onClick={() => setShowNewTeam(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold dark:border-white/15">Cancel</button>
            <button type="submit" className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white">Save Team</button>
          </div>
        </form>
      )}

      {teams.length === 0 ? (
        <div className="glass-panel rounded-[22px] p-12 text-center">
          <Users className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 font-display text-lg font-bold">No teams created yet</p>
          <p className="mt-1 text-sm text-slate-500">Tap New Team to register your first club.</p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Team list */}
          <div className="space-y-2.5 lg:col-span-4">
            {teams.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTeamId(t.id)}
                className={`flex w-full items-center gap-3 rounded-2xl border p-4 text-left transition ${
                  activeTeam?.id === t.id
                    ? 'border-blue-600 bg-blue-50/70 dark:border-[#39FF88] dark:bg-[#39FF88]/10'
                    : 'glass-card'
                }`}
              >
                {t.logoDataUrl ? (
                  <img src={t.logoDataUrl} alt={t.name} className="h-10 w-10 rounded-xl object-cover" />
                ) : (
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-display text-xs font-bold text-white"
                    style={{ backgroundColor: t.primaryColor || '#2563EB' }}
                  >
                    {t.shortCode}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-900 dark:text-white">{t.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.city || 'Club'} · {players.filter((p) => p.teamId === t.id).length} players
                  </p>
                </div>
              </button>
            ))}
          </div>

          {/* Squad roster */}
          <div className="glass-panel rounded-[22px] p-6 lg:col-span-8">
            {activeTeam && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-white/5">
                  <div>
                    <h2 className="font-display text-xl font-bold">{activeTeam.name}</h2>
                    <p className="text-xs text-slate-500">
                      {activeTeam.shortCode} · {activeTeam.city || 'Home City TBD'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => (user ? setShowNewPlayer((v) => !v) : navigate('login'))}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white dark:bg-blue-600"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Player
                  </button>
                </div>

                {showNewPlayer && (
                  <form onSubmit={handleAddPlayer} className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-3 dark:bg-white/5">
                    <input required value={pName} onChange={(e) => setPName(e.target.value)} placeholder="Player name" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#070E1A]" />
                    <select value={pRole} onChange={(e) => setPRole(e.target.value as PlayerDoc['role'])} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#070E1A]">
                      <option>Batter</option>
                      <option>Bowler</option>
                      <option>All-Rounder</option>
                      <option>Wicketkeeper</option>
                    </select>
                    <input type="number" value={pJersey} onChange={(e) => setPJersey(Number(e.target.value))} placeholder="Jersey #" className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm dark:border-white/15 dark:bg-[#070E1A]" />
                    <input value={pBat} onChange={(e) => setPBat(e.target.value)} placeholder="Batting style" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#070E1A]" />
                    <input value={pBowl} onChange={(e) => setPBowl(e.target.value)} placeholder="Bowling style" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#070E1A]" />
                    <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white">Add to Squad</button>
                  </form>
                )}

                <div className="mt-4 divide-y divide-slate-100 dark:divide-white/5">
                  {roster.length === 0 ? (
                    <p className="py-8 text-center text-sm text-slate-500">No players registered in this squad yet.</p>
                  ) : (
                    roster.map((p) => (
                      <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                        <button
                          type="button"
                          onClick={() => navigate('player-profile', { playerId: p.id })}
                          className="min-w-0 text-left hover:text-blue-600 dark:hover:text-[#39FF88]"
                        >
                          <p className="font-semibold">
                            <span className="mr-2 font-mono text-xs text-slate-400">#{p.jerseyNumber ?? '-'}</span>
                            {p.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {p.role} · {p.battingStyle || 'Right-hand bat'}
                          </p>
                        </button>
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                            {p.runs || 0} R · {p.wickets || 0} W
                          </span>
                          {user && (p.ownerId === user.uid || isAdmin) && teams.length > 1 && (
                            <div className="flex items-center gap-1">
                              <ArrowRightLeft className="h-3.5 w-3.5 text-slate-400" />
                              <select
                                defaultValue=""
                                onChange={(e) => {
                                  if (e.target.value) void handleTransfer(p, e.target.value);
                                  e.target.value = '';
                                }}
                                className="rounded-lg border border-slate-200 bg-transparent px-2 py-1 text-[11px] dark:border-white/15"
                              >
                                <option value="">Transfer...</option>
                                {teams.filter((x) => x.id !== activeTeam.id).map((t) => (
                                  <option key={t.id} value={t.id}>{t.shortCode}</option>
                                ))}
                              </select>
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
