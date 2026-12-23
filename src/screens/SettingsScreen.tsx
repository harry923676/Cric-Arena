import { Monitor, Moon, Sun, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { clearOfflineStorage } from '../lib/offlineQueue';
import { PWAInstallButton } from '../components/PWAInstallButton';
import type { ThemePreference } from '../types';

export function SettingsScreen() {
  const {
    user,
    settings,
    updateSettings,
    signOut,
    refreshPendingSync,
    pendingSyncCount,
    showToast,
    hideSampleData,
    setHideSampleData,
  } = useApp();

  const handleClearCache = async () => {
    await clearOfflineStorage();
    await refreshPendingSync();
    showToast('Offline scoring cache cleared.', 'info');
  };

  return (
    <div className="w-full space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold sm:text-3xl">Settings</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Customize appearance, celebration sound effects, haptics, accessibility, and offline storage.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <div className="space-y-6">
          {/* Theme Mode */}
          <div className="glass-panel rounded-[22px] p-6">
        <h2 className="font-display text-base font-bold">Appearance</h2>
        <p className="mt-1 text-xs text-slate-500">
          Default follows your operating system automatically.
        </p>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {(
            [
              { id: 'system', label: 'System', icon: Monitor },
              { id: 'light', label: 'Light', icon: Sun },
              { id: 'dark', label: 'Dark', icon: Moon },
            ] as Array<{ id: ThemePreference; label: string; icon: typeof Monitor }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => updateSettings({ themePreference: t.id })}
              className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-semibold transition ${
                settings.themePreference === t.id
                  ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-[#39FF88] dark:bg-[#39FF88]/10 dark:text-[#39FF88]'
                  : 'border-slate-200 dark:border-white/10'
              }`}
            >
              <t.icon className="h-4 w-4" />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Celebrations & Accessibility */}
      <div className="space-y-4 glass-panel rounded-[22px] p-6">
        <h2 className="font-display text-base font-bold">Audio, Haptics & Motion</h2>

        {[
          { key: 'soundEnabled' as const, label: 'Sound effects (Web Audio)', desc: 'Play synthesized willow cracks, chimes, and wicket rattles' },
          { key: 'hapticsEnabled' as const, label: 'Vibration feedback', desc: 'Tactile pulse on boundaries and wickets on mobile devices' },
          { key: 'reducedMotion' as const, label: 'Reduce motion', desc: 'Minimize transitions and sticker movement for accessibility' },
          { key: 'lowEndMode' as const, label: 'Low-end / low-bandwidth mode', desc: 'Swap animated stickers for crisp static badges to preserve battery' },
        ].map((item) => (
          <div key={item.key} className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4 first:border-t-0 first:pt-0 dark:border-white/5">
            <div>
              <p className="text-sm font-semibold">{item.label}</p>
              <p className="text-xs text-slate-500">{item.desc}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings[item.key]}
              onClick={() => updateSettings({ [item.key]: !settings[item.key] })}
              className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                settings[item.key] ? 'bg-blue-600 dark:bg-[#39FF88]' : 'bg-slate-300 dark:bg-white/15'
              }`}
            >
              <span
                className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white transition-transform ${
                  settings[item.key] ? 'translate-x-5' : ''
                }`}
              />
            </button>
          </div>
        ))}

        <div className="border-t border-slate-100 pt-4 dark:border-white/5">
          <div className="flex items-center justify-between text-xs font-medium">
            <span>SFX Volume</span>
            <span className="font-mono tabular-nums">{Math.round(settings.sfxVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.sfxVolume}
            onChange={(e) => updateSettings({ sfxVolume: Number(e.target.value) })}
            className="mt-2 w-full accent-blue-600 dark:accent-[#39FF88]"
          />
        </div>
      </div>
        </div>

        <div className="space-y-6">
          {/* Data Visibility */}
          <div className="flex items-center justify-between gap-4 glass-panel rounded-[22px] p-6">
        <div>
          <h2 className="font-display text-base font-bold">Hide Sample Showcase Data</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Keep demo fixtures and teams hidden so only real tournaments like DCPL-2026 Season-4 appear.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={hideSampleData}
          onClick={() => setHideSampleData(!hideSampleData)}
          className={`relative h-7 w-12 shrink-0 rounded-full transition ${
            hideSampleData ? 'bg-blue-600 dark:bg-[#39FF88]' : 'bg-slate-300 dark:bg-white/15'
          }`}
        >
          <span
            className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white transition-transform ${
              hideSampleData ? 'translate-x-5' : ''
            }`}
          />
        </button>
      </div>

      {/* Offline & App */}
      <div className="flex flex-wrap items-center justify-between gap-4 glass-panel rounded-[22px] p-6">
        <div>
          <h2 className="font-display text-base font-bold">Offline Storage & App</h2>
          <p className="mt-1 text-xs text-slate-500">
            Queued offline deliveries: <strong className="font-mono tabular-nums">{pendingSyncCount}</strong>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PWAInstallButton />
          <button
            type="button"
            onClick={handleClearCache}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-rose-600 dark:border-white/15 dark:text-slate-300"
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear Cache
          </button>
        </div>
      </div>

      {user && (
        <div className="flex items-center justify-between glass-panel rounded-[22px] p-6">
          <div>
            <p className="text-sm font-semibold">{user.displayName}</p>
            <p className="text-xs text-slate-500">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="rounded-xl border border-rose-200 px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-500/30 dark:hover:bg-rose-500/10"
          >
            Sign Out
          </button>
        </div>
      )}
        </div>
      </div>
    </div>
  );
}
