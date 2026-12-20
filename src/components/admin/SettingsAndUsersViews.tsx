import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  ASSET_IMAGES,
  BRAND_LOGO_URL,
  DEFAULT_OPERATING_HOURS,
  OFFICIAL_ADDRESS,
  OFFICIAL_PHONE,
  ROLE_LABELS,
  ROLE_PERMISSIONS_SUMMARY,
} from '../../constants.ts';
import { getErrorMessage } from '../../lib/api.ts';
import {
  changeMyPassword,
  createStaffWithPassword,
  deleteStaffMember,
  resetStaffPassword,
  saveSettings,
  saveStaffMember,
} from '../../lib/db.ts';
import { type RestaurantSettings, type StaffMember, StaffRole } from '../../types.ts';
import { getOperatingStatusWib } from '../../utils/format.ts';
import { BrandLogo } from '../BrandLogo.tsx';
import { ModalBackdrop } from '../MotionPrimitives.tsx';
import { PWAInstallButton } from '../PWAControls.tsx';

function generateStrongPassword(length = 12): string {
  const lower = 'abcdefghjkmnpqrstuvwxyz';
  const upper = 'ABCDEFGHJKMNPQRSTUVWXYZ';
  const digits = '23456789';
  const symbols = '!@#$%&*';
  const all = lower + upper + digits + symbols;
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  const chars = [
    lower[bytes[0] % lower.length],
    upper[bytes[1] % upper.length],
    digits[bytes[2] % digits.length],
    symbols[bytes[3] % symbols.length],
  ];
  for (let i = 4; i < length; i += 1) {
    chars.push(all[bytes[i] % all.length]);
  }
  // Fisher-Yates shuffle with extra crypto bytes
  const shuf = new Uint8Array(chars.length);
  crypto.getRandomValues(shuf);
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = shuf[i] % (i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }
  return chars.join('');
}

function getPasswordStrength(pw: string): { label: string; score: number; barClass: string } {
  if (!pw) return { label: '', score: 0, barClass: 'w-0 bg-transparent' };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (pw.length >= 12) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 2) return { label: 'Lemah', score: 1, barClass: 'w-1/3 bg-[#9B2C2C]' };
  if (score <= 3) return { label: 'Cukup', score: 2, barClass: 'w-2/3 bg-[#C5A46D]' };
  return { label: 'Kuat', score: 3, barClass: 'w-full bg-[#234D35]' };
}

/* -------------------------------------------------------------------------- */
/*                            RESTAURANT SETTINGS                             */
/* -------------------------------------------------------------------------- */

export const SettingsView: React.FC<{ settings: RestaurantSettings }> = ({ settings }) => {
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      await saveSettings({
        name: form.name,
        tagline: form.tagline,
        description: form.description,
        logoUrl: form.logoUrl,
        heroImageUrl: form.heroImageUrl,
        phone: form.phone,
        address: form.address,
        operatingHours: form.operatingHours,
        promoText: form.promoText,
        productionUrl: form.productionUrl,
        stockEnabled: form.stockEnabled,
        initialized: true,
      });
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setSaving(false);
    }
  };

  const hoursPreview = getOperatingStatusWib(form.operatingHours);

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <div className="xl:col-span-7 min-w-0 rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] p-5 sm:p-6 space-y-5">
        <h3 className="font-display text-lg font-semibold text-[#183B2B]">
          Identitas &amp; Konten Website
        </h3>
        {error && (
          <p className="rounded-xl border border-[#9B2C2C]/30 bg-red-50 px-3.5 py-2.5 text-xs text-[#9B2C2C]">
            {error}
          </p>
        )}
        {saved && (
          <p className="flex items-center gap-2 rounded-xl border border-[#234D35]/30 bg-[#E5ECE5] px-3.5 py-2.5 text-xs text-[#183B2B]">
            <CheckCircle2 className="w-4 h-4 text-[#234D35]" aria-hidden="true" />
            <span>Pengaturan restoran berhasil disimpan dan diperbarui di halaman pelanggan.</span>
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#292A24] mb-1.5">
              Nama Restoran *
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/40 px-3.5 py-2.5 text-sm text-[#292A24]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#292A24] mb-1.5">
              Tagline / Kategori
            </label>
            <input
              type="text"
              maxLength={200}
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/40 px-3.5 py-2.5 text-sm text-[#292A24]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#292A24] mb-1.5">
            Deskripsi Singkat
          </label>
          <textarea
            rows={3}
            maxLength={1000}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/40 px-3.5 py-2.5 text-sm text-[#292A24]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#292A24] mb-1.5">
            Informasi Promosi (opsional)
          </label>
          <input
            type="text"
            maxLength={240}
            value={form.promoText}
            onChange={(e) => setForm({ ...form, promoText: e.target.value })}
            placeholder="Kosongkan jika tidak ada promo aktif"
            className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/40 px-3.5 py-2.5 text-sm text-[#292A24]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#292A24] mb-1.5">
            Nomor Telepon / WhatsApp
          </label>
          <input
            type="text"
            maxLength={40}
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder={OFFICIAL_PHONE}
            className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/40 px-3.5 py-2.5 text-sm font-mono text-[#292A24]"
          />
          <p className="mt-1 text-[11px] text-[#5A5C50]">
            Digunakan otomatis untuk tombol Hubungi Kami, Telepon, WhatsApp, dan struk kasir.
          </p>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#292A24] mb-1.5">Alamat Lengkap</label>
          <textarea
            rows={2}
            maxLength={400}
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder={OFFICIAL_ADDRESS}
            className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/40 px-3.5 py-2.5 text-sm text-[#292A24]"
          />
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <label className="block text-xs font-medium text-[#292A24]">
              Jam Operasional (WIB)
            </label>
            <button
              type="button"
              onClick={() => setForm({ ...form, operatingHours: DEFAULT_OPERATING_HOURS })}
              className="text-[11px] font-medium text-[#234D35] underline underline-offset-4 hover:text-[#183B2B]"
            >
              Gunakan Jadwal Bawaan
            </button>
          </div>
          <textarea
            rows={7}
            maxLength={600}
            value={form.operatingHours}
            onChange={(e) => setForm({ ...form, operatingHours: e.target.value })}
            placeholder={DEFAULT_OPERATING_HOURS}
            className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/40 px-3.5 py-2.5 text-xs sm:text-sm font-mono leading-relaxed text-[#292A24]"
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5A5C50]">
            <span>
              Tulis satu hari per baris, misalnya &ldquo;Senin: 09.00–18.30 WIB&rdquo; atau
              &ldquo;Minggu: Tutup&rdquo;.
            </span>
            {hoursPreview.isConfigured && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-semibold ${
                  hoursPreview.isOpen
                    ? 'bg-[#E5ECE5] border-[#234D35]/30 text-[#183B2B]'
                    : 'bg-[#EFE5D3] border-[#79563B]/35 text-[#79563B]'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    hoursPreview.isOpen ? 'bg-[#234D35]' : 'bg-[#9B2C2C]'
                  }`}
                  aria-hidden="true"
                />
                Pratinjau: {hoursPreview.label}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="xl:col-span-5 min-w-0 rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] p-5 sm:p-6 space-y-5">
        <h3 className="font-display text-lg font-semibold text-[#183B2B]">
          Media &amp; Domain Produksi
        </h3>
        <div className="flex items-start sm:items-center gap-3.5 sm:gap-4">
          <BrandLogo src={form.logoUrl} size="md" />
          <div className="flex-1 min-w-0">
            <label className="block text-xs font-medium text-[#292A24] mb-1.5">URL Logo</label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                maxLength={500}
                value={form.logoUrl}
                onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                className="flex-1 min-w-0 rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/40 px-3.5 py-2 text-sm text-[#292A24]"
              />
              <button
                type="button"
                onClick={() => setForm({ ...form, logoUrl: BRAND_LOGO_URL })}
                className="px-3 py-2 text-xs font-medium rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/60 hover:bg-[#EFE5D3] whitespace-nowrap shrink-0"
              >
                Logo Asli
              </button>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#292A24] mb-1.5">
            URL Banner Halaman Utama
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              maxLength={500}
              value={form.heroImageUrl}
              onChange={(e) => setForm({ ...form, heroImageUrl: e.target.value })}
              className="flex-1 min-w-0 rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/40 px-3.5 py-2 text-sm text-[#292A24]"
            />
            <button
              type="button"
              onClick={() => setForm({ ...form, heroImageUrl: ASSET_IMAGES.hero })}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/60 hover:bg-[#EFE5D3] whitespace-nowrap shrink-0"
            >
              Banner Bawaan
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#292A24] mb-1.5">
            Domain Website Produksi (QR Code)
          </label>
          <input
            type="url"
            maxLength={300}
            value={form.productionUrl}
            onChange={(e) => setForm({ ...form, productionUrl: e.target.value })}
            placeholder="https://kedaiwulanmerindu.com"
            className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/40 px-3.5 py-2.5 text-sm text-[#292A24]"
          />
        </div>

        <label className="flex items-center gap-2.5 text-sm text-[#292A24] cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={form.stockEnabled}
            onChange={(e) => setForm({ ...form, stockEnabled: e.target.checked })}
            className="accent-[#234D35] w-4 h-4"
          />
          <span>Aktifkan fitur pelacakan stok menu</span>
        </label>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3 text-sm font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] disabled:opacity-50 transition-colors"
        >
          {saving ? 'Menyimpan...' : 'Simpan Semua Pengaturan'}
        </button>
      </div>
    </form>
  );
};

/* -------------------------------------------------------------------------- */
/*                               STAFF / USERS                                */
/* -------------------------------------------------------------------------- */

export const UsersView: React.FC<{ staffList: StaffMember[]; currentUserUid: string }> = ({
  staffList,
  currentUserUid,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<StaffRole>(StaffRole.KASIR);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [rowNotice, setRowNotice] = useState<{ text: string; tone: 'success' | 'error' } | null>(
    null,
  );
  const [busyRowId, setBusyRowId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [resetTarget, setResetTarget] = useState<StaffMember | null>(null);
  const [resetPassword, setResetPassword] = useState('');
  const [resetConfirm, setResetConfirm] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [resetSaving, setResetSaving] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  const strength = getPasswordStrength(password);
  const resetStrength = getPasswordStrength(resetPassword);
  const activeOwnerCount = staffList.filter(
    (m) => m.role === StaffRole.OWNER && m.isActive,
  ).length;

  const handleGeneratePassword = () => {
    const generated = generateStrongPassword(12);
    setPassword(generated);
    setConfirmPassword(generated);
    setShowPassword(true);
    setShowConfirm(true);
  };

  const handleGenerateResetPassword = () => {
    const generated = generateStrongPassword(12);
    setResetPassword(generated);
    setResetConfirm(generated);
    setShowResetPassword(true);
  };

  const openResetModal = (staff: StaffMember) => {
    setResetTarget(staff);
    setResetPassword('');
    setResetConfirm('');
    setShowResetPassword(false);
    setResetError(null);
  };

  const closeResetModal = () => {
    if (resetSaving) return;
    setResetTarget(null);
    setResetPassword('');
    setResetConfirm('');
    setResetError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (password.length < 8) {
      setError('Password awal staf minimal 8 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Konfirmasi password tidak cocok.');
      return;
    }
    setSaving(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      await createStaffWithPassword({ name, email: cleanEmail, role, password });
      setSuccessMsg(
        `Akun ${cleanEmail} (${ROLE_LABELS[role]}) berhasil dibuat dan langsung aktif. Serahkan email dan password secara aman kepada staf terkait.`,
      );
      setName('');
      setEmail('');
      setRole(StaffRole.KASIR);
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setShowConfirm(false);
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal membuat akun staf.'));
    } finally {
      setSaving(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setResetError(null);
    if (resetPassword.length < 8) {
      setResetError('Password baru minimal 8 karakter.');
      return;
    }
    if (resetPassword !== resetConfirm) {
      setResetError('Konfirmasi password baru tidak cocok.');
      return;
    }
    setResetSaving(true);
    try {
      const targetEmail = resetTarget.email;
      await resetStaffPassword(resetTarget.id, resetPassword);
      setRowNotice({
        text: `Password untuk ${targetEmail} berhasil diperbarui dan langsung berlaku. Sesi lama akun tersebut telah diakhiri.`,
        tone: 'success',
      });
      setResetTarget(null);
      setResetPassword('');
      setResetConfirm('');
    } catch (err) {
      setResetError(getErrorMessage(err, 'Gagal mengatur ulang password staf.'));
    } finally {
      setResetSaving(false);
    }
  };

  const handleUpdateStaff = async (
    staff: StaffMember,
    next: { role: StaffRole; isActive: boolean },
  ) => {
    setBusyRowId(staff.id);
    setRowNotice(null);
    try {
      await saveStaffMember(
        {
          email: staff.email,
          name: staff.name,
          role: next.role,
          isActive: next.isActive,
        },
        staff.id,
      );
    } catch (err) {
      setRowNotice({
        text: getErrorMessage(err, 'Gagal memperbarui data staf.'),
        tone: 'error',
      });
    } finally {
      setBusyRowId(null);
    }
  };

  const handleDeleteStaff = async (staff: StaffMember) => {
    setBusyRowId(staff.id);
    setRowNotice(null);
    try {
      await deleteStaffMember(staff.id);
      setConfirmDeleteId(null);
      setRowNotice({
        text: `Akun staf ${staff.email} telah dihapus.`,
        tone: 'success',
      });
    } catch (err) {
      setRowNotice({
        text: getErrorMessage(err, 'Gagal menghapus akun staf.'),
        tone: 'error',
      });
    } finally {
      setBusyRowId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSubmit}
        className="xl:col-span-4 rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] p-6 space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <KeyRound className="w-5 h-5 text-[#234D35]" aria-hidden="true" />
          <h3 className="font-display text-lg font-semibold text-[#183B2B]">Buat Akun Staf</h3>
        </div>
        <p className="text-xs text-[#5A5C50] leading-relaxed">
          Akun langsung aktif setelah dibuat tanpa konfirmasi email. Password di-hash menggunakan
          bcrypt di server dan tidak pernah disimpan dalam bentuk teks mentah.
        </p>

        {error && (
          <div className="rounded-xl border border-[#9B2C2C]/30 bg-red-50 px-3.5 py-2.5 text-xs text-[#9B2C2C]">
            <p>{error}</p>
          </div>
        )}

        {successMsg && (
          <div className="flex items-start gap-2 rounded-xl border border-[#234D35]/30 bg-[#E5ECE5] px-3.5 py-2.5 text-xs text-[#183B2B]">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#234D35]" aria-hidden="true" />
            <span className="leading-relaxed">{successMsg}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[#292A24] mb-1.5">Nama Lengkap *</label>
          <input
            type="text"
            required
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Siti Rahmawati"
            className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/40 px-3.5 py-2 text-sm text-[#292A24]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#292A24] mb-1.5">Alamat Email *</label>
          <input
            type="email"
            required
            maxLength={160}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="kasir@kedaiwulanmerindu.com"
            className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/40 px-3.5 py-2 text-sm text-[#292A24]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#292A24] mb-1.5">Peran (Role) *</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as StaffRole)}
            className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/40 px-3.5 py-2 text-sm text-[#292A24]"
          >
            {Object.values(StaffRole).map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-medium text-[#292A24]">
              Password Awal (min. 8) *
            </label>
            <button
              type="button"
              onClick={handleGeneratePassword}
              className="text-[11px] font-semibold text-[#234D35] hover:underline underline-offset-4"
            >
              Buat Password Acak
            </button>
          </div>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
              className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/40 pl-3.5 pr-10 py-2 text-sm text-[#292A24]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5A5C50]"
              aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {password && (
            <div className="mt-1.5 flex items-center gap-2">
              <div className="h-1 flex-1 rounded-full bg-[#EAE0CE] overflow-hidden">
                <div className={`h-full transition-all duration-300 ${strength.barClass}`} />
              </div>
              <span className="text-[11px] text-[#5A5C50]">{strength.label}</span>
            </div>
          )}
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
              className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/40 pl-3.5 pr-10 py-2 text-sm text-[#292A24]"
            />
            <button
              type="button"
              onClick={() => setShowConfirm((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5A5C50]"
              aria-label={showConfirm ? 'Sembunyikan konfirmasi' : 'Tampilkan konfirmasi'}
            >
              {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <p className="text-[11px] text-[#79563B] leading-relaxed">
          Catat password sebelum menekan tombol simpan. Setelah dibuat, password tidak akan
          ditampilkan kembali.
        </p>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-2.5 text-sm font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] disabled:opacity-50 transition-colors"
        >
          {saving ? 'Membuat Akun...' : 'Buat Akun Staf'}
        </button>
      </form>

      <div className="xl:col-span-8 space-y-6">
        {rowNotice && (
          <div
            className={`rounded-xl border px-4 py-3 text-xs ${
              rowNotice.tone === 'error'
                ? 'border-[#9B2C2C]/30 bg-red-50 text-[#9B2C2C]'
                : 'border-[#234D35]/30 bg-[#E5ECE5] text-[#183B2B]'
            }`}
          >
            {rowNotice.text}
          </div>
        )}

        <div className="rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EAE0CE]">
            <h3 className="font-display text-lg font-semibold text-[#183B2B]">
              Daftar Staf Terdaftar ({staffList.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#DDD1BC] bg-[#F3EBDD]/70 text-xs text-[#5A5C50]">
                <tr>
                  <th className="px-6 py-3 font-medium">Nama &amp; Email</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-6 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE0CE]">
                {staffList.map((s) => {
                  const isSelf = Boolean(s.uid && s.uid === currentUserUid);
                  const isLastActiveOwner =
                    s.role === StaffRole.OWNER && s.isActive && activeOwnerCount <= 1;
                  const locked = isSelf || isLastActiveOwner;
                  const isBusy = busyRowId === s.id;
                  const confirmingDelete = confirmDeleteId === s.id;
                  return (
                    <tr key={s.id} className="hover:bg-[#F3EBDD]/35 transition-colors">
                      <td className="px-6 py-3.5">
                        <p className="font-medium text-[#292A24]">
                          {s.name}
                          {isSelf && (
                            <span className="ml-2 text-[11px] font-semibold text-[#79563B]">
                              · Anda
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-[#5A5C50] font-mono">{s.email}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          disabled={locked || isBusy}
                          value={s.role}
                          onChange={(e) =>
                            void handleUpdateStaff(s, {
                              role: e.target.value as StaffRole,
                              isActive: s.isActive,
                            })
                          }
                          className="rounded-lg border border-[#DDD1BC] px-2.5 py-1.5 text-xs bg-[#FFFDF6] text-[#292A24] disabled:opacity-60"
                        >
                          {Object.values(StaffRole).map((r) => (
                            <option key={r} value={r}>
                              {ROLE_LABELS[r]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          disabled={locked || isBusy}
                          onClick={() =>
                            void handleUpdateStaff(s, {
                              role: s.role,
                              isActive: !s.isActive,
                            })
                          }
                          className={`px-3 py-1 text-xs font-medium rounded-lg border disabled:opacity-60 transition-colors ${
                            s.isActive
                              ? 'border-[#234D35]/35 bg-[#E5ECE5] text-[#183B2B]'
                              : 'border-[#DDD1BC] bg-[#EFE5D3] text-[#5A5C50]'
                          }`}
                        >
                          {s.isActive ? 'Aktif' : 'Nonaktif'}
                        </button>
                      </td>
                      <td className="px-6 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {isSelf ? (
                            <span className="text-[11px] text-[#5A5C50] px-1">
                              Atur di Pengaturan Akun
                            </span>
                          ) : confirmingDelete ? (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleDeleteStaff(s)}
                                className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-[#9B2C2C] text-[#FFFDF6] hover:bg-[#7F1D1D] disabled:opacity-50 transition-colors"
                              >
                                Hapus
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#DDD1BC] text-[#5A5C50] hover:bg-[#EFE5D3] transition-colors"
                              >
                                Batal
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => openResetModal(s)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#DDD1BC] text-[#234D35] hover:bg-[#E5ECE5] disabled:opacity-50 transition-colors"
                                title="Atur ulang password staf secara langsung"
                              >
                                <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                                <span className="hidden sm:inline">Reset Password</span>
                              </button>
                              {!locked && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setConfirmDeleteId(s.id)}
                                  className="p-2 rounded-lg text-[#5A5C50] hover:text-[#9B2C2C] hover:bg-red-50 disabled:opacity-50 transition-colors"
                                  aria-label={`Hapus ${s.name}`}
                                  title="Hapus akses staf"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {staffList.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-sm text-[#5A5C50]">
                      Belum ada akun staf tambahan. Gunakan formulir di sebelah kiri untuk membuat
                      akun Admin, Kasir, atau Dapur.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] p-6">
          <h3 className="font-display text-base font-semibold text-[#183B2B] mb-4">
            Ringkasan Hak Akses Role
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs">
            {Object.values(StaffRole).map((r) => (
              <div key={r} className="rounded-xl border border-[#EAE0CE] bg-[#F3EBDD]/40 p-4">
                <p className="font-semibold text-[#234D35] mb-2">{ROLE_LABELS[r]}</p>
                <ul className="space-y-1.5 text-[#5A5C50]">
                  {ROLE_PERMISSIONS_SUMMARY[r].map((line) => (
                    <li key={line} className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-[#234D35] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ModalBackdrop
        open={Boolean(resetTarget)}
        onClose={closeResetModal}
        maxWidthClass="max-w-md"
        labelledBy="reset-staff-pw-title"
      >
        <div className="rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] overflow-hidden shadow-2xl">
          <div className="flex items-center justify-between gap-4 border-b border-[#DDD1BC] bg-[#183B2B] px-6 py-4 text-[#FFFDF6]">
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#C5A46D]">
                Manajemen Pengguna
              </p>
              <h3 id="reset-staff-pw-title" className="font-display text-lg font-semibold truncate">
                Atur Ulang Password Staf
              </h3>
            </div>
            <button
              type="button"
              onClick={closeResetModal}
              className="p-1.5 rounded-lg text-[#F3EBDD]/80 hover:bg-white/10 hover:text-white transition-colors"
              aria-label="Tutup dialog"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleResetSubmit} className="p-6 space-y-4">
            {resetTarget && (
              <div className="rounded-xl border border-[#EAE0CE] bg-[#F3EBDD]/55 px-4 py-3 text-xs">
                <p className="font-semibold text-[#183B2B]">{resetTarget.name}</p>
                <p className="font-mono text-[#5A5C50] mt-0.5">
                  {resetTarget.email} · {ROLE_LABELS[resetTarget.role]}
                </p>
              </div>
            )}

            <p className="text-xs text-[#5A5C50] leading-relaxed">
              Password baru langsung berlaku tanpa mengirim email. Semua sesi login lama milik staf
              ini akan otomatis diakhiri.
            </p>

            {resetError && (
              <p className="rounded-xl border border-[#9B2C2C]/30 bg-red-50 px-3.5 py-2.5 text-xs text-[#9B2C2C]">
                {resetError}
              </p>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-[#292A24]">
                  Password Baru (min. 8) *
                </label>
                <button
                  type="button"
                  onClick={handleGenerateResetPassword}
                  className="text-[11px] font-semibold text-[#234D35] hover:underline underline-offset-4"
                >
                  Buat Password Acak
                </button>
              </div>
              <div className="relative">
                <input
                  type={showResetPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={resetPassword}
                  onChange={(e) => setResetPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
                  className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/40 pl-3.5 pr-10 py-2.5 text-sm text-[#292A24]"
                />
                <button
                  type="button"
                  onClick={() => setShowResetPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5A5C50]"
                  aria-label={showResetPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                >
                  {showResetPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {resetPassword && (
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="h-1 flex-1 rounded-full bg-[#EAE0CE] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${resetStrength.barClass}`}
                    />
                  </div>
                  <span className="text-[11px] text-[#5A5C50]">{resetStrength.label}</span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#292A24] mb-1.5">
                Konfirmasi Password Baru *
              </label>
              <input
                type={showResetPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                value={resetConfirm}
                onChange={(e) => setResetConfirm(e.target.value)}
                placeholder="Ulangi password baru"
                className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/40 px-3.5 py-2.5 text-sm text-[#292A24]"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={resetSaving}
                onClick={closeResetModal}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-[#DDD1BC] text-[#5A5C50] hover:bg-[#EFE5D3] disabled:opacity-50 transition-colors"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={resetSaving}
                className="px-5 py-2 text-sm font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] disabled:opacity-50 transition-colors"
              >
                {resetSaving ? 'Menyimpan...' : 'Simpan Password Baru'}
              </button>
            </div>
          </form>
        </div>
      </ModalBackdrop>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*                                  ACCOUNT                                   */
/* -------------------------------------------------------------------------- */

export const AccountView: React.FC<{
  name: string;
  email: string;
  role: StaffRole;
  onSignOut: () => Promise<void>;
}> = ({ name, email, role, onSignOut }) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const strength = getPasswordStrength(newPassword);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaved(false);
    if (newPassword.length < 8) {
      setError('Password baru minimal 8 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Konfirmasi password baru tidak cocok.');
      return;
    }
    setSaving(true);
    try {
      await changeMyPassword(currentPassword, newPassword);
      setSaved(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowCurrent(false);
      setShowNew(false);
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal memperbarui password.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-6 rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] p-6 space-y-4">
        <h3 className="font-display text-lg font-semibold text-[#183B2B]">Profil Akun</h3>
        <dl className="space-y-3 text-sm">
          <div className="flex justify-between gap-4 border-b border-[#EAE0CE] pb-2.5">
            <dt className="text-[#5A5C50]">Nama</dt>
            <dd className="font-medium text-[#292A24]">{name}</dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-[#EAE0CE] pb-2.5">
            <dt className="text-[#5A5C50]">Email</dt>
            <dd className="font-mono text-xs text-[#292A24]">{email}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#5A5C50]">Peran Aktif</dt>
            <dd className="font-semibold text-[#234D35]">{ROLE_LABELS[role]}</dd>
          </div>
        </dl>

        <div className="pt-4 border-t border-[#EAE0CE]">
          <p className="text-xs font-semibold text-[#292A24] mb-2">Kewenangan Anda</p>
          <ul className="space-y-1.5 text-xs text-[#5A5C50]">
            {ROLE_PERMISSIONS_SUMMARY[role].map((line) => (
              <li key={line} className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-[#234D35] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="pt-4 border-t border-[#EAE0CE] flex flex-wrap items-center gap-3">
          <PWAInstallButton variant="subtle" />
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-[#DDD1BC] text-[#9B2C2C] hover:bg-red-50 transition-colors whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </div>
      </div>

      <form
        onSubmit={handleChangePassword}
        className="lg:col-span-6 rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] p-6 space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-[#234D35]" aria-hidden="true" />
          <h3 className="font-display text-lg font-semibold text-[#183B2B]">Ganti Password</h3>
        </div>
        <p className="text-xs text-[#5A5C50] leading-relaxed">
          Perbarui password Anda secara berkala. Password baru langsung berlaku setelah disimpan,
          dan sesi login di perangkat lain akan otomatis diakhiri.
        </p>

        {error && (
          <p className="rounded-xl border border-[#9B2C2C]/30 bg-red-50 px-3.5 py-2.5 text-xs text-[#9B2C2C]">
            {error}
          </p>
        )}
        {saved && (
          <p className="flex items-center gap-2 rounded-xl border border-[#234D35]/30 bg-[#E5ECE5] px-3.5 py-2.5 text-xs text-[#183B2B]">
            <CheckCircle2 className="w-4 h-4 text-[#234D35]" aria-hidden="true" />
            <span>Password Anda berhasil diperbarui dan langsung berlaku.</span>
          </p>
        )}

        <div>
          <label className="block text-xs font-medium text-[#292A24] mb-1.5">
            Password Saat Ini *
          </label>
          <div className="relative">
            <input
              type={showCurrent ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/40 pl-3.5 pr-10 py-2.5 text-sm text-[#292A24]"
            />
            <button
              type="button"
              onClick={() => setShowCurrent((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5A5C50]"
              aria-label={showCurrent ? 'Sembunyikan password saat ini' : 'Tampilkan password saat ini'}
            >
              {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#292A24] mb-1.5">
            Password Baru (min. 8 karakter) *
          </label>
          <div className="relative">
            <input
              type={showNew ? 'text' : 'password'}
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/40 pl-3.5 pr-10 py-2.5 text-sm text-[#292A24]"
            />
            <button
              type="button"
              onClick={() => setShowNew((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5A5C50]"
              aria-label={showNew ? 'Sembunyikan password baru' : 'Tampilkan password baru'}
            >
              {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {newPassword && (
            <div className="mt-1.5 flex items-center gap-2">
              <div className="h-1 flex-1 rounded-full bg-[#EAE0CE] overflow-hidden">
                <div className={`h-full transition-all duration-300 ${strength.barClass}`} />
              </div>
              <span className="text-[11px] text-[#5A5C50]">{strength.label}</span>
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-[#292A24] mb-1.5">
            Konfirmasi Password Baru *
          </label>
          <input
            type={showNew ? 'text' : 'password'}
            required
            minLength={8}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/40 px-3.5 py-2.5 text-sm text-[#292A24]"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 text-sm font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] disabled:opacity-50 transition-colors"
        >
          {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
        </button>
      </form>
    </div>
  );
};
