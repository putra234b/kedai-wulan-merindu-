import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Database, Download, FileText } from 'lucide-react';
import {
  ORDER_METHOD_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from '../../constants.ts';
import {
  type Category,
  type DiningTable,
  type GalleryItem,
  type MenuItem,
  type Order,
  OrderMethod,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  type RestaurantSettings,
  type StockLog,
  type Transaction,
} from '../../types.ts';
import {
  downloadCsv,
  downloadJson,
  formatDateTime,
  formatRupiah,
  toDateSafe,
} from '../../utils/format.ts';
import { AnimatedNumber } from '../MotionPrimitives.tsx';

const formatRupiahRounded = (v: number) => formatRupiah(Math.round(v));

type Period = 'daily' | 'weekly' | 'monthly' | 'all';

function filterByPeriod<T extends { createdAt?: Order['createdAt'] }>(
  list: T[],
  period: Period,
): T[] {
  if (period === 'all') return list;
  const now = new Date();
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  if (period === 'weekly') start.setDate(now.getDate() - 6);
  if (period === 'monthly') start.setDate(now.getDate() - 29);

  return list.filter((item) => {
    const d = toDateSafe(item.createdAt);
    return d ? d >= start : false;
  });
}

const PERIOD_LABELS: Record<Period, string> = {
  daily: 'Hari Ini',
  weekly: '7 Hari Terakhir',
  monthly: '30 Hari Terakhir',
  all: 'Semua Waktu',
};

export const SalesReportView: React.FC<{
  orders: Order[];
  settings: RestaurantSettings;
}> = ({ orders, settings }) => {
  const [period, setPeriod] = useState<Period>('monthly');

  const scopedOrders = useMemo(
    () => filterByPeriod(orders, period).filter((o) => o.status !== OrderStatus.DIBATALKAN),
    [orders, period],
  );

  const stats = useMemo(() => {
    const totalSales = scopedOrders.reduce((s, o) => s + o.total, 0);
    const totalTx = scopedOrders.length;
    const totalItems = scopedOrders.reduce((s, o) => s + o.itemCount, 0);
    const avgOrder = totalTx > 0 ? totalSales / totalTx : 0;
    return { totalSales, totalTx, totalItems, avgOrder };
  }, [scopedOrders]);

  const byMethod = useMemo(() => {
    return Object.values(OrderMethod).map((method) => {
      const list = scopedOrders.filter((o) => o.orderMethod === method);
      return {
        method: ORDER_METHOD_LABELS[method],
        count: list.length,
        total: list.reduce((s, o) => s + o.total, 0),
      };
    });
  }, [scopedOrders]);

  const topMenus = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; revenue: number }>();
    scopedOrders.forEach((o) => {
      o.items.forEach((i) => {
        const curr = map.get(i.menuItemId) || { name: i.name, qty: 0, revenue: 0 };
        curr.qty += i.quantity;
        curr.revenue += i.subtotal;
        map.set(i.menuItemId, curr);
      });
    });
    return Array.from(map.values()).sort((a, b) => b.qty - a.qty);
  }, [scopedOrders]);

  const handleExportCsv = () => {
    downloadCsv(
      `laporan-penjualan-${period}-${new Date().toISOString().slice(0, 10)}.csv`,
      ['No Pesanan', 'Waktu', 'Pelanggan', 'Metode', 'Meja', 'Item', 'Status', 'Pembayaran', 'Total'],
      scopedOrders.map((o) => [
        o.orderNumber,
        formatDateTime(o.createdAt),
        o.customerName,
        ORDER_METHOD_LABELS[o.orderMethod],
        o.tableNumber || '-',
        o.itemCount,
        ORDER_STATUS_LABELS[o.status],
        PAYMENT_STATUS_LABELS[o.paymentStatus],
        o.total,
      ]),
    );
  };

  const handleExportPdf = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text(`${settings.name} — Laporan Penjualan`, 14, 18);
    doc.setFontSize(10);
    doc.text(`Periode: ${PERIOD_LABELS[period]} · Dicetak: ${formatDateTime(new Date())}`, 14, 25);
    doc.text(
      `Total Penjualan: ${formatRupiah(stats.totalSales)} | Transaksi: ${stats.totalTx} | Item Terjual: ${stats.totalItems}`,
      14,
      32,
    );
    autoTable(doc, {
      startY: 38,
      head: [['No Pesanan', 'Waktu', 'Pelanggan', 'Metode', 'Status', 'Total']],
      body: scopedOrders.map((o) => [
        o.orderNumber,
        formatDateTime(o.createdAt),
        o.customerName,
        ORDER_METHOD_LABELS[o.orderMethod],
        ORDER_STATUS_LABELS[o.status],
        formatRupiah(o.total),
      ]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [35, 77, 53] },
    });
    doc.save(`laporan-penjualan-${period}-${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex rounded-lg border border-[#DDD1BC] bg-[#FFFDF6] p-1 self-start overflow-x-auto max-w-full">
          {(Object.keys(PERIOD_LABELS) as Period[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                period === p ? 'bg-[#234D35] text-[#FFFDF6]' : 'text-[#5A5C50] hover:text-[#292A24]'
              }`}
            >
              {PERIOD_LABELS[p]}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#DDD1BC] bg-[#FFFDF6] hover:bg-[#EAE0CE] whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export PDF</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Penjualan', raw: stats.totalSales, isCurrency: true },
          { label: 'Total Transaksi', raw: stats.totalTx, isCurrency: false },
          { label: 'Item Terjual', raw: stats.totalItems, isCurrency: false },
          { label: 'Rata-rata Pesanan', raw: stats.avgOrder, isCurrency: true },
        ].map((k) => (
          <div key={k.label} className="rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] p-5">
            <p className="text-xs text-[#5A5C50]">{k.label}</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-[#183B2B] tabular-nums">
              <AnimatedNumber
                value={k.raw}
                formatter={k.isCurrency ? formatRupiahRounded : undefined}
              />
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] p-6">
          <h3 className="font-display text-lg font-semibold text-[#183B2B] mb-4">
            Pendapatan per Metode Pemesanan
          </h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byMethod}>
                <CartesianGrid strokeDasharray="3 3" stroke="#DDD1BC" vertical={false} />
                <XAxis dataKey="method" tick={{ fontSize: 11, fill: '#5A5C50' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#5A5C50' }}
                  axisLine={false}
                  tickLine={false}
                  width={70}
                  tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}rb` : String(v))}
                />
                <Tooltip
                  formatter={(value) => [formatRupiah(Number(value ?? 0)), 'Pendapatan']}
                  contentStyle={{
                    backgroundColor: '#FFFDF6',
                    borderColor: '#C5A46D',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                    color: '#292A24',
                  }}
                />
                <Bar dataKey="total" fill="#234D35" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] p-6">
          <h3 className="font-display text-lg font-semibold mb-4">Menu Terlaris</h3>
          {topMenus.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#5A5C50]">Belum ada data pada periode ini.</p>
          ) : (
            <ul className="divide-y divide-[#EAE0CE] max-h-60 overflow-y-auto">
              {topMenus.map((m, idx) => (
                <li key={m.name} className="py-2.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-[#292A24] truncate pr-2">
                    {idx + 1}. {m.name}
                  </span>
                  <span className="font-mono text-[#5A5C50] tabular-nums whitespace-nowrap">
                    {m.qty}× · {formatRupiah(m.revenue)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#DDD1BC]">
          <h3 className="font-display text-base font-semibold text-[#183B2B]">Rekap Transaksi Pesanan</h3>
        </div>
        {scopedOrders.length === 0 ? (
          <p className="p-10 text-center text-sm text-[#5A5C50]">
            Belum ada pesanan pada periode ini.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#DDD1BC] bg-[#F3EBDD]/70 text-[#5A5C50]">
                <tr>
                  <th className="px-6 py-3 font-medium">No. Pesanan</th>
                  <th className="px-4 py-3 font-medium">Waktu</th>
                  <th className="px-4 py-3 font-medium">Pelanggan</th>
                  <th className="px-4 py-3 font-medium">Metode</th>
                  <th className="px-4 py-3 font-medium">Pembayaran</th>
                  <th className="px-6 py-3 font-medium text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE0CE]">
                {scopedOrders.map((o) => (
                  <tr key={o.id}>
                    <td className="px-6 py-3 font-mono font-semibold tabular-nums whitespace-nowrap">
                      {o.orderNumber}
                    </td>
                    <td className="px-4 py-3 text-[#5A5C50] whitespace-nowrap">
                      {formatDateTime(o.createdAt)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{o.customerName}</td>
                    <td className="px-4 py-3 text-[#5A5C50] whitespace-nowrap">
                      {ORDER_METHOD_LABELS[o.orderMethod]}
                    </td>
                    <td className="px-4 py-3 text-[#5A5C50] whitespace-nowrap">
                      {PAYMENT_STATUS_LABELS[o.paymentStatus]}
                    </td>
                    <td className="px-6 py-3 text-right font-mono font-semibold tabular-nums whitespace-nowrap">
                      {formatRupiah(o.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*                               FINANCE REPORT                               */
/* -------------------------------------------------------------------------- */

interface FinanceReportViewProps {
  orders: Order[];
  transactions: Transaction[];
  settings: RestaurantSettings;
  categories: Category[];
  menuItems: MenuItem[];
  tables: DiningTable[];
  galleryItems: GalleryItem[];
  stockLogs: StockLog[];
}

export const FinanceReportView: React.FC<FinanceReportViewProps> = ({
  orders,
  transactions,
  settings,
  categories,
  menuItems,
  tables,
  galleryItems,
  stockLogs,
}) => {
  const [period, setPeriod] = useState<Period>('monthly');

  const scopedOrders = useMemo(() => filterByPeriod(orders, period), [orders, period]);
  const scopedTx = useMemo(() => filterByPeriod(transactions, period), [transactions, period]);

  const totals = useMemo(() => {
    const paid = scopedTx.reduce((s, t) => s + t.total, 0);
    const unpaid = scopedOrders
      .filter(
        (o) =>
          o.paymentStatus === PaymentStatus.BELUM_BAYAR && o.status !== OrderStatus.DIBATALKAN,
      )
      .reduce((s, o) => s + o.total, 0);
    const cancelled = scopedOrders
      .filter((o) => o.status === OrderStatus.DIBATALKAN)
      .reduce((s, o) => s + o.total, 0);
    const kasir = scopedTx
      .filter((t) => t.paymentMethod === PaymentMethod.BAYAR_DI_KASIR)
      .reduce((s, t) => s + t.total, 0);
    const cod = scopedTx
      .filter((t) => t.paymentMethod === PaymentMethod.COD)
      .reduce((s, t) => s + t.total, 0);
    return { paid, unpaid, cancelled, kasir, cod };
  }, [scopedOrders, scopedTx]);

  const handleBackup = () => {
    downloadJson(`backup-kedai-wulan-merindu-${new Date().toISOString().slice(0, 10)}.json`, {
      exportedAt: new Date().toISOString(),
      restaurant: settings.name,
      settings,
      categories,
      menuItems,
      tables,
      galleryItems,
      orders,
      transactions,
      stockLogs,
    });
  };

  const handleExportCsv = () => {
    downloadCsv(
      `laporan-keuangan-${period}-${new Date().toISOString().slice(0, 10)}.csv`,
      ['No Transaksi', 'No Pesanan', 'Waktu', 'Pelanggan', 'Metode Bayar', 'Kasir', 'Total', 'Diterima', 'Kembalian'],
      scopedTx.map((t) => [
        t.transactionNumber,
        t.orderNumber,
        formatDateTime(t.createdAt),
        t.customerName,
        PAYMENT_METHOD_LABELS[t.paymentMethod],
        t.cashierName,
        t.total,
        t.amountPaid,
        t.changeAmount,
      ]),
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex rounded-lg border border-[#DDD1BC] bg-[#FFFDF6] p-1 self-start overflow-x-auto max-w-full">
          {(Object.keys(PERIOD_LABELS) as Period[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                period === p ? 'bg-[#234D35] text-[#FFFDF6]' : 'text-[#5A5C50] hover:text-[#292A24]'
              }`}
            >
              {PERIOD_LABELS[p]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#DDD1BC] bg-[#FFFDF6] hover:bg-[#EAE0CE] whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={handleBackup}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] whitespace-nowrap"
          >
            <Database className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Backup Database JSON</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          { label: 'Pemasukan Lunas', raw: totals.paid },
          { label: 'Bayar di Kasir', raw: totals.kasir },
          { label: 'COD (Delivery)', raw: totals.cod },
          { label: 'Belum Dibayar', raw: totals.unpaid },
          { label: 'Dibatalkan', raw: totals.cancelled },
        ].map((k) => (
          <div key={k.label} className="rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] p-5">
            <p className="text-xs text-[#5A5C50]">{k.label}</p>
            <p className="mt-2 font-mono text-xl font-semibold text-[#183B2B] tabular-nums">
              <AnimatedNumber value={k.raw} formatter={formatRupiahRounded} />
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#DDD1BC]">
          <h3 className="font-display text-base font-semibold text-[#183B2B]">Riwayat Pembayaran Terverifikasi</h3>
        </div>
        {scopedTx.length === 0 ? (
          <p className="p-10 text-center text-sm text-[#5A5C50]">
            Belum ada pembayaran terverifikasi pada periode ini.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#DDD1BC] bg-[#F3EBDD]/70 text-[#5A5C50]">
                <tr>
                  <th className="px-6 py-3 font-medium">No. Transaksi</th>
                  <th className="px-4 py-3 font-medium">Waktu</th>
                  <th className="px-4 py-3 font-medium">Pelanggan</th>
                  <th className="px-4 py-3 font-medium">Metode</th>
                  <th className="px-4 py-3 font-medium">Kasir</th>
                  <th className="px-6 py-3 font-medium text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE0CE]">
                {scopedTx.map((t) => (
                  <tr key={t.id}>
                    <td className="px-6 py-3 font-mono font-semibold tabular-nums whitespace-nowrap">
                      {t.transactionNumber}
                    </td>
                    <td className="px-4 py-3 text-[#5A5C50] whitespace-nowrap">
                      {formatDateTime(t.createdAt)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{t.customerName}</td>
                    <td className="px-4 py-3 text-[#5A5C50] whitespace-nowrap">
                      {PAYMENT_METHOD_LABELS[t.paymentMethod]}
                    </td>
                    <td className="px-4 py-3 text-[#5A5C50] whitespace-nowrap">{t.cashierName}</td>
                    <td className="px-6 py-3 text-right font-mono font-semibold text-[#234D35] tabular-nums whitespace-nowrap">
                      {formatRupiah(t.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
