import { Volume2, VolumeX } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { STICKER_CATALOG, StickerArtwork } from '../components/CricketStickers';

export function StickersScreen() {
  const { settings, updateSettings, triggerSticker } = useApp();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Sticker & Achievement Vault</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Tap any original cricket sticker to preview its animation, synthesized sound effect, and haptic pulse.
          </p>
        </div>

        <button
          type="button"
          onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
          className="glass-control inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
        >
          {settings.soundEnabled ? <Volume2 className="h-4 w-4 text-emerald-500" /> : <VolumeX className="h-4 w-4 text-slate-400" />}
          <span>{settings.soundEnabled ? 'SFX Enabled' : 'SFX Muted'}</span>
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {STICKER_CATALOG.map((s) => (
          <button
            key={s.key}
            type="button"
            onClick={() => triggerSticker(s.key, s.unlockRule)}
            className={`group flex flex-col items-center rounded-3xl bg-gradient-to-br ${s.bgClass} p-6 text-center text-white transition hover:scale-[1.02] active:scale-[0.98]`}
          >
            <StickerArtwork stickerKey={s.key} size={76} lowEnd={settings.lowEndMode} />
            <p className="mt-3 font-display text-lg font-extrabold tracking-wide">{s.title}</p>
            <p className="text-xs font-medium text-white/90">{s.subtitle}</p>
            <p className="mt-2 text-[11px] text-white/75">{s.unlockRule}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
