import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Armchair,
  BarChart3,
  ChefHat,
  ClipboardList,
  CreditCard,
  FolderTree,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  QrCode,
  Settings,
  UserCog,
  UserRound,
  Users,
  UtensilsCrossed,
  Wallet,
  X,
} from 'lucide-react';
import { ORDER_METHOD_LABELS, ROLE_ALLOWED_SECTIONS, ROLE_LABELS } from '../../constants.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { useCatalog } from '../../context/CatalogContext.tsx';
import { ApiError, subscribeEvents } from '../../lib/api.ts';
import {
  fetchStaffList,
  fetchStaffOrders,
  fetchStaffStockLogs,
  fetchStaffTransactions,
} from '../../lib/db.ts';
import {
  type AdminSection,
  type Order,
  OrderStatus,
  type StaffMember,
  StaffRole,
  type StockLog,
  type Transaction,
} from '../../types.ts';
import { playOrderChime } from '../../utils/format.ts';
import { BrandLogo } from '../BrandLogo.tsx';
import { EASE_OUT_EXPO } from '../MotionPrimitives.tsx';
import { BrandSplashScreen } from '../SundaneseDecor.tsx';
import { type ToastItem, ToastNotice } from '../ToastNotice.tsx';
import { CashierView } from './CashierView.tsx';
import {
  CategoriesView,
  GalleryView,
  MenuManagementView,
  TablesView,
} from './CatalogCrudViews.tsx';
import { CustomersView } from './CustomersView.tsx';
import { KitchenView } from './KitchenView.tsx';
import { LiveOrdersView } from './LiveOrdersView.tsx';
import { OverviewView } from './OverviewView.tsx';
import { QRCodeView } from './QRCodeView.tsx';
import { FinanceReportView, SalesReportView } from './ReportsView.tsx';
import { AccountView, SettingsView, UsersView } from './SettingsAndUsersViews.tsx';
import { StaffLoginView } from './StaffLoginView.tsx';
import { StockView } from './StockView.tsx';

interface AdminShellProps {
  onBackToSite: () => void;
  onTestTable: (tableNumber: string) => void;
}

const NAV_ITEMS: {
  id: AdminSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
  { id: 'orders', label: 'Pesanan Masuk', icon: ClipboardList },
  { id: 'kitchen', label: 'Dashboard Dapur', icon: ChefHat },
  { id: 'cashier', label: 'Dashboard Kasir', icon: CreditCard },
  { id: 'menu', label: 'Manajemen Menu', icon: UtensilsCrossed },
  { id: 'categories', label: 'Kategori Menu', icon: FolderTree },
  { id: 'tables', label: 'Manajemen Meja', icon: Armchair },
  { id: 'qrcodes', label: 'QR Code Generator', icon: QrCode },
  { id: 'gallery', label: 'Galeri Restoran', icon: Images },
  { id: 'customers', label: 'Manajemen Pelanggan', icon: Users },
  { id: 'sales-report', label: 'Laporan Penjualan', icon: BarChart3 },
  { id: 'finance-report', label: 'Laporan Keuangan', icon: Wallet },
  { id: 'stock', label: 'Manajemen Stok', icon: Package },
  { id: 'settings', label: 'Pengaturan Restoran', icon: Settings },
  { id: 'users', label: 'Manajemen Pengguna', icon: UserCog },
  { id: 'account', label: 'Pengaturan Akun', icon: UserRound },
];

export const AdminShell: React.FC<AdminShellProps> = ({ onBackToSite, onTestTable }) => {
  const {
    user,
    authReady,
    ownerClaimed,
    staffProfile,
    role,
    isAuthorized,
    authLoading,
    authError,
    clearAuthError,
    signIn,
    setupOwner,
    signOut,
    refreshProfile,
  } = useAuth();
  const { settings, categories, menuItems, tables, galleryItems, isInitialized, refreshCatalog } =
    useCatalog();

  const [section, setSection] = useState<AdminSection>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [orderToast, setOrderToast] = useState<ToastItem | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [orders, setOrders] = useState<Order[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [stockLogs, setStockLogs] = useState<StockLog[]>([]);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);

  const initialOrdersLoaded = useRef(false);
  const seenOrderIds = useRef<Set<string>>(new Set());

  const allowedSections = useMemo(
    () => (role ? ROLE_ALLOWED_SECTIONS[role] : []),
    [role],
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Ensure active section is permitted for the user's role
  useEffect(() => {
    if (role && allowedSections.length > 0 && !allowedSections.includes(section)) {
      setSection(allowedSections[0]);
    }
  }, [role, allowedSections, section]);

  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const allowedSectionsRef = useRef(allowedSections);
  allowedSectionsRef.current = allowedSections;

  const handleUnauthorized = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) {
        void refreshProfile();
      }
    },
    [refreshProfile],
  );

  const loadOrders = useCallback(async () => {
    try {
      const list = await fetchStaffOrders();
      if (initialOrdersLoaded.current) {
        const newest = list.find(
          (o) => !seenOrderIds.current.has(o.id) && o.status === OrderStatus.PESANAN_BARU,
        );
        if (newest) {
          if (soundEnabledRef.current) playOrderChime();
          if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
          const sections = allowedSectionsRef.current;
          setOrderToast({
            id: Date.now(),
            tone: 'info',
            message: `Pesanan baru · ${newest.orderNumber}`,
            detail: `${newest.customerName} · ${
              newest.tableNumber
                ? `Meja ${newest.tableNumber}`
                : ORDER_METHOD_LABELS[newest.orderMethod]
            }`,
            actionLabel: sections.includes('orders')
              ? 'Buka Pesanan'
              : sections.includes('kitchen')
                ? 'Buka Dapur'
                : undefined,
            onAction: () => {
              if (sections.includes('orders')) setSection('orders');
              else if (sections.includes('kitchen')) setSection('kitchen');
            },
          });
          toastTimerRef.current = window.setTimeout(() => setOrderToast(null), 6000);
        }
      } else {
        initialOrdersLoaded.current = true;
      }
      seenOrderIds.current = new Set(list.map((o) => o.id));
      setOrders(list);
    } catch (err) {
      handleUnauthorized(err);
    }
  }, [handleUnauthorized]);

  const loadTransactions = useCallback(async () => {
    try {
      setTransactions(await fetchStaffTransactions());
    } catch (err) {
      handleUnauthorized(err);
    }
  }, [handleUnauthorized]);

  const loadStockLogs = useCallback(async () => {
    try {
      setStockLogs(await fetchStaffStockLogs());
    } catch (err) {
      handleUnauthorized(err);
    }
  }, [handleUnauthorized]);

  const loadStaff = useCallback(async () => {
    try {
      setStaffList(await fetchStaffList());
    } catch (err) {
      handleUnauthorized(err);
    }
  }, [handleUnauthorized]);

  // Fetch initial datasets + listen to real-time staff SSE updates
  useEffect(() => {
    if (!authReady || !isAuthorized || !role) {
      setOrders([]);
      setTransactions([]);
      setStockLogs([]);
      setStaffList([]);
      initialOrdersLoaded.current = false;
      seenOrderIds.current.clear();
      return;
    }

    const canSeeTransactions = role !== StaffRole.DAPUR;
    const canSeeStockLogs = role === StaffRole.OWNER || role === StaffRole.ADMIN;
    const canSeeStaff = role === StaffRole.OWNER;

    void loadOrders();
    if (canSeeTransactions) void loadTransactions();
    else setTransactions([]);
    if (canSeeStockLogs) void loadStockLogs();
    else setStockLogs([]);
    if (canSeeStaff) void loadStaff();
    else setStaffList([]);

    const unsub = subscribeEvents('/api/events/staff', (topic) => {
      if (topic === 'orders') void loadOrders();
      else if (topic === 'transactions' && canSeeTransactions) void loadTransactions();
      else if (topic === 'stock_logs' && canSeeStockLogs) void loadStockLogs();
      else if (topic === 'staff' && canSeeStaff) void loadStaff();
      else if (topic === 'catalog') void refreshCatalog();
    });

    const onFocus = () => {
      void loadOrders();
      if (canSeeTransactions) void loadTransactions();
      if (canSeeStockLogs) void loadStockLogs();
      if (canSeeStaff) void loadStaff();
    };
    window.addEventListener('focus', onFocus);

    return () => {
      unsub();
      window.removeEventListener('focus', onFocus);
    };
  }, [
    authReady,
    isAuthorized,
    role,
    loadOrders,
    loadTransactions,
    loadStockLogs,
    loadStaff,
    refreshCatalog,
  ]);

  const newOrderCount = useMemo(
    () => orders.filter((o) => o.status === OrderStatus.PESANAN_BARU).length,
    [orders],
  );

  // Loading auth gate
  if (!authReady) {
    return (
      <BrandSplashScreen
        visible
        logoUrl={settings.logoUrl}
        name={settings.name}
        tagline="Memuat Portal Staf"
      />
    );
  }

  // Unauthenticated staff login gate
  if (!user) {
    return (
      <StaffLoginView
        settings={settings}
        ownerClaimed={ownerClaimed || Boolean(settings.ownerClaimed || isInitialized)}
        authLoading={authLoading}
        authError={authError}
        onClearError={clearAuthError}
        onSignIn={signIn}
        onSetupOwner={setupOwner}
        onBackToSite={onBackToSite}
      />
    );
  }

  // Signed in but not authorized as active staff
  if (!isAuthorized || !role || !staffProfile) {
    return (
      <div className="min-h-screen bg-bamboo-weave flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] p-8 text-center shadow-lg">
          <BrandLogo src={settings.logoUrl} size="lg" className="mx-auto border-[#C5A46D]/70" />
          <h1 className="mt-5 font-display text-2xl font-semibold text-[#183B2B]">
            Akses Belum Terdaftar
          </h1>
          <p className="mt-2 text-sm text-[#5A5C50] leading-relaxed">
            Akun <strong className="text-[#292A24]">{user.email}</strong> belum terdaftar sebagai
            staf aktif {settings.name}. Hubungi Owner untuk mendaftarkan email ini.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => void signOut()}
              className="w-full py-2.5 text-sm font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] transition-colors"
            >
              Keluar &amp; Ganti Akun
            </button>
            <button
              type="button"
              onClick={onBackToSite}
              className="w-full py-2.5 text-sm font-medium rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/60 text-[#292A24] hover:bg-[#EFE5D3] transition-colors"
            >
              Kembali ke Halaman Pelanggan
            </button>
          </div>
        </div>
      </div>
    );
  }

  const visibleNav = NAV_ITEMS.filter((item) => allowedSections.includes(item.id));
  const currentTitle = visibleNav.find((n) => n.id === section)?.label || 'Dashboard';

  const handleSelectNav = (id: AdminSection) => {
    setSection(id);
    setSidebarOpen(false);
  };

  const renderSidebarContent = (isMobile: boolean) => (
    <div className="flex h-full flex-col bg-deep-weave text-[#FFFDF6]">
      <div className="h-16 px-5 border-b border-[#C5A46D]/25 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <BrandLogo src={settings.logoUrl} size="sm" className="border-[#C5A46D]/70" />
          <div className="min-w-0">
            <p className="font-display text-sm font-semibold text-[#FFFDF6] truncate">
              {settings.name}
            </p>
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#C5A46D]">Portal Staf</p>
          </div>
        </div>
        {isMobile && (
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="p-1.5 rounded-lg text-[#F3EBDD]/80 hover:bg-white/10"
            aria-label="Tutup menu"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1 no-scrollbar" aria-label="Menu dashboard">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          const showCount = item.id === 'orders' && newOrderCount > 0;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectNav(item.id)}
              className={`relative w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 text-sm rounded-lg transition-colors text-left ${
                active
                  ? 'text-[#FFFDF6] font-medium'
                  : 'text-[#F3EBDD]/75 hover:text-[#FFFDF6] hover:bg-white/8'
              }`}
            >
              {active && (
                <motion.span
                  layoutId={isMobile ? 'admin-nav-mobile' : 'admin-nav-desktop'}
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  className="absolute inset-0 rounded-lg bg-[#234D35] border border-[#C5A46D]/45 shadow-xs"
                />
              )}
              <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${active ? 'text-[#C5A46D]' : 'text-[#F3EBDD]/65'}`}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </span>
              {showCount && (
                <span
                  className={`relative z-10 font-mono text-xs font-semibold tabular-nums shrink-0 ${
                    active ? 'text-[#C5A46D]' : 'text-[#C5A46D]'
                  }`}
                >
                  {newOrderCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-[#C5A46D]/25 p-4 space-y-3 shrink-0 bg-[#122D21]/60">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#FFFDF6] truncate">{staffProfile.name}</p>
          <p className="text-[11px] text-[#F3EBDD]/70 truncate">
            {ROLE_LABELS[role]} · {staffProfile.email}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBackToSite}
            className="flex-1 py-2 text-xs font-medium rounded-lg border border-[#C5A46D]/40 text-[#FFFDF6] hover:bg-white/10 transition-colors whitespace-nowrap"
          >
            Lihat Web
          </button>
          <button
            type="button"
            onClick={() => void signOut()}
            className="p-2 rounded-lg border border-[#FFFDF6]/20 text-[#F3EBDD]/80 hover:text-red-200 hover:border-red-300/40 hover:bg-red-500/15 transition-colors"
            aria-label="Keluar"
            title="Keluar"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full flex bg-[#F3EBDD] text-[#292A24] overflow-x-clip">
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:block w-68 shrink-0 sticky top-0 h-screen border-r border-[#C5A46D]/25 no-print">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Animated Sidebar Drawer */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            key="mobile-sidebar"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex lg:hidden bg-[#0E2118]/60 backdrop-blur-[2px] no-print"
            onClick={() => setSidebarOpen(false)}
          >
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.3, ease: EASE_OUT_EXPO }}
              onClick={(e) => e.stopPropagation()}
              className="w-72 max-w-[85vw] h-full shadow-2xl border-r border-[#C5A46D]/30"
            >
              {renderSidebarContent(true)}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-[#FFFDF6]/95 backdrop-blur-md border-b border-[#DDD1BC] px-4 sm:px-6 lg:px-8 xl:px-10 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#183B2B] hover:bg-[#EFE5D3] transition-colors"
              aria-label="Buka navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display text-lg sm:text-xl font-semibold text-[#183B2B] truncate">
              {currentTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3 text-xs text-[#5A5C50] shrink-0">
            {newOrderCount > 0 && allowedSections.includes('orders') && section !== 'orders' && (
              <button
                type="button"
                onClick={() => setSection('orders')}
                className="px-3.5 py-1.5 rounded-lg border border-[#C5A46D] bg-[#F3EBDD] text-[#79563B] font-semibold hover:bg-[#EFE5D3] transition-colors whitespace-nowrap"
              >
                {newOrderCount} pesanan baru
              </button>
            )}
            <span className="hidden sm:inline font-semibold text-[#234D35]">
              {ROLE_LABELS[role]}
            </span>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 min-w-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={section}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
              className="w-full min-w-0"
            >
              {section === 'overview' && allowedSections.includes('overview') && (
                <OverviewView
                  orders={orders}
                  transactions={transactions}
                  menuItems={menuItems}
                  isInitialized={isInitialized}
                  role={role}
                  userEmail={staffProfile.email}
                  userName={staffProfile.name}
                  userUid={user.uid}
                  onNavigate={setSection}
                />
              )}
              {section === 'orders' && allowedSections.includes('orders') && (
                <LiveOrdersView
                  orders={orders}
                  soundEnabled={soundEnabled}
                  onToggleSound={() => setSoundEnabled((v) => !v)}
                />
              )}
              {section === 'kitchen' && allowedSections.includes('kitchen') && (
                <KitchenView orders={orders} />
              )}
              {section === 'cashier' && allowedSections.includes('cashier') && (
                <CashierView
                  orders={orders}
                  transactions={transactions}
                  settings={settings}
                  cashierEmail={staffProfile.email}
                  cashierName={staffProfile.name}
                />
              )}
              {section === 'menu' && allowedSections.includes('menu') && (
                <MenuManagementView
                  menuItems={menuItems}
                  categories={categories}
                  stockEnabled={settings.stockEnabled}
                />
              )}
              {section === 'categories' && allowedSections.includes('categories') && (
                <CategoriesView categories={categories} />
              )}
              {section === 'tables' && allowedSections.includes('tables') && (
                <TablesView tables={tables} />
              )}
              {section === 'qrcodes' && allowedSections.includes('qrcodes') && (
                <QRCodeView
                  tables={tables}
                  settings={settings}
                  role={role}
                  onTestTable={onTestTable}
                />
              )}
              {section === 'gallery' && allowedSections.includes('gallery') && (
                <GalleryView galleryItems={galleryItems} />
              )}
              {section === 'customers' && allowedSections.includes('customers') && (
                <CustomersView orders={orders} />
              )}
              {section === 'sales-report' && allowedSections.includes('sales-report') && (
                <SalesReportView orders={orders} settings={settings} />
              )}
              {section === 'finance-report' && allowedSections.includes('finance-report') && (
                <FinanceReportView
                  orders={orders}
                  transactions={transactions}
                  settings={settings}
                  categories={categories}
                  menuItems={menuItems}
                  tables={tables}
                  galleryItems={galleryItems}
                  stockLogs={stockLogs}
                />
              )}
              {section === 'stock' && allowedSections.includes('stock') && (
                <StockView
                  menuItems={menuItems}
                  stockLogs={stockLogs}
                  settings={settings}
                  role={role}
                  actorEmail={staffProfile.email}
                />
              )}
              {section === 'settings' && allowedSections.includes('settings') && (
                <SettingsView settings={settings} />
              )}
              {section === 'users' && allowedSections.includes('users') && (
                <UsersView staffList={staffList} currentUserUid={user.uid} />
              )}
              {section === 'account' && (
                <AccountView
                  name={staffProfile.name}
                  email={staffProfile.email}
                  role={role}
                  onSignOut={signOut}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <ToastNotice
        toast={orderToast}
        onDismiss={() => setOrderToast(null)}
        position="top-right"
      />
    </div>
  );
};
