import {
  type AdminSection,
  type Category,
  type DiningTable,
  type GalleryItem,
  KitchenSubStatus,
  type MenuItem,
  OrderMethod,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  type RestaurantSettings,
  StaffRole,
} from './types.ts';

export const BRAND_LOGO_URL =
  '/assets/aistudio/file_00000000ff7c821185035f58bbacfbc7_ddf6b046.png';

export const ASSET_IMAGES = {
  hero: '/src/assets/images/hero_saung_sunda_1797581481005.jpg',
  ayamGoreng: '/src/assets/images/menu_ayam_goreng_1797581481287.jpg',
  sopDaging: '/src/assets/images/menu_sop_daging_1797581481808.jpg',
  tumisKangkung: '/src/assets/images/menu_tumis_kangkung_1797581479608.jpg',
  ayamBakarMadu: '/src/assets/images/menu_ayam_bakar_madu_1797581480722.jpg',
  esTehManis: '/src/assets/images/menu_es_teh_manis_1797581481421.jpg',
} as const;

export const PRESET_IMAGE_OPTIONS = [
  { label: 'Suasana Saung Restoran', url: ASSET_IMAGES.hero },
  { label: 'Ayam Goreng', url: ASSET_IMAGES.ayamGoreng },
  { label: 'Sop Daging', url: ASSET_IMAGES.sopDaging },
  { label: 'Tumis Kangkung', url: ASSET_IMAGES.tumisKangkung },
  { label: 'Ayam Bakar Madu', url: ASSET_IMAGES.ayamBakarMadu },
  { label: 'Es Teh Manis', url: ASSET_IMAGES.esTehManis },
] as const;

export const OFFICIAL_PHONE = '+62 812-9449-6476';

export const OFFICIAL_ADDRESS =
  'Sipayung, Kecamatan Cipanas, Kabupaten Lebak, Banten 42372';

export const DEFAULT_OPERATING_HOURS = [
  'Senin: 09.00–18.30 WIB',
  'Selasa: 09.00–18.30 WIB',
  'Rabu: 09.00–18.30 WIB',
  'Kamis: 09.00–18.30 WIB',
  'Jumat: 09.00–18.30 WIB',
  'Sabtu: 09.00–18.30 WIB',
  'Minggu: 09.00–18.30 WIB',
].join('\n');

export const DEFAULT_SETTINGS: RestaurantSettings = {
  name: 'Kedai Wulan Merindu',
  tagline: 'Rumah Makan Sunda',
  description:
    'Restoran Sunda di Sipayung, Cipanas, Lebak, Banten dengan suasana saung yang hangat, alami, dan nyaman untuk keluarga maupun kebersamaan.',
  logoUrl: BRAND_LOGO_URL,
  heroImageUrl: ASSET_IMAGES.hero,
  phone: OFFICIAL_PHONE,
  address: OFFICIAL_ADDRESS,
  operatingHours: DEFAULT_OPERATING_HOURS,
  promoText: '',
  productionUrl: '',
  stockEnabled: false,
  initialized: false,
  ownerClaimed: false,
};

export const INITIAL_CATEGORIES: Omit<Category, 'createdAt' | 'updatedAt'>[] = [
  { id: 'cat-makanan', name: 'Makanan', sortOrder: 1, isActive: true },
  { id: 'cat-ayam', name: 'Ayam dan Olahan', sortOrder: 2, isActive: true },
  { id: 'cat-sup', name: 'Sup', sortOrder: 3, isActive: true },
  { id: 'cat-sayuran', name: 'Sayuran', sortOrder: 4, isActive: true },
  { id: 'cat-minuman', name: 'Minuman', sortOrder: 5, isActive: true },
  { id: 'cat-lainnya', name: 'Menu Lainnya', sortOrder: 6, isActive: true },
];

/**
 * Only the 5 known initial dishes from the project brief.
 * Prices are intentionally 0 (unconfigured) and descriptions are empty so
 * no prices or ingredients are fabricated. Owner/Admin sets real values.
 */
export const INITIAL_MENU_ITEMS: Omit<MenuItem, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'menu-ayam-goreng',
    name: 'Ayam Goreng',
    description: '',
    price: 0,
    categoryId: 'cat-ayam',
    categoryName: 'Ayam dan Olahan',
    imageUrl: ASSET_IMAGES.ayamGoreng,
    isAvailable: true,
    isBestseller: false,
    isRecommended: false,
    stock: 0,
    lowStockThreshold: 5,
    sortOrder: 1,
  },
  {
    id: 'menu-sop-daging',
    name: 'Sop Daging',
    description: '',
    price: 0,
    categoryId: 'cat-sup',
    categoryName: 'Sup',
    imageUrl: ASSET_IMAGES.sopDaging,
    isAvailable: true,
    isBestseller: false,
    isRecommended: false,
    stock: 0,
    lowStockThreshold: 5,
    sortOrder: 2,
  },
  {
    id: 'menu-tumis-kangkung',
    name: 'Tumis Kangkung',
    description: '',
    price: 0,
    categoryId: 'cat-sayuran',
    categoryName: 'Sayuran',
    imageUrl: ASSET_IMAGES.tumisKangkung,
    isAvailable: true,
    isBestseller: false,
    isRecommended: false,
    stock: 0,
    lowStockThreshold: 5,
    sortOrder: 3,
  },
  {
    id: 'menu-ayam-bakar-madu',
    name: 'Ayam Bakar Madu',
    description: '',
    price: 0,
    categoryId: 'cat-ayam',
    categoryName: 'Ayam dan Olahan',
    imageUrl: ASSET_IMAGES.ayamBakarMadu,
    isAvailable: true,
    isBestseller: false,
    isRecommended: false,
    stock: 0,
    lowStockThreshold: 5,
    sortOrder: 4,
  },
  {
    id: 'menu-es-teh-manis',
    name: 'Es Teh Manis',
    description: '',
    price: 0,
    categoryId: 'cat-minuman',
    categoryName: 'Minuman',
    imageUrl: ASSET_IMAGES.esTehManis,
    isAvailable: true,
    isBestseller: false,
    isRecommended: false,
    stock: 0,
    lowStockThreshold: 5,
    sortOrder: 5,
  },
];

export const INITIAL_TABLES: Omit<DiningTable, 'createdAt' | 'updatedAt'>[] =
  Array.from({ length: 16 }, (_, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    return {
      id: `meja-${num}`,
      number: num,
      label: `Meja ${num}`,
      area: idx < 8 ? 'Saung Utama' : 'Area Taman',
      capacity: 4,
      isActive: true,
    };
  });

export const INITIAL_GALLERY_ITEMS: Omit<GalleryItem, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'gal-saung',
    title: 'Suasana Saung',
    caption: 'Kedai Wulan Merindu, Sipayung, Cipanas, Lebak, Banten.',
    imageUrl: ASSET_IMAGES.hero,
    sortOrder: 1,
    isActive: true,
  },
  {
    id: 'gal-ayam-goreng',
    title: 'Ayam Goreng',
    caption: 'Salah satu hidangan yang tersedia di Kedai Wulan Merindu.',
    imageUrl: ASSET_IMAGES.ayamGoreng,
    sortOrder: 2,
    isActive: true,
  },
  {
    id: 'gal-sop-daging',
    title: 'Sop Daging',
    caption: 'Sajian sup hangat untuk dinikmati bersama keluarga.',
    imageUrl: ASSET_IMAGES.sopDaging,
    sortOrder: 3,
    isActive: true,
  },
  {
    id: 'gal-ayam-bakar-madu',
    title: 'Ayam Bakar Madu',
    caption: 'Olahan ayam bakar madu Kedai Wulan Merindu.',
    imageUrl: ASSET_IMAGES.ayamBakarMadu,
    sortOrder: 4,
    isActive: true,
  },
  {
    id: 'gal-tumis-kangkung',
    title: 'Tumis Kangkung',
    caption: 'Menu sayuran segar pendamping hidangan utama.',
    imageUrl: ASSET_IMAGES.tumisKangkung,
    sortOrder: 5,
    isActive: true,
  },
  {
    id: 'gal-es-teh-manis',
    title: 'Es Teh Manis',
    caption: 'Minuman penyegar di suasana saung yang asri.',
    imageUrl: ASSET_IMAGES.esTehManis,
    sortOrder: 6,
    isActive: true,
  },
];

export const ORDER_METHOD_LABELS: Record<OrderMethod, string> = {
  [OrderMethod.MAKAN_DI_TEMPAT]: 'Makan di tempat',
  [OrderMethod.TAKE_AWAY]: 'Take Away',
  [OrderMethod.DIBUNGKUS]: 'Dibungkus',
  [OrderMethod.DELIVERY]: 'Delivery',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  [PaymentMethod.BAYAR_DI_KASIR]: 'Bayar di Kasir',
  [PaymentMethod.COD]: 'COD / Bayar di Tempat',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  [PaymentStatus.BELUM_BAYAR]: 'Belum Bayar',
  [PaymentStatus.LUNAS]: 'Lunas',
  [PaymentStatus.DIBATALKAN]: 'Dibatalkan',
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  [OrderStatus.PESANAN_BARU]: 'Pesanan Baru',
  [OrderStatus.DIKONFIRMASI]: 'Dikonfirmasi',
  [OrderStatus.SEDANG_DIMASAK]: 'Sedang Dimasak',
  [OrderStatus.SIAP_DISAJIKAN]: 'Siap Disajikan',
  [OrderStatus.SELESAI]: 'Selesai',
  [OrderStatus.DIBATALKAN]: 'Dibatalkan',
};

export const ORDER_STATUS_STEPS: OrderStatus[] = [
  OrderStatus.PESANAN_BARU,
  OrderStatus.DIKONFIRMASI,
  OrderStatus.SEDANG_DIMASAK,
  OrderStatus.SIAP_DISAJIKAN,
  OrderStatus.SELESAI,
];

export const KITCHEN_SUB_STATUS_LABELS: Record<KitchenSubStatus, string> = {
  [KitchenSubStatus.MENUNGGU]: 'Menunggu',
  [KitchenSubStatus.MULAI_DIMASAK]: 'Mulai Dimasak',
  [KitchenSubStatus.SEDANG_DIPROSES]: 'Sedang Diproses',
  [KitchenSubStatus.SIAP_DISAJIKAN]: 'Siap Disajikan',
};

export const ROLE_LABELS: Record<StaffRole, string> = {
  [StaffRole.OWNER]: 'Owner',
  [StaffRole.ADMIN]: 'Admin',
  [StaffRole.KASIR]: 'Kasir',
  [StaffRole.DAPUR]: 'Dapur',
};

export const ROLE_PERMISSIONS_SUMMARY: Record<StaffRole, string[]> = {
  [StaffRole.OWNER]: [
    'Akses penuh ke seluruh sistem dan data',
    'Melihat laporan keuangan & backup database',
    'Mengelola akun admin, kasir, dan dapur',
    'Mengubah seluruh pengaturan restoran & konten website',
  ],
  [StaffRole.ADMIN]: [
    'Mengelola pesanan masuk dan operasional meja',
    'Mengelola menu, kategori, stok, dan galeri',
    'Membuat dan mengelola QR Code meja',
    'Melihat manajemen pelanggan dan laporan penjualan',
  ],
  [StaffRole.KASIR]: [
    'Melihat pesanan masuk dan memverifikasi pembayaran',
    'Mengonfirmasi transaksi tunai dan mencetak struk',
    'Melihat riwayat transaksi dan laporan penjualan',
  ],
  [StaffRole.DAPUR]: [
    'Melihat daftar pesanan masuk untuk dimasak',
    'Memperbarui status masakan (Mulai Dimasak, Sedang Diproses, Siap Disajikan)',
    'Tidak memiliki akses ke menu keuangan atau pengaturan',
  ],
};

export const ROLE_ALLOWED_SECTIONS: Record<StaffRole, AdminSection[]> = {
  [StaffRole.OWNER]: [
    'overview',
    'orders',
    'kitchen',
    'cashier',
    'menu',
    'categories',
    'tables',
    'qrcodes',
    'gallery',
    'customers',
    'sales-report',
    'finance-report',
    'stock',
    'settings',
    'users',
    'account',
  ],
  [StaffRole.ADMIN]: [
    'overview',
    'orders',
    'kitchen',
    'menu',
    'categories',
    'tables',
    'qrcodes',
    'gallery',
    'customers',
    'sales-report',
    'stock',
    'account',
  ],
  [StaffRole.KASIR]: ['cashier', 'orders', 'sales-report', 'account'],
  [StaffRole.DAPUR]: ['kitchen', 'account'],
};

export const ORDER_STATUS_TONE: Record<OrderStatus, string> = {
  [OrderStatus.PESANAN_BARU]: 'text-[#8B5A1B]',
  [OrderStatus.DIKONFIRMASI]: 'text-[#234D35]',
  [OrderStatus.SEDANG_DIMASAK]: 'text-[#79563B]',
  [OrderStatus.SIAP_DISAJIKAN]: 'text-[#183B2B]',
  [OrderStatus.SELESAI]: 'text-[#5A5C50]',
  [OrderStatus.DIBATALKAN]: 'text-[#9B2C2C]',
};

export const PAYMENT_STATUS_TONE: Record<PaymentStatus, string> = {
  [PaymentStatus.BELUM_BAYAR]: 'text-[#8B5A1B]',
  [PaymentStatus.LUNAS]: 'text-[#234D35]',
  [PaymentStatus.DIBATALKAN]: 'text-[#9B2C2C]',
};
