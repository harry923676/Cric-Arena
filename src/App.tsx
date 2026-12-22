import { useState } from 'react';
import {
  Award,
  BarChart3,
  Bell,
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
import { AppProvider, useApp } from './context/AppContext';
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

function CricArenaShell() {
  const {
    user,
    isAdmin,
    screen,
    navigate,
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

  const unreadCount = notifications.filter((n) => !n.isRead).length;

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
      <div className="relative min-h-screen text-[#0B1324] dark:text-[#F8FAFC]">
        <div className="ca-ambient-mesh" aria-hidden="true" />
        {renderScreen()}
        <SpotlightSearch />
        <StickerToastOverlay activeSticker={activeSticker} lowEnd={settings.lowEndMode} />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen text-[#0B1324] dark:text-[#F8FAFC]">
      <div className="ca-ambient-mesh" aria-hidden="true" />

      {/* macOS Frosted Glass Sidebar */}
      <aside className="glass-sidebar sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-slate-900/6 px-5 dark:border-white/8">
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="font-display text-xl font-extrabold tracking-tight text-slate-900 dark:text-white"
          >
            Cric-Arena
          </button>
        </div>

        <div className="px-3 pt-3">
          <button
            type="button"
            onClick={() => setSpotlightOpen(true)}
            className="glass-control flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-slate-600 transition dark:text-slate-300"
          >
            <span className="flex items-center gap-2">
              <Search className="h-3.5 w-3.5" />
              Search live...
            </span>
            <kbd className="rounded border border-slate-300/70 px-1 py-0.5 font-mono text-[10px] dark:border-white/15">
              ⌘K
            </kbd>
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((it) => it.id !== 'admin' || isAdmin);
            if (visibleItems.length === 0) return null;
            return (
              <div key={group.title}>
                <p className="mb-1.5 px-3 text-[11px] font-semibold text-slate-500/80 dark:text-slate-400/80">
                  {group.title}
                </p>
                <div className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const active = screen === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => navigate(item.id)}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition ${
                          active
                            ? 'bg-blue-600/14 text-blue-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] dark:bg-[#39FF88]/16 dark:text-[#39FF88] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                            : 'text-slate-700 hover:bg-slate-900/5 dark:text-slate-300 dark:hover:bg-white/6'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <item.icon className="h-4 w-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.id === 'notifications' && unreadCount > 0 && (
                          <span className="font-mono text-[11px] font-bold">{unreadCount}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="border-t border-slate-900/6 p-4 dark:border-white/8">
          {user ? (
            <button
              type="button"
              onClick={() => navigate('settings')}
              className="flex w-full items-center gap-2.5 rounded-xl p-1.5 text-left transition hover:bg-slate-900/5 dark:hover:bg-white/6"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 font-display text-xs font-bold text-white shadow-sm">
                {(user.displayName || user.email || 'U')[0].toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold">{user.displayName || 'Scorer'}</p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">Account & Settings</p>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('login')}
              className="w-full rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white shadow-sm dark:bg-[#39FF88] dark:text-[#070E1A]"
            >
              Sign in with Google
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact Frosted Top Bar (<= 56px mobile) */}
        <header className="glass-topbar sticky top-0 z-30 flex h-14 items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('landing')}
              className="font-display text-lg font-extrabold whitespace-nowrap shrink-0 lg:hidden"
            >
              Cric-Arena
            </button>
            <button
              type="button"
              onClick={() => navigate('landing')}
              className="hidden items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 text-slate-600 hover:text-slate-900 lg:inline-flex dark:text-slate-300 dark:hover:text-white"
            >
              <Home className="h-3.5 w-3.5" />
              Home
            </button>
            <button
              type="button"
              onClick={() => setSpotlightOpen(true)}
              className="glass-control hidden items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 text-slate-600 md:inline-flex dark:text-slate-300"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Find team or live player</span>
              <kbd className="rounded border border-slate-300/70 px-1 py-0.5 font-mono text-[10px] dark:border-white/15">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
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
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="glass-control flex h-9 w-9 items-center justify-center rounded-xl lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-24 sm:px-6 lg:px-8 lg:pb-12">
          {renderScreen()}
        </main>
      </div>

      {/* Mobile Frosted Glass Bottom Thumb-Zone Navigation (5 items) */}
      <nav className="glass-tabbar fixed right-0 bottom-0 left-0 z-40 pb-safe lg:hidden">
        <div className="grid h-14 grid-cols-5 items-center">
          {(
            [
              { id: 'dashboard', label: 'Home', icon: Home },
              { id: 'live-matches', label: 'Live', icon: Radio },
              { id: 'scoring', label: 'Score', icon: Play },
              { id: 'tournaments', label: 'Leagues', icon: Trophy },
              { id: 'community', label: 'Feed', icon: MessageSquare },
            ] as const
          ).map((tab) => {
            const active = screen === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigate(tab.id)}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition ${
                  active ? 'text-blue-600 dark:text-[#39FF88]' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <tab.icon className="h-5 w-5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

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
