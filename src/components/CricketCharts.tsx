import React from 'react';
import type { ComputedInnings } from '../types';

export interface WagonZoneOption {
  id: string;
  label: string;
  angle: number;
}

export const WAGON_ZONES: WagonZoneOption[] = [
  { id: 'straight', label: 'Straight', angle: 270 },
  { id: 'long_on', label: 'Long On', angle: 315 },
  { id: 'mid_wicket', label: 'Mid-Wicket', angle: 350 },
  { id: 'square_leg', label: 'Square Leg', angle: 18 },
  { id: 'fine_leg', label: 'Fine Leg', angle: 55 },
  { id: 'behind', label: 'Behind', angle: 90 },
  { id: 'third_man', label: 'Third Man', angle: 132 },
  { id: 'point', label: 'Point', angle: 175 },
  { id: 'cover', label: 'Cover', angle: 215 },
];

export function getShotZoneLabel(angle: number): string {
  const norm = ((angle % 360) + 360) % 360;
  if (norm >= 248 && norm < 292) return 'Straight';
  if (norm >= 292 && norm < 332) return 'Long On';
  if (norm >= 332 || norm < 10) return 'Mid-Wicket';
  if (norm >= 10 && norm < 38) return 'Square Leg';
  if (norm >= 38 && norm < 72) return 'Fine Leg';
  if (norm >= 72 && norm < 108) return 'Behind';
  if (norm >= 108 && norm < 152) return 'Third Man';
  if (norm >= 152 && norm < 195) return 'Point';
  return 'Cover / Extra Cover';
}

export function WagonWheelSvg({
  shots,
  size = 280,
  interactive = false,
  selectedAngle,
  selectedDistance,
  onSelect,
}: {
  shots: ComputedInnings['shots'];
  size?: number;
  interactive?: boolean;
  selectedAngle?: number | null;
  selectedDistance?: number | null;
  onSelect?: (angle: number, distance: number) => void;
}) {
  const c = size / 2;
  const maxR = c - 14;

  const handleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!interactive || !onSelect) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = rect.width > 0 ? size / rect.width : 1;
    const scaleY = rect.height > 0 ? size / rect.height : 1;
    const x = (e.clientX - rect.left) * scaleX - c;
    const y = (e.clientY - rect.top) * scaleY - c;
    const dist = Math.max(15, Math.min(100, Math.round((Math.hypot(x, y) / maxR) * 100)));
    const deg = Math.round(((Math.atan2(y, x) * 180) / Math.PI + 360) % 360);
    onSelect(deg, dist);
  };

  const selectedRayDist =
    typeof selectedDistance === 'number'
      ? Math.max(0.2, Math.min(1, selectedDistance / 100))
      : 0.85;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      onClick={handleClick}
      className={`mx-auto select-none touch-manipulation ${interactive ? 'cursor-crosshair' : ''}`}
      role="img"
      aria-label="Cricket Wagon Wheel shot chart"
    >
      <circle cx={c} cy={c} r={maxR} className="fill-emerald-950/90 stroke-emerald-400/50" strokeWidth="2" />
      <circle cx={c} cy={c} r={maxR * 0.56} className="fill-none stroke-white/30" strokeWidth="1.5" strokeDasharray="5 5" />

      {interactive &&
        [0, 45, 90, 135, 180, 225, 270, 315].map((ang) => {
          const rad = (ang * Math.PI) / 180;
          return (
            <line
              key={ang}
              x1={c}
              y1={c}
              x2={c + Math.cos(rad) * maxR}
              y2={c + Math.sin(rad) * maxR}
              stroke="rgba(255,255,255,0.14)"
              strokeWidth="1"
              strokeDasharray="3 4"
            />
          );
        })}

      <rect x={c - 5} y={c - 16} width="10" height="32" rx="2" className="fill-amber-200/80" />

      {/* Field labels */}
      <text x={c} y={14} textAnchor="middle" className="fill-white/70 text-[9px] font-medium">Straight</text>
      <text x={c} y={size - 6} textAnchor="middle" className="fill-white/70 text-[9px] font-medium">Behind</text>
      <text x={18} y={c + 3} textAnchor="start" className="fill-white/70 text-[9px] font-medium">Off</text>
      <text x={size - 18} y={c + 3} textAnchor="end" className="fill-white/70 text-[9px] font-medium">Leg</text>

      {shots.map((sh, idx) => {
        const rad = (sh.angle * Math.PI) / 180;
        const r = (sh.distance / 100) * maxR;
        const x2 = c + Math.cos(rad) * r;
        const y2 = c + Math.sin(rad) * r;
        const color = sh.isWicket
          ? '#E11D48'
          : sh.runs === 6
          ? '#39FF88'
          : sh.runs === 4
          ? '#38BDF8'
          : '#F8FAFC';
        return (
          <g key={idx}>
            <line x1={c} y1={c} x2={x2} y2={y2} stroke={color} strokeWidth={sh.runs >= 4 ? 2.6 : 1.5} strokeOpacity="0.85" />
            <circle cx={x2} cy={y2} r={sh.runs >= 4 || sh.isWicket ? 3.8 : 2.5} fill={color} />
          </g>
        );
      })}

      {typeof selectedAngle === 'number' && (() => {
        const rad = (selectedAngle * Math.PI) / 180;
        const x2 = c + Math.cos(rad) * (maxR * selectedRayDist);
        const y2 = c + Math.sin(rad) * (maxR * selectedRayDist);
        return (
          <g>
            <line
              x1={c}
              y1={c}
              x2={x2}
              y2={y2}
              stroke="#FACC15"
              strokeWidth="3"
              strokeDasharray="4 3"
            />
            <circle cx={x2} cy={y2} r="5.5" fill="#FACC15" stroke="#070E1A" strokeWidth="1.5" />
          </g>
        );
      })()}
    </svg>
  );
}

export function PitchMapSvg({
  points,
  interactive = false,
  selected,
  onSelect,
}: {
  points: ComputedInnings['pitchPoints'];
  interactive?: boolean;
  selected?: { x: number; y: number } | null;
  onSelect?: (x: number, y: number) => void;
}) {
  const handleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!interactive || !onSelect) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    onSelect(Math.max(5, Math.min(95, x)), Math.max(5, Math.min(95, y)));
  };

  return (
    <svg
      viewBox="0 0 100 130"
      onClick={handleClick}
      className={`mx-auto h-64 w-auto select-none rounded-xl border border-emerald-500/20 ${interactive ? 'cursor-crosshair' : ''}`}
      role="img"
      aria-label="Cricket pitch delivery landing map"
    >
      <rect width="100" height="130" fill="#0B2E26" />
      <rect x="20" y="6" width="60" height="118" rx="4" fill="#C9A87C" fillOpacity="0.88" />
      {/* Length zones */}
      <line x1="20" y1="22" x2="80" y2="22" stroke="#FFFFFF" strokeWidth="1" />
      <line x1="20" y1="45" x2="80" y2="45" stroke="#FFFFFF" strokeWidth="0.6" strokeDasharray="2 2" opacity="0.7" />
      <line x1="20" y1="72" x2="80" y2="72" stroke="#FFFFFF" strokeWidth="0.6" strokeDasharray="2 2" opacity="0.7" />
      <line x1="20" y1="108" x2="80" y2="108" stroke="#FFFFFF" strokeWidth="1" />
      {/* Stumps */}
      <rect x="42" y="13" width="16" height="2" fill="#070E1A" />
      <rect x="42" y="114" width="16" height="2" fill="#070E1A" />
      {/* Zone labels */}
      <text x="50" y="34" textAnchor="middle" fill="#070E1A" fontSize="5" fontWeight="600" opacity="0.55">YORKER / FULL</text>
      <text x="50" y="60" textAnchor="middle" fill="#070E1A" fontSize="5" fontWeight="600" opacity="0.55">GOOD LENGTH</text>
      <text x="50" y="90" textAnchor="middle" fill="#070E1A" fontSize="5" fontWeight="600" opacity="0.55">SHORT</text>

      {points.map((pt, idx) => (
        <circle
          key={idx}
          cx={pt.x}
          cy={pt.y * 1.15}
          r={pt.isWicket ? 4.2 : 3}
          fill={pt.isWicket ? '#E11D48' : pt.runs >= 4 ? '#2563EB' : '#10B981'}
          stroke="#FFFFFF"
          strokeWidth="0.8"
          opacity="0.92"
        >
          <title>{`${pt.label} · ${pt.bowler}`}</title>
        </circle>
      ))}

      {selected && (
        <circle cx={selected.x} cy={selected.y * 1.15} r="5" fill="#FACC15" stroke="#070E1A" strokeWidth="1.2" />
      )}
    </svg>
  );
}
