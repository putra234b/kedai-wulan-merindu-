import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Clock, UtensilsCrossed } from 'lucide-react';
import { KITCHEN_SUB_STATUS_LABELS, ORDER_METHOD_LABELS } from '../../constants.ts';
import { updateKitchenStatus } from '../../lib/db.ts';
import { KitchenSubStatus, type Order, OrderStatus } from '../../types.ts';
import { formatElapsed, formatTimeOnly, toDateSafe } from '../../utils/format.ts';
import { EASE_OUT_EXPO } from '../MotionPrimitives.tsx';

interface KitchenViewProps {
  orders: Order[];
}

/**
 * Kitchen Display System (KDS).
 * Intentionally omits all prices, totals, and financial details per brief.
 */
export const KitchenView: React.FC<KitchenViewProps> = ({ orders }) => {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeQueue = useMemo(() => {
    return orders
      .filter(
        (o) =>
          o.status === OrderStatus.PESANAN_BARU ||
          o.status === OrderStatus.DIKONFIRMASI ||
          o.status === OrderStatus.SEDANG_DIMASAK ||
          o.status === OrderStatus.SIAP_DISAJIKAN,
      )
      .sort((a, b) => {
        const da = toDateSafe(a.createdAt)?.getTime() ?? 0;
        const db = toDateSafe(b.createdAt)?.getTime() ?? 0;
        return da - db; // FIFO: oldest order first
      });
  }, [orders]);

  const handleUpdate = async (order: Order, next: KitchenSubStatus) => {
    setError(null);
    setBusyId(order.id);
    try {
      await updateKitchenStatus(order, next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui status masakan.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-[#5A5C50]">
          Menampilkan <strong className="text-[#183B2B] font-mono tabular-nums">{activeQueue.length}</strong>{' '}
          pesanan aktif, diurutkan dari yang paling awal masuk.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-[#9B2C2C]/30 bg-red-50 px-4 py-3 text-xs text-[#9B2C2C]">
          {error}
        </div>
      )}

      {activeQueue.length === 0 ? (
        <div className="rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] p-16 text-center">
          <UtensilsCrossed className="w-10 h-10 mx-auto text-[#79563B]/45" aria-hidden="true" />
          <p className="mt-4 font-display text-xl font-semibold text-[#183B2B]">
            Belum ada antrean dapur
          </p>
          <p className="mt-1 text-sm text-[#5A5C50]">
            Pesanan baru akan muncul secara otomatis di layar ini.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
          <AnimatePresence initial={false}>
            {activeQueue.map((order) => {
              const isBusy = busyId === order.id;
              const isReady = order.kitchenSubStatus === KitchenSubStatus.SIAP_DISAJIKAN;
              const isWaiting =
                order.kitchenSubStatus === KitchenSubStatus.MENUNGGU ||
                order.status === OrderStatus.PESANAN_BARU;

              return (
                <motion.article
                  key={order.id}
                  layout="position"
                  initial={{ opacity: 0, scale: 0.96, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
                  className={`flex flex-col rounded-2xl border bg-[#FFFDF6] overflow-hidden ${
                    isReady
                      ? 'border-[#234D35]'
                      : isWaiting
                        ? 'border-[#C5A46D]'
                        : 'border-[#DDD1BC]'
                  }`}
                >
                  <div
                    className={`px-5 py-4 border-b flex items-start justify-between gap-3 ${
                      isReady
                        ? 'bg-[#E5ECE5] border-[#234D35]/20'
                        : isWaiting
                          ? 'bg-[#F6EFE1] border-[#C5A46D]/35'
                          : 'bg-[#F3EBDD]/70 border-[#DDD1BC]'
                    }`}
                  >
                    <div>
                      <p className="font-display text-2xl font-semibold text-[#183B2B] leading-tight">
                        {order.tableNumber
                          ? `Meja ${order.tableNumber}`
                          : ORDER_METHOD_LABELS[order.orderMethod]}
                      </p>
                      <p className="mt-1 font-mono text-xs text-[#5A5C50] tabular-nums">
                        {order.orderNumber} · {KITCHEN_SUB_STATUS_LABELS[order.kitchenSubStatus]}
                      </p>
                    </div>
                    <div className="text-right text-xs text-[#5A5C50] shrink-0">
                      <p className="inline-flex items-center gap-1 font-mono font-semibold text-[#183B2B] tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-[#79563B]" aria-hidden="true" />
                        {formatTimeOnly(order.createdAt)}
                      </p>
                      <p className="mt-0.5">{formatElapsed(order.createdAt)}</p>
                    </div>
                  </div>

                  <div className="flex-1 p-5">
                    <ul className="space-y-3">
                      {order.items.map((item, idx) => (
                        <li key={`${item.menuItemId}-${idx}`} className="flex items-start gap-3">
                          <span className="font-mono text-lg font-semibold text-[#234D35] tabular-nums w-9 shrink-0">
                            {item.quantity}×
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-base font-semibold text-[#292A24] leading-snug">
                              {item.name}
                            </p>
                            {item.note && (
                              <p className="mt-1 text-sm text-[#79563B] font-medium">
                                Catatan: {item.note}
                              </p>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>

                    {order.notes && (
                      <div className="mt-4 rounded-xl border border-[#DDD1BC] bg-[#F3EBDD]/65 px-3.5 py-2.5 text-sm text-[#79563B]">
                        <strong className="font-semibold">Catatan pelanggan:</strong> {order.notes}
                      </div>
                    )}
                  </div>

                  <div className="p-4 border-t border-[#EAE0CE] bg-[#F3EBDD]/45 grid grid-cols-3 gap-2">
                    {[
                      { status: KitchenSubStatus.MULAI_DIMASAK, label: 'Mulai Dimasak' },
                      { status: KitchenSubStatus.SEDANG_DIPROSES, label: 'Diproses' },
                      { status: KitchenSubStatus.SIAP_DISAJIKAN, label: 'Siap Saji' },
                    ].map((btn) => {
                      const active = order.kitchenSubStatus === btn.status;
                      return (
                        <button
                          key={btn.status}
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleUpdate(order, btn.status)}
                          className={`px-2 py-2.5 text-xs font-medium rounded-lg border transition-all whitespace-nowrap active:scale-[0.97] ${
                            active
                              ? 'bg-[#234D35] border-[#234D35] text-[#FFFDF6]'
                              : 'bg-[#FFFDF6] border-[#DDD1BC] text-[#292A24] hover:bg-[#E5ECE5]'
                          }`}
                        >
                          {btn.label}
                        </button>
                      );
                    })}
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
