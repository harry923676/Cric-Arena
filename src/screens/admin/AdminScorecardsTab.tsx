import { useEffect, useMemo, useState } from 'react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { Download, FileUp, Save } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { db } from '../../lib/firebase';
import { formatOvers } from '../../lib/cricketEngine';
import { sortMatchesBySequence } from '../../lib/matchSorting';
import { ScorecardUploadModal } from '../../components/ScorecardUploadModal';
import type { OfficialInningsCard, OfficialScorecard } from '../../types';

function recalcBatterStrikeRate(runs: number, balls: number): number {
  return balls > 0 ? Number(((runs / balls) * 100).toFixed(2)) : 0;
}

function recalcBowlerStats(runs: number, wickets: number, balls: number) {
  const economy = balls > 0 ? Number(((runs / balls) * 6).toFixed(2)) : 0;
  const average = wickets > 0 ? Number((runs / wickets).toFixed(2)) : null;
  const bowlingStrikeRate = wickets > 0 ? Number((balls / wickets).toFixed(2)) : null;
  return { economy, average, bowlingStrikeRate };
}

export function AdminScorecardsTab() {
  const { matches, showToast } = useApp();
  const scorecardMatches = useMemo(() => sortMatchesBySequence(matches), [matches]);

  const [selectedMatchId, setSelectedMatchId] = useState<string>(scorecardMatches[0]?.id || '');
  const [selectedInn, setSelectedInn] = useState<1 | 2>(1);
  const [resultText, setResultText] = useState('');
  const [winnerTeamId, setWinnerTeamId] = useState('');
  const [playerOfMatch, setPlayerOfMatch] = useState('');
  const [scorerName, setScorerName] = useState('');
  const [draftCard, setDraftCard] = useState<OfficialScorecard | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);

  const selectedMatch = scorecardMatches.find((m) => m.id === selectedMatchId) || scorecardMatches[0] || null;

  useEffect(() => {
    if (!selectedMatch) return;
    if (selectedMatch.id !== selectedMatchId) setSelectedMatchId(selectedMatch.id);
    setResultText(selectedMatch.resultText || '');
    setWinnerTeamId(selectedMatch.winnerTeamId || '');
    setPlayerOfMatch(selectedMatch.playerOfMatch || '');
    setScorerName(selectedMatch.scorerName || '');
    setDraftCard(
      selectedMatch.officialScorecard
        ? (JSON.parse(JSON.stringify(selectedMatch.officialScorecard)) as OfficialScorecard)
        : null
    );
  }, [selectedMatch?.id, selectedMatch?.officialScorecard]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleExportJson = () => {
    if (!selectedMatch?.officialScorecard) return;
    const payload = {
      matchId: selectedMatch.id,
      title: selectedMatch.title,
      dateIso: selectedMatch.scheduledAt?.slice(0, 10),
      venue: selectedMatch.venue,
      city: selectedMatch.city,
      tossDecision: selectedMatch.tossDecision || '',
      resultText: selectedMatch.resultText || '',
      scorerName: selectedMatch.scorerName || '',
      playerOfMatch: selectedMatch.playerOfMatch || '',
      officialScorecard: selectedMatch.officialScorecard,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `scorecard-${selectedMatch.id}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const activeInn: OfficialInningsCard | null = draftCard
    ? selectedInn === 1
      ? draftCard.innings1
      : draftCard.innings2
    : null;

  const updateActiveInn = (patch: Partial<OfficialInningsCard>) => {
    if (!draftCard) return;
    const key = selectedInn === 1 ? 'innings1' : 'innings2';
    setDraftCard({ ...draftCard, [key]: { ...draftCard[key], ...patch } });
  };

  const handleSave = async () => {
    if (!selectedMatch) return;
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        resultText: resultText.trim().slice(0, 160),
        winnerTeamId: winnerTeamId.trim().slice(0, 128),
        playerOfMatch: playerOfMatch.trim().slice(0, 80),
        scorerName: scorerName.trim().slice(0, 64),
        updatedAt: serverTimestamp(),
      };

      if (draftCard) {
        const finalizeInn = (inn: OfficialInningsCard): OfficialInningsCard => {
          const oversFmt = formatOvers(inn.legalBalls, selectedMatch.ballsPerOver || 6);
          const rr = inn.legalBalls > 0 ? Number(((inn.runs / inn.legalBalls) * 6).toFixed(2)) : 0;
          const extrasTotal =
            inn.extras.wides +
            inn.extras.noBalls +
            inn.extras.byes +
            inn.extras.legByes +
            inn.extras.penalties;
          return {
            ...inn,
            oversFormatted: oversFmt,
            runRate: rr,
            extras: { ...inn.extras, total: extrasTotal },
            batters: inn.batters.map((b) => ({
              ...b,
              strikeRate: recalcBatterStrikeRate(b.runs, b.balls),
            })),
            bowlers: inn.bowlers.map((bw) => {
              const calc = recalcBowlerStats(bw.runs, bw.wickets, bw.balls);
              return {
                ...bw,
                overs: formatOvers(bw.balls, selectedMatch.ballsPerOver || 6),
                ...calc,
              };
            }),
          };
        };

        const i1 = finalizeInn(draftCard.innings1);
        const i2 = finalizeInn(draftCard.innings2);
        const nextCard: OfficialScorecard = { ...draftCard, innings1: i1, innings2: i2 };
        payload.officialScorecard = nextCard;
        payload.summary = {
          ...(selectedMatch.summary || {}),
          innings1Score: `${i1.runs}/${i1.wickets}`,
          innings1Overs: i1.oversFormatted,
          innings2Score: `${i2.runs}/${i2.wickets}`,
          innings2Overs: i2.oversFormatted,
          innings1Runs: i1.runs,
          innings1Balls: i1.legalBalls,
          innings1Wickets: i1.wickets,
          innings1AllOut: i1.wickets >= 10,
          innings1BowlerWickets: i1.bowlers.reduce((sum, bw) => sum + (bw.wickets || 0), 0),
          innings2Runs: i2.runs,
          innings2Balls: i2.legalBalls,
          innings2Wickets: i2.wickets,
          innings2AllOut: i2.wickets >= 10,
          innings2BowlerWickets: i2.bowlers.reduce((sum, bw) => sum + (bw.wickets || 0), 0),
          innings1TeamId: i1.teamId,
          innings2TeamId: i2.teamId,
          target: i1.runs + 1,
        };
      }

      await updateDoc(doc(db, 'matches', selectedMatch.id), payload);
      showToast(`Scorecard & result saved for ${selectedMatch.title}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save scorecard.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (scorecardMatches.length === 0) {
    return (
      <div className="glass-panel rounded-[22px] p-10 text-center text-sm text-slate-500">
        No matches available yet. Create or import a match first.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          value={selectedMatch?.id || ''}
          onChange={(e) => setSelectedMatchId(e.target.value)}
          className="glass-input min-w-[260px] flex-1 rounded-xl px-3.5 py-2.5 text-sm font-medium outline-none"
        >
          {scorecardMatches.map((m) => (
            <option key={m.id} value={m.id}>
              [{m.status.toUpperCase()}] {m.title} ({m.scheduledAt?.slice(0, 10) || 'TBD'})
            </option>
          ))}
        </select>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="inline-flex whitespace-nowrap shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-500 dark:bg-[#39FF88] dark:text-[#070E1A]"
          >
            <FileUp className="h-3.5 w-3.5" />
            Upload Scorecard (PDF / JSON)
          </button>
          {selectedMatch?.officialScorecard && (
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex whitespace-nowrap shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold hover:bg-slate-900/5 dark:border-white/15 dark:hover:bg-white/10"
            >
              <Download className="h-3.5 w-3.5" />
              Export JSON
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex whitespace-nowrap shrink-0 items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Saving...' : 'Save Scorecard'}
          </button>
        </div>
      </div>

      {selectedMatch && !draftCard && (
        <div className="glass-panel flex flex-col items-start justify-between gap-4 rounded-[22px] border border-emerald-500/30 bg-emerald-500/10 p-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              No official scorecard uploaded for {selectedMatch.title}
            </p>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              If live scoring was missed and this match is completed, upload the CricHeroes PDF or JSON scorecard to fill in full batting, bowling, extras, fall of wickets, and player career stats automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="inline-flex whitespace-nowrap shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white dark:bg-[#39FF88] dark:text-[#070E1A]"
          >
            <FileUp className="h-3.5 w-3.5" /> Upload Now
          </button>
        </div>
      )}

      {selectedMatch && (
        <div className="glass-panel rounded-[22px] p-5 space-y-4">
          <h3 className="font-display text-base font-bold">Match Result &amp; Honors</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-xs text-slate-500 sm:col-span-2">
              Result Text
              <input value={resultText} onChange={(e) => setResultText(e.target.value)} maxLength={160} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500">
              Winner Team
              <select value={winnerTeamId} onChange={(e) => setWinnerTeamId(e.target.value)} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white">
                <option value="">— Tie / NR —</option>
                <option value={selectedMatch.teamAId}>{selectedMatch.teamAName}</option>
                <option value={selectedMatch.teamBId}>{selectedMatch.teamBName}</option>
              </select>
            </label>
            <label className="text-xs text-slate-500">
              Player of the Match
              <input value={playerOfMatch} onChange={(e) => setPlayerOfMatch(e.target.value)} maxLength={80} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500 sm:col-span-2">
              Scorer Name
              <input value={scorerName} onChange={(e) => setScorerName(e.target.value)} maxLength={64} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white" />
            </label>
          </div>
        </div>
      )}

      {draftCard && activeInn && (
        <div className="glass-panel rounded-[22px] p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="glass-segmented flex items-center gap-1 rounded-xl p-1">
              {[1, 2].map((innNum) => {
                const inn = innNum === 1 ? draftCard.innings1 : draftCard.innings2;
                return (
                  <button
                    key={innNum}
                    type="button"
                    onClick={() => setSelectedInn(innNum as 1 | 2)}
                    className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      selectedInn === innNum
                        ? 'glass-segmented-active text-slate-900 dark:text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {inn.teamName} ({inn.runs}/{inn.wickets})
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-slate-500">Totals update Cric-Arena Points Table &amp; NRR automatically on save.</p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            <label className="text-xs text-slate-500">
              Runs
              <input type="number" min={0} value={activeInn.runs} onChange={(e) => updateActiveInn({ runs: Math.max(0, Number(e.target.value) || 0) })} className="glass-input mt-1 w-full rounded-xl px-2.5 py-1.5 font-mono text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500">
              Wickets
              <input type="number" min={0} max={10} value={activeInn.wickets} onChange={(e) => updateActiveInn({ wickets: Math.max(0, Math.min(10, Number(e.target.value) || 0)) })} className="glass-input mt-1 w-full rounded-xl px-2.5 py-1.5 font-mono text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500">
              Legal Balls
              <input type="number" min={0} value={activeInn.legalBalls} onChange={(e) => updateActiveInn({ legalBalls: Math.max(0, Number(e.target.value) || 0) })} className="glass-input mt-1 w-full rounded-xl px-2.5 py-1.5 font-mono text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500">
              Wides
              <input type="number" min={0} value={activeInn.extras.wides} onChange={(e) => updateActiveInn({ extras: { ...activeInn.extras, wides: Math.max(0, Number(e.target.value) || 0) } })} className="glass-input mt-1 w-full rounded-xl px-2.5 py-1.5 font-mono text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500">
              No Balls
              <input type="number" min={0} value={activeInn.extras.noBalls} onChange={(e) => updateActiveInn({ extras: { ...activeInn.extras, noBalls: Math.max(0, Number(e.target.value) || 0) } })} className="glass-input mt-1 w-full rounded-xl px-2.5 py-1.5 font-mono text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500">
              Byes
              <input type="number" min={0} value={activeInn.extras.byes} onChange={(e) => updateActiveInn({ extras: { ...activeInn.extras, byes: Math.max(0, Number(e.target.value) || 0) } })} className="glass-input mt-1 w-full rounded-xl px-2.5 py-1.5 font-mono text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500">
              Leg Byes
              <input type="number" min={0} value={activeInn.extras.legByes} onChange={(e) => updateActiveInn({ extras: { ...activeInn.extras, legByes: Math.max(0, Number(e.target.value) || 0) } })} className="glass-input mt-1 w-full rounded-xl px-2.5 py-1.5 font-mono text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500">
              Captain
              <input value={activeInn.captainName} onChange={(e) => updateActiveInn({ captainName: e.target.value })} className="glass-input mt-1 w-full rounded-xl px-2.5 py-1.5 text-sm text-slate-900 dark:text-white" />
            </label>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-slate-500">Batting Rows</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-900/8 text-slate-500 dark:border-white/10">
                  <tr>
                    <th className="py-2 pr-2 font-medium">Batter</th>
                    <th className="px-2 py-2 font-medium">Dismissal</th>
                    <th className="px-2 py-2 font-medium">R</th>
                    <th className="px-2 py-2 font-medium">B</th>
                    <th className="px-2 py-2 font-medium">4s</th>
                    <th className="px-2 py-2 font-medium">6s</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900/5 dark:divide-white/5">
                  {activeInn.batters.map((b, idx) => (
                    <tr key={`bat-${idx}`}>
                      <td className="py-1.5 pr-2">
                        <input
                          value={b.name}
                          onChange={(e) => {
                            const batters = [...activeInn.batters];
                            batters[idx] = { ...b, name: e.target.value };
                            updateActiveInn({ batters });
                          }}
                          className="glass-input w-40 rounded-lg px-2 py-1 text-xs text-slate-900 dark:text-white"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          value={b.dismissal}
                          onChange={(e) => {
                            const batters = [...activeInn.batters];
                            batters[idx] = { ...b, dismissal: e.target.value };
                            updateActiveInn({ batters });
                          }}
                          className="glass-input w-44 rounded-lg px-2 py-1 text-xs text-slate-900 dark:text-white"
                        />
                      </td>
                      {(['runs', 'balls', 'fours', 'sixes'] as const).map((field) => (
                        <td key={field} className="px-1 py-1.5">
                          <input
                            type="number"
                            min={0}
                            value={b[field]}
                            onChange={(e) => {
                              const batters = [...activeInn.batters];
                              batters[idx] = { ...b, [field]: Math.max(0, Number(e.target.value) || 0) };
                              updateActiveInn({ batters });
                            }}
                            className="glass-input w-14 rounded-lg px-2 py-1 font-mono text-xs text-slate-900 dark:text-white"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-slate-500">Bowling Rows</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-900/8 text-slate-500 dark:border-white/10">
                  <tr>
                    <th className="py-2 pr-2 font-medium">Bowler</th>
                    <th className="px-2 py-2 font-medium">Balls</th>
                    <th className="px-2 py-2 font-medium">M</th>
                    <th className="px-2 py-2 font-medium">R</th>
                    <th className="px-2 py-2 font-medium">W</th>
                    <th className="px-2 py-2 font-medium">WD</th>
                    <th className="px-2 py-2 font-medium">NB</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900/5 dark:divide-white/5">
                  {activeInn.bowlers.map((bw, idx) => (
                    <tr key={`bowl-${idx}`}>
                      <td className="py-1.5 pr-2">
                        <input
                          value={bw.name}
                          onChange={(e) => {
                            const bowlers = [...activeInn.bowlers];
                            bowlers[idx] = { ...bw, name: e.target.value };
                            updateActiveInn({ bowlers });
                          }}
                          className="glass-input w-44 rounded-lg px-2 py-1 text-xs text-slate-900 dark:text-white"
                        />
                      </td>
                      {(['balls', 'maidens', 'runs', 'wickets', 'wides', 'noBalls'] as const).map((field) => (
                        <td key={field} className="px-1 py-1.5">
                          <input
                            type="number"
                            min={0}
                            value={bw[field]}
                            onChange={(e) => {
                              const bowlers = [...activeInn.bowlers];
                              bowlers[idx] = { ...bw, [field]: Math.max(0, Number(e.target.value) || 0) };
                              updateActiveInn({ bowlers });
                            }}
                            className="glass-input w-14 rounded-lg px-2 py-1 font-mono text-xs text-slate-900 dark:text-white"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <ScorecardUploadModal
        open={uploadOpen}
        initialMatchId={selectedMatch?.id}
        onClose={() => setUploadOpen(false)}
        onSaved={(mid) => setSelectedMatchId(mid)}
      />
    </div>
  );
}
