import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { doc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import {
  ArrowLeftRight,
  BarChart3,
  Check,
  CloudRain,
  Coins,
  Crosshair,
  Edit3,
  FileText,
  List,
  Redo2,
  ShieldAlert,
  Sparkles,
  Trophy,
  Undo2,
  X,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useMatchEvents } from '../hooks/useMatchEvents';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  buildActivePlayersList,
  computeInningsState,
  detectStickerForEvent,
  formatBallBadge,
  generateAutoCommentary,
  isDismissalAllowedOnFreeHit,
} from '../lib/cricketEngine';
import { enqueueOfflineBallEvent } from '../lib/offlineQueue';
import { getShotZoneLabel, PitchMapSvg, WAGON_ZONES, WagonWheelSvg } from '../components/CricketCharts';
import {
  rankPotmFromLiveInnings,
  rankPotmFromOfficialScorecard,
  resolveDisplayedPotm,
} from '../lib/playerOfMatch';
import type { BallEventDoc, DismissalType, ExtraType, MatchDoc } from '../types';

const DISMISSALS: DismissalType[] = [
  'Bowled',
  'Caught',
  'LBW',
  'Run Out',
  'Stumped',
  'Hit Wicket',
  'Caught & Bowled',
  'Obstructing the Field',
  'Timed Out',
  'Retired Out',
  'Retired Hurt',
];

const SYNC_INTERVAL_MS = 2000;

interface QueuedAiJob {
  eventId: string;
  body: Record<string, unknown>;
}

interface QueuedCompletionJob {
  matchId: string;
  resultText: string;
  inn1Batters: ReturnType<typeof computeInningsState>['batters'];
  inn2Batters: ReturnType<typeof computeInningsState>['batters'];
  inn1Bowlers: ReturnType<typeof computeInningsState>['bowlers'];
  inn2Bowlers: ReturnType<typeof computeInningsState>['bowlers'];
}

interface PendingScoringQueue {
  added: Map<string, Omit<BallEventDoc, 'id' | 'createdAt'>>;
  undone: Map<string, boolean>;
  edited: Map<string, { runsBat: number; commentary: string }>;
  matchPatch: Record<string, unknown> | null;
  aiJobs: QueuedAiJob[];
  completionJob: QueuedCompletionJob | null;
}

function createEmptyQueue(): PendingScoringQueue {
  return {
    added: new Map(),
    undone: new Map(),
    edited: new Map(),
    matchPatch: null,
    aiJobs: [],
    completionJob: null,
  };
}

export function LiveScoringScreen() {
  const {
    user,
    isAdmin,
    matches,
    players,
    tournaments,
    activeMatchId,
    navigate,
    isOnline,
    refreshPendingSync,
    triggerSticker,
    showToast,
  } = useApp();

  const serverMatch = useMemo(
    () => matches.find((m) => m.id === activeMatchId) || matches.find((m) => m.status === 'live') || matches[0] || null,
    [matches, activeMatchId]
  );

  const [optimisticMatchPatch, setOptimisticMatchPatch] = useState<Partial<MatchDoc> | null>(null);
  const [pendingAddedEvents, setPendingAddedEvents] = useState<BallEventDoc[]>([]);
  const [pendingUndoneMap, setPendingUndoneMap] = useState<Record<string, boolean>>({});
  const [pendingEditedMap, setPendingEditedMap] = useState<Record<string, { runsBat: number; commentary: string }>>({});
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [isSyncingBatch, setIsSyncingBatch] = useState(false);

  const match = useMemo(() => {
    if (!serverMatch) return null;
    if (!optimisticMatchPatch) return serverMatch;
    return {
      ...serverMatch,
      ...optimisticMatchPatch,
      summary: optimisticMatchPatch.summary
        ? { ...(serverMatch.summary || {}), ...optimisticMatchPatch.summary }
        : serverMatch.summary,
    };
  }, [serverMatch, optimisticMatchPatch]);

  const optimisticOverlay = useMemo(
    () => ({
      addedEvents: pendingAddedEvents,
      undoneOverrides: pendingUndoneMap,
      editedEvents: pendingEditedMap,
    }),
    [pendingAddedEvents, pendingUndoneMap, pendingEditedMap]
  );

  const { serverEvents, events, inn1, inn2, super1, super2 } = useMatchEvents(match, optimisticOverlay);

  const [inningsNo, setInningsNo] = useState<number>(1);
  const [strikerName, setStrikerName] = useState('Opener 1');
  const [nonStrikerName, setNonStrikerName] = useState('Opener 2');
  const [bowlerName, setBowlerName] = useState('Bowler 1');
  const [customStrikerMode, setCustomStrikerMode] = useState(false);
  const [customNonStrikerMode, setCustomNonStrikerMode] = useState(false);
  const [customBowlerMode, setCustomBowlerMode] = useState(false);
  const [savingToss, setSavingToss] = useState(false);
  const [extraType, setExtraType] = useState<ExtraType>('none');
  const [extraRuns, setExtraRuns] = useState<number>(0);
  const [penaltyRuns, setPenaltyRuns] = useState<number>(0);
  const [customComment, setCustomComment] = useState('');
  const [shotCoords, setShotCoords] = useState<{ angle: number; dist: number } | null>(null);
  const [pitchCoords, setPitchCoords] = useState<{ x: number; y: number } | null>(null);
  const [showZones, setShowZones] = useState(false);

  // Modals
  const [showWicket, setShowWicket] = useState(false);
  const [wicketType, setWicketType] = useState<DismissalType>('Caught');
  const [dismissedSide, setDismissedSide] = useState<'striker' | 'nonStriker'>('striker');
  const [fielderName, setFielderName] = useState('');
  const [customFielderMode, setCustomFielderMode] = useState(false);
  const [nextBatterName, setNextBatterName] = useState('');
  const [customNextBatterMode, setCustomNextBatterMode] = useState(false);

  const [showRainModal, setShowRainModal] = useState(false);
  const [revisedTargetInput, setRevisedTargetInput] = useState(120);
  const [revisedOversInput, setRevisedOversInput] = useState(15);
  const [rainReason, setRainReason] = useState('Rain interruption (DLS revised target)');

  const [showFinishModal, setShowFinishModal] = useState(false);
  const [playerOfMatch, setPlayerOfMatch] = useState('');
  const [useCustomPotm, setUseCustomPotm] = useState(false);

  const [editingEvent, setEditingEvent] = useState<BallEventDoc | null>(null);
  const [editRuns, setEditRuns] = useState(0);
  const [editComm, setEditComm] = useState('');
  const [aiPendingIds, setAiPendingIds] = useState<Record<string, boolean>>({});
  const [aiErrorBanner, setAiErrorBanner] = useState<string | null>(null);

  // Shot placement popup state (triggers whenever batter scores >= 1 run)
  const [pendingShotInput, setPendingShotInput] = useState<{
    runsBat: number;
    extraType: ExtraType;
    extraRuns: number;
    penaltyRuns: number;
  } | null>(null);
  const [pendingShotCoords, setPendingShotCoords] = useState<{ angle: number; dist: number } | null>(null);

  // Over-complete next bowler prompt
  const [showNextBowlerModal, setShowNextBowlerModal] = useState(false);
  const [nextBowlerSelection, setNextBowlerSelection] = useState('');
  const [customNextBowlerMode, setCustomNextBowlerMode] = useState(false);

  // Auto-transition 2nd innings openers & opening bowler prompt
  const [showInnings2Modal, setShowInnings2Modal] = useState(false);
  const [inn2Striker, setInn2Striker] = useState('Opener 1');
  const [inn2NonStriker, setInn2NonStriker] = useState('Opener 2');
  const [inn2Bowler, setInn2Bowler] = useState('Bowler 1');
  const [inn2CustomStriker, setInn2CustomStriker] = useState(false);
  const [inn2CustomNonStriker, setInn2CustomNonStriker] = useState(false);
  const [inn2CustomBowler, setInn2CustomBowler] = useState(false);

  const pendingQueueRef = useRef<PendingScoringQueue>(createEmptyQueue());
  const syncTimerRef = useRef<number | null>(null);
  const flushingRef = useRef(false);
  const mountedRef = useRef(true);
  const flushBatchRef = useRef<((targetMatchId?: string) => Promise<void>) | null>(null);
  const lastOpenerContextRef = useRef<string>('');
  const userSelectedInningsTabRef = useRef<boolean>(false);

  const updatePendingBadge = useCallback(() => {
    const q = pendingQueueRef.current;
    const count =
      q.added.size +
      q.undone.size +
      q.edited.size +
      (q.completionJob ? 1 : 0);
    setPendingSyncCount(count);
  }, []);

  const scheduleBatchFlush = useCallback(() => {
    if (syncTimerRef.current !== null || !match?.id) return;
    const scheduledMatchId = match.id;
    syncTimerRef.current = window.setTimeout(() => {
      syncTimerRef.current = null;
      void flushBatchRef.current?.(scheduledMatchId);
    }, SYNC_INTERVAL_MS);
  }, [match?.id]);

  const flushBatch = useCallback(
    async (targetMatchId?: string) => {
      const mId = targetMatchId || match?.id;
      if (!mId) return;
      const q = pendingQueueRef.current;
      const hasWork =
        q.added.size > 0 ||
        q.undone.size > 0 ||
        q.edited.size > 0 ||
        q.matchPatch !== null ||
        q.completionJob !== null;
      if (!hasWork || flushingRef.current) return;

      flushingRef.current = true;
      if (mountedRef.current) setIsSyncingBatch(true);

      // Snapshot and clear active queue atomically before async commit
      const addedSnapshot = new Map(q.added);
      const undoneSnapshot = new Map(q.undone);
      const editedSnapshot = new Map(q.edited);
      const matchPatchSnapshot = q.matchPatch ? { ...q.matchPatch } : null;
      const aiJobsSnapshot = [...q.aiJobs];
      const completionSnapshot = q.completionJob;

      pendingQueueRef.current = createEmptyQueue();
      if (mountedRef.current) updatePendingBadge();

      try {
        if (!navigator.onLine) {
          for (const [eventId, payload] of addedSnapshot.entries()) {
            const undoneOverride = undoneSnapshot.get(eventId);
            const editOverride = editedSnapshot.get(eventId);
            await enqueueOfflineBallEvent({
              eventId,
              matchId: mId,
              payload: {
                ...payload,
                ...(editOverride || {}),
                ...(undoneOverride !== undefined ? { isUndone: undoneOverride } : {}),
              },
              queuedAt: Date.now(),
            });
          }
          await refreshPendingSync();
          if (mountedRef.current) {
            showToast('Offline — queued deliveries will sync automatically when reconnected.', 'info');
          }
          return;
        }

        const batch = writeBatch(db);
        const undoneNewEventIds = new Set<string>();

        for (const [eventId, payload] of addedSnapshot.entries()) {
          const undoneOverride = undoneSnapshot.get(eventId);
          const editOverride = editedSnapshot.get(eventId);
          if (undoneOverride !== undefined) undoneSnapshot.delete(eventId);
          if (editOverride !== undefined) editedSnapshot.delete(eventId);
          const finalIsUndone = undoneOverride !== undefined ? undoneOverride : payload.isUndone;
          if (finalIsUndone) undoneNewEventIds.add(eventId);

          batch.set(doc(db, 'matches', mId, 'events', eventId), {
            ...payload,
            ...(editOverride || {}),
            ...(undoneOverride !== undefined ? { isUndone: undoneOverride } : {}),
            createdAt: serverTimestamp(),
          });
        }

        const existingUpdateIds = new Set<string>([
          ...undoneSnapshot.keys(),
          ...editedSnapshot.keys(),
        ]);

        for (const eventId of existingUpdateIds) {
          const patch: Record<string, unknown> = {};
          if (undoneSnapshot.has(eventId)) {
            patch.isUndone = undoneSnapshot.get(eventId);
          }
          if (editedSnapshot.has(eventId)) {
            const ed = editedSnapshot.get(eventId)!;
            patch.runsBat = ed.runsBat;
            patch.commentary = ed.commentary;
          }
          batch.update(doc(db, 'matches', mId, 'events', eventId), patch);
        }

        if (matchPatchSnapshot) {
          batch.update(doc(db, 'matches', mId), {
            ...matchPatchSnapshot,
            updatedAt: serverTimestamp(),
          });
        }

        await batch.commit();

        // Trigger queued AI commentary jobs in the background (without blocking or blinking)
        for (const job of aiJobsSnapshot) {
          if (undoneNewEventIds.has(job.eventId) || undoneSnapshot.get(job.eventId) === true) {
            continue;
          }
          if (mountedRef.current) {
            setAiPendingIds((prev) => ({ ...prev, [job.eventId]: true }));
          }
          void (async () => {
            try {
              const resp = await fetch('/api/ai/commentary', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(job.body),
              });
              const data = (await resp.json().catch(() => ({}))) as { commentary?: string; error?: string };
              if (!resp.ok || !data.commentary) {
                if (mountedRef.current) {
                  setAiErrorBanner(data.error || 'AI commentary service returned an error.');
                }
                return;
              }
              if (mountedRef.current) setAiErrorBanner(null);
              await updateDoc(doc(db, 'matches', mId, 'events', job.eventId), {
                commentary: data.commentary.slice(0, 280),
              });
            } catch (aiErr) {
              if (mountedRef.current) {
                setAiErrorBanner(aiErr instanceof Error ? aiErr.message : 'Unable to reach AI commentary service.');
              }
            } finally {
              if (mountedRef.current) {
                setAiPendingIds((prev) => {
                  const next = { ...prev };
                  delete next[job.eventId];
                  return next;
                });
              }
            }
          })();
        }

        // Handle finalized match career stats & navigation after atomic batch commit
        if (completionSnapshot && user) {
          const allBatters = [...completionSnapshot.inn1Batters, ...completionSnapshot.inn2Batters];
          const allBowlers = [...completionSnapshot.inn1Bowlers, ...completionSnapshot.inn2Bowlers];
          const touchedIds = new Set<string>();
          for (const p of players) {
            if (!isAdmin && p.ownerId !== user.uid) continue;
            const pname = p.name.toLowerCase().trim();
            const batLines = allBatters.filter((b) => b.name.toLowerCase().trim() === pname);
            const bowlLines = allBowlers.filter((b) => b.name.toLowerCase().trim() === pname);
            if (batLines.length === 0 && bowlLines.length === 0) continue;
            if (touchedIds.has(p.id)) continue;
            touchedIds.add(p.id);

            const addRuns = batLines.reduce((s, b) => s + b.runs, 0);
            const addBallsFaced = batLines.reduce((s, b) => s + b.balls, 0);
            const addFours = batLines.reduce((s, b) => s + b.fours, 0);
            const addSixes = batLines.reduce((s, b) => s + b.sixes, 0);
            const addInnings = batLines.length;
            const addNotOuts = batLines.filter((b) => !b.isOut).length;
            const addFifties = batLines.filter((b) => b.runs >= 50 && b.runs < 100).length;
            const addHundreds = batLines.filter((b) => b.runs >= 100).length;
            const maxBat = batLines.reduce((m, b) => Math.max(m, b.runs), 0);

            const addWkts = bowlLines.reduce((s, b) => s + b.wickets, 0);
            const addRunsCon = bowlLines.reduce((s, b) => s + b.runs, 0);
            const addBallsBowled = bowlLines.reduce((s, b) => s + b.balls, 0);

            let bestW = p.bestBowlingWickets || 0;
            let bestR = p.bestBowlingRuns || 0;
            for (const bw of bowlLines) {
              if (bw.wickets > bestW || (bw.wickets === bestW && bw.wickets > 0 && bw.runs < bestR)) {
                bestW = bw.wickets;
                bestR = bw.runs;
              }
            }

            try {
              await updateDoc(doc(db, 'players', p.id), {
                matches: (p.matches || 0) + 1,
                inningsBatted: (p.inningsBatted ?? p.matches ?? 0) + addInnings,
                notOuts: (p.notOuts || 0) + addNotOuts,
                runs: (p.runs || 0) + addRuns,
                ballsFaced: (p.ballsFaced || 0) + addBallsFaced,
                fours: (p.fours || 0) + addFours,
                sixes: (p.sixes || 0) + addSixes,
                fifties: (p.fifties || 0) + addFifties,
                hundreds: (p.hundreds || 0) + addHundreds,
                highestScore: Math.max(p.highestScore || 0, maxBat),
                wickets: (p.wickets || 0) + addWkts,
                runsConceded: (p.runsConceded || 0) + addRunsCon,
                ballsBowled: (p.ballsBowled || 0) + addBallsBowled,
                bestBowlingWickets: bestW,
                bestBowlingRuns: bestR,
              });
            } catch (statErr) {
              console.warn('Career stat sync skipped for player:', p.name, statErr);
            }
          }

          if (mountedRef.current) {
            showToast('Match completed, sealed, and career stats updated!', 'success');
            navigate('scorecard', { matchId: completionSnapshot.matchId });
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `matches/${mId}/batch`);
      } finally {
        flushingRef.current = false;
        if (mountedRef.current) {
          setIsSyncingBatch(false);
          const remaining = pendingQueueRef.current;
          if (
            remaining.added.size > 0 ||
            remaining.undone.size > 0 ||
            remaining.edited.size > 0 ||
            remaining.matchPatch !== null ||
            remaining.completionJob !== null
          ) {
            scheduleBatchFlush();
          }
        }
      }
    },
    [match?.id, user, players, isAdmin, refreshPendingSync, showToast, navigate, scheduleBatchFlush, updatePendingBadge]
  );

  useEffect(() => {
    flushBatchRef.current = flushBatch;
  }, [flushBatch]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Flush any remaining queued events safely if switching matches or leaving the scoring screen
  useEffect(() => {
    const currentId = match?.id;
    return () => {
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
      if (currentId) {
        void flushBatchRef.current?.(currentId);
      }
    };
  }, [match?.id]);

  // Reset optimistic overlays cleanly when switching matches
  useEffect(() => {
    setOptimisticMatchPatch(null);
    setPendingAddedEvents([]);
    setPendingUndoneMap({});
    setPendingEditedMap({});
    setPendingSyncCount(0);
    setPendingShotInput(null);
    setPendingShotCoords(null);
    setShowNextBowlerModal(false);
    setShowInnings2Modal(false);
    setInningsNo(1);
    lastOpenerContextRef.current = '';
    userSelectedInningsTabRef.current = false;
  }, [match?.id]);

  // Prune optimistic ball events ONLY after serverEvents (2s buffered snapshot) confirms them, preventing blinks
  useEffect(() => {
    const serverById = new Map(serverEvents.map((e) => [e.id, e]));
    const queued = pendingQueueRef.current;

    setPendingAddedEvents((prev) => {
      if (prev.length === 0) return prev;
      const next = prev.filter((ev) => queued.added.has(ev.id) || !serverById.has(ev.id));
      return next.length === prev.length ? prev : next;
    });

    setPendingUndoneMap((prev) => {
      const keys = Object.keys(prev);
      if (keys.length === 0) return prev;
      let changed = false;
      const next = { ...prev };
      for (const id of keys) {
        if (queued.undone.has(id)) continue;
        const srv = serverById.get(id);
        if (srv && Boolean(srv.isUndone) === Boolean(prev[id])) {
          delete next[id];
          changed = true;
        }
      }
      return changed ? next : prev;
    });

    setPendingEditedMap((prev) => {
      const keys = Object.keys(prev);
      if (keys.length === 0) return prev;
      let changed = false;
      const next = { ...prev };
      for (const id of keys) {
        if (queued.edited.has(id)) continue;
        const srv = serverById.get(id);
        if (
          srv &&
          srv.runsBat === prev[id].runsBat &&
          (srv.commentary || '') === prev[id].commentary
        ) {
          delete next[id];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [serverEvents]);

  // Prune optimistic match fields cleanly once serverMatch catches up and no matchPatch is queued
  useEffect(() => {
    if (!serverMatch || !optimisticMatchPatch) return;
    if (pendingQueueRef.current.matchPatch) return;
    setOptimisticMatchPatch((prev) => {
      if (!prev) return prev;
      const next: Partial<MatchDoc> = { ...prev };
      let changed = false;
      if (prev.tossWinnerId !== undefined && serverMatch.tossWinnerId === prev.tossWinnerId) {
        delete next.tossWinnerId;
        changed = true;
      }
      if (prev.tossDecision !== undefined && serverMatch.tossDecision === prev.tossDecision) {
        delete next.tossDecision;
        changed = true;
      }
      if (prev.status !== undefined && serverMatch.status === prev.status) {
        delete next.status;
        changed = true;
      }
      if (
        prev.revisedTarget !== undefined &&
        serverMatch.revisedTarget?.targetRuns === prev.revisedTarget?.targetRuns &&
        serverMatch.revisedTarget?.overs === prev.revisedTarget?.overs
      ) {
        delete next.revisedTarget;
        changed = true;
      }
      if (prev.summary !== undefined) {
        const teamMatch =
          (prev.summary.innings1TeamId === undefined ||
            serverMatch.summary?.innings1TeamId === prev.summary.innings1TeamId) &&
          (prev.summary.innings2TeamId === undefined ||
            serverMatch.summary?.innings2TeamId === prev.summary.innings2TeamId);
        const scoreMatch =
          (prev.summary.currentScore === undefined ||
            serverMatch.summary?.currentScore === prev.summary.currentScore) &&
          (prev.summary.currentOvers === undefined ||
            serverMatch.summary?.currentOvers === prev.summary.currentOvers);
        if (teamMatch && scoreMatch) {
          delete next.summary;
          changed = true;
        }
      }
      if (!changed) return prev;
      return Object.keys(next).length === 0 ? null : next;
    });
  }, [serverMatch, optimisticMatchPatch]);

  const currentComp =
    inningsNo === 1 ? inn1 : inningsNo === 2 ? inn2 : inningsNo === 3 ? super1 : super2;

  const activeStriker = currentComp.currentStrikerName || strikerName;
  const activeNonStriker = currentComp.currentNonStrikerName || nonStrikerName;
  const activeBowler = currentComp.currentBowlerName || bowlerName;

  const battingTeamId = !match
    ? ''
    : inningsNo === 1 || inningsNo === 3
    ? match.summary?.innings1TeamId || match.teamAId
    : (match.summary?.innings1TeamId || match.teamAId) === match.teamAId
    ? match.teamBId
    : match.teamAId;

  const bowlingTeamId = !match
    ? ''
    : battingTeamId === match.teamAId
    ? match.teamBId
    : match.teamAId;

  const playingXIAKey = (match?.playingXIA || []).join(',');
  const playingXIBKey = (match?.playingXIB || []).join(',');
  const teamAIdVal = match?.teamAId || '';

  const battingSquad = useMemo(() => {
    if (!battingTeamId) return [];
    const xiIds = (battingTeamId === teamAIdVal ? playingXIAKey : playingXIBKey).split(',').filter(Boolean);
    const xi = new Set(xiIds);
    return players
      .filter((p) => p.teamId === battingTeamId)
      .sort((a, b) => Number(xi.has(b.id)) - Number(xi.has(a.id)));
  }, [battingTeamId, teamAIdVal, playingXIAKey, playingXIBKey, players]);

  const bowlingSquad = useMemo(() => {
    if (!bowlingTeamId) return [];
    const xiIds = (bowlingTeamId === teamAIdVal ? playingXIAKey : playingXIBKey).split(',').filter(Boolean);
    const xi = new Set(xiIds);
    return players
      .filter((p) => p.teamId === bowlingTeamId)
      .sort((a, b) => Number(xi.has(b.id)) - Number(xi.has(a.id)));
  }, [bowlingTeamId, teamAIdVal, playingXIAKey, playingXIBKey, players]);

  const bowlerLegalBallsMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const ev of currentComp.activeEvents) {
      if (!ev.isLegal) continue;
      const key = (ev.bowlerName || '').trim().toLowerCase();
      if (!key) continue;
      map.set(key, (map.get(key) || 0) + 1);
    }
    return map;
  }, [currentComp.activeEvents]);

  // Auto-advance to Innings 2 on initial load if Innings 1 has already reached its over/all-out limit
  useEffect(() => {
    if (!match?.id || userSelectedInningsTabRef.current) return;
    const matchBpo = match.ballsPerOver || 6;
    const inn1MaxBalls = (match.oversLimit || 20) * matchBpo;
    const inn1Done = inn1.legalBalls >= inn1MaxBalls || inn1.wickets >= 10;
    if (inn1Done && inningsNo === 1 && match.status !== 'completed') {
      setInningsNo(2);
    }
  }, [match?.id, match?.ballsPerOver, match?.oversLimit, match?.status, inn1.legalBalls, inn1.wickets, inningsNo]);

  // Keep Opener 1, Opener 2, and Bowler stable across 2s refreshes; only reset on match/innings/toss switch or active delivery state
  useEffect(() => {
    if (!match?.id) return;
    const contextKey = `${match.id}:${inningsNo}:${battingTeamId}:${bowlingTeamId}`;
    const isContextChanged = lastOpenerContextRef.current !== contextKey;
    if (isContextChanged) {
      lastOpenerContextRef.current = contextKey;
    }

    const bpoVal = match.ballsPerOver || 6;
    const isOverBoundary = currentComp.legalBalls > 0 && currentComp.legalBalls % bpoVal === 0;

    if (currentComp.activeEvents.length > 0) {
      if (currentComp.currentStrikerName) setStrikerName(currentComp.currentStrikerName);
      if (currentComp.currentNonStrikerName) setNonStrikerName(currentComp.currentNonStrikerName);
      // At an over boundary, clear the outgoing bowler so the scorer must strictly pick a new bowler
      if (isContextChanged) {
        setBowlerName(isOverBoundary ? '' : currentComp.currentBowlerName || '');
        setCustomStrikerMode(false);
        setCustomNonStrikerMode(false);
        setCustomBowlerMode(false);
      } else if (!isOverBoundary && currentComp.currentBowlerName) {
        setBowlerName(currentComp.currentBowlerName);
      }
      return;
    }

    if (!isContextChanged) return;

    const batNames = battingSquad.map((p) => p.name);
    const bowlNames = bowlingSquad.map((p) => p.name);
    const preferredBowler =
      bowlingSquad.find((p) => p.role === 'Bowler' || p.role === 'All-Rounder')?.name ||
      bowlNames[0] ||
      'Bowler 1';

    setStrikerName((prev) => {
      if (batNames.length === 0) return prev || 'Opener 1';
      if (batNames.includes(prev)) return prev;
      return batNames[0];
    });
    setNonStrikerName((prev) => {
      if (batNames.length === 0) return prev || 'Opener 2';
      if (batNames.includes(prev) && prev !== batNames[0]) return prev;
      return batNames[1] || batNames[0] || 'Opener 2';
    });
    setBowlerName((prev) => {
      if (bowlNames.length === 0) return prev || 'Bowler 1';
      if (bowlNames.includes(prev)) return prev;
      return preferredBowler;
    });
    setCustomStrikerMode(false);
    setCustomNonStrikerMode(false);
    setCustomBowlerMode(false);
  }, [
    match?.id,
    inningsNo,
    battingTeamId,
    bowlingTeamId,
    currentComp.activeEvents.length,
    currentComp.currentStrikerName,
    currentComp.currentNonStrikerName,
    currentComp.currentBowlerName,
    battingSquad,
    bowlingSquad,
  ]);

  if (!match) {
    return (
      <div className="glass-panel rounded-[22px] p-12 text-center">
        <h1 className="font-display text-xl font-bold">No active match selected</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Create a new match to launch the live ball-by-ball scoring console.
        </p>
        <button
          type="button"
          onClick={() => navigate('create-match')}
          className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Create Match
        </button>
      </div>
    );
  }

  const canScore = Boolean(user && (match.ownerId === user.uid || isAdmin || match.scorerIds?.includes(user.uid)));

  const bpo = match.ballsPerOver || 6;
  const effectiveOversLimit =
    inningsNo >= 3
      ? 1
      : inningsNo === 2 && match.revisedTarget?.overs
      ? match.revisedTarget.overs
      : match.oversLimit;

  const battingTeamShort = battingTeamId === match.teamAId ? match.teamAShort : match.teamBShort;
  const battingTeamName = battingTeamId === match.teamAId ? match.teamAName : match.teamBName;

  const target =
    inningsNo === 2
      ? match.revisedTarget?.targetRuns || inn1.runs + 1
      : inningsNo === 4
      ? super1.runs + 1
      : undefined;

  const ballsLeft = Math.max(0, effectiveOversLimit * bpo - currentComp.legalBalls);
  const runsNeeded = target ? Math.max(0, target - currentComp.runs) : undefined;
  const rrr =
    runsNeeded !== undefined && ballsLeft > 0
      ? Number((runsNeeded / (ballsLeft / bpo)).toFixed(2))
      : undefined;

  const isPowerplay =
    inningsNo <= 2 &&
    Boolean(match.powerplayOvers && match.powerplayOvers > 0) &&
    currentComp.legalBalls < (match.powerplayOvers || 0) * bpo;

  const bowlingTeamName = bowlingTeamId === match.teamAId ? match.teamAName : match.teamBName;

  const linkedTournament = tournaments.find((t) => t.id === match.tournamentId);
  const maxOversPerBowler =
    inningsNo >= 3
      ? 1
      : match.maxOversPerBowler !== undefined
      ? match.maxOversPerBowler
      : linkedTournament?.maxOversPerBowler ?? 0;

  const formatOversFromBalls = (balls: number) => `${Math.floor(balls / bpo)}.${balls % bpo}`;
  const isAtOverBoundary = currentComp.legalBalls > 0 && currentComp.legalBalls % bpo === 0;
  const effectiveSelectedBowler = isAtOverBoundary ? bowlerName.trim() : (bowlerName || activeBowler).trim();
  const selectedBowlerKey = effectiveSelectedBowler.toLowerCase();
  const selectedBowlerBalls = bowlerLegalBallsMap.get(selectedBowlerKey) || 0;
  const isBowlerLimitReached =
    maxOversPerBowler > 0 && selectedBowlerBalls >= maxOversPerBowler * bpo;

  const isOversLimitReached = currentComp.legalBalls >= effectiveOversLimit * bpo;
  const isAllOut = currentComp.wickets >= 10;
  const isTargetChased = Boolean(target !== undefined && currentComp.runs >= target);
  const isInningsComplete = isOversLimitReached || isAllOut || isTargetChased;

  const completedOversCount = Math.floor(currentComp.legalBalls / bpo);
  const prevOverFinishingBowler = useMemo(() => {
    if (completedOversCount < 1) return '';
    const targetLegalIdx = completedOversCount * bpo;
    let legalSeen = 0;
    for (const ev of currentComp.activeEvents) {
      if (!ev.isLegal) continue;
      legalSeen += 1;
      if (legalSeen === targetLegalIdx) {
        return (ev.bowlerName || '').trim();
      }
    }
    return '';
  }, [currentComp.activeEvents, completedOversCount, bpo]);

  const prevOverFinishingBowlerKey = prevOverFinishingBowler.toLowerCase();
  const isConsecutiveBowlerBlocked = Boolean(
    !isInningsComplete && prevOverFinishingBowlerKey && selectedBowlerKey === prevOverFinishingBowlerKey
  );
  const isNextBowlerRequired = Boolean(
    !isInningsComplete && isAtOverBoundary && (!effectiveSelectedBowler || isConsecutiveBowlerBlocked)
  );
  const lastCompletedOverSummary =
    completedOversCount >= 1 ? currentComp.overs[completedOversCount - 1] : undefined;

  const inn1TeamIdForMeta = match.summary?.innings1TeamId || match.teamAId;
  const inn2TeamIdForMeta = inn1TeamIdForMeta === match.teamAId ? match.teamBId : match.teamAId;
  const inn2TeamName = inn2TeamIdForMeta === match.teamAId ? match.teamAName : match.teamBName;
  const inn2TeamShort = inn2TeamIdForMeta === match.teamAId ? match.teamAShort : match.teamBShort;
  const inn1TeamName = inn1TeamIdForMeta === match.teamAId ? match.teamAName : match.teamBName;

  const inn2BattingSquad = useMemo(() => {
    const xiIds = inn2TeamIdForMeta === match.teamAId ? match.playingXIA || [] : match.playingXIB || [];
    const xi = new Set(xiIds);
    return players
      .filter((p) => p.teamId === inn2TeamIdForMeta)
      .sort((a, b) => Number(xi.has(b.id)) - Number(xi.has(a.id)));
  }, [players, inn2TeamIdForMeta, match.teamAId, match.playingXIA, match.playingXIB]);

  const inn2BowlingSquad = useMemo(() => {
    const xiIds = inn1TeamIdForMeta === match.teamAId ? match.playingXIA || [] : match.playingXIB || [];
    const xi = new Set(xiIds);
    return players
      .filter((p) => p.teamId === inn1TeamIdForMeta)
      .sort((a, b) => Number(xi.has(b.id)) - Number(xi.has(a.id)));
  }, [players, inn1TeamIdForMeta, match.teamAId, match.playingXIA, match.playingXIB]);

  const openInnings2SetupModal = () => {
    const batNames = inn2BattingSquad.map((p) => p.name);
    const bowlNames = inn2BowlingSquad.map((p) => p.name);
    const defaultBat1 = batNames[0] || 'Opener 1';
    const defaultBat2 = batNames[1] || batNames[0] || 'Opener 2';
    const defaultBowl =
      inn2BowlingSquad.find((p) => p.role === 'Bowler' || p.role === 'All-Rounder')?.name ||
      bowlNames[0] ||
      'Bowler 1';

    setInn2Striker(defaultBat1);
    setInn2NonStriker(defaultBat2);
    setInn2Bowler(defaultBowl);
    setInn2CustomStriker(batNames.length === 0);
    setInn2CustomNonStriker(batNames.length === 0);
    setInn2CustomBowler(bowlNames.length === 0);
    setShowInnings2Modal(true);
  };

  const openNextBowlerPrompt = (blockedBowlerName: string, ballsMap: Map<string, number>) => {
    const blockedKey = blockedBowlerName.trim().toLowerCase();
    const eligible = bowlingOptions.filter((name) => {
      const key = name.trim().toLowerCase();
      if (!key || key === blockedKey) return false;
      const balls = ballsMap.get(key) || 0;
      return !(maxOversPerBowler > 0 && balls >= maxOversPerBowler * bpo);
    });
    setNextBowlerSelection(eligible[0] || '');
    setCustomNextBowlerMode(eligible.length === 0);
    setShowNextBowlerModal(true);
  };

  const battingOptions = Array.from(
    new Set([
      ...battingSquad.map((p) => p.name),
      ...currentComp.batters.map((b) => b.name),
    ].filter(Boolean))
  );
  const bowlingOptions = Array.from(
    new Set([
      ...bowlingSquad.map((p) => p.name),
      ...currentComp.bowlers.map((b) => b.name),
    ].filter(Boolean))
  );
  const hasAnyDeliveries =
    inn1.activeEvents.length > 0 ||
    inn2.activeEvents.length > 0 ||
    super1.activeEvents.length > 0 ||
    super2.activeEvents.length > 0;
  const battingXISet = new Set(
    battingTeamId === match.teamAId ? match.playingXIA || [] : match.playingXIB || []
  );
  const bowlingXISet = new Set(
    bowlingTeamId === match.teamAId ? match.playingXIA || [] : match.playingXIB || []
  );
  const incomingBatterOptions = battingOptions.filter(
    (name) =>
      name !== strikerName &&
      name !== nonStrikerName &&
      !currentComp.batters.some((b) => b.name === name && b.isOut)
  );

  const potmCandidates =
    match.officialScorecard && inn1.activeEvents.length === 0
      ? rankPotmFromOfficialScorecard(match.officialScorecard)
      : rankPotmFromLiveInnings([inn1, inn2]);

  const buildMatchSyncSnapshot = (
    updatedEvents: BallEventDoc[],
    extraNames: string[] = []
  ) => {
    const nextInn1 =
      inningsNo === 1
        ? computeInningsState(updatedEvents, 1, { oversLimit: match.oversLimit, ballsPerOver: bpo })
        : inn1;
    const nextInn2 =
      inningsNo === 2
        ? computeInningsState(updatedEvents, 2, {
            oversLimit: match.revisedTarget?.overs || match.oversLimit,
            ballsPerOver: bpo,
          })
        : inn2;
    const nextSuper1 =
      inningsNo === 3
        ? computeInningsState(updatedEvents, 3, { oversLimit: 1, ballsPerOver: bpo })
        : super1;
    const nextSuper2 =
      inningsNo === 4
        ? computeInningsState(updatedEvents, 4, { oversLimit: 1, ballsPerOver: bpo })
        : super2;

    const nextActiveComp =
      inningsNo === 1
        ? nextInn1
        : inningsNo === 2
        ? nextInn2
        : inningsNo === 3
        ? nextSuper1
        : nextSuper2;

    const justFinishedInn1 =
      inningsNo === 1 &&
      (nextInn1.legalBalls >= match.oversLimit * bpo || nextInn1.wickets >= 10);

    const nextBallsLeft = Math.max(0, effectiveOversLimit * bpo - nextActiveComp.legalBalls);
    const nextRunsNeeded = target ? Math.max(0, target - nextActiveComp.runs) : undefined;
    const nextRrr =
      nextRunsNeeded !== undefined && nextBallsLeft > 0
        ? Number((nextRunsNeeded / (nextBallsLeft / bpo)).toFixed(2))
        : undefined;

    const summary = {
      innings1Score: `${nextInn1.runs}/${nextInn1.wickets}`,
      innings1Overs: nextInn1.oversFormatted,
      innings2Score:
        inningsNo === 2 || nextInn2.activeEvents.length > 0
          ? `${nextInn2.runs}/${nextInn2.wickets}`
          : undefined,
      innings2Overs: nextInn2.oversFormatted,
      currentScore: justFinishedInn1
        ? `${nextInn2.runs}/${nextInn2.wickets}`
        : `${nextActiveComp.runs}/${nextActiveComp.wickets}`,
      currentOvers: justFinishedInn1 ? nextInn2.oversFormatted : nextActiveComp.oversFormatted,
      battingShort: justFinishedInn1 ? inn2TeamShort : battingTeamShort,
      target: inningsNo === 2 ? target : justFinishedInn1 ? nextInn1.runs + 1 : undefined,
      innings1Runs: nextInn1.runs,
      innings1Balls: nextInn1.legalBalls,
      innings1Wickets: nextInn1.wickets,
      innings1OversQuota: match.oversLimit,
      innings1AllOut: nextInn1.wickets >= 10,
      innings2Runs: nextInn2.runs,
      innings2Balls: nextInn2.legalBalls,
      innings2Wickets: nextInn2.wickets,
      innings2OversQuota: match.revisedTarget?.overs || match.oversLimit,
      innings2AllOut: nextInn2.wickets >= 10,
      innings1TeamId: inn1TeamIdForMeta,
      innings2TeamId: inn2TeamIdForMeta,
      isDlsRevised: Boolean(match.revisedTarget?.targetRuns),
      hasSuperOver: Boolean(inningsNo >= 3 || nextSuper1.activeEvents.length > 0 || nextSuper2.activeEvents.length > 0),
    };

    const cleanSummary = Object.fromEntries(Object.entries(summary).filter(([, v]) => v !== undefined));
    const activePlayers = buildActivePlayersList(match, updatedEvents, extraNames);
    const liveState = {
      striker: justFinishedInn1
        ? inn2BattingSquad[0]?.name || 'Opener 1'
        : nextActiveComp.currentStrikerName || strikerName,
      nonStriker: justFinishedInn1
        ? inn2BattingSquad[1]?.name || 'Opener 2'
        : nextActiveComp.currentNonStrikerName || nonStrikerName || '',
      bowler: justFinishedInn1
        ? inn2BowlingSquad.find((p) => p.role === 'Bowler' || p.role === 'All-Rounder')?.name ||
          inn2BowlingSquad[0]?.name ||
          'Bowler 1'
        : nextActiveComp.currentBowlerName || bowlerName,
      innings: justFinishedInn1 ? 2 : inningsNo,
      runRate: justFinishedInn1 ? 0 : nextActiveComp.runRate,
      ...(!justFinishedInn1 && nextRrr !== undefined ? { requiredRunRate: nextRrr } : {}),
      isFreeHit: justFinishedInn1 ? false : nextActiveComp.isNextBallFreeHit,
    };

    return {
      nextActiveComp,
      nextBallsLeft,
      nextRunsNeeded,
      nextRrr,
      cleanSummary,
      activePlayers,
      liveState,
    };
  };

  const recordBall = async (opts: {
    runsBat: number;
    overrideExtraType?: ExtraType;
    overrideExtraRuns?: number;
    overridePenaltyRuns?: number;
    wicket?: DismissalType;
    dismissed?: string;
    fielder?: string;
    nextBat?: string;
    overrideShotCoords?: { angle: number; dist: number } | null;
    clearShotCoords?: boolean;
  }) => {
    if (!canScore || !user) {
      showToast('Sign in as the match owner or scorer to record deliveries.', 'error');
      return;
    }
    if (match.status === 'completed') {
      showToast('This match is already completed.', 'error');
      return;
    }
    if (isInningsComplete) {
      showToast(
        isTargetChased
          ? 'Target already chased in this innings.'
          : isAllOut
          ? 'All 10 wickets have fallen in this innings.'
          : `Innings over limit (${effectiveOversLimit}.0 overs) completed.`,
        'error'
      );
      return;
    }
    if (isBowlerLimitReached) {
      showToast(
        `${bowlerName || activeBowler} has completed their ${maxOversPerBowler}-over limit. Pick another bowler.`,
        'error'
      );
      return;
    }
    if (isConsecutiveBowlerBlocked || isNextBowlerRequired) {
      showToast(
        prevOverFinishingBowler
          ? `Over ${completedOversCount} complete. Select a different bowler from ${prevOverFinishingBowler} to continue.`
          : 'Select a new bowler to start the next over.',
        'error'
      );
      openNextBowlerPrompt(prevOverFinishingBowler, bowlerLegalBallsMap);
      return;
    }

    const exType = opts.overrideExtraType ?? extraType;
    const baseExRuns = opts.overrideExtraRuns !== undefined ? opts.overrideExtraRuns : extraRuns;
    const exRuns =
      opts.overrideExtraRuns !== undefined
        ? opts.overrideExtraRuns
        : exType === 'wide' || exType === 'noball'
        ? Math.max(1, baseExRuns || 1)
        : exType === 'bye' || exType === 'legbye'
        ? Math.max(1, baseExRuns || opts.runsBat || 1)
        : 0;
    const pen =
      exType === 'penalty'
        ? Math.max(1, (opts.overridePenaltyRuns ?? penaltyRuns) || 5)
        : 0;
    const isLegal = exType !== 'wide' && exType !== 'noball' && exType !== 'penalty';
    const nextSeq = events.reduce((max, e) => Math.max(max, e.sequence), 0) + 1;

    const resolvedShotCoords = opts.clearShotCoords
      ? null
      : opts.overrideShotCoords !== undefined
      ? opts.overrideShotCoords
      : shotCoords;

    const draft: Omit<BallEventDoc, 'id' | 'createdAt' | 'recordedBy'> = {
      sequence: nextSeq,
      innings: inningsNo,
      overNo: Math.floor(currentComp.legalBalls / bpo),
      ballInOver: (currentComp.legalBalls % bpo) + (isLegal ? 1 : 0),
      isLegal,
      isSuperOver: inningsNo >= 3,
      isFreeHit: currentComp.isNextBallFreeHit,
      isUndone: false,
      strikerName: (strikerName || activeStriker).slice(0, 64),
      nonStrikerName: (nonStrikerName || activeNonStriker).slice(0, 64),
      bowlerName: (effectiveSelectedBowler || activeBowler).slice(0, 64),
      runsBat: exType === 'wide' || exType === 'bye' || exType === 'legbye' ? 0 : opts.runsBat,
      extraType: exType,
      extraRuns: exRuns,
      penaltyRuns: pen,
      wicketType: opts.wicket || '',
      dismissedPlayerName: opts.dismissed || '',
      fielderName: (opts.fielder || '').slice(0, 64),
      nextBatterName: (opts.nextBat || '').slice(0, 64),
      ...(resolvedShotCoords ? { shotAngle: resolvedShotCoords.angle, shotDistance: resolvedShotCoords.dist } : {}),
      ...(pitchCoords ? { pitchX: pitchCoords.x, pitchY: pitchCoords.y } : {}),
    };

    const eventId = `ev-${nextSeq}-${Date.now().toString(36)}`;
    const preliminaryComp = computeInningsState(
      [...events, { ...draft, id: eventId, recordedBy: user.uid }],
      inningsNo,
      { oversLimit: effectiveOversLimit, ballsPerOver: bpo }
    );
    const isWon = Boolean(target && preliminaryComp.runs >= target);
    const sticker = detectStickerForEvent(
      { ...draft, id: eventId, recordedBy: user.uid },
      currentComp,
      preliminaryComp,
      isWon
    );
    const hadCustomNote = Boolean(customComment.trim());
    const commentary = (customComment.trim() || generateAutoCommentary(draft)).slice(0, 280);

    const payload: Omit<BallEventDoc, 'id' | 'createdAt'> = {
      ...draft,
      commentary,
      stickerKey: sticker,
      recordedBy: user.uid,
    };

    const optimisticEv: BallEventDoc = { ...payload, id: eventId };
    const updatedEvents = [...events, optimisticEv];
    const {
      nextActiveComp: nextComp,
      nextBallsLeft,
      nextRunsNeeded,
      nextRrr,
      cleanSummary,
      activePlayers,
      liveState,
    } = buildMatchSyncSnapshot(updatedEvents, [
      preliminaryComp.currentStrikerName || draft.strikerName,
      preliminaryComp.currentNonStrikerName || draft.nonStrikerName || '',
      preliminaryComp.currentBowlerName || draft.bowlerName,
    ]);

    // Instant smooth UI updates
    if (sticker) {
      triggerSticker(sticker, commentary.slice(0, 52));
    }
    if (nextComp.currentStrikerName) setStrikerName(nextComp.currentStrikerName);
    if (nextComp.currentNonStrikerName) setNonStrikerName(nextComp.currentNonStrikerName);

    setExtraType('none');
    setExtraRuns(0);
    setPenaltyRuns(0);
    setCustomComment('');
    setShotCoords(null);
    setPitchCoords(null);

    const nextJustCompletedOversLimit = nextComp.legalBalls >= effectiveOversLimit * bpo;
    const nextJustAllOut = nextComp.wickets >= 10;
    const nextJustWon = Boolean(target && nextComp.runs >= target);
    const nextInningsEnded = nextJustCompletedOversLimit || nextJustAllOut || nextJustWon;
    const nextOverJustCompleted =
      !nextInningsEnded && isLegal && nextComp.legalBalls > 0 && nextComp.legalBalls % bpo === 0;

    const triggerPostBallWorkflow = () => {
      if (inningsNo === 1 && nextInningsEnded) {
        userSelectedInningsTabRef.current = false;
        setInningsNo(2);
        openInnings2SetupModal();
        showToast(
          `1st Innings complete (${nextComp.runs}/${nextComp.wickets} in ${nextComp.oversFormatted} ov). ${inn2TeamName} need ${nextComp.runs + 1} to win.`,
          'success'
        );
      } else if (inningsNo === 2 && nextInningsEnded) {
        showToast(
          nextJustWon
            ? `${battingTeamName} chased down the target!`
            : `2nd Innings complete (${nextComp.runs}/${nextComp.wickets}). Tap End Match to finalize.`,
          'success'
        );
      } else if (nextOverJustCompleted) {
        const updatedBallsMap = new Map(bowlerLegalBallsMap);
        const bKey = (draft.bowlerName || '').trim().toLowerCase();
        if (bKey) updatedBallsMap.set(bKey, (updatedBallsMap.get(bKey) || 0) + 1);
        setBowlerName('');
        setCustomBowlerMode(false);
        openNextBowlerPrompt(draft.bowlerName, updatedBallsMap);
      }
    };

    if (!isOnline) {
      setPendingAddedEvents((prev) => [...prev, optimisticEv]);
      await enqueueOfflineBallEvent({ eventId, matchId: match.id, payload, queuedAt: Date.now() });
      await refreshPendingSync();
      showToast('Saved offline. Will sync automatically when reconnected.', 'info');
      triggerPostBallWorkflow();
      return;
    }

    // Apply optimistic state immediately and queue for strict 2-second backend batch sync
    setPendingAddedEvents((prev) => [...prev, optimisticEv]);
    const matchPatchPayload = {
      summary: cleanSummary,
      activePlayers,
      liveState,
      status: match.status === 'upcoming' ? 'live' : match.status,
    };
    setOptimisticMatchPatch((prev) => ({ ...(prev || {}), ...matchPatchPayload }));

    const q = pendingQueueRef.current;
    q.added.set(eventId, payload);
    q.matchPatch = { ...(q.matchPatch || {}), ...matchPatchPayload };

    if (!hadCustomNote) {
      const strikerStats = nextComp.batters.find(
        (b) => b.name.toLowerCase() === (draft.strikerName || '').toLowerCase()
      );
      q.aiJobs.push({
        eventId,
        body: {
          matchTitle: match.title,
          format: match.format,
          venue: match.venue || match.city || '',
          innings: inningsNo,
          battingTeam: battingTeamName || battingTeamShort || 'Batting',
          bowlingTeam: bowlingTeamName || 'Bowling',
          overBallLabel: formatBallBadge(optimisticEv),
          strikerName: draft.strikerName,
          nonStrikerName: draft.nonStrikerName,
          bowlerName: draft.bowlerName,
          runsBat: draft.runsBat,
          extraType: draft.extraType,
          extraRuns: draft.extraRuns,
          penaltyRuns: draft.penaltyRuns,
          wicketType: draft.wicketType,
          dismissedPlayerName: draft.dismissedPlayerName,
          fielderName: draft.fielderName,
          nextBatterName: draft.nextBatterName,
          scoreAfter: `${nextComp.runs}/${nextComp.wickets}`,
          oversAfter: nextComp.oversFormatted,
          crr: nextComp.runRate,
          target,
          runsNeeded: nextRunsNeeded,
          ballsLeft: nextBallsLeft,
          rrr: nextRrr,
          isPowerplay,
          isFreeHit: draft.isFreeHit,
          isSuperOver: draft.isSuperOver,
          isWon,
          isAllOut: nextComp.wickets >= 10,
          strikerRuns: strikerStats?.runs,
          strikerBalls: strikerStats?.balls,
        },
      });
    }

    updatePendingBadge();
    scheduleBatchFlush();
    triggerPostBallWorkflow();
  };

  const handleUndo = () => {
    if (!canScore) return;
    const lastActive = [...events]
      .filter((e) => e.innings === inningsNo && !e.isUndone)
      .sort((a, b) => b.sequence - a.sequence)[0];
    if (!lastActive) {
      showToast('Nothing to undo in this innings.', 'info');
      return;
    }

    setShowNextBowlerModal(false);
    setPendingShotInput(null);
    setPendingShotCoords(null);

    const updatedEvents = events.map((ev) => (ev.id === lastActive.id ? { ...ev, isUndone: true } : ev));
    const { nextActiveComp, cleanSummary, activePlayers, liveState } = buildMatchSyncSnapshot(updatedEvents);

    setPendingUndoneMap((prev) => ({ ...prev, [lastActive.id]: true }));
    if (nextActiveComp.currentStrikerName) setStrikerName(nextActiveComp.currentStrikerName);
    if (nextActiveComp.currentNonStrikerName) setNonStrikerName(nextActiveComp.currentNonStrikerName);
    if (nextActiveComp.currentBowlerName) setBowlerName(nextActiveComp.currentBowlerName);

    const matchPatchPayload = {
      summary: cleanSummary,
      activePlayers,
      liveState,
    };
    setOptimisticMatchPatch((prev) => ({ ...(prev || {}), ...matchPatchPayload }));

    const q = pendingQueueRef.current;
    q.undone.set(lastActive.id, true);
    q.matchPatch = { ...(q.matchPatch || {}), ...matchPatchPayload };
    updatePendingBadge();
    scheduleBatchFlush();

    showToast(`Undid ball: ${formatBallBadge(lastActive)}`, 'info');
  };

  const handleRedo = () => {
    if (!canScore) return;
    const firstUndone = [...events]
      .filter((e) => e.innings === inningsNo && e.isUndone)
      .sort((a, b) => a.sequence - b.sequence)[0];
    if (!firstUndone) {
      showToast('Nothing to redo in this innings.', 'info');
      return;
    }

    const updatedEvents = events.map((ev) => (ev.id === firstUndone.id ? { ...ev, isUndone: false } : ev));
    const { nextActiveComp, cleanSummary, activePlayers, liveState } = buildMatchSyncSnapshot(updatedEvents);

    setPendingUndoneMap((prev) => ({ ...prev, [firstUndone.id]: false }));
    if (nextActiveComp.currentStrikerName) setStrikerName(nextActiveComp.currentStrikerName);
    if (nextActiveComp.currentNonStrikerName) setNonStrikerName(nextActiveComp.currentNonStrikerName);
    if (nextActiveComp.currentBowlerName) setBowlerName(nextActiveComp.currentBowlerName);

    const matchPatchPayload = {
      summary: cleanSummary,
      activePlayers,
      liveState,
    };
    setOptimisticMatchPatch((prev) => ({ ...(prev || {}), ...matchPatchPayload }));

    const q = pendingQueueRef.current;
    q.undone.set(firstUndone.id, false);
    q.matchPatch = { ...(q.matchPatch || {}), ...matchPatchPayload };
    updatePendingBadge();
    scheduleBatchFlush();

    showToast(`Restored ball: ${formatBallBadge(firstUndone)}`, 'success');
  };

  const handleSwapStrike = () => {
    const tmp = strikerName;
    const tmpCustom = customStrikerMode;
    setStrikerName(nonStrikerName);
    setNonStrikerName(tmp);
    setCustomStrikerMode(customNonStrikerMode);
    setCustomNonStrikerMode(tmpCustom);
    showToast('Strike rotated.', 'info');
  };

  const handleUpdateToss = async (nextWinnerId: string, nextDecision: 'bat' | 'bowl') => {
    if (!canScore || !user) {
      showToast('Sign in as the match owner or scorer to update toss.', 'error');
      return;
    }
    if (match.status === 'completed') {
      showToast('Cannot update toss after the match is completed.', 'error');
      return;
    }
    if (!isOnline) {
      showToast('Reconnect to the internet to update toss settings.', 'error');
      return;
    }

    setSavingToss(true);
    try {
      const updatePayload: Record<string, unknown> = {
        tossWinnerId: nextWinnerId,
        tossDecision: nextDecision,
      };

      let optimisticSummaryPatch: Partial<MatchDoc['summary']> | undefined;
      if (!hasAnyDeliveries) {
        const otherTeamId = nextWinnerId === match.teamAId ? match.teamBId : match.teamAId;
        const newInnings1TeamId = nextDecision === 'bat' ? nextWinnerId : otherTeamId;
        const newInnings2TeamId = newInnings1TeamId === match.teamAId ? match.teamBId : match.teamAId;
        const newBattingShort = newInnings1TeamId === match.teamAId ? match.teamAShort : match.teamBShort;
        const nextSummary = {
          ...(match.summary || {}),
          innings1TeamId: newInnings1TeamId,
          innings2TeamId: newInnings2TeamId,
          ...(inningsNo === 1 && newBattingShort ? { battingShort: newBattingShort } : {}),
        };
        const cleanNextSummary = Object.fromEntries(
          Object.entries(nextSummary).filter(([, v]) => v !== undefined)
        );
        updatePayload.summary = cleanNextSummary;
        optimisticSummaryPatch = cleanNextSummary;
      }

      // Immediate optimistic feedback for Toss controls & batting team
      setOptimisticMatchPatch((prev) => ({
        ...(prev || {}),
        tossWinnerId: nextWinnerId,
        tossDecision: nextDecision,
        ...(optimisticSummaryPatch ? { summary: optimisticSummaryPatch } : {}),
      }));

      await updateDoc(doc(db, 'matches', match.id), {
        ...updatePayload,
        updatedAt: serverTimestamp(),
      });
      const winnerLabel =
        (nextWinnerId === match.teamAId ? match.teamAName : match.teamBName) ||
        (nextWinnerId === match.teamAId ? match.teamAShort : match.teamBShort) ||
        'Team';
      const actionLabel = nextDecision === 'bat' ? 'bat' : 'field';
      showToast(
        hasAnyDeliveries
          ? `${winnerLabel} won toss & elected to ${actionLabel} (active innings unchanged).`
          : `${winnerLabel} won toss & elected to ${actionLabel} — batting team updated.`,
        'success'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `matches/${match.id}`);
    } finally {
      setSavingToss(false);
    }
  };

  const handleSaveRevisedTarget = async () => {
    if (!canScore) return;
    const revisedTarget = {
      targetRuns: Math.max(1, revisedTargetInput),
      overs: Math.max(1, revisedOversInput),
      reason: rainReason.trim().slice(0, 120) || 'Revised target',
    };
    try {
      setOptimisticMatchPatch((prev) => ({ ...(prev || {}), revisedTarget }));
      await updateDoc(doc(db, 'matches', match.id), {
        revisedTarget,
        updatedAt: serverTimestamp(),
      });
      setShowRainModal(false);
      showToast(`Revised target set: ${revisedTargetInput} in ${revisedOversInput} overs.`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `matches/${match.id}`);
    }
  };

  const handleCompleteMatch = () => {
    if (!canScore || !user) return;
    if (!isOnline) {
      showToast('Reconnect to the internet to finalize the match.', 'error');
      return;
    }

    const i1Team = match.summary?.innings1TeamId || match.teamAId;
    const i2Team = i1Team === match.teamAId ? match.teamBId : match.teamAId;
    const i1Name = i1Team === match.teamAId ? match.teamAName : match.teamBName;
    const i2Name = i2Team === match.teamAId ? match.teamAName : match.teamBName;
    const targetRuns = match.revisedTarget?.targetRuns || inn1.runs + 1;

    let winnerTeamId = '';
    let resultText = 'Match Tied';
    if (inn2.runs >= targetRuns) {
      winnerTeamId = i2Team;
      resultText = `${i2Name} won by ${Math.max(1, 10 - inn2.wickets)} wickets`;
    } else if (inn1.runs > inn2.runs) {
      winnerTeamId = i1Team;
      resultText = `${i1Name} won by ${inn1.runs - inn2.runs} runs`;
    }

    const finalSummary = {
      innings1Score: `${inn1.runs}/${inn1.wickets}`,
      innings1Overs: inn1.oversFormatted,
      innings2Score: `${inn2.runs}/${inn2.wickets}`,
      innings2Overs: inn2.oversFormatted,
      currentScore: `${inn2.runs}/${inn2.wickets}`,
      currentOvers: inn2.oversFormatted,
      battingShort: i2Team === match.teamAId ? match.teamAShort : match.teamBShort,
      target: targetRuns,
      innings1Runs: inn1.runs,
      innings1Balls: inn1.legalBalls,
      innings1Wickets: inn1.wickets,
      innings1OversQuota: match.oversLimit,
      innings1AllOut: inn1.wickets >= 10,
      innings2Runs: inn2.runs,
      innings2Balls: inn2.legalBalls,
      innings2Wickets: inn2.wickets,
      innings2OversQuota: match.revisedTarget?.overs || match.oversLimit,
      innings2AllOut: inn2.wickets >= 10,
      innings1TeamId: i1Team,
      innings2TeamId: i2Team,
      isDlsRevised: Boolean(match.revisedTarget?.targetRuns),
      hasSuperOver: Boolean(super1.activeEvents.length > 0 || super2.activeEvents.length > 0),
    };

    const finalMatchPayload = {
      status: 'completed' as const,
      winnerTeamId,
      resultText,
      summary: finalSummary,
      activePlayers: buildActivePlayersList(match, events),
      playerOfMatch:
        playerOfMatch.trim().slice(0, 80) ||
        potmCandidates[0]?.name ||
        inn1.batters[0]?.name ||
        '',
    };

    setOptimisticMatchPatch((prev) => ({ ...(prev || {}), ...finalMatchPayload }));
    const q = pendingQueueRef.current;
    q.matchPatch = { ...(q.matchPatch || {}), ...finalMatchPayload };
    q.completionJob = {
      matchId: match.id,
      resultText,
      inn1Batters: inn1.batters,
      inn2Batters: inn2.batters,
      inn1Bowlers: inn1.bowlers,
      inn2Bowlers: inn2.bowlers,
    };

    triggerSticker('MATCH_WON', resultText);
    setShowFinishModal(false);
    updatePendingBadge();
    scheduleBatchFlush();
  };

  const handleSaveEdit = () => {
    if (!editingEvent || !canScore) return;
    const cleanComment = editComm.slice(0, 280);
    const updatedEvents = events.map((ev) =>
      ev.id === editingEvent.id ? { ...ev, runsBat: editRuns, commentary: cleanComment } : ev
    );
    const { cleanSummary, activePlayers, liveState } = buildMatchSyncSnapshot(updatedEvents);

    setPendingEditedMap((prev) => ({
      ...prev,
      [editingEvent.id]: { runsBat: editRuns, commentary: cleanComment },
    }));
    const matchPatchPayload = {
      summary: cleanSummary,
      activePlayers,
      liveState,
    };
    setOptimisticMatchPatch((prev) => ({ ...(prev || {}), ...matchPatchPayload }));

    const q = pendingQueueRef.current;
    q.edited.set(editingEvent.id, { runsBat: editRuns, commentary: cleanComment });
    q.matchPatch = { ...(q.matchPatch || {}), ...matchPatchPayload };

    setEditingEvent(null);
    updatePendingBadge();
    scheduleBatchFlush();
    showToast('Ball event updated.', 'success');
  };

  const tossWinnerName =
    match.tossWinnerId === match.teamAId
      ? match.teamAName || match.teamAShort || 'Team A'
      : match.tossWinnerId === match.teamBId
      ? match.teamBName || match.teamBShort || 'Team B'
      : '';

  return (
    <div className="space-y-5">
      {/* Compact Broadcast Header */}
      <div className="rounded-[26px] border border-white/15 bg-[#070E1A]/85 p-5 text-white shadow-2xl backdrop-blur-2xl sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[#39FF88]">Innings {inningsNo}{inningsNo >= 3 ? ' (Super Over)' : ''}</span>
            <span aria-hidden="true">·</span>
            <span>{match.format}</span>
            {isPowerplay && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-sky-400">Powerplay</span>
              </>
            )}
            {currentComp.isNextBallFreeHit && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-bold text-amber-400">
                  <Zap className="h-3.5 w-3.5" /> Free Hit
                </span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('scorecard', { matchId: match.id })}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium hover:bg-white/10"
            >
              <FileText className="h-3.5 w-3.5" />
              Scorecard
            </button>
            <button
              type="button"
              onClick={() => navigate('analytics', { matchId: match.id })}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium hover:bg-white/10"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Analytics
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-400">{battingTeamName}</p>
            <div className="mt-1 flex items-baseline gap-3">
              <span className="font-mono text-4xl font-bold tabular-nums sm:text-5xl">
                {currentComp.runs}/{currentComp.wickets}
              </span>
              <span className="font-mono text-lg text-slate-300 tabular-nums">
                ({currentComp.oversFormatted} / {effectiveOversLimit}.0 ov)
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-6 font-mono text-xs tabular-nums">
            <div>
              <p className="text-slate-400">CRR</p>
              <p className="text-lg font-bold text-white">{currentComp.runRate.toFixed(2)}</p>
            </div>
            {target !== undefined ? (
              <>
                <div>
                  <p className="text-slate-400">Need</p>
                  <p className="text-lg font-bold text-[#39FF88]">{runsNeeded} off {ballsLeft}</p>
                </div>
                <div>
                  <p className="text-slate-400">RRR</p>
                  <p className="text-lg font-bold text-sky-400">{rrr?.toFixed(2) ?? '—'}</p>
                </div>
              </>
            ) : (
              <div>
                <p className="text-slate-400">Proj.</p>
                <p className="text-lg font-bold text-sky-400">{currentComp.projectedScore}</p>
              </div>
            )}
          </div>
        </div>

        {/* Last 6 Balls Strip */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
          <span className="mr-1 text-[11px] font-medium text-slate-400">Recent:</span>
          {currentComp.lastSixBalls.length === 0 ? (
            <span className="text-xs text-slate-500">No deliveries yet</span>
          ) : (
            currentComp.lastSixBalls.map((b, i) => (
              <span
                key={i}
                className={`flex h-8 min-w-[32px] items-center justify-center rounded-lg px-2 font-mono text-xs font-bold tabular-nums ${
                  b.isWicket
                    ? 'bg-rose-600 text-white'
                    : b.isSix
                    ? 'bg-[#39FF88] text-[#070E1A]'
                    : b.isFour
                    ? 'bg-blue-600 text-white'
                    : b.isExtra
                    ? 'bg-amber-500 text-[#070E1A]'
                    : 'bg-white/10 text-white'
                }`}
              >
                {b.label}
              </span>
            ))
          )}
        </div>
      </div>

      {match.status === 'completed' && (() => {
        const award = resolveDisplayedPotm(match, [inn1, inn2]);
        return (
          <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-amber-500/35 bg-amber-500/10 p-5">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-300">
                <Trophy className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                  Match Complete{match.resultText ? ` · ${match.resultText}` : ''}
                </p>
                <p className="mt-0.5 font-display text-lg font-bold text-slate-900 dark:text-white">
                  {award ? `Man of the Match: ${award.name}` : 'Result Finalized'}
                </p>
                {award?.summary && (
                  <p className="font-mono text-xs font-semibold tabular-nums text-amber-800 dark:text-amber-200">
                    {award.summary}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('scorecard', { matchId: match.id })}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-400"
            >
              <FileText className="h-3.5 w-3.5" /> View Scorecard
            </button>
          </div>
        );
      })()}

      {!canScore && (
        <div className="flex items-center gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-200">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>View-only mode. Sign in as the match owner or an assigned scorer to record deliveries.</span>
        </div>
      )}

      {/* Innings Switcher & Match Operations */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 glass-segmented rounded-xl p-1">
          {[1, 2, 3, 4].map((inn) => (
            <button
              key={inn}
              type="button"
              onClick={() => {
                userSelectedInningsTabRef.current = true;
                setInningsNo(inn);
              }}
              className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                inningsNo === inn
                  ? 'glass-segmented-active text-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {inn <= 2 ? `Innings ${inn}` : `Super ${inn - 2}`}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(pendingSyncCount > 0 || isSyncingBatch) && (
            <span className="px-2 text-[11px] font-medium tabular-nums text-slate-500 dark:text-slate-400">
              {isSyncingBatch ? 'Syncing score…' : `Queued (${pendingSyncCount}) · 2s sync`}
            </span>
          )}
          <button
            type="button"
            onClick={handleUndo}
            disabled={!canScore || match.status === 'completed'}
            className="inline-flex min-h-[40px] items-center gap-1.5 glass-control rounded-xl px-3 py-2 text-xs font-semibold disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" /> Undo
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={!canScore || match.status === 'completed'}
            className="inline-flex min-h-[40px] items-center gap-1.5 glass-control rounded-xl px-3 py-2 text-xs font-semibold disabled:opacity-40"
          >
            <Redo2 className="h-3.5 w-3.5" /> Redo
          </button>
          <button
            type="button"
            onClick={() => setShowRainModal(true)}
            disabled={!canScore || match.status === 'completed'}
            className="inline-flex min-h-[40px] items-center gap-1.5 glass-control rounded-xl px-3 py-2 text-xs font-semibold disabled:opacity-40"
          >
            <CloudRain className="h-3.5 w-3.5" /> DLS
          </button>
          <button
            type="button"
            onClick={() => {
              const suggested = match.playerOfMatch?.trim() || potmCandidates[0]?.name || '';
              if (suggested) {
                setPlayerOfMatch(suggested);
                const inList = potmCandidates.some((c) => c.name.toLowerCase() === suggested.toLowerCase());
                setUseCustomPotm(!inList && potmCandidates.length > 0);
              } else {
                setUseCustomPotm(true);
              }
              setShowFinishModal(true);
            }}
            disabled={!canScore || match.status === 'completed'}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-40 dark:bg-blue-600"
          >
            <Trophy className="h-3.5 w-3.5" /> End Match
          </button>
        </div>
      </div>

      {/* Main Two-Column Scoring Area */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Toss Strip + Batters/Bowler Dropdowns + Thumb-Zone Keypad */}
        <div className="space-y-4 lg:col-span-7">
          {/* Compact Inline Toss & Bat / Field Strip */}
          <div className="glass-panel rounded-[22px] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <Coins className="h-4 w-4 text-amber-500 shrink-0" />
                <span>Toss &amp; Decision</span>
                {tossWinnerName && match.tossDecision && (
                  <span className="font-normal text-slate-500 dark:text-slate-400">
                    · {tossWinnerName} elected to {match.tossDecision === 'bat' ? 'bat' : 'field'}
                  </span>
                )}
              </div>
              {hasAnyDeliveries && (
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Play underway — toss updates record only
                </span>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Toss Won By:
                </span>
                <div className="glass-segmented inline-flex rounded-xl p-1">
                  {[
                    {
                      id: match.teamAId,
                      label: match.teamAShort || match.teamAName || 'Team A',
                      full: match.teamAName || match.teamAShort || 'Team A',
                    },
                    {
                      id: match.teamBId,
                      label: match.teamBShort || match.teamBName || 'Team B',
                      full: match.teamBName || match.teamBShort || 'Team B',
                    },
                  ].map((tm) => {
                    const selected = match.tossWinnerId === tm.id;
                    return (
                      <button
                        key={tm.id}
                        type="button"
                        disabled={!canScore || match.status === 'completed' || savingToss}
                        onClick={() =>
                          handleUpdateToss(tm.id, (match.tossDecision as 'bat' | 'bowl') || 'bat')
                        }
                        title={tm.full}
                        className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                          selected
                            ? 'bg-blue-600 text-white shadow-sm dark:bg-[#39FF88] dark:text-[#070E1A]'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                        }`}
                      >
                        {tm.full}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Selected:
                </span>
                <div className="glass-segmented inline-flex rounded-xl p-1">
                  {(
                    [
                      { id: 'bat', label: 'Bat' },
                      { id: 'bowl', label: 'Field' },
                    ] as const
                  ).map((opt) => {
                    const selected = match.tossDecision === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={!canScore || match.status === 'completed' || savingToss}
                        onClick={() =>
                          handleUpdateToss(match.tossWinnerId || match.teamAId, opt.id)
                        }
                        className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                          selected
                            ? 'bg-emerald-600 text-white shadow-sm dark:bg-[#38BDF8] dark:text-[#070E1A]'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="glass-panel rounded-[22px] p-4">
            <div className="grid gap-3 sm:grid-cols-3">
              {/* Opener 1 / Striker Dropdown */}
              <div className="text-xs font-medium text-slate-500">
                <div className="flex items-center justify-between gap-2">
                  <span>Opener 1 / Striker *</span>
                  <span className="truncate text-[10px] font-semibold text-blue-600 dark:text-[#39FF88]">
                    {battingTeamShort || battingTeamName}
                  </span>
                </div>
                {!customStrikerMode && battingOptions.length > 0 ? (
                  <select
                    value={battingOptions.includes(strikerName) ? strikerName : '__custom__'}
                    onChange={(e) => {
                      if (e.target.value === '__custom__') {
                        setCustomStrikerMode(true);
                        if (strikerName === 'Opener 1') setStrikerName('');
                      } else {
                        setStrikerName(e.target.value);
                      }
                    }}
                    className="glass-input mt-1 w-full rounded-lg px-2.5 py-2 text-sm font-semibold text-slate-900 outline-none dark:text-white"
                  >
                    {!battingOptions.includes(strikerName) && strikerName && (
                      <option value={strikerName}>{strikerName}</option>
                    )}
                    {battingOptions.map((name) => {
                      const sq = battingSquad.find((p) => p.name === name);
                      const isXI = sq ? battingXISet.has(sq.id) : false;
                      const isOther = name === nonStrikerName;
                      return (
                        <option key={name} value={name} disabled={isOther}>
                          {name}
                          {isXI ? ' (XI)' : ''}
                          {isOther ? ' — Non-Striker' : ''}
                        </option>
                      );
                    })}
                    <option value="__custom__">+ Custom player...</option>
                  </select>
                ) : (
                  <div className="mt-1 flex items-center gap-1.5">
                    <input
                      type="text"
                      value={strikerName}
                      onChange={(e) => setStrikerName(e.target.value)}
                      placeholder="Striker name"
                      className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-transparent px-2.5 py-2 text-sm font-semibold text-slate-900 dark:border-white/15 dark:text-white"
                    />
                    {battingOptions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomStrikerMode(false);
                          if (!battingOptions.includes(strikerName)) {
                            setStrikerName(battingOptions.find((n) => n !== nonStrikerName) || battingOptions[0]);
                          }
                        }}
                        title="Choose from squad list"
                        className="glass-control shrink-0 rounded-lg p-2 text-slate-600 dark:text-slate-300"
                      >
                        <List className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Opener 2 / Non-Striker Dropdown */}
              <div className="text-xs font-medium text-slate-500">
                <div className="flex items-center justify-between gap-2">
                  <span>Opener 2 / Non-Striker</span>
                  <span className="truncate text-[10px] font-semibold text-blue-600 dark:text-[#39FF88]">
                    {battingTeamShort || battingTeamName}
                  </span>
                </div>
                {!customNonStrikerMode && battingOptions.length > 0 ? (
                  <select
                    value={battingOptions.includes(nonStrikerName) ? nonStrikerName : '__custom__'}
                    onChange={(e) => {
                      if (e.target.value === '__custom__') {
                        setCustomNonStrikerMode(true);
                        if (nonStrikerName === 'Opener 2') setNonStrikerName('');
                      } else {
                        setNonStrikerName(e.target.value);
                      }
                    }}
                    className="glass-input mt-1 w-full rounded-lg px-2.5 py-2 text-sm text-slate-900 outline-none dark:text-white"
                  >
                    {!battingOptions.includes(nonStrikerName) && nonStrikerName && (
                      <option value={nonStrikerName}>{nonStrikerName}</option>
                    )}
                    {battingOptions.map((name) => {
                      const sq = battingSquad.find((p) => p.name === name);
                      const isXI = sq ? battingXISet.has(sq.id) : false;
                      const isOther = name === strikerName;
                      return (
                        <option key={name} value={name} disabled={isOther}>
                          {name}
                          {isXI ? ' (XI)' : ''}
                          {isOther ? ' — Striker' : ''}
                        </option>
                      );
                    })}
                    <option value="__custom__">+ Custom player...</option>
                  </select>
                ) : (
                  <div className="mt-1 flex items-center gap-1.5">
                    <input
                      type="text"
                      value={nonStrikerName}
                      onChange={(e) => setNonStrikerName(e.target.value)}
                      placeholder="Non-striker name"
                      className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-transparent px-2.5 py-2 text-sm text-slate-900 dark:border-white/15 dark:text-white"
                    />
                    {battingOptions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomNonStrikerMode(false);
                          if (!battingOptions.includes(nonStrikerName)) {
                            setNonStrikerName(battingOptions.find((n) => n !== strikerName) || battingOptions[0]);
                          }
                        }}
                        title="Choose from squad list"
                        className="glass-control shrink-0 rounded-lg p-2 text-slate-600 dark:text-slate-300"
                      >
                        <List className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Bowler Dropdown */}
              <div className="text-xs font-medium text-slate-500">
                <div className="flex items-center justify-between gap-2">
                  <span>Bowler</span>
                  {maxOversPerBowler > 0 ? (
                    <span
                      className={`font-mono text-[11px] font-bold tabular-nums ${
                        isBowlerLimitReached ? 'text-rose-600 dark:text-rose-400' : 'text-blue-600 dark:text-[#39FF88]'
                      }`}
                    >
                      {formatOversFromBalls(selectedBowlerBalls)} / {maxOversPerBowler} ov
                    </span>
                  ) : (
                    <span className="truncate text-[10px] font-semibold text-slate-500">
                      {bowlingTeamName}
                    </span>
                  )}
                </div>
                {!customBowlerMode && bowlingOptions.length > 0 ? (
                  <select
                    value={
                      !bowlerName
                        ? ''
                        : bowlingOptions.includes(bowlerName)
                        ? bowlerName
                        : '__custom__'
                    }
                    onChange={(e) => {
                      if (e.target.value === '__custom__') {
                        setCustomBowlerMode(true);
                        if (bowlerName === 'Bowler 1' || bowlerName.trim().toLowerCase() === prevOverFinishingBowlerKey) {
                          setBowlerName('');
                        }
                      } else {
                        setBowlerName(e.target.value);
                      }
                    }}
                    className={`glass-input mt-1 w-full rounded-lg px-2.5 py-2 text-sm text-slate-900 outline-none dark:text-white ${
                      isBowlerLimitReached || isNextBowlerRequired ? 'border-rose-500 ring-1 ring-rose-500/40' : ''
                    }`}
                  >
                    {!bowlerName && <option value="">Select next bowler...</option>}
                    {!bowlingOptions.includes(bowlerName) && bowlerName && (
                      <option value={bowlerName}>{bowlerName}</option>
                    )}
                    {bowlingOptions.map((name) => {
                      const sq = bowlingSquad.find((p) => p.name === name);
                      const isXI = sq ? bowlingXISet.has(sq.id) : false;
                      const key = name.trim().toLowerCase();
                      const balls = bowlerLegalBallsMap.get(key) || 0;
                      const maxed = maxOversPerBowler > 0 && balls >= maxOversPerBowler * bpo;
                      const consecutiveBlocked = Boolean(
                        !isInningsComplete && prevOverFinishingBowlerKey && key === prevOverFinishingBowlerKey
                      );
                      const ovSuffix =
                        maxOversPerBowler > 0
                          ? ` (${formatOversFromBalls(balls)}/${maxOversPerBowler} ov)`
                          : balls > 0
                          ? ` (${formatOversFromBalls(balls)} ov)`
                          : '';
                      return (
                        <option key={name} value={name} disabled={maxed || consecutiveBlocked}>
                          {name}
                          {isXI ? ' (XI)' : ''}
                          {ovSuffix}
                          {maxed ? ' — Maxed' : consecutiveBlocked ? ' — Bowled prev. over' : ''}
                        </option>
                      );
                    })}
                    <option value="__custom__">+ Custom player...</option>
                  </select>
                ) : (
                  <div className="mt-1 flex items-center gap-1.5">
                    <input
                      type="text"
                      value={bowlerName}
                      onChange={(e) => setBowlerName(e.target.value)}
                      placeholder="Bowler name"
                      className={`min-w-0 flex-1 rounded-lg border bg-transparent px-2.5 py-2 text-sm text-slate-900 dark:text-white ${
                        isBowlerLimitReached || isConsecutiveBowlerBlocked
                          ? 'border-rose-500 ring-1 ring-rose-500/40'
                          : 'border-slate-200 dark:border-white/15'
                      }`}
                    />
                    {bowlingOptions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomBowlerMode(false);
                          if (!bowlingOptions.includes(bowlerName)) {
                            const available = bowlingOptions.find((n) => {
                              const key = n.trim().toLowerCase();
                              const balls = bowlerLegalBallsMap.get(key) || 0;
                              const maxed = maxOversPerBowler > 0 && balls >= maxOversPerBowler * bpo;
                              const consec = Boolean(!isInningsComplete && prevOverFinishingBowlerKey && key === prevOverFinishingBowlerKey);
                              return !maxed && !consec;
                            });
                            setBowlerName(available || bowlingOptions[0]);
                          }
                        }}
                        title="Choose from squad list"
                        className="glass-control shrink-0 rounded-lg p-2 text-slate-600 dark:text-slate-300"
                      >
                        <List className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {bowlingSquad.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-slate-500 mr-1">Bowlers:</span>
                {bowlingSquad.slice(0, 11).map((p) => {
                  const key = p.name.trim().toLowerCase();
                  const balls = bowlerLegalBallsMap.get(key) || 0;
                  const maxed = maxOversPerBowler > 0 && balls >= maxOversPerBowler * bpo;
                  const consecutiveBlocked = Boolean(
                    !isInningsComplete && prevOverFinishingBowlerKey && key === prevOverFinishingBowlerKey
                  );
                  const blocked = maxed || consecutiveBlocked;
                  const selected = (bowlerName || activeBowler).trim().toLowerCase() === key;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      disabled={blocked}
                      title={
                        maxed
                          ? 'Bowler reached max overs limit'
                          : consecutiveBlocked
                          ? 'Bowled previous over — cannot bowl consecutive overs'
                          : undefined
                      }
                      onClick={() => {
                        setCustomBowlerMode(false);
                        setBowlerName(p.name);
                      }}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                        blocked
                          ? 'cursor-not-allowed border-rose-300/60 bg-rose-500/10 text-rose-500 line-through opacity-60 dark:border-rose-500/30'
                          : selected
                          ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-[#39FF88] dark:bg-[#39FF88]/10 dark:text-[#39FF88]'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-900/5 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/10'
                      }`}
                    >
                      {p.name.split(' ')[0]} {balls > 0 ? `(${formatOversFromBalls(balls)})` : ''}
                      {consecutiveBlocked ? ' · Prev' : ''}
                    </button>
                  );
                })}
              </div>
            )}
            {(isConsecutiveBowlerBlocked || isNextBowlerRequired) && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-800 dark:text-amber-200">
                <div className="flex items-center gap-2 min-w-0">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
                  <span>
                    Over {completedOversCount} complete ({prevOverFinishingBowler}). Bowler must be changed for Over {completedOversCount + 1}.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => openNextBowlerPrompt(prevOverFinishingBowler, bowlerLegalBallsMap)}
                  className="shrink-0 whitespace-nowrap rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-[#070E1A] transition hover:bg-amber-400"
                >
                  Select Next Bowler
                </button>
              </div>
            )}
            {isBowlerLimitReached && (
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>
                  {bowlerName || activeBowler} has reached the {maxOversPerBowler}-over limit ({formatOversFromBalls(selectedBowlerBalls)} / {maxOversPerBowler} ov). Select another bowler to continue scoring.
                </span>
              </div>
            )}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-white/5">
              <button
                type="button"
                onClick={handleSwapStrike}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-[#38BDF8]"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" /> Swap strike
              </button>
              <button
                type="button"
                onClick={() => setShowZones((v) => !v)}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              >
                {showZones ? 'Hide Wagon & Pitch Tap' : 'Record Shot / Pitch Location'}
              </button>
            </div>
          </div>

          {isInningsComplete && (
            <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-emerald-500/35 bg-emerald-500/10 p-4">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-emerald-800 dark:text-[#39FF88]">
                  Innings {inningsNo} Complete · {currentComp.runs}/{currentComp.wickets} ({currentComp.oversFormatted} / {effectiveOversLimit}.0 ov)
                </p>
                <p className="mt-0.5 text-xs text-slate-700 dark:text-slate-300">
                  {inningsNo === 1
                    ? `${inn2TeamName} require ${currentComp.runs + 1} runs to win. Scoring locked for Innings 1.`
                    : isTargetChased
                    ? `${battingTeamName} reached the target. Finalize the match result.`
                    : isAllOut
                    ? `All 10 wickets have fallen in Innings ${inningsNo}.`
                    : `Pre-decided ${effectiveOversLimit}-over limit completed.`}
                </p>
              </div>
              {inningsNo === 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    userSelectedInningsTabRef.current = false;
                    setInningsNo(2);
                    openInnings2SetupModal();
                  }}
                  className="min-h-[44px] whitespace-nowrap shrink-0 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-500"
                >
                  Start 2nd Innings ({inn2TeamShort})
                </button>
              ) : match.status !== 'completed' ? (
                <button
                  type="button"
                  onClick={() => {
                    const suggested = match.playerOfMatch?.trim() || potmCandidates[0]?.name || '';
                    if (suggested) {
                      setPlayerOfMatch(suggested);
                      const inList = potmCandidates.some((c) => c.name.toLowerCase() === suggested.toLowerCase());
                      setUseCustomPotm(!inList && potmCandidates.length > 0);
                    } else {
                      setUseCustomPotm(true);
                    }
                    setShowFinishModal(true);
                  }}
                  className="min-h-[44px] whitespace-nowrap shrink-0 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800 dark:bg-blue-600"
                >
                  End Match &amp; Finalize
                </button>
              ) : null}
            </div>
          )}

          {/* Optional interactive Wagon & Pitch tap */}
          {showZones && (
            <div className="grid gap-4 glass-panel rounded-[22px] p-4 sm:grid-cols-2">
              <div className="text-center">
                <p className="mb-2 text-xs font-semibold">Tap shot direction</p>
                <WagonWheelSvg
                  shots={[]}
                  size={180}
                  interactive
                  selectedAngle={shotCoords?.angle ?? null}
                  selectedDistance={shotCoords?.dist ?? null}
                  onSelect={(angle, dist) => setShotCoords({ angle, dist })}
                />
              </div>
              <div className="text-center">
                <p className="mb-2 text-xs font-semibold">Tap pitch bounce</p>
                <PitchMapSvg
                  points={[]}
                  interactive
                  selected={pitchCoords}
                  onSelect={(x, y) => setPitchCoords({ x, y })}
                />
              </div>
            </div>
          )}

          {/* Thumb-Zone Keypad */}
          <div className="glass-panel rounded-[22px] p-4">
            {/* Extras bar */}
            <div className="mb-3 flex flex-wrap gap-2">
              {(
                [
                  { id: 'none', label: 'Fair' },
                  { id: 'wide', label: 'WD' },
                  { id: 'noball', label: 'NB' },
                  { id: 'bye', label: 'B' },
                  { id: 'legbye', label: 'LB' },
                  { id: 'penalty', label: 'PEN' },
                ] as Array<{ id: ExtraType; label: string }>
              ).map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  disabled={!canScore || match.status === 'completed' || isInningsComplete}
                  onClick={() => {
                    setExtraType(ex.id);
                    if (ex.id === 'wide' || ex.id === 'noball') setExtraRuns(1);
                    if (ex.id === 'penalty') setPenaltyRuns(5);
                  }}
                  className={`min-h-[42px] min-w-[48px] rounded-xl px-3 text-xs font-bold transition disabled:opacity-40 ${
                    extraType === ex.id
                      ? 'bg-amber-500 text-[#070E1A]'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-200'
                  }`}
                >
                  {ex.label}
                </button>
              ))}
            </div>

            {extraType !== 'none' && (
              <div className="mb-3 flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                <span>Extra runs:</span>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    disabled={!canScore || match.status === 'completed' || isInningsComplete}
                    onClick={() => (extraType === 'penalty' ? setPenaltyRuns(n) : setExtraRuns(n))}
                    className={`h-9 w-9 rounded-lg font-mono font-bold disabled:opacity-40 ${
                      (extraType === 'penalty' ? penaltyRuns : extraRuns) === n
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 dark:bg-white/10'
                    }`}
                  >
                    +{n}
                  </button>
                ))}
              </div>
            )}

            {/* Main Runs Grid (48px+ touch targets) */}
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {[
                { r: 0, label: '0', sub: 'Dot', cls: 'bg-slate-100 text-slate-900 dark:bg-white/10 dark:text-white' },
                { r: 1, label: '1', sub: 'Single', cls: 'bg-slate-100 text-slate-900 dark:bg-white/10 dark:text-white' },
                { r: 2, label: '2', sub: 'Double', cls: 'bg-slate-100 text-slate-900 dark:bg-white/10 dark:text-white' },
                { r: 3, label: '3', sub: 'Triple', cls: 'bg-slate-100 text-slate-900 dark:bg-white/10 dark:text-white' },
                { r: 4, label: '4', sub: 'Boundary', cls: 'bg-blue-600 text-white hover:bg-blue-700' },
                { r: 6, label: '6', sub: 'Maximum', cls: 'bg-[#39FF88] text-[#070E1A] hover:bg-[#2be576]' },
              ].map((btn) => {
                const scoringDisabled =
                  !canScore ||
                  match.status === 'completed' ||
                  isInningsComplete ||
                  isBowlerLimitReached ||
                  isNextBowlerRequired ||
                  isConsecutiveBowlerBlocked;
                return (
                  <button
                    key={btn.r}
                    type="button"
                    disabled={scoringDisabled}
                    onClick={() => {
                      if (isNextBowlerRequired || isConsecutiveBowlerBlocked) {
                        openNextBowlerPrompt(prevOverFinishingBowler, bowlerLegalBallsMap);
                        return;
                      }
                      const canHaveBatRuns = extraType === 'none' || extraType === 'noball';
                      if (btn.r >= 1 && canHaveBatRuns) {
                        setPendingShotInput({
                          runsBat: btn.r,
                          extraType,
                          extraRuns,
                          penaltyRuns,
                        });
                        setPendingShotCoords(shotCoords);
                        return;
                      }
                      void recordBall({ runsBat: btn.r });
                    }}
                    className={`flex min-h-[68px] flex-col items-center justify-center rounded-2xl font-display transition active:scale-[0.96] disabled:opacity-40 ${btn.cls}`}
                  >
                    <span className="font-mono text-2xl font-extrabold leading-none">{btn.label}</span>
                    <span className="mt-1 text-[11px] font-medium opacity-80">{btn.sub}</span>
                  </button>
                );
              })}

              <button
                type="button"
                disabled={
                  !canScore ||
                  match.status === 'completed' ||
                  isInningsComplete ||
                  isBowlerLimitReached ||
                  isNextBowlerRequired ||
                  isConsecutiveBowlerBlocked
                }
                onClick={() => {
                  setWicketType(currentComp.isNextBallFreeHit ? 'Run Out' : 'Caught');
                  setShowWicket(true);
                }}
                className="col-span-2 flex min-h-[68px] flex-col items-center justify-center rounded-2xl bg-rose-600 text-white transition hover:bg-rose-700 active:scale-[0.96] disabled:opacity-40 sm:col-span-2"
              >
                <span className="font-display text-xl font-extrabold leading-none">WICKET</span>
                <span className="mt-1 text-[11px] font-medium opacity-90">
                  {currentComp.isNextBallFreeHit ? 'Run-out / Free Hit rule' : 'Out / Retired'}
                </span>
              </button>
            </div>

            <input
              type="text"
              value={customComment}
              onChange={(e) => setCustomComment(e.target.value)}
              placeholder="Optional manual commentary (leave blank for automatic AI TV commentary)..."
              className="mt-3 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm outline-none focus:border-blue-500 dark:border-white/10"
            />
          </div>
        </div>

        {/* Right: Ball-by-Ball Log with Correction Trigger */}
        <div className="glass-panel rounded-[22px] p-5 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold">Innings Commentary & Audit Log</h2>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-[#39FF88]">
              <Sparkles className="h-3.5 w-3.5" /> Auto AI TV
            </span>
          </div>
          {aiErrorBanner && (
            <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-300">
              AI commentary unavailable: {aiErrorBanner}
            </div>
          )}
          <div className="mt-4 max-h-[440px] divide-y divide-slate-100 overflow-y-auto dark:divide-white/5">
            {currentComp.activeEvents.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">
                Tap a run button to record the first ball of this innings.
              </p>
            ) : (
              [...currentComp.activeEvents].reverse().map((ev) => (
                <div key={ev.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-bold text-slate-900 dark:text-[#39FF88]">
                        {formatBallBadge(ev)}
                      </span>
                      <span>·</span>
                      <span className="truncate">{ev.bowlerName} to {ev.strikerName}</span>
                      {aiPendingIds[ev.id] && (
                        <span className="ml-auto shrink-0 text-[10px] font-semibold text-blue-600 dark:text-[#38BDF8]">
                          AI writing…
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-700 dark:text-slate-200">{ev.commentary}</p>
                  </div>
                  {canScore && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingEvent(ev);
                        setEditRuns(ev.runsBat);
                        setEditComm(ev.commentary || '');
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
                      aria-label="Correct ball event"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Wicket Modal */}
      {showWicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm">
          <div className="glass-modal w-full max-w-md rounded-[22px] p-6">
            <h3 className="font-display text-lg font-bold">Record Dismissal</h3>
            {currentComp.isNextBallFreeHit && (
              <p className="mt-1 text-xs font-semibold text-amber-600 dark:text-amber-300">
                Free Hit active (Cric-Arena Law 21.19): only Run Out, Obstructing the Field, or Retired Hurt permitted.
              </p>
            )}
            <div className="mt-4 space-y-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Dismissal Type
                <select
                  value={wicketType}
                  onChange={(e) => setWicketType(e.target.value as DismissalType)}
                  className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                >
                  {DISMISSALS.filter(
                    (d) => !currentComp.isNextBallFreeHit || isDismissalAllowedOnFreeHit(d)
                  ).map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setDismissedSide('striker')}
                  className={`flex-1 rounded-xl border py-2 text-xs font-semibold ${
                    dismissedSide === 'striker' ? 'border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300' : 'border-slate-200 dark:border-white/10'
                  }`}
                >
                  Striker ({activeStriker})
                </button>
                <button
                  type="button"
                  onClick={() => setDismissedSide('nonStriker')}
                  className={`flex-1 rounded-xl border py-2 text-xs font-semibold ${
                    dismissedSide === 'nonStriker' ? 'border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300' : 'border-slate-200 dark:border-white/10'
                  }`}
                >
                  Non-Striker ({activeNonStriker})
                </button>
              </div>
              {!customFielderMode && bowlingOptions.length > 0 ? (
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Fielder (optional)
                  <select
                    value={fielderName || ''}
                    onChange={(e) => {
                      if (e.target.value === '__custom__') {
                        setCustomFielderMode(true);
                        setFielderName('');
                      } else {
                        setFielderName(e.target.value);
                      }
                    }}
                    className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="">None / Not applicable</option>
                    {bowlingOptions.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                    <option value="__custom__">+ Custom fielder...</option>
                  </select>
                </label>
              ) : (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={fielderName}
                    onChange={(e) => setFielderName(e.target.value)}
                    placeholder="Fielder name (optional)"
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-white/15"
                  />
                  {bowlingOptions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setCustomFielderMode(false);
                        setFielderName('');
                      }}
                      title="Choose from squad list"
                      className="glass-control shrink-0 rounded-xl p-2.5 text-slate-600 dark:text-slate-300"
                    >
                      <List className="h-4 w-4" />
                    </button>
                  )}
                </div>
              )}

              {!customNextBatterMode && incomingBatterOptions.length > 0 ? (
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Incoming Batter
                  <select
                    value={nextBatterName || incomingBatterOptions[0] || ''}
                    onChange={(e) => {
                      if (e.target.value === '__custom__') {
                        setCustomNextBatterMode(true);
                        setNextBatterName('');
                      } else {
                        setNextBatterName(e.target.value);
                      }
                    }}
                    className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    {incomingBatterOptions.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                    <option value="__custom__">+ Custom batter...</option>
                  </select>
                </label>
              ) : (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={nextBatterName}
                    onChange={(e) => setNextBatterName(e.target.value)}
                    placeholder="Incoming batter name"
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-white/15"
                  />
                  {incomingBatterOptions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setCustomNextBatterMode(false);
                        setNextBatterName(incomingBatterOptions[0] || '');
                      }}
                      title="Choose from squad list"
                      className="glass-control shrink-0 rounded-xl p-2.5 text-slate-600 dark:text-slate-300"
                    >
                      <List className="h-4 w-4" />
                    </button>
                  )}
                </div>
              )}
            </div>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setShowWicket(false)}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold dark:border-white/15"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const chosenNextBatter =
                    nextBatterName ||
                    (!customNextBatterMode && incomingBatterOptions[0]) ||
                    `Batter ${currentComp.wickets + 3}`;
                  await recordBall({
                    runsBat: 0,
                    wicket: wicketType,
                    dismissed: dismissedSide === 'striker' ? activeStriker : activeNonStriker,
                    fielder: fielderName,
                    nextBat: chosenNextBatter,
                  });
                  setFielderName('');
                  setCustomFielderMode(false);
                  setNextBatterName('');
                  setCustomNextBatterMode(false);
                  setShowWicket(false);
                }}
                className="flex-1 rounded-xl bg-rose-600 py-2.5 text-sm font-bold text-white"
              >
                Confirm Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rain / DLS Modal */}
      {showRainModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm glass-modal rounded-[22px] p-6">
            <h3 className="font-display text-lg font-bold">Rain / Revised Target</h3>
            <div className="mt-4 space-y-3">
              <label className="block text-xs font-medium text-slate-500">
                Revised Target Runs
                <input
                  type="number"
                  value={revisedTargetInput}
                  onChange={(e) => setRevisedTargetInput(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2 font-mono text-sm dark:border-white/15"
                />
              </label>
              <label className="block text-xs font-medium text-slate-500">
                Revised Overs
                <input
                  type="number"
                  value={revisedOversInput}
                  onChange={(e) => setRevisedOversInput(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2 font-mono text-sm dark:border-white/15"
                />
              </label>
              <input
                type="text"
                value={rainReason}
                onChange={(e) => setRainReason(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-white/15"
              />
            </div>
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={() => setShowRainModal(false)} className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold dark:border-white/15">Cancel</button>
              <button type="button" onClick={handleSaveRevisedTarget} className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-bold text-white">Apply</button>
            </div>
          </div>
        </div>
      )}

      {/* Finish Match Modal */}
      {showFinishModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md glass-modal rounded-[22px] p-6">
            <h3 className="font-display text-lg font-bold">Complete Match</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Seals the match scorecard and awards Man of the Match.
            </p>

            {potmCandidates[0] && (
              <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <Trophy className="h-4 w-4 shrink-0 text-amber-500" />
                  <span className="truncate font-semibold text-slate-900 dark:text-white">
                    Top Pick: {potmCandidates[0].name}
                  </span>
                </div>
                <span className="shrink-0 font-mono font-bold tabular-nums text-amber-700 dark:text-amber-300">
                  {potmCandidates[0].summary}
                </span>
              </div>
            )}

            <label className="mt-4 block text-xs font-medium text-slate-600 dark:text-slate-400">
              Man of the Match
              {potmCandidates.length > 0 && (
                <select
                  value={useCustomPotm ? '__custom__' : playerOfMatch}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === '__custom__') {
                      setUseCustomPotm(true);
                      setPlayerOfMatch('');
                    } else {
                      setUseCustomPotm(false);
                      setPlayerOfMatch(val);
                    }
                  }}
                  className="glass-input mt-1.5 w-full rounded-xl px-3 py-2.5 text-sm font-medium text-slate-900 outline-none dark:text-white"
                >
                  {potmCandidates.map((c, idx) => (
                    <option key={c.name} value={c.name}>
                      {idx === 0 ? '★ ' : ''}
                      {c.name} — {c.summary}
                    </option>
                  ))}
                  <option value="__custom__">Enter custom player name...</option>
                </select>
              )}
            </label>

            {(useCustomPotm || potmCandidates.length === 0) && (
              <input
                type="text"
                value={playerOfMatch}
                onChange={(e) => setPlayerOfMatch(e.target.value)}
                placeholder="Enter Man of the Match player name"
                maxLength={80}
                className="glass-input mt-2.5 w-full rounded-xl px-3 py-2.5 text-sm text-slate-900 outline-none dark:text-white"
              />
            )}

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setShowFinishModal(false)}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold dark:border-white/15"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCompleteMatch}
                className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-500"
              >
                Finalize Result
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Correction Modal */}
      {editingEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm glass-modal rounded-[22px] p-6">
            <h3 className="font-display text-lg font-bold">Correct Delivery #{editingEvent.sequence}</h3>
            <div className="mt-4 space-y-3">
              <label className="block text-xs font-medium text-slate-500">
                Runs off bat
                <input
                  type="number"
                  min={0}
                  max={6}
                  value={editRuns}
                  onChange={(e) => setEditRuns(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2 font-mono text-sm dark:border-white/15"
                />
              </label>
              <label className="block text-xs font-medium text-slate-500">
                Commentary
                <textarea
                  rows={2}
                  value={editComm}
                  onChange={(e) => setEditComm(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-white/15"
                />
              </label>
            </div>
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={() => setEditingEvent(null)} className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold dark:border-white/15">Cancel</button>
              <button type="button" onClick={handleSaveEdit} className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-bold text-white">Save Correction</button>
            </div>
          </div>
        </div>
      )}

      {/* Shot Area Popup (triggered when scoring 1 or more runs off the bat) */}
      {pendingShotInput && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="glass-modal w-full max-w-md rounded-t-3xl p-5 sm:rounded-[22px] sm:p-6">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700 sm:hidden" />
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Crosshair className="h-4 w-4 text-blue-600 dark:text-[#39FF88]" />
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    {pendingShotInput.runsBat} {pendingShotInput.runsBat === 1 ? 'Run' : 'Runs'}
                    {pendingShotInput.runsBat === 4
                      ? ' · Boundary'
                      : pendingShotInput.runsBat === 6
                      ? ' · Maximum'
                      : ''}
                    {pendingShotInput.extraType === 'noball' ? ' · No-Ball' : ''}
                  </h3>
                </div>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {strikerName || activeStriker} · vs {bowlerName || activeBowler}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPendingShotInput(null);
                  setPendingShotCoords(null);
                }}
                aria-label="Cancel shot entry"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex flex-col items-center">
              <WagonWheelSvg
                shots={[]}
                size={236}
                interactive
                selectedAngle={pendingShotCoords?.angle ?? null}
                selectedDistance={pendingShotCoords?.dist ?? null}
                onSelect={(angle, dist) => setPendingShotCoords({ angle, dist })}
              />
              <p className="mt-2 font-mono text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                {pendingShotCoords
                  ? `${getShotZoneLabel(pendingShotCoords.angle)} · ${pendingShotCoords.dist}% distance`
                  : 'Tap the field diagram or pick a shot zone below'}
              </p>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-1.5">
              {WAGON_ZONES.map((zone) => {
                const active =
                  pendingShotCoords !== null &&
                  getShotZoneLabel(pendingShotCoords.angle) === zone.label;
                const defaultDist =
                  pendingShotInput.runsBat === 6 ? 94 : pendingShotInput.runsBat === 4 ? 86 : 55;
                return (
                  <button
                    key={zone.id}
                    type="button"
                    onClick={() => setPendingShotCoords({ angle: zone.angle, dist: defaultDist })}
                    className={`min-h-[44px] rounded-xl border px-2 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'border-blue-600 bg-blue-600 text-white dark:border-[#39FF88] dark:bg-[#39FF88] dark:text-[#070E1A]'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10'
                    }`}
                  >
                    {zone.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const snap = pendingShotInput;
                  setPendingShotInput(null);
                  setPendingShotCoords(null);
                  void recordBall({
                    runsBat: snap.runsBat,
                    overrideExtraType: snap.extraType,
                    overrideExtraRuns: snap.extraRuns,
                    overridePenaltyRuns: snap.penaltyRuns,
                    clearShotCoords: true,
                  });
                }}
                className="min-h-[46px] rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-white/15 dark:text-slate-300 dark:hover:bg-white/10"
              >
                Skip Zone
              </button>
              <button
                type="button"
                disabled={!pendingShotCoords}
                onClick={() => {
                  if (!pendingShotCoords) return;
                  const snap = pendingShotInput;
                  const coords = pendingShotCoords;
                  setPendingShotInput(null);
                  setPendingShotCoords(null);
                  void recordBall({
                    runsBat: snap.runsBat,
                    overrideExtraType: snap.extraType,
                    overrideExtraRuns: snap.extraRuns,
                    overridePenaltyRuns: snap.penaltyRuns,
                    overrideShotCoords: coords,
                  });
                }}
                className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700 disabled:opacity-40 dark:bg-[#39FF88] dark:text-[#070E1A] dark:hover:bg-[#2be576]"
              >
                <Check className="h-4 w-4" />
                Save &amp; Record {pendingShotInput.runsBat}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Over Complete -> Strict Next Bowler Selection Modal */}
      {(showNextBowlerModal ||
        (canScore &&
          match.status !== 'completed' &&
          isNextBowlerRequired &&
          !showInnings2Modal &&
          !showWicket &&
          !showFinishModal &&
          !showRainModal &&
          !pendingShotInput &&
          !editingEvent)) &&
        !isInningsComplete && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/65 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="glass-modal w-full max-w-md rounded-t-3xl p-5 sm:rounded-[22px] sm:p-6">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700 sm:hidden" />
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Over {completedOversCount} Complete · Change Bowler
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {lastCompletedOverSummary
                ? `${lastCompletedOverSummary.runs} runs · ${lastCompletedOverSummary.wickets} wkt · Bowled by ${prevOverFinishingBowler}`
                : `${prevOverFinishingBowler} bowled the last over`}
            </p>
            <p className="mt-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-800 dark:text-amber-200">
              Strict bowler rotation: {prevOverFinishingBowler} cannot bowl Over {completedOversCount + 1}. Select a new bowler to continue.
            </p>

            {!customNextBowlerMode && bowlingOptions.length > 0 ? (
              <div className="mt-4 max-h-64 space-y-1.5 overflow-y-auto pr-1">
                {bowlingOptions.map((name) => {
                  const key = name.trim().toLowerCase();
                  const balls = bowlerLegalBallsMap.get(key) || 0;
                  const maxed = maxOversPerBowler > 0 && balls >= maxOversPerBowler * bpo;
                  const isPrevBowler = Boolean(prevOverFinishingBowlerKey && key === prevOverFinishingBowlerKey);
                  const blocked = maxed || isPrevBowler;
                  const isPicked = !blocked && nextBowlerSelection === name;
                  return (
                    <button
                      key={name}
                      type="button"
                      disabled={blocked}
                      onClick={() => setNextBowlerSelection(name)}
                      className={`flex min-h-[46px] w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-left text-sm transition ${
                        blocked
                          ? 'cursor-not-allowed border-slate-200/70 bg-slate-100/70 text-slate-400 dark:border-white/5 dark:bg-white/5 dark:text-slate-500'
                          : isPicked
                          ? 'border-blue-600 bg-blue-50 font-semibold text-blue-700 dark:border-[#39FF88] dark:bg-[#39FF88]/15 dark:text-[#39FF88]'
                          : 'border-slate-200 text-slate-800 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/10'
                      }`}
                    >
                      <span className="truncate">{name}</span>
                      <span className="shrink-0 font-mono text-xs tabular-nums">
                        {isPrevBowler
                          ? 'Bowled prev. over'
                          : maxed
                          ? 'Maxed'
                          : maxOversPerBowler > 0
                          ? `${formatOversFromBalls(balls)} / ${maxOversPerBowler} ov`
                          : `${formatOversFromBalls(balls)} ov`}
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setCustomNextBowlerMode(true);
                    setNextBowlerSelection('');
                  }}
                  className="flex min-h-[44px] w-full items-center justify-center rounded-xl border border-dashed border-slate-300 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-white/20 dark:text-slate-300 dark:hover:bg-white/5"
                >
                  + Enter custom bowler name
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-2">
                <input
                  type="text"
                  value={nextBowlerSelection}
                  onChange={(e) => setNextBowlerSelection(e.target.value)}
                  placeholder="Enter next bowler name"
                  className="glass-input min-h-[44px] w-full rounded-xl px-3 py-2 text-sm text-slate-900 outline-none dark:text-white"
                />
                {bowlingOptions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomNextBowlerMode(false);
                      const firstOk = bowlingOptions.find((n) => {
                        const key = n.trim().toLowerCase();
                        const balls = bowlerLegalBallsMap.get(key) || 0;
                        const maxed = maxOversPerBowler > 0 && balls >= maxOversPerBowler * bpo;
                        return !maxed && key !== prevOverFinishingBowlerKey;
                      });
                      setNextBowlerSelection(firstOk || '');
                    }}
                    className="text-xs font-semibold text-blue-600 dark:text-[#38BDF8]"
                  >
                    Choose from bowling squad instead
                  </button>
                )}
              </div>
            )}

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={handleUndo}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10"
              >
                <Undo2 className="h-3.5 w-3.5" /> Undo Ball
              </button>
              <button
                type="button"
                disabled={
                  !nextBowlerSelection.trim() ||
                  nextBowlerSelection.trim().toLowerCase() === prevOverFinishingBowlerKey
                }
                onClick={() => {
                  const chosen = nextBowlerSelection.trim();
                  if (!chosen || chosen.toLowerCase() === prevOverFinishingBowlerKey) {
                    showToast(`${prevOverFinishingBowler} cannot bowl consecutive overs.`, 'error');
                    return;
                  }
                  setCustomBowlerMode(customNextBowlerMode || !bowlingOptions.includes(chosen));
                  setBowlerName(chosen);
                  setShowNextBowlerModal(false);
                  showToast(`${chosen} ready to bowl Over ${completedOversCount + 1}.`, 'success');
                }}
                className="min-h-[44px] flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700 disabled:opacity-40 dark:bg-[#39FF88] dark:text-[#070E1A]"
              >
                Confirm Bowler
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Automatic 2nd Innings Openers & Opening Bowler Prompt */}
      {showInnings2Modal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="glass-modal w-full max-w-md rounded-t-3xl p-5 sm:rounded-[22px] sm:p-6">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700 sm:hidden" />
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Start 2nd Innings · {inn2TeamName} Batting
            </h3>
            <p className="mt-1 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
              {inn1TeamName} scored {inn1.runs}/{inn1.wickets} ({inn1.oversFormatted} ov) · Target {inn1.runs + 1}
            </p>

            <div className="mt-4 space-y-3">
              {/* Striker */}
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Opener 1 / Striker ({inn2TeamShort})
                </label>
                {!inn2CustomStriker && inn2BattingSquad.length > 0 ? (
                  <select
                    value={inn2BattingSquad.some((p) => p.name === inn2Striker) ? inn2Striker : '__custom__'}
                    onChange={(e) => {
                      if (e.target.value === '__custom__') {
                        setInn2CustomStriker(true);
                        setInn2Striker('');
                      } else {
                        setInn2Striker(e.target.value);
                      }
                    }}
                    className="glass-input mt-1 min-h-[44px] w-full rounded-xl px-3 py-2 text-sm font-semibold text-slate-900 outline-none dark:text-white"
                  >
                    {inn2BattingSquad.map((p) => (
                      <option key={p.id} value={p.name} disabled={p.name === inn2NonStriker}>
                        {p.name}
                      </option>
                    ))}
                    <option value="__custom__">+ Custom batter...</option>
                  </select>
                ) : (
                  <input
                    type="text"
                    value={inn2Striker}
                    onChange={(e) => setInn2Striker(e.target.value)}
                    placeholder="Striker name"
                    className="glass-input mt-1 min-h-[44px] w-full rounded-xl px-3 py-2 text-sm text-slate-900 outline-none dark:text-white"
                  />
                )}
              </div>

              {/* Non-Striker */}
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Opener 2 / Non-Striker ({inn2TeamShort})
                </label>
                {!inn2CustomNonStriker && inn2BattingSquad.length > 0 ? (
                  <select
                    value={inn2BattingSquad.some((p) => p.name === inn2NonStriker) ? inn2NonStriker : '__custom__'}
                    onChange={(e) => {
                      if (e.target.value === '__custom__') {
                        setInn2CustomNonStriker(true);
                        setInn2NonStriker('');
                      } else {
                        setInn2NonStriker(e.target.value);
                      }
                    }}
                    className="glass-input mt-1 min-h-[44px] w-full rounded-xl px-3 py-2 text-sm text-slate-900 outline-none dark:text-white"
                  >
                    {inn2BattingSquad.map((p) => (
                      <option key={p.id} value={p.name} disabled={p.name === inn2Striker}>
                        {p.name}
                      </option>
                    ))}
                    <option value="__custom__">+ Custom batter...</option>
                  </select>
                ) : (
                  <input
                    type="text"
                    value={inn2NonStriker}
                    onChange={(e) => setInn2NonStriker(e.target.value)}
                    placeholder="Non-striker name"
                    className="glass-input mt-1 min-h-[44px] w-full rounded-xl px-3 py-2 text-sm text-slate-900 outline-none dark:text-white"
                  />
                )}
              </div>

              {/* Opening Bowler */}
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Opening Bowler ({inn1TeamName})
                </label>
                {!inn2CustomBowler && inn2BowlingSquad.length > 0 ? (
                  <select
                    value={inn2BowlingSquad.some((p) => p.name === inn2Bowler) ? inn2Bowler : '__custom__'}
                    onChange={(e) => {
                      if (e.target.value === '__custom__') {
                        setInn2CustomBowler(true);
                        setInn2Bowler('');
                      } else {
                        setInn2Bowler(e.target.value);
                      }
                    }}
                    className="glass-input mt-1 min-h-[44px] w-full rounded-xl px-3 py-2 text-sm text-slate-900 outline-none dark:text-white"
                  >
                    {inn2BowlingSquad.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                    <option value="__custom__">+ Custom bowler...</option>
                  </select>
                ) : (
                  <input
                    type="text"
                    value={inn2Bowler}
                    onChange={(e) => setInn2Bowler(e.target.value)}
                    placeholder="Opening bowler name"
                    className="glass-input mt-1 min-h-[44px] w-full rounded-xl px-3 py-2 text-sm text-slate-900 outline-none dark:text-white"
                  />
                )}
              </div>
            </div>

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const s = inn2Striker.trim() || 'Opener 1';
                  const ns = inn2NonStriker.trim() || 'Opener 2';
                  const bw = inn2Bowler.trim() || 'Bowler 1';
                  setInningsNo(2);
                  setStrikerName(s);
                  setNonStrikerName(ns);
                  setBowlerName(bw);
                  setCustomStrikerMode(inn2CustomStriker);
                  setCustomNonStrikerMode(inn2CustomNonStriker);
                  setCustomBowlerMode(inn2CustomBowler);
                  setShowInnings2Modal(false);
                }}
                className="min-h-[46px] w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-500"
              >
                Start 2nd Innings
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
