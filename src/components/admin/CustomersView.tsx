import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { ORDER_METHOD_LABELS, ORDER_STATUS_LABELS } from '../../constants.ts';
import { type Order, OrderStatus } from '../../types.ts';
import { formatDateTime, formatRupiah, toDateSafe } from '../../utils/format.ts';
import { ModalBackdrop } from '../MotionPrimitives.tsx';

interface CustomerSummary {
  key: string;
  name: string;
  phone: string;
  orderCount: number;
  totalSpent: number;
  lastOrderAt: Date | null;
  orders: Order[];
}

export const CustomersView: React.FC<{ orders: Order[] }> = ({ orders }) => {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<CustomerSummary | null>(null);

  const customers = useMemo(() => {
    const map = new Map<string, CustomerSummary>();
    orders.forEach((order) => {
      const normalizedPhone = order.customerPhone.replace(/\D/g, '') || order.customerName.toLowerCase();
      const existing = map.get(normalizedPhone);
      const dt = toDateSafe(order.createdAt);
      const spent = order.status === OrderStatus.DIBATALKAN ? 0 : order.total;
      if (existing) {
        existing.orderCount += 1;
        existing.totalSpent += spent;
        existing.orders.push(order);
        if (dt && (!existing.lastOrderAt || dt > existing.lastOrderAt)) {
          existing.lastOrderAt = dt;
          existing.name = order.customerName;
        }
      } else {
        map.set(normalizedPhone, {
          key: normalizedPhone,
          name: order.customerName,
          phone: order.customerPhone,
          orderCount: 1,
          totalSpent: spent,
          lastOrderAt: dt,
          orders: [order],
        });
      }
    });
    return Array.from(map.values()).sort(
      (a, b) => (b.lastOrderAt?.getTime() ?? 0) - (a.lastOrderAt?.getTime() ?? 0),
    );
  }, [orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) => c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q),
    );
  }, [customers, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-sm text-[#5A5C50]">
          Total <strong className="text-[#292A24]">{customers.length}</strong> pelanggan tercatat
          dari riwayat pesanan aktual.
        </p>
        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5A5C50]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau nomor telepon..."
            className="w-full rounded-lg border border-[#DDD1BC] bg-[#FFFDF6] pl-10 pr-4 py-2 text-sm"
          />
        </div>
      </div>

      <div className="rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#5A5C50]">
            Belum ada data pelanggan yang tercatat.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#DDD1BC] bg-[#F3EBDD]/70 text-xs text-[#5A5C50]">
                <tr>
                  <th className="px-6 py-3 font-medium">Nama Pelanggan</th>
                  <th className="px-4 py-3 font-medium">Nomor Telepon</th>
                  <th className="px-4 py-3 font-medium text-right">Jumlah Pesanan</th>
                  <th className="px-4 py-3 font-medium text-right">Total Belanja</th>
                  <th className="px-4 py-3 font-medium">Pesanan Terakhir</th>
                  <th className="px-6 py-3 font-medium text-right">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE0CE]">
                {filtered.map((c) => (
                  <tr key={c.key} className="hover:bg-[#F3EBDD]/50 transition-colors">
                    <td className="px-6 py-3 font-medium text-[#292A24] whitespace-nowrap">
                      {c.name}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#5A5C50] tabular-nums whitespace-nowrap">
                      {c.phone}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                      {c.orderCount}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                      {formatRupiah(c.totalSpent)}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5A5C50] whitespace-nowrap">
                      {formatDateTime(c.lastOrderAt)}
                    </td>
                    <td className="px-6 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelected(c)}
                        className="text-xs font-medium text-[#234D35] hover:underline"
                      >
                        Riwayat
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ModalBackdrop
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        maxWidthClass="max-w-lg"
      >
        {selected && (
          <div className="w-full rounded-2xl bg-[#FFFDF6] border border-[#DDD1BC] shadow-xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#DDD1BC] px-6 py-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#183B2B]">{selected.name}</h3>
                <p className="font-mono text-xs text-[#5A5C50]">{selected.phone}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Tutup"
                className="p-1 text-[#5A5C50] hover:text-[#292A24]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <ul className="divide-y divide-[#EAE0CE] overflow-y-auto px-6 py-2">
              {selected.orders.map((o) => (
                <li key={o.id} className="py-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-[#292A24]">{o.orderNumber}</span>
                    <span className="font-mono font-semibold text-[#234D35] tabular-nums">
                      {formatRupiah(o.total)}
                    </span>
                  </div>
                  <p className="mt-1 text-[#5A5C50]">
                    {ORDER_METHOD_LABELS[o.orderMethod]} · {ORDER_STATUS_LABELS[o.status]} ·{' '}
                    {formatDateTime(o.createdAt)}
                  </p>
                  <p className="mt-1 text-[#292A24]">
                    {o.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </ModalBackdrop>
    </div>
  );
};
