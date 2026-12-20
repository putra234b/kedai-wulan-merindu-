import React, { useEffect, useState } from 'react';
import { Clock, Search, X } from 'lucide-react';
import {
  ORDER_METHOD_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_TONE,
} from '../../constants.ts';
import { subscribeEvents } from '../../lib/api.ts';
import { fetchOrderStatusPublic } from '../../lib/db.ts';
import type { OrderStatusPublic } from '../../types.ts';
import { formatDateTime, formatRupiah } from '../../utils/format.ts';
import { ModalBackdrop, OrderStatusTimeline } from '../MotionPrimitives.tsx';

interface OrderTrackerModalProps {
  open: boolean;
  initialToken: string;
  onClose: () => void;
}

export const OrderTrackerModal: React.FC<OrderTrackerModalProps> = ({
  open,
  initialToken,
  onClose,
}) => {
  const [inputToken, setInputToken] = useState(initialToken);
  const [activeToken, setActiveToken] = useState(initialToken);
  const [statusDoc, setStatusDoc] = useState<OrderStatusPublic | null>(null);
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    setInputToken(initialToken);
    setActiveToken(initialToken);
  }, [initialToken]);

  useEffect(() => {
    if (!open || !activeToken.trim()) {
      setStatusDoc(null);
      setNotFound(false);
      return;
    }
    const clean = activeToken.trim();
    if (!/^[a-zA-Z0-9_-]{12,128}$/.test(clean)) {
      setStatusDoc(null);
      setNotFound(true);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setNotFound(false);

    const loadStatus = async () => {
      try {
        const docData = await fetchOrderStatusPublic(clean);
        if (cancelled) return;
        setLoading(false);
        if (docData) {
          setStatusDoc(docData);
          setNotFound(false);
        } else {
          setStatusDoc(null);
          setNotFound(true);
        }
      } catch {
        if (cancelled) return;
        setLoading(false);
        setStatusDoc(null);
        setNotFound(true);
      }
    };

    void loadStatus();
    const unsub = subscribeEvents(
      `/api/events/public?token=${encodeURIComponent(clean)}`,
      (topic) => {
        if (topic === 'order_status') void loadStatus();
      },
    );
    return () => {
      cancelled = true;
      unsub();
    };
  }, [open, activeToken]);

  return (
    <ModalBackdrop
      open={open}
      onClose={onClose}
      maxWidthClass="max-w-md"
      labelledBy="tracker-title"
    >
      <div className="rounded-2xl bg-[#FFFDF6] border border-[#DDD1BC] overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-[#DDD1BC] bg-[#183B2B] text-[#FFFDF6] px-6 py-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#C5A46D]">
              Pelacakan Langsung
            </p>
            <h2 id="tracker-title" className="font-display text-lg font-semibold text-[#FFFDF6]">
              Status Pesanan
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#F3EBDD]/80 hover:bg-white/10 hover:text-white transition-colors"
            aria-label="Tutup pelacakan"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setActiveToken(inputToken.trim());
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={inputToken}
              onChange={(e) => setInputToken(e.target.value)}
              placeholder="Masukkan kode pelacakan (trk_...)"
              className="flex-1 min-w-0 rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/55 px-3.5 py-2.5 text-sm text-[#292A24] placeholder:text-[#5A5C50]/70"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] active:scale-[0.98] transition-all shrink-0"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>Cek</span>
            </button>
          </form>

          {loading && (
            <div className="mt-6 flex items-center justify-center gap-2 py-8 text-sm text-[#5A5C50]">
              <Clock className="w-4 h-4 animate-spin text-[#234D35]" aria-hidden="true" />
              <span>Memeriksa status pesanan...</span>
            </div>
          )}

          {!loading && notFound && (
            <p className="mt-6 text-center text-sm text-[#5A5C50] py-6">
              Pesanan tidak ditemukan. Pastikan kode pelacakan yang dimasukkan benar.
            </p>
          )}

          {!loading && statusDoc && (
            <div className="mt-6 space-y-6">
              <div className="rounded-xl border border-[#DDD1BC] bg-[#F3EBDD]/60 p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-semibold text-[#292A24] tabular-nums">
                    {statusDoc.orderNumber}
                  </span>
                  <span
                    className={`text-xs font-semibold ${PAYMENT_STATUS_TONE[statusDoc.paymentStatus]}`}
                  >
                    {PAYMENT_STATUS_LABELS[statusDoc.paymentStatus]}
                  </span>
                </div>
                <p className="text-xs text-[#5A5C50]">
                  {ORDER_METHOD_LABELS[statusDoc.orderMethod]}
                  {statusDoc.tableNumber ? ` · Meja ${statusDoc.tableNumber}` : ''}
                  {' · '}
                  {statusDoc.itemCount} item
                </p>
                <p className="text-xs text-[#5A5C50]">
                  {PAYMENT_METHOD_LABELS[statusDoc.paymentMethod]} ·{' '}
                  <span className="font-mono font-semibold text-[#292A24] tabular-nums">
                    {formatRupiah(statusDoc.total)}
                  </span>
                </p>
                <p className="text-[11px] text-[#79563B]">
                  Diperbarui: {formatDateTime(statusDoc.updatedAt)}
                </p>
              </div>

              <OrderStatusTimeline status={statusDoc.status} />
            </div>
          )}
        </div>
      </div>
    </ModalBackdrop>
  );
};
