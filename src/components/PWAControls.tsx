import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, WifiOff, X } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';
import { EASE_OUT_EXPO, ModalBackdrop } from './MotionPrimitives.tsx';

interface PWAInstallButtonProps {
  variant?: 'default' | 'subtle' | 'dark';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'default' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [showBrowserHint, setShowBrowserHint] = useState(false);

  if (isInstalled) return null;

  const baseClass =
    variant === 'dark'
      ? 'inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-[#C5A46D]/45 text-[#FFFDF6] hover:bg-[#FFFDF6]/10 active:scale-[0.98] transition-all whitespace-nowrap shrink-0'
      : variant === 'subtle'
        ? 'inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg border border-[#DDD1BC] text-[#292A24] bg-[#FFFDF6] hover:bg-[#EFE5D3] active:scale-[0.98] transition-all whitespace-nowrap shrink-0'
        : 'inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] active:scale-[0.98] transition-all whitespace-nowrap shrink-0';

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    if (isIOS) {
      setShowIOSGuide(true);
      return;
    }
    setShowBrowserHint(true);
  };

  return (
    <>
      <button type="button" onClick={handleClick} className={baseClass}>
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Install Aplikasi</span>
      </button>

      <ModalBackdrop
        open={showIOSGuide}
        onClose={() => setShowIOSGuide(false)}
        maxWidthClass="max-w-sm"
        labelledBy="ios-install-title"
      >
        <div className="rounded-2xl bg-[#FFFDF6] border border-[#DDD1BC] p-6 shadow-2xl">
          <div className="flex items-start justify-between gap-4">
            <h3 id="ios-install-title" className="font-display text-lg font-semibold text-[#292A24]">
              Pasang di iPhone / iPad
            </h3>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="p-1.5 text-[#5A5C50] hover:text-[#292A24] hover:bg-[#EFE5D3] rounded-lg"
              aria-label="Tutup panduan"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <ol className="mt-4 space-y-2.5 text-sm text-[#5A5C50] list-decimal list-inside leading-relaxed">
            <li>
              Ketuk tombol <strong className="text-[#292A24]">Bagikan (Share)</strong> pada bilah Safari.
            </li>
            <li>
              Gulir ke bawah lalu pilih{' '}
              <strong className="text-[#292A24]">Tambahkan ke Layar Utama</strong>.
            </li>
            <li>
              Ketuk <strong className="text-[#292A24]">Tambah</strong> untuk memasang Kedai Wulan Merindu.
            </li>
          </ol>
          <button
            type="button"
            onClick={() => setShowIOSGuide(false)}
            className="mt-5 w-full py-2.5 text-sm font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] transition-colors"
          >
            Mengerti
          </button>
        </div>
      </ModalBackdrop>

      <ModalBackdrop
        open={showBrowserHint}
        onClose={() => setShowBrowserHint(false)}
        maxWidthClass="max-w-sm"
        labelledBy="pwa-hint-title"
      >
        <div className="rounded-2xl bg-[#FFFDF6] border border-[#DDD1BC] p-6 shadow-2xl">
          <div className="flex items-start justify-between gap-4">
            <h3 id="pwa-hint-title" className="font-display text-lg font-semibold text-[#292A24]">
              Pasang Aplikasi di Perangkat
            </h3>
            <button
              type="button"
              onClick={() => setShowBrowserHint(false)}
              className="p-1.5 text-[#5A5C50] hover:text-[#292A24] hover:bg-[#EFE5D3] rounded-lg"
              aria-label="Tutup panduan"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="mt-3 text-sm text-[#5A5C50] leading-relaxed">
            Buka menu browser Chrome atau Edge (ikon tiga titik di sudut kanan atas), lalu pilih{' '}
            <strong className="text-[#292A24]">Install aplikasi</strong> atau{' '}
            <strong className="text-[#292A24]">Tambahkan ke layar utama</strong>.
          </p>
          <button
            type="button"
            onClick={() => setShowBrowserHint(false)}
            className="mt-5 w-full py-2.5 text-sm font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] transition-colors"
          >
            Tutup
          </button>
        </div>
      </ModalBackdrop>
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          key="offline-bar"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
          role="status"
          className="fixed bottom-4 left-4 right-4 sm:right-auto z-50 flex items-center gap-2.5 rounded-xl bg-[#183B2B] border border-[#C5A46D]/45 text-[#FFFDF6] px-4 py-3 text-xs font-medium shadow-xl no-print"
        >
          <WifiOff className="w-4 h-4 shrink-0 text-[#C5A46D]" aria-hidden="true" />
          <span>Koneksi terputus. Pemesanan dan transaksi membutuhkan internet.</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
