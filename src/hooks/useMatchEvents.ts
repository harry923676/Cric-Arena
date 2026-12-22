import { useEffect, useMemo, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { computeInningsState } from '../lib/cricketEngine';
import type { BallEventDoc, MatchDoc } from '../types';

export function useMatchEvents(match: MatchDoc | null | undefined) {
  const [events, setEvents] = useState<BallEventDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!match?.id) {
      setEvents([]);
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
        setEvents(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<BallEventDoc, 'id'>),
          }))
        );
        setLoading(false);
        setError(null);
      },
      (err) => {
        console.warn('Match events listener error:', err);
        setError(err.message);
        setLoading(false);
      }
    );
    return unsub;
  }, [match?.id]);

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

  return { events, inn1, inn2, super1, super2, loading, error };
}
