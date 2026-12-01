import { useEffect, useState } from 'react';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  fallbackSubtitle?: string;
  compact?: boolean;
}

export function SafeImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackTitle = 'LA VIÑA DULCE',
  fallbackSubtitle = 'Fotografía real disponible próximamente',
  compact = false,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div className="w-full h-full bg-[#EFE6DC] flex flex-col items-center justify-center p-6 text-center select-none">
        <div className="w-full h-full border border-[#C5A059]/35 rounded-xl flex flex-col items-center justify-center p-4">
          {!compact && <span className="w-12 h-px bg-[#C5A059]/60 mb-4" />}
          <p
            className={`font-serif text-[#2B2623] tracking-wide ${
              compact ? 'text-sm' : 'text-xl md:text-2xl'
            }`}
          >
            {fallbackTitle}
          </p>
          {!compact && (
            <p className="mt-2 text-xs text-[#6B625D] max-w-[22ch] leading-relaxed">
              {fallbackSubtitle}
            </p>
          )}
          {!compact && <span className="w-12 h-px bg-[#C5A059]/60 mt-4" />}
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
    />
  );
}
