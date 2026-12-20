import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BrandLogo } from './BrandLogo.tsx';
import { EASE_OUT_EXPO } from './MotionPrimitives.tsx';

interface BotanicalLeafCornerProps {
  className?: string;
  flipX?: boolean;
  flipY?: boolean;
}

/**
 * Minimal decorative botanical leaf line-art (inline SVG, zero external URLs).
 */
export const BotanicalLeafCorner: React.FC<BotanicalLeafCornerProps> = ({
  className = 'w-44 h-44 text-[#66845B]/18',
  flipX = false,
  flipY = false,
}) => {
  const flipClass = `${flipX ? '-scale-x-100' : ''} ${flipY ? '-scale-y-100' : ''}`.trim();

  return (
    <svg
      viewBox="0 0 200 200"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${flipClass} ${className}`}
    >
      <path
        d="M16 184C36 128 84 68 168 24"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        d="M52 132C28 118 22 92 38 72C60 80 72 104 52 132Z"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path
        d="M84 96C64 78 66 50 86 36C106 52 108 78 84 96Z"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path
        d="M122 62C108 42 116 20 138 14C152 32 146 54 122 62Z"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path
        d="M72 112C100 108 124 122 130 144C106 148 84 136 72 112Z"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path
        d="M108 76C134 72 158 84 166 104C142 108 120 98 108 76Z"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path
        d="M42 154C68 152 88 164 92 182C70 184 50 174 42 154Z"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
    </svg>
  );
};

interface GoldHairlineDividerProps {
  className?: string;
  align?: 'left' | 'center';
  tone?: 'gold' | 'wood';
}

export const GoldHairlineDivider: React.FC<GoldHairlineDividerProps> = ({
  className = '',
  align = 'left',
  tone = 'gold',
}) => {
  const lineColor = tone === 'wood' ? 'bg-[#79563B]/35' : 'bg-[#C5A46D]/60';
  const diamondColor = tone === 'wood' ? 'bg-[#79563B]' : 'bg-[#C5A46D]';

  if (align === 'center') {
    return (
      <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
        <span className={`h-px w-12 ${lineColor}`} />
        <span className={`h-1.5 w-1.5 rotate-45 ${diamondColor}`} />
        <span className={`h-px w-12 ${lineColor}`} />
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2.5 ${className}`} aria-hidden="true">
      <span className={`h-1.5 w-1.5 rotate-45 ${diamondColor}`} />
      <span className={`h-px w-14 ${lineColor}`} />
    </div>
  );
};

interface BrandSplashScreenProps {
  visible: boolean;
  logoUrl?: string;
  name: string;
  tagline?: string;
}

export const BrandSplashScreen: React.FC<BrandSplashScreenProps> = ({
  visible,
  logoUrl,
  name,
  tagline = 'Rumah Makan Sunda',
}) => {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="brand-splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.48, ease: EASE_OUT_EXPO } }}
          className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-deep-weave text-[#FFFDF6] px-6 no-print overflow-hidden"
          role="status"
          aria-live="polite"
          aria-label={`Memuat ${name}`}
        >
          <BotanicalLeafCorner className="absolute -top-8 -right-8 w-56 h-56 text-[#C5A46D]/15" flipX />
          <BotanicalLeafCorner className="absolute -bottom-8 -left-8 w-56 h-56 text-[#66845B]/20" flipY />

          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
            className="relative flex flex-col items-center text-center"
          >
            <div className="relative flex items-center justify-center p-3">
              <motion.span
                aria-hidden="true"
                animate={{ rotate: 360 }}
                transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-0 rounded-full border border-dashed border-[#C5A46D]/60"
              />
              <span
                aria-hidden="true"
                className="absolute inset-1.5 rounded-full border border-[#C5A46D]/25"
              />
              <BrandLogo
                src={logoUrl}
                alt={name}
                size="xl"
                className="relative z-10 border-2 border-[#C5A46D]/70 shadow-xl"
              />
            </div>

            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1, ease: EASE_OUT_EXPO }}
              className="mt-6 text-xs tracking-[0.22em] uppercase text-[#C5A46D]"
            >
              {tagline}
            </motion.p>
            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.16, ease: EASE_OUT_EXPO }}
              className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#FFFDF6]"
            >
              {name}
            </motion.h1>

            <div className="mt-6 h-[2px] w-40 overflow-hidden rounded-full bg-[#FFFDF6]/15">
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: '0%' }}
                transition={{ duration: 0.85, ease: EASE_OUT_EXPO }}
                className="h-full w-full bg-[#C5A46D]"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
