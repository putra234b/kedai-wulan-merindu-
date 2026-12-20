import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  Copy,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import { ORDER_METHOD_LABELS, PAYMENT_METHOD_LABELS } from '../../constants.ts';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';
import { subscribeEvents } from '../../lib/api.ts';
import { type PlaceOrderResult, fetchOrderStatusPublic, placeCustomerOrder } from '../../lib/db.ts';
import {
  type CartItem,
  type DiningTable,
  OrderMethod,
  OrderStatus,
  PaymentMethod,
} from '../../types.ts';
import { formatRupiah } from '../../utils/format.ts';
import { SafeImage } from '../BrandLogo.tsx';
import { EASE_OUT_EXPO, OrderStatusTimeline } from '../MotionPrimitives.tsx';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  onUpdateQty: (menuItemId: string, delta: number) => void;
  onUpdateNote: (menuItemId: string, note: string) => void;
  onRemoveItem: (menuItemId: string) => void;
  onClearCart: () => void;
  tables: DiningTable[];
  lockedTableNumber: string | null;
  onOrderSuccess: (result: PlaceOrderResult) => void;
  onTrackOrder: (token: string) => void;
}

type Step = 'cart' | 'checkout' | 'success';

const BURST_POINTS = [
  { x: -34, y: -22, delay: 0.08 },
  { x: 36, y: -20, delay: 0.12 },
  { x: -42, y: 8, delay: 0.14 },
  { x: 42, y: 10, delay: 0.1 },
  { x: -20, y: 34, delay: 0.16 },
  { x: 22, y: 32, delay: 0.11 },
  { x: 0, y: -42, delay: 0.06 },
];

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  cart,
  onUpdateQty,
  onUpdateNote,
  onRemoveItem,
  onClearCart,
  tables,
  lockedTableNumber,
  onOrderSuccess,
  onTrackOrder,
}) => {
  const isOnline = useOnlineStatus();
  const [step, setStep] = useState<Step>('cart');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderMethod, setOrderMethod] = useState<OrderMethod>(OrderMethod.MAKAN_DI_TEMPAT);
  const [tableNumber, setTableNumber] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PlaceOrderResult | null>(null);
  const [liveStatus, setLiveStatus] = useState<OrderStatus>(OrderStatus.PESANAN_BARU);
  const [copied, setCopied] = useState(false);

  const activeTables = tables.filter((t) => t.isActive);

  useEffect(() => {
    if (lockedTableNumber) {
      setOrderMethod(OrderMethod.MAKAN_DI_TEMPAT);
      setTableNumber(lockedTableNumber);
    }
  }, [lockedTableNumber]);

  useEffect(() => {
    if (!open) {
      if (step === 'success') {
        setStep('cart');
        setResult(null);
        setLiveStatus(OrderStatus.PESANAN_BARU);
      }
      setError(null);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, step, onClose]);

  // Subscribe live to the newly submitted order's PII-free status
  useEffect(() => {
    if (!open || step !== 'success' || !result?.trackingToken) return;
    const token = result.trackingToken;
    let cancelled = false;
    setLiveStatus(OrderStatus.PESANAN_BARU);

    const loadStatus = async () => {
      try {
        const data = await fetchOrderStatusPublic(token);
        if (!cancelled && data?.status) setLiveStatus(data.status);
      } catch {
        // Keep last known status silently.
      }
    };

    const unsub = subscribeEvents(
      `/api/events/public?token=${encodeURIComponent(token)}`,
      (topic) => {
        if (topic === 'order_status') void loadStatus();
      },
    );
    return () => {
      cancelled = true;
      unsub();
    };
  }, [open, step, result?.trackingToken]);

  const subtotal = cart.reduce((sum, item) => sum + item.menuItem.price * item.quantity, 0);
  const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const paymentMethod =
    orderMethod === OrderMethod.DELIVERY ? PaymentMethod.COD : PaymentMethod.BAYAR_DI_KASIR;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isOnline) {
      setError('Koneksi internet diperlukan untuk mengirim pesanan.');
      return;
    }
    if (!customerName.trim()) {
      setError('Nama pelanggan wajib diisi.');
      return;
    }
    if (customerPhone.trim().length < 6) {
      setError('Nomor telepon wajib diisi dengan benar.');
      return;
    }
    if (orderMethod === OrderMethod.MAKAN_DI_TEMPAT && !tableNumber.trim()) {
      setError('Pilih nomor meja untuk pesanan makan di tempat.');
      return;
    }
    if (orderMethod === OrderMethod.DELIVERY && deliveryAddress.trim().length < 8) {
      setError('Alamat pengiriman wajib diisi lengkap untuk pesanan delivery.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await placeCustomerOrder({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        orderMethod,
        tableNumber: lockedTableNumber || tableNumber.trim(),
        deliveryAddress: deliveryAddress.trim(),
        notes: notes.trim(),
        items: cart,
      });
      setResult(created);
      onClearCart();
      onOrderSuccess(created);
      setStep('success');
      setNotes('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('permission')) {
        setError('Pesanan belum dapat dikirim saat ini. Hubungi staf restoran.');
      } else {
        setError(msg || 'Gagal mengirim pesanan. Silakan coba kembali.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyToken = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.trackingToken);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures.
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="cart-drawer-root"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex justify-end bg-[#10241A]/55 backdrop-blur-[2px] no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Keranjang pesanan"
        >
          <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.34, ease: EASE_OUT_EXPO }}
            className="relative z-10 flex h-full w-full max-w-md flex-col bg-[#F3EBDD] border-l border-[#DDD1BC] shadow-2xl"
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between gap-4 border-b border-[#DDD1BC] bg-[#183B2B] text-[#FFFDF6] px-6 py-4">
              <div className="flex items-center gap-3 min-w-0">
                {step === 'checkout' && (
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setStep('cart');
                    }}
                    className="p-1.5 -ml-1.5 rounded-lg text-[#F3EBDD]/80 hover:bg-white/10 hover:text-white transition-colors"
                    aria-label="Kembali ke keranjang"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                )}
                <div className="min-w-0">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#C5A46D]">
                    {step === 'cart'
                      ? 'Daftar Pilihan'
                      : step === 'checkout'
                        ? 'Konfirmasi Data'
                        : 'Berhasil Dikirim'}
                  </p>
                  <h2 className="font-display text-lg font-semibold text-[#FFFDF6] truncate">
                    {step === 'cart'
                      ? `Keranjang (${totalCount})`
                      : step === 'checkout'
                        ? 'Detail Pemesanan'
                        : 'Pesanan Diterima'}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-lg text-[#F3EBDD]/80 hover:bg-white/10 hover:text-white transition-colors"
                aria-label="Tutup keranjang"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {!isOnline && (
                <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-[#C5A46D]/60 bg-[#FFFDF6] px-3.5 py-2.5 text-xs text-[#79563B]">
                  <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Sedang offline. Sambungkan internet untuk mengirim pesanan.</span>
                </div>
              )}

              {lockedTableNumber && step !== 'success' && (
                <div className="mb-4 rounded-xl border border-[#234D35]/25 bg-[#E5ECE5] px-4 py-3 text-xs text-[#183B2B]">
                  Pesanan terhubung otomatis ke{' '}
                  <strong className="font-semibold">Meja {lockedTableNumber}</strong> (Makan di
                  tempat).
                </div>
              )}

              <AnimatePresence mode="wait">
                {step === 'cart' && (
                  <motion.div
                    key="step-cart"
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -12 }}
                    transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                  >
                    {cart.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-20 text-center">
                        <div className="w-16 h-16 rounded-full bg-[#FFFDF6] border border-[#DDD1BC] flex items-center justify-center">
                          <ShoppingBag className="w-7 h-7 text-[#79563B]/60" aria-hidden="true" />
                        </div>
                        <p className="mt-5 font-display text-xl font-semibold text-[#292A24]">
                          Keranjang masih kosong
                        </p>
                        <p className="mt-1.5 text-sm text-[#5A5C50] max-w-xs leading-relaxed">
                          Pilih hidangan khas Sunda dari katalog menu untuk mulai memesan.
                        </p>
                        <button
                          type="button"
                          onClick={onClose}
                          className="mt-6 px-6 py-2.5 text-sm font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] active:scale-[0.98] transition-all"
                        >
                          Lihat Menu
                        </button>
                      </div>
                    ) : (
                      <ul className="space-y-3">
                        <AnimatePresence initial={false}>
                          {cart.map((entry) => (
                            <motion.li
                              key={entry.menuItem.id}
                              layout
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, x: 30, transition: { duration: 0.2 } }}
                              transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                              className="rounded-xl border border-[#DDD1BC] bg-[#FFFDF6] p-3.5"
                            >
                              <div className="flex gap-3.5">
                                <SafeImage
                                  src={entry.menuItem.imageUrl}
                                  alt={entry.menuItem.name}
                                  className="w-16 h-16 rounded-lg object-cover shrink-0 border border-[#EAE0CE]"
                                />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-start justify-between gap-2">
                                    <h3 className="font-sans text-sm font-semibold text-[#292A24] truncate">
                                      {entry.menuItem.name}
                                    </h3>
                                    <button
                                      type="button"
                                      onClick={() => onRemoveItem(entry.menuItem.id)}
                                      className="p-1 text-[#5A5C50] hover:text-[#9B2C2C] transition-colors shrink-0"
                                      aria-label={`Hapus ${entry.menuItem.name}`}
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                  <p className="mt-0.5 text-xs text-[#5A5C50] font-mono tabular-nums">
                                    {formatRupiah(entry.menuItem.price)}
                                  </p>
                                  <div className="mt-2.5 flex items-center justify-between gap-3">
                                    <div className="inline-flex items-center rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/65">
                                      <button
                                        type="button"
                                        onClick={() => onUpdateQty(entry.menuItem.id, -1)}
                                        className="w-8 h-8 flex items-center justify-center text-[#183B2B] hover:bg-[#EFE5D3] rounded-l-lg transition-colors"
                                        aria-label="Kurangi jumlah"
                                      >
                                        <Minus className="w-3.5 h-3.5" />
                                      </button>
                                      <motion.span
                                        key={entry.quantity}
                                        initial={{ scale: 1.25 }}
                                        animate={{ scale: 1 }}
                                        transition={{ duration: 0.16 }}
                                        className="w-8 text-center text-xs font-semibold font-mono tabular-nums text-[#292A24]"
                                      >
                                        {entry.quantity}
                                      </motion.span>
                                      <button
                                        type="button"
                                        onClick={() => onUpdateQty(entry.menuItem.id, 1)}
                                        className="w-8 h-8 flex items-center justify-center text-[#183B2B] hover:bg-[#EFE5D3] rounded-r-lg transition-colors"
                                        aria-label="Tambah jumlah"
                                      >
                                        <Plus className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                    <span className="text-sm font-semibold text-[#183B2B] font-mono tabular-nums">
                                      {formatRupiah(entry.menuItem.price * entry.quantity)}
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <input
                                type="text"
                                maxLength={200}
                                value={entry.note}
                                onChange={(e) => onUpdateNote(entry.menuItem.id, e.target.value)}
                                placeholder="Catatan khusus item (opsional)"
                                className="mt-3 w-full rounded-lg border border-[#EAE0CE] bg-[#F3EBDD]/45 px-3 py-2 text-xs text-[#292A24] placeholder:text-[#5A5C50]/70"
                              />
                            </motion.li>
                          ))}
                        </AnimatePresence>
                      </ul>
                    )}
                  </motion.div>
                )}

                {step === 'checkout' && (
                  <motion.form
                    key="step-checkout"
                    id="checkout-form"
                    onSubmit={handleSubmit}
                    initial={{ opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 14 }}
                    transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                    className="space-y-4"
                  >
                    {error && (
                      <div className="rounded-xl border border-[#9B2C2C]/30 bg-red-50 px-3.5 py-2.5 text-xs text-[#9B2C2C]">
                        {error}
                      </div>
                    )}

                    <div className="rounded-xl border border-[#DDD1BC] bg-[#FFFDF6] p-4 space-y-4">
                      <div>
                        <label className="block text-xs font-medium text-[#292A24] mb-1.5">
                          Nama Pelanggan *
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={120}
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="Nama lengkap Anda"
                          className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/45 px-3.5 py-2.5 text-sm text-[#292A24]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#292A24] mb-1.5">
                          Nomor Telepon / WhatsApp *
                        </label>
                        <input
                          type="tel"
                          required
                          maxLength={40}
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          placeholder="Contoh: 0812xxxxxxxx"
                          className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/45 px-3.5 py-2.5 text-sm text-[#292A24]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#292A24] mb-1.5">
                          Metode Pemesanan *
                        </label>
                        {lockedTableNumber ? (
                          <div className="rounded-lg border border-[#234D35]/25 bg-[#E5ECE5] px-3.5 py-2.5 text-sm font-medium text-[#183B2B]">
                            Makan di tempat — Meja {lockedTableNumber}
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 gap-2">
                            {Object.values(OrderMethod).map((method) => {
                              const active = orderMethod === method;
                              return (
                                <button
                                  key={method}
                                  type="button"
                                  onClick={() => setOrderMethod(method)}
                                  className={`px-3 py-2.5 text-xs font-medium rounded-lg border transition-all text-left whitespace-nowrap ${
                                    active
                                      ? 'border-[#234D35] bg-[#234D35] text-[#FFFDF6]'
                                      : 'border-[#DDD1BC] bg-[#F3EBDD]/50 text-[#292A24] hover:bg-[#EFE5D3]'
                                  }`}
                                >
                                  {ORDER_METHOD_LABELS[method]}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {orderMethod === OrderMethod.MAKAN_DI_TEMPAT && !lockedTableNumber && (
                        <div>
                          <label className="block text-xs font-medium text-[#292A24] mb-1.5">
                            Nomor Meja *
                          </label>
                          <select
                            required
                            value={tableNumber}
                            onChange={(e) => setTableNumber(e.target.value)}
                            className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/45 px-3.5 py-2.5 text-sm text-[#292A24]"
                          >
                            <option value="">Pilih nomor meja</option>
                            {activeTables.map((t) => (
                              <option key={t.id} value={t.number}>
                                {t.label} ({t.area})
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {orderMethod === OrderMethod.DELIVERY && (
                        <div>
                          <label className="block text-xs font-medium text-[#292A24] mb-1.5">
                            Alamat Pengiriman *
                          </label>
                          <textarea
                            required
                            rows={3}
                            maxLength={500}
                            value={deliveryAddress}
                            onChange={(e) => setDeliveryAddress(e.target.value)}
                            placeholder="Tulis alamat lengkap dan patokan lokasi"
                            className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/45 px-3.5 py-2.5 text-sm text-[#292A24]"
                          />
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-medium text-[#292A24] mb-1.5">
                          Catatan Pesanan (opsional)
                        </label>
                        <textarea
                          rows={2}
                          maxLength={500}
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="Permintaan tambahan untuk dapur atau pengantaran"
                          className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/45 px-3.5 py-2.5 text-sm text-[#292A24]"
                        />
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#C5A46D]/50 bg-[#FFFDF6] p-4">
                      <p className="text-[11px] uppercase tracking-[0.14em] text-[#79563B] font-medium">
                        Metode Pembayaran
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[#183B2B]">
                        {PAYMENT_METHOD_LABELS[paymentMethod]}
                      </p>
                      <p className="mt-1 text-xs text-[#5A5C50] leading-relaxed">
                        {paymentMethod === PaymentMethod.COD
                          ? 'Pembayaran dilakukan langsung saat pesanan diterima.'
                          : 'Pembayaran dilakukan secara langsung di meja kasir.'}
                      </p>
                    </div>
                  </motion.form>
                )}

                {step === 'success' && result && (
                  <motion.div
                    key="step-success"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
                    className="py-4"
                  >
                    <div className="text-center">
                      <div className="relative mx-auto flex h-16 w-16 items-center justify-center">
                        {BURST_POINTS.map((pt, i) => (
                          <motion.span
                            key={i}
                            aria-hidden="true"
                            initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                            animate={{ opacity: [0, 1, 0], scale: [0.4, 1, 0.3], x: pt.x, y: pt.y }}
                            transition={{ duration: 0.75, delay: pt.delay, ease: EASE_OUT_EXPO }}
                            className="absolute h-1.5 w-1.5 rotate-45 bg-[#C5A46D]"
                          />
                        ))}
                        <motion.div
                          initial={{ scale: 0.5, rotate: -18 }}
                          animate={{ scale: 1, rotate: 0 }}
                          transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                          className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full bg-[#234D35] border-2 border-[#C5A46D] text-[#FFFDF6] shadow-lg"
                        >
                          <Check className="w-8 h-8" strokeWidth={2.5} aria-hidden="true" />
                        </motion.div>
                      </div>

                      <h3 className="mt-5 font-display text-2xl font-semibold text-[#183B2B]">
                        Hatur Nuhun!
                      </h3>
                      <p className="mt-1 text-sm text-[#5A5C50] leading-relaxed">
                        Pesanan Anda telah dikirim ke dapur dan kasir Kedai Wulan Merindu.
                      </p>
                    </div>

                    <div className="mt-6 rounded-xl border border-[#DDD1BC] bg-[#FFFDF6] p-4 space-y-3">
                      <div className="flex items-center justify-between text-xs text-[#5A5C50]">
                        <span>Nomor Pesanan</span>
                        <span className="font-mono text-sm font-semibold text-[#292A24] tabular-nums">
                          {result.orderNumber}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-[#5A5C50]">
                        <span>Total Pembayaran</span>
                        <span className="font-mono text-sm font-semibold text-[#183B2B] tabular-nums">
                          {formatRupiah(result.total)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-[#5A5C50]">
                        <span>Pembayaran</span>
                        <span className="text-xs font-semibold text-[#234D35]">
                          {PAYMENT_METHOD_LABELS[result.paymentMethod]}
                        </span>
                      </div>
                      <div className="pt-3 border-t border-[#EAE0CE]">
                        <p className="text-xs text-[#5A5C50]">Kode Pelacakan Status</p>
                        <div className="mt-1.5 flex items-center justify-between gap-2">
                          <code className="text-xs font-mono text-[#292A24] truncate">
                            {result.trackingToken}
                          </code>
                          <button
                            type="button"
                            onClick={handleCopyToken}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#DDD1BC] bg-[#F3EBDD]/60 text-[#292A24] hover:bg-[#EFE5D3] transition-colors shrink-0"
                          >
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{copied ? 'Disalin' : 'Salin'}</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Live Animated 5-Step Status Timeline */}
                    <div className="mt-4 rounded-xl border border-[#DDD1BC] bg-[#FFFDF6] p-4">
                      <p className="text-[11px] uppercase tracking-[0.14em] text-[#79563B] font-medium mb-3">
                        Progres Pesanan Langsung
                      </p>
                      <OrderStatusTimeline status={liveStatus} compact />
                    </div>

                    <div className="mt-5 space-y-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          const tok = result.trackingToken;
                          onClose();
                          onTrackOrder(tok);
                        }}
                        className="w-full py-2.5 text-sm font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] transition-colors"
                      >
                        Buka Layar Pelacakan Penuh
                      </button>
                      <button
                        type="button"
                        onClick={onClose}
                        className="w-full py-2.5 text-sm font-medium rounded-lg border border-[#DDD1BC] bg-[#FFFDF6] text-[#292A24] hover:bg-[#EFE5D3] transition-colors"
                      >
                        Kembali ke Menu
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Drawer Footer */}
            {step !== 'success' && cart.length > 0 && (
              <div className="border-t border-[#DDD1BC] bg-[#FFFDF6] px-6 py-4 space-y-3">
                <div className="flex items-center justify-between text-xs text-[#5A5C50]">
                  <span>Subtotal ({totalCount} item)</span>
                  <span className="font-mono tabular-nums">{formatRupiah(subtotal)}</span>
                </div>
                <div className="flex items-center justify-between text-base font-semibold text-[#183B2B]">
                  <span>Total Pembayaran</span>
                  <span className="font-mono tabular-nums">{formatRupiah(subtotal)}</span>
                </div>
                {step === 'cart' ? (
                  <button
                    type="button"
                    onClick={() => setStep('checkout')}
                    className="w-full py-3 text-sm font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] active:scale-[0.99] transition-all"
                  >
                    Lanjutkan Checkout
                  </button>
                ) : (
                  <button
                    type="submit"
                    form="checkout-form"
                    disabled={submitting || !isOnline}
                    className="w-full py-3 text-sm font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] active:scale-[0.99] disabled:opacity-50 transition-all"
                  >
                    {submitting ? 'Mengirim Pesanan...' : 'Buat Pesanan Sekarang'}
                  </button>
                )}
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
