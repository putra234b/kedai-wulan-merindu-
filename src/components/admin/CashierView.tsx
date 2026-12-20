import React, { useMemo, useState } from 'react';
import { CheckCircle2, Printer, Search, X } from 'lucide-react';
import {
  ORDER_METHOD_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
} from '../../constants.ts';
import { confirmOrderPayment } from '../../lib/db.ts';
import {
  type Order,
  OrderStatus,
  PaymentStatus,
  type RestaurantSettings,
  type Transaction,
} from '../../types.ts';
import { formatDateTime, formatRupiah, isSameDay, toDateSafe } from '../../utils/format.ts';
import { BrandLogo } from '../BrandLogo.tsx';
import { AnimatedNumber, ModalBackdrop } from '../MotionPrimitives.tsx';

const formatRupiahRounded = (v: number) => formatRupiah(Math.round(v));

interface CashierViewProps {
  orders: Order[];
  transactions: Transaction[];
  settings: RestaurantSettings;
  cashierEmail: string;
  cashierName: string;
}

export const CashierView: React.FC<CashierViewProps> = ({
  orders,
  transactions,
  settings,
  cashierEmail,
  cashierName,
}) => {
  const [tab, setTab] = useState<'queue' | 'history'>('queue');
  const [search, setSearch] = useState('');
  const [payingOrder, setPayingOrder] = useState<Order | null>(null);
  const [amountPaid, setAmountPaid] = useState('');
  const [markCompleted, setMarkCompleted] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receiptTx, setReceiptTx] = useState<Transaction | null>(null);

  const summary = useMemo(() => {
    const today = new Date();
    const todayTx = transactions.filter((t) => {
      const d = toDateSafe(t.createdAt);
      return d ? isSameDay(d, today) : false;
    });
    const todayIncome = todayTx.reduce((sum, t) => sum + t.total, 0);
    const unpaidCount = orders.filter(
      (o) => o.paymentStatus === PaymentStatus.BELUM_BAYAR && o.status !== OrderStatus.DIBATALKAN,
    ).length;
    return { todayIncome, todayCount: todayTx.length, unpaidCount };
  }, [orders, transactions]);

  const unpaidOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders
      .filter(
        (o) =>
          o.paymentStatus === PaymentStatus.BELUM_BAYAR && o.status !== OrderStatus.DIBATALKAN,
      )
      .filter((o) => {
        if (!q) return true;
        return (
          o.orderNumber.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.tableNumber.toLowerCase().includes(q)
        );
      });
  }, [orders, search]);

  const filteredTx = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((t) => {
      if (!q) return true;
      return (
        t.transactionNumber.toLowerCase().includes(q) ||
        t.orderNumber.toLowerCase().includes(q) ||
        t.customerName.toLowerCase().includes(q)
      );
    });
  }, [transactions, search]);

  const openPaymentModal = (order: Order) => {
    setPayingOrder(order);
    setAmountPaid(String(order.total));
    setMarkCompleted(true);
    setError(null);
  };

  const parsedPaid = Number(amountPaid.replace(/\D/g, '')) || 0;
  const change = payingOrder ? parsedPaid - payingOrder.total : 0;

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingOrder) return;
    if (parsedPaid < payingOrder.total) {
      setError('Nominal diterima kurang dari total tagihan.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const { txId, transactionNumber } = await confirmOrderPayment(
        payingOrder,
        parsedPaid,
        { email: cashierEmail, name: cashierName },
        markCompleted,
      );
      const previewTx: Transaction = {
        id: txId,
        transactionNumber,
        orderId: payingOrder.id,
        orderNumber: payingOrder.orderNumber,
        customerName: payingOrder.customerName,
        orderMethod: payingOrder.orderMethod,
        tableNumber: payingOrder.tableNumber,
        paymentMethod: payingOrder.paymentMethod,
        items: payingOrder.items,
        subtotal: payingOrder.subtotal,
        total: payingOrder.total,
        amountPaid: parsedPaid,
        changeAmount: parsedPaid - payingOrder.total,
        cashierEmail,
        cashierName,
        createdAt: new Date(),
      };
      setPayingOrder(null);
      setReceiptTx(previewTx);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengonfirmasi pembayaran.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderReceiptContent = (tx: Transaction) => (
    <div className="bg-white text-[#292A24] p-6 max-w-sm mx-auto font-sans text-xs">
      <div className="text-center border-b border-dashed border-[#292A24]/30 pb-4">
        <BrandLogo src={settings.logoUrl} size="md" className="mx-auto" />
        <h3 className="mt-2.5 font-display text-base font-semibold">{settings.name}</h3>
        <p className="mt-0.5 text-[11px] text-[#5A5C50]">{settings.address}</p>
        {settings.phone && <p className="text-[11px] text-[#5A5C50]">{settings.phone}</p>}
      </div>

      <div className="py-3 border-b border-dashed border-[#292A24]/30 space-y-1">
        <div className="flex justify-between gap-2">
          <span className="text-[#5A5C50]">No. Transaksi</span>
          <span className="font-mono font-medium tabular-nums">{tx.transactionNumber}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-[#5A5C50]">No. Pesanan</span>
          <span className="font-mono tabular-nums">{tx.orderNumber}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-[#5A5C50]">Waktu</span>
          <span>{formatDateTime(tx.createdAt)}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-[#5A5C50]">Pelanggan</span>
          <span>{tx.customerName}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-[#5A5C50]">Layanan</span>
          <span>
            {ORDER_METHOD_LABELS[tx.orderMethod]}
            {tx.tableNumber ? ` · Meja ${tx.tableNumber}` : ''}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-[#5A5C50]">Kasir</span>
          <span>{tx.cashierName}</span>
        </div>
      </div>

      <table className="w-full py-3 border-b border-dashed border-[#292A24]/30">
        <thead>
          <tr className="text-[11px] text-[#5A5C50]">
            <th className="py-2 text-left font-medium">Item</th>
            <th className="py-2 text-center font-medium">Qty</th>
            <th className="py-2 text-right font-medium">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          {tx.items.map((item, idx) => (
            <tr key={`${item.menuItemId}-${idx}`}>
              <td className="py-1 pr-2">
                <p className="font-medium">{item.name}</p>
                <p className="text-[10px] text-[#5A5C50] font-mono tabular-nums">
                  @ {formatRupiah(item.price)}
                </p>
              </td>
              <td className="py-1 text-center font-mono tabular-nums">{item.quantity}</td>
              <td className="py-1 text-right font-mono tabular-nums">
                {formatRupiah(item.subtotal)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="py-3 space-y-1.5">
        <div className="flex justify-between text-sm font-semibold">
          <span>Total</span>
          <span className="font-mono tabular-nums">{formatRupiah(tx.total)}</span>
        </div>
        <div className="flex justify-between text-[#5A5C50]">
          <span>{PAYMENT_METHOD_LABELS[tx.paymentMethod]}</span>
          <span className="font-mono tabular-nums">{formatRupiah(tx.amountPaid)}</span>
        </div>
        <div className="flex justify-between text-[#5A5C50]">
          <span>Kembalian</span>
          <span className="font-mono tabular-nums">{formatRupiah(tx.changeAmount)}</span>
        </div>
      </div>

      <p className="pt-3 border-t border-dashed border-[#292A24]/30 text-center text-[11px] text-[#5A5C50]">
        Terima kasih telah berkunjung ke {settings.name}.
      </p>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 no-print">
        <div className="rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] p-5">
          <p className="text-xs text-[#5A5C50]">Pemasukan Hari Ini</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#234D35] tabular-nums">
            <AnimatedNumber value={summary.todayIncome} formatter={formatRupiahRounded} />
          </p>
        </div>
        <div className="rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] p-5">
          <p className="text-xs text-[#5A5C50]">Transaksi Lunas Hari Ini</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#292A24] tabular-nums">
            <AnimatedNumber value={summary.todayCount} />
          </p>
        </div>
        <div className="rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] p-5">
          <p className="text-xs text-[#5A5C50]">Menunggu Pembayaran</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#8B5A1B] tabular-nums">
            <AnimatedNumber value={summary.unpaidCount} />
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div className="inline-flex rounded-lg border border-[#DDD1BC] bg-[#FFFDF6] p-1 self-start">
          <button
            type="button"
            onClick={() => setTab('queue')}
            className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'queue' ? 'bg-[#234D35] text-[#FFFDF6]' : 'text-[#5A5C50] hover:text-[#292A24]'
            }`}
          >
            Belum Bayar ({unpaidOrders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'history'
                ? 'bg-[#234D35] text-[#FFFDF6]'
                : 'text-[#5A5C50] hover:text-[#292A24]'
            }`}
          >
            Riwayat Transaksi ({transactions.length})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5A5C50]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nomor pesanan / nama..."
            className="w-full rounded-lg border border-[#DDD1BC] bg-[#FFFDF6] pl-10 pr-4 py-2 text-sm text-[#292A24]"
          />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] overflow-hidden no-print">
        {tab === 'queue' ? (
          unpaidOrders.length === 0 ? (
            <div className="p-12 text-center text-sm text-[#5A5C50]">
              Semua pesanan aktif telah dibayar atau belum ada pesanan masuk.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#DDD1BC] bg-[#F3EBDD]/70 text-xs text-[#5A5C50]">
                  <tr>
                    <th className="px-6 py-3 font-medium">Nomor Pesanan</th>
                    <th className="px-4 py-3 font-medium">Pelanggan</th>
                    <th className="px-4 py-3 font-medium">Layanan</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Metode Bayar</th>
                    <th className="px-4 py-3 font-medium text-right">Total</th>
                    <th className="px-6 py-3 font-medium text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE0CE]">
                  {unpaidOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-[#F3EBDD]/50 transition-colors">
                      <td className="px-6 py-3 font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                        {o.orderNumber}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">{o.customerName}</td>
                      <td className="px-4 py-3 text-[#5A5C50] whitespace-nowrap">
                        {ORDER_METHOD_LABELS[o.orderMethod]}
                        {o.tableNumber ? ` · Meja ${o.tableNumber}` : ''}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#5A5C50] whitespace-nowrap">
                        {ORDER_STATUS_LABELS[o.status]}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#5A5C50] whitespace-nowrap">
                        {PAYMENT_METHOD_LABELS[o.paymentMethod]}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                        {formatRupiah(o.total)}
                      </td>
                      <td className="px-6 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openPaymentModal(o)}
                          className="px-3.5 py-1.5 text-xs font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B]"
                        >
                          Proses Bayar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : filteredTx.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#5A5C50]">
            Belum ada riwayat transaksi yang tercatat.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#DDD1BC] bg-[#F3EBDD]/70 text-xs text-[#5A5C50]">
                <tr>
                  <th className="px-6 py-3 font-medium">No. Transaksi</th>
                  <th className="px-4 py-3 font-medium">No. Pesanan</th>
                  <th className="px-4 py-3 font-medium">Pelanggan</th>
                  <th className="px-4 py-3 font-medium">Waktu</th>
                  <th className="px-4 py-3 font-medium">Kasir</th>
                  <th className="px-4 py-3 font-medium text-right">Total</th>
                  <th className="px-6 py-3 font-medium text-right">Struk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE0CE]">
                {filteredTx.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#F3EBDD]/50 transition-colors">
                    <td className="px-6 py-3 font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                      {tx.transactionNumber}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#5A5C50] tabular-nums whitespace-nowrap">
                      {tx.orderNumber}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{tx.customerName}</td>
                    <td className="px-4 py-3 text-xs text-[#5A5C50] whitespace-nowrap">
                      {formatDateTime(tx.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5A5C50] whitespace-nowrap">
                      {tx.cashierName}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                      {formatRupiah(tx.total)}
                    </td>
                    <td className="px-6 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setReceiptTx(tx)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#DDD1BC] hover:bg-[#EAE0CE]"
                      >
                        <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Struk</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Payment Confirmation Modal */}
      <ModalBackdrop
        open={Boolean(payingOrder)}
        onClose={() => setPayingOrder(null)}
        maxWidthClass="max-w-md"
      >
        {payingOrder && (
          <form
            onSubmit={handleConfirmPayment}
            className="w-full rounded-2xl bg-[#FFFDF6] border border-[#DDD1BC] shadow-xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-[#DDD1BC] px-6 py-4">
              <h3 className="font-display text-lg font-semibold text-[#183B2B]">
                Konfirmasi Pembayaran
              </h3>
              <button
                type="button"
                onClick={() => setPayingOrder(null)}
                aria-label="Tutup"
                className="p-1 text-[#5A5C50] hover:text-[#292A24]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="rounded-lg border border-[#DDD1BC] bg-[#F3EBDD] p-4 space-y-1 text-xs">
                <p className="font-mono font-semibold text-[#292A24]">{payingOrder.orderNumber}</p>
                <p className="text-[#5A5C50]">
                  {payingOrder.customerName} · {PAYMENT_METHOD_LABELS[payingOrder.paymentMethod]}
                </p>
                <p className="pt-2 font-mono text-xl font-semibold text-[#234D35] tabular-nums">
                  {formatRupiah(payingOrder.total)}
                </p>
              </div>

              {error && (
                <p className="rounded-lg border border-[#9B2C2C]/30 bg-red-50 px-3 py-2 text-xs text-[#9B2C2C]">
                  {error}
                </p>
              )}

              <div>
                <label className="block text-xs font-medium text-[#292A24] mb-1.5">
                  Nominal Diterima (Rp)
                </label>
                <input
                  type="number"
                  min={payingOrder.total}
                  required
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                  className="w-full rounded-lg border border-[#DDD1BC] bg-[#FFFDF6] px-3.5 py-2.5 font-mono text-sm tabular-nums"
                />
                <div className="mt-2 flex flex-wrap gap-2">
                  {[
                    payingOrder.total,
                    Math.ceil(payingOrder.total / 50000) * 50000,
                    Math.ceil(payingOrder.total / 100000) * 100000,
                  ]
                    .filter((v, i, arr) => arr.indexOf(v) === i)
                    .map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setAmountPaid(String(preset))}
                        className="px-2.5 py-1 text-xs font-mono rounded-md border border-[#DDD1BC] hover:bg-[#EAE0CE] tabular-nums"
                      >
                        {preset === payingOrder.total ? 'Uang Pas' : formatRupiah(preset)}
                      </button>
                    ))}
                </div>
              </div>

              <div className="flex items-center justify-between text-sm pt-2 border-t border-[#EAE0CE]">
                <span className="text-[#5A5C50]">Kembalian</span>
                <span className="font-mono font-semibold text-[#292A24] tabular-nums">
                  {change >= 0 ? formatRupiah(change) : 'Kurang'}
                </span>
              </div>

              <label className="flex items-center gap-2.5 text-xs text-[#292A24] cursor-pointer">
                <input
                  type="checkbox"
                  checked={markCompleted}
                  onChange={(e) => setMarkCompleted(e.target.checked)}
                  className="rounded border-[#DDD1BC] accent-[#234D35]"
                />
                <span>Tandai status pesanan menjadi Selesai</span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[#DDD1BC] bg-[#F3EBDD] px-6 py-4">
              <button
                type="button"
                onClick={() => setPayingOrder(null)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-[#DDD1BC] bg-[#FFFDF6] hover:bg-[#EAE0CE]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting || parsedPaid < payingOrder.total}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>{submitting ? 'Menyimpan...' : 'Verifikasi & Cetak Struk'}</span>
              </button>
            </div>
          </form>
        )}
      </ModalBackdrop>

      {/* Receipt Preview Modal */}
      <ModalBackdrop
        open={Boolean(receiptTx)}
        onClose={() => setReceiptTx(null)}
        maxWidthClass="max-w-md"
      >
        {receiptTx && (
          <div className="w-full rounded-2xl bg-[#FFFDF6] border border-[#DDD1BC] shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-[#DDD1BC] px-5 py-3.5">
              <h3 className="font-display text-base font-semibold text-[#183B2B]">
                Bukti Pembayaran
              </h3>
              <button
                type="button"
                onClick={() => setReceiptTx(null)}
                aria-label="Tutup"
                className="p-1 text-[#5A5C50] hover:text-[#292A24]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-4 bg-[#F3EBDD]">
              <div className="border border-[#DDD1BC] rounded-lg overflow-hidden">
                {renderReceiptContent(receiptTx)}
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-[#DDD1BC] px-5 py-3.5 bg-[#FFFDF6]">
              <button
                type="button"
                onClick={() => setReceiptTx(null)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-[#DDD1BC] hover:bg-[#EAE0CE]"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B]"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span>Cetak / Simpan PDF</span>
              </button>
            </div>
          </div>
        )}
      </ModalBackdrop>

      {receiptTx && <div className="print-only">{renderReceiptContent(receiptTx)}</div>}
    </div>
  );
};
