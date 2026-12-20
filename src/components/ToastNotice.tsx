import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Bell, CheckCircle2, X } from 'lucide-react';
import { EASE_OUT_EXPO } from './MotionPrimitives.tsx';

export interface ToastItem {
  id: number;
  message: string;
  detail?: string;
  tone?: 'success' | 'info' | 'warning';
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastNoticeProps {
  toast: ToastItem | null;
  onDismiss: () => void;
  position?: 'bottom-right' | 'top-right';
}

export const ToastNotice: React.FC<ToastNoticeProps> = ({
  toast,
  onDismiss,
  position = 'bottom-right',
}) => {
  const posClass =
    position === 'top-right'
      ? 'top-20 right-4 left-4 sm:left-auto sm:right-6'
      : 'bottom-5 right-4 left-4 sm:left-auto sm:right-6';

  return (
    <div className={`fixed ${posClass} z-[60] pointer-events-none no-print`} aria-live="polite">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: position === 'top-right' ? -14 : 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: position === 'top-right' ? -10 : 12, scale: 0.97 }}
            transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3.5 shadow-xl max-w-sm ml-auto ${
              toast.tone === 'warning'
                ? 'bg-[#FFFDF6] border-[#C5A46D] text-[#292A24]'
                : 'bg-[#183B2B] border-[#C5A46D]/45 text-[#FFFDF6]'
            }`}
          >
            {toast.tone === 'warning' ? (
              <AlertCircle className="w-4 h-4 mt-0.5 text-[#8B5A1B] shrink-0" aria-hidden="true" />
            ) : toast.tone === 'info' ? (
              <Bell className="w-4 h-4 mt-0.5 text-[#C5A46D] shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-4 h-4 mt-0.5 text-[#C5A46D] shrink-0" aria-hidden="true" />
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium leading-snug">{toast.message}</p>
              {toast.detail && (
                <p
                  className={`mt-0.5 text-xs ${
                    toast.tone === 'warning' ? 'text-[#5A5C50]' : 'text-[#F3EBDD]/80'
                  }`}
                >
                  {toast.detail}
                </p>
              )}
              {toast.actionLabel && toast.onAction && (
                <button
                  type="button"
                  onClick={() => {
                    toast.onAction?.();
                    onDismiss();
                  }}
                  className={`mt-2 text-xs font-semibold underline underline-offset-4 ${
                    toast.tone === 'warning'
                      ? 'text-[#234D35] hover:text-[#183B2B]'
                      : 'text-[#C5A46D] hover:text-[#FFFDF6]'
                  }`}
                >
                  {toast.actionLabel}
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={onDismiss}
              className={`p-1 -mr-1 -mt-0.5 rounded-md transition-colors ${
                toast.tone === 'warning'
                  ? 'text-[#5A5C50] hover:bg-[#EFE5D3]'
                  : 'text-[#F3EBDD]/70 hover:text-white hover:bg-white/10'
              }`}
              aria-label="Tutup notifikasi"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
