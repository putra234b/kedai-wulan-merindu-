import React, { useEffect, useState } from 'react';
import { Minus, Plus, ShoppingBag, X } from 'lucide-react';
import type { MenuItem } from '../../types.ts';
import { formatRupiah } from '../../utils/format.ts';
import { SafeImage } from '../BrandLogo.tsx';
import { ModalBackdrop } from '../MotionPrimitives.tsx';
import { GoldHairlineDivider } from '../SundaneseDecor.tsx';

interface MenuDetailModalProps {
  item: MenuItem | null;
  stockEnabled: boolean;
  existingQtyInCart: number;
  tableDeactivated: boolean;
  onClose: () => void;
  onAdd: (item: MenuItem, quantity: number, note: string) => void;
}

export const MenuDetailModal: React.FC<MenuDetailModalProps> = ({
  item,
  stockEnabled,
  existingQtyInCart,
  tableDeactivated,
  onClose,
  onAdd,
}) => {
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (item) {
      setQuantity(1);
      setNote('');
    }
  }, [item]);

  const outOfStock = item ? !item.isAvailable || (stockEnabled && item.stock <= 0) : true;
  const priceUnset = item ? item.price <= 0 : true;
  const maxRemaining = item
    ? stockEnabled
      ? Math.max(0, item.stock - existingQtyInCart)
      : Math.max(0, 99 - existingQtyInCart)
    : 0;
  const canAdd = Boolean(item && !outOfStock && !priceUnset && !tableDeactivated && maxRemaining > 0);

  const metaParts: string[] = [];
  if (item) {
    metaParts.push(item.categoryName);
    if (item.isBestseller) metaParts.push('Bestseller');
    if (item.isRecommended) metaParts.push('Rekomendasi');
    if (stockEnabled && !outOfStock) metaParts.push(`Sisa ${item.stock}`);
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!item || !canAdd) return;
    const safeQty = Math.max(1, Math.min(maxRemaining, quantity));
    onAdd(item, safeQty, note.trim());
    onClose();
  };

  return (
    <ModalBackdrop
      open={Boolean(item)}
      onClose={onClose}
      maxWidthClass="max-w-3xl"
      labelledBy="menu-detail-title"
    >
      {item && (
        <div className="relative grid grid-cols-1 md:grid-cols-12 overflow-hidden rounded-2xl bg-[#FFFDF6] border border-[#DDD1BC] shadow-2xl">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3.5 top-3.5 z-20 p-2 rounded-full bg-[#183B2B]/80 text-[#FFFDF6] hover:bg-[#183B2B] transition-colors"
            aria-label="Tutup detail menu"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Left Photo */}
          <div className="md:col-span-5 relative aspect-[4/3] md:aspect-auto md:min-h-[380px] bg-[#EFE5D3] overflow-hidden">
            <SafeImage
              src={item.imageUrl}
              alt={item.name}
              fallbackLabel={item.name}
              loading="eager"
              className={`w-full h-full object-cover ${outOfStock ? 'opacity-55 grayscale' : ''}`}
            />
            {outOfStock && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#183B2B]/45">
                <span className="px-4 py-1.5 text-xs font-semibold tracking-wide uppercase text-[#FFFDF6] bg-[#183B2B] border border-[#C5A46D]/50 rounded-md">
                  Stok Habis
                </span>
              </div>
            )}
          </div>

          {/* Right Details */}
          <form onSubmit={handleSubmit} className="md:col-span-7 min-w-0 flex flex-col p-5 sm:p-8">
            <p className="text-xs font-medium tracking-wide text-[#79563B] pr-8">
              {metaParts.join(' · ')}
            </p>
            <h2
              id="menu-detail-title"
              className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-[#292A24] leading-tight"
            >
              {item.name}
            </h2>
            <GoldHairlineDivider className="mt-3.5" />

            <p className="mt-4 text-sm text-[#5A5C50] leading-relaxed">
              {item.description.trim()
                ? item.description
                : 'Deskripsi hidangan ini dapat ditambahkan langsung oleh pengelola melalui dashboard Kedai Wulan Merindu.'}
            </p>

            <div className="mt-5">
              <span
                className={
                  priceUnset
                    ? 'text-sm text-[#79563B] font-medium'
                    : 'font-mono text-xl font-semibold text-[#183B2B] tabular-nums'
                }
              >
                {priceUnset ? 'Harga belum diatur oleh pengelola' : formatRupiah(item.price)}
              </span>
              {existingQtyInCart > 0 && (
                <p className="mt-1 text-xs text-[#66845B]">
                  Saat ini sudah ada {existingQtyInCart} porsi di keranjang Anda.
                </p>
              )}
            </div>

            {!priceUnset && !outOfStock && !tableDeactivated && (
              <div className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="detail-note"
                    className="block text-xs font-medium text-[#292A24] mb-1.5"
                  >
                    Catatan Khusus (opsional)
                  </label>
                  <input
                    id="detail-note"
                    type="text"
                    maxLength={200}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Contoh: sambal dipisah, tanpa es, tingkat pedas..."
                    className="w-full rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/55 px-3.5 py-2.5 text-sm text-[#292A24] placeholder:text-[#5A5C50]/70"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <div className="inline-flex items-center rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/60">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1}
                      className="w-10 h-11 flex items-center justify-center text-[#183B2B] hover:bg-[#EFE5D3] disabled:opacity-40 rounded-l-lg transition-colors"
                      aria-label="Kurangi jumlah"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-10 text-center font-mono text-sm font-semibold tabular-nums text-[#292A24]">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(Math.max(1, maxRemaining), q + 1))}
                      disabled={quantity >= maxRemaining}
                      className="w-10 h-11 flex items-center justify-center text-[#183B2B] hover:bg-[#EFE5D3] disabled:opacity-40 rounded-r-lg transition-colors"
                      aria-label="Tambah jumlah"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={!canAdd}
                    className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 h-11 px-4 sm:px-5 text-sm font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] active:scale-[0.99] disabled:bg-[#EFE5D3] disabled:text-[#5A5C50] disabled:cursor-not-allowed transition-all"
                  >
                    <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      {maxRemaining <= 0
                        ? 'Batas stok tercapai'
                        : `Tambah · ${formatRupiah(item.price * quantity)}`}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {(priceUnset || outOfStock || tableDeactivated) && (
              <div className="mt-auto pt-6">
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-2.5 text-sm font-medium rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/60 text-[#292A24] hover:bg-[#EFE5D3] transition-colors"
                >
                  {tableDeactivated
                    ? 'QR Meja Tidak Aktif'
                    : outOfStock
                      ? 'Menu Sedang Habis'
                      : 'Tutup'}
                </button>
              </div>
            )}
          </form>
        </div>
      )}
    </ModalBackdrop>
  );
};
