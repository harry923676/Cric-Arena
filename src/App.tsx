import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BarChart3,
  Bell,
  ChevronDown,
  FileText,
  Home,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Moon,
  Play,
  Plus,
  Radio,
  Search,
  Settings,
  Shield,
  Sparkles,
  Sun,
  Table2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { AppProvider, SCREEN_LABELS, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { StickerToastOverlay } from './components/CricketStickers';
import { SpotlightSearch } from './components/SpotlightSearch';
import type { ScreenId } from './types';

import { LandingScreen } from './screens/LandingScreen';
import { LoginScreen } from './screens/LoginScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { LiveMatchesScreen } from './screens/LiveMatchesScreen';
import { LiveScoringScreen } from './screens/LiveScoringScreen';
import { MatchScorecardScreen } from './screens/MatchScorecardScreen';
import { MatchAnalyticsScreen } from './screens/MatchAnalyticsScreen';
import { CreateMatchScreen } from './screens/CreateMatchScreen';
import { TeamsScreen } from './screens/TeamsScreen';
import { PlayerProfileScreen } from './screens/PlayerProfileScreen';
import { TournamentsScreen } from './screens/TournamentsScreen';
import { PointsTableScreen } from './screens/PointsTableScreen';
import { LeaderboardScreen } from './screens/LeaderboardScreen';
import { CommunityScreen } from './screens/CommunityScreen';
import { NotificationsScreen } from './screens/NotificationsScreen';
import { StickersScreen } from './screens/StickersScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { AdminScreen } from './screens/AdminScreen';

const PRIMARY_TOP_NAV: Array<{ id: ScreenId; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'live-matches', label: 'Matches' },
  { id: 'scorecard', label: 'Scorecard' },
  { id: 'tournaments', label: 'Tournaments' },
  { id: 'leaderboard', label: 'Leaderboards' },
  { id: 'teams', label: 'Teams' },
];

const MORE_TOP_NAV: Array<{ id: ScreenId; label: string; icon: typeof Home }> = [
  { id: 'create-match', label: 'New Match', icon: Plus },
  { id: 'scoring', label: 'Scoring Console', icon: Play },
  { id: 'analytics', label: 'Match Analytics', icon: BarChart3 },
  { id: 'points-table', label: 'Points Table', icon: Table2 },
  { id: 'player-profile', label: 'Player Profile', icon: Award },
  { id: 'community', label: 'Community', icon: MessageSquare },
  { id: 'stickers', label: 'Stickers', icon: Sparkles },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'admin', label: 'Admin Console', icon: Shield },
];

const NAV_GROUPS: Array<{
  title: string;
  items: Array<{ id: ScreenId; label: string; icon: typeof Home }>;
}> = [
  {
    title: 'Match Centre',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'live-matches', label: 'Live Matches', icon: Radio },
      { id: 'create-match', label: 'New Match', icon: Plus },
      { id: 'scoring', label: 'Scoring Console', icon: Play },
      { id: 'scorecard', label: 'Scorecard', icon: FileText },
      { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    title: 'Competitions',
    items: [
      { id: 'tournaments', label: 'Tournaments', icon: Trophy },
      { id: 'points-table', label: 'Points Table', icon: Table2 },
      { id: 'leaderboard', label: 'Leaderboards', icon: Award },
    ],
  },
  {
    title: 'Club & Social',
    items: [
      { id: 'teams', label: 'Teams', icon: Users },
      { id: 'player-profile', label: 'Player Profile', icon: Award },
      { id: 'community', label: 'Community', icon: MessageSquare },
      { id: 'stickers', label: 'Stickers', icon: Sparkles },
      { id: 'notifications', label: 'Notifications', icon: Bell },
    ],
  },
  {
    title: 'Account',
    items: [
      { id: 'settings', label: 'Settings', icon: Settings },
      { id: 'admin', label: 'Admin', icon: Shield },
    ],
  },
];

const BOTTOM_TABS = [
  { id: 'dashboard', label: 'Home', icon: Home },
  { id: 'live-matches', label: 'Live', icon: Radio },
  { id: 'scoring', label: 'Score', icon: Play },
  { id: 'tournaments', label: 'Leagues', icon: Trophy },
  { id: 'community', label: 'Feed', icon: MessageSquare },
] as const;

function BottomTabBar({
  screen,
  navigate,
}: {
  screen: ScreenId;
  navigate: (s: ScreenId) => void;
}) {
  return (
    <nav
      aria-label="Primary bottom navigation"
      className="glass-tabbar fixed right-0 bottom-0 left-0 z-40 pb-safe"
    >
      <div className="grid h-14 w-full grid-cols-5 items-center px-2 sm:px-6 lg:px-10">
        {BOTTOM_TABS.map((tab) => {
          const active = screen === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => navigate(tab.id)}
              className={`relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold whitespace-nowrap transition sm:flex-row sm:gap-2 sm:text-xs ${
                active
                  ? 'text-blue-600 dark:text-[#39FF88]'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-0.5 w-10 rounded-full bg-blue-600 dark:bg-[#39FF88]"
                />
              )}
              <tab.icon className="h-4 w-4 shrink-0 sm:h-4 sm:w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function CricArenaShell() {
  const {
    user,
    isAdmin,
    screen,
    navigate,
    goBack,
    previousScreen,
    resolvedTheme,
    updateSettings,
    notifications,
    activeSticker,
    settings,
    toasts,
    dismissToast,
    setSpotlightOpen,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  useEffect(() => {
    if (!moreMenuOpen) return;
    const handlePointer = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [moreMenuOpen]);

  const renderScreen = () => {
    switch (screen) {
      case 'landing':
        return <LandingScreen />;
      case 'login':
        return <LoginScreen />;
      case 'dashboard':
        return <DashboardScreen />;
      case 'live-matches':
        return <LiveMatchesScreen />;
      case 'scoring':
        return <LiveScoringScreen />;
      case 'scorecard':
        return <MatchScorecardScreen />;
      case 'analytics':
        return <MatchAnalyticsScreen />;
      case 'create-match':
        return <CreateMatchScreen />;
      case 'teams':
        return <TeamsScreen />;
      case 'player-profile':
        return <PlayerProfileScreen />;
      case 'tournaments':
        return <TournamentsScreen />;
      case 'points-table':
        return <PointsTableScreen />;
      case 'leaderboard':
        return <LeaderboardScreen />;
      case 'community':
        return <CommunityScreen />;
      case 'notifications':
        return <NotificationsScreen />;
      case 'stickers':
        return <StickersScreen />;
      case 'settings':
        return <SettingsScreen />;
      case 'admin':
        return <AdminScreen />;
      default:
        return <LandingScreen />;
    }
  };

  // Full-bleed standalone layouts for Landing and Login over ambient mesh
  if (screen === 'landing' || screen === 'login') {
    return (
      <div className="relative min-h-screen w-full overflow-x-clip text-[#0B1324] dark:text-[#F8FAFC]">
        <div className="ca-ambient-mesh" aria-hidden="true" />
        {renderScreen()}
        {screen === 'landing' && <BottomTabBar screen={screen} navigate={navigate} />}
        <SpotlightSearch />
        <StickerToastOverlay activeSticker={activeSticker} lowEnd={settings.lowEndMode} />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </div>
    );
  }

  const visibleMoreItems = MORE_TOP_NAV.filter((it) => it.id !== 'admin' || isAdmin);
  const moreActive = visibleMoreItems.some((it) => it.id === screen);

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-clip text-[#0B1324] dark:text-[#F8FAFC]">
      <div className="ca-ambient-mesh" aria-hidden="true" />

      {/* Single Full-Width Frosted Top Bar */}
      <header className="glass-topbar sticky top-0 z-30 w-full">
        <div className="flex h-14 w-full items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 sm:text-xl dark:text-white"
          >
            Cric-Arena
          </button>

          {/* Zone 2: Primary Single-Line Desktop Menu + More Popover */}
          <nav
            aria-label="Top navigation"
            className="hidden items-center gap-6 text-sm font-medium text-slate-600 lg:flex dark:text-slate-300"
          >
            {PRIMARY_TOP_NAV.map((item) => {
              const active = screen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    navigate(item.id);
                    setMoreMenuOpen(false);
                  }}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition ${
                    active
                      ? 'font-semibold text-blue-600 dark:text-[#39FF88]'
                      : 'hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute right-0 -bottom-1 left-0 h-0.5 rounded-full bg-blue-600 dark:bg-[#39FF88]"
                    />
                  )}
                </button>
              );
            })}

            <div className="relative" ref={moreMenuRef}>
              <button
                type="button"
                onClick={() => setMoreMenuOpen((prev) => !prev)}
                aria-expanded={moreMenuOpen}
                className={`inline-flex items-center gap-1 py-1 whitespace-nowrap shrink-0 transition ${
                  moreActive || moreMenuOpen
                    ? 'font-semibold text-blue-600 dark:text-[#39FF88]'
                    : 'hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span>More</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${moreMenuOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {moreMenuOpen && (
                <div className="glass-modal absolute top-full left-1/2 z-50 mt-3 w-60 -translate-x-1/2 rounded-2xl p-2">
                  {visibleMoreItems.map((it) => {
                    const active = screen === it.id;
                    return (
                      <button
                        key={it.id}
                        type="button"
                        onClick={() => {
                          navigate(it.id);
                          setMoreMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium whitespace-nowrap transition ${
                          active
                            ? 'bg-blue-600/14 text-blue-700 dark:bg-[#39FF88]/16 dark:text-[#39FF88]'
                            : 'text-slate-700 hover:bg-slate-900/5 dark:text-slate-200 dark:hover:bg-white/8'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <it.icon className="h-3.5 w-3.5 shrink-0" />
                          <span>{it.label}</span>
                        </span>
                        {it.id === 'notifications' && unreadCount > 0 && (
                          <span className="font-mono text-[10px] font-bold text-rose-500">
                            {unreadCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>

          {/* Zone 3: Compact Utility & Account Action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSpotlightOpen(true)}
              className="glass-control hidden items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 text-slate-600 md:inline-flex dark:text-slate-300"
              aria-label="Search live matches and players"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Search</span>
              <kbd className="rounded border border-slate-300/70 px-1 py-0.5 font-mono text-[10px] dark:border-white/15">
                ⌘K
              </kbd>
            </button>
            <button
              type="button"
              onClick={() => setSpotlightOpen(true)}
              className="glass-control flex h-9 w-9 items-center justify-center rounded-xl text-slate-700 md:hidden dark:text-slate-200"
              aria-label="Search live matches and players"
            >
              <Search className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ themePreference: resolvedTheme === 'dark' ? 'light' : 'dark' })}
              className="glass-control flex h-9 w-9 items-center justify-center rounded-xl text-slate-700 dark:text-slate-200"
              aria-label="Toggle color theme"
            >
              {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => navigate('notifications')}
              className="glass-control relative flex h-9 w-9 items-center justify-center rounded-xl text-slate-700 dark:text-slate-200"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 font-mono text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>
            {user ? (
              <button
                type="button"
                onClick={() => navigate('settings')}
                className="glass-control hidden items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 sm:inline-flex"
                title={user.displayName || 'Account & Settings'}
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-blue-600 font-display text-[11px] font-bold text-white dark:bg-[#39FF88] dark:text-[#070E1A]">
                  {(user.displayName || user.email || 'U')[0].toUpperCase()}
                </span>
                <span className="max-w-[96px] truncate hidden md:inline">
                  {user.displayName || 'Scorer'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('login')}
                className="hidden rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white whitespace-nowrap shrink-0 transition hover:bg-blue-700 sm:inline-flex dark:bg-[#39FF88] dark:text-[#070E1A] dark:hover:bg-[#2ee578]"
              >
                Sign In
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="glass-control flex h-9 w-9 items-center justify-center rounded-xl lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Full-Width Fluid Main Content Area with Bottom Bar Clearance */}
      <main className="w-full flex-1 px-4 pt-4 pb-24 sm:px-6 lg:px-8">
        {/* Global Sub-Header Back Bar (shown on all sub-screens except Landing) */}
        <div className="mb-5 flex items-center justify-between gap-4 border-b border-slate-900/8 pb-3 dark:border-white/8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setMoreMenuOpen(false);
                setMobileMenuOpen(false);
                goBack();
              }}
              aria-label={previousScreen ? `Back to ${SCREEN_LABELS[previousScreen]}` : 'Go back'}
              className="glass-control inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 text-slate-700 transition hover:text-slate-900 active:scale-[0.98] dark:text-slate-200 dark:hover:text-white"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
              <span>Back</span>
            </button>
            <div className="flex min-w-0 items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              {previousScreen && (
                <>
                  <span className="hidden truncate sm:inline">{SCREEN_LABELS[previousScreen]}</span>
                  <span className="hidden sm:inline" aria-hidden="true">·</span>
                </>
              )}
              <span className="truncate font-semibold text-slate-800 dark:text-slate-200">
                {SCREEN_LABELS[screen]}
              </span>
            </div>
          </div>
        </div>

        {renderScreen()}
      </main>

      {/* Persistent Frosted Glass Bottom Navigation Tabs (Desktop & Mobile) */}
      <BottomTabBar screen={screen} navigate={navigate} />

      {/* Mobile Frosted Glass Full Screen Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="glass-modal flex h-full w-72 flex-col p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-900/10 pb-4 dark:border-white/10">
              <span className="font-display text-lg font-extrabold">All Screens</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 hover:bg-slate-900/5 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 flex-1 space-y-4 overflow-y-auto">
              {NAV_GROUPS.map((g) => (
                <div key={g.title}>
                  <p className="mb-1 px-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {g.title}
                  </p>
                  {g.items
                    .filter((i) => i.id !== 'admin' || isAdmin)
                    .map((it) => (
                      <button
                        key={it.id}
                        type="button"
                        onClick={() => {
                          navigate(it.id);
                          setMobileMenuOpen(false);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-slate-900/5 dark:hover:bg-white/8"
                      >
                        <it.icon className="h-4 w-4" />
                        <span>{it.label}</span>
                      </button>
                    ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <SpotlightSearch />
      <StickerToastOverlay activeSticker={activeSticker} lowEnd={settings.lowEndMode} />
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: Array<{ id: string; text: string; tone?: 'success' | 'error' | 'info' }>;
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed top-16 right-4 z-50 flex flex-col gap-2 sm:right-6">
      {toasts.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => onDismiss(t.id)}
          className={`max-w-sm rounded-2xl px-4 py-2.5 text-left text-xs font-semibold shadow-xl backdrop-blur-xl transition ${
            t.tone === 'error'
              ? 'bg-rose-600/90 text-white'
              : t.tone === 'success'
              ? 'bg-emerald-600/90 text-white'
              : 'glass-modal text-slate-900 dark:text-white'
          }`}
        >
          {t.text}
        </button>
      ))}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <CricArenaShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
