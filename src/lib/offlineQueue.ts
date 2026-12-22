import { openDB, type DBSchema } from 'idb';

export interface QueuedBallEvent {
  eventId: string;
  matchId: string;
  payload: Record<string, unknown>;
  queuedAt: number;
}

interface CricArenaDB extends DBSchema {
  eventQueue: {
    key: string;
    value: QueuedBallEvent;
    indexes: { 'by-match': string };
  };
  cache: {
    key: string;
    value: { key: string; data: unknown; updatedAt: number };
  };
}

let dbPromise: ReturnType<typeof openDB<CricArenaDB>> | null = null;

function getIDB() {
  if (!dbPromise) {
    dbPromise = openDB<CricArenaDB>('cric-arena-offline', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('eventQueue')) {
          const store = db.createObjectStore('eventQueue', { keyPath: 'eventId' });
          store.createIndex('by-match', 'matchId');
        }
        if (!db.objectStoreNames.contains('cache')) {
          db.createObjectStore('cache', { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

export async function enqueueOfflineBallEvent(item: QueuedBallEvent): Promise<void> {
  const idb = await getIDB();
  await idb.put('eventQueue', item);
}

export async function listOfflineQueue(matchId?: string): Promise<QueuedBallEvent[]> {
  const idb = await getIDB();
  if (matchId) {
    return idb.getAllFromIndex('eventQueue', 'by-match', matchId);
  }
  const all = await idb.getAll('eventQueue');
  return all.sort((a, b) => a.queuedAt - b.queuedAt);
}

export async function removeOfflineBallEvent(eventId: string): Promise<void> {
  const idb = await getIDB();
  await idb.delete('eventQueue', eventId);
}

export async function clearOfflineStorage(): Promise<void> {
  const idb = await getIDB();
  await idb.clear('eventQueue');
  await idb.clear('cache');
}

export async function cacheData(key: string, data: unknown): Promise<void> {
  try {
    const idb = await getIDB();
    await idb.put('cache', { key, data, updatedAt: Date.now() });
  } catch {
    // ignore quota errors
  }
}

export async function readCachedData<T>(key: string): Promise<T | null> {
  try {
    const idb = await getIDB();
    const rec = await idb.get('cache', key);
    return rec ? (rec.data as T) : null;
  } catch {
    return null;
  }
}
