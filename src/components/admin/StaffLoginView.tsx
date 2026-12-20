import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import type { RestaurantSettings } from '../../types.ts';
import { BrandLogo, SafeImage } from '../BrandLogo.tsx';
import { EASE_OUT_EXPO } from '../MotionPrimitives.tsx';
import { BotanicalLeafCorner, GoldHairlineDivider } from '../SundaneseDecor.tsx';

type LoginMode = 'login' | 'owner-setup';

interface StaffLoginViewProps {
  settings: RestaurantSettings;
  ownerClaimed: boolean;
  authLoading: boolean;
  authError: string | null;
  onClearError: () => void;
  onSignIn: (email: string, password: string) => Promise<boolean>;
  onSetupOwner: (name: string, email: string, password: string) => Promise<boolean>;
  onBackToSite: () => void;
}

export const StaffLoginView: React.FC<StaffLoginViewProps> = ({
  settings,
  ownerClaimed,
  authLoading,
  authError,
  onClearError,
  onSignIn,
  onSetupOwner,
  onBackToSite,
}) => {
  const [mode, setMode] = useState<LoginMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const switchMode = (next: LoginMode) => {
    setMode(next);
    setLocalError(null);
    onClearError();
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirm(false);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    onClearError();
    if (!email.trim() || !password) {
      setLocalError('Masukkan alamat email dan password Anda.');
      return;
    }
    await onSignIn(email, password);
  };

  const handleOwnerSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    onClearError();
    if (!name.trim()) {
      setLocalError('Nama lengkap Owner wajib diisi.');
      return;
    }
    if (!email.trim()) {
      setLocalError('Alamat email Owner wajib diisi.');
      return;
    }
    if (password.length < 8) {
      setLocalError('Password minimal 8 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setLocalError('Konfirmasi password tidak cocok.');
      return;
    }
    await onSetupOwner(name, email, password);
  };

  const displayError = localError || authError || null;

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-bamboo-weave text-[#292A24] overflow-x-clip">
      {/* Left Visual Showcase (Desktop) */}
      <aside className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-between overflow-hidden bg-[#10241A] p-12 xl:p-16 text-[#FFFDF6]">
        <SafeImage
          src={settings.heroImageUrl}
          alt={`Suasana saung ${settings.name}`}
          loading="eager"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#0F2319]/92 via-[#183B2B]/78 to-[#183B2B]/55"
        />
        <BotanicalLeafCorner className="absolute -bottom-8 -right-8 w-64 h-64 text-[#C5A46D]/16" flipX flipY />

        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <BrandLogo
              src={settings.logoUrl}
              alt={settings.name}
              size="md"
              className="border-2 border-[#C5A46D]/75"
            />
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#C5A46D]">
                {settings.tagline || 'Rumah Makan Sunda'}
              </p>
              <p className="font-display text-lg font-semibold text-[#FFFDF6]">{settings.name}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-[#FFFDF6]/30 bg-[#FFFDF6]/10 backdrop-blur-xs text-[#FFFDF6] hover:bg-[#FFFDF6]/20 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Halaman Pelanggan</span>
          </button>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
          className="relative z-10 max-w-xl"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#C5A46D]">
            Sistem Operasional Internal
          </p>
          <h1 className="mt-3 font-display text-4xl xl:text-5xl font-semibold leading-[1.1] text-[#FFFDF6]">
            Kelola Pesanan, Dapur, Kasir &amp; Menu dalam Satu Ruang
          </h1>
          <GoldHairlineDivider className="mt-5" />
          <p className="mt-5 text-sm xl:text-base text-[#F3EBDD]/85 leading-relaxed">
            Akses khusus untuk Owner, Admin, Kasir, dan Dapur {settings.name}. Seluruh akun
            dibuat dan diawasi langsung oleh Owner tanpa pendaftaran publik.
          </p>
        </motion.div>

        <div className="relative z-10 flex items-center justify-between gap-4 border-t border-[#FFFDF6]/15 pt-5 text-xs text-[#F3EBDD]/70">
          <span>{settings.address}</span>
          <span className="inline-flex items-center gap-1.5 text-[#C5A46D] shrink-0">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Akses Staf Terverifikasi</span>
          </span>
        </div>
      </aside>

      {/* Right Authentication Panel */}
      <main className="relative lg:col-span-6 xl:col-span-5 flex flex-col justify-between min-h-screen min-w-0">
        {/* Compact Mobile Brand Header */}
        <div className="lg:hidden relative bg-deep-weave text-[#FFFDF6] px-5 pt-6 pb-8 border-b border-[#C5A46D]/30 overflow-hidden">
          <BotanicalLeafCorner className="absolute -top-6 -right-6 w-36 h-36 text-[#C5A46D]/16" flipX />
          <button
            type="button"
            onClick={onBackToSite}
            className="relative z-10 inline-flex items-center gap-1.5 text-xs font-medium text-[#F3EBDD]/85 hover:text-[#C5A46D]"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Kembali ke Halaman Pelanggan</span>
          </button>
          <div className="relative z-10 mt-5 flex items-center gap-4">
            <BrandLogo
              src={settings.logoUrl}
              alt={settings.name}
              size="lg"
              className="border-2 border-[#C5A46D]/80"
            />
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#C5A46D]">Portal Staf</p>
              <h1 className="font-display text-2xl font-semibold text-[#FFFDF6]">
                {settings.name}
              </h1>
              <p className="text-xs text-[#F3EBDD]/75 mt-0.5">Owner · Admin · Kasir · Dapur</p>
            </div>
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center p-5 sm:p-10 xl:p-14">
          <div className="w-full max-w-md rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] p-6 sm:p-8 shadow-[0_20px_50px_-24px_rgba(24,59,43,0.22)]">
            <AnimatePresence mode="wait">
              {mode === 'login' && (
                <motion.div
                  key="mode-login"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#79563B]">
                    Portal Staf Resmi
                  </p>
                  <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold text-[#183B2B]">
                    Masuk ke Dashboard
                  </h2>
                  <p className="mt-1.5 text-sm text-[#5A5C50]">
                    Gunakan email dan password yang telah diberikan oleh Owner.
                  </p>

                  {displayError && (
                    <div className="mt-5 rounded-xl border border-[#9B2C2C]/30 bg-red-50/90 p-3.5 text-xs text-[#9B2C2C]">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <span className="leading-relaxed">{displayError}</span>
                      </div>
                    </div>
                  )}

                  <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
                    <div>
                      <label htmlFor="staff-email" className="block text-xs font-medium text-[#292A24] mb-1.5">
                        Alamat Email
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#79563B]" aria-hidden="true" />
                        <input
                          id="staff-email"
                          type="email"
                          required
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="staf@kedaiwulanmerindu.com"
                          className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/45 pl-10 pr-3.5 py-2.5 text-sm text-[#292A24] placeholder:text-[#5A5C50]/65"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="staff-password"
                        className="block text-xs font-medium text-[#292A24] mb-1.5"
                      >
                        Password
                      </label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#79563B]" aria-hidden="true" />
                        <input
                          id="staff-password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Masukkan password"
                          className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/45 pl-10 pr-11 py-2.5 text-sm text-[#292A24] placeholder:text-[#5A5C50]/65"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#5A5C50] hover:text-[#292A24] rounded-md"
                          aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full py-3 text-sm font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] active:scale-[0.99] disabled:opacity-55 transition-all shadow-xs"
                    >
                      {authLoading ? 'Memeriksa...' : 'Masuk'}
                    </button>
                  </form>

                  <div className="mt-6 pt-5 border-t border-[#EAE0CE] space-y-3 text-center">
                    <p className="text-xs text-[#5A5C50] leading-relaxed">
                      Pendaftaran umum tidak tersedia. Jika lupa password atau membutuhkan akun
                      baru, hubungi Owner.
                    </p>
                    {!ownerClaimed && (
                      <button
                        type="button"
                        onClick={() => switchMode('owner-setup')}
                        className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-4 text-xs font-semibold rounded-lg border border-[#C5A46D] bg-[#F3EBDD]/70 text-[#183B2B] hover:bg-[#EFE5D3] transition-colors"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-[#79563B]" aria-hidden="true" />
                        <span>Inisialisasi Akun Owner Pertama</span>
                      </button>
                    )}
                  </div>
                </motion.div>
              )}

              {mode === 'owner-setup' && (
                <motion.div
                  key="mode-owner-setup"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                >
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A5C50] hover:text-[#183B2B] mb-4"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Kembali ke halaman masuk</span>
                  </button>

                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#79563B]">
                    Pengaturan Awal (Sekali Pakai)
                  </p>
                  <h2 className="mt-1.5 font-display text-2xl font-semibold text-[#183B2B]">
                    Buat Akun Owner Pertama
                  </h2>
                  <p className="mt-1.5 text-xs text-[#5A5C50] leading-relaxed">
                    Akun Owner langsung aktif tanpa konfirmasi email. Setelah akun Owner pertama
                    dibuat, formulir ini terkunci otomatis.
                  </p>

                  {displayError && (
                    <div className="mt-4 rounded-xl border border-[#9B2C2C]/30 bg-red-50/90 p-3.5 text-xs text-[#9B2C2C]">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <span className="leading-relaxed">{displayError}</span>
                      </div>
                    </div>
                  )}

                  <form onSubmit={handleOwnerSetupSubmit} className="mt-5 space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-[#292A24] mb-1.5">
                        Nama Lengkap Owner *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={120}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Nama pemilik restoran"
                        className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/45 px-3.5 py-2.5 text-sm text-[#292A24]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#292A24] mb-1.5">
                        Email Owner *
                      </label>
                      <input
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="owner@kedaiwulanmerindu.com"
                        className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/45 px-3.5 py-2.5 text-sm text-[#292A24]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#292A24] mb-1.5">
                        Buat Password (min. 8 karakter) *
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={8}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Minimal 8 karakter"
                          className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/45 pl-3.5 pr-11 py-2.5 text-sm text-[#292A24]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#5A5C50]"
                          aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#292A24] mb-1.5">
                        Konfirmasi Password *
                      </label>
                      <div className="relative">
                        <input
                          type={showConfirm ? 'text' : 'password'}
                          required
                          minLength={8}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Ulangi password"
                          className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/45 pl-3.5 pr-11 py-2.5 text-sm text-[#292A24]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirm((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#5A5C50]"
                          aria-label={showConfirm ? 'Sembunyikan konfirmasi' : 'Tampilkan konfirmasi'}
                        >
                          {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full py-3 text-sm font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] disabled:opacity-55 transition-colors"
                    >
                      {authLoading ? 'Membuat Akun...' : 'Buat Akun Owner & Masuk'}
                    </button>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <footer className="hidden lg:block px-10 pb-6 text-center text-xs text-[#5A5C50]">
          © {new Date().getFullYear()} {settings.name} · Portal Internal Staf
        </footer>
      </main>
    </div>
  );
};
