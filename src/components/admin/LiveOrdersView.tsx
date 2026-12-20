import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, BellOff, Search } from 'lucide-react';
import {
  ORDER_METHOD_LABELS,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TONE,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_TONE,
} from '../../constants.ts';
import { updateOrderStatus } from '../../lib/db.ts';
import { type Order, OrderStatus } from '../../types.ts';
import { formatDateTime, formatElapsed, formatRupiah } from '../../utils/format.ts';
import { SafeImage } from '../BrandLogo.tsx';
import { EASE_OUT_EXPO } from '../MotionPrimitives.tsx';

interface LiveOrdersViewProps {
  orders: Order[];
  soundEnabled: boolean;
  onToggleSound: () => void;
}

const NEXT_ACTION: Partial<Record<OrderStatus, { label: string; next: OrderStatus }>> = {
  [OrderStatus.PESANAN_BARU]: { label: 'Konfirmasi Pesanan', next: OrderStatus.DIKONFIRMASI },
  [OrderStatus.DIKONFIRMASI]: { label: 'Kirim ke Dapur', next: OrderStatus.SEDANG_DIMASAK },
  [OrderStatus.SEDANG_DIMASAK]: { label: 'Tandai Siap Disajikan', next: OrderStatus.SIAP_DISAJIKAN },
  [OrderStatus.SIAP_DISAJIKAN]: { label: 'Selesaikan Pesanan', next: OrderStatus.SELESAI },
};

export const LiveOrdersView: React.FC<LiveOrdersViewProps> = ({
  orders,
  soundEnabled,
  onToggleSound,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | OrderStatus>('ALL');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const counts = useMemo(() => {
    const map: Record<string, number> = { ALL: orders.length };
    Object.values(OrderStatus).forEach((s) => {
      map[s] = 0;
    });
    orders.forEach((o) => {
      map[o.status] = (map[o.status] || 0) + 1;
    });
    return map;
  }, [orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders
      .filter((o) => (statusFilter === 'ALL' ? true : o.status === statusFilter))
      .filter((o) => {
        if (!q) return true;
        return (
          o.orderNumber.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.tableNumber.toLowerCase().includes(q) ||
          o.customerPhone.toLowerCase().includes(q)
        );
      });
  }, [orders, statusFilter, search]);

  const handleStatusChange = async (order: Order, next: OrderStatus) => {
    setError(null);
    setBusyId(order.id);
    try {
      await updateOrderStatus(order, next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui status pesanan.');
    } finally {
      setBusyId(null);
    }
  };

  const tabs: { id: 'ALL' | OrderStatus; label: string }[] = [
    { id: 'ALL', label: `Semua (${counts.ALL})` },
    ...Object.values(OrderStatus).map((st) => ({
      id: st,
      label: `${ORDER_STATUS_LABELS[st]} (${counts[st] || 0})`,
    })),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative w-full md:w-88">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#79563B]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nomor pesanan, nama, meja..."
            className="w-full rounded-xl border border-[#DDD1BC] bg-[#FFFDF6] pl-10 pr-4 py-2.5 text-sm text-[#292A24]"
          />
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          className="inline-flex items-center gap-2 self-start md:self-auto px-4 py-2.5 text-xs font-medium rounded-xl border border-[#DDD1BC] bg-[#FFFDF6] text-[#292A24] hover:bg-[#EFE5D3] transition-colors whitespace-nowrap"
        >
          {soundEnabled ? (
            <>
              <Bell className="w-4 h-4 text-[#234D35]" aria-hidden="true" />
              <span>Suara Notifikasi Aktif</span>
            </>
          ) : (
            <>
              <BellOff className="w-4 h-4 text-[#5A5C50]" aria-hidden="true" />
              <span>Suara Notifikasi Mati</span>
            </>
          )}
        </button>
      </div>

      {/* Animated Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {tabs.map((tab) => {
          const active = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`relative px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'text-[#FFFDF6]'
                  : 'bg-[#FFFDF6] border border-[#DDD1BC] text-[#5A5C50] hover:text-[#183B2B]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="order-filter-tab"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  className="absolute inset-0 rounded-lg bg-[#234D35]"
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="rounded-xl border border-[#9B2C2C]/30 bg-red-50 px-4 py-3 text-xs text-[#9B2C2C]">
          {error}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] p-12 text-center text-sm text-[#5A5C50]">
          Tidak ada pesanan pada filter ini.
        </div>
      ) : (
        <div className="space-y-4">
          <AnimatePresence initial={false}>
            {filtered.map((order) => {
              const action = NEXT_ACTION[order.status];
              const isBusy = busyId === order.id;
              const isNew = order.status === OrderStatus.PESANAN_BARU;
              return (
                <motion.article
                  key={order.id}
                  layout="position"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
                  className={`rounded-2xl border bg-[#FFFDF6] p-5 sm:p-6 ${
                    isNew ? 'border-[#C5A46D] shadow-xs' : 'border-[#DDD1BC]'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-[#EAE0CE]">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                        <span className="font-mono text-sm font-semibold text-[#183B2B] tabular-nums">
                          {order.orderNumber}
                        </span>
                        <span aria-hidden="true" className="text-[#5A5C50]">·</span>
                        <span className={`font-semibold ${ORDER_STATUS_TONE[order.status]}`}>
                          {ORDER_STATUS_LABELS[order.status]}
                        </span>
                        <span aria-hidden="true" className="text-[#5A5C50]">·</span>
                        <span className={`font-medium ${PAYMENT_STATUS_TONE[order.paymentStatus]}`}>
                          {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                        </span>
                        <span aria-hidden="true" className="text-[#5A5C50]">·</span>
                        <span className="text-[#5A5C50]">{formatElapsed(order.createdAt)}</span>
                      </div>
                      <p className="mt-1.5 text-sm text-[#292A24]">
                        <strong className="font-semibold">{order.customerName}</strong> ·{' '}
                        <span className="font-mono text-xs text-[#5A5C50] tabular-nums">
                          {order.customerPhone}
                        </span>
                      </p>
                      <p className="mt-0.5 text-xs text-[#5A5C50]">
                        {ORDER_METHOD_LABELS[order.orderMethod]}
                        {order.tableNumber ? ` · Meja ${order.tableNumber}` : ''}
                        {' · '}
                        {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                        {' · '}
                        {formatDateTime(order.createdAt)}
                      </p>
                      {order.deliveryAddress && (
                        <p className="mt-1.5 text-xs text-[#292A24]">
                          Alamat: <span className="text-[#5A5C50]">{order.deliveryAddress}</span>
                        </p>
                      )}
                    </div>

                    <div className="text-left lg:text-right shrink-0">
                      <p className="text-xs text-[#5A5C50]">Total ({order.itemCount} item)</p>
                      <p className="font-mono text-lg font-semibold text-[#183B2B] tabular-nums">
                        {formatRupiah(order.total)}
                      </p>
                    </div>
                  </div>

                  {/* Items */}
                  <ul className="py-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {order.items.map((item, idx) => (
                      <li key={`${item.menuItemId}-${idx}`} className="flex items-center gap-3">
                        <SafeImage
                          src={item.imageUrl}
                          alt={item.name}
                          className="w-12 h-12 rounded-lg object-cover border border-[#EAE0CE] shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-[#292A24] truncate">
                            <span className="font-mono font-semibold mr-1.5 text-[#234D35] tabular-nums">
                              {item.quantity}×
                            </span>
                            {item.name}
                          </p>
                          {item.note && (
                            <p className="text-xs text-[#79563B] truncate">Catatan: {item.note}</p>
                          )}
                        </div>
                        <span className="font-mono text-xs text-[#5A5C50] tabular-nums shrink-0">
                          {formatRupiah(item.subtotal)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {order.notes && (
                    <p className="mb-4 text-xs text-[#79563B] bg-[#F3EBDD]/65 border border-[#DDD1BC] rounded-xl px-3.5 py-2.5">
                      Catatan pesanan: {order.notes}
                    </p>
                  )}

                  {/* Actions */}
                  <div className="pt-4 border-t border-[#EAE0CE] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <label className="text-xs text-[#5A5C50]">Ubah status:</label>
                      <select
                        disabled={isBusy}
                        value={order.status}
                        onChange={(e) => handleStatusChange(order, e.target.value as OrderStatus)}
                        className="rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/55 px-3 py-1.5 text-xs text-[#292A24]"
                      >
                        {Object.values(OrderStatus).map((st) => (
                          <option key={st} value={st}>
                            {ORDER_STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {order.status !== OrderStatus.DIBATALKAN &&
                        order.status !== OrderStatus.SELESAI && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleStatusChange(order, OrderStatus.DIBATALKAN)}
                            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-[#DDD1BC] text-[#9B2C2C] hover:bg-red-50 disabled:opacity-50 whitespace-nowrap transition-colors"
                          >
                            Batalkan
                          </button>
                        )}
                      {action && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatusChange(order, action.next)}
                          className="px-4 py-2 text-xs font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] active:scale-[0.98] disabled:opacity-50 whitespace-nowrap transition-all"
                        >
                          {isBusy ? 'Menyimpan...' : action.label}
                        </button>
                      )}
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};
