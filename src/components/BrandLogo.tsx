import React, { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { BRAND_LOGO_URL } from '../constants.ts';
import { isSafeImageUrl } from '../utils/format.ts';

interface BrandLogoProps {
  src?: string;
  alt?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-8 h-8',
  sm: 'w-10 h-10',
  md: 'w-12 h-12',
  lg: 'w-20 h-20',
  xl: 'w-28 h-28',
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  src,
  alt = 'Logo Kedai Wulan Merindu',
  size = 'sm',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);
  const resolved = !failed && src && isSafeImageUrl(src) ? src : BRAND_LOGO_URL;

  return (
    <img
      src={resolved}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => {
        if (!failed) setFailed(true);
      }}
      className={`${SIZE_MAP[size]} rounded-full object-contain bg-[#FFFDF6] border border-[#C5A46D]/55 shrink-0 ${className}`}
    />
  );
};

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  loading?: 'lazy' | 'eager';
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackLabel,
  loading = 'lazy',
}) => {
  const [failed, setFailed] = useState(false);
  const valid = Boolean(src && src.trim() && isSafeImageUrl(src) && !failed);

  if (!valid) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EFE5D3] text-[#5A5C50] select-none ${className}`}
        aria-label={alt}
      >
        <UtensilsCrossed className="w-7 h-7 text-[#79563B]/55" aria-hidden="true" />
        {fallbackLabel && (
          <span className="mt-2 px-3 text-center font-display text-xs text-[#5A5C50] line-clamp-2">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={loading}
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
