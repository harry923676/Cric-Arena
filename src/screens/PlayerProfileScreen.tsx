import { useMemo, useState } from 'react';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Award, Download, Heart, UserCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { db } from '../lib/firebase';
import { computePlayerIccMetrics } from '../lib/cricketEngine';
import { downloadPosterPng } from '../lib/exportPoster';
import { STICKER_CATALOG, StickerArtwork } from '../components/CricketStickers';
import { TeamBadge } from '../components/TeamBadge';

export function PlayerProfileScreen() {
  const { user, players, teams, follows, activePlayerId, navigate, showToast } = useApp();
  const player = useMemo(
    () => players.find((p) => p.id === activePlayerId) || players[0] || null,
    [players, activePlayerId]
  );
  const [compareId, setCompareId] = useState<string>(players[1]?.id || '');

  if (!player) {
    return (
      <div className="glass-panel rounded-[22px] p-12 text-center">
        <p className="font-display text-lg font-bold">No players available</p>
        <button type="button" onClick={() => navigate('teams')} className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white">
          Go to Teams
        </button>
      </div>
    );
  }

  const metrics = computePlayerIccMetrics(player);
  const comparePlayer = players.find((p) => p.id === compareId && p.id !== player.id) || null;
  const compareMetrics = comparePlayer ? computePlayerIccMetrics(comparePlayer) : null;
  const followEdge = follows.find((f) => f.targetType === 'player' && f.targetId === player.id);

  const handleToggleFollow = async () => {
    if (!user) return navigate('login');
    const fid = `fl-${user.uid}-player-${player.id}`.slice(0, 120);
    if (followEdge) {
      await deleteDoc(doc(db, 'follows', followEdge.id));
      showToast(`Unfollowed ${player.name}.`, 'info');
    } else {
      await setDoc(doc(db, 'follows', fid), {
        userId: user.uid,
        targetType: 'player',
        targetId: player.id,
        targetName: player.name,
        createdAt: serverTimestamp(),
      });
      showToast(`Following ${player.name}.`, 'success');
    }
  };

  const handleShareCard = () => {
    downloadPosterPng({
      title: player.name,
      subtitle: `${player.teamName || 'Cric-Arena'} · ${player.role}`,
      headline: `${player.runs || 0} R · ${player.wickets || 0} W`,
      lines: [
        `Matches: ${player.matches || 0}  |  Bat Avg: ${metrics.battingAvg !== null ? metrics.battingAvg.toFixed(2) : 'NO'}`,
        `Strike Rate: ${metrics.strikeRate.toFixed(1)}  |  Best: ${metrics.bestBowlingLabel}`,
        `Bowl Econ: ${metrics.economy !== null ? metrics.economy.toFixed(2) : '—'}  |  Bowl SR: ${metrics.bowlingStrikeRate !== null ? metrics.bowlingStrikeRate.toFixed(1) : '—'}`,
        `Milestones: ${player.hundreds || 0}×100 · ${player.fifties || 0}×50 · ${player.catches || 0} Catches`,
      ],
      accent: '#38BDF8',
      filename: `cric-arena-player-${player.name.toLowerCase().replace(/\s+/g, '-')}`,
    });
    showToast('Player profile card downloaded!', 'success');
  };

  const unlockedStickers = STICKER_CATALOG.filter((s) => {
    if (s.key === 'HALF_CENTURY') return (player.fifties || 0) > 0;
    if (s.key === 'CENTURY') return (player.hundreds || 0) > 0;
    if (s.key === 'SIX') return (player.sixes || 0) > 0;
    if (s.key === 'FOUR') return (player.fours || 0) > 0;
    if (s.key === 'WICKET') return (player.wickets || 0) > 0;
    return false;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-6 rounded-[26px] border border-white/15 bg-[#070E1A]/85 p-7 text-white shadow-2xl backdrop-blur-2xl">
        <div className="flex items-center gap-5">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-emerald-500 font-display text-2xl font-extrabold">
            {player.name.split(' ').map((x) => x[0]).join('').slice(0, 2)}
          </div>
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#39FF88]">
              <TeamBadge
                team={teams.find((t) => t.id === player.teamId) || null}
                teamId={player.teamId}
                name={player.teamName}
                size="xs"
              />
              <span>{player.teamName || 'Free Agent'} · #{player.jerseyNumber ?? '-'}</span>
            </div>
            <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">{player.name}</h1>
            <p className="mt-1 text-xs text-slate-300">
              {player.role} · {player.battingStyle || 'Right-hand bat'} · {player.bowlingStyle || 'Part-time'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleToggleFollow}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              followEdge ? 'bg-white/15 text-white' : 'bg-[#39FF88] text-[#070E1A]'
            }`}
          >
            {followEdge ? <UserCheck className="h-4 w-4" /> : <Heart className="h-4 w-4" />}
            {followEdge ? 'Following' : 'Follow'}
          </button>
          <button
            type="button"
            onClick={handleShareCard}
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-2 text-xs font-semibold hover:bg-white/10"
          >
            <Download className="h-4 w-4" /> Social Card PNG
          </button>
        </div>
      </div>

      {/* Strict Cric-Arena Career Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Runs (Inn)', value: `${player.runs || 0} (${metrics.inningsBatted})` },
          { label: 'Bat Avg', value: metrics.battingAvg !== null ? metrics.battingAvg.toFixed(2) : 'NO' },
          { label: 'Strike Rate', value: metrics.strikeRate.toFixed(1) },
          { label: 'Wickets', value: String(player.wickets || 0) },
          { label: 'Bowl Econ', value: metrics.economy !== null ? metrics.economy.toFixed(2) : '—' },
          { label: 'Best Figures', value: metrics.bestBowlingLabel },
        ].map((st) => (
          <div key={st.label} className="glass-panel rounded-[20px] p-4">
            <p className="text-xs text-slate-600 dark:text-slate-400">{st.label}</p>
            <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums">{st.value}</p>
          </div>
        ))}
      </div>

      <div className="glass-panel rounded-[22px] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-bold">Compare Players (Cric-Arena Metrics)</h2>
          <select
            value={compareId}
            onChange={(e) => setCompareId(e.target.value)}
            className="glass-input rounded-xl px-3 py-1.5 text-sm outline-none"
          >
            <option value="">Select opponent player...</option>
            {players.filter((p) => p.id !== player.id).map((p) => (
              <option key={p.id} value={p.id}>{p.name} ({p.teamName || p.role})</option>
            ))}
          </select>
        </div>

        {comparePlayer && compareMetrics && (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-900/8 text-xs text-slate-500 dark:border-white/10">
                <tr>
                  <th className="py-2 text-left">{player.name}</th>
                  <th className="py-2 text-center">Metric</th>
                  <th className="py-2 text-right">{comparePlayer.name}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/6 font-mono text-xs tabular-nums dark:divide-white/6">
                {[
                  ['Runs', player.runs || 0, comparePlayer.runs || 0],
                  ['Batting Avg', metrics.battingAvg !== null ? metrics.battingAvg.toFixed(2) : 'NO', compareMetrics.battingAvg !== null ? compareMetrics.battingAvg.toFixed(2) : 'NO'],
                  ['Strike Rate', metrics.strikeRate.toFixed(1), compareMetrics.strikeRate.toFixed(1)],
                  ['Not Outs', metrics.notOuts, compareMetrics.notOuts],
                  ['Wickets', player.wickets || 0, comparePlayer.wickets || 0],
                  ['Bowling Avg', metrics.bowlingAvg !== null ? metrics.bowlingAvg.toFixed(2) : '—', compareMetrics.bowlingAvg !== null ? compareMetrics.bowlingAvg.toFixed(2) : '—'],
                  ['Economy', metrics.economy !== null ? metrics.economy.toFixed(2) : '—', compareMetrics.economy !== null ? compareMetrics.economy.toFixed(2) : '—'],
                  ['Best Figures', metrics.bestBowlingLabel, compareMetrics.bestBowlingLabel],
                  ['Catches', player.catches || 0, comparePlayer.catches || 0],
                ].map(([label, a, b]) => (
                  <tr key={String(label)}>
                    <td className="py-2.5 text-left font-bold">{a}</td>
                    <td className="py-2.5 text-center font-sans text-slate-500">{label}</td>
                    <td className="py-2.5 text-right font-bold">{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="glass-panel rounded-[22px] p-6">
        <div className="flex items-center gap-2">
          <Award className="h-4 w-4 text-amber-500" />
          <h2 className="font-display text-base font-bold">Earned Achievement Stickers</h2>
        </div>
        {unlockedStickers.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">Milestones unlock automatically as match stats accumulate.</p>
        ) : (
          <div className="mt-4 flex flex-wrap gap-3">
            {unlockedStickers.map((s) => (
              <div key={s.key} className={`flex items-center gap-2 rounded-2xl bg-gradient-to-br ${s.bgClass} px-3.5 py-2 text-white`}>
                <StickerArtwork stickerKey={s.key} size={36} />
                <span className="font-display text-xs font-bold">{s.title}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
