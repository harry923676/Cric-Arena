import { useMemo, useState } from 'react';
import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { Edit3, Plus, Search, Trash2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { db } from '../../lib/firebase';
import { TeamBadge } from '../../components/TeamBadge';
import type { OfficialScorecard, PlayerDoc } from '../../types';

function renameInScorecard(sc: OfficialScorecard, oldName: string, newName: string): { changed: boolean; next: OfficialScorecard } {
  let changed = false;
  const matchName = (n: string) => n.trim().toLowerCase() === oldName.trim().toLowerCase();
  const patchInnings = (inn: OfficialScorecard['innings1']) => ({
    ...inn,
    captainName: matchName(inn.captainName) ? ((changed = true), newName) : inn.captainName,
    batters: inn.batters.map((b) =>
      matchName(b.name) ? ((changed = true), { ...b, name: newName }) : b
    ),
    bowlers: inn.bowlers.map((bw) =>
      matchName(bw.name) ? ((changed = true), { ...bw, name: newName }) : bw
    ),
    fallOfWickets: inn.fallOfWickets.map((f) =>
      matchName(f.batterName) ? ((changed = true), { ...f, batterName: newName }) : f
    ),
    didNotBat: inn.didNotBat.map((n) => (matchName(n) ? ((changed = true), newName) : n)),
  });
  const next: OfficialScorecard = {
    ...sc,
    innings1: patchInnings(sc.innings1),
    innings2: patchInnings(sc.innings2),
  };
  return { changed, next };
}

export function AdminPlayersTab() {
  const { user, players, teams, matches, showToast } = useApp();
  const [queryText, setQueryText] = useState('');
  const [teamFilter, setTeamFilter] = useState('all');
  const [editing, setEditing] = useState<PlayerDoc | null>(null);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [teamId, setTeamId] = useState('');
  const [jerseyNumber, setJerseyNumber] = useState<number>(0);
  const [role, setRole] = useState<PlayerDoc['role']>('All-Rounder');
  const [battingStyle, setBattingStyle] = useState('');
  const [bowlingStyle, setBowlingStyle] = useState('');
  const [isCaptain, setIsCaptain] = useState(false);
  const [isKeeper, setIsKeeper] = useState(false);
  const [syncScorecards, setSyncScorecards] = useState(true);

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return [...players]
      .filter((p) => teamFilter === 'all' || p.teamId === teamFilter)
      .filter((p) => !q || `${p.name} ${p.teamName || ''} ${p.role}`.toLowerCase().includes(q))
      .sort((a, b) => (a.teamName || '').localeCompare(b.teamName || '') || (a.jerseyNumber || 99) - (b.jerseyNumber || 99));
  }, [players, queryText, teamFilter]);

  const startEdit = (p: PlayerDoc) => {
    setCreating(false);
    setEditing(p);
    setName(p.name);
    setTeamId(p.teamId);
    setJerseyNumber(p.jerseyNumber ?? 0);
    setRole(p.role);
    setBattingStyle(p.battingStyle || '');
    setBowlingStyle(p.bowlingStyle || '');
    setIsCaptain(Boolean(p.isCaptain));
    setIsKeeper(Boolean(p.isKeeper));
    setSyncScorecards(true);
  };

  const startCreate = () => {
    setEditing(null);
    setCreating(true);
    setName('');
    setTeamId(teams[0]?.id || '');
    setJerseyNumber(16);
    setRole('All-Rounder');
    setBattingStyle('RHB');
    setBowlingStyle('');
    setIsCaptain(false);
    setIsKeeper(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (cleanName.length < 2) {
      showToast('Player name must be at least 2 characters.', 'error');
      return;
    }
    const targetTeam = teams.find((t) => t.id === teamId);
    if (!targetTeam) {
      showToast('Select a valid team.', 'error');
      return;
    }

    setSaving(true);
    try {
      if (creating && user) {
        const pid = `pl-${Date.now()}`;
        await setDoc(doc(db, 'players', pid), {
          name: cleanName.slice(0, 64),
          teamId: targetTeam.id,
          teamName: targetTeam.name.slice(0, 64),
          jerseyNumber: Math.max(0, Math.min(999, Number(jerseyNumber) || 0)),
          role,
          battingStyle: battingStyle.trim().slice(0, 40),
          bowlingStyle: bowlingStyle.trim().slice(0, 40),
          isCaptain,
          isKeeper,
          ownerId: user.uid,
          isSeeded: false,
          matches: 0,
          inningsBatted: 0,
          notOuts: 0,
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
          bestBowlingWickets: 0,
          bestBowlingRuns: 0,
          catches: 0,
          createdAt: serverTimestamp(),
        });
        showToast(`Added ${cleanName} to ${targetTeam.name}.`, 'success');
        setCreating(false);
      } else if (editing) {
        const oldName = editing.name;
        const renamed = oldName.trim() !== cleanName;
        if (renamed && syncScorecards) {
          const batch = writeBatch(db);
          batch.update(doc(db, 'players', editing.id), {
            name: cleanName.slice(0, 64),
            teamId: targetTeam.id,
            teamName: targetTeam.name.slice(0, 64),
            jerseyNumber: Math.max(0, Math.min(999, Number(jerseyNumber) || 0)),
            role,
            battingStyle: battingStyle.trim().slice(0, 40),
            bowlingStyle: bowlingStyle.trim().slice(0, 40),
            isCaptain,
            isKeeper,
          });
          let scUpdated = 0;
          for (const m of matches) {
            if (!m.officialScorecard) continue;
            const res = renameInScorecard(m.officialScorecard, oldName, cleanName);
            const potmChanged = (m.playerOfMatch || '').trim().toLowerCase() === oldName.trim().toLowerCase();
            if (res.changed || potmChanged) {
              batch.update(doc(db, 'matches', m.id), {
                ...(res.changed ? { officialScorecard: res.next } : {}),
                ...(potmChanged ? { playerOfMatch: cleanName.slice(0, 80) } : {}),
                updatedAt: serverTimestamp(),
              });
              scUpdated += 1;
            }
          }
          await batch.commit();
          showToast(
            scUpdated > 0
              ? `Updated ${cleanName} and synced ${scUpdated} scorecard${scUpdated === 1 ? '' : 's'}.`
              : `Updated ${cleanName}.`,
            'success'
          );
        } else {
          await updateDoc(doc(db, 'players', editing.id), {
            name: cleanName.slice(0, 64),
            teamId: targetTeam.id,
            teamName: targetTeam.name.slice(0, 64),
            jerseyNumber: Math.max(0, Math.min(999, Number(jerseyNumber) || 0)),
            role,
            battingStyle: battingStyle.trim().slice(0, 40),
            bowlingStyle: bowlingStyle.trim().slice(0, 40),
            isCaptain,
            isKeeper,
          });
          showToast(`Updated ${cleanName}.`, 'success');
        }
        setEditing(null);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save player.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'players', id));
      setConfirmDeleteId(null);
      if (editing?.id === id) setEditing(null);
      showToast('Player removed.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete player.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search players by name, team or role..."
            className="glass-input w-full rounded-xl py-2 pl-9 pr-3 text-sm outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          <select
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            className="glass-input rounded-xl px-3 py-2 text-sm outline-none"
          >
            <option value="all">All Teams ({players.length})</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({players.filter((p) => p.teamId === t.id).length})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={startCreate}
            className="inline-flex whitespace-nowrap shrink-0 items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" /> Add Player
          </button>
        </div>
      </div>

      {(editing || creating) && (
        <form onSubmit={handleSave} className="glass-panel rounded-[22px] p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-900/8 pb-3 dark:border-white/10">
            <h3 className="font-display text-base font-bold">
              {creating ? 'Add New Player' : `Edit Player · ${editing?.name}`}
            </h3>
            <button type="button" onClick={() => { setEditing(null); setCreating(false); }} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/10" aria-label="Close editor">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-xs text-slate-500">
              Full Name
              <input required value={name} onChange={(e) => setName(e.target.value)} maxLength={64} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500">
              Team
              <select value={teamId} onChange={(e) => setTeamId(e.target.value)} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white">
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </label>
            <label className="text-xs text-slate-500">
              Jersey #
              <input type="number" min={0} max={999} value={jerseyNumber} onChange={(e) => setJerseyNumber(Number(e.target.value))} className="glass-input mt-1 w-full rounded-xl px-3 py-2 font-mono text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500">
              Role
              <select value={role} onChange={(e) => setRole(e.target.value as PlayerDoc['role'])} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white">
                <option value="Batter">Batter</option>
                <option value="Bowler">Bowler</option>
                <option value="All-Rounder">All-Rounder</option>
                <option value="Wicketkeeper">Wicketkeeper</option>
              </select>
            </label>
            <label className="text-xs text-slate-500">
              Batting Style
              <input value={battingStyle} onChange={(e) => setBattingStyle(e.target.value)} placeholder="RHB / LHB" maxLength={40} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500">
              Bowling Style
              <input value={bowlingStyle} onChange={(e) => setBowlingStyle(e.target.value)} placeholder="Right-arm medium" maxLength={40} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white" />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs text-slate-600 dark:text-slate-300">
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={isCaptain} onChange={(e) => setIsCaptain(e.target.checked)} className="h-4 w-4 rounded accent-blue-600" />
              Team Captain
            </label>
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={isKeeper} onChange={(e) => setIsKeeper(e.target.checked)} className="h-4 w-4 rounded accent-blue-600" />
              Wicketkeeper
            </label>
            {editing && (
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={syncScorecards} onChange={(e) => setSyncScorecards(e.target.checked)} className="h-4 w-4 rounded accent-blue-600" />
                Also rename matching entries in official scorecards &amp; PoTM
              </label>
            )}
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-900/8 pt-3 dark:border-white/10">
            <button type="button" onClick={() => { setEditing(null); setCreating(false); }} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold dark:border-white/15">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white">
              {saving ? 'Saving...' : creating ? 'Create Player' : 'Save Player'}
            </button>
          </div>
        </form>
      )}

      <div className="glass-panel overflow-hidden rounded-[22px]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-900/8 text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 font-medium">Player</th>
                <th className="px-3 py-3 font-medium">Team</th>
                <th className="hidden px-3 py-3 font-medium sm:table-cell">Role / Hand</th>
                <th className="hidden px-3 py-3 text-right font-medium md:table-cell">R / W</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/6 dark:divide-white/6">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-500">
                    No players match your search.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const tm = teams.find((t) => t.id === p.teamId) || null;
                  return (
                    <tr key={p.id} className="transition hover:bg-slate-900/3 dark:hover:bg-white/4">
                      <td className="px-4 py-2.5">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {p.name}
                          {p.isCaptain ? <span className="ml-1.5 text-[11px] font-medium text-amber-600 dark:text-amber-400">(C)</span> : null}
                          {p.isKeeper ? <span className="ml-1.5 text-[11px] font-medium text-sky-600 dark:text-sky-400">(WK)</span> : null}
                        </p>
                        <p className="font-mono text-[11px] text-slate-500">#{p.jerseyNumber ?? '-'}</p>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          <TeamBadge team={tm} teamId={p.teamId} name={p.teamName} size="xs" />
                          <span className="text-xs font-medium">{tm?.name || p.teamName || '—'}</span>
                        </div>
                      </td>
                      <td className="hidden px-3 py-2.5 text-xs text-slate-500 sm:table-cell">
                        {p.role}{p.battingStyle ? ` · ${p.battingStyle}` : ''}
                      </td>
                      <td className="hidden px-3 py-2.5 text-right font-mono text-xs tabular-nums text-slate-600 md:table-cell dark:text-slate-300">
                        {p.runs || 0} / {p.wickets || 0}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEdit(p)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold hover:bg-slate-900/5 dark:border-white/15 dark:hover:bg-white/10"
                          >
                            <Edit3 className="h-3.5 w-3.5" /> Edit
                          </button>
                          {confirmDeleteId === p.id ? (
                            <button
                              type="button"
                              onClick={() => handleDelete(p.id)}
                              className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white"
                            >
                              Confirm
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(p.id)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                              aria-label={`Delete ${p.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
