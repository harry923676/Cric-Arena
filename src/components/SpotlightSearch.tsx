import { useEffect, useMemo, useRef, useState } from 'react';
import { Award, CornerDownLeft, Radio, Search, Trophy, Users, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { MatchDoc } from '../types';
import { TeamBadge, TournamentBadge } from './TeamBadge';
import { sortMatchesBySequence } from '../lib/matchSorting';

interface SpotlightResult {
  id: string;
  group: 'Live Matches' | 'Matches' | 'Players' | 'Teams' | 'Tournaments';
  title: string;
  subtitle: string;
  rightMeta?: string;
  matchHint?: string;
  teamId?: string;
  teamShort?: string;
  tourId?: string;
  onSelect: () => void;
}

function getMatchHint(m: MatchDoc, q: string): string | undefined {
  if (!q) return undefined;
  const hayTeam = [m.teamAName, m.teamBName, m.teamAShort, m.teamBShort, m.title, m.venue, m.city]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  if (hayTeam.includes(q)) return undefined;

  const live = m.liveState;
  if (live) {
    for (const p of [live.striker, live.nonStriker, live.bowler]) {
      if (p && p.toLowerCase().includes(q)) return `Active on crease: ${p}`;
    }
  }
  const activeMatch = (m.activePlayers || []).find((p) => p.toLowerCase().includes(q));
  if (activeMatch) return `Playing in match: ${activeMatch}`;
  return undefined;
}

export function SpotlightSearch() {
  const { spotlightOpen, setSpotlightOpen, matches, players, teams, tournaments, navigate } = useApp();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (spotlightOpen) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [spotlightOpen]);

  const results = useMemo<SpotlightResult[]>(() => {
    const q = query.trim().toLowerCase();
    const out: SpotlightResult[] = [];

    const matchMatchesQuery = (m: MatchDoc) => {
      if (!q) return true;
      const fields = [
        m.title,
        m.teamAName,
        m.teamBName,
        m.teamAShort,
        m.teamBShort,
        m.venue,
        m.city,
        m.liveState?.striker,
        m.liveState?.nonStriker,
        m.liveState?.bowler,
        ...(m.activePlayers || []),
        ...(m.playingXIA || []),
        ...(m.playingXIB || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return fields.includes(q);
    };

    const liveMatches = matches.filter((m) => m.status === 'live' && matchMatchesQuery(m)).slice(0, q ? 8 : 4);
    for (const m of liveMatches) {
      const crease = m.liveState?.striker
        ? `${m.liveState.striker}${m.liveState.bowler ? ` vs ${m.liveState.bowler}` : ''}`
        : m.venue || m.format;
      out.push({
        id: `live-${m.id}`,
        group: 'Live Matches',
        title: `${m.teamAName || m.teamAShort} vs ${m.teamBName || m.teamBShort}`,
        subtitle: crease,
        rightMeta: m.summary?.currentScore ? `${m.summary.currentScore} (${m.summary.currentOvers || '0.0'})` : 'LIVE',
        matchHint: getMatchHint(m, q),
        onSelect: () => {
          navigate('scorecard', { matchId: m.id });
          setSpotlightOpen(false);
        },
      });
    }

    const otherMatches = sortMatchesBySequence(matches.filter((m) => m.status !== 'live' && matchMatchesQuery(m))).slice(0, q ? 6 : 3);
    for (const m of otherMatches) {
      out.push({
        id: `match-${m.id}`,
        group: 'Matches',
        title: `${m.teamAName || m.teamAShort} vs ${m.teamBName || m.teamBShort}`,
        subtitle: m.resultText || `${m.format} · ${m.venue || m.city || m.status}`,
        rightMeta: m.status === 'completed' ? 'FINAL' : m.status.toUpperCase(),
        matchHint: getMatchHint(m, q),
        onSelect: () => {
          navigate('scorecard', { matchId: m.id });
          setSpotlightOpen(false);
        },
      });
    }

    if (q) {
      for (const p of players
        .filter((pl) => `${pl.name} ${pl.teamName || ''} ${pl.role}`.toLowerCase().includes(q))
        .slice(0, 5)) {
        out.push({
          id: `player-${p.id}`,
          group: 'Players',
          title: p.name,
          subtitle: `${p.role} · ${p.teamName || 'Club'}`,
          rightMeta: `${p.runs || 0} R · ${p.wickets || 0} W`,
          onSelect: () => {
            navigate('player-profile', { playerId: p.id });
            setSpotlightOpen(false);
          },
        });
      }

      for (const t of teams
        .filter((tm) => `${tm.name} ${tm.shortCode} ${tm.city}`.toLowerCase().includes(q))
        .slice(0, 4)) {
        out.push({
          id: `team-${t.id}`,
          group: 'Teams',
          title: t.name,
          subtitle: `${t.shortCode} · ${t.city}`,
          teamId: t.id,
          teamShort: t.shortCode,
          onSelect: () => {
            navigate('teams');
            setSpotlightOpen(false);
          },
        });
      }

      for (const tr of tournaments
        .filter((trItem) => `${trItem.name} ${trItem.city || ''} ${trItem.format}`.toLowerCase().includes(q))
        .slice(0, 3)) {
        out.push({
          id: `tour-${tr.id}`,
          group: 'Tournaments',
          title: tr.name,
          subtitle: `${tr.format} · ${tr.structure}`,
          rightMeta: tr.status.toUpperCase(),
          tourId: tr.id,
          onSelect: () => {
            navigate('points-table', { tournamentId: tr.id });
            setSpotlightOpen(false);
          },
        });
      }
    }

    return out;
  }, [query, matches, players, teams, tournaments, navigate, setSpotlightOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!spotlightOpen) return null;

  const grouped = new Map<SpotlightResult['group'], SpotlightResult[]>();
  for (const r of results) {
    const arr = grouped.get(r.group) || [];
    arr.push(r);
    grouped.set(r.group, arr);
  }

  let flatIdx = -1;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => Math.min(results.length - 1, prev + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => Math.max(0, prev - 1));
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      results[activeIndex].onSelect();
    }
  };

  const iconForGroup = (g: SpotlightResult['group']) => {
    if (g === 'Live Matches') return <Radio className="h-4 w-4 text-emerald-500" />;
    if (g === 'Players') return <Award className="h-4 w-4 text-amber-500" />;
    if (g === 'Teams') return <Users className="h-4 w-4 text-blue-500" />;
    if (g === 'Tournaments') return <Trophy className="h-4 w-4 text-sky-500" />;
    return <Radio className="h-4 w-4 text-slate-400" />;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/40 px-4 pt-[10vh] backdrop-blur-sm"
      onClick={() => setSpotlightOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Spotlight search"
    >
      <div
        className="glass-modal w-full max-w-2xl overflow-hidden rounded-[22px]"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 border-b border-slate-900/8 px-5 py-4 dark:border-white/10">
          <Search className="h-5 w-5 shrink-0 text-slate-500 dark:text-slate-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search live matches by team or player currently playing..."
            className="w-full bg-transparent text-base font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/10"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <kbd className="hidden rounded-md border border-slate-300/70 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500 sm:inline-block dark:border-white/15 dark:text-slate-400">
            ESC
          </kbd>
        </div>

        <div className="max-h-[58vh] overflow-y-auto p-3">
          {results.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                No matches or players found for &ldquo;{query}&rdquo;
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Try a team name, short code, venue, or any player currently batting or bowling.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {Array.from(grouped.entries()).map(([group, items]) => (
                <div key={group}>
                  <p className="mb-1.5 px-3 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {group}
                  </p>
                  <div className="space-y-1">
                    {items.map((item) => {
                      flatIdx += 1;
                      const currentIdx = flatIdx;
                      const isActive = currentIdx === activeIndex;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseEnter={() => setActiveIndex(currentIdx)}
                          onClick={item.onSelect}
                          className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                            isActive
                              ? 'bg-blue-600 text-white shadow-sm dark:bg-[#39FF88] dark:text-[#070E1A]'
                              : 'text-slate-800 hover:bg-slate-900/5 dark:text-slate-100 dark:hover:bg-white/6'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            {item.teamId ? (
                              <TeamBadge
                                team={teams.find((t) => t.id === item.teamId) || null}
                                teamId={item.teamId}
                                name={item.title}
                                shortCode={item.teamShort}
                                size="xs"
                              />
                            ) : item.tourId ? (
                              <TournamentBadge
                                tournament={tournaments.find((tr) => tr.id === item.tourId) || null}
                                size="xs"
                              />
                            ) : (
                              <span className={isActive ? 'text-current opacity-90' : ''}>
                                {iconForGroup(item.group)}
                              </span>
                            )}
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold">{item.title}</p>
                              <p className={`truncate text-xs ${isActive ? 'opacity-85' : 'text-slate-500 dark:text-slate-400'}`}>
                                {item.matchHint ? `${item.matchHint} · ${item.subtitle}` : item.subtitle}
                              </p>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            {item.rightMeta && (
                              <span className={`font-mono text-xs font-bold tabular-nums ${isActive ? 'opacity-95' : 'text-emerald-600 dark:text-[#39FF88]'}`}>
                                {item.rightMeta}
                              </span>
                            )}
                            {isActive && <CornerDownLeft className="h-3.5 w-3.5 opacity-80" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-900/8 px-5 py-2.5 text-[11px] text-slate-500 dark:border-white/10 dark:text-slate-400">
          <span>Live internet index synced in real time across active matches</span>
          <span className="font-mono">↑↓ Navigate · ↵ Open</span>
        </div>
      </div>
    </div>
  );
}
