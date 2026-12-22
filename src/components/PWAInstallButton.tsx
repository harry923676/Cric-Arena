import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({ className = '', label = 'Install App' }: { className?: string; label?: string }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          className ||
          'inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 dark:bg-[#39FF88] dark:text-[#070E1A] dark:hover:bg-[#2ee578]'
        }
      >
        {isIOS ? <Smartphone className="h-4 w-4" /> : <Download className="h-4 w-4" />}
        <span>{isIOS ? 'Install on iOS' : label}</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-[#0F1A2E]">
            <div className="flex items-start justify-between gap-4">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Install Cric-Arena
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/10"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
              {isIOS ? (
                <>
                  <p>1. Tap the Share button in Safari.</p>
                  <p>2. Select Add to Home Screen.</p>
                  <p>3. Launch Cric-Arena offline-ready from your home screen.</p>
                </>
              ) : (
                <>
                  <p>1. Open your browser menu (⋮ or address bar icon).</p>
                  <p>2. Choose Install Cric-Arena or Add to Home Screen.</p>
                  <p>3. Use offline scoring and instant live scoreboards anytime.</p>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white dark:bg-blue-600"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
