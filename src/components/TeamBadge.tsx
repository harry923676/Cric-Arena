import { useState } from 'react';
import { Trophy } from 'lucide-react';
import type { TeamDoc, TournamentDoc } from '../types';

export const DCPL_TOURNAMENT_LOGO_URL = '/assets/logos/dcpl-2026.png';

export const DCPL_TEAM_LOGOS: Record<string, string> = {
  'dcpl26-team-kusha': '/assets/logos/kusha.png',
  'dcpl26-team-astra': '/assets/logos/astra.png',
  'dcpl26-team-akash': '/assets/logos/akash.png',
  'dcpl26-team-vishnu': '/assets/logos/vishnu.png',
  'dcpl26-team-star': '/assets/logos/star.png',
  'dcpl26-team-rudram': '/assets/logos/rudram.png',
};

export const DCPL_TEAM_LOGOS_BY_KEY: Record<string, string> = {
  kusha: '/assets/logos/kusha.png',
  astra: '/assets/logos/astra.png',
  akash: '/assets/logos/akash.png',
  vishnu: '/assets/logos/vishnu.png',
  star: '/assets/logos/star.png',
  rudram: '/assets/logos/rudram.png',
};

export const AVAILABLE_BANNER_LOGOS = [
  { label: 'KUSHA Crest', url: '/assets/logos/kusha.png' },
  { label: 'ASTRA Crest', url: '/assets/logos/astra.png' },
  { label: 'AKASH Crest', url: '/assets/logos/akash.png' },
  { label: 'VISHNU Crest', url: '/assets/logos/vishnu.png' },
  { label: 'STAR Crest', url: '/assets/logos/star.png' },
  { label: 'RUDRAM Crest', url: '/assets/logos/rudram.png' },
  { label: 'DCPL-2026 Emblem', url: '/assets/logos/dcpl-2026.png' },
];

export function resolveTeamLogoUrl(
  team?: Pick<TeamDoc, 'id' | 'shortCode' | 'name' | 'logoDataUrl'> | null,
  fallbackId?: string,
  fallbackShort?: string
): string | undefined {
  if (team?.logoDataUrl) return team.logoDataUrl;
  const id = team?.id || fallbackId || '';
  if (id && DCPL_TEAM_LOGOS[id]) return DCPL_TEAM_LOGOS[id];
  const key = (team?.shortCode || team?.name || fallbackShort || '').trim().toLowerCase();
  if (key && DCPL_TEAM_LOGOS_BY_KEY[key]) return DCPL_TEAM_LOGOS_BY_KEY[key];
  return undefined;
}

export function resolveTournamentLogoUrl(
  tournament?: Pick<TournamentDoc, 'id' | 'name' | 'logoDataUrl'> | null
): string | undefined {
  if (tournament?.logoDataUrl) return tournament.logoDataUrl;
  if (tournament?.id === 'dcpl26-tour') return DCPL_TOURNAMENT_LOGO_URL;
  if (tournament?.name?.toLowerCase().includes('dcpl-2026')) return DCPL_TOURNAMENT_LOGO_URL;
  return undefined;
}

const SIZE_MAP = {
  xs: { box: 'h-6 w-6 rounded-lg', text: 'text-[9px]' },
  sm: { box: 'h-8 w-8 rounded-xl', text: 'text-[10px]' },
  md: { box: 'h-10 w-10 rounded-xl', text: 'text-xs' },
  lg: { box: 'h-12 w-12 rounded-2xl', text: 'text-sm' },
  xl: { box: 'h-16 w-16 rounded-2xl', text: 'text-base' },
} as const;

export function TeamBadge({
  team,
  teamId,
  name,
  shortCode,
  primaryColor,
  size = 'sm',
  className = '',
}: {
  team?: TeamDoc | null;
  teamId?: string;
  name?: string;
  shortCode?: string;
  primaryColor?: string;
  size?: keyof typeof SIZE_MAP;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = resolveTeamLogoUrl(team, teamId, shortCode || name);
  const dims = SIZE_MAP[size];
  const label = (team?.shortCode || shortCode || team?.name || name || 'TM').slice(0, 3).toUpperCase();
  const alt = `${team?.name || name || shortCode || 'Team'} logo`;
  const bg = team?.primaryColor || primaryColor || '#1E3A8A';

  if (src && failedSrc !== src) {
    return (
      <span
        className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-slate-900/5 ring-1 ring-slate-900/10 dark:bg-white/6 dark:ring-white/15 ${dims.box} ${className}`}
      >
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailedSrc(src)}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center font-display font-bold text-white shadow-sm ${dims.box} ${dims.text} ${className}`}
      style={{ backgroundColor: bg }}
      title={alt}
    >
      {label}
    </span>
  );
}

export function TournamentBadge({
  tournament,
  size = 'lg',
  className = '',
}: {
  tournament?: Pick<TournamentDoc, 'id' | 'name' | 'logoDataUrl'> | null;
  size?: keyof typeof SIZE_MAP;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = resolveTournamentLogoUrl(tournament);
  const dims = SIZE_MAP[size];

  if (src && failedSrc !== src) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden bg-white/95 p-0.5 ring-1 ring-slate-900/10 dark:bg-white/95 dark:ring-white/15 ${dims.box} ${className}`}
      >
        <img
          src={src}
          alt={`${tournament?.name || 'Tournament'} logo`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailedSrc(src)}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center bg-amber-500/15 text-amber-600 dark:text-amber-400 ${dims.box} ${className}`}
    >
      <Trophy className="h-5 w-5" />
    </span>
  );
}
