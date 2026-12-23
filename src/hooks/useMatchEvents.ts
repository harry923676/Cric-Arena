import { useEffect, useMemo, useRef, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { computeInningsState } from '../lib/cricketEngine';
import type { BallEventDoc, MatchDoc } from '../types';

const STABILIZED_REFRESH_MS = 2000;

export interface MatchEventsOptimisticOverlay {
  addedEvents?: BallEventDoc[];
  undoneOverrides?: Record<string, boolean>;
  editedEvents?: Record<string, Partial<BallEventDoc>>;
}

export function useMatchEvents(
  match: MatchDoc | null | undefined,
  optimisticOverlay?: MatchEventsOptimisticOverlay
) {
  const [serverEvents, setServerEvents] = useState<BallEventDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const hasLoadedRef = useRef(false);
  const latestDocsRef = useRef<BallEventDoc[] | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    latestDocsRef.current = null;
    hasLoadedRef.current = false;

    if (!match?.id) {
      setServerEvents([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const q = query(
      collection(db, 'matches', match.id, 'events'),
      orderBy('sequence', 'asc'),
      limit(600)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const mapped = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<BallEventDoc, 'id'>),
        }));

        if (!hasLoadedRef.current) {
          hasLoadedRef.current = true;
          setServerEvents(mapped);
          setLoading(false);
          setError(null);
          return;
        }

        latestDocsRef.current = mapped;
        if (timerRef.current === null) {
          timerRef.current = window.setTimeout(() => {
            timerRef.current = null;
            if (latestDocsRef.current) {
              setServerEvents(latestDocsRef.current);
              latestDocsRef.current = null;
              setError(null);
            }
          }, STABILIZED_REFRESH_MS);
        }
      },
      (err) => {
        console.warn('Match events listener error:', err);
        setError(err.message);
        setLoading(false);
      }
    );
    return () => {
      unsub();
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [match?.id]);

  const events = useMemo(() => {
    const added = optimisticOverlay?.addedEvents || [];
    const undoneOverrides = optimisticOverlay?.undoneOverrides || {};
    const editedEvents = optimisticOverlay?.editedEvents || {};

    if (
      added.length === 0 &&
      Object.keys(undoneOverrides).length === 0 &&
      Object.keys(editedEvents).length === 0
    ) {
      return serverEvents;
    }

    const byId = new Map<string, BallEventDoc>();
    for (const ev of serverEvents) {
      const overrideUndone = undoneOverrides[ev.id];
      const editPatch = editedEvents[ev.id];
      byId.set(ev.id, {
        ...ev,
        ...(editPatch || {}),
        ...(overrideUndone !== undefined ? { isUndone: overrideUndone } : {}),
      });
    }
    for (const ev of added) {
      if (!byId.has(ev.id)) {
        const overrideUndone = undoneOverrides[ev.id];
        const editPatch = editedEvents[ev.id];
        byId.set(ev.id, {
          ...ev,
          ...(editPatch || {}),
          ...(overrideUndone !== undefined ? { isUndone: overrideUndone } : {}),
        });
      }
    }

    return Array.from(byId.values()).sort((a, b) => a.sequence - b.sequence);
  }, [
    serverEvents,
    optimisticOverlay?.addedEvents,
    optimisticOverlay?.undoneOverrides,
    optimisticOverlay?.editedEvents,
  ]);

  const inn1 = useMemo(
    () =>
      computeInningsState(events, 1, {
        oversLimit: match?.oversLimit || 20,
        ballsPerOver: match?.ballsPerOver || 6,
      }),
    [events, match?.oversLimit, match?.ballsPerOver]
  );

  const inn2 = useMemo(
    () =>
      computeInningsState(events, 2, {
        oversLimit: match?.revisedTarget?.overs || match?.oversLimit || 20,
        ballsPerOver: match?.ballsPerOver || 6,
      }),
    [events, match?.oversLimit, match?.ballsPerOver, match?.revisedTarget?.overs]
  );

  const super1 = useMemo(
    () =>
      computeInningsState(events, 3, {
        oversLimit: 1,
        ballsPerOver: match?.ballsPerOver || 6,
      }),
    [events, match?.ballsPerOver]
  );

  const super2 = useMemo(
    () =>
      computeInningsState(events, 4, {
        oversLimit: 1,
        ballsPerOver: match?.ballsPerOver || 6,
      }),
    [events, match?.ballsPerOver]
  );

  return { serverEvents, events, inn1, inn2, super1, super2, loading, error };
}
