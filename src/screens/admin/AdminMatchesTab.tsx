import { useMemo, useState } from 'react';
import { deleteDoc, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { Edit3, FileUp, Plus, Search, Trash2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { db } from '../../lib/firebase';
import { TeamBadge } from '../../components/TeamBadge';
import { ScorecardUploadModal } from '../../components/ScorecardUploadModal';
import { sortMatchesBySequence } from '../../lib/matchSorting';
import type { MatchDoc, MatchFormat } from '../../types';

export function AdminMatchesTab() {
  const { matches, teams, navigate, showToast } = useApp();
  const [queryText, setQueryText] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | MatchDoc['status']>('all');
  const [editing, setEditing] = useState<MatchDoc | null>(null);
  const [uploadMatchId, setUploadMatchId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [roundLabel, setRoundLabel] = useState('');
  const [status, setStatus] = useState<MatchDoc['status']>('upcoming');
  const [format, setFormat] = useState<MatchFormat>('Custom');
  const [oversLimit, setOversLimit] = useState(15);
  const [powerplayOvers, setPowerplayOvers] = useState(4);
  const [maxOversPerBowler, setMaxOversPerBowler] = useState(3);
  const [scheduledAt, setScheduledAt] = useState('');
  const [venue, setVenue] = useState('');
  const [city, setCity] = useState('');
  const [umpireName, setUmpireName] = useState('');
  const [scorerName, setScorerName] = useState('');
  const [tossWinnerId, setTossWinnerId] = useState('');
  const [tossDecision, setTossDecision] = useState<'' | 'bat' | 'bowl'>('');
  const [winnerTeamId, setWinnerTeamId] = useState('');
  const [resultText, setResultText] = useState('');
  const [playerOfMatch, setPlayerOfMatch] = useState('');

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return sortMatchesBySequence(
      matches
        .filter((m) => statusFilter === 'all' || m.status === statusFilter)
        .filter((m) => {
          if (!q) return true;
          return `${m.title} ${m.teamAName || ''} ${m.teamBName || ''} ${m.venue || ''} ${m.roundLabel || ''} ${m.scheduledAt || ''}`
            .toLowerCase()
            .includes(q);
        })
    );
  }, [matches, queryText, statusFilter]);

  const startEdit = (m: MatchDoc) => {
    setEditing(m);
    setTitle(m.title);
    setRoundLabel(m.roundLabel || '');
    setStatus(m.status);
    setFormat(m.format);
    setOversLimit(m.oversLimit);
    setPowerplayOvers(m.powerplayOvers ?? 4);
    setMaxOversPerBowler(m.maxOversPerBowler ?? Math.ceil(m.oversLimit / 5));
    setScheduledAt(m.scheduledAt || '');
    setVenue(m.venue || '');
    setCity(m.city || '');
    setUmpireName(m.umpireName || '');
    setScorerName(m.scorerName || '');
    setTossWinnerId(m.tossWinnerId || '');
    setTossDecision(m.tossDecision || '');
    setWinnerTeamId(m.winnerTeamId || '');
    setResultText(m.resultText || '');
    setPlayerOfMatch(m.playerOfMatch || '');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const cleanTitle = title.trim();
    if (cleanTitle.length < 2) {
      showToast('Match title must be at least 2 characters.', 'error');
      return;
    }
    setSaving(true);
    try {
      await updateDoc(doc(db, 'matches', editing.id), {
        title: cleanTitle.slice(0, 100),
        roundLabel: roundLabel.trim().slice(0, 48),
        status,
        format,
        oversLimit: Math.max(1, Math.min(450, Number(oversLimit) || 15)),
        powerplayOvers: Math.max(0, Math.min(20, Number(powerplayOvers) || 0)),
        maxOversPerBowler: Math.max(0, Math.min(90, Number(maxOversPerBowler) || 0)),
        scheduledAt: scheduledAt.trim().slice(0, 40),
        venue: venue.trim().slice(0, 100),
        city: city.trim().slice(0, 64),
        umpireName: umpireName.trim().slice(0, 64),
        scorerName: scorerName.trim().slice(0, 64),
        tossWinnerId: tossWinnerId.trim().slice(0, 128),
        tossDecision,
        winnerTeamId: winnerTeamId.trim().slice(0, 128),
        resultText: resultText.trim().slice(0, 160),
        playerOfMatch: playerOfMatch.trim().slice(0, 80),
        updatedAt: serverTimestamp(),
      });
      showToast(`Saved changes to ${cleanTitle}.`, 'success');
      setEditing(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save match.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'matches', id));
      setConfirmDeleteId(null);
      if (editing?.id === id) setEditing(null);
      showToast('Match deleted.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete match.', 'error');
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
            placeholder="Search matches by team, date, round or ground..."
            className="glass-input w-full rounded-xl py-2 pl-9 pr-3 text-sm outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="glass-segmented flex items-center gap-1 rounded-xl p-1">
            {(['all', 'upcoming', 'live', 'completed', 'abandoned'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`whitespace-nowrap shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold capitalize transition ${
                  statusFilter === st
                    ? 'glass-segmented-active text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => navigate('create-match')}
            className="inline-flex whitespace-nowrap shrink-0 items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" /> New Match
          </button>
        </div>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="glass-panel rounded-[22px] p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-900/8 pb-3 dark:border-white/10">
            <div>
              <h3 className="font-display text-base font-bold">Edit Match Schedule & Details</h3>
              <p className="text-xs text-slate-500">ID: {editing.id}</p>
            </div>
            <button type="button" onClick={() => setEditing(null)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/10" aria-label="Close editor">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-xs text-slate-500">
              Match Title
              <input required value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500">
              Round / Label
              <input value={roundLabel} onChange={(e) => setRoundLabel(e.target.value)} maxLength={48} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500">
              Scheduled Date & Time
              <input value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} placeholder="2026-12-25 08:30" maxLength={40} className="glass-input mt-1 w-full rounded-xl px-3 py-2 font-mono text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500">
              Status
              <select value={status} onChange={(e) => setStatus(e.target.value as MatchDoc['status'])} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white">
                <option value="upcoming">Upcoming</option>
                <option value="live">Live</option>
                <option value="completed">Completed</option>
                <option value="abandoned">Abandoned / NR</option>
              </select>
            </label>
            <label className="text-xs text-slate-500">
              Format
              <select value={format} onChange={(e) => setFormat(e.target.value as MatchFormat)} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white">
                {(['Custom', 'T20', 'T10', 'ODI', 'Box Cricket', 'Test'] as MatchFormat[]).map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-3 gap-2">
              <label className="text-xs text-slate-500">
                Overs
                <input type="number" min={1} max={450} value={oversLimit} onChange={(e) => setOversLimit(Number(e.target.value))} className="glass-input mt-1 w-full rounded-xl px-2.5 py-2 font-mono text-sm text-slate-900 dark:text-white" />
              </label>
              <label className="text-xs text-slate-500">
                Powerplay
                <input type="number" min={0} max={20} value={powerplayOvers} onChange={(e) => setPowerplayOvers(Number(e.target.value))} className="glass-input mt-1 w-full rounded-xl px-2.5 py-2 font-mono text-sm text-slate-900 dark:text-white" />
              </label>
              <label className="text-xs text-slate-500">
                Max/Bowler
                <input type="number" min={0} max={90} value={maxOversPerBowler} onChange={(e) => setMaxOversPerBowler(Number(e.target.value))} className="glass-input mt-1 w-full rounded-xl px-2.5 py-2 font-mono text-sm text-slate-900 dark:text-white" title="0 means no limit" />
              </label>
            </div>
            <label className="text-xs text-slate-500">
              Ground / Venue
              <input value={venue} onChange={(e) => setVenue(e.target.value)} maxLength={100} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500">
              City
              <input value={city} onChange={(e) => setCity(e.target.value)} maxLength={64} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500">
              Umpire & Scoring Duties
              <input value={umpireName} onChange={(e) => setUmpireName(e.target.value)} maxLength={64} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500 sm:col-span-2">
              Scorer / Water / Ground Duties
              <input value={scorerName} onChange={(e) => setScorerName(e.target.value)} maxLength={64} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500">
              Player of the Match
              <input value={playerOfMatch} onChange={(e) => setPlayerOfMatch(e.target.value)} maxLength={80} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500">
              Toss Winner
              <select value={tossWinnerId} onChange={(e) => setTossWinnerId(e.target.value)} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white">
                <option value="">— Not set —</option>
                <option value={editing.teamAId}>{editing.teamAName || editing.teamAShort}</option>
                <option value={editing.teamBId}>{editing.teamBName || editing.teamBShort}</option>
              </select>
            </label>
            <label className="text-xs text-slate-500">
              Toss Decision
              <select value={tossDecision} onChange={(e) => setTossDecision(e.target.value as '' | 'bat' | 'bowl')} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white">
                <option value="">—</option>
                <option value="bat">Bat</option>
                <option value="bowl">Bowl</option>
              </select>
            </label>
            <label className="text-xs text-slate-500">
              Winner Team
              <select value={winnerTeamId} onChange={(e) => setWinnerTeamId(e.target.value)} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white">
                <option value="">— None / Tie —</option>
                <option value={editing.teamAId}>{editing.teamAName || editing.teamAShort}</option>
                <option value={editing.teamBId}>{editing.teamBName || editing.teamBShort}</option>
              </select>
            </label>
            <label className="text-xs text-slate-500 sm:col-span-2 lg:col-span-3">
              Result Text
              <input value={resultText} onChange={(e) => setResultText(e.target.value)} maxLength={160} placeholder="e.g. ASTRA won by 119 runs" className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white" />
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-900/8 pt-3 dark:border-white/10">
            <button type="button" onClick={() => setEditing(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold dark:border-white/15">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white">
              {saving ? 'Saving...' : 'Save Match'}
            </button>
          </div>
        </form>
      )}

      <div className="glass-panel overflow-hidden rounded-[22px]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-900/8 text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 font-medium">Match</th>
                <th className="px-3 py-3 font-medium">Date &amp; Time</th>
                <th className="hidden px-3 py-3 font-medium md:table-cell">Ground / Duties</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/6 dark:divide-white/6">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-500">
                    No matches match your filter.
                  </td>
                </tr>
              ) : (
                filtered.map((m) => (
                  <tr key={m.id} className="transition hover:bg-slate-900/3 dark:hover:bg-white/4">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex -space-x-1.5">
                          <TeamBadge team={teams.find((t) => t.id === m.teamAId) || null} teamId={m.teamAId} shortCode={m.teamAShort} size="xs" />
                          <TeamBadge team={teams.find((t) => t.id === m.teamBId) || null} teamId={m.teamBId} shortCode={m.teamBShort} size="xs" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-900 dark:text-white">{m.title}</p>
                          <p className="truncate text-xs text-slate-500">
                            {m.roundLabel || `${m.oversLimit} ov`}
                            {m.resultText ? ` · ${m.resultText}` : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {m.scheduledAt || 'TBD'}
                    </td>
                    <td className="hidden max-w-[240px] truncate px-3 py-3 text-xs text-slate-500 md:table-cell">
                      {m.venue || 'TBD'}{m.umpireName ? ` · ${m.umpireName}` : ''}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-xs font-semibold capitalize">
                      <span
                        className={
                          m.status === 'completed'
                            ? 'text-blue-600 dark:text-[#38BDF8]'
                            : m.status === 'live'
                            ? 'text-emerald-600 dark:text-[#39FF88]'
                            : 'text-slate-500 dark:text-slate-400'
                        }
                      >
                        {m.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setUploadMatchId(m.id)}
                          title="Upload official PDF or JSON scorecard"
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:text-[#39FF88]"
                        >
                          <FileUp className="h-3.5 w-3.5" /> Scorecard
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(m)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold hover:bg-slate-900/5 dark:border-white/15 dark:hover:bg-white/10"
                        >
                          <Edit3 className="h-3.5 w-3.5" /> Edit
                        </button>
                        {confirmDeleteId === m.id ? (
                          <button
                            type="button"
                            onClick={() => handleDelete(m.id)}
                            className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(m.id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                            aria-label={`Delete ${m.title}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ScorecardUploadModal
        open={uploadMatchId !== null}
        initialMatchId={uploadMatchId}
        onClose={() => setUploadMatchId(null)}
      />
    </div>
  );
}
