import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  getDoc,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGooglePopup,
  signOutUser,
  testFirestoreConnection,
} from '../lib/firebase';
import { playCricketSfx } from '../lib/audioSfx';
import { listOfflineQueue, removeOfflineBallEvent } from '../lib/offlineQueue';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import type {
  FollowDoc,
  MatchDoc,
  NotificationDoc,
  PlayerDoc,
  PostDoc,
  ReportDoc,
  ScreenId,
  StickerKey,
  TeamDoc,
  ThemePreference,
  TournamentDoc,
  UserSettings,
} from '../types';

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'success' | 'error' | 'info';
}

export const SCREEN_LABELS: Record<ScreenId, string> = {
  landing: 'Home',
  login: 'Sign In',
  dashboard: 'Dashboard',
  'live-matches': 'Live Matches',
  scoring: 'Scoring Console',
  scorecard: 'Scorecard',
  analytics: 'Match Analytics',
  'create-match': 'New Match',
  teams: 'Teams',
  'player-profile': 'Player Profile',
  tournaments: 'Tournaments',
  'points-table': 'Points Table',
  leaderboard: 'Leaderboards',
  community: 'Community',
  notifications: 'Notifications',
  stickers: 'Stickers',
  settings: 'Settings',
  admin: 'Admin Console',
};

interface NavigationSnapshot {
  screen: ScreenId;
  activeMatchId: string | null;
  activePlayerId: string | null;
  activeTournamentId: string | null;
}

interface NavigationState extends NavigationSnapshot {
  history: NavigationSnapshot[];
}

interface AppContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  settings: UserSettings;
  updateSettings: (partial: Partial<UserSettings>) => Promise<void>;
  resolvedTheme: 'light' | 'dark';
  screen: ScreenId;
  activeMatchId: string | null;
  activePlayerId: string | null;
  activeTournamentId: string | null;
  navigate: (screen: ScreenId, opts?: { matchId?: string; playerId?: string; tournamentId?: string }) => void;
  goBack: () => void;
  canGoBack: boolean;
  previousScreen: ScreenId | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  teams: TeamDoc[];
  players: PlayerDoc[];
  tournaments: TournamentDoc[];
  matches: MatchDoc[];
  posts: PostDoc[];
  notifications: NotificationDoc[];
  follows: FollowDoc[];
  reports: ReportDoc[];
  dataLoading: boolean;
  isOnline: boolean;
  pendingSyncCount: number;
  refreshPendingSync: () => Promise<void>;
  triggerSticker: (key: StickerKey, detail?: string) => void;
  activeSticker: { key: StickerKey; detail?: string } | null;
  showToast: (text: string, tone?: 'success' | 'error' | 'info') => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  spotlightOpen: boolean;
  setSpotlightOpen: (open: boolean) => void;
  hideSampleData: boolean;
  setHideSampleData: (hide: boolean) => void;
  dcplImported: boolean;
}

const DEFAULT_SETTINGS: UserSettings = {
  role: 'user',
  themePreference: 'system',
  soundEnabled: true,
  hapticsEnabled: true,
  reducedMotion: false,
  lowEndMode: false,
  sfxVolume: 0.7,
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [settings, setSettings] = useState<UserSettings>(() => {
    try {
      const savedTheme = (localStorage.getItem('cric-arena-theme') as ThemePreference) || 'system';
      const savedLow = localStorage.getItem('cric-arena-low-end') === 'true';
      const savedSound = localStorage.getItem('cric-arena-sound') !== 'false';
      const savedHaptics = localStorage.getItem('cric-arena-haptics') !== 'false';
      return {
        ...DEFAULT_SETTINGS,
        themePreference: savedTheme,
        lowEndMode: savedLow,
        soundEnabled: savedSound,
        hapticsEnabled: savedHaptics,
      };
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)').matches : true
  );

  const [navState, setNavState] = useState<NavigationState>({
    screen: 'landing',
    activeMatchId: null,
    activePlayerId: null,
    activeTournamentId: null,
    history: [],
  });

  const { screen, activeMatchId, activePlayerId, activeTournamentId } = navState;

  const [teams, setTeams] = useState<TeamDoc[]>([]);
  const [players, setPlayers] = useState<PlayerDoc[]>([]);
  const [tournaments, setTournaments] = useState<TournamentDoc[]>([]);
  const [matches, setMatches] = useState<MatchDoc[]>([]);
  const [posts, setPosts] = useState<PostDoc[]>([]);
  const [notifications, setNotifications] = useState<NotificationDoc[]>([]);
  const [follows, setFollows] = useState<FollowDoc[]>([]);
  const [reports, setReports] = useState<ReportDoc[]>([]);
  const [isInAdminsCollection, setIsInAdminsCollection] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);

  const [activeSticker, setActiveSticker] = useState<{ key: StickerKey; detail?: string } | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [hideSampleData, setHideSampleDataState] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('cric-arena-hide-sample');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const setHideSampleData = useCallback((hide: boolean) => {
    setHideSampleDataState(hide);
    try {
      localStorage.setItem('cric-arena-hide-sample', String(hide));
    } catch {
      // ignore storage errors
    }
  }, []);

  const isOnline = useOnlineStatus();

  const resolvedTheme: 'light' | 'dark' =
    settings.themePreference === 'system' ? (systemDark ? 'dark' : 'light') : settings.themePreference;

  const isAdmin = Boolean(
    user &&
      (settings.role === 'admin' ||
        isInAdminsCollection ||
        (user.emailVerified && user.email === BOOTSTRAPPED_ADMIN_EMAIL))
  );

  // Sync system dark mode preference
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Apply .dark, .reduce-motion, and .low-end-mode classes on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    if (settings.reducedMotion) root.classList.add('reduce-motion');
    else root.classList.remove('reduce-motion');
    if (settings.lowEndMode) root.classList.add('low-end-mode');
    else root.classList.remove('low-end-mode');
    try {
      localStorage.setItem('cric-arena-theme', settings.themePreference);
      localStorage.setItem('cric-arena-low-end', String(settings.lowEndMode));
      localStorage.setItem('cric-arena-sound', String(settings.soundEnabled));
      localStorage.setItem('cric-arena-haptics', String(settings.hapticsEnabled));
    } catch {
      // ignore storage errors
    }
  }, [resolvedTheme, settings]);

  // Global macOS Spotlight Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSpotlightOpen((open) => !open);
      } else if (e.key === 'Escape') {
        setSpotlightOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Initial URL deep link check (?match=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const matchParam = params.get('match');
    if (matchParam) {
      setNavState({
        screen: 'scorecard',
        activeMatchId: matchParam,
        activePlayerId: null,
        activeTournamentId: null,
        history: [],
      });
    }
    void testFirestoreConnection();
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        try {
          const snap = await getDoc(doc(db, 'users', u.uid));
          if (snap.exists()) {
            const d = snap.data();
            setSettings((prev) => ({
              ...prev,
              role: (d.role as UserSettings['role']) || prev.role,
              themePreference: (d.themePreference as ThemePreference) || prev.themePreference,
              soundEnabled: typeof d.soundEnabled === 'boolean' ? d.soundEnabled : prev.soundEnabled,
              hapticsEnabled: typeof d.hapticsEnabled === 'boolean' ? d.hapticsEnabled : prev.hapticsEnabled,
              reducedMotion: typeof d.reducedMotion === 'boolean' ? d.reducedMotion : prev.reducedMotion,
              lowEndMode: typeof d.lowEndMode === 'boolean' ? d.lowEndMode : prev.lowEndMode,
              sfxVolume: typeof d.sfxVolume === 'number' ? d.sfxVolume : prev.sfxVolume,
            }));
          }
        } catch {
          // ignore initial fetch race
        }
        try {
          const adminSnap = await getDoc(doc(db, 'admins', u.uid));
          setIsInAdminsCollection(adminSnap.exists());
        } catch {
          setIsInAdminsCollection(false);
        }
      } else {
        setIsInAdminsCollection(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Public live subscriptions (bounded with limit() per quota guidelines)
  useEffect(() => {
    let loadedCount = 0;
    const markLoaded = () => {
      loadedCount += 1;
      if (loadedCount >= 4) setDataLoading(false);
    };

    const unsubTeams = onSnapshot(
      query(collection(db, 'teams'), limit(60)),
      (snap) => {
        setTeams(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TeamDoc, 'id'>) })));
        markLoaded();
      },
      (err) => {
        console.warn('Teams listener warning:', err.message);
        markLoaded();
      }
    );

    const unsubPlayers = onSnapshot(
      query(collection(db, 'players'), limit(200)),
      (snap) => {
        setPlayers(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PlayerDoc, 'id'>) })));
        markLoaded();
      },
      (err) => {
        console.warn('Players listener warning:', err.message);
        markLoaded();
      }
    );

    const unsubTournaments = onSnapshot(
      query(collection(db, 'tournaments'), limit(40)),
      (snap) => {
        setTournaments(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TournamentDoc, 'id'>) })));
        markLoaded();
      },
      (err) => {
        console.warn('Tournaments listener warning:', err.message);
        markLoaded();
      }
    );

    let matchesInitialized = false;
    let latestMatches: MatchDoc[] | null = null;
    let matchesTimer: number | null = null;

    const unsubMatches = onSnapshot(
      query(collection(db, 'matches'), orderBy('updatedAt', 'desc'), limit(150)),
      (snap) => {
        const mapped = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MatchDoc, 'id'>) }));
        const hasStructuralChange =
          !matchesInitialized || snap.docChanges().some((c) => c.type === 'added' || c.type === 'removed');

        if (hasStructuralChange) {
          matchesInitialized = true;
          latestMatches = null;
          if (matchesTimer !== null) {
            window.clearTimeout(matchesTimer);
            matchesTimer = null;
          }
          setMatches(mapped);
          markLoaded();
          return;
        }

        latestMatches = mapped;
        if (matchesTimer === null) {
          matchesTimer = window.setTimeout(() => {
            matchesTimer = null;
            if (latestMatches) {
              setMatches(latestMatches);
              latestMatches = null;
            }
          }, 2000);
        }
      },
      (err) => {
        console.warn('Matches listener warning:', err.message);
        markLoaded();
      }
    );

    const unsubPosts = onSnapshot(
      query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(40)),
      (snap) => {
        setPosts(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PostDoc, 'id'>) })));
      },
      (err) => console.warn('Posts listener warning:', err.message)
    );

    return () => {
      unsubTeams();
      unsubPlayers();
      unsubTournaments();
      unsubMatches();
      unsubPosts();
      if (matchesTimer !== null) {
        window.clearTimeout(matchesTimer);
      }
    };
  }, []);

  // User-scoped listeners (only when authenticated)
  useEffect(() => {
    if (!authReady || !user) {
      setNotifications([]);
      setFollows([]);
      setReports([]);
      return;
    }

    const unsubNotifs = onSnapshot(
      query(collection(db, 'notifications'), where('recipientId', '==', user.uid), limit(50)),
      (snap) => {
        setNotifications(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationDoc, 'id'>) })));
      },
      (err) => console.warn('Notifications listener:', err.message)
    );

    const unsubFollows = onSnapshot(
      query(collection(db, 'follows'), where('userId', '==', user.uid), limit(80)),
      (snap) => {
        setFollows(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FollowDoc, 'id'>) })));
      },
      (err) => console.warn('Follows listener:', err.message)
    );

    const repQ = isAdmin
      ? query(collection(db, 'reports'), limit(60))
      : query(collection(db, 'reports'), where('reporterId', '==', user.uid), limit(30));

    const unsubReports = onSnapshot(
      repQ,
      (snap) => {
        setReports(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReportDoc, 'id'>) })));
      },
      (err) => console.warn('Reports listener:', err.message)
    );

    return () => {
      unsubNotifs();
      unsubFollows();
      unsubReports();
    };
  }, [authReady, user, isAdmin]);

  const showToast = useCallback((text: string, tone: 'success' | 'error' | 'info' = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const triggerSticker = useCallback(
    (key: StickerKey, detail?: string) => {
      playCricketSfx(key, {
        soundEnabled: settings.soundEnabled,
        hapticsEnabled: settings.hapticsEnabled,
        volume: settings.sfxVolume,
      });
      setActiveSticker({ key, detail });
      window.setTimeout(() => {
        setActiveSticker((curr) => (curr?.key === key ? null : curr));
      }, 2400);
    },
    [settings.soundEnabled, settings.hapticsEnabled, settings.sfxVolume]
  );

  const refreshPendingSync = useCallback(async () => {
    const queued = await listOfflineQueue();
    setPendingSyncCount(queued.length);
  }, []);

  // Automatic flush of IndexedDB offline scoring queue when back online
  useEffect(() => {
    void refreshPendingSync();
    if (!isOnline || !user) return;
    let cancelled = false;
    (async () => {
      const queued = await listOfflineQueue();
      if (!queued.length) return;
      let synced = 0;
      for (const item of queued) {
        if (cancelled) break;
        try {
          await setDoc(doc(db, 'matches', item.matchId, 'events', item.eventId), {
            ...item.payload,
            createdAt: serverTimestamp(),
          });
          await removeOfflineBallEvent(item.eventId);
          synced += 1;
        } catch (err) {
          console.warn('Offline sync item deferred:', err);
        }
      }
      if (synced > 0) {
        showToast(`Synced ${synced} offline ball event${synced > 1 ? 's' : ''}.`, 'success');
      }
      await refreshPendingSync();
    })();
    return () => {
      cancelled = true;
    };
  }, [isOnline, user, refreshPendingSync, showToast]);

  const navigate = useCallback(
    (next: ScreenId, opts?: { matchId?: string; playerId?: string; tournamentId?: string }) => {
      setNavState((prev) => {
        const nextMatchId = opts?.matchId !== undefined ? opts.matchId : prev.activeMatchId;
        const nextPlayerId = opts?.playerId !== undefined ? opts.playerId : prev.activePlayerId;
        const nextTournamentId =
          opts?.tournamentId !== undefined ? opts.tournamentId : prev.activeTournamentId;

        if (
          prev.screen === next &&
          prev.activeMatchId === nextMatchId &&
          prev.activePlayerId === nextPlayerId &&
          prev.activeTournamentId === nextTournamentId
        ) {
          return prev;
        }

        const currentSnap: NavigationSnapshot = {
          screen: prev.screen,
          activeMatchId: prev.activeMatchId,
          activePlayerId: prev.activePlayerId,
          activeTournamentId: prev.activeTournamentId,
        };

        return {
          screen: next,
          activeMatchId: nextMatchId,
          activePlayerId: nextPlayerId,
          activeTournamentId: nextTournamentId,
          history: [...prev.history, currentSnap].slice(-50),
        };
      });
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    []
  );

  const goBack = useCallback(() => {
    setNavState((prev) => {
      if (prev.history.length > 0) {
        const target = prev.history[prev.history.length - 1];
        return {
          ...target,
          history: prev.history.slice(0, -1),
        };
      }
      const fallbackScreen: ScreenId =
        prev.screen === 'dashboard' || prev.screen === 'login' ? 'landing' : 'dashboard';
      return {
        screen: fallbackScreen,
        activeMatchId: prev.activeMatchId,
        activePlayerId: prev.activePlayerId,
        activeTournamentId: prev.activeTournamentId,
        history: [],
      };
    });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const canGoBack = navState.screen !== 'landing';
  const previousScreen: ScreenId | null =
    navState.history.length > 0
      ? navState.history[navState.history.length - 1].screen
      : navState.screen === 'landing'
      ? null
      : navState.screen === 'dashboard' || navState.screen === 'login'
      ? 'landing'
      : 'dashboard';

  const updateSettings = useCallback(
    async (partial: Partial<UserSettings>) => {
      setSettings((prev) => ({ ...prev, ...partial }));
      if (!user) return;
      try {
        const safeUpdate: Record<string, unknown> = { updatedAt: serverTimestamp() };
        if (partial.themePreference !== undefined) safeUpdate.themePreference = partial.themePreference;
        if (partial.soundEnabled !== undefined) safeUpdate.soundEnabled = partial.soundEnabled;
        if (partial.hapticsEnabled !== undefined) safeUpdate.hapticsEnabled = partial.hapticsEnabled;
        if (partial.reducedMotion !== undefined) safeUpdate.reducedMotion = partial.reducedMotion;
        if (partial.lowEndMode !== undefined) safeUpdate.lowEndMode = partial.lowEndMode;
        if (partial.sfxVolume !== undefined) safeUpdate.sfxVolume = partial.sfxVolume;
        await updateDoc(doc(db, 'users', user.uid), safeUpdate);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
      }
    },
    [user]
  );

  const signIn = useCallback(async () => {
    try {
      await signInWithGooglePopup();
      showToast('Signed in with Google.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled.';
      if (!msg.includes('popup-closed')) showToast(msg, 'error');
    }
  }, [showToast]);

  const signOut = useCallback(async () => {
    await signOutUser();
    showToast('Signed out.', 'info');
    setNavState({
      screen: 'landing',
      activeMatchId: null,
      activePlayerId: null,
      activeTournamentId: null,
      history: [],
    });
  }, [showToast]);

  const dcplImported = useMemo(
    () => tournaments.some((t) => t.id === 'dcpl26-tour'),
    [tournaments]
  );

  const visibleTeams = useMemo(
    () => (hideSampleData ? teams.filter((t) => !t.isSeeded) : teams),
    [teams, hideSampleData]
  );
  const visiblePlayers = useMemo(
    () => (hideSampleData ? players.filter((p) => !p.isSeeded) : players),
    [players, hideSampleData]
  );
  const visibleTournaments = useMemo(
    () => (hideSampleData ? tournaments.filter((t) => !t.isSeeded) : tournaments),
    [tournaments, hideSampleData]
  );
  const visibleMatches = useMemo(
    () => (hideSampleData ? matches.filter((m) => !m.isSeeded) : matches),
    [matches, hideSampleData]
  );
  const visiblePosts = useMemo(
    () => (hideSampleData ? posts.filter((p) => !p.isSeeded) : posts),
    [posts, hideSampleData]
  );

  return (
    <AppContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        settings,
        updateSettings,
        resolvedTheme,
        screen,
        activeMatchId,
        activePlayerId,
        activeTournamentId,
        navigate,
        goBack,
        canGoBack,
        previousScreen,
        signIn,
        signOut,
        teams: visibleTeams,
        players: visiblePlayers,
        tournaments: visibleTournaments,
        matches: visibleMatches,
        posts: visiblePosts,
        notifications,
        follows,
        reports,
        dataLoading,
        isOnline,
        pendingSyncCount,
        refreshPendingSync,
        triggerSticker,
        activeSticker,
        showToast,
        toasts,
        dismissToast,
        spotlightOpen,
        setSpotlightOpen,
        hideSampleData,
        setHideSampleData,
        dcplImported,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
