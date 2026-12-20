import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, ArrowRight, CheckCircle2, Database } from 'lucide-react';
import {
  ORDER_METHOD_LABELS,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TONE,
} from '../../constants.ts';
import { initializeRestaurantData } from '../../lib/db.ts';
import {
  type AdminSection,
  type MenuItem,
  type Order,
  OrderStatus,
  PaymentStatus,
  StaffRole,
  type Transaction,
} from '../../types.ts';
import {
  formatDateShort,
  formatDateTime,
  formatRupiah,
  isSameDay,
  toDateSafe,
} from '../../utils/format.ts';
import { AnimatedNumber, EASE_OUT_EXPO } from '../MotionPrimitives.tsx';

interface OverviewViewProps {
  orders: Order[];
  transactions: Transaction[];
  menuItems: MenuItem[];
  isInitialized: boolean;
  role: StaffRole;
  userEmail: string;
  userName: string;
  userUid: string;
  onNavigate: (section: AdminSection) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  orders,
  transactions,
  menuItems,
  isInitialized,
  role,
  userEmail,
  userName,
  userUid,
  onNavigate,
}) => {
  const [initializing, setInitializing] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const [initDone, setInitDone] = useState(false);

  const unpricedCount = useMemo(() => menuItems.filter((m) => m.price <= 0).length, [menuItems]);

  const metrics = useMemo(() => {
    const today = new Date();
    const todayOrders = orders.filter((o) => {
      const d = toDateSafe(o.createdAt);
      return d ? isSameDay(d, today) : false;
    });

    const todayRevenue = transactions
      .filter((t) => {
        const d = toDateSafe(t.createdAt);
        return d ? isSameDay(d, today) : false;
      })
      .reduce((sum, t) => sum + t.total, 0);

    const waiting = orders.filter((o) => o.status === OrderStatus.PESANAN_BARU).length;
    const processing = orders.filter(
      (o) =>
        o.status === OrderStatus.DIKONFIRMASI ||
        o.status === OrderStatus.SEDANG_DIMASAK ||
        o.status === OrderStatus.SIAP_DISAJIKAN,
    ).length;
    const completedToday = todayOrders.filter((o) => o.status === OrderStatus.SELESAI).length;

    return {
      totalToday: todayOrders.length,
      todayRevenue,
      waiting,
      processing,
      completedToday,
    };
  }, [orders, transactions]);

  const chartData = useMemo(() => {
    const days: { date: Date; label: string; revenue: number; count: number }[] = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      days.push({ date: d, label: formatDateShort(d), revenue: 0, count: 0 });
    }

    orders.forEach((o) => {
      if (o.status === OrderStatus.DIBATALKAN) return;
      const d = toDateSafe(o.createdAt);
      if (!d) return;
      const bucket = days.find((b) => isSameDay(b.date, d));
      if (bucket) {
        bucket.count += 1;
        if (o.paymentStatus === PaymentStatus.LUNAS) {
          bucket.revenue += o.total;
        }
      }
    });

    return days.map(({ label, revenue, count }) => ({ label, revenue, count }));
  }, [orders]);

  const topMenus = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; revenue: number }>();
    orders.forEach((o) => {
      if (o.status === OrderStatus.DIBATALKAN) return;
      o.items.forEach((item) => {
        const curr = map.get(item.menuItemId) || { name: item.name, qty: 0, revenue: 0 };
        curr.qty += item.quantity;
        curr.revenue += item.subtotal;
        map.set(item.menuItemId, curr);
      });
    });
    return Array.from(map.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);
  }, [orders]);

  const recentOrders = useMemo(() => orders.slice(0, 8), [orders]);

  const handleInit = async () => {
    setInitError(null);
    setInitializing(true);
    try {
      await initializeRestaurantData(userEmail, userName, userUid);
      setInitDone(true);
    } catch (err) {
      setInitError(err instanceof Error ? err.message : 'Gagal menginisialisasi data awal.');
    } finally {
      setInitializing(false);
    }
  };

  const kpis = [
    { label: 'Pesanan Hari Ini', value: metrics.totalToday, isCurrency: false, tone: 'text-[#183B2B]' },
    { label: 'Pemasukan Hari Ini', value: metrics.todayRevenue, isCurrency: true, tone: 'text-[#234D35]' },
    { label: 'Menunggu Konfirmasi', value: metrics.waiting, isCurrency: false, tone: 'text-[#8B5A1B]' },
    { label: 'Sedang Diproses', value: metrics.processing, isCurrency: false, tone: 'text-[#79563B]' },
    { label: 'Selesai Hari Ini', value: metrics.completedToday, isCurrency: false, tone: 'text-[#183B2B]' },
  ];

  return (
    <div className="space-y-6">
      {/* One-time Owner Initialization Prompt */}
      {!isInitialized && !initDone && role === StaffRole.OWNER && (
        <div className="rounded-2xl border border-[#234D35]/30 bg-[#E5ECE5] p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <Database className="w-5 h-5 text-[#234D35] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <h2 className="font-display text-lg font-semibold text-[#183B2B]">
                  Inisialisasi Data Awal Restoran
                </h2>
                <p className="mt-1 text-sm text-[#292A24]/80 max-w-2xl leading-relaxed">
                  Simpan 6 kategori, 5 menu awal (Ayam Goreng, Sop Daging, Tumis Kangkung, Ayam
                  Bakar Madu, Es Teh Manis), 16 meja (Meja 01–16), galeri foto, dan profil restoran
                  ke database agar siap dikelola. Harga menu dibiarkan kosong agar Anda dapat mengisi
                  harga asli.
                </p>
                {initError && <p className="mt-2 text-xs text-[#9B2C2C]">{initError}</p>}
              </div>
            </div>
            <button
              type="button"
              disabled={initializing}
              onClick={handleInit}
              className="px-5 py-2.5 text-sm font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] disabled:opacity-50 whitespace-nowrap shrink-0 transition-colors"
            >
              {initializing ? 'Menyimpan...' : 'Simpan Data Awal'}
            </button>
          </div>
        </div>
      )}

      {initDone && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-[#234D35]/25 bg-[#E5ECE5] px-5 py-3.5 text-sm text-[#183B2B]">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-[#234D35]" aria-hidden="true" />
          <span>Data awal berhasil disimpan ke database.</span>
        </div>
      )}

      {/* Unpriced Menu Reminder */}
      {unpricedCount > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#C5A46D]/60 bg-[#FFFDF6] px-5 py-4">
          <div className="flex items-center gap-3 text-sm text-[#79563B]">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              Terdapat <strong className="text-[#292A24]">{unpricedCount} menu</strong> yang belum
              memiliki harga. Pelanggan baru dapat memesannya setelah harga diatur.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('menu')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#234D35] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            <span>Atur Harga Menu</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* KPI Strip with Count-Up Animation */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {kpis.map((kpi, idx) => (
          <motion.div
            key={kpi.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.36, delay: idx * 0.04, ease: EASE_OUT_EXPO }}
            className="rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] p-5 hover:border-[#C5A46D] transition-colors"
          >
            <p className="text-xs font-medium text-[#5A5C50]">{kpi.label}</p>
            <p className={`mt-2 font-mono text-2xl font-semibold truncate ${kpi.tone}`}>
              <AnimatedNumber
                value={kpi.value}
                formatter={kpi.isCurrency ? formatRupiah : (v) => String(Math.round(v))}
              />
            </p>
          </motion.div>
        ))}
      </div>

      {/* Chart + Top Menu */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] p-6">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#183B2B]">
                Pemasukan 7 Hari Terakhir
              </h2>
              <p className="text-xs text-[#5A5C50]">
                Berdasarkan pesanan lunas yang tercatat di database
              </p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="kwmRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#234D35" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#C5A46D" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#DDD1BC" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12, fill: '#5A5C50' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#5A5C50' }}
                  axisLine={false}
                  tickLine={false}
                  width={72}
                  tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}rb` : String(v))}
                />
                <Tooltip
                  formatter={(value) => [formatRupiah(Number(value ?? 0)), 'Pemasukan']}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #C5A46D',
                    backgroundColor: '#FFFDF6',
                    color: '#292A24',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#234D35"
                  strokeWidth={2.25}
                  fill="url(#kwmRev)"
                  animationDuration={750}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] p-6">
          <h2 className="font-display text-lg font-semibold text-[#183B2B]">Menu Terlaris</h2>
          <p className="text-xs text-[#5A5C50] mt-0.5">Akumulasi pesanan aktif &amp; selesai</p>
          {topMenus.length === 0 ? (
            <p className="mt-12 text-center text-sm text-[#5A5C50]">Belum ada data penjualan.</p>
          ) : (
            <ul className="mt-5 divide-y divide-[#EAE0CE]">
              {topMenus.map((item, idx) => (
                <li key={item.name} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#292A24] truncate">
                      {idx + 1}. {item.name}
                    </p>
                    <p className="text-xs text-[#5A5C50] font-mono tabular-nums">
                      {formatRupiah(item.revenue)}
                    </p>
                  </div>
                  <span className="font-mono text-sm font-semibold text-[#234D35] tabular-nums shrink-0">
                    {item.qty}×
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#EAE0CE]">
          <h2 className="font-display text-lg font-semibold text-[#183B2B]">
            Aktivitas Pesanan Terbaru
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('orders')}
            className="text-xs font-semibold text-[#234D35] hover:underline underline-offset-4 whitespace-nowrap"
          >
            Lihat Semua
          </button>
        </div>

        {recentOrders.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#5A5C50]">
            Belum ada pesanan masuk. Pesanan dari pelanggan atau QR Code meja akan tampil di sini
            secara langsung.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#DDD1BC] bg-[#F3EBDD]/70 text-xs text-[#5A5C50]">
                <tr>
                  <th className="px-6 py-3 font-medium">Nomor</th>
                  <th className="px-4 py-3 font-medium">Pelanggan</th>
                  <th className="px-4 py-3 font-medium">Metode / Meja</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Waktu</th>
                  <th className="px-6 py-3 font-medium text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE0CE]">
                {recentOrders.map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => onNavigate('orders')}
                    className="hover:bg-[#F3EBDD]/40 cursor-pointer transition-colors"
                  >
                    <td className="px-6 py-3 font-mono text-xs font-semibold text-[#292A24] tabular-nums whitespace-nowrap">
                      {order.orderNumber}
                    </td>
                    <td className="px-4 py-3 text-[#292A24] whitespace-nowrap">
                      {order.customerName}
                    </td>
                    <td className="px-4 py-3 text-[#5A5C50] whitespace-nowrap">
                      {ORDER_METHOD_LABELS[order.orderMethod]}
                      {order.tableNumber ? ` · Meja ${order.tableNumber}` : ''}
                    </td>
                    <td
                      className={`px-4 py-3 text-xs font-semibold whitespace-nowrap ${ORDER_STATUS_TONE[order.status]}`}
                    >
                      {ORDER_STATUS_LABELS[order.status]}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5A5C50] whitespace-nowrap">
                      {formatDateTime(order.createdAt)}
                    </td>
                    <td className="px-6 py-3 text-right font-mono text-xs font-semibold text-[#183B2B] tabular-nums whitespace-nowrap">
                      {formatRupiah(order.total)}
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
