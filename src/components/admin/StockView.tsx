import React, { useMemo, useState } from 'react';
import { AlertTriangle, Minus, Plus, X } from 'lucide-react';
import { adjustMenuStock, saveSettings } from '../../lib/db.ts';
import {
  type MenuItem,
  type RestaurantSettings,
  StaffRole,
  type StockLog,
} from '../../types.ts';
import { formatDateTime } from '../../utils/format.ts';
import { ModalBackdrop } from '../MotionPrimitives.tsx';

interface StockViewProps {
  menuItems: MenuItem[];
  stockLogs: StockLog[];
  settings: RestaurantSettings;
  role: StaffRole;
  actorEmail: string;
}

export const StockView: React.FC<StockViewProps> = ({
  menuItems,
  stockLogs,
  settings,
  role,
  actorEmail,
}) => {
  const [target, setTarget] = useState<MenuItem | null>(null);
  const [mode, setMode] = useState<'add' | 'sub'>('add');
  const [qty, setQty] = useState('1');
  const [reason, setReason] = useState('');
  const [autoDisable, setAutoDisable] = useState(true);
  const [saving, setSaving] = useState(false);

  const lowStockItems = useMemo(
    () => menuItems.filter((m) => m.stock <= m.lowStockThreshold),
    [menuItems],
  );

  const toggleFeature = async () => {
    await saveSettings({
      name: settings.name,
      tagline: settings.tagline,
      description: settings.description,
      logoUrl: settings.logoUrl,
      heroImageUrl: settings.heroImageUrl,
      phone: settings.phone,
      address: settings.address,
      operatingHours: settings.operatingHours,
      promoText: settings.promoText,
      productionUrl: settings.productionUrl,
      stockEnabled: !settings.stockEnabled,
      initialized: settings.initialized,
    });
  };

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;
    const amount = Math.max(1, Math.round(Number(qty) || 0));
    const delta = mode === 'add' ? amount : -amount;
    setSaving(true);
    try {
      await adjustMenuStock(
        target,
        delta,
        reason.trim() || (mode === 'add' ? 'Penambahan stok' : 'Pengurangan stok'),
        actorEmail,
        autoDisable,
      );
      setTarget(null);
      setReason('');
      setQty('1');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-semibold text-[#183B2B]">
            Pelacakan Stok Menu
          </h3>
          <p className="text-xs text-[#5A5C50] mt-0.5">
            {settings.stockEnabled
              ? 'Aktif — jumlah stok ditampilkan dan membatasi pemesanan jika habis.'
              : 'Nonaktif — aktifkan jika ingin memantau sisa porsi harian secara langsung.'}
          </p>
        </div>
        {role === StaffRole.OWNER && (
          <button
            type="button"
            onClick={toggleFeature}
            className={`px-4 py-2 text-xs font-medium rounded-lg border whitespace-nowrap ${
              settings.stockEnabled
                ? 'border-[#234D35] bg-[#234D35] text-[#FFFDF6]'
                : 'border-[#DDD1BC] bg-[#F3EBDD] text-[#292A24] hover:bg-[#EAE0CE]'
            }`}
          >
            {settings.stockEnabled ? 'Fitur Stok Aktif' : 'Aktifkan Fitur Stok'}
          </button>
        )}
      </div>

      {settings.stockEnabled && lowStockItems.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#C5A46D]/40 bg-[#F6EFE1] px-5 py-3.5 text-xs text-[#79563B]">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Peringatan stok menipis pada{' '}
            <strong>{lowStockItems.map((m) => `${m.name} (${m.stock})`).join(', ')}</strong>.
          </span>
        </div>
      )}

      <div className="rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#DDD1BC] bg-[#F3EBDD]/70 text-xs text-[#5A5C50]">
              <tr>
                <th className="px-6 py-3 font-medium">Menu</th>
                <th className="px-4 py-3 font-medium">Kategori</th>
                <th className="px-4 py-3 font-medium text-right">Stok Tersisa</th>
                <th className="px-4 py-3 font-medium text-right">Batas Peringatan</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium text-right">Penyesuaian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE0CE]">
              {menuItems.map((item) => {
                const isLow = item.stock <= item.lowStockThreshold && item.stock > 0;
                const isOut = item.stock <= 0 || !item.isAvailable;
                return (
                  <tr key={item.id}>
                    <td className="px-6 py-3 font-medium text-[#292A24] whitespace-nowrap">
                      {item.name}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5A5C50] whitespace-nowrap">
                      {item.categoryName}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-sm font-semibold tabular-nums">
                      {item.stock}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-[#5A5C50] tabular-nums">
                      {item.lowStockThreshold}
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      <span
                        className={
                          isOut
                            ? 'text-[#9B2C2C] font-medium'
                            : isLow
                              ? 'text-[#8B5A1B] font-medium'
                              : 'text-[#234D35]'
                        }
                      >
                        {isOut ? 'Habis' : isLow ? 'Stok Menipis' : 'Aman'}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setTarget(item);
                            setMode('add');
                            setQty('10');
                            setReason('');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#DDD1BC] hover:bg-[#E5ECE5] text-[#234D35]"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Tambah</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setTarget(item);
                            setMode('sub');
                            setQty('1');
                            setReason('');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#DDD1BC] hover:bg-red-50 text-[#9B2C2C]"
                        >
                          <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Kurangi</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* History */}
      <div className="rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#DDD1BC]">
          <h3 className="font-display text-base font-semibold text-[#183B2B]">Riwayat Perubahan Stok</h3>
        </div>
        {stockLogs.length === 0 ? (
          <p className="p-8 text-center text-sm text-[#5A5C50]">
            Belum ada riwayat perubahan stok.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#DDD1BC] bg-[#F3EBDD]/70 text-[#5A5C50]">
                <tr>
                  <th className="px-6 py-3 font-medium">Waktu</th>
                  <th className="px-4 py-3 font-medium">Menu</th>
                  <th className="px-4 py-3 font-medium text-right">Perubahan</th>
                  <th className="px-4 py-3 font-medium text-right">Sisa Akhir</th>
                  <th className="px-4 py-3 font-medium">Keterangan</th>
                  <th className="px-6 py-3 font-medium">Petugas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE0CE]">
                {stockLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-6 py-3 text-[#5A5C50] whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#292A24] whitespace-nowrap">
                      {log.menuItemName}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                        log.change > 0 ? 'text-[#234D35]' : 'text-[#9B2C2C]'
                      }`}
                    >
                      {log.change > 0 ? `+${log.change}` : log.change}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums whitespace-nowrap">
                      {log.newStock}
                    </td>
                    <td className="px-4 py-3 text-[#5A5C50]">{log.reason}</td>
                    <td className="px-6 py-3 text-[#5A5C50] whitespace-nowrap">{log.actorEmail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ModalBackdrop
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        maxWidthClass="max-w-sm"
      >
        {target && (
          <form onSubmit={handleAdjust} className="w-full rounded-2xl bg-[#FFFDF6] border border-[#DDD1BC] shadow-xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#DDD1BC] px-5 py-4">
              <h3 className="font-display text-base font-semibold text-[#183B2B]">
                {mode === 'add' ? 'Tambah Stok' : 'Kurangi Stok'} — {target.name}
              </h3>
              <button type="button" onClick={() => setTarget(null)} aria-label="Tutup" className="p-1 text-[#5A5C50] hover:text-[#292A24]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-xs text-[#5A5C50]">
                Stok saat ini: <strong className="font-mono text-[#292A24]">{target.stock}</strong>
              </p>
              <div>
                <label className="block text-xs font-medium mb-1.5">Jumlah *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  className="w-full rounded-lg border border-[#DDD1BC] px-3.5 py-2 font-mono text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5">Alasan Penyesuaian</label>
                <input
                  type="text"
                  maxLength={240}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Contoh: Tambah stok harian dapur"
                  className="w-full rounded-lg border border-[#DDD1BC] px-3.5 py-2 text-sm"
                />
              </div>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoDisable}
                  onChange={(e) => setAutoDisable(e.target.checked)}
                  className="accent-[#234D35]"
                />
                <span>Otomatis tandai menu Habis jika stok mencapai 0</span>
              </label>
            </div>
            <div className="flex justify-end gap-2 border-t border-[#DDD1BC] bg-[#F3EBDD] px-5 py-3.5">
              <button
                type="button"
                onClick={() => setTarget(null)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-[#DDD1BC] bg-[#FFFDF6]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] disabled:opacity-50"
              >
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </form>
        )}
      </ModalBackdrop>
    </div>
  );
};
