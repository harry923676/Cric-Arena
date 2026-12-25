import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  FileUp,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { sortMatchesBySequence } from '../lib/matchSorting';
import {
  autoMatchFixture,
  parseScorecardFile,
  resolveTeamIdFromName,
  saveUploadedScorecardToFirestore,
  type ParsedScorecardUpload,
} from '../lib/scorecardPdfParser';
import type { MatchDoc } from '../types';

interface ScorecardUploadModalProps {
  open: boolean;
  initialMatchId?: string | null;
  onClose: () => void;
  onSaved?: (matchId: string) => void;
}

export function ScorecardUploadModal({
  open,
  initialMatchId,
  onClose,
  onSaved,
}: ScorecardUploadModalProps) {
  const { matches, players, teams, isAdmin, showToast } = useApp();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const sortedMatches = useMemo(() => sortMatchesBySequence(matches), [matches]);

  const [dragging, setDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState('');
  const [parsed, setParsed] = useState<ParsedScorecardUpload | null>(null);

  const [selectedMatchId, setSelectedMatchId] = useState<string>('');
  const [autoMatched, setAutoMatched] = useState(false);
  const [resultText, setResultText] = useState('');
  const [winnerTeamId, setWinnerTeamId] = useState('');
  const [tossWinnerId, setTossWinnerId] = useState('');
  const [tossDecision, setTossDecision] = useState<'bat' | 'bowl' | ''>('');
  const [playerOfMatch, setPlayerOfMatch] = useState('');
  const [scorerName, setScorerName] = useState('');
  const [updatePlayerStats, setUpdatePlayerStats] = useState(true);
  const [showRowsPreview, setShowRowsPreview] = useState(false);
  const [previewInn, setPreviewInn] = useState<1 | 2>(1);
  const [saving, setSaving] = useState(false);

  const selectedMatch: MatchDoc | null = useMemo(
    () => sortedMatches.find((m) => m.id === selectedMatchId) || null,
    [sortedMatches, selectedMatchId]
  );

  useEffect(() => {
    if (!open) return;
    setParseError('');
    setParsed(null);
    setAutoMatched(false);
    setShowRowsPreview(false);
    setPreviewInn(1);
    setUpdatePlayerStats(true);
    setSelectedMatchId(initialMatchId || sortedMatches.find((m) => m.status !== 'completed')?.id || sortedMatches[0]?.id || '');
  }, [open, initialMatchId]); // eslint-disable-line react-hooks/exhaustive-deps

  const hydrateFromParsed = (data: ParsedScorecardUpload, target: MatchDoc | null) => {
    setResultText(data.resultText || target?.resultText || '');
    setScorerName(data.scorerName || target?.scorerName || '');
    setPlayerOfMatch(data.playerOfMatch || target?.playerOfMatch || '');
    if (target) {
      setWinnerTeamId(resolveTeamIdFromName(data.winnerTeamName, target) || target.winnerTeamId || '');
      setTossWinnerId(resolveTeamIdFromName(data.tossTeamName, target) || target.tossWinnerId || '');
      setTossDecision(data.tossDecision || target.tossDecision || '');
    } else {
      setWinnerTeamId('');
      setTossWinnerId('');
      setTossDecision(data.tossDecision || '');
    }
  };

  const handleFile = async (file: File | undefined | null) => {
    if (!file) return;
    setParseError('');
    setParsing(true);
    try {
      const result = await parseScorecardFile(file);
      setParsed(result);
      let target: MatchDoc | null = null;
      if (initialMatchId) {
        target = sortedMatches.find((m) => m.id === initialMatchId) || null;
        setAutoMatched(false);
      } else {
        target = autoMatchFixture(result, sortedMatches);
        setAutoMatched(Boolean(target));
        if (!target) {
          target = sortedMatches.find((m) => m.status !== 'completed') || sortedMatches[0] || null;
        }
      }
      setSelectedMatchId(target?.id || '');
      hydrateFromParsed(result, target);
    } catch (err) {
      setParsed(null);
      setParseError(err instanceof Error ? err.message : 'Unable to parse scorecard file.');
    } finally {
      setParsing(false);
    }
  };

  const handleMatchChange = (nextId: string) => {
    setSelectedMatchId(nextId);
    setAutoMatched(false);
    const nextMatch = sortedMatches.find((m) => m.id === nextId) || null;
    if (parsed && nextMatch) {
      hydrateFromParsed(parsed, nextMatch);
    }
  };

  const handleSave = async () => {
    if (!isAdmin) {
      showToast('Admin access required to upload official scorecards.', 'error');
      return;
    }
    if (!parsed || !selectedMatch) {
      showToast('Please upload a scorecard file and choose a target match.', 'error');
      return;
    }
    setSaving(true);
    try {
      const { playersUpdated } = await saveUploadedScorecardToFirestore(
        selectedMatch,
        parsed,
        matches,
        players,
        teams,
        {
          resultText,
          winnerTeamId,
          tossWinnerId,
          tossDecision,
          playerOfMatch,
          scorerName,
          updatePlayerStats,
        }
      );
      showToast(
        playersUpdated > 0
          ? `Scorecard uploaded for ${selectedMatch.title} (${playersUpdated} players updated)!`
          : `Scorecard uploaded and ${selectedMatch.title} marked completed!`,
        'success'
      );
      onSaved?.(selectedMatch.id);
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save uploaded scorecard.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  const previewCard = parsed ? (previewInn === 1 ? parsed.scorecard.innings1 : parsed.scorecard.innings2) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="glass-modal flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-[26px] border border-white/20 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-900/10 px-6 py-4 dark:border-white/10">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-[#39FF88]">
              <FileUp className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Upload Official Scorecard
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Missed live scoring for a completed match? Upload a CricHeroes PDF or JSON scorecard to update results, stats &amp; standings.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-900/5 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
            aria-label="Close upload modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {!parsed ? (
            <>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  handleFile(e.dataTransfer.files?.[0]);
                }}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                }}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition ${
                  dragging
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : 'border-slate-300/80 hover:border-blue-500/60 hover:bg-blue-500/5 dark:border-white/15 dark:hover:border-[#39FF88]/50 dark:hover:bg-[#39FF88]/5'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.json,application/pdf,application/json"
                  className="hidden"
                  onChange={(e) => {
                    handleFile(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                {parsing ? (
                  <>
                    <Loader2 className="h-10 w-10 animate-spin text-blue-600 dark:text-[#39FF88]" />
                    <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-white">
                      Parsing scorecard locally in your browser...
                    </p>
                  </>
                ) : (
                  <>
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-600 dark:bg-[#39FF88]/10 dark:text-[#39FF88]">
                      <Upload className="h-6 w-6" />
                    </div>
                    <p className="mt-3 font-display text-base font-bold text-slate-900 dark:text-white">
                      Drop Scorecard PDF or JSON here
                    </p>
                    <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
                      Supports official CricHeroes clean scorecard PDFs (batting, bowling, extras, fall of wickets, playing squad, toss &amp; scorer) or exported Cric-Arena JSON scorecards.
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white dark:bg-[#39FF88] dark:text-[#070E1A]">
                      <FileText className="h-3.5 w-3.5" /> Browse File
                    </span>
                  </>
                )}
              </div>

              {parseError && (
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-600 dark:text-rose-300">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{parseError}</span>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-4">
              {/* File badge */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-[#39FF88]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span className="truncate">{parsed.sourceName}</span>
                  <span className="font-mono uppercase opacity-75">· {parsed.sourceType}</span>
                  {parsed.dateIso && <span className="font-mono opacity-75">· {parsed.dateIso}</span>}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setParsed(null);
                    setParseError('');
                  }}
                  className="text-xs font-semibold text-slate-600 underline hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                >
                  Choose another file
                </button>
              </div>

              {/* Warnings */}
              {parsed.warnings.length > 0 && (
                <div className="space-y-1 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-700 dark:text-amber-300">
                  {parsed.warnings.map((w, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Target match */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Target Match to Update
                  </label>
                  {autoMatched && (
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-[#39FF88]">
                      Auto-matched by teams &amp; date
                    </span>
                  )}
                </div>
                <select
                  value={selectedMatchId}
                  onChange={(e) => handleMatchChange(e.target.value)}
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none dark:text-white"
                >
                  {sortedMatches.map((m) => (
                    <option key={m.id} value={m.id}>
                      [{m.status.toUpperCase()}] {m.title} · {m.scheduledAt || 'No date'}
                    </option>
                  ))}
                </select>
                {selectedMatch && selectedMatch.status === 'completed' && selectedMatch.officialScorecard && (
                  <p className="text-[11px] text-amber-600 dark:text-amber-300">
                    This match already has an official scorecard. Saving will replace it with the uploaded scorecard.
                  </p>
                )}
              </div>

              {/* Innings Score Cards */}
              <div className="grid gap-3 sm:grid-cols-2">
                {[parsed.scorecard.innings1, parsed.scorecard.innings2].map((inn) => (
                  <div key={inn.innings} className="rounded-2xl border border-slate-900/8 bg-slate-900/3 p-4 dark:border-white/10 dark:bg-white/4">
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-slate-800 dark:text-white">{inn.teamName}</span>
                      <span>Innings {inn.innings}</span>
                    </div>
                    <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                      {inn.runs}/{inn.wickets}
                      <span className="ml-2 text-xs font-normal text-slate-500">({inn.oversFormatted} ov)</span>
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      {inn.batters.length} batters · {inn.bowlers.length} bowlers · Extras {inn.extras.total} · {inn.fallOfWickets.length} FoW
                    </p>
                  </div>
                ))}
              </div>

              {/* Editable Match Metadata */}
              {selectedMatch && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-xs text-slate-500 sm:col-span-2">
                    Result Text
                    <input
                      value={resultText}
                      onChange={(e) => setResultText(e.target.value)}
                      maxLength={160}
                      placeholder="e.g. AKASH won by 23 runs"
                      className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 outline-none dark:text-white"
                    />
                  </label>
                  <label className="text-xs text-slate-500">
                    Winner Team
                    <select
                      value={winnerTeamId}
                      onChange={(e) => setWinnerTeamId(e.target.value)}
                      className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 outline-none dark:text-white"
                    >
                      <option value="">— Tie / No Result —</option>
                      <option value={selectedMatch.teamAId}>{selectedMatch.teamAName || selectedMatch.teamAShort}</option>
                      <option value={selectedMatch.teamBId}>{selectedMatch.teamBName || selectedMatch.teamBShort}</option>
                    </select>
                  </label>
                  <label className="text-xs text-slate-500">
                    Player of the Match
                    <input
                      value={playerOfMatch}
                      onChange={(e) => setPlayerOfMatch(e.target.value)}
                      maxLength={80}
                      className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 outline-none dark:text-white"
                    />
                  </label>
                  <label className="text-xs text-slate-500">
                    Toss Winner
                    <select
                      value={tossWinnerId}
                      onChange={(e) => setTossWinnerId(e.target.value)}
                      className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 outline-none dark:text-white"
                    >
                      <option value="">— Not set —</option>
                      <option value={selectedMatch.teamAId}>{selectedMatch.teamAName || selectedMatch.teamAShort}</option>
                      <option value={selectedMatch.teamBId}>{selectedMatch.teamBName || selectedMatch.teamBShort}</option>
                    </select>
                  </label>
                  <label className="text-xs text-slate-500">
                    Toss Decision
                    <select
                      value={tossDecision}
                      onChange={(e) => setTossDecision(e.target.value as 'bat' | 'bowl' | '')}
                      className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 outline-none dark:text-white"
                    >
                      <option value="">—</option>
                      <option value="bat">Bat</option>
                      <option value="bowl">Bowl</option>
                    </select>
                  </label>
                  <label className="text-xs text-slate-500 sm:col-span-2">
                    Scorer Name
                    <input
                      value={scorerName}
                      onChange={(e) => setScorerName(e.target.value)}
                      maxLength={64}
                      className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 outline-none dark:text-white"
                    />
                  </label>
                </div>
              )}

              {/* Toggleable Parsed Rows Preview */}
              <div className="rounded-2xl border border-slate-900/8 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setShowRowsPreview((v) => !v)}
                  className="flex w-full items-center justify-between px-4 py-3 text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  <span>Preview Parsed Batting &amp; Bowling Rows</span>
                  {showRowsPreview ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>
                {showRowsPreview && previewCard && (
                  <div className="border-t border-slate-900/8 px-4 pb-4 pt-3 space-y-3 dark:border-white/10">
                    <div className="glass-segmented inline-flex gap-1 rounded-xl p-1">
                      {[1, 2].map((n) => {
                        const card = n === 1 ? parsed.scorecard.innings1 : parsed.scorecard.innings2;
                        return (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setPreviewInn(n as 1 | 2)}
                            className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                              previewInn === n
                                ? 'glass-segmented-active text-slate-900 dark:text-white'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {card.teamName} ({card.runs}/{card.wickets})
                          </button>
                        );
                      })}
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-900/8 text-slate-500 dark:border-white/10">
                          <tr>
                            <th className="py-1.5 pr-2 font-medium">Batter</th>
                            <th className="px-2 py-1.5 font-medium">Status</th>
                            <th className="px-2 py-1.5 text-right font-medium">R</th>
                            <th className="px-2 py-1.5 text-right font-medium">B</th>
                            <th className="px-2 py-1.5 text-right font-medium">4s</th>
                            <th className="px-2 py-1.5 text-right font-medium">6s</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-900/5 dark:divide-white/5">
                          {previewCard.batters.map((b, i) => (
                            <tr key={i}>
                              <td className="py-1.5 pr-2 font-medium text-slate-800 dark:text-slate-100">{b.name}</td>
                              <td className="px-2 py-1.5 text-slate-500">{b.dismissal}</td>
                              <td className="px-2 py-1.5 text-right font-mono font-semibold">{b.runs}</td>
                              <td className="px-2 py-1.5 text-right font-mono">{b.balls}</td>
                              <td className="px-2 py-1.5 text-right font-mono">{b.fours}</td>
                              <td className="px-2 py-1.5 text-right font-mono">{b.sixes}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-900/8 text-slate-500 dark:border-white/10">
                          <tr>
                            <th className="py-1.5 pr-2 font-medium">Bowler</th>
                            <th className="px-2 py-1.5 text-right font-medium">O</th>
                            <th className="px-2 py-1.5 text-right font-medium">M</th>
                            <th className="px-2 py-1.5 text-right font-medium">R</th>
                            <th className="px-2 py-1.5 text-right font-medium">W</th>
                            <th className="px-2 py-1.5 text-right font-medium">Econ</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-900/5 dark:divide-white/5">
                          {previewCard.bowlers.map((bw, i) => (
                            <tr key={i}>
                              <td className="py-1.5 pr-2 font-medium text-slate-800 dark:text-slate-100">{bw.name}</td>
                              <td className="px-2 py-1.5 text-right font-mono">{bw.overs}</td>
                              <td className="px-2 py-1.5 text-right font-mono">{bw.maidens}</td>
                              <td className="px-2 py-1.5 text-right font-mono">{bw.runs}</td>
                              <td className="px-2 py-1.5 text-right font-mono font-semibold">{bw.wickets}</td>
                              <td className="px-2 py-1.5 text-right font-mono">{bw.economy.toFixed(2)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

              {/* Player stats toggle */}
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-900/8 bg-slate-900/3 px-4 py-3 text-xs dark:border-white/10 dark:bg-white/4">
                <input
                  type="checkbox"
                  checked={updatePlayerStats}
                  onChange={(e) => setUpdatePlayerStats(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded accent-blue-600 dark:accent-[#39FF88]"
                />
                <span>
                  <span className="font-semibold text-slate-800 dark:text-white">
                    Update squad player career stats
                  </span>
                  <span className="mt-0.5 block text-slate-500 dark:text-slate-400">
                    Recomputes runs, wickets, overs, strike rates, fifties, hundreds &amp; best bowling for both teams from all completed official scorecards (no double counting).
                  </span>
                </span>
              </label>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-slate-900/10 px-6 py-4 dark:border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-900/5 dark:border-white/15 dark:text-slate-300 dark:hover:bg-white/10"
          >
            Cancel
          </button>
          {parsed && (
            <button
              type="button"
              disabled={saving || !selectedMatch}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white transition hover:bg-emerald-500 disabled:opacity-50 dark:bg-[#39FF88] dark:text-[#070E1A]"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
              {saving ? 'Saving...' : 'Save & Mark Completed'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
