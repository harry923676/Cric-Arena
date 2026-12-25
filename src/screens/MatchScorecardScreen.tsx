import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { BarChart3, Check, Copy, Download, FileUp, Play, Share2, Trophy, X, Zap } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useMatchEvents } from '../hooks/useMatchEvents';
import { formatBallBadge } from '../lib/cricketEngine';
import { resolveDisplayedPotm } from '../lib/playerOfMatch';
import { downloadPosterPng } from '../lib/exportPoster';
import { TeamBadge } from '../components/TeamBadge';
import { ScorecardUploadModal } from '../components/ScorecardUploadModal';

export function MatchScorecardScreen() {
  const { user, isAdmin, matches, teams, activeMatchId, navigate, triggerSticker, showToast } = useApp();
  const match = useMemo(
    () => matches.find((m) => m.id === activeMatchId) || matches[0] || null,
    [matches, activeMatchId]
  );
  const { inn1, inn2, loading } = useMatchEvents(match);
  const [selectedInn, setSelectedInn] = useState<1 | 2>(1);
  const [showShare, setShowShare] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const shareUrl = match ? `${window.location.origin}/?match=${match.id}` : window.location.origin;

  useEffect(() => {
    if (!showShare || !match) return;
    QRCode.toDataURL(shareUrl, { width: 220, margin: 2, color: { dark: '#070E1A', light: '#FFFFFF' } })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [showShare, shareUrl, match]);

  if (!match) {
    return (
      <div className="glass-panel rounded-[22px] p-12 text-center">
        <p className="font-display text-lg font-bold">No match selected</p>
        <button type="button" onClick={() => navigate('live-matches')} className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white">
          Browse Matches
        </button>
      </div>
    );
  }

  const official = match.officialScorecard && inn1.activeEvents.length === 0 ? match.officialScorecard : null;
  const dispInn1 = official ? official.innings1 : inn1;
  const dispInn2 = official ? official.innings2 : inn2;
  const activeOfficial = official ? (selectedInn === 1 ? official.innings1 : official.innings2) : null;
  const active = selectedInn === 1 ? inn1 : inn2;
  const activeRuns = activeOfficial ? activeOfficial.runs : active.runs;
  const activeWickets = activeOfficial ? activeOfficial.wickets : active.wickets;
  const activeOvers = activeOfficial ? activeOfficial.oversFormatted : active.oversFormatted;
  const activeExtras = activeOfficial ? activeOfficial.extras : active.extras;
  const activeBatters = activeOfficial
    ? activeOfficial.batters.map((b, i) => ({
        id: `off-b-${i}-${b.name}`,
        name: b.name,
        runs: b.runs,
        balls: b.balls,
        fours: b.fours,
        sixes: b.sixes,
        strikeRate: b.strikeRate,
        isOut: b.isOut,
        isRetiredHurt: Boolean(b.isRetiredHurt),
        dismissalText: b.dismissal,
        isOnStrike: false,
      }))
    : active.batters;
  const activeBowlers = activeOfficial
    ? activeOfficial.bowlers.map((bw, i) => ({
        id: `off-bw-${i}-${bw.name}`,
        name: bw.name,
        overs: bw.overs,
        maidens: bw.maidens,
        runs: bw.runs,
        wickets: bw.wickets,
        economy: bw.economy,
        average: bw.average,
        bowlingStrikeRate: bw.bowlingStrikeRate,
      }))
    : active.bowlers;
  const activeFow = activeOfficial ? activeOfficial.fallOfWickets : active.fallOfWickets;
  const hasInn2 = official ? true : inn2.activeEvents.length > 0;
  const i1TeamId = official ? official.innings1.teamId : (match.summary?.innings1TeamId || match.teamAId);
  const i2TeamId = official ? official.innings2.teamId : (i1TeamId === match.teamAId ? match.teamBId : match.teamAId);
  const i1TeamDoc = teams.find((t) => t.id === i1TeamId) || null;
  const i2TeamDoc = teams.find((t) => t.id === i2TeamId) || null;
  const i1Name = official ? official.innings1.teamName : (i1TeamId === match.teamAId ? match.teamAName : match.teamBName);
  const i2Name = official ? official.innings2.teamName : (i1TeamId === match.teamAId ? match.teamBName : match.teamAName);
  const tossTeamName =
    match.tossWinnerId === match.teamAId
      ? match.teamAName
      : match.tossWinnerId === match.teamBId
      ? match.teamBName
      : '';
  const canScore = Boolean(user && (match.ownerId === user.uid || isAdmin));

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      showToast('Match link copied!', 'success');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast('Unable to copy link.', 'error');
    }
  };

  const handlePoster = () => {
    downloadPosterPng({
      title: match.title,
      subtitle: `${match.format} · ${match.venue || 'Cric-Arena'}`,
      headline: `${dispInn1.runs}/${dispInn1.wickets} vs ${dispInn2.runs}/${dispInn2.wickets}`,
      lines: [
        match.resultText || 'Live Match in Progress',
        `${i1Name}: ${dispInn1.runs}/${dispInn1.wickets} (${dispInn1.oversFormatted} ov)`,
        `${i2Name}: ${dispInn2.runs}/${dispInn2.wickets} (${dispInn2.oversFormatted} ov)`,
        match.playerOfMatch ? `Player of the Match: ${match.playerOfMatch}` : 'Scored live on Cric-Arena',
      ],
      filename: `cric-arena-${match.id}`,
    });
    showToast('Match poster downloaded.', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Broadcast Glass Hero Strip */}
      <div className="rounded-[26px] border border-white/15 bg-[#070E1A]/85 p-6 text-white shadow-2xl backdrop-blur-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
          <div className="flex flex-wrap items-center gap-2">
            <span>{match.format} · {match.oversLimit} ov · {match.venue || 'Arena Ground'}{match.city ? `, ${match.city}` : ''}</span>
            {official && (
              <span className="font-mono text-[10px] font-bold text-[#38BDF8]">
                · OFFICIAL SCORECARD
              </span>
            )}
            {!official && active.isNextBallFreeHit && (
              <span className="inline-flex items-center gap-1 font-bold text-amber-400">
                · <Zap className="h-3.5 w-3.5" /> Free Hit
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('analytics', { matchId: match.id })}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold hover:bg-white/12"
            >
              <BarChart3 className="h-3.5 w-3.5" /> Analytics
            </button>
            <button
              type="button"
              onClick={handlePoster}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold hover:bg-white/12"
            >
              <Download className="h-3.5 w-3.5" /> Poster
            </button>
            <button
              type="button"
              onClick={() => setShowShare(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold hover:bg-white/12"
            >
              <Share2 className="h-3.5 w-3.5" /> Share / QR
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowUpload(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#39FF88]/40 bg-[#39FF88]/15 px-3 py-1.5 text-xs font-semibold text-[#39FF88] hover:bg-[#39FF88]/25"
              >
                <FileUp className="h-3.5 w-3.5" /> {official ? 'Replace Scorecard' : 'Upload Scorecard'}
              </button>
            )}
            {canScore && match.status !== 'completed' && (
              <button
                type="button"
                onClick={() => navigate('scoring', { matchId: match.id })}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#39FF88] px-3 py-1.5 text-xs font-bold text-[#070E1A]"
              >
                <Play className="h-3.5 w-3.5 fill-current" /> Score Live
              </button>
            )}
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="flex items-center gap-3.5">
            <TeamBadge team={i1TeamDoc} teamId={i1TeamId} name={i1Name} shortCode={i1Name} size="lg" />
            <div>
              <p className="text-xs text-slate-400">
                {i1Name}{official?.innings1.captainName ? ` · Capt: ${official.innings1.captainName}` : ''}
              </p>
              <p className="font-mono text-3xl font-bold tabular-nums">
                {dispInn1.runs}/{dispInn1.wickets}
                <span className="ml-2 text-sm font-normal text-slate-400">({dispInn1.oversFormatted} ov)</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3.5">
            <TeamBadge team={i2TeamDoc} teamId={i2TeamId} name={i2Name} shortCode={i2Name} size="lg" />
            <div>
              <p className="text-xs text-slate-400">
                {i2Name}{official?.innings2.captainName ? ` · Capt: ${official.innings2.captainName}` : ''}
              </p>
              <p className="font-mono text-3xl font-bold tabular-nums text-[#39FF88]">
                {hasInn2 ? `${dispInn2.runs}/${dispInn2.wickets}` : 'Yet to bat'}
                {hasInn2 && (
                  <span className="ml-2 text-sm font-normal text-slate-400">({dispInn2.oversFormatted} ov)</span>
                )}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-sm">
          <div>
            <p className="font-semibold text-sky-300">
              {match.resultText || (match.status === 'live' ? `Run Rate: ${active.runRate.toFixed(2)} · Boundary %: ${active.boundaryPct}% · Dot %: ${active.dotPct}%` : 'Match awaiting first delivery')}
            </p>
            {(tossTeamName || match.scorerName) && (
              <p className="mt-1 text-xs text-slate-300">
                {tossTeamName && match.tossDecision ? `Toss: ${tossTeamName} opt to ${match.tossDecision}` : ''}
                {tossTeamName && match.scorerName ? ' · ' : ''}
                {match.scorerName ? `Scorer: ${match.scorerName}` : ''}
              </p>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {(['FOUR', 'SIX', 'WICKET'] as const).map((sk) => (
              <button
                key={sk}
                type="button"
                onClick={() => triggerSticker(sk, 'Spectator cheer')}
                className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold hover:bg-white/20"
              >
                {sk === 'FOUR' ? '4!' : sk === 'SIX' ? '6!' : 'W!'}
              </button>
            ))}
          </div>
        </div>

        {(() => {
          const potm = match.status === 'completed' ? resolveDisplayedPotm(match, [inn1, inn2]) : null;
          if (!potm) return null;
          return (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/30 bg-amber-500/15 px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
                  <Trophy className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-300">
                    Man of the Match
                  </p>
                  <p className="font-display text-base font-bold text-white">{potm.name}</p>
                </div>
              </div>
              {potm.summary && (
                <span className="font-mono text-xs font-bold tabular-nums text-amber-200">
                  {potm.summary}
                </span>
              )}
            </div>
          );
        })()}
      </div>

      {/* macOS Segmented Innings Tabs */}
      <div className="glass-segmented flex w-fit items-center gap-1 rounded-xl p-1">
        <button
          type="button"
          onClick={() => setSelectedInn(1)}
          className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
            selectedInn === 1 ? 'glass-segmented-active text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          {i1Name} Innings
        </button>
        <button
          type="button"
          onClick={() => setSelectedInn(2)}
          className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
            selectedInn === 2 ? 'glass-segmented-active text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          {i2Name} Innings
        </button>
      </div>

      {loading && !official ? (
        <div className="glass-panel h-64 animate-pulse rounded-[22px]" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <div className="glass-panel overflow-hidden rounded-[22px]">
              <div className="border-b border-slate-900/6 px-5 py-3.5 dark:border-white/8">
                <h2 className="font-display text-sm font-bold">Batting Scorecard</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-900/6 text-xs text-slate-500 dark:border-white/8">
                    <tr>
                      <th className="px-5 py-2.5 font-medium">Batter</th>
                      <th className="px-3 py-2.5 text-right font-medium">R</th>
                      <th className="px-3 py-2.5 text-right font-medium">B</th>
                      <th className="px-3 py-2.5 text-right font-medium">4s</th>
                      <th className="px-3 py-2.5 text-right font-medium">6s</th>
                      <th className="px-5 py-2.5 text-right font-medium">SR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-900/6 dark:divide-white/6">
                    {activeBatters.length === 0 ? (
                      <tr><td colSpan={6} className="px-5 py-6 text-center text-xs text-slate-500">No batting records yet.</td></tr>
                    ) : (
                      activeBatters.map((b) => (
                        <tr key={b.id} className="hover:bg-slate-900/3 dark:hover:bg-white/4">
                          <td className="px-5 py-3">
                            <p className="font-semibold text-slate-900 dark:text-white">
                              {b.name}{b.isOnStrike ? ' *' : ''}
                              {!b.isOut && !b.isRetiredHurt && b.balls > 0 && (
                                <span className="ml-1.5 font-mono text-[10px] font-semibold text-emerald-600 dark:text-[#39FF88]">
                                  NO
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{b.dismissalText}</p>
                          </td>
                          <td className="px-3 py-3 text-right font-mono font-bold tabular-nums">{b.runs}</td>
                          <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">{b.balls}</td>
                          <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">{b.fours}</td>
                          <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">{b.sixes}</td>
                          <td className="px-5 py-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">{b.strikeRate.toFixed(1)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-900/6 px-5 py-3 text-xs text-slate-600 dark:border-white/8 dark:text-slate-300">
                <span>
                  Extras: <strong className="font-mono tabular-nums">{activeExtras.total}</strong>{' '}
                  (w {activeExtras.wides}, nb {activeExtras.noBalls}, b {activeExtras.byes}, lb {activeExtras.legByes}, p {activeExtras.penalties})
                </span>
                <span className="font-mono font-bold tabular-nums">
                  Total: {activeRuns}/{activeWickets} ({activeOvers} ov)
                </span>
              </div>
              {activeOfficial && activeOfficial.didNotBat.length > 0 && (
                <div className="border-t border-slate-900/6 px-5 py-2.5 text-xs text-slate-500 dark:border-white/8 dark:text-slate-400">
                  <strong className="text-slate-700 dark:text-slate-200">Did Not Bat:</strong>{' '}
                  {activeOfficial.didNotBat.join(', ')}
                </div>
              )}
            </div>

            <div className="glass-panel overflow-hidden rounded-[22px]">
              <div className="flex items-center justify-between border-b border-slate-900/6 px-5 py-3.5 dark:border-white/8">
                <h2 className="font-display text-sm font-bold">Bowling Figures (Cric-Arena Rules)</h2>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">Byes/leg-byes do not break maidens</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-900/6 text-xs text-slate-500 dark:border-white/8">
                    <tr>
                      <th className="px-5 py-2.5 font-medium">Bowler</th>
                      <th className="px-3 py-2.5 text-right font-medium">O</th>
                      <th className="px-3 py-2.5 text-right font-medium">M</th>
                      <th className="px-3 py-2.5 text-right font-medium">R</th>
                      <th className="px-3 py-2.5 text-right font-medium">W</th>
                      <th className="px-3 py-2.5 text-right font-medium">Econ</th>
                      <th className="hidden px-3 py-2.5 text-right font-medium sm:table-cell">Avg</th>
                      <th className="hidden px-5 py-2.5 text-right font-medium sm:table-cell">SR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-900/6 dark:divide-white/6">
                    {activeBowlers.length === 0 ? (
                      <tr><td colSpan={8} className="px-5 py-6 text-center text-xs text-slate-500">No bowling records yet.</td></tr>
                    ) : (
                      activeBowlers.map((bw) => (
                        <tr key={bw.id} className="hover:bg-slate-900/3 dark:hover:bg-white/4">
                          <td className="px-5 py-3 font-semibold text-slate-900 dark:text-white">{bw.name}</td>
                          <td className="px-3 py-3 text-right font-mono tabular-nums">{bw.overs}</td>
                          <td className="px-3 py-3 text-right font-mono tabular-nums">{bw.maidens}</td>
                          <td className="px-3 py-3 text-right font-mono tabular-nums">{bw.runs}</td>
                          <td className="px-3 py-3 text-right font-mono font-bold tabular-nums text-blue-600 dark:text-[#39FF88]">{bw.wickets}</td>
                          <td className="px-3 py-3 text-right font-mono tabular-nums">{bw.economy.toFixed(2)}</td>
                          <td className="hidden px-3 py-3 text-right font-mono text-xs tabular-nums sm:table-cell">
                            {bw.average !== null ? bw.average.toFixed(2) : '—'}
                          </td>
                          <td className="hidden px-5 py-3 text-right font-mono text-xs tabular-nums sm:table-cell">
                            {bw.bowlingStrikeRate !== null ? bw.bowlingStrikeRate.toFixed(1) : '—'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-4">
            <div className="glass-panel rounded-[22px] p-5">
              <h2 className="font-display text-sm font-bold">Fall of Wickets</h2>
              <div className="mt-3 space-y-2 text-xs">
                {activeFow.length === 0 ? (
                  <p className="text-slate-500">No wickets fallen in this innings.</p>
                ) : (
                  activeFow.map((f) => (
                    <div key={f.wicketNumber} className="flex justify-between gap-2 border-b border-slate-900/6 pb-2 dark:border-white/6">
                      <span className="truncate font-medium">{f.wicketNumber}-{f.score} ({f.batterName})</span>
                      <span className="font-mono text-slate-500 tabular-nums">{f.overLabel}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {!official && (
              <div className="glass-panel rounded-[22px] p-5">
                <h2 className="font-display text-sm font-bold">Partnerships</h2>
                <div className="mt-3 space-y-3 text-xs">
                  {active.partnerships.length === 0 ? (
                    <p className="text-slate-500">No partnerships yet.</p>
                  ) : (
                    active.partnerships.map((pt, i) => (
                      <div key={i} className="flex items-center justify-between gap-2">
                        <span className="truncate text-slate-700 dark:text-slate-300">
                          {pt.batterA} &amp; {pt.batterB}
                        </span>
                        <span className="font-mono font-bold tabular-nums">
                          {pt.runs} ({pt.balls})
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            <div className="glass-panel rounded-[22px] p-5">
              <h2 className="font-display text-sm font-bold">
                {official ? 'Official Scorecard Summary' : 'Ball-by-Ball Commentary'}
              </h2>
              <div className="mt-3 max-h-72 space-y-3 overflow-y-auto text-xs">
                {official ? (
                  <div className="space-y-2 text-slate-600 dark:text-slate-300">
                    <p><strong className="text-slate-900 dark:text-white">Run Rate:</strong> <span className="font-mono">{activeOfficial?.runRate.toFixed(2)}</span></p>
                    <p><strong className="text-slate-900 dark:text-white">Venue:</strong> {match.venue}{match.city ? `, ${match.city}` : ''}</p>
                    {match.scheduledAt && <p><strong className="text-slate-900 dark:text-white">Scheduled:</strong> {match.scheduledAt}</p>}
                  </div>
                ) : active.activeEvents.length === 0 ? (
                  <p className="text-slate-500">Commentary appears live as balls are scored.</p>
                ) : (
                  [...active.activeEvents].reverse().map((ev) => (
                    <div key={ev.id} className="border-b border-slate-900/6 pb-2.5 dark:border-white/6">
                      <span className="mr-2 font-mono font-bold text-blue-600 dark:text-[#39FF88]">
                        {formatBallBadge(ev)}
                      </span>
                      <span className="text-slate-700 dark:text-slate-300">{ev.commentary}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {showShare && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
          onClick={() => setShowShare(false)}
        >
          <div className="glass-modal w-full max-w-sm rounded-[22px] p-6 text-center" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">Share Match</h3>
              <button type="button" onClick={() => setShowShare(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
            </div>
            {qrDataUrl && (
              <img src={qrDataUrl} alt="Match QR Code" className="mx-auto mt-4 h-48 w-48 rounded-2xl border border-white/60 bg-white p-2 shadow-sm" />
            )}
            <div className="glass-input mt-4 flex items-center gap-2 rounded-xl p-2">
              <input readOnly value={shareUrl} className="min-w-0 flex-1 bg-transparent px-2 text-xs text-slate-700 outline-none dark:text-slate-200" />
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
        </div>
      )}

      {isAdmin && (
        <ScorecardUploadModal
          open={showUpload}
          initialMatchId={match.id}
          onClose={() => setShowUpload(false)}
        />
      )}
    </div>
  );
}
