import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';
import {
  AlertCircle,
  ArrowDown,
  Check,
  Clock,
  MapPin,
  Menu,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  QrCode,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useCatalog } from '../../context/CatalogContext.tsx';
import type { PlaceOrderResult } from '../../lib/db.ts';
import type { CartItem, GalleryItem, MenuItem } from '../../types.ts';
import {
  formatPhoneForTel,
  formatPhoneForWhatsApp,
  formatRupiah,
  getOperatingStatusWib,
} from '../../utils/format.ts';
import { BrandLogo, SafeImage } from '../BrandLogo.tsx';
import { EASE_OUT_EXPO, ModalBackdrop, RevealSection } from '../MotionPrimitives.tsx';
import { PWAInstallButton } from '../PWAControls.tsx';
import {
  BotanicalLeafCorner,
  BrandSplashScreen,
  GoldHairlineDivider,
} from '../SundaneseDecor.tsx';
import { type ToastItem, ToastNotice } from '../ToastNotice.tsx';
import { CartDrawer } from './CartDrawer.tsx';
import { MenuDetailModal } from './MenuDetailModal.tsx';
import { OrderTrackerModal } from './OrderTrackerModal.tsx';

interface CustomerAppProps {
  initialTableCode: string | null;
  initialTrackingToken: string | null;
  onNavigateAdmin: () => void;
  onClearTableParam: () => void;
}

const GUTTER = 'w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12';

export const CustomerApp: React.FC<CustomerAppProps> = ({
  initialTableCode,
  initialTrackingToken,
  onNavigateAdmin,
  onClearTableParam,
}) => {
  const { settings, categories, menuItems, tables, galleryItems, isInitialized } = useCatalog();
  const prefersReduced = useReducedMotion();

  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroImageY = useTransform(scrollYProgress, [0, 1], prefersReduced ? ['0%', '0%'] : ['0%', '14%']);
  const heroImageScale = useTransform(scrollYProgress, [0, 1], prefersReduced ? [1, 1] : [1.02, 1.1]);

  const [showSplash, setShowSplash] = useState(true);
  const [scrolled, setScrolled] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartPulseKey, setCartPulseKey] = useState(0);
  const [addedFlashId, setAddedFlashId] = useState<string | null>(null);
  const [detailItem, setDetailItem] = useState<MenuItem | null>(null);
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);
  const [toast, setToast] = useState<ToastItem | null>(null);
  const [nowDate, setNowDate] = useState<Date>(() => new Date());
  const toastTimerRef = useRef<number | null>(null);

  const [trackerOpen, setTrackerOpen] = useState(Boolean(initialTrackingToken));
  const [trackerToken, setTrackerToken] = useState(initialTrackingToken || '');
  const [recentToken, setRecentToken] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem('kwm_last_tracking_token');
    } catch {
      return null;
    }
  });
  const [lockedTableCode, setLockedTableCode] = useState<string | null>(initialTableCode);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setLockedTableCode(initialTableCode);
    if (initialTableCode) {
      window.setTimeout(() => {
        document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' });
      }, 300);
    }
  }, [initialTableCode]);

  useEffect(() => {
    if (initialTrackingToken) {
      setTrackerToken(initialTrackingToken);
      setTrackerOpen(true);
    }
  }, [initialTrackingToken]);

  useEffect(() => {
    const timer = window.setTimeout(() => setShowSplash(false), 820);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const tick = () => setNowDate(new Date());
    const interval = window.setInterval(tick, 60_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((next: Omit<ToastItem, 'id'>) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), ...next });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3000);
  }, []);

  const matchedTable = useMemo(() => {
    if (!lockedTableCode) return null;
    return tables.find((t) => t.number.toUpperCase() === lockedTableCode.toUpperCase()) || null;
  }, [lockedTableCode, tables]);

  const tableDeactivated = Boolean(
    lockedTableCode && isInitialized && matchedTable && !matchedTable.isActive,
  );
  const activeLockedTable = lockedTableCode && !tableDeactivated ? lockedTableCode : null;

  const activeCategories = useMemo(
    () => categories.filter((c) => c.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
    [categories],
  );

  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems
      .filter((item) => {
        if (selectedCategory === 'BESTSELLER') return item.isBestseller;
        if (selectedCategory === 'RECOMMENDED') return item.isRecommended;
        if (selectedCategory !== 'ALL') return item.categoryId === selectedCategory;
        return true;
      })
      .filter((item) => {
        if (!q) return true;
        return (
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.categoryName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [menuItems, selectedCategory, searchQuery]);

  const bestsellers = useMemo(
    () => menuItems.filter((m) => m.isBestseller && m.isAvailable).slice(0, 8),
    [menuItems],
  );
  const recommended = useMemo(
    () => menuItems.filter((m) => m.isRecommended && m.isAvailable).slice(0, 8),
    [menuItems],
  );
  const activeGallery = useMemo(
    () => galleryItems.filter((g) => g.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
    [galleryItems],
  );

  const cartQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    cart.forEach((c) => map.set(c.menuItem.id, c.quantity));
    return map;
  }, [cart]);

  const totalCartItems = cart.reduce((sum, c) => sum + c.quantity, 0);

  const handleAddToCart = (item: MenuItem, quantity = 1, note = '') => {
    if (!item.isAvailable || item.price <= 0) return;
    if (settings.stockEnabled && item.stock <= 0) return;
    let added = false;
    setCart((prev) => {
      const existing = prev.find((c) => c.menuItem.id === item.id);
      if (existing) {
        const cap = settings.stockEnabled ? item.stock : 99;
        const nextQty = Math.min(cap, existing.quantity + quantity);
        if (nextQty === existing.quantity) return prev;
        added = true;
        return prev.map((c) =>
          c.menuItem.id === item.id
            ? { ...c, quantity: nextQty, note: note || c.note }
            : c,
        );
      }
      const cap = settings.stockEnabled ? item.stock : 99;
      const safeQty = Math.min(cap, Math.max(1, quantity));
      if (safeQty <= 0) return prev;
      added = true;
      return [...prev, { menuItem: item, quantity: safeQty, note }];
    });
    if (added) {
      setCartPulseKey((k) => k + 1);
      setAddedFlashId(item.id);
      window.setTimeout(() => {
        setAddedFlashId((curr) => (curr === item.id ? null : curr));
      }, 950);
      showToast({
        message: `${item.name} ditambahkan`,
        detail: `${quantity} porsi masuk ke keranjang.`,
        actionLabel: 'Buka Keranjang',
        onAction: () => setCartOpen(true),
      });
    }
  };

  const handleUpdateQty = (menuItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => {
          if (c.menuItem.id !== menuItemId) return c;
          const next = c.quantity + delta;
          if (settings.stockEnabled && delta > 0 && next > c.menuItem.stock) return c;
          return { ...c, quantity: Math.min(99, next) };
        })
        .filter((c) => c.quantity > 0),
    );
  };

  const handleUpdateNote = (menuItemId: string, note: string) => {
    setCart((prev) => prev.map((c) => (c.menuItem.id === menuItemId ? { ...c, note } : c)));
  };

  const handleRemoveItem = (menuItemId: string) => {
    setCart((prev) => prev.filter((c) => c.menuItem.id !== menuItemId));
  };

  const handleOrderSuccess = (res: PlaceOrderResult) => {
    setRecentToken(res.trackingToken);
    try {
      window.localStorage.setItem('kwm_last_tracking_token', res.trackingToken);
    } catch {
      // Ignore storage errors.
    }
  };

  const scrollToSection = (id: string) => {
    setMobileNavOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const whatsappDigits = settings.phone ? formatPhoneForWhatsApp(settings.phone) : null;
  const telHref = settings.phone ? formatPhoneForTel(settings.phone) : null;
  const operatingStatus = useMemo(
    () => getOperatingStatusWib(settings.operatingHours, nowDate),
    [settings.operatingHours, nowDate],
  );
  const allDaysSameHours = useMemo(() => {
    if (!operatingStatus.schedule || operatingStatus.schedule.length === 0) return null;
    const first = operatingStatus.schedule[0];
    if (first.isClosed) return null;
    return operatingStatus.schedule.every((d) => !d.isClosed && d.hoursText === first.hoursText)
      ? first.hoursText
      : null;
  }, [operatingStatus.schedule]);
  const hasTopStrip = Boolean(settings.promoText.trim() || lockedTableCode);
  const solidHeader = scrolled || mobileNavOpen || hasTopStrip;

  const renderMenuCard = (item: MenuItem, index: number) => {
    const qty = cartQtyMap.get(item.id) || 0;
    const outOfStock = !item.isAvailable || (settings.stockEnabled && item.stock <= 0);
    const priceUnset = item.price <= 0;
    const canAdd = !outOfStock && !priceUnset && !tableDeactivated;
    const justAdded = addedFlashId === item.id;

    const metaParts: string[] = [item.categoryName];
    if (item.isBestseller) metaParts.push('Bestseller');
    else if (item.isRecommended) metaParts.push('Rekomendasi');
    if (settings.stockEnabled && !outOfStock) metaParts.push(`Sisa ${item.stock}`);

    return (
      <motion.article
        key={item.id}
        layout="position"
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.08 }}
        transition={{ duration: 0.42, delay: Math.min(index * 0.04, 0.24), ease: EASE_OUT_EXPO }}
        className="group min-w-0 flex flex-col bg-[#FFFDF6] border border-[#DDD1BC] rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-[#C5A46D] hover:shadow-[0_14px_32px_-16px_rgba(24,59,43,0.28)]"
      >
        <button
          type="button"
          onClick={() => setDetailItem(item)}
          className="relative aspect-[4/3] w-full overflow-hidden bg-[#EFE5D3] text-left focus-visible:outline-none"
          aria-label={`Lihat detail ${item.name}`}
        >
          <SafeImage
            src={item.imageUrl}
            alt={item.name}
            fallbackLabel={item.name}
            className={`w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06] ${
              outOfStock ? 'opacity-55 grayscale' : ''
            }`}
          />
          {outOfStock && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#183B2B]/45">
              <span className="px-3.5 py-1 text-xs font-semibold tracking-wide uppercase text-[#FFFDF6] bg-[#183B2B] border border-[#C5A46D]/50 rounded-md">
                Habis
              </span>
            </div>
          )}
        </button>

        <div className="flex flex-1 flex-col min-w-0 p-4 sm:p-5">
          <p className="text-xs font-medium text-[#79563B] truncate">{metaParts.join(' · ')}</p>
          <button
            type="button"
            onClick={() => setDetailItem(item)}
            className="mt-1.5 text-left"
          >
            <h3 className="font-display text-lg font-semibold text-[#292A24] leading-snug group-hover:text-[#234D35] transition-colors">
              {item.name}
            </h3>
          </button>
          {item.description ? (
            <p className="mt-1.5 text-sm text-[#5A5C50] leading-relaxed line-clamp-2">
              {item.description}
            </p>
          ) : (
            <p className="mt-1.5 text-xs text-[#5A5C50]/75">
              {priceUnset ? 'Detail dan harga dikelola oleh restoran.' : '\u00A0'}
            </p>
          )}

          <div className="mt-auto pt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#EAE0CE]">
            <span
              className={
                priceUnset
                  ? 'text-xs text-[#79563B] font-medium min-w-0'
                  : 'font-mono text-sm font-semibold tabular-nums text-[#183B2B] min-w-0'
              }
            >
              {priceUnset ? 'Harga belum diatur' : formatRupiah(item.price)}
            </span>

            {qty > 0 && !justAdded ? (
              <div className="inline-flex items-center rounded-lg border border-[#234D35] bg-[#F3EBDD]/60">
                <button
                  type="button"
                  onClick={() => handleUpdateQty(item.id, -1)}
                  className="w-8 h-8 flex items-center justify-center text-[#183B2B] hover:bg-[#E5ECE5] rounded-l-lg transition-colors"
                  aria-label={`Kurangi ${item.name}`}
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <motion.span
                  key={qty}
                  initial={{ scale: 1.25 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.16 }}
                  className="w-7 text-center text-xs font-semibold font-mono tabular-nums text-[#292A24]"
                >
                  {qty}
                </motion.span>
                <button
                  type="button"
                  onClick={() => handleAddToCart(item)}
                  className="w-8 h-8 flex items-center justify-center text-[#183B2B] hover:bg-[#E5ECE5] rounded-r-lg transition-colors"
                  aria-label={`Tambah ${item.name}`}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={!canAdd && !justAdded}
                onClick={() => handleAddToCart(item)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg active:scale-[0.96] transition-all whitespace-nowrap shrink-0 ${
                  justAdded
                    ? 'bg-[#66845B] text-[#FFFDF6]'
                    : 'bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] disabled:bg-[#EFE5D3] disabled:text-[#5A5C50] disabled:cursor-not-allowed'
                }`}
              >
                {justAdded ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Ditambahkan</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{outOfStock ? 'Habis' : priceUnset ? 'Segera' : 'Tambah'}</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </motion.article>
    );
  };

  const categoryTabs = useMemo(
    () => [{ id: 'ALL', name: 'Semua' }, ...activeCategories.map((c) => ({ id: c.id, name: c.name }))],
    [activeCategories],
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F3EBDD] text-[#292A24] overflow-x-clip">
      <BrandSplashScreen
        visible={showSplash}
        logoUrl={settings.logoUrl}
        name={settings.name}
        tagline={settings.tagline || 'Rumah Makan Sunda'}
      />

      {/* Top Bar Wrapper — Fixed full-width with transparent-to-Deep-Green scroll transition */}
      <div className="fixed inset-x-0 top-0 z-40 w-full max-w-full overflow-x-clip no-print">
        {settings.promoText.trim() && (
          <div className="bg-[#234D35] border-b border-[#C5A46D]/30 text-[#FFFDF6] text-center text-xs sm:text-sm py-2 px-4">
            {settings.promoText}
          </div>
        )}

        {lockedTableCode && (
          <div
            className={`border-b py-2.5 text-xs sm:text-sm ${
              tableDeactivated
                ? 'bg-red-50 border-[#9B2C2C]/30 text-[#9B2C2C]'
                : 'bg-[#E5ECE5] border-[#234D35]/20 text-[#183B2B]'
            }`}
          >
            <div className={`${GUTTER} flex flex-wrap items-center justify-between gap-3`}>
              <div className="flex items-center gap-2">
                {tableDeactivated ? (
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <QrCode className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {tableDeactivated ? (
                    <>
                      QR Code <strong>Meja {lockedTableCode}</strong> sedang tidak aktif. Silakan
                      hubungi staf kami.
                    </>
                  ) : (
                    <>
                      Anda memesan dari <strong>Meja {lockedTableCode}</strong> · Mode Makan di
                      tempat aktif
                    </>
                  )}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setLockedTableCode(null);
                  onClearTableParam();
                }}
                className="text-xs font-semibold underline underline-offset-4 hover:opacity-80 whitespace-nowrap"
              >
                Keluar Mode Meja
              </button>
            </div>
          </div>
        )}

        <header
          className={`h-16 sm:h-[72px] transition-all duration-300 ${
            solidHeader
              ? 'bg-[#183B2B]/96 backdrop-blur-md border-b border-[#C5A46D]/25 shadow-md'
              : 'bg-gradient-to-b from-[#10241A]/75 via-[#10241A]/35 to-transparent border-b border-transparent'
          }`}
        >
          <div className={`${GUTTER} flex h-full items-center justify-between gap-2 sm:gap-4 lg:gap-6 min-w-0`}>
            {/* Zone 1: Brand */}
            <a
              href="#beranda"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('beranda');
              }}
              className="flex items-center gap-2 sm:gap-3 min-w-0 shrink"
            >
              <BrandLogo
                src={settings.logoUrl}
                alt={settings.name}
                size="sm"
                className="w-9 h-9 sm:w-10 sm:h-10 border-[#C5A46D]/70 shrink-0"
              />
              <span className="font-display text-sm sm:text-base lg:text-lg font-semibold tracking-tight text-[#FFFDF6] truncate">
                {settings.name}
              </span>
            </a>

            {/* Zone 2: 4 clean single-line nav links */}
            <nav
              aria-label="Navigasi utama"
              className="hidden md:flex items-center gap-5 lg:gap-8 text-sm font-medium text-[#F3EBDD]/85 shrink-0"
            >
              {[
                { id: 'beranda', label: 'Beranda' },
                { id: 'menu', label: 'Menu' },
                { id: 'galeri', label: 'Galeri' },
                { id: 'lokasi', label: 'Lokasi' },
              ].map((link) => (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection(link.id);
                  }}
                  className="hover:text-[#C5A46D] transition-colors whitespace-nowrap shrink-0"
                >
                  {link.label}
                </a>
              ))}
            </nav>

            {/* Zone 3: Single primary action (+ mobile menu trigger) */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <motion.button
                key={cartPulseKey}
                type="button"
                initial={cartPulseKey > 0 ? { scale: 1.09 } : false}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => setCartOpen(true)}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 text-xs sm:text-sm font-medium rounded-lg bg-[#234D35] border border-[#C5A46D]/55 text-[#FFFDF6] hover:bg-[#2C5E42] transition-colors whitespace-nowrap shrink-0 shadow-sm"
                aria-label={`Buka keranjang, ${totalCartItems} item`}
              >
                <ShoppingBag className="w-4 h-4 shrink-0 text-[#C5A46D]" aria-hidden="true" />
                <span className="hidden sm:inline">Keranjang</span>
                {totalCartItems > 0 && (
                  <span className="font-mono text-xs tabular-nums text-[#C5A46D]">
                    <span className="sm:hidden">{totalCartItems}</span>
                    <span className="hidden sm:inline">({totalCartItems})</span>
                  </span>
                )}
              </motion.button>

              <button
                type="button"
                onClick={() => setMobileNavOpen((v) => !v)}
                className="md:hidden p-2 rounded-lg text-[#FFFDF6] hover:bg-white/10 transition-colors shrink-0"
                aria-label="Menu navigasi"
                aria-expanded={mobileNavOpen}
              >
                {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </header>

        {/* Animated Mobile Navigation Sheet */}
        <AnimatePresence>
          {mobileNavOpen && (
            <motion.nav
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
              className="md:hidden overflow-hidden border-b border-[#C5A46D]/30 bg-[#183B2B] text-[#FFFDF6] px-4 shadow-xl"
              aria-label="Navigasi seluler"
            >
              <div className="py-4 space-y-1">
                {operatingStatus.isConfigured && (
                  <div className="mb-2 flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#122D21]/80 border border-[#C5A46D]/25 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#FFFDF6]">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          operatingStatus.isOpen ? 'bg-[#9CD3A4]' : 'bg-[#E08E79]'
                        }`}
                        aria-hidden="true"
                      />
                      {operatingStatus.label}
                    </span>
                    <span className="text-[#F3EBDD]/75 font-mono tabular-nums truncate">
                      {operatingStatus.todayHours}
                    </span>
                  </div>
                )}
                {[
                  { id: 'beranda', label: 'Beranda' },
                  { id: 'menu', label: 'Menu' },
                  { id: 'galeri', label: 'Galeri' },
                  { id: 'lokasi', label: 'Lokasi & Kontak' },
                ].map((link) => (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => scrollToSection(link.id)}
                    className="block w-full text-left px-3 py-2.5 text-sm font-medium text-[#FFFDF6] hover:bg-white/10 rounded-lg transition-colors"
                  >
                    {link.label}
                  </button>
                ))}
                <div className="my-2 border-t border-[#C5A46D]/20" />
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    setTrackerToken(recentToken || '');
                    setTrackerOpen(true);
                  }}
                  className="block w-full text-left px-3 py-2.5 text-sm font-medium text-[#F3EBDD]/85 hover:bg-white/10 rounded-lg transition-colors"
                >
                  Cek Status Pesanan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    onNavigateAdmin();
                  }}
                  className="block w-full text-left px-3 py-2.5 text-sm font-medium text-[#C5A46D] hover:bg-white/10 rounded-lg transition-colors"
                >
                  Portal Staf
                </button>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </div>

      <main className="flex-1 w-full">
        {/* Full-Bleed Editorial Hero with Subtle Parallax */}
        <section
          id="beranda"
          ref={heroRef}
          className="relative w-full min-h-[90svh] flex flex-col justify-end overflow-hidden bg-[#10241A]"
        >
          <motion.div
            style={{ y: heroImageY, scale: heroImageScale }}
            className="absolute inset-0 will-change-transform"
          >
            <SafeImage
              src={settings.heroImageUrl}
              alt={`Suasana saung ${settings.name}`}
              fallbackLabel={settings.name}
              loading="eager"
              className="w-full h-full object-cover object-center"
            />
          </motion.div>

          {/* Editorial Deep Green Scrim */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#0E2118]/92 via-[#183B2B]/65 to-[#183B2B]/25"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#0E2118]/92 via-transparent to-[#0E2118]/35"
          />

          <div
            className={`${GUTTER} relative z-10 flex-1 flex flex-col justify-end ${
              hasTopStrip ? 'pt-36 sm:pt-40' : 'pt-28 sm:pt-32 lg:pt-36'
            } pb-10 sm:pb-16 lg:pb-20`}
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
              <div className="lg:col-span-7 xl:col-span-7 min-w-0">
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, delay: 0.12, ease: EASE_OUT_EXPO }}
                  className="flex items-center gap-3 sm:gap-4 max-w-full"
                >
                  <BrandLogo
                    src={settings.logoUrl}
                    alt={settings.name}
                    size="lg"
                    className="w-16 h-16 sm:w-20 sm:h-20 border-2 border-[#C5A46D]/80 shadow-xl shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-medium uppercase tracking-[0.16em] sm:tracking-[0.2em] text-[#C5A46D] break-words">
                      {settings.tagline || 'Rumah Makan Sunda'}
                    </p>
                    <p className="mt-1 text-xs sm:text-sm text-[#F3EBDD]/85 break-words">
                      {settings.address}
                    </p>
                  </div>
                </motion.div>

                <motion.h1
                  initial={{ opacity: 0, y: 22 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.65, delay: 0.2, ease: EASE_OUT_EXPO }}
                  className="mt-5 sm:mt-6 font-display text-3xl sm:text-5xl lg:text-6xl xl:text-7xl font-semibold tracking-tight text-[#FFFDF6] leading-[1.08] break-words"
                >
                  {settings.name}
                </motion.h1>

                <motion.div
                  initial={{ opacity: 0, scaleX: 0 }}
                  animate={{ opacity: 1, scaleX: 1 }}
                  transition={{ duration: 0.5, delay: 0.3, ease: EASE_OUT_EXPO }}
                  className="origin-left mt-5"
                >
                  <GoldHairlineDivider />
                </motion.div>

                <motion.p
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.34, ease: EASE_OUT_EXPO }}
                  className="mt-5 text-sm sm:text-base lg:text-lg text-[#F3EBDD]/90 leading-relaxed max-w-[58ch]"
                >
                  {settings.description}
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, delay: 0.42, ease: EASE_OUT_EXPO }}
                  className="mt-7 sm:mt-8 flex flex-wrap items-center gap-2.5 sm:gap-3.5"
                >
                  <button
                    type="button"
                    onClick={() => scrollToSection('menu')}
                    className="px-5 sm:px-7 py-3 sm:py-3.5 text-sm font-medium rounded-lg bg-[#234D35] border border-[#C5A46D]/60 text-[#FFFDF6] hover:bg-[#2C5E42] active:scale-[0.98] transition-all whitespace-nowrap shadow-lg"
                  >
                    Pesan Sekarang
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('menu')}
                    className="px-5 sm:px-7 py-3 sm:py-3.5 text-sm font-medium rounded-lg border border-[#FFFDF6]/40 bg-[#FFFDF6]/10 backdrop-blur-xs text-[#FFFDF6] hover:bg-[#FFFDF6]/20 active:scale-[0.98] transition-all whitespace-nowrap"
                  >
                    Lihat Menu
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('lokasi')}
                    className="inline-flex items-center gap-2 px-5 sm:px-6 py-3 sm:py-3.5 text-sm font-medium rounded-lg border border-[#C5A46D]/45 bg-[#10241A]/55 backdrop-blur-xs text-[#F3EBDD] hover:bg-[#183B2B]/80 active:scale-[0.98] transition-all whitespace-nowrap"
                  >
                    <Phone className="w-4 h-4 text-[#C5A46D] shrink-0" aria-hidden="true" />
                    <span>Hubungi Kami</span>
                  </button>
                </motion.div>

                {recentToken && (
                  <motion.button
                    type="button"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.55 }}
                    onClick={() => {
                      setTrackerToken(recentToken);
                      setTrackerOpen(true);
                    }}
                    className="mt-6 inline-block text-xs sm:text-sm font-medium text-[#C5A46D] underline underline-offset-4 hover:text-[#FFFDF6] transition-colors"
                  >
                    Pantau pesanan terakhir Anda
                  </motion.button>
                )}
              </div>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.48, ease: EASE_OUT_EXPO }}
                className="lg:col-span-5 xl:col-span-5 min-w-0 flex flex-col lg:items-end justify-end gap-4 text-[#F3EBDD]/85"
              >
                <div className="w-full max-w-sm rounded-xl border border-[#C5A46D]/35 bg-[#10241A]/75 backdrop-blur-xs px-4 py-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C5A46D]">
                      <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      Jam Operasional
                    </span>
                    {operatingStatus.isConfigured && (
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold border ${
                          operatingStatus.isOpen
                            ? 'bg-[#234D35]/90 border-[#C5A46D]/45 text-[#FFFDF6]'
                            : 'bg-[#2B1F19]/85 border-[#C5A46D]/35 text-[#F3EBDD]'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            operatingStatus.isOpen ? 'bg-[#9CD3A4]' : 'bg-[#E08E79]'
                          }`}
                          aria-hidden="true"
                        />
                        {operatingStatus.label}
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-[#FFFDF6] font-medium">
                    {operatingStatus.isConfigured
                      ? allDaysSameHours
                        ? `Setiap hari · ${allDaysSameHours}`
                        : `${operatingStatus.todayName} · ${operatingStatus.todayHours}`
                      : settings.operatingHours.trim() || 'Jadwal operasional belum diatur'}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#F3EBDD]/75 border-t border-[#FFFDF6]/10">
                    {settings.phone.trim() && (
                      <span className="font-mono tabular-nums">{settings.phone}</span>
                    )}
                    <button
                      type="button"
                      onClick={() => scrollToSection('lokasi')}
                      className="text-[#C5A46D] hover:text-[#FFFDF6] underline underline-offset-4 transition-colors"
                    >
                      Lihat jadwal &amp; kontak
                    </button>
                  </div>
                </div>

                <p className="text-xs sm:text-sm lg:text-right max-w-sm leading-relaxed text-[#F3EBDD]/80">
                  {settings.address}
                </p>
                <button
                  type="button"
                  onClick={() => scrollToSection('menu')}
                  className="hidden sm:inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#C5A46D] hover:text-[#FFFDF6] transition-colors"
                >
                  <span>Jelajahi Sajian</span>
                  <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Full-Width Editorial Service Strip */}
        <section className="w-full border-y border-[#DDD1BC] bg-[#FFFDF6] py-10 sm:py-12">
          <div className={GUTTER}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-0 md:divide-x md:divide-[#DDD1BC]">
              <RevealSection delay={0} className="min-w-0 md:pr-8 lg:pr-12">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#79563B]">
                  01 · Saung &amp; QR Meja
                </p>
                <h2 className="mt-2 font-display text-xl font-semibold text-[#183B2B]">
                  Pesan Langsung dari Meja
                </h2>
                <p className="mt-1.5 text-sm text-[#5A5C50] leading-relaxed">
                  Pindai QR Code pada meja saung untuk mengunci nomor meja dan mengirim pesanan
                  langsung ke dapur tanpa perlu login.
                </p>
              </RevealSection>

              <RevealSection delay={0.08} className="min-w-0 md:px-8 lg:px-12">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#79563B]">
                  02 · Fleksibel
                </p>
                <h2 className="mt-2 font-display text-xl font-semibold text-[#183B2B]">
                  Empat Pilihan Layanan
                </h2>
                <p className="mt-1.5 text-sm text-[#5A5C50] leading-relaxed">
                  Tersedia makan di tempat, take away, dibungkus, serta layanan antar (delivery)
                  sesuai kebutuhan Anda.
                </p>
              </RevealSection>

              <RevealSection delay={0.16} className="min-w-0 md:pl-8 lg:pl-12">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#79563B]">
                  03 · Transparan
                </p>
                <h2 className="mt-2 font-display text-xl font-semibold text-[#183B2B]">
                  Tunai di Kasir &amp; COD
                </h2>
                <p className="mt-1.5 text-sm text-[#5A5C50] leading-relaxed">
                  Pembayaran dilakukan langsung di kasir atau secara COD saat pesanan pengantaran
                  tiba di tujuan, lengkap dengan pelacakan status.
                </p>
              </RevealSection>
            </div>
          </div>
        </section>

        {/* Bestseller / Recommended Highlights (only shown when Owner/Admin marks real items) */}
        {(bestsellers.length > 0 || recommended.length > 0) && (
          <section className="relative w-full border-b border-[#DDD1BC] bg-ivory-subtle py-16 lg:py-24 overflow-hidden">
            <div className={`${GUTTER} space-y-16`}>
              {bestsellers.length > 0 && (
                <div>
                  <RevealSection className="mb-8">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#79563B]">
                      Pilihan Favorit
                    </p>
                    <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#183B2B]">
                      Menu Bestseller
                    </h2>
                    <GoldHairlineDivider className="mt-3.5" />
                  </RevealSection>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 lg:gap-6">
                    {bestsellers.map((item, idx) => renderMenuCard(item, idx))}
                  </div>
                </div>
              )}

              {recommended.length > 0 && (
                <div>
                  <RevealSection className="mb-8">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#66845B]">
                      Saran Dapur
                    </p>
                    <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#183B2B]">
                      Rekomendasi Menu
                    </h2>
                    <GoldHairlineDivider className="mt-3.5" />
                  </RevealSection>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 lg:gap-6">
                    {recommended.map((item, idx) => renderMenuCard(item, idx))}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Full-Width Digital Menu Catalog */}
        <section
          id="menu"
          className="relative w-full bg-bamboo-weave py-16 sm:py-20 lg:py-24 overflow-hidden"
        >
          <BotanicalLeafCorner className="hidden lg:block absolute -top-6 -right-8 w-56 h-56 text-[#66845B]/16" flipX />

          <div className={`${GUTTER} relative z-10`}>
            <RevealSection className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#79563B]">
                  Katalog Hidangan
                </p>
                <h2 className="mt-2 font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#183B2B]">
                  Menu Digital
                </h2>
                <GoldHairlineDivider className="mt-3.5" />
              </div>

              <div className="relative w-full lg:w-96">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#79563B]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari menu atau kategori..."
                  className="w-full rounded-xl border border-[#DDD1BC] bg-[#FFFDF6] pl-10 pr-4 py-3 text-sm text-[#292A24] placeholder:text-[#5A5C50]/70 shadow-2xs"
                />
              </div>
            </RevealSection>

            {/* Animated Category Filter Tabs */}
            <div
              role="tablist"
              aria-label="Filter kategori menu"
              className="mt-8 flex max-w-full items-center gap-2 overflow-x-auto no-scrollbar pb-1"
            >
              {categoryTabs.map((tab) => {
                const active = selectedCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(tab.id)}
                    className={`relative px-4 py-2.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'text-[#FFFDF6]'
                        : 'text-[#5A5C50] hover:text-[#183B2B] bg-[#FFFDF6]/80 border border-[#DDD1BC]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="active-category-tab"
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-[#234D35] shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{tab.name}</span>
                  </button>
                );
              })}
            </div>

            {filteredMenu.length === 0 ? (
              <div className="mt-12 rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] p-12 text-center">
                <p className="font-display text-xl font-semibold text-[#183B2B]">
                  Menu tidak ditemukan
                </p>
                <p className="mt-1.5 text-sm text-[#5A5C50]">
                  Belum ada hidangan pada kategori atau kata kunci pencarian tersebut.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('ALL');
                    setSearchQuery('');
                  }}
                  className="mt-5 px-5 py-2.5 text-sm font-medium rounded-lg border border-[#DDD1BC] bg-[#F3EBDD]/60 text-[#292A24] hover:bg-[#EFE5D3] transition-colors"
                >
                  Tampilkan Semua Menu
                </button>
              </div>
            ) : (
              <motion.div
                layout
                className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 lg:gap-6"
              >
                {filteredMenu.map((item, idx) => renderMenuCard(item, idx))}
              </motion.div>
            )}
          </div>
        </section>

        {/* Full-Width Deep Green Editorial Gallery */}
        <section
          id="galeri"
          className="relative w-full bg-deep-weave text-[#FFFDF6] py-16 sm:py-20 lg:py-24 overflow-hidden"
        >
          <BotanicalLeafCorner className="hidden lg:block absolute -bottom-10 -left-10 w-60 h-60 text-[#C5A46D]/12" flipY />

          <div className={`${GUTTER} relative z-10`}>
            <RevealSection className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C5A46D]">
                  Suasana &amp; Sajian
                </p>
                <h2 className="mt-2 font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#FFFDF6]">
                  Galeri Restoran
                </h2>
                <GoldHairlineDivider className="mt-3.5" />
              </div>
              <p className="text-sm text-[#F3EBDD]/75 max-w-md leading-relaxed">
                Ketuk foto untuk melihat tampilan penuh suasana saung dan sajian Kedai Wulan
                Merindu.
              </p>
            </RevealSection>

            {activeGallery.length === 0 ? (
              <p className="mt-8 text-sm text-[#F3EBDD]/75">
                Belum ada foto galeri yang ditampilkan.
              </p>
            ) : (
              <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-5">
                {activeGallery.map((photo, idx) => {
                  const spanClass =
                    idx === 0
                      ? 'sm:col-span-2 lg:col-span-7 aspect-[16/10]'
                      : idx === 1
                        ? 'lg:col-span-5 aspect-[4/3] lg:aspect-auto lg:min-h-[340px]'
                        : 'lg:col-span-4 aspect-[4/3]';
                  return (
                    <motion.button
                      key={photo.id}
                      type="button"
                      initial={{ opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.1 }}
                      transition={{
                        duration: 0.48,
                        delay: Math.min(idx * 0.06, 0.25),
                        ease: EASE_OUT_EXPO,
                      }}
                      onClick={() => setLightboxItem(photo)}
                      className={`group relative min-w-0 overflow-hidden rounded-2xl border border-[#C5A46D]/30 bg-[#10241A] text-left ${spanClass}`}
                    >
                      <SafeImage
                        src={photo.imageUrl}
                        alt={photo.title}
                        fallbackLabel={photo.title}
                        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0C1D14]/90 via-[#0C1D14]/35 to-transparent p-5 sm:p-6">
                        <p className="font-display text-lg font-semibold text-[#FFFDF6]">
                          {photo.title}
                        </p>
                        {photo.caption && (
                          <p className="mt-1 text-xs text-[#F3EBDD]/80 line-clamp-2">
                            {photo.caption}
                          </p>
                        )}
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Full-Width Location & Operating Hours */}
        <section
          id="lokasi"
          className="relative w-full border-t border-[#DDD1BC] bg-ivory-subtle py-16 sm:py-20 lg:py-24 overflow-hidden"
        >
          <div className={`${GUTTER} relative z-10`}>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
              <RevealSection className="lg:col-span-5 min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#79563B]">
                  Kunjungi Kami
                </p>
                <h2 className="mt-2 font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#183B2B]">
                  Lokasi &amp; Kontak
                </h2>
                <GoldHairlineDivider className="mt-3.5" />
                <p className="mt-4 text-sm sm:text-base text-[#5A5C50] leading-relaxed max-w-md">
                  Nikmati suasana rumah makan Sunda yang hangat bersama keluarga, atau kirim
                  pesanan secara digital untuk makan di tempat, take away, dibungkus, dan delivery.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  {(whatsappDigits || telHref) && (
                    <a
                      href={whatsappDigits ? `https://wa.me/${whatsappDigits}` : `tel:${telHref}`}
                      target={whatsappDigits ? '_blank' : undefined}
                      rel={whatsappDigits ? 'noopener noreferrer' : undefined}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] transition-colors whitespace-nowrap"
                    >
                      <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Hubungi Kami</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setTrackerToken(recentToken || '');
                      setTrackerOpen(true);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg border border-[#234D35] text-[#234D35] hover:bg-[#234D35] hover:text-[#FFFDF6] transition-colors whitespace-nowrap"
                  >
                    Cek Status Pesanan
                  </button>
                </div>
              </RevealSection>

              <div className="lg:col-span-7 min-w-0 grid grid-cols-1 md:grid-cols-2 gap-8 border-t lg:border-t-0 lg:border-l border-[#DDD1BC] pt-8 lg:pt-2 lg:pl-10 xl:pl-12">
                <div className="space-y-8 min-w-0">
                  <RevealSection delay={0.05} className="min-w-0">
                    <MapPin className="w-5 h-5 text-[#234D35]" aria-hidden="true" />
                    <h3 className="mt-3 font-display text-lg font-semibold text-[#183B2B]">
                      Alamat
                    </h3>
                    <p className="mt-2 text-sm text-[#5A5C50] leading-relaxed break-words">
                      {settings.address}
                    </p>
                  </RevealSection>

                  <RevealSection delay={0.1} className="min-w-0">
                    <Phone className="w-5 h-5 text-[#234D35]" aria-hidden="true" />
                    <h3 className="mt-3 font-display text-lg font-semibold text-[#183B2B]">
                      Kontak
                    </h3>
                    {settings.phone.trim() ? (
                      <div className="mt-2 space-y-3">
                        <p className="text-sm sm:text-base text-[#292A24] font-mono font-medium tabular-nums break-words">
                          {settings.phone}
                        </p>
                        <div className="flex flex-wrap items-center gap-2.5">
                          {telHref && (
                            <a
                              href={`tel:${telHref}`}
                              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg border border-[#234D35] bg-[#FFFDF6] text-[#183B2B] hover:bg-[#E5ECE5] transition-colors whitespace-nowrap"
                            >
                              <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>Telepon</span>
                            </a>
                          )}
                          {whatsappDigits && (
                            <a
                              href={`https://wa.me/${whatsappDigits}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] transition-colors whitespace-nowrap"
                            >
                              <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>WhatsApp</span>
                            </a>
                          )}
                        </div>
                      </div>
                    ) : (
                      <p className="mt-2 text-sm text-[#5A5C50]">
                        Akan segera diperbarui oleh pengelola.
                      </p>
                    )}
                  </RevealSection>
                </div>

                <RevealSection delay={0.15} className="min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Clock className="w-5 h-5 text-[#234D35] shrink-0" aria-hidden="true" />
                      <h3 className="font-display text-lg font-semibold text-[#183B2B]">
                        Jam Operasional
                      </h3>
                    </div>
                    {operatingStatus.isConfigured && (
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${
                          operatingStatus.isOpen
                            ? 'bg-[#E5ECE5] border-[#234D35]/30 text-[#183B2B]'
                            : 'bg-[#EFE5D3] border-[#79563B]/35 text-[#79563B]'
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            operatingStatus.isOpen ? 'bg-[#234D35]' : 'bg-[#9B2C2C]'
                          }`}
                          aria-hidden="true"
                        />
                        {operatingStatus.label}
                      </span>
                    )}
                  </div>

                  {operatingStatus.schedule ? (
                    <dl className="mt-3.5 divide-y divide-[#EAE0CE] rounded-xl border border-[#DDD1BC] bg-[#FFFDF6] px-3.5 py-1">
                      {operatingStatus.schedule.map((entry) => {
                        const isToday = entry.dayIndex === operatingStatus.todayDayIndex;
                        return (
                          <div
                            key={entry.dayName}
                            className={`flex items-center justify-between gap-3 py-2 text-xs sm:text-sm ${
                              isToday ? 'font-semibold text-[#183B2B]' : 'text-[#5A5C50]'
                            }`}
                          >
                            <dt className="flex items-center gap-1.5 shrink-0">
                              <span>{entry.dayName}</span>
                              {isToday && (
                                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#234D35]">
                                  · Hari ini
                                </span>
                              )}
                            </dt>
                            <dd
                              className={`font-mono tabular-nums text-right ${
                                entry.isClosed ? 'text-[#79563B]' : ''
                              }`}
                            >
                              {entry.hoursText}
                            </dd>
                          </div>
                        );
                      })}
                    </dl>
                  ) : (
                    <p className="mt-2.5 text-sm text-[#5A5C50] leading-relaxed whitespace-pre-line">
                      {settings.operatingHours.trim() || 'Akan segera diperbarui oleh pengelola.'}
                    </p>
                  )}
                </RevealSection>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Full-Width Deep Green Footer */}
      <footer className="w-full border-t border-[#C5A46D]/30 bg-[#122D21] text-[#FFFDF6] no-print">
        <div className={`${GUTTER} py-12 lg:py-14`}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Brand & Contact */}
            <div className="lg:col-span-4 min-w-0 space-y-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <BrandLogo
                  src={settings.logoUrl}
                  alt={settings.name}
                  size="md"
                  className="border-[#C5A46D]/70 shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-display text-xl font-semibold text-[#FFFDF6] truncate">
                    {settings.name}
                  </p>
                  <p className="text-xs text-[#C5A46D] mt-0.5">
                    {settings.tagline || 'Rumah Makan Sunda'}
                  </p>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-[#F3EBDD]/75 leading-relaxed break-words">
                {settings.address}
              </p>
              {settings.phone.trim() && (
                <div className="space-y-2.5">
                  <p className="text-xs sm:text-sm font-mono tabular-nums text-[#FFFDF6]">
                    {settings.phone}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {telHref && (
                      <a
                        href={`tel:${telHref}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#C5A46D]/45 text-[#FFFDF6] hover:bg-[#FFFDF6]/10 transition-colors whitespace-nowrap"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#C5A46D] shrink-0" aria-hidden="true" />
                        <span>Telepon</span>
                      </a>
                    )}
                    {whatsappDigits && (
                      <a
                        href={`https://wa.me/${whatsappDigits}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#234D35] border border-[#C5A46D]/45 text-[#FFFDF6] hover:bg-[#2C5E42] transition-colors whitespace-nowrap"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-[#C5A46D] shrink-0" aria-hidden="true" />
                        <span>WhatsApp</span>
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Operating Hours */}
            <div className="lg:col-span-5 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C5A46D]">
                  Jam Operasional
                </p>
                {operatingStatus.isConfigured && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                      operatingStatus.isOpen
                        ? 'bg-[#234D35]/90 border-[#C5A46D]/45 text-[#FFFDF6]'
                        : 'bg-[#2B1F19]/85 border-[#C5A46D]/35 text-[#F3EBDD]'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        operatingStatus.isOpen ? 'bg-[#9CD3A4]' : 'bg-[#E08E79]'
                      }`}
                      aria-hidden="true"
                    />
                    {operatingStatus.label}
                  </span>
                )}
              </div>
              {operatingStatus.schedule ? (
                <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-x-6 gap-y-1 text-xs">
                  {operatingStatus.schedule.map((entry) => {
                    const isToday = entry.dayIndex === operatingStatus.todayDayIndex;
                    return (
                      <div
                        key={entry.dayName}
                        className={`flex items-center justify-between gap-2 py-1 border-b border-[#FFFDF6]/10 ${
                          isToday ? 'text-[#C5A46D] font-semibold' : 'text-[#F3EBDD]/75'
                        }`}
                      >
                        <dt className="shrink-0">{entry.dayName}</dt>
                        <dd className="font-mono tabular-nums text-right">{entry.hoursText}</dd>
                      </div>
                    );
                  })}
                </dl>
              ) : (
                <p className="text-xs text-[#F3EBDD]/75 whitespace-pre-line leading-relaxed">
                  {settings.operatingHours.trim() || 'Akan segera diperbarui oleh pengelola.'}
                </p>
              )}
            </div>

            {/* Navigation */}
            <div className="lg:col-span-3 min-w-0 flex flex-col items-start gap-3 text-sm">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C5A46D]">
                Tautan
              </p>
              <button
                type="button"
                onClick={() => scrollToSection('menu')}
                className="text-[#F3EBDD]/85 hover:text-[#C5A46D] transition-colors whitespace-nowrap"
              >
                Menu Digital
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('lokasi')}
                className="text-[#F3EBDD]/85 hover:text-[#C5A46D] transition-colors whitespace-nowrap"
              >
                Hubungi Kami
              </button>
              <button
                type="button"
                onClick={() => {
                  setTrackerToken(recentToken || '');
                  setTrackerOpen(true);
                }}
                className="text-[#F3EBDD]/85 hover:text-[#C5A46D] transition-colors whitespace-nowrap"
              >
                Cek Status Pesanan
              </button>
              <div className="pt-1">
                <PWAInstallButton variant="dark" />
              </div>
              <button
                type="button"
                onClick={onNavigateAdmin}
                className="text-[#C5A46D] hover:text-[#FFFDF6] font-medium underline underline-offset-4 transition-colors whitespace-nowrap"
              >
                Portal Staf
              </button>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-[#FFFDF6]/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#F3EBDD]/60">
            <p>
              © {new Date().getFullYear()} {settings.name}. Seluruh hak cipta dilindungi.
            </p>
            <p>Pembayaran tunai di kasir &amp; COD untuk pengantaran.</p>
          </div>
        </div>
      </footer>

      {/* Menu Detail Modal */}
      <MenuDetailModal
        item={detailItem}
        stockEnabled={settings.stockEnabled}
        existingQtyInCart={detailItem ? cartQtyMap.get(detailItem.id) || 0 : 0}
        tableDeactivated={tableDeactivated}
        onClose={() => setDetailItem(null)}
        onAdd={(item, qty, note) => handleAddToCart(item, qty, note)}
      />

      {/* Cart & Checkout Drawer */}
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        onUpdateQty={handleUpdateQty}
        onUpdateNote={handleUpdateNote}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
        tables={tables}
        lockedTableNumber={activeLockedTable}
        onOrderSuccess={handleOrderSuccess}
        onTrackOrder={(tok) => {
          setTrackerToken(tok);
          setTrackerOpen(true);
        }}
      />

      {/* Order Tracker Modal */}
      <OrderTrackerModal
        open={trackerOpen}
        initialToken={trackerToken}
        onClose={() => setTrackerOpen(false)}
      />

      {/* Animated Gallery Lightbox */}
      <ModalBackdrop
        open={Boolean(lightboxItem)}
        onClose={() => setLightboxItem(null)}
        maxWidthClass="max-w-5xl"
      >
        {lightboxItem && (
          <div className="relative bg-[#10241A] border border-[#C5A46D]/35 rounded-2xl overflow-hidden shadow-2xl">
            <button
              type="button"
              onClick={() => setLightboxItem(null)}
              className="absolute right-3.5 top-3.5 z-10 p-2 rounded-full bg-[#183B2B]/85 text-[#FFFDF6] hover:bg-[#183B2B] transition-colors"
              aria-label="Tutup foto"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={lightboxItem.imageUrl}
              alt={lightboxItem.title}
              className="max-h-[78vh] w-full object-contain bg-[#0A1710]"
            />
            <div className="px-6 py-4 text-[#FFFDF6] border-t border-[#C5A46D]/20">
              <p className="font-display text-lg font-semibold">{lightboxItem.title}</p>
              {lightboxItem.caption && (
                <p className="mt-0.5 text-xs text-[#F3EBDD]/80">{lightboxItem.caption}</p>
              )}
            </div>
          </div>
        )}
      </ModalBackdrop>

      <ToastNotice toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
};
