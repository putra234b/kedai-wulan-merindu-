import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from 'framer-motion';
import { Check, XCircle } from 'lucide-react';
import { ORDER_STATUS_LABELS, ORDER_STATUS_STEPS } from '../constants.ts';
import { OrderStatus } from '../types.ts';

export const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

interface AnimatedNumberProps {
  value: number;
  formatter?: (val: number) => string;
  duration?: number;
  className?: string;
}

const defaultIntFormatter = (v: number) => String(Math.round(v));

export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  formatter = defaultIntFormatter,
  duration = 0.65,
  className = '',
}) => {
  const prefersReduced = useReducedMotion();
  const safeTarget = Number.isFinite(value) ? value : 0;
  const motionVal = useMotionValue(safeTarget);
  const [display, setDisplay] = useState(() => formatter(safeTarget));
  const hasMounted = useRef(false);

  useEffect(() => {
    if (prefersReduced) {
      motionVal.set(safeTarget);
      setDisplay(formatter(safeTarget));
      return;
    }
    const startVal = hasMounted.current ? motionVal.get() : 0;
    hasMounted.current = true;
    motionVal.set(startVal);
    const controls = animate(motionVal, safeTarget, {
      duration,
      ease: EASE_OUT_EXPO,
      onUpdate: (latest) => setDisplay(formatter(latest)),
      onComplete: () => setDisplay(formatter(safeTarget)),
    });
    return () => controls.stop();
  }, [safeTarget, duration, prefersReduced, motionVal, formatter]);

  return <span className={`tabular-nums ${className}`}>{display}</span>;
};

interface RevealSectionProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

export const RevealSection: React.FC<RevealSectionProps> = ({
  children,
  className = '',
  delay = 0,
  y = 18,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.55, delay, ease: EASE_OUT_EXPO }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface ModalBackdropProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
  labelledBy?: string;
  panelClassName?: string;
}

export const ModalBackdrop: React.FC<ModalBackdropProps> = ({
  open,
  onClose,
  children,
  maxWidthClass = 'max-w-md',
  labelledBy,
  panelClassName = '',
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#10241A]/60 backdrop-blur-[2px] p-3 sm:p-4 no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby={labelledBy}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
            onClick={(e) => e.stopPropagation()}
            className={`my-auto w-full min-w-0 ${maxWidthClass} ${panelClassName}`}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

interface OrderStatusTimelineProps {
  status: OrderStatus;
  compact?: boolean;
}

export const OrderStatusTimeline: React.FC<OrderStatusTimelineProps> = ({
  status,
  compact = false,
}) => {
  if (status === OrderStatus.DIBATALKAN) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-[#9B2C2C]/30 bg-red-50/90 p-4 text-sm text-[#9B2C2C]">
        <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span>Pesanan ini telah dibatalkan.</span>
      </div>
    );
  }

  const currentIdx = Math.max(0, ORDER_STATUS_STEPS.indexOf(status));
  const progressPct =
    ORDER_STATUS_STEPS.length > 1
      ? (currentIdx / (ORDER_STATUS_STEPS.length - 1)) * 100
      : 0;

  return (
    <div className="relative pl-1">
      <div
        aria-hidden="true"
        className="absolute left-[15px] top-3 bottom-3 w-[2px] bg-[#DDD1BC]"
      />
      <motion.div
        aria-hidden="true"
        initial={{ height: 0 }}
        animate={{ height: `calc(${progressPct}% - 24px * ${progressPct / 100})` }}
        transition={{ duration: 0.55, ease: EASE_OUT_EXPO }}
        className="absolute left-[15px] top-3 w-[2px] bg-[#234D35]"
      />
      <ol className={`relative ${compact ? 'space-y-3' : 'space-y-4'}`}>
        {ORDER_STATUS_STEPS.map((st, idx) => {
          const done = currentIdx >= idx;
          const current = currentIdx === idx;
          return (
            <motion.li
              key={st}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.05, ease: EASE_OUT_EXPO }}
              className="flex items-center gap-3.5"
            >
              <motion.span
                animate={{
                  scale: current ? 1.08 : 1,
                }}
                transition={{ duration: 0.25 }}
                className={`relative z-10 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-mono shrink-0 border transition-colors ${
                  done
                    ? current
                      ? 'bg-[#234D35] border-[#C5A46D] text-[#FFFDF6] ring-2 ring-[#C5A46D]/35'
                      : 'bg-[#234D35] border-[#234D35] text-[#FFFDF6]'
                    : 'bg-[#FFFDF6] border-[#DDD1BC] text-[#5A5C50]'
                }`}
              >
                {done ? <Check className="w-3.5 h-3.5" strokeWidth={2.5} /> : idx + 1}
              </motion.span>
              <div className="flex items-center justify-between gap-2 flex-1 min-w-0">
                <span
                  className={`${compact ? 'text-xs sm:text-sm' : 'text-sm'} ${
                    current
                      ? 'font-semibold text-[#183B2B]'
                      : done
                        ? 'font-medium text-[#292A24]'
                        : 'text-[#5A5C50]'
                  }`}
                >
                  {ORDER_STATUS_LABELS[st]}
                </span>
                {current && (
                  <span className="text-[11px] font-medium text-[#79563B] shrink-0">
                    Saat ini
                  </span>
                )}
              </div>
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
};
