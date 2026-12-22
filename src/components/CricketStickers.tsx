import type { StickerKey } from '../types';

export interface StickerMeta {
  key: StickerKey;
  title: string;
  subtitle: string;
  accent: string;
  bgClass: string;
  unlockRule: string;
}

export const STICKER_CATALOG: StickerMeta[] = [
  { key: 'FOUR', title: 'FOUR', subtitle: 'Boundary tracer', accent: '#38BDF8', bgClass: 'from-blue-600 to-sky-500', unlockRule: 'Score or witness a boundary four' },
  { key: 'SIX', title: 'SIX', subtitle: 'Over the ropes', accent: '#39FF88', bgClass: 'from-emerald-600 to-teal-500', unlockRule: 'Launch a maximum six' },
  { key: 'WICKET', title: 'WICKET', subtitle: 'Timber shattered', accent: '#E11D48', bgClass: 'from-rose-600 to-red-500', unlockRule: 'Record a dismissal in any format' },
  { key: 'DOT_BALL', title: 'DOT BALL', subtitle: 'Pressure builder', accent: '#94A3B8', bgClass: 'from-slate-600 to-slate-500', unlockRule: 'Bowl a clean dot delivery' },
  { key: 'HAT_TRICK', title: 'HAT-TRICK', subtitle: 'Three in a row', accent: '#F59E0B', bgClass: 'from-amber-600 to-rose-600', unlockRule: 'Take three consecutive bowler wickets' },
  { key: 'HALF_CENTURY', title: 'FIFTY', subtitle: 'Raised willow', accent: '#38BDF8', bgClass: 'from-sky-600 to-blue-700', unlockRule: 'Reach 50 runs in an innings' },
  { key: 'CENTURY', title: 'CENTURY', subtitle: 'Golden ton', accent: '#FACC15', bgClass: 'from-amber-500 to-yellow-600', unlockRule: 'Cross 100 runs in an innings' },
  { key: 'MAIDEN_OVER', title: 'MAIDEN', subtitle: 'Zero runs conceded', accent: '#10B981', bgClass: 'from-emerald-700 to-cyan-600', unlockRule: 'Complete a full maiden over' },
  { key: 'FREE_HIT', title: 'FREE HIT', subtitle: 'No-ball bonus', accent: '#38BDF8', bgClass: 'from-indigo-600 to-sky-500', unlockRule: 'Earn a free hit off a no-ball' },
  { key: 'MATCH_WON', title: 'VICTORY', subtitle: 'Trophy lifted', accent: '#FACC15', bgClass: 'from-emerald-600 to-amber-500', unlockRule: 'Complete and seal a match result' },
  { key: 'PLAYER_OF_MATCH', title: 'MVP MEDAL', subtitle: 'Player of the match', accent: '#F59E0B', bgClass: 'from-amber-500 to-orange-600', unlockRule: 'Earn Player of the Match honors' },
  { key: 'SUPER_OVER', title: 'SUPER OVER', subtitle: 'Tie-breaker drama', accent: '#E11D48', bgClass: 'from-blue-700 to-rose-600', unlockRule: 'Launch or finish a super over' },
  { key: 'NEW_RECORD', title: 'NEW RECORD', subtitle: 'Milestone unlocked', accent: '#39FF88', bgClass: 'from-teal-600 to-blue-600', unlockRule: 'Break a personal or league mark' },
];

export function StickerArtwork({
  stickerKey,
  size = 64,
  lowEnd = false,
}: {
  stickerKey: StickerKey;
  size?: number;
  lowEnd?: boolean;
}) {
  const anim = lowEnd ? '' : undefined;
  const s = size;

  switch (stickerKey) {
    case 'FOUR':
      return (
        <svg width={s} height={s} viewBox="0 0 80 80" fill="none" aria-hidden="true">
          <path d="M10 52 C26 42, 46 34, 66 28" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" strokeDasharray="6 6" opacity="0.7" />
          <path d="M8 60 C28 50, 48 42, 66 36" stroke="#39FF88" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
          <g className={lowEnd ? anim : 'animate-ca-ball-trail'}>
            <circle cx="40" cy="40" r="14" fill="#E11D48" stroke="#FFFFFF" strokeWidth="2" />
            <path d="M31 32 L49 48" stroke="#FFFFFF" strokeWidth="2.5" strokeDasharray="3 3" />
          </g>
          <text x="40" y="69" textAnchor="middle" fill="#FFFFFF" fontFamily="Outfit, sans-serif" fontWeight="800" fontSize="14">4</text>
        </svg>
      );
    case 'SIX':
      return (
        <svg width={s} height={s} viewBox="0 0 80 80" fill="none" aria-hidden="true">
          <g className={lowEnd ? '' : 'animate-ca-firework-burst'}>
            <circle cx="24" cy="22" r="10" stroke="#39FF88" strokeWidth="2" strokeDasharray="3 4" />
            <circle cx="58" cy="20" r="9" stroke="#FACC15" strokeWidth="2" strokeDasharray="3 4" />
            <circle cx="40" cy="18" r="12" stroke="#38BDF8" strokeWidth="2" strokeDasharray="4 4" />
          </g>
          <path d="M14 66 Q40 16 66 26" stroke="#39FF88" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="62" cy="27" r="9" fill="#E11D48" stroke="#FFFFFF" strokeWidth="2" />
          <text x="40" y="66" textAnchor="middle" fill="#39FF88" fontFamily="Outfit, sans-serif" fontWeight="800" fontSize="22">6</text>
        </svg>
      );
    case 'WICKET':
      return (
        <svg width={s} height={s} viewBox="0 0 80 80" fill="none" aria-hidden="true">
          <g className={lowEnd ? '' : 'animate-ca-stump-left'}>
            <rect x="26" y="24" width="6" height="44" rx="2" fill="#F8FAFC" />
          </g>
          <rect x="37" y="24" width="6" height="44" rx="2" fill="#E11D48" />
          <g className={lowEnd ? '' : 'animate-ca-stump-right'}>
            <rect x="48" y="24" width="6" height="44" rx="2" fill="#F8FAFC" />
          </g>
          <g className={lowEnd ? '' : 'animate-ca-bail-fly'}>
            <rect x="26" y="18" width="14" height="4" rx="2" fill="#FACC15" />
            <rect x="42" y="18" width="14" height="4" rx="2" fill="#FACC15" />
          </g>
        </svg>
      );
    case 'DOT_BALL':
      return (
        <svg width={s} height={s} viewBox="0 0 80 80" fill="none" aria-hidden="true">
          <ellipse cx="40" cy="62" rx="18" ry="4" fill="#94A3B8" opacity="0.35" />
          <g className={lowEnd ? '' : 'animate-ca-ball-bounce'}>
            <circle cx="40" cy="40" r="16" fill="#334155" stroke="#94A3B8" strokeWidth="2.5" />
            <path d="M30 30 L50 50" stroke="#F8FAFC" strokeWidth="2.2" strokeDasharray="3 3" />
          </g>
        </svg>
      );
    case 'HAT_TRICK':
      return (
        <svg width={s} height={s} viewBox="0 0 80 80" fill="none" aria-hidden="true">
          <rect x="16" y="26" width="8" height="40" rx="2" fill="#FACC15" transform="rotate(-12 16 26)" />
          <rect x="36" y="20" width="8" height="46" rx="2" fill="#E11D48" />
          <rect x="56" y="26" width="8" height="40" rx="2" fill="#FACC15" transform="rotate(12 56 26)" />
          <text x="40" y="74" textAnchor="middle" fill="#FFFFFF" fontFamily="Outfit, sans-serif" fontWeight="800" fontSize="12">3× W</text>
        </svg>
      );
    case 'HALF_CENTURY':
    case 'CENTURY':
      return (
        <svg width={s} height={s} viewBox="0 0 80 80" fill="none" aria-hidden="true">
          {!lowEnd && stickerKey === 'CENTURY' && (
            <g className="animate-ca-confetti">
              <rect x="18" y="8" width="5" height="5" fill="#FACC15" />
              <rect x="44" y="6" width="5" height="5" fill="#39FF88" />
              <rect x="60" y="10" width="5" height="5" fill="#38BDF8" />
            </g>
          )}
          <rect x="35" y="14" width="10" height="36" rx="3" fill={stickerKey === 'CENTURY' ? '#FACC15' : '#F8FAFC'} />
          <rect x="37" y="48" width="6" height="16" rx="2" fill="#0F172A" />
          <text x="40" y="74" textAnchor="middle" fill="#FFFFFF" fontFamily="Outfit, sans-serif" fontWeight="800" fontSize="15">
            {stickerKey === 'CENTURY' ? '100' : '50'}
          </text>
        </svg>
      );
    case 'MAIDEN_OVER':
      return (
        <svg width={s} height={s} viewBox="0 0 80 80" fill="none" aria-hidden="true">
          <circle cx="40" cy="40" r="26" stroke="#39FF88" strokeWidth="4" />
          <circle cx="40" cy="40" r="18" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="5 5" opacity="0.7" />
          <text x="40" y="46" textAnchor="middle" fill="#39FF88" fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="18">0.0</text>
        </svg>
      );
    case 'FREE_HIT':
      return (
        <svg width={s} height={s} viewBox="0 0 80 80" fill="none" aria-hidden="true">
          <path d="M46 10 L22 44 H39 L34 70 L58 34 H41 L46 10 Z" fill="#FACC15" stroke="#FFFFFF" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'MATCH_WON':
      return (
        <svg width={s} height={s} viewBox="0 0 80 80" fill="none" aria-hidden="true">
          <path d="M24 18 H56 V34 C56 45 49 52 40 52 C31 52 24 45 24 34 V18 Z" fill="#FACC15" />
          <path d="M24 24 H14 V30 C14 36 19 39 24 39" stroke="#FACC15" strokeWidth="3.5" fill="none" />
          <path d="M56 24 H66 V30 C66 36 61 39 56 39" stroke="#FACC15" strokeWidth="3.5" fill="none" />
          <rect x="36" y="52" width="8" height="10" fill="#F59E0B" />
          <rect x="26" y="62" width="28" height="6" rx="2" fill="#FFFFFF" />
        </svg>
      );
    case 'PLAYER_OF_MATCH':
      return (
        <svg width={s} height={s} viewBox="0 0 80 80" fill="none" aria-hidden="true">
          <path d="M26 10 L36 32 H44 L54 10" stroke="#38BDF8" strokeWidth="6" strokeLinecap="round" />
          <circle cx="40" cy="48" r="18" fill="#FACC15" stroke="#FFFFFF" strokeWidth="2.5" />
          <path d="M40 37 L43.2 43.8 L50.6 44.6 L45.1 49.6 L46.6 56.9 L40 53.2 L33.4 56.9 L34.9 49.6 L29.4 44.6 L36.8 43.8 Z" fill="#070E1A" />
        </svg>
      );
    case 'SUPER_OVER':
      return (
        <svg width={s} height={s} viewBox="0 0 80 80" fill="none" aria-hidden="true">
          <circle cx="40" cy="40" r="25" stroke="#38BDF8" strokeWidth="4" />
          <path d="M40 22 V40 L52 47" stroke="#39FF88" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="40" cy="40" r="4" fill="#FFFFFF" />
        </svg>
      );
    case 'NEW_RECORD':
    default:
      return (
        <svg width={s} height={s} viewBox="0 0 80 80" fill="none" aria-hidden="true">
          <polygon points="40,12 64,26 64,54 40,68 16,54 16,26" fill="#0F1A2E" stroke="#39FF88" strokeWidth="3.5" />
          <path d="M30 42 L37 49 L52 32" stroke="#39FF88" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}

export function StickerToastOverlay({
  activeSticker,
  lowEnd = false,
}: {
  activeSticker: { key: StickerKey; detail?: string } | null;
  lowEnd?: boolean;
}) {
  if (!activeSticker) return null;
  const meta = STICKER_CATALOG.find((x) => x.key === activeSticker.key);
  if (!meta) return null;

  return (
    <div
      className="pointer-events-none fixed right-4 bottom-24 z-50 lg:right-8 lg:bottom-8"
      role="status"
      aria-live="polite"
    >
      <div
        className={`flex items-center gap-3 rounded-2xl bg-gradient-to-r ${meta.bgClass} px-4 py-3 text-white shadow-2xl ${
          lowEnd ? '' : 'animate-ca-pop-in'
        }`}
      >
        <StickerArtwork stickerKey={meta.key} size={52} lowEnd={lowEnd} />
        <div>
          <p className="font-display text-lg font-extrabold leading-tight tracking-wide">{meta.title}</p>
          <p className="text-xs text-white/90">{activeSticker.detail || meta.subtitle}</p>
        </div>
      </div>
    </div>
  );
}
