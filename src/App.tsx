import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BarChart3,
  Bell,
  Download,
  FileText,
  Film,
  Home,
  LayoutDashboard,
  LogIn,
  Menu,
  MessageSquare,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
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

const NAV_GROUPS: Array<{
  title: string;
  items: Array<{ id: ScreenId; label: string; icon: typeof Home }>;
}> = [
  {
    title: 'Match Centre',
    items: [
      { id: 'landing', label: 'Overview', icon: Home },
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
      { id: 'admin', label: 'Admin Console', icon: Shield },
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

function DrawerContent({
  collapsed,
  screen,
  isAdmin,
  user,
  unreadCount,
  resolvedTheme,
  onToggleTheme,
  onOpenSearch,
  onOpenPromo,
  onNavigate,
}: {
  collapsed: boolean;
  screen: ScreenId;
  isAdmin: boolean;
  user: ReturnType<typeof useApp>['user'];
  unreadCount: number;
  resolvedTheme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenSearch: () => void;
  onOpenPromo: () => void;
  onNavigate: (id: ScreenId) => void;
}) {
  return (
    <div className="flex h-full flex-col">
      {/* Utilities Zone (Search & Theme Switch) */}
      <div className={`space-y-1.5 border-b border-slate-900/8 pb-3 dark:border-white/8 ${collapsed ? 'px-2 pt-3' : 'px-3 pt-3'}`}>
        <button
          type="button"
          onClick={onOpenSearch}
          title="Search live matches and players (⌘K)"
          aria-label="Search live matches and players"
          className={`glass-control flex min-h-[42px] w-full items-center rounded-xl text-xs font-medium text-slate-700 transition dark:text-slate-200 ${
            collapsed ? 'justify-center px-0' : 'justify-between px-3'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <Search className="h-4 w-4 shrink-0" />
            {!collapsed && <span className="whitespace-nowrap">Search</span>}
          </span>
          {!collapsed && (
            <kbd className="rounded border border-slate-300/70 px-1.5 py-0.5 font-mono text-[10px] dark:border-white/15">
              ⌘K
            </kbd>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          title={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          aria-label="Toggle color theme"
          className={`glass-control flex min-h-[42px] w-full items-center rounded-xl text-xs font-medium text-slate-700 transition dark:text-slate-200 ${
            collapsed ? 'justify-center px-0' : 'justify-between px-3'
          }`}
        >
          <span className="flex items-center gap-2.5">
            {resolvedTheme === 'dark' ? (
              <Sun className="h-4 w-4 shrink-0 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 shrink-0 text-slate-600" />
            )}
            {!collapsed && (
              <span className="whitespace-nowrap">
                {resolvedTheme === 'dark' ? 'Light View' : 'Dark View'}
              </span>
            )}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenPromo}
          title="Watch & Download 4K Promo Video (30s MP4)"
          aria-label="Watch and download 4K promo video"
          className={`glass-control flex min-h-[42px] w-full items-center rounded-xl text-xs font-medium text-slate-700 transition dark:text-slate-200 ${
            collapsed ? 'justify-center px-0' : 'justify-between px-3'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <Film className="h-4 w-4 shrink-0 text-emerald-600 dark:text-[#39FF88]" />
            {!collapsed && <span className="whitespace-nowrap">4K Promo Video</span>}
          </span>
        </button>
      </div>

      {/* Scrollable Grouped Navigation */}
      <nav
        aria-label="Left navigation drawer"
        className={`flex-1 space-y-4 overflow-y-auto py-3 ${collapsed ? 'px-2' : 'px-3'}`}
      >
        {NAV_GROUPS.map((g) => (
          <div key={g.title}>
            {!collapsed && (
              <p className="mb-1.5 px-2.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {g.title}
              </p>
            )}
            <div className="space-y-0.5">
              {g.items
                .filter((i) => i.id !== 'admin' || isAdmin)
                .map((it) => {
                  const active = screen === it.id;
                  const showUnread = it.id === 'notifications' && unreadCount > 0;
                  return (
                    <button
                      key={it.id}
                      type="button"
                      onClick={() => onNavigate(it.id)}
                      title={it.label}
                      aria-label={it.label}
                      className={`relative flex min-h-[42px] w-full items-center rounded-xl text-xs font-medium whitespace-nowrap transition ${
                        collapsed ? 'justify-center px-0' : 'justify-between px-2.5'
                      } ${
                        active
                          ? 'bg-blue-600/12 font-semibold text-blue-700 dark:bg-[#39FF88]/14 dark:text-[#39FF88]'
                          : 'text-slate-700 hover:bg-slate-900/5 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/8 dark:hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <it.icon className="h-4 w-4 shrink-0" />
                        {!collapsed && <span className="truncate">{it.label}</span>}
                      </span>
                      {showUnread && !collapsed && (
                        <span className="font-mono text-[11px] font-bold tabular-nums text-rose-600 dark:text-rose-400">
                          {unreadCount}
                        </span>
                      )}
                      {showUnread && collapsed && (
                        <span className="absolute top-1.5 right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 font-mono text-[9px] font-bold text-white">
                          {unreadCount}
                        </span>
                      )}
                    </button>
                  );
                })}
            </div>
          </div>
        ))}
      </nav>

      {/* Account / Sign In Footer */}
      <div className={`border-t border-slate-900/8 pt-3 pb-3 dark:border-white/8 ${collapsed ? 'px-2' : 'px-3'}`}>
        {user ? (
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            title={user.displayName || 'Account & Settings'}
            aria-label="Account and settings"
            className={`glass-control flex min-h-[44px] w-full items-center rounded-xl text-left text-xs font-semibold transition ${
              collapsed ? 'justify-center px-0' : 'gap-2.5 px-2.5 py-1.5'
            }`}
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-600 font-display text-xs font-bold text-white dark:bg-[#39FF88] dark:text-[#070E1A]">
              {(user.displayName || user.email || 'U')[0].toUpperCase()}
            </span>
            {!collapsed && (
              <span className="min-w-0 flex-1">
                <span className="block truncate text-slate-900 dark:text-white">
                  {user.displayName || 'Scorer'}
                </span>
                <span className="block truncate text-[11px] font-normal text-slate-500 dark:text-slate-400">
                  Account &amp; Settings
                </span>
              </span>
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate('login')}
            title="Sign In"
            aria-label="Sign In"
            className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-xs font-bold text-white whitespace-nowrap transition hover:bg-blue-700 dark:bg-[#39FF88] dark:text-[#070E1A] dark:hover:bg-[#2ee578] ${
              collapsed ? 'px-0' : 'px-3'
            }`}
          >
            <LogIn className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Sign In</span>}
          </button>
        )}
      </div>
    </div>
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

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [promoModalOpen, setPromoModalOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('cric-arena-sidebar-collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  useEffect(() => {
    try {
      localStorage.setItem('cric-arena-sidebar-collapsed', String(sidebarCollapsed));
    } catch {
      // ignore storage errors
    }
  }, [sidebarCollapsed]);

  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileDrawerOpen(false);
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [mobileDrawerOpen]);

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

  // Standalone full-bleed auth screen
  if (screen === 'login') {
    return (
      <div className="relative min-h-screen w-full overflow-x-clip text-[#0B1324] dark:text-[#F8FAFC]">
        <div className="ca-ambient-mesh" aria-hidden="true" />
        {renderScreen()}
        <SpotlightSearch />
        <StickerToastOverlay activeSticker={activeSticker} lowEnd={settings.lowEndMode} />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </div>
    );
  }

  const toggleTheme = () =>
    updateSettings({ themePreference: resolvedTheme === 'dark' ? 'light' : 'dark' });

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-clip text-[#0B1324] dark:text-[#F8FAFC]">
      <div className="ca-ambient-mesh" aria-hidden="true" />

      {/* Minimal Top Bar: Drawer Toggle + Bold Cric_arena Only */}
      <header className="glass-topbar sticky top-0 z-30 w-full">
        <div className="flex h-14 w-full items-center gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="glass-control hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-700 transition hover:text-slate-900 lg:inline-flex dark:text-slate-200 dark:hover:text-white"
            aria-label={sidebarCollapsed ? 'Expand navigation drawer' : 'Collapse navigation drawer'}
            title={sidebarCollapsed ? 'Expand menu' : 'Collapse menu'}
          >
            {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileDrawerOpen((o) => !o)}
            className="glass-control inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-700 transition hover:text-slate-900 lg:hidden dark:text-slate-200 dark:hover:text-white"
            aria-label="Open navigation drawer"
            aria-expanded={mobileDrawerOpen}
          >
            <Menu className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileDrawerOpen(false);
              navigate('landing');
            }}
            className="font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 sm:text-xl dark:text-white"
          >
            Cric_arena
          </button>
        </div>
      </header>

      {/* Body Row: Persistent Collapsible Desktop Left Drawer + Full-Width Fluid Main Area */}
      <div className="flex w-full flex-1">
        <aside
          aria-label="Sidebar navigation"
          className={`glass-sidebar hidden shrink-0 sticky top-14 h-[calc(100vh-3.5rem)] pb-14 transition-[width] duration-200 lg:flex lg:flex-col ${
            sidebarCollapsed ? 'w-[72px]' : 'w-64'
          }`}
        >
          <DrawerContent
            collapsed={sidebarCollapsed}
            screen={screen}
            isAdmin={isAdmin}
            user={user}
            unreadCount={unreadCount}
            resolvedTheme={resolvedTheme}
            onToggleTheme={toggleTheme}
            onOpenSearch={() => setSpotlightOpen(true)}
            onOpenPromo={() => setPromoModalOpen(true)}
            onNavigate={(id) => navigate(id)}
          />
        </aside>

        <main
          className={
            screen === 'landing'
              ? 'w-full min-w-0 flex-1 pb-16'
              : 'w-full min-w-0 flex-1 px-4 pt-4 pb-24 sm:px-6 lg:px-8'
          }
        >
          {/* Global Sub-Header Back Bar (shown on all sub-screens except Landing) */}
          {screen !== 'landing' && (
            <div className="mb-5 flex items-center justify-between gap-4 border-b border-slate-900/8 pb-3 dark:border-white/8">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileDrawerOpen(false);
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
          )}

          {renderScreen()}
        </main>
      </div>

      {/* Persistent Frosted Glass Bottom Navigation Tabs (Desktop & Mobile) */}
      <BottomTabBar screen={screen} navigate={navigate} />

      {/* Mobile & Tablet Left Slide-Over Drawer */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-start bg-slate-950/45 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <aside
            aria-label="Mobile navigation drawer"
            className="glass-modal flex h-full w-72 max-w-[85vw] flex-col pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-14 items-center justify-between border-b border-slate-900/10 px-4 dark:border-white/10">
              <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                Cric_arena
              </span>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/10"
                aria-label="Close navigation drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-hidden">
              <DrawerContent
                collapsed={false}
                screen={screen}
                isAdmin={isAdmin}
                user={user}
                unreadCount={unreadCount}
                resolvedTheme={resolvedTheme}
                onToggleTheme={toggleTheme}
                onOpenSearch={() => {
                  setMobileDrawerOpen(false);
                  setSpotlightOpen(true);
                }}
                onOpenPromo={() => {
                  setMobileDrawerOpen(false);
                  setPromoModalOpen(true);
                }}
                onNavigate={(id) => {
                  setMobileDrawerOpen(false);
                  navigate(id);
                }}
              />
            </div>
          </aside>
        </div>
      )}

      {promoModalOpen && <PromoVideoModal onClose={() => setPromoModalOpen(false)} />}

      <SpotlightSearch />
      <StickerToastOverlay activeSticker={activeSticker} lowEnd={settings.lowEndMode} />
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

function PromoVideoModal({ onClose }: { onClose: () => void }) {
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const handleDownload = async () => {
    setDownloadError('');
    setDownloading(true);
    try {
      const response = await fetch('/cric-arena-promo-4k.mp4');
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = 'cric-arena-promo-4k.mp4';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
    } catch {
      setDownloadError('Could not save automatically. Use the video player menu or Save Video link below.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Cric-Arena 4K Promotional Video"
        className="glass-modal w-full max-w-4xl overflow-hidden rounded-3xl p-4 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 sm:text-xl dark:text-white">
              Cric-Arena 4K Promotional Video
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              3840 × 2160 UHD · 30 seconds · 30 fps · H.264 / AAC
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close video player"
            className="glass-control flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <video
          controls
          playsInline
          preload="metadata"
          src="/cric-arena-promo-4k.mp4"
          className="aspect-video w-full rounded-2xl bg-[#070E1A]"
        />

        {downloadError && (
          <p className="mt-3 text-xs font-medium text-amber-600 dark:text-amber-400">
            {downloadError}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <a
            href="/cric-arena-promo-4k.mp4?download=1"
            download="cric-arena-promo-4k.mp4"
            className="text-xs font-semibold text-blue-600 hover:underline dark:text-[#38BDF8]"
          >
            Save MP4 via direct file link
          </a>
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white whitespace-nowrap transition hover:bg-blue-700 disabled:opacity-60 dark:bg-[#39FF88] dark:text-[#070E1A] dark:hover:bg-[#2ee578]"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>{downloading ? 'Preparing MP4...' : 'Download 4K MP4 (16 MB)'}</span>
          </button>
        </div>
      </div>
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
