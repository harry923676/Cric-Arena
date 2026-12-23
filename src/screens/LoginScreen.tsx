import { useState } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { SCREEN_LABELS, useApp } from '../context/AppContext';
import { ASSETS } from '../lib/assets';
import { SafeImage } from '../components/SafeImage';

export function LoginScreen() {
  const { signIn, user, navigate, goBack, previousScreen, showToast } = useApp();
  const [roleChoice, setRoleChoice] = useState('Scorer');
  const [busy, setBusy] = useState(false);

  const handleGoogle = async () => {
    setBusy(true);
    try {
      await signIn();
      navigate('dashboard');
    } catch {
      showToast('Unable to complete sign-in.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-[#070E1A] lg:block">
        <SafeImage
          src={ASSETS.heroStadium}
          alt="Cricket stadium at night"
          className="h-full w-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070E1A] via-[#070E1A]/40 to-transparent" />
        <div className="absolute inset-x-10 bottom-12 text-white">
          <p className="font-display text-3xl font-extrabold leading-tight">
            One account for live scoring, club management, and match analytics.
          </p>
          <p className="mt-3 text-sm text-slate-300">
            Securely authenticated with Google. Your matches and offline scoring queue sync across every device automatically.
          </p>
        </div>
      </div>

      <div className="flex flex-col justify-center px-6 py-12 sm:px-14">
        <button
          type="button"
          onClick={goBack}
          className="mb-10 inline-flex min-h-[40px] w-fit items-center gap-2 text-sm font-medium whitespace-nowrap text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span>
            {previousScreen && previousScreen !== 'landing'
              ? `Back to ${SCREEN_LABELS[previousScreen]}`
              : 'Back to Cric-Arena'}
          </span>
        </button>

        <div className="glass-panel mx-auto w-full max-w-md rounded-[26px] p-8">
          <p className="font-display text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Sign in to Cric-Arena
          </p>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Select how you plan to use the platform, then continue with your Google account.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-2">
            {['Scorer', 'Player', 'Captain', 'Organizer'].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleChoice(r)}
                className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                  roleChoice === r
                    ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-[#39FF88] dark:bg-[#39FF88]/10 dark:text-[#39FF88]'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          {user ? (
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="mt-6 w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Continue as {user.displayName || user.email}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleGoogle}
              disabled={busy}
              className="mt-6 flex w-full items-center justify-center gap-3 rounded-xl bg-slate-900 py-3.5 text-sm font-semibold text-white transition hover:bg-blue-600 disabled:opacity-60 dark:bg-[#39FF88] dark:text-[#070E1A] dark:hover:bg-[#2be676]"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="currentColor" d="M21.8 10.2H12v3.9h5.6c-.2 1.3-1.5 3.7-5.6 3.7-3.4 0-6.1-2.8-6.1-6.2S8.6 5.4 12 5.4c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.9 2.7 14.7 1.8 12 1.8 6.4 1.8 1.8 6.4 1.8 12S6.4 22.2 12 22.2c5.9 0 9.8-4.1 9.8-9.9 0-.7-.1-1.3-.2-2.1z" />
              </svg>
              <span>{busy ? 'Signing in...' : 'Continue with Google'}</span>
            </button>
          )}

          <div className="mt-6 flex items-start gap-2.5 text-xs text-slate-500 dark:text-slate-400">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
            <span>
              Your email stays strictly isolated in your private account record. Spectators only see public match scorecards and display names.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
