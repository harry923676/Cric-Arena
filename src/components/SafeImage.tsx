import { useState } from 'react';
import { Trophy } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  fallbackClassName?: string;
}

export function SafeImage({
  src,
  alt,
  className = 'h-full w-full object-cover',
  fallbackTitle,
  fallbackClassName = '',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-[#0F1A2E] via-[#13294B] to-[#0B3B3A] p-4 text-center text-white ${fallbackClassName || className}`}
      >
        <div className="space-y-1">
          <Trophy className="mx-auto h-6 w-6 text-[#39FF88]/80" />
          {fallbackTitle && <p className="text-xs font-medium text-white/80">{fallbackTitle}</p>}
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
}
