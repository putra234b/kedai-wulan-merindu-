import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { AlertTriangle, Download, ExternalLink, Printer, QrCode } from 'lucide-react';
import { saveSettings, toggleTableActive } from '../../lib/db.ts';
import { type DiningTable, type RestaurantSettings, StaffRole } from '../../types.ts';
import { normalizeProductionBaseUrl } from '../../utils/format.ts';
import { BrandLogo } from '../BrandLogo.tsx';

interface QRCodeViewProps {
  tables: DiningTable[];
  settings: RestaurantSettings;
  role: StaffRole;
  onTestTable: (tableNumber: string) => void;
}

export const QRCodeView: React.FC<QRCodeViewProps> = ({
  tables,
  settings,
  role,
  onTestTable,
}) => {
  const [domainInput, setDomainInput] = useState(settings.productionUrl || '');
  const [savingDomain, setSavingDomain] = useState(false);
  const [domainMsg, setDomainMsg] = useState<string | null>(null);
  const [qrMap, setQrMap] = useState<Record<string, string>>({});
  const [printTarget, setPrintTarget] = useState<DiningTable | 'ALL' | null>(null);

  useEffect(() => {
    setDomainInput(settings.productionUrl || '');
  }, [settings.productionUrl]);

  const { baseUrl, isPreviewOrLocal } = normalizeProductionBaseUrl(domainInput || settings.productionUrl);

  useEffect(() => {
    let cancelled = false;
    const generateAll = async () => {
      const next: Record<string, string> = {};
      for (const t of tables) {
        const targetUrl = `${baseUrl}/?meja=${encodeURIComponent(t.number)}`;
        try {
          next[t.id] = await QRCode.toDataURL(targetUrl, {
            width: 512,
            margin: 1,
            color: { dark: '#183B2B', light: '#FFFFFF' },
            errorCorrectionLevel: 'H',
          });
        } catch {
          next[t.id] = '';
        }
      }
      if (!cancelled) setQrMap(next);
    };
    void generateAll();
    return () => {
      cancelled = true;
    };
  }, [tables, baseUrl]);

  const handleSaveDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingDomain(true);
    setDomainMsg(null);
    try {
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
        productionUrl: domainInput.trim().replace(/\/+$/, ''),
        stockEnabled: settings.stockEnabled,
        initialized: settings.initialized,
      });
      setDomainMsg('Domain produksi QR Code berhasil disimpan.');
    } catch (err) {
      setDomainMsg(err instanceof Error ? err.message : 'Gagal menyimpan domain.');
    } finally {
      setSavingDomain(false);
    }
  };

  const downloadRawQr = (table: DiningTable) => {
    const dataUrl = qrMap[table.id];
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `qr-${table.label.toLowerCase().replace(/\s+/g, '-')}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const downloadTableSticker = async (table: DiningTable) => {
    const qrDataUrl = qrMap[table.id];
    if (!qrDataUrl) return;

    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 1260;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Warm ivory background
    ctx.fillStyle = '#F3EBDD';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Outer deep green frame
    ctx.strokeStyle = '#183B2B';
    ctx.lineWidth = 24;
    ctx.strokeRect(32, 32, canvas.width - 64, canvas.height - 64);

    // Subtle gold inner hairline
    ctx.strokeStyle = '#C5A46D';
    ctx.lineWidth = 3;
    ctx.strokeRect(58, 58, canvas.width - 116, canvas.height - 116);

    // Top forest green header band
    ctx.fillStyle = '#234D35';
    ctx.fillRect(58, 58, canvas.width - 116, 250);

    // Helper to load image
    const loadImg = (src: string) =>
      new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });

    // Logo centered in circular ivory badge overlapping header bottom
    const logoImg = await loadImg(settings.logoUrl);
    ctx.save();
    ctx.beginPath();
    ctx.arc(canvas.width / 2, 185, 86, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#C5A46D';
    ctx.stroke();
    ctx.clip();
    if (logoImg) {
      ctx.drawImage(logoImg, canvas.width / 2 - 78, 107, 156, 156);
    }
    ctx.restore();

    // Restaurant name
    ctx.fillStyle = '#292A24';
    ctx.textAlign = 'center';
    ctx.font = '600 44px Georgia, serif';
    ctx.fillText(settings.name, canvas.width / 2, 385);

    ctx.fillStyle = '#79563B';
    ctx.font = '500 24px sans-serif';
    ctx.fillText('Pindai untuk Melihat Menu & Memesan', canvas.width / 2, 430);

    // QR card
    const qrImg = await loadImg(qrDataUrl);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(195, 480, 510, 510);
    ctx.strokeStyle = '#DDD1BC';
    ctx.lineWidth = 3;
    ctx.strokeRect(195, 480, 510, 510);
    if (qrImg) {
      ctx.drawImage(qrImg, 225, 510, 450, 450);
    }

    // Table label
    ctx.fillStyle = '#183B2B';
    ctx.font = '700 72px Georgia, serif';
    ctx.fillText(table.label.toUpperCase(), canvas.width / 2, 1095);

    // Footer instruction
    ctx.fillStyle = '#5A5C50';
    ctx.font = '400 22px sans-serif';
    ctx.fillText('Sipayung, Cipanas, Lebak, Banten · Bayar di Kasir', canvas.width / 2, 1152);

    const out = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = out;
    a.download = `stiker-${table.label.toLowerCase().replace(/\s+/g, '-')}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const triggerPrint = (target: DiningTable | 'ALL') => {
    setPrintTarget(target);
    window.setTimeout(() => {
      window.print();
    }, 120);
  };

  const printList = printTarget === 'ALL' ? tables.filter((t) => t.isActive) : printTarget ? [printTarget] : [];

  return (
    <div className="space-y-6">
      {/* Domain Config */}
      <div className="rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] p-6 no-print">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <form onSubmit={handleSaveDomain} className="flex-1 max-w-2xl">
            <label className="block text-xs font-medium text-[#292A24] mb-1.5">
              Domain Website Produksi (Tujuan QR Code)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                value={domainInput}
                onChange={(e) => setDomainInput(e.target.value)}
                disabled={role !== StaffRole.OWNER}
                placeholder="https://kedaiwulanmerindu.com"
                className="flex-1 rounded-lg border border-[#DDD1BC] bg-[#F3EBDD] px-3.5 py-2 text-sm text-[#292A24] disabled:opacity-70"
              />
              {role === StaffRole.OWNER && (
                <button
                  type="submit"
                  disabled={savingDomain}
                  className="px-4 py-2 text-xs font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] disabled:opacity-50 whitespace-nowrap"
                >
                  {savingDomain ? 'Menyimpan...' : 'Simpan Domain'}
                </button>
              )}
            </div>
            <p className="mt-1.5 text-xs text-[#5A5C50]">
              Contoh tautan aktif:{' '}
              <code className="font-mono text-[#292A24]">{baseUrl}/?meja=01</code>
            </p>
            {domainMsg && <p className="mt-1 text-xs text-[#234D35]">{domainMsg}</p>}
          </form>

          <button
            type="button"
            onClick={() => triggerPrint('ALL')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-lg border border-[#234D35] text-[#234D35] hover:bg-[#E5ECE5] whitespace-nowrap self-start lg:self-end"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Cetak Semua Stiker Meja</span>
          </button>
        </div>

        {isPreviewOrLocal && (
          <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-[#C5A46D]/40 bg-[#F6EFE1] px-4 py-3 text-xs text-[#79563B]">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              QR Code saat ini menggunakan alamat preview/lokal. Sebelum mencetak stiker untuk meja
              restoran, pastikan Owner mengisi domain website produksi resmi di atas.
            </span>
          </div>
        )}
      </div>

      {/* Table QR Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-5 no-print">
        {tables.map((table) => (
          <article
            key={table.id}
            className={`rounded-2xl border bg-[#FFFDF6] p-5 flex flex-col transition-shadow hover:shadow-sm ${
              table.isActive ? 'border-[#DDD1BC]' : 'border-[#DDD1BC] opacity-65'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#292A24]">{table.label}</h3>
                <p className="text-xs text-[#5A5C50]">
                  {table.area} · {table.capacity} kursi
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleTableActive(table.id, !table.isActive)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                  table.isActive
                    ? 'border-[#234D35]/30 bg-[#E5ECE5] text-[#234D35]'
                    : 'border-[#DDD1BC] bg-[#EAE0CE] text-[#5A5C50]'
                }`}
              >
                {table.isActive ? 'Aktif' : 'Nonaktif'}
              </button>
            </div>

            <div className="my-4 flex items-center justify-center rounded-xl border border-[#DDD1BC] bg-white p-4 aspect-square">
              {qrMap[table.id] ? (
                <img
                  src={qrMap[table.id]}
                  alt={`QR Code ${table.label}`}
                  className="w-full h-full object-contain"
                />
              ) : (
                <QrCode className="w-12 h-12 text-[#5A5C50]/40" aria-hidden="true" />
              )}
            </div>

            <div className="mt-auto grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => downloadRawQr(table)}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-medium rounded-lg border border-[#DDD1BC] hover:bg-[#EAE0CE] whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>QR PNG</span>
              </button>
              <button
                type="button"
                onClick={() => downloadTableSticker(table)}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Stiker</span>
              </button>
              <button
                type="button"
                onClick={() => triggerPrint(table)}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-medium rounded-lg border border-[#DDD1BC] hover:bg-[#EAE0CE] whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Cetak</span>
              </button>
              <button
                type="button"
                onClick={() => onTestTable(table.number)}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-medium rounded-lg border border-[#DDD1BC] hover:bg-[#EAE0CE] whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Uji Meja</span>
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Printable Table Sticker Sheet */}
      {printList.length > 0 && (
        <div className="print-only p-4">
          <div className="grid grid-cols-2 gap-6">
            {printList.map((table) => (
              <div
                key={table.id}
                className="print-break-inside-avoid border-4 border-[#183B2B] rounded-xl p-6 text-center bg-[#F3EBDD]"
              >
                <BrandLogo src={settings.logoUrl} size="lg" className="mx-auto" />
                <h2 className="mt-3 font-display text-xl font-semibold text-[#292A24]">
                  {settings.name}
                </h2>
                <p className="text-xs text-[#79563B] mt-0.5">
                  Pindai untuk Melihat Menu &amp; Memesan
                </p>
                {qrMap[table.id] && (
                  <img
                    src={qrMap[table.id]}
                    alt={`QR ${table.label}`}
                    className="w-48 h-48 mx-auto my-4 bg-white p-2 border border-[#DDD1BC]"
                  />
                )}
                <p className="font-display text-3xl font-bold text-[#183B2B] tracking-wide">
                  {table.label.toUpperCase()}
                </p>
                <p className="mt-1 text-[11px] text-[#5A5C50]">
                  Sipayung, Cipanas, Lebak, Banten · Bayar di Kasir
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
