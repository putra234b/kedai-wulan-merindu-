import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import cookieParser from 'cookie-parser';
import express, { type NextFunction, type Request, type Response } from 'express';

/* -------------------------------------------------------------------------- */
/*                                 CONSTANTS                                  */
/* -------------------------------------------------------------------------- */

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_DEV = process.argv.includes('--dev') || process.env.NODE_ENV === 'development';
const BCRYPT_ROUNDS = 12;
const SESSION_COOKIE = 'kwm_session';
const SESSION_TTL_SECONDS = 12 * 60 * 60; // 12 hours
const SESSION_TTL_MS = SESSION_TTL_SECONDS * 1000;

const STAFF_ROLES = ['OWNER', 'ADMIN', 'KASIR', 'DAPUR'] as const;
type StaffRole = (typeof STAFF_ROLES)[number];

const ORDER_METHODS = ['MAKAN_DI_TEMPAT', 'TAKE_AWAY', 'DIBUNGKUS', 'DELIVERY'] as const;
type OrderMethod = (typeof ORDER_METHODS)[number];

const ORDER_STATUSES = [
  'PESANAN_BARU',
  'DIKONFIRMASI',
  'SEDANG_DIMASAK',
  'SIAP_DISAJIKAN',
  'SELESAI',
  'DIBATALKAN',
] as const;
type OrderStatus = (typeof ORDER_STATUSES)[number];

const KITCHEN_STATUSES = [
  'MENUNGGU',
  'MULAI_DIMASAK',
  'SEDANG_DIPROSES',
  'SIAP_DISAJIKAN',
] as const;
type KitchenSubStatus = (typeof KITCHEN_STATUSES)[number];

const BRAND_LOGO_URL =
  '/assets/aistudio/file_00000000ff7c821185035f58bbacfbc7_ddf6b046.png';

const ASSET_IMAGES = {
  hero: '/src/assets/images/hero_saung_sunda_1797581481005.jpg',
  ayamGoreng: '/src/assets/images/menu_ayam_goreng_1797581481287.jpg',
  sopDaging: '/src/assets/images/menu_sop_daging_1797581481808.jpg',
  tumisKangkung: '/src/assets/images/menu_tumis_kangkung_1797581479608.jpg',
  ayamBakarMadu: '/src/assets/images/menu_ayam_bakar_madu_1797581480722.jpg',
  esTehManis: '/src/assets/images/menu_es_teh_manis_1797581481421.jpg',
} as const;

const OFFICIAL_PHONE = '+62 812-9449-6476';
const LEGACY_ADDRESS = 'Sipayung, Kecamatan Cipanas, Kabupaten Lebak, Banten';
const OFFICIAL_ADDRESS = 'Sipayung, Kecamatan Cipanas, Kabupaten Lebak, Banten 42372';
const DEFAULT_OPERATING_HOURS = [
  'Senin: 09.00–18.30 WIB',
  'Selasa: 09.00–18.30 WIB',
  'Rabu: 09.00–18.30 WIB',
  'Kamis: 09.00–18.30 WIB',
  'Jumat: 09.00–18.30 WIB',
  'Sabtu: 09.00–18.30 WIB',
  'Minggu: 09.00–18.30 WIB',
].join('\n');

const DEFAULT_SETTINGS = {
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

const INITIAL_CATEGORIES = [
  { id: 'cat-makanan', name: 'Makanan', sortOrder: 1, isActive: true },
  { id: 'cat-ayam', name: 'Ayam dan Olahan', sortOrder: 2, isActive: true },
  { id: 'cat-sup', name: 'Sup', sortOrder: 3, isActive: true },
  { id: 'cat-sayuran', name: 'Sayuran', sortOrder: 4, isActive: true },
  { id: 'cat-minuman', name: 'Minuman', sortOrder: 5, isActive: true },
  { id: 'cat-lainnya', name: 'Menu Lainnya', sortOrder: 6, isActive: true },
];

const INITIAL_MENU_ITEMS = [
  {
    id: 'menu-ayam-goreng',
    name: 'Ayam Goreng',
    description: '',
    price: 0,
    categoryId: 'cat-ayam',
    categoryName: 'Ayam dan Olahan',
    imageUrl: ASSET_IMAGES.ayamGoreng,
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
    sortOrder: 5,
  },
];

const INITIAL_TABLES = Array.from({ length: 16 }, (_, idx) => {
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

const INITIAL_GALLERY_ITEMS = [
  {
    id: 'gal-saung',
    title: 'Suasana Saung',
    caption: 'Kedai Wulan Merindu, Sipayung, Cipanas, Lebak, Banten.',
    imageUrl: ASSET_IMAGES.hero,
    sortOrder: 1,
  },
  {
    id: 'gal-ayam-goreng',
    title: 'Ayam Goreng',
    caption: 'Salah satu hidangan yang tersedia di Kedai Wulan Merindu.',
    imageUrl: ASSET_IMAGES.ayamGoreng,
    sortOrder: 2,
  },
  {
    id: 'gal-sop-daging',
    title: 'Sop Daging',
    caption: 'Sajian sup hangat untuk dinikmati bersama keluarga.',
    imageUrl: ASSET_IMAGES.sopDaging,
    sortOrder: 3,
  },
  {
    id: 'gal-ayam-bakar-madu',
    title: 'Ayam Bakar Madu',
    caption: 'Olahan ayam bakar madu Kedai Wulan Merindu.',
    imageUrl: ASSET_IMAGES.ayamBakarMadu,
    sortOrder: 4,
  },
  {
    id: 'gal-tumis-kangkung',
    title: 'Tumis Kangkung',
    caption: 'Menu sayuran segar pendamping hidangan utama.',
    imageUrl: ASSET_IMAGES.tumisKangkung,
    sortOrder: 5,
  },
  {
    id: 'gal-es-teh-manis',
    title: 'Es Teh Manis',
    caption: 'Minuman penyegar di suasana saung yang asri.',
    imageUrl: ASSET_IMAGES.esTehManis,
    sortOrder: 6,
  },
];

// Pre-computed dummy bcrypt hash so unknown-email logins spend comparable CPU time.
const DUMMY_BCRYPT_HASH = bcrypt.hashSync(crypto.randomBytes(24).toString('hex'), BCRYPT_ROUNDS);

/* -------------------------------------------------------------------------- */
/*                                  DATABASE                                  */
/* -------------------------------------------------------------------------- */

const rawDbPath = (process.env.DATABASE_PATH || '').trim();
const dbPath = rawDbPath ? path.resolve(rawDbPath) : path.resolve(__dirname, 'data', 'kedai.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new DatabaseSync(dbPath);
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;

  CREATE TABLE IF NOT EXISTS settings (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    tagline TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    logo_url TEXT NOT NULL DEFAULT '',
    hero_image_url TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    address TEXT NOT NULL DEFAULT '',
    operating_hours TEXT NOT NULL DEFAULT '',
    promo_text TEXT NOT NULL DEFAULT '',
    production_url TEXT NOT NULL DEFAULT '',
    stock_enabled INTEGER NOT NULL DEFAULT 0,
    initialized INTEGER NOT NULL DEFAULT 0,
    owner_claimed INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('OWNER', 'ADMIN', 'KASIR', 'DAPUR')),
    is_active INTEGER NOT NULL DEFAULT 1,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
  CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
  CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

  CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 1,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS menu_items (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    price INTEGER NOT NULL DEFAULT 0,
    category_id TEXT NOT NULL,
    category_name TEXT NOT NULL,
    image_url TEXT NOT NULL DEFAULT '',
    is_available INTEGER NOT NULL DEFAULT 1,
    is_bestseller INTEGER NOT NULL DEFAULT 0,
    is_recommended INTEGER NOT NULL DEFAULT 0,
    stock INTEGER NOT NULL DEFAULT 0,
    low_stock_threshold INTEGER NOT NULL DEFAULT 5,
    sort_order INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_menu_sort ON menu_items(sort_order, name);

  CREATE TABLE IF NOT EXISTS tables (
    id TEXT PRIMARY KEY,
    number TEXT NOT NULL,
    label TEXT NOT NULL,
    area TEXT NOT NULL DEFAULT 'Saung Utama',
    capacity INTEGER NOT NULL DEFAULT 4,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS gallery_items (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    caption TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 1,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    order_number TEXT NOT NULL,
    tracking_token TEXT NOT NULL UNIQUE,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    order_method TEXT NOT NULL,
    table_number TEXT NOT NULL DEFAULT '',
    delivery_address TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    items_json TEXT NOT NULL,
    item_count INTEGER NOT NULL,
    subtotal INTEGER NOT NULL,
    total INTEGER NOT NULL,
    payment_method TEXT NOT NULL,
    payment_status TEXT NOT NULL,
    status TEXT NOT NULL,
    kitchen_sub_status TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);

  CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    transaction_number TEXT NOT NULL,
    order_id TEXT NOT NULL UNIQUE,
    order_number TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    order_method TEXT NOT NULL,
    table_number TEXT NOT NULL DEFAULT '',
    payment_method TEXT NOT NULL,
    items_json TEXT NOT NULL,
    subtotal INTEGER NOT NULL,
    total INTEGER NOT NULL,
    amount_paid INTEGER NOT NULL,
    change_amount INTEGER NOT NULL,
    cashier_email TEXT NOT NULL,
    cashier_name TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_transactions_created ON transactions(created_at DESC);

  CREATE TABLE IF NOT EXISTS stock_logs (
    id TEXT PRIMARY KEY,
    menu_item_id TEXT NOT NULL,
    menu_item_name TEXT NOT NULL,
    change INTEGER NOT NULL,
    previous_stock INTEGER NOT NULL,
    new_stock INTEGER NOT NULL,
    reason TEXT NOT NULL,
    actor_email TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_stock_logs_created ON stock_logs(created_at DESC);
`);

function nowIso(): string {
  return new Date().toISOString();
}

function runInTransaction<T>(fn: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // Ignore rollback error if transaction already aborted.
    }
    throw err;
  }
}

/* -------------------------------------------------------------------------- */
/*                                  HELPERS                                   */
/* -------------------------------------------------------------------------- */

const ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function isValidId(val: unknown): val is string {
  return typeof val === 'string' && ID_REGEX.test(val);
}

function asString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function asInt(val: unknown, fallback: number, min: number, max: number): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function isSafeUrl(val: string, maxLen: number): boolean {
  if (val.length > maxLen) return false;
  if (val === '') return true;
  if (val.startsWith('/') && !val.startsWith('//') && !val.toLowerCase().includes('javascript:')) {
    return true;
  }
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isValidEmail(val: string): boolean {
  return val.length >= 3 && val.length <= 160 && EMAIL_REGEX.test(val);
}

function generateSafeId(prefix: string, byteLen = 12): string {
  return `${prefix}_${crypto.randomBytes(byteLen).toString('base64url')}`;
}

function generateDailyCode(prefix: string): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = String(crypto.randomInt(1000, 10000));
  return `${prefix}-${y}${m}${d}-${rand}`;
}

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function isEnvOwnerConfigured(): boolean {
  const email = (process.env.INITIAL_OWNER_EMAIL || '').trim().toLowerCase();
  const password = process.env.INITIAL_OWNER_PASSWORD || '';
  return isValidEmail(email) && password.length >= 8 && password.length <= 128;
}

function getClientIp(req: Request): string {
  const fwd = req.get('x-forwarded-for');
  if (fwd) {
    const first = fwd.split(',')[0].trim();
    if (first) return first.slice(0, 64);
  }
  return (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
}

function bootstrapDatabase(): void {
  const ts = nowIso();
  db.prepare(
    `INSERT OR IGNORE INTO settings (
      id, name, tagline, description, logo_url, hero_image_url,
      phone, address, operating_hours, promo_text, production_url,
      stock_enabled, initialized, owner_claimed, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    'public',
    DEFAULT_SETTINGS.name,
    DEFAULT_SETTINGS.tagline,
    DEFAULT_SETTINGS.description,
    DEFAULT_SETTINGS.logoUrl,
    DEFAULT_SETTINGS.heroImageUrl,
    DEFAULT_SETTINGS.phone,
    DEFAULT_SETTINGS.address,
    DEFAULT_SETTINGS.operatingHours,
    DEFAULT_SETTINGS.promoText,
    DEFAULT_SETTINGS.productionUrl,
    0,
    0,
    0,
    ts,
  );

  // Non-destructive backfill for previously seeded untouched contact defaults
  // so existing installations receive official contact info without overwriting Owner edits.
  const existingSettings = db
    .prepare('SELECT phone, address, operating_hours, initialized FROM settings WHERE id = ?')
    .get('public') as
    | { phone: string; address: string; operating_hours: string; initialized: number }
    | undefined;
  if (existingSettings) {
    const curPhone = String(existingSettings.phone || '').trim();
    const curAddr = String(existingSettings.address || '').trim();
    const curHours = String(existingSettings.operating_hours || '').trim();
    const isUninit = Number(existingSettings.initialized || 0) === 0;
    const nextPhone =
      !curPhone && (isUninit || !curHours) ? DEFAULT_SETTINGS.phone : existingSettings.phone;
    const nextAddr =
      curAddr === LEGACY_ADDRESS ? DEFAULT_SETTINGS.address : existingSettings.address;
    const nextHours =
      !curHours && (isUninit || !curPhone)
        ? DEFAULT_SETTINGS.operatingHours
        : existingSettings.operating_hours;
    if (
      nextPhone !== existingSettings.phone ||
      nextAddr !== existingSettings.address ||
      nextHours !== existingSettings.operating_hours
    ) {
      db.prepare(
        'UPDATE settings SET phone = ?, address = ?, operating_hours = ?, updated_at = ? WHERE id = ?',
      ).run(nextPhone, nextAddr, nextHours, ts, 'public');
    }
  }

  // Optional server-side env Owner initialization (only when no OWNER exists yet,
  // so restarting never overwrites an Owner password updated via the dashboard).
  const ownerRow = db
    .prepare(`SELECT COUNT(*) AS cnt FROM users WHERE role = 'OWNER'`)
    .get() as { cnt: number };
  let ownerCount = Number(ownerRow?.cnt || 0);

  const envEmail = (process.env.INITIAL_OWNER_EMAIL || '').trim().toLowerCase();
  const envPassword = process.env.INITIAL_OWNER_PASSWORD || '';
  const envName = asString(process.env.INITIAL_OWNER_NAME, 120) || 'Owner Kedai Wulan Merindu';

  if (ownerCount === 0 && isValidEmail(envEmail) && envPassword.length >= 8 && envPassword.length <= 128) {
    const passwordHash = bcrypt.hashSync(envPassword, BCRYPT_ROUNDS);
    db.prepare(
      `INSERT OR IGNORE INTO users (id, email, name, role, is_active, password_hash, created_at, updated_at)
       VALUES (?, ?, ?, 'OWNER', 1, ?, ?, ?)`,
    ).run(generateSafeId('usr'), envEmail, envName, passwordHash, ts, ts);
    const updatedRow = db
      .prepare(`SELECT COUNT(*) AS cnt FROM users WHERE role = 'OWNER'`)
      .get() as { cnt: number };
    ownerCount = Number(updatedRow?.cnt || 0);
  }

  db.prepare('UPDATE settings SET owner_claimed = ?, updated_at = ? WHERE id = ?').run(
    ownerCount > 0 ? 1 : 0,
    ts,
    'public',
  );
}

bootstrapDatabase();

/* -------------------------------------------------------------------------- */
/*                                SERIALIZERS                                 */
/* -------------------------------------------------------------------------- */

interface StaffSessionUser {
  id: string;
  uid: string;
  email: string;
  name: string;
  role: StaffRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface AuthedRequest extends Request {
  staffUser?: StaffSessionUser;
  sessionTokenHash?: string;
}

type DbRow = Record<string, unknown>;

function serializeSettings(row: DbRow | undefined) {
  if (!row) return { ...DEFAULT_SETTINGS, updatedAt: nowIso() };
  return {
    name: String(row.name || DEFAULT_SETTINGS.name),
    tagline: String(row.tagline || ''),
    description: String(row.description || ''),
    logoUrl: String(row.logo_url || BRAND_LOGO_URL),
    heroImageUrl: String(row.hero_image_url || ASSET_IMAGES.hero),
    phone: String(row.phone || ''),
    address: String(row.address || ''),
    operatingHours: String(row.operating_hours || ''),
    promoText: String(row.promo_text || ''),
    productionUrl: String(row.production_url || ''),
    stockEnabled: Boolean(row.stock_enabled),
    initialized: Boolean(row.initialized),
    ownerClaimed: Boolean(row.owner_claimed),
    updatedAt: String(row.updated_at || nowIso()),
  };
}

function serializeUser(row: DbRow): StaffSessionUser {
  const id = String(row.id);
  return {
    id,
    uid: id,
    email: String(row.email),
    name: String(row.name),
    role: String(row.role) as StaffRole,
    isActive: Boolean(row.is_active),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function serializeCategory(row: DbRow) {
  return {
    id: String(row.id),
    name: String(row.name),
    sortOrder: Number(row.sort_order),
    isActive: Boolean(row.is_active),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function serializeMenuItem(row: DbRow) {
  return {
    id: String(row.id),
    name: String(row.name),
    description: String(row.description || ''),
    price: Number(row.price),
    categoryId: String(row.category_id),
    categoryName: String(row.category_name),
    imageUrl: String(row.image_url || ''),
    isAvailable: Boolean(row.is_available),
    isBestseller: Boolean(row.is_bestseller),
    isRecommended: Boolean(row.is_recommended),
    stock: Number(row.stock),
    lowStockThreshold: Number(row.low_stock_threshold),
    sortOrder: Number(row.sort_order),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function serializeTable(row: DbRow) {
  return {
    id: String(row.id),
    number: String(row.number),
    label: String(row.label),
    area: String(row.area || ''),
    capacity: Number(row.capacity),
    isActive: Boolean(row.is_active),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function serializeGalleryItem(row: DbRow) {
  return {
    id: String(row.id),
    title: String(row.title),
    caption: String(row.caption || ''),
    imageUrl: String(row.image_url),
    sortOrder: Number(row.sort_order),
    isActive: Boolean(row.is_active),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function parseItemsJson(raw: unknown) {
  if (typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function serializeOrder(row: DbRow, role?: StaffRole) {
  const isKitchen = role === 'DAPUR';
  return {
    id: String(row.id),
    orderNumber: String(row.order_number),
    trackingToken: String(row.tracking_token),
    customerName: String(row.customer_name),
    customerPhone: isKitchen ? '' : String(row.customer_phone || ''),
    orderMethod: String(row.order_method),
    tableNumber: String(row.table_number || ''),
    deliveryAddress: isKitchen ? '' : String(row.delivery_address || ''),
    notes: String(row.notes || ''),
    items: parseItemsJson(row.items_json),
    itemCount: Number(row.item_count),
    subtotal: Number(row.subtotal),
    total: Number(row.total),
    paymentMethod: String(row.payment_method),
    paymentStatus: String(row.payment_status),
    status: String(row.status),
    kitchenSubStatus: String(row.kitchen_sub_status),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function serializeOrderStatusPublic(row: DbRow) {
  return {
    id: String(row.tracking_token),
    orderId: String(row.id),
    orderNumber: String(row.order_number),
    orderMethod: String(row.order_method),
    tableNumber: String(row.table_number || ''),
    total: Number(row.total),
    itemCount: Number(row.item_count),
    paymentMethod: String(row.payment_method),
    paymentStatus: String(row.payment_status),
    status: String(row.status),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function serializeTransaction(row: DbRow) {
  return {
    id: String(row.id),
    transactionNumber: String(row.transaction_number),
    orderId: String(row.order_id),
    orderNumber: String(row.order_number),
    customerName: String(row.customer_name),
    orderMethod: String(row.order_method),
    tableNumber: String(row.table_number || ''),
    paymentMethod: String(row.payment_method),
    items: parseItemsJson(row.items_json),
    subtotal: Number(row.subtotal),
    total: Number(row.total),
    amountPaid: Number(row.amount_paid),
    changeAmount: Number(row.change_amount),
    cashierEmail: String(row.cashier_email),
    cashierName: String(row.cashier_name),
    createdAt: String(row.created_at),
  };
}

function serializeStockLog(row: DbRow) {
  return {
    id: String(row.id),
    menuItemId: String(row.menu_item_id),
    menuItemName: String(row.menu_item_name),
    change: Number(row.change),
    previousStock: Number(row.previous_stock),
    newStock: Number(row.new_stock),
    reason: String(row.reason),
    actorEmail: String(row.actor_email),
    createdAt: String(row.created_at),
  };
}

/* -------------------------------------------------------------------------- */
/*                               RATE LIMITING                                */
/* -------------------------------------------------------------------------- */

interface RateBucket {
  timestamps: number[];
}

class SlidingWindowLimiter {
  private buckets = new Map<string, RateBucket>();
  private readonly maxEntries = 10000;

  check(key: string, limit: number, windowMs: number): { allowed: boolean; retryAfterSec: number } {
    const now = Date.now();
    const cutoff = now - windowMs;
    const bucket = this.buckets.get(key);
    if (!bucket) return { allowed: true, retryAfterSec: 0 };
    const recent = bucket.timestamps.filter((t) => t > cutoff);
    if (recent.length === 0) {
      this.buckets.delete(key);
      return { allowed: true, retryAfterSec: 0 };
    }
    bucket.timestamps = recent;
    if (recent.length >= limit) {
      const oldest = recent[0];
      const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      return { allowed: false, retryAfterSec };
    }
    return { allowed: true, retryAfterSec: 0 };
  }

  record(key: string, windowMs: number): void {
    const now = Date.now();
    const cutoff = now - windowMs;
    if (this.buckets.size >= this.maxEntries) {
      for (const [k, b] of this.buckets) {
        if (b.timestamps.every((t) => t <= cutoff)) this.buckets.delete(k);
        if (this.buckets.size < this.maxEntries * 0.8) break;
      }
    }
    const existing = this.buckets.get(key);
    if (existing) {
      existing.timestamps = existing.timestamps.filter((t) => t > cutoff);
      existing.timestamps.push(now);
    } else {
      this.buckets.set(key, { timestamps: [now] });
    }
  }

  clear(key: string): void {
    this.buckets.delete(key);
  }
}

const rateLimiter = new SlidingWindowLimiter();

/* -------------------------------------------------------------------------- */
/*                               SSE EVENT BUS                                */
/* -------------------------------------------------------------------------- */

interface PublicSseClient {
  res: Response;
  token: string | null;
}

interface StaffSseClient {
  res: Response;
  userId: string;
  role: StaffRole;
}

const publicSseClients = new Set<PublicSseClient>();
const staffSseClients = new Set<StaffSseClient>();

function broadcastPublic(topic: 'catalog' | 'order_status', token?: string): void {
  const payload = `event: update\ndata: ${JSON.stringify({ topic })}\n\n`;
  for (const client of publicSseClients) {
    if (topic === 'order_status' && client.token !== token) continue;
    try {
      client.res.write(payload);
    } catch {
      publicSseClients.delete(client);
    }
  }
}

function broadcastStaff(
  topic: 'orders' | 'transactions' | 'stock_logs' | 'staff' | 'catalog',
  allowedRoles?: readonly StaffRole[],
): void {
  const payload = `event: update\ndata: ${JSON.stringify({ topic })}\n\n`;
  for (const client of staffSseClients) {
    if (allowedRoles && !allowedRoles.includes(client.role)) continue;
    try {
      client.res.write(payload);
    } catch {
      staffSseClients.delete(client);
    }
  }
}

function disconnectStaffSse(userId: string): void {
  for (const client of staffSseClients) {
    if (client.userId === userId) {
      try {
        client.res.end();
      } catch {
        // Ignore close error.
      }
      staffSseClients.delete(client);
    }
  }
}

// Keep SSE connections alive and periodically purge expired sessions.
const maintenanceTimer = setInterval(() => {
  const now = Date.now();
  try {
    db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now);
  } catch {
    // Ignore transient cleanup errors.
  }
  for (const client of publicSseClients) {
    try {
      client.res.write(': keepalive\n\n');
    } catch {
      publicSseClients.delete(client);
    }
  }
  for (const client of staffSseClients) {
    try {
      client.res.write(': keepalive\n\n');
    } catch {
      staffSseClients.delete(client);
    }
  }
}, 25000);
maintenanceTimer.unref();

/* -------------------------------------------------------------------------- */
/*                            SESSION & AUTH LOGIC                            */
/* -------------------------------------------------------------------------- */

function setSessionCookie(res: Response, rawToken: string): void {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=${rawToken}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=${SESSION_TTL_SECONDS}`,
  );
}

function clearSessionCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0`,
  );
}

function createSession(userId: string): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashToken(rawToken);
  const now = Date.now();
  db.prepare(
    'INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)',
  ).run(tokenHash, userId, now + SESSION_TTL_MS, now);
  return { rawToken, tokenHash };
}

function revokeAllUserSessions(userId: string, exceptTokenHash?: string): void {
  if (exceptTokenHash) {
    db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').run(
      userId,
      exceptTokenHash,
    );
  } else {
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
    disconnectStaffSse(userId);
  }
}

function resolveSessionFromRequest(req: Request): {
  user: StaffSessionUser;
  tokenHash: string;
} | null {
  const rawToken = typeof req.cookies?.[SESSION_COOKIE] === 'string'
    ? req.cookies[SESSION_COOKIE].trim()
    : '';
  if (!rawToken || rawToken.length < 20 || rawToken.length > 256) {
    return null;
  }
  const tokenHash = hashToken(rawToken);
  const row = db
    .prepare(
      `SELECT u.id, u.email, u.name, u.role, u.is_active, u.created_at, u.updated_at, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`,
    )
    .get(tokenHash) as (DbRow & { expires_at: number }) | undefined;

  if (!row) return null;
  if (Number(row.expires_at) <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }
  if (!row.is_active) {
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(String(row.id));
    return null;
  }
  return { user: serializeUser(row), tokenHash };
}

function verifySameOriginCsrf(req: Request, res: Response, next: NextFunction): void {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    next();
    return;
  }
  const origin = req.get('origin');
  const rawHost = req.get('x-forwarded-host') || req.get('host') || '';
  const expectedHost = rawHost.split(',')[0].trim().toLowerCase();

  if (origin) {
    try {
      const parsed = new URL(origin);
      if (expectedHost && parsed.host.toLowerCase() === expectedHost) {
        next();
        return;
      }
    } catch {
      // Reject malformed Origin below.
    }
    res.status(403).json({ error: 'Permintaan lintas asal tidak diizinkan.' });
    return;
  }

  if (req.get('x-requested-with') === 'XMLHttpRequest') {
    next();
    return;
  }

  res.status(403).json({ error: 'Header verifikasi permintaan tidak valid.' });
}

function requireRole(allowedRoles: readonly StaffRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    const resolved = resolveSessionFromRequest(req);
    if (!resolved) {
      clearSessionCookie(res);
      res.status(401).json({ error: 'Sesi Anda telah berakhir. Silakan masuk kembali.' });
      return;
    }
    if (!allowedRoles.includes(resolved.user.role)) {
      res.status(403).json({ error: 'Anda tidak memiliki izin untuk mengakses tindakan ini.' });
      return;
    }
    req.staffUser = resolved.user;
    req.sessionTokenHash = resolved.tokenHash;
    next();
  };
}

function asyncHandler(
  fn: (req: AuthedRequest, res: Response, next: NextFunction) => Promise<void> | void,
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req as AuthedRequest, res, next)).catch(next);
  };
}

function getOwnerClaimed(): boolean {
  const row = db
    .prepare(`SELECT COUNT(*) AS cnt FROM users WHERE role = 'OWNER'`)
    .get() as { cnt: number };
  return Number(row?.cnt || 0) > 0 || isEnvOwnerConfigured();
}

function hasOtherActiveOwner(excludeUserId: string): boolean {
  const row = db
    .prepare(`SELECT COUNT(*) AS cnt FROM users WHERE role = 'OWNER' AND is_active = 1 AND id != ?`)
    .get(excludeUserId) as { cnt: number };
  return Number(row?.cnt || 0) > 0;
}

/* -------------------------------------------------------------------------- */
/*                                EXPRESS APP                                 */
/* -------------------------------------------------------------------------- */

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(cookieParser());
app.use(express.json({ limit: '256kb' }));

// Baseline headers (omit X-Frame-Options because preview runs inside an iframe).
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (req.path.startsWith('/api/')) {
    res.setHeader('Cache-Control', 'no-store');
  }
  next();
});

/* ------------------------------ PUBLIC ROUTES ----------------------------- */

app.get(
  '/api/public/catalog',
  asyncHandler((_req, res) => {
    const settingsRow = db.prepare('SELECT * FROM settings WHERE id = ?').get('public') as
      | DbRow
      | undefined;
    const settings = serializeSettings(settingsRow);
    settings.ownerClaimed = getOwnerClaimed();

    const categories = (
      db
        .prepare('SELECT * FROM categories ORDER BY sort_order ASC, name ASC LIMIT 100')
        .all() as DbRow[]
    ).map(serializeCategory);
    const menuItems = (
      db
        .prepare('SELECT * FROM menu_items ORDER BY sort_order ASC, name ASC LIMIT 250')
        .all() as DbRow[]
    ).map(serializeMenuItem);
    const tables = (
      db.prepare('SELECT * FROM tables ORDER BY number ASC LIMIT 100').all() as DbRow[]
    ).map(serializeTable);
    const galleryItems = (
      db
        .prepare('SELECT * FROM gallery_items ORDER BY sort_order ASC, title ASC LIMIT 100')
        .all() as DbRow[]
    ).map(serializeGalleryItem);

    res.json({ settings, categories, menuItems, tables, galleryItems });
  }),
);

app.get(
  '/api/public/orders/:token',
  asyncHandler((req, res) => {
    const ip = getClientIp(req);
    const check = rateLimiter.check(`track:${ip}`, 60, 5 * 60 * 1000);
    if (!check.allowed) {
      res.setHeader('Retry-After', String(check.retryAfterSec));
      res.status(429).json({ error: 'Terlalu banyak permintaan pelacakan. Coba lagi sebentar.' });
      return;
    }
    rateLimiter.record(`track:${ip}`, 5 * 60 * 1000);

    const token = String(req.params.token || '').trim();
    if (!/^[a-zA-Z0-9_-]{12,128}$/.test(token)) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
      return;
    }
    const row = db
      .prepare(
        `SELECT id, order_number, tracking_token, order_method, table_number,
                total, item_count, payment_method, payment_status, status,
                created_at, updated_at
         FROM orders
         WHERE tracking_token = ?`,
      )
      .get(token) as DbRow | undefined;

    if (!row) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
      return;
    }
    res.json({ orderStatus: serializeOrderStatusPublic(row) });
  }),
);

app.post(
  '/api/public/orders',
  asyncHandler((req, res) => {
    const ip = getClientIp(req);
    const check = rateLimiter.check(`order:${ip}`, 20, 10 * 60 * 1000);
    if (!check.allowed) {
      res.setHeader('Retry-After', String(check.retryAfterSec));
      res.status(429).json({ error: 'Terlalu banyak pengiriman pesanan. Coba lagi beberapa menit.' });
      return;
    }
    rateLimiter.record(`order:${ip}`, 10 * 60 * 1000);

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as DbRow;
    const customerName = asString(body.customerName, 120);
    const customerPhone = asString(body.customerPhone, 40);
    const orderMethod = asString(body.orderMethod, 40) as OrderMethod;
    const tableNumber = asString(body.tableNumber, 40);
    const deliveryAddress = asString(body.deliveryAddress, 500);
    const notes = asString(body.notes, 500);
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!customerName || customerName.length < 1) {
      res.status(400).json({ error: 'Nama pelanggan wajib diisi.' });
      return;
    }
    if (customerPhone.length < 4) {
      res.status(400).json({ error: 'Nomor telepon wajib diisi dengan benar.' });
      return;
    }
    if (!ORDER_METHODS.includes(orderMethod)) {
      res.status(400).json({ error: 'Metode pemesanan tidak valid.' });
      return;
    }
    if (orderMethod === 'MAKAN_DI_TEMPAT' && !tableNumber) {
      res.status(400).json({ error: 'Nomor meja wajib dipilih untuk makan di tempat.' });
      return;
    }
    if (orderMethod === 'DELIVERY' && deliveryAddress.length < 8) {
      res.status(400).json({ error: 'Alamat pengiriman wajib diisi lengkap.' });
      return;
    }
    if (rawItems.length === 0 || rawItems.length > 50) {
      res.status(400).json({ error: 'Keranjang pesanan kosong atau melebihi batas 50 item.' });
      return;
    }

    const settingsRow = db.prepare('SELECT stock_enabled FROM settings WHERE id = ?').get('public') as
      | { stock_enabled: number }
      | undefined;
    const stockEnabled = Boolean(settingsRow?.stock_enabled);

    const verifiedItems: {
      menuItemId: string;
      name: string;
      price: number;
      quantity: number;
      subtotal: number;
      imageUrl: string;
      note: string;
    }[] = [];

    const menuStmt = db.prepare('SELECT * FROM menu_items WHERE id = ?');
    const requestedQtyByItem = new Map<string, number>();
    for (const entry of rawItems) {
      if (!entry || typeof entry !== 'object') {
        res.status(400).json({ error: 'Format item pesanan tidak valid.' });
        return;
      }
      const rec = entry as DbRow;
      const menuItemId = asString(rec.menuItemId, 128);
      const quantity = asInt(rec.quantity, 0, 0, 99);
      const note = asString(rec.note, 200);
      if (!isValidId(menuItemId) || quantity < 1) {
        res.status(400).json({ error: 'Item menu atau jumlah pesanan tidak valid.' });
        return;
      }
      const menuRow = menuStmt.get(menuItemId) as DbRow | undefined;
      if (!menuRow) {
        res.status(400).json({ error: 'Salah satu menu yang dipilih tidak ditemukan.' });
        return;
      }
      const menuName = String(menuRow.name);
      const price = Number(menuRow.price);
      if (!menuRow.is_available) {
        res.status(400).json({ error: `Menu ${menuName} sedang habis.` });
        return;
      }
      if (!Number.isFinite(price) || price <= 0) {
        res.status(400).json({ error: `Harga untuk ${menuName} belum diatur oleh pengelola.` });
        return;
      }
      const cumulativeQty = (requestedQtyByItem.get(menuItemId) || 0) + quantity;
      requestedQtyByItem.set(menuItemId, cumulativeQty);
      if (stockEnabled && Number(menuRow.stock) < cumulativeQty) {
        res.status(400).json({ error: `Stok ${menuName} tidak mencukupi.` });
        return;
      }
      verifiedItems.push({
        menuItemId,
        name: menuName,
        price,
        quantity,
        subtotal: price * quantity,
        imageUrl: String(menuRow.image_url || ''),
        note,
      });
    }

    const subtotal = verifiedItems.reduce((sum, i) => sum + i.subtotal, 0);
    const itemCount = verifiedItems.reduce((sum, i) => sum + i.quantity, 0);
    const paymentMethod = orderMethod === 'DELIVERY' ? 'COD' : 'BAYAR_DI_KASIR';
    const orderId = generateSafeId('ord', 12);
    const trackingToken = generateSafeId('trk', 18);
    const orderNumber = generateDailyCode('KWM');
    const ts = nowIso();

    db.prepare(
      `INSERT INTO orders (
        id, order_number, tracking_token, customer_name, customer_phone,
        order_method, table_number, delivery_address, notes, items_json,
        item_count, subtotal, total, payment_method, payment_status,
        status, kitchen_sub_status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'BELUM_BAYAR', 'PESANAN_BARU', 'MENUNGGU', ?, ?)`,
    ).run(
      orderId,
      orderNumber,
      trackingToken,
      customerName,
      customerPhone,
      orderMethod,
      orderMethod === 'MAKAN_DI_TEMPAT' ? tableNumber : '',
      orderMethod === 'DELIVERY' ? deliveryAddress : '',
      notes,
      JSON.stringify(verifiedItems),
      itemCount,
      subtotal,
      subtotal,
      paymentMethod,
      ts,
      ts,
    );

    broadcastStaff('orders');
    res.status(201).json({ orderId, orderNumber, trackingToken, paymentMethod, total: subtotal });
  }),
);

app.get('/api/events/public', (req, res) => {
  if (publicSseClients.size >= 500) {
    res.status(503).end();
    return;
  }
  const rawToken = typeof req.query.token === 'string' ? req.query.token.trim() : '';
  const token = /^[a-zA-Z0-9_-]{12,128}$/.test(rawToken) ? rawToken : null;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();
  res.write(': connected\n\n');

  const client: PublicSseClient = { res, token };
  publicSseClients.add(client);
  req.on('close', () => {
    publicSseClients.delete(client);
  });
});

/* ------------------------------- AUTH ROUTES ------------------------------ */

app.get('/api/auth/me', (req, res) => {
  const ownerClaimed = getOwnerClaimed();
  const resolved = resolveSessionFromRequest(req);
  if (!resolved) {
    res.json({ user: null, ownerClaimed });
    return;
  }
  res.json({ user: resolved.user, ownerClaimed });
});

app.post(
  '/api/auth/setup',
  verifySameOriginCsrf,
  asyncHandler(async (req, res) => {
    const ip = getClientIp(req);
    const check = rateLimiter.check(`setup:${ip}`, 10, 15 * 60 * 1000);
    if (!check.allowed) {
      res.setHeader('Retry-After', String(check.retryAfterSec));
      res.status(429).json({
        error: `Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil(check.retryAfterSec / 60)} menit.`,
      });
      return;
    }
    rateLimiter.record(`setup:${ip}`, 15 * 60 * 1000);

    if (getOwnerClaimed()) {
      res.status(403).json({ error: 'Akun Owner sudah tersedia. Pendaftaran awal telah dikunci.' });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as DbRow;
    const name = asString(body.name, 120);
    const email = asString(body.email, 160).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';

    if (!name) {
      res.status(400).json({ error: 'Nama lengkap Owner wajib diisi.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Format alamat email tidak valid.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password Owner harus terdiri dari 8 hingga 128 karakter.' });
      return;
    }

    // Hash before opening write transaction.
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const userId = generateSafeId('usr');
    const ts = nowIso();

    const created = runInTransaction(() => {
      if (isEnvOwnerConfigured()) return null;
      const existingOwner = db
        .prepare(`SELECT COUNT(*) AS cnt FROM users WHERE role = 'OWNER'`)
        .get() as { cnt: number };
      if (Number(existingOwner?.cnt || 0) > 0) return null;

      db.prepare(
        `INSERT INTO users (id, email, name, role, is_active, password_hash, created_at, updated_at)
         VALUES (?, ?, ?, 'OWNER', 1, ?, ?, ?)`,
      ).run(userId, email, name, passwordHash, ts, ts);

      db.prepare('UPDATE settings SET owner_claimed = 1, updated_at = ? WHERE id = ?').run(
        ts,
        'public',
      );
      return db
        .prepare(
          'SELECT id, email, name, role, is_active, created_at, updated_at FROM users WHERE id = ?',
        )
        .get(userId) as DbRow;
    });

    if (!created) {
      res.status(403).json({ error: 'Akun Owner sudah tersedia. Pendaftaran awal telah dikunci.' });
      return;
    }

    const { rawToken } = createSession(userId);
    setSessionCookie(res, rawToken);
    broadcastPublic('catalog');
    res.status(201).json({ user: serializeUser(created), ownerClaimed: true });
  }),
);

app.post(
  '/api/auth/login',
  verifySameOriginCsrf,
  asyncHandler(async (req, res) => {
    const ip = getClientIp(req);
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as DbRow;
    const email = asString(body.email, 160).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';

    const windowMs = 15 * 60 * 1000;
    const ipCheck = rateLimiter.check(`login-ip:${ip}`, 15, windowMs);
    if (!ipCheck.allowed) {
      res.setHeader('Retry-After', String(ipCheck.retryAfterSec));
      res.status(429).json({
        error: `Terlalu banyak percobaan masuk. Coba lagi dalam ${Math.ceil(ipCheck.retryAfterSec / 60)} menit.`,
      });
      return;
    }
    if (email) {
      const emailCheck = rateLimiter.check(`login-email:${email}`, 5, windowMs);
      if (!emailCheck.allowed) {
        res.setHeader('Retry-After', String(emailCheck.retryAfterSec));
        res.status(429).json({
          error: `Terlalu banyak percobaan gagal untuk akun ini. Coba lagi dalam ${Math.ceil(emailCheck.retryAfterSec / 60)} menit.`,
        });
        return;
      }
    }

    if (!isValidEmail(email) || !password || password.length > 128) {
      rateLimiter.record(`login-ip:${ip}`, windowMs);
      res.status(400).json({ error: 'Masukkan alamat email dan password yang valid.' });
      return;
    }

    const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as
      | (DbRow & { password_hash: string; is_active: number })
      | undefined;

    const hashToCompare = row ? String(row.password_hash) : DUMMY_BCRYPT_HASH;
    const matches = await bcrypt.compare(password, hashToCompare);

    if (!row || !matches) {
      rateLimiter.record(`login-ip:${ip}`, windowMs);
      rateLimiter.record(`login-email:${email}`, windowMs);
      res.status(401).json({ error: 'Email atau password tidak sesuai.' });
      return;
    }

    if (!row.is_active) {
      res.status(403).json({
        error: 'Akun Anda sedang dinonaktifkan. Hubungi Owner untuk mengaktifkan kembali.',
      });
      return;
    }

    rateLimiter.clear(`login-email:${email}`);
    const user = serializeUser(row);
    const { rawToken } = createSession(user.id);
    setSessionCookie(res, rawToken);
    res.json({ user, ownerClaimed: true });
  }),
);

app.post('/api/auth/logout', verifySameOriginCsrf, (req, res) => {
  const rawToken = typeof req.cookies?.[SESSION_COOKIE] === 'string'
    ? req.cookies[SESSION_COOKIE].trim()
    : '';
  if (rawToken) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(rawToken));
  }
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.post(
  '/api/auth/change-password',
  verifySameOriginCsrf,
  requireRole(STAFF_ROLES),
  asyncHandler(async (req, res) => {
    const staffUser = req.staffUser!;
    const check = rateLimiter.check(`pw:${staffUser.id}`, 10, 15 * 60 * 1000);
    if (!check.allowed) {
      res.setHeader('Retry-After', String(check.retryAfterSec));
      res.status(429).json({ error: 'Terlalu banyak percobaan ganti password. Coba lagi nanti.' });
      return;
    }
    rateLimiter.record(`pw:${staffUser.id}`, 15 * 60 * 1000);

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as DbRow;
    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

    if (!currentPassword || currentPassword.length > 128) {
      res.status(400).json({ error: 'Password saat ini wajib diisi.' });
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      res.status(400).json({ error: 'Password baru harus terdiri dari 8 hingga 128 karakter.' });
      return;
    }
    if (currentPassword === newPassword) {
      res.status(400).json({ error: 'Password baru tidak boleh sama dengan password saat ini.' });
      return;
    }

    const row = db
      .prepare('SELECT password_hash FROM users WHERE id = ?')
      .get(staffUser.id) as { password_hash: string } | undefined;
    if (!row) {
      res.status(401).json({ error: 'Akun tidak ditemukan.' });
      return;
    }

    const ok = await bcrypt.compare(currentPassword, String(row.password_hash));
    if (!ok) {
      res.status(400).json({ error: 'Password saat ini tidak sesuai.' });
      return;
    }

    const newHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    const ts = nowIso();
    db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(
      newHash,
      ts,
      staffUser.id,
    );

    // Rotate current session and revoke all other active sessions.
    revokeAllUserSessions(staffUser.id);
    const { rawToken } = createSession(staffUser.id);
    setSessionCookie(res, rawToken);
    res.json({ ok: true });
  }),
);

/* ------------------------------ STAFF EVENTS ------------------------------ */

app.get('/api/events/staff', requireRole(STAFF_ROLES), (req: AuthedRequest, res) => {
  if (staffSseClients.size >= 200) {
    res.status(503).end();
    return;
  }
  const staffUser = req.staffUser!;
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();
  res.write(': connected\n\n');

  const client: StaffSseClient = { res, userId: staffUser.id, role: staffUser.role };
  staffSseClients.add(client);
  req.on('close', () => {
    staffSseClients.delete(client);
  });
});

/* --------------------------- STAFF READ ROUTES ---------------------------- */

app.get(
  '/api/staff/orders',
  requireRole(STAFF_ROLES),
  asyncHandler((req, res) => {
    const role = req.staffUser!.role;
    const rows = db
      .prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 300')
      .all() as DbRow[];
    res.json({ orders: rows.map((r) => serializeOrder(r, role)) });
  }),
);

app.get(
  '/api/staff/transactions',
  requireRole(['OWNER', 'ADMIN', 'KASIR']),
  asyncHandler((_req, res) => {
    const rows = db
      .prepare('SELECT * FROM transactions ORDER BY created_at DESC LIMIT 300')
      .all() as DbRow[];
    res.json({ transactions: rows.map(serializeTransaction) });
  }),
);

app.get(
  '/api/staff/stock-logs',
  requireRole(['OWNER', 'ADMIN']),
  asyncHandler((_req, res) => {
    const rows = db
      .prepare('SELECT * FROM stock_logs ORDER BY created_at DESC LIMIT 150')
      .all() as DbRow[];
    res.json({ stockLogs: rows.map(serializeStockLog) });
  }),
);

app.get(
  '/api/admin/staff',
  requireRole(['OWNER']),
  asyncHandler((_req, res) => {
    const rows = db
      .prepare(
        'SELECT id, email, name, role, is_active, created_at, updated_at FROM users ORDER BY email ASC LIMIT 100',
      )
      .all() as DbRow[];
    res.json({ staff: rows.map(serializeUser) });
  }),
);

/* ------------------------- SETTINGS & INITIALIZE -------------------------- */

app.post(
  '/api/admin/initialize',
  verifySameOriginCsrf,
  requireRole(['OWNER']),
  asyncHandler((req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as DbRow;
    const origin = asString(body.origin, 300).replace(/\/+$/, '');
    const safeOrigin = isSafeUrl(origin, 300) ? origin : '';
    const ts = nowIso();

    runInTransaction(() => {
      const curr = db.prepare('SELECT * FROM settings WHERE id = ?').get('public') as
        | DbRow
        | undefined;
      if (curr?.initialized) return;

      db.prepare(
        `UPDATE settings
         SET production_url = CASE WHEN production_url = '' THEN ? ELSE production_url END,
             initialized = 1,
             owner_claimed = 1,
             updated_at = ?
         WHERE id = 'public'`,
      ).run(safeOrigin, ts);

      const catStmt = db.prepare(
        `INSERT OR IGNORE INTO categories (id, name, sort_order, is_active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      );
      for (const c of INITIAL_CATEGORIES) {
        catStmt.run(c.id, c.name, c.sortOrder, c.isActive ? 1 : 0, ts, ts);
      }

      const menuStmt = db.prepare(
        `INSERT OR IGNORE INTO menu_items (
          id, name, description, price, category_id, category_name, image_url,
          is_available, is_bestseller, is_recommended, stock, low_stock_threshold,
          sort_order, created_at, updated_at
        ) VALUES (?, ?, ?, 0, ?, ?, ?, 1, 0, 0, 0, 5, ?, ?, ?)`,
      );
      for (const m of INITIAL_MENU_ITEMS) {
        menuStmt.run(
          m.id,
          m.name,
          m.description,
          m.categoryId,
          m.categoryName,
          m.imageUrl,
          m.sortOrder,
          ts,
          ts,
        );
      }

      const tableStmt = db.prepare(
        `INSERT OR IGNORE INTO tables (id, number, label, area, capacity, is_active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      );
      for (const t of INITIAL_TABLES) {
        tableStmt.run(t.id, t.number, t.label, t.area, t.capacity, 1, ts, ts);
      }

      const galStmt = db.prepare(
        `INSERT OR IGNORE INTO gallery_items (id, title, caption, image_url, sort_order, is_active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 1, ?, ?)`,
      );
      for (const g of INITIAL_GALLERY_ITEMS) {
        galStmt.run(g.id, g.title, g.caption, g.imageUrl, g.sortOrder, ts, ts);
      }
    });

    broadcastPublic('catalog');
    broadcastStaff('catalog');
    res.json({ ok: true });
  }),
);

app.put(
  '/api/admin/settings',
  verifySameOriginCsrf,
  requireRole(['OWNER']),
  asyncHandler((req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as DbRow;
    const name = asString(body.name, 120) || DEFAULT_SETTINGS.name;
    const tagline = asString(body.tagline, 200);
    const description = asString(body.description, 1000);
    const logoUrl = asString(body.logoUrl, 500) || BRAND_LOGO_URL;
    const heroImageUrl = asString(body.heroImageUrl, 500) || ASSET_IMAGES.hero;
    const phone = asString(body.phone, 40);
    const address = asString(body.address, 400);
    const operatingHours = asString(body.operatingHours, 600);
    const promoText = asString(body.promoText, 240);
    const productionUrl = asString(body.productionUrl, 300).replace(/\/+$/, '');
    const stockEnabled = body.stockEnabled ? 1 : 0;
    const initialized = body.initialized ? 1 : 0;

    if (!isSafeUrl(logoUrl, 500) || !isSafeUrl(heroImageUrl, 500) || !isSafeUrl(productionUrl, 300)) {
      res.status(400).json({ error: 'URL logo, banner, atau domain tidak valid.' });
      return;
    }

    const ts = nowIso();
    db.prepare(
      `UPDATE settings SET
        name = ?, tagline = ?, description = ?, logo_url = ?, hero_image_url = ?,
        phone = ?, address = ?, operating_hours = ?, promo_text = ?, production_url = ?,
        stock_enabled = ?, initialized = ?, owner_claimed = 1, updated_at = ?
       WHERE id = 'public'`,
    ).run(
      name,
      tagline,
      description,
      logoUrl,
      heroImageUrl,
      phone,
      address,
      operatingHours,
      promoText,
      productionUrl,
      stockEnabled,
      initialized,
      ts,
    );

    broadcastPublic('catalog');
    broadcastStaff('catalog');
    res.json({ ok: true });
  }),
);

/* ---------------------------- CATEGORIES CRUD ----------------------------- */

app.post(
  '/api/admin/categories',
  verifySameOriginCsrf,
  requireRole(['OWNER', 'ADMIN']),
  asyncHandler((req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as DbRow;
    const name = asString(body.name, 80);
    if (!name) {
      res.status(400).json({ error: 'Nama kategori wajib diisi.' });
      return;
    }
    const sortOrder = asInt(body.sortOrder, 1, 0, 10000);
    const isActive = body.isActive === false ? 0 : 1;
    const id = generateSafeId('cat', 8);
    const ts = nowIso();

    db.prepare(
      `INSERT INTO categories (id, name, sort_order, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(id, name, sortOrder, isActive, ts, ts);

    broadcastPublic('catalog');
    res.status(201).json({ id });
  }),
);

app.put(
  '/api/admin/categories/:id',
  verifySameOriginCsrf,
  requireRole(['OWNER', 'ADMIN']),
  asyncHandler((req, res) => {
    const id = String(req.params.id || '');
    if (!isValidId(id)) {
      res.status(400).json({ error: 'ID kategori tidak valid.' });
      return;
    }
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as DbRow;
    const name = asString(body.name, 80);
    if (!name) {
      res.status(400).json({ error: 'Nama kategori wajib diisi.' });
      return;
    }
    const sortOrder = asInt(body.sortOrder, 1, 0, 10000);
    const isActive = body.isActive === false ? 0 : 1;
    const info = db
      .prepare('UPDATE categories SET name = ?, sort_order = ?, is_active = ?, updated_at = ? WHERE id = ?')
      .run(name, sortOrder, isActive, nowIso(), id);
    if (Number(info.changes) === 0) {
      res.status(404).json({ error: 'Kategori tidak ditemukan.' });
      return;
    }
    broadcastPublic('catalog');
    res.json({ id });
  }),
);

app.delete(
  '/api/admin/categories/:id',
  verifySameOriginCsrf,
  requireRole(['OWNER', 'ADMIN']),
  asyncHandler((req, res) => {
    const id = String(req.params.id || '');
    if (!isValidId(id)) {
      res.status(400).json({ error: 'ID kategori tidak valid.' });
      return;
    }
    db.prepare('DELETE FROM categories WHERE id = ?').run(id);
    broadcastPublic('catalog');
    res.json({ ok: true });
  }),
);

/* ---------------------------- MENU ITEMS CRUD ----------------------------- */

app.post(
  '/api/admin/menu-items',
  verifySameOriginCsrf,
  requireRole(['OWNER', 'ADMIN']),
  asyncHandler((req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as DbRow;
    const name = asString(body.name, 120);
    const categoryId = asString(body.categoryId, 128);
    const imageUrl = asString(body.imageUrl, 500);
    if (!name) {
      res.status(400).json({ error: 'Nama menu wajib diisi.' });
      return;
    }
    if (!isValidId(categoryId)) {
      res.status(400).json({ error: 'Kategori menu tidak valid.' });
      return;
    }
    if (!isSafeUrl(imageUrl, 500)) {
      res.status(400).json({ error: 'URL foto menu tidak valid.' });
      return;
    }
    const catRow = db.prepare('SELECT name FROM categories WHERE id = ?').get(categoryId) as
      | { name: string }
      | undefined;
    const categoryName = catRow ? String(catRow.name) : asString(body.categoryName, 80);
    if (!categoryName) {
      res.status(400).json({ error: 'Pilih kategori menu yang valid.' });
      return;
    }

    const id = generateSafeId('menu', 8);
    const ts = nowIso();
    db.prepare(
      `INSERT INTO menu_items (
        id, name, description, price, category_id, category_name, image_url,
        is_available, is_bestseller, is_recommended, stock, low_stock_threshold,
        sort_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      name,
      asString(body.description, 600),
      asInt(body.price, 0, 0, 100000000),
      categoryId,
      categoryName,
      imageUrl,
      body.isAvailable === false ? 0 : 1,
      body.isBestseller ? 1 : 0,
      body.isRecommended ? 1 : 0,
      asInt(body.stock, 0, 0, 1000000),
      asInt(body.lowStockThreshold, 5, 0, 100000),
      asInt(body.sortOrder, 1, 0, 10000),
      ts,
      ts,
    );
    broadcastPublic('catalog');
    res.status(201).json({ id });
  }),
);

app.put(
  '/api/admin/menu-items/:id',
  verifySameOriginCsrf,
  requireRole(['OWNER', 'ADMIN']),
  asyncHandler((req, res) => {
    const id = String(req.params.id || '');
    if (!isValidId(id)) {
      res.status(400).json({ error: 'ID menu tidak valid.' });
      return;
    }
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as DbRow;
    const name = asString(body.name, 120);
    const categoryId = asString(body.categoryId, 128);
    const imageUrl = asString(body.imageUrl, 500);
    if (!name || !isValidId(categoryId) || !isSafeUrl(imageUrl, 500)) {
      res.status(400).json({ error: 'Data menu tidak valid.' });
      return;
    }
    const catRow = db.prepare('SELECT name FROM categories WHERE id = ?').get(categoryId) as
      | { name: string }
      | undefined;
    const categoryName = catRow ? String(catRow.name) : asString(body.categoryName, 80);

    const info = db
      .prepare(
        `UPDATE menu_items SET
          name = ?, description = ?, price = ?, category_id = ?, category_name = ?,
          image_url = ?, is_available = ?, is_bestseller = ?, is_recommended = ?,
          stock = ?, low_stock_threshold = ?, sort_order = ?, updated_at = ?
         WHERE id = ?`,
      )
      .run(
        name,
        asString(body.description, 600),
        asInt(body.price, 0, 0, 100000000),
        categoryId,
        categoryName,
        imageUrl,
        body.isAvailable === false ? 0 : 1,
        body.isBestseller ? 1 : 0,
        body.isRecommended ? 1 : 0,
        asInt(body.stock, 0, 0, 1000000),
        asInt(body.lowStockThreshold, 5, 0, 100000),
        asInt(body.sortOrder, 1, 0, 10000),
        nowIso(),
        id,
      );
    if (Number(info.changes) === 0) {
      res.status(404).json({ error: 'Menu tidak ditemukan.' });
      return;
    }
    broadcastPublic('catalog');
    res.json({ id });
  }),
);

app.patch(
  '/api/admin/menu-items/:id/availability',
  verifySameOriginCsrf,
  requireRole(['OWNER', 'ADMIN']),
  asyncHandler((req, res) => {
    const id = String(req.params.id || '');
    if (!isValidId(id)) {
      res.status(400).json({ error: 'ID menu tidak valid.' });
      return;
    }
    const isAvailable = (req.body as DbRow)?.isAvailable ? 1 : 0;
    db.prepare('UPDATE menu_items SET is_available = ?, updated_at = ? WHERE id = ?').run(
      isAvailable,
      nowIso(),
      id,
    );
    broadcastPublic('catalog');
    res.json({ ok: true });
  }),
);

app.delete(
  '/api/admin/menu-items/:id',
  verifySameOriginCsrf,
  requireRole(['OWNER', 'ADMIN']),
  asyncHandler((req, res) => {
    const id = String(req.params.id || '');
    if (!isValidId(id)) {
      res.status(400).json({ error: 'ID menu tidak valid.' });
      return;
    }
    db.prepare('DELETE FROM menu_items WHERE id = ?').run(id);
    broadcastPublic('catalog');
    res.json({ ok: true });
  }),
);

app.post(
  '/api/admin/menu-items/:id/stock',
  verifySameOriginCsrf,
  requireRole(['OWNER', 'ADMIN']),
  asyncHandler((req, res) => {
    const id = String(req.params.id || '');
    if (!isValidId(id)) {
      res.status(400).json({ error: 'ID menu tidak valid.' });
      return;
    }
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as DbRow;
    const delta = asInt(body.delta, 0, -100000, 100000);
    const reason = asString(body.reason, 240) || 'Penyesuaian manual';
    const autoDisableOnZero = Boolean(body.autoDisableOnZero);
    const actorEmail = req.staffUser!.email;

    const updated = runInTransaction(() => {
      const item = db.prepare('SELECT id, name, stock, is_available FROM menu_items WHERE id = ?').get(id) as
        | { id: string; name: string; stock: number; is_available: number }
        | undefined;
      if (!item) return null;
      const prev = Math.max(0, Number(item.stock));
      const next = Math.max(0, Math.min(1000000, prev + delta));
      const actualDelta = next - prev;
      if (actualDelta === 0) return { changed: false };

      let nextAvailable = Number(item.is_available);
      if (autoDisableOnZero && next === 0) nextAvailable = 0;
      else if (prev === 0 && next > 0) nextAvailable = 1;

      const ts = nowIso();
      db.prepare('UPDATE menu_items SET stock = ?, is_available = ?, updated_at = ? WHERE id = ?').run(
        next,
        nextAvailable,
        ts,
        id,
      );
      db.prepare(
        `INSERT INTO stock_logs (
          id, menu_item_id, menu_item_name, change, previous_stock, new_stock,
          reason, actor_email, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(generateSafeId('stk', 10), id, String(item.name), actualDelta, prev, next, reason, actorEmail, ts);
      return { changed: true };
    });

    if (!updated) {
      res.status(404).json({ error: 'Menu tidak ditemukan.' });
      return;
    }
    broadcastPublic('catalog');
    broadcastStaff('stock_logs', ['OWNER', 'ADMIN']);
    res.json({ ok: true });
  }),
);

/* ------------------------------ TABLES CRUD ------------------------------- */

app.post(
  '/api/admin/tables',
  verifySameOriginCsrf,
  requireRole(['OWNER', 'ADMIN']),
  asyncHandler((req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as DbRow;
    const rawNum = asString(body.number, 20).replace(/[^a-zA-Z0-9]/g, '');
    if (!rawNum) {
      res.status(400).json({ error: 'Nomor meja wajib diisi.' });
      return;
    }
    const cleanNum = rawNum.padStart(2, '0').slice(0, 20);
    const id = `meja-${cleanNum.toLowerCase()}`;
    const label = asString(body.label, 60) || `Meja ${cleanNum}`;
    const area = asString(body.area, 80) || 'Saung Utama';
    const capacity = asInt(body.capacity, 4, 1, 100);
    const isActive = body.isActive === false ? 0 : 1;
    const ts = nowIso();

    db.prepare(
      `INSERT INTO tables (id, number, label, area, capacity, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         number = excluded.number, label = excluded.label, area = excluded.area,
         capacity = excluded.capacity, is_active = excluded.is_active, updated_at = excluded.updated_at`,
    ).run(id, cleanNum, label, area, capacity, isActive, ts, ts);

    broadcastPublic('catalog');
    res.status(201).json({ id });
  }),
);

app.put(
  '/api/admin/tables/:id',
  verifySameOriginCsrf,
  requireRole(['OWNER', 'ADMIN']),
  asyncHandler((req, res) => {
    const id = String(req.params.id || '');
    if (!isValidId(id)) {
      res.status(400).json({ error: 'ID meja tidak valid.' });
      return;
    }
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as DbRow;
    const rawNum = asString(body.number, 20).replace(/[^a-zA-Z0-9]/g, '');
    if (!rawNum) {
      res.status(400).json({ error: 'Nomor meja wajib diisi.' });
      return;
    }
    const cleanNum = rawNum.padStart(2, '0').slice(0, 20);
    const label = asString(body.label, 60) || `Meja ${cleanNum}`;
    const area = asString(body.area, 80) || 'Saung Utama';
    const capacity = asInt(body.capacity, 4, 1, 100);
    const isActive = body.isActive === false ? 0 : 1;

    db.prepare(
      `UPDATE tables SET number = ?, label = ?, area = ?, capacity = ?, is_active = ?, updated_at = ? WHERE id = ?`,
    ).run(cleanNum, label, area, capacity, isActive, nowIso(), id);

    broadcastPublic('catalog');
    res.json({ id });
  }),
);

app.patch(
  '/api/admin/tables/:id/active',
  verifySameOriginCsrf,
  requireRole(['OWNER', 'ADMIN']),
  asyncHandler((req, res) => {
    const id = String(req.params.id || '');
    if (!isValidId(id)) {
      res.status(400).json({ error: 'ID meja tidak valid.' });
      return;
    }
    const isActive = (req.body as DbRow)?.isActive ? 1 : 0;
    db.prepare('UPDATE tables SET is_active = ?, updated_at = ? WHERE id = ?').run(
      isActive,
      nowIso(),
      id,
    );
    broadcastPublic('catalog');
    res.json({ ok: true });
  }),
);

app.delete(
  '/api/admin/tables/:id',
  verifySameOriginCsrf,
  requireRole(['OWNER', 'ADMIN']),
  asyncHandler((req, res) => {
    const id = String(req.params.id || '');
    if (!isValidId(id)) {
      res.status(400).json({ error: 'ID meja tidak valid.' });
      return;
    }
    db.prepare('DELETE FROM tables WHERE id = ?').run(id);
    broadcastPublic('catalog');
    res.json({ ok: true });
  }),
);

/* ------------------------------ GALLERY CRUD ------------------------------ */

app.post(
  '/api/admin/gallery',
  verifySameOriginCsrf,
  requireRole(['OWNER', 'ADMIN']),
  asyncHandler((req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as DbRow;
    const title = asString(body.title, 120);
    const caption = asString(body.caption, 300);
    const imageUrl = asString(body.imageUrl, 500);
    if (!title || !imageUrl || !isSafeUrl(imageUrl, 500)) {
      res.status(400).json({ error: 'Judul dan URL foto galeri wajib valid.' });
      return;
    }
    const id = generateSafeId('gal', 8);
    const ts = nowIso();
    db.prepare(
      `INSERT INTO gallery_items (id, title, caption, image_url, sort_order, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(id, title, caption, imageUrl, asInt(body.sortOrder, 1, 0, 10000), body.isActive === false ? 0 : 1, ts, ts);
    broadcastPublic('catalog');
    res.status(201).json({ id });
  }),
);

app.put(
  '/api/admin/gallery/:id',
  verifySameOriginCsrf,
  requireRole(['OWNER', 'ADMIN']),
  asyncHandler((req, res) => {
    const id = String(req.params.id || '');
    if (!isValidId(id)) {
      res.status(400).json({ error: 'ID galeri tidak valid.' });
      return;
    }
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as DbRow;
    const title = asString(body.title, 120);
    const caption = asString(body.caption, 300);
    const imageUrl = asString(body.imageUrl, 500);
    if (!title || !imageUrl || !isSafeUrl(imageUrl, 500)) {
      res.status(400).json({ error: 'Judul dan URL foto galeri wajib valid.' });
      return;
    }
    db.prepare(
      `UPDATE gallery_items SET title = ?, caption = ?, image_url = ?, sort_order = ?, is_active = ?, updated_at = ? WHERE id = ?`,
    ).run(title, caption, imageUrl, asInt(body.sortOrder, 1, 0, 10000), body.isActive === false ? 0 : 1, nowIso(), id);
    broadcastPublic('catalog');
    res.json({ id });
  }),
);

app.delete(
  '/api/admin/gallery/:id',
  verifySameOriginCsrf,
  requireRole(['OWNER', 'ADMIN']),
  asyncHandler((req, res) => {
    const id = String(req.params.id || '');
    if (!isValidId(id)) {
      res.status(400).json({ error: 'ID galeri tidak valid.' });
      return;
    }
    db.prepare('DELETE FROM gallery_items WHERE id = ?').run(id);
    broadcastPublic('catalog');
    res.json({ ok: true });
  }),
);

/* ------------------------- ORDERS & PAYMENTS CRUD ------------------------- */

app.patch(
  '/api/staff/orders/:id/status',
  verifySameOriginCsrf,
  requireRole(['OWNER', 'ADMIN', 'KASIR']),
  asyncHandler((req, res) => {
    const id = String(req.params.id || '');
    if (!isValidId(id)) {
      res.status(400).json({ error: 'ID pesanan tidak valid.' });
      return;
    }
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as DbRow;
    const nextStatus = asString(body.status, 40) as OrderStatus;
    const reqKitchen = asString(body.kitchenSubStatus, 40);
    if (!ORDER_STATUSES.includes(nextStatus)) {
      res.status(400).json({ error: 'Status pesanan tidak valid.' });
      return;
    }

    const role = req.staffUser!.role;
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as DbRow | undefined;
    if (!order) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
      return;
    }
    if (role === 'KASIR' && String(order.status) === 'DIBATALKAN') {
      res.status(400).json({ error: 'Pesanan yang dibatalkan tidak dapat diubah oleh kasir.' });
      return;
    }

    let kitchenStatus = String(order.kitchen_sub_status) as KitchenSubStatus;
    if (reqKitchen && KITCHEN_STATUSES.includes(reqKitchen as KitchenSubStatus)) {
      kitchenStatus = reqKitchen as KitchenSubStatus;
    } else if (nextStatus === 'SEDANG_DIMASAK') {
      kitchenStatus = 'MULAI_DIMASAK';
    } else if (nextStatus === 'SIAP_DISAJIKAN' || nextStatus === 'SELESAI') {
      kitchenStatus = 'SIAP_DISAJIKAN';
    }

    let paymentStatus = String(order.payment_status);
    if (nextStatus === 'DIBATALKAN' && paymentStatus === 'BELUM_BAYAR') {
      paymentStatus = 'DIBATALKAN';
    }

    db.prepare(
      `UPDATE orders SET status = ?, kitchen_sub_status = ?, payment_status = ?, updated_at = ? WHERE id = ?`,
    ).run(nextStatus, kitchenStatus, paymentStatus, nowIso(), id);

    broadcastStaff('orders');
    broadcastPublic('order_status', String(order.tracking_token));
    res.json({ ok: true });
  }),
);

app.patch(
  '/api/staff/orders/:id/kitchen',
  verifySameOriginCsrf,
  requireRole(STAFF_ROLES),
  asyncHandler((req, res) => {
    const id = String(req.params.id || '');
    if (!isValidId(id)) {
      res.status(400).json({ error: 'ID pesanan tidak valid.' });
      return;
    }
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as DbRow;
    const kitchenSubStatus = asString(body.kitchenSubStatus, 40) as KitchenSubStatus;
    if (
      kitchenSubStatus !== 'MULAI_DIMASAK' &&
      kitchenSubStatus !== 'SEDANG_DIPROSES' &&
      kitchenSubStatus !== 'SIAP_DISAJIKAN'
    ) {
      res.status(400).json({ error: 'Status dapur tidak valid.' });
      return;
    }

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as DbRow | undefined;
    if (!order) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
      return;
    }
    const currStatus = String(order.status);
    if (currStatus === 'SELESAI' || currStatus === 'DIBATALKAN') {
      res.status(400).json({ error: 'Pesanan ini sudah selesai atau dibatalkan.' });
      return;
    }

    const nextOrderStatus =
      kitchenSubStatus === 'SIAP_DISAJIKAN' ? 'SIAP_DISAJIKAN' : 'SEDANG_DIMASAK';

    db.prepare(
      `UPDATE orders SET status = ?, kitchen_sub_status = ?, updated_at = ? WHERE id = ?`,
    ).run(nextOrderStatus, kitchenSubStatus, nowIso(), id);

    broadcastStaff('orders');
    broadcastPublic('order_status', String(order.tracking_token));
    res.json({ ok: true });
  }),
);

app.post(
  '/api/staff/orders/:id/pay',
  verifySameOriginCsrf,
  requireRole(['OWNER', 'ADMIN', 'KASIR']),
  asyncHandler((req, res) => {
    const id = String(req.params.id || '');
    if (!isValidId(id)) {
      res.status(400).json({ error: 'ID pesanan tidak valid.' });
      return;
    }
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as DbRow;
    const amountPaid = asInt(body.amountPaid, 0, 0, 1000000000);
    const markOrderCompleted = Boolean(body.markOrderCompleted);
    const cashier = req.staffUser!;

    type PayOutcome =
      | { ok: false; error: string; status: 400 | 404 }
      | { ok: true; txId: string; transactionNumber: string; trackingToken: string };

    const outcome: PayOutcome = runInTransaction((): PayOutcome => {
      const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as DbRow | undefined;
      if (!order) return { ok: false, error: 'Pesanan tidak ditemukan.', status: 404 };
      if (String(order.status) === 'DIBATALKAN') {
        return { ok: false, error: 'Pesanan yang dibatalkan tidak dapat dibayar.', status: 400 };
      }
      if (String(order.payment_status) === 'LUNAS') {
        return { ok: false, error: 'Pesanan ini sudah berstatus lunas.', status: 400 };
      }
      const total = Number(order.total);
      if (amountPaid < total) {
        return { ok: false, error: 'Nominal pembayaran kurang dari total tagihan.', status: 400 };
      }

      const changeAmount = amountPaid - total;
      const txId = generateSafeId('trx', 10);
      const transactionNumber = generateDailyCode('TRX');
      const nextStatus = markOrderCompleted ? 'SELESAI' : String(order.status);
      const ts = nowIso();

      db.prepare(
        `UPDATE orders SET payment_status = 'LUNAS', status = ?, updated_at = ? WHERE id = ?`,
      ).run(nextStatus, ts, id);

      db.prepare(
        `INSERT INTO transactions (
          id, transaction_number, order_id, order_number, customer_name,
          order_method, table_number, payment_method, items_json,
          subtotal, total, amount_paid, change_amount,
          cashier_email, cashier_name, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        txId,
        transactionNumber,
        id,
        String(order.order_number),
        String(order.customer_name),
        String(order.order_method),
        String(order.table_number || ''),
        String(order.payment_method),
        String(order.items_json),
        Number(order.subtotal),
        total,
        amountPaid,
        changeAmount,
        cashier.email,
        cashier.name,
        ts,
      );

      return { ok: true, txId, transactionNumber, trackingToken: String(order.tracking_token) };
    });

    if (!outcome.ok) {
      res.status(outcome.status).json({ error: outcome.error });
      return;
    }

    broadcastStaff('orders');
    broadcastStaff('transactions', ['OWNER', 'ADMIN', 'KASIR']);
    broadcastPublic('order_status', outcome.trackingToken);
    res.status(201).json({ txId: outcome.txId, transactionNumber: outcome.transactionNumber });
  }),
);

/* ------------------------- STAFF MANAGEMENT (OWNER) ----------------------- */

app.post(
  '/api/admin/staff',
  verifySameOriginCsrf,
  requireRole(['OWNER']),
  asyncHandler(async (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as DbRow;
    const name = asString(body.name, 120);
    const email = asString(body.email, 160).toLowerCase();
    const role = asString(body.role, 20) as StaffRole;
    const password = typeof body.password === 'string' ? body.password : '';

    if (!name) {
      res.status(400).json({ error: 'Nama lengkap staf wajib diisi.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Format alamat email tidak valid.' });
      return;
    }
    if (!STAFF_ROLES.includes(role)) {
      res.status(400).json({ error: 'Peran staf tidak valid.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password awal staf harus terdiri dari 8 hingga 128 karakter.' });
      return;
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      res.status(409).json({ error: 'Alamat email ini sudah terdaftar di daftar staf.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const id = generateSafeId('usr');
    const ts = nowIso();

    try {
      db.prepare(
        `INSERT INTO users (id, email, name, role, is_active, password_hash, created_at, updated_at)
         VALUES (?, ?, ?, ?, 1, ?, ?, ?)`,
      ).run(id, email, name, role, passwordHash, ts, ts);
    } catch {
      res.status(409).json({ error: 'Alamat email ini sudah terdaftar di daftar staf.' });
      return;
    }

    broadcastStaff('staff', ['OWNER']);
    res.status(201).json({ id });
  }),
);

app.put(
  '/api/admin/staff/:id',
  verifySameOriginCsrf,
  requireRole(['OWNER']),
  asyncHandler((req, res) => {
    const id = String(req.params.id || '');
    if (!isValidId(id)) {
      res.status(400).json({ error: 'ID staf tidak valid.' });
      return;
    }
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as DbRow;
    const name = asString(body.name, 120);
    const role = asString(body.role, 20) as StaffRole;
    const isActive = body.isActive === false ? 0 : 1;

    if (!name || !STAFF_ROLES.includes(role)) {
      res.status(400).json({ error: 'Data staf tidak valid.' });
      return;
    }

    const target = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as DbRow | undefined;
    if (!target) {
      res.status(404).json({ error: 'Akun staf tidak ditemukan.' });
      return;
    }

    const isSelf = id === req.staffUser!.id;
    if (isSelf && (role !== 'OWNER' || isActive === 0)) {
      res.status(400).json({ error: 'Anda tidak dapat menurunkan peran atau menonaktifkan akun sendiri.' });
      return;
    }

    const wasActiveOwner = String(target.role) === 'OWNER' && Boolean(target.is_active);
    const staysActiveOwner = role === 'OWNER' && isActive === 1;
    if (wasActiveOwner && !staysActiveOwner && !hasOtherActiveOwner(id)) {
      res.status(400).json({ error: 'Minimal harus ada satu akun Owner yang aktif.' });
      return;
    }

    db.prepare('UPDATE users SET name = ?, role = ?, is_active = ?, updated_at = ? WHERE id = ?').run(
      name,
      role,
      isActive,
      nowIso(),
      id,
    );

    if (isActive === 0 || String(target.role) !== role) {
      revokeAllUserSessions(id);
    }

    broadcastStaff('staff', ['OWNER']);
    res.json({ id });
  }),
);

app.post(
  '/api/admin/staff/:id/reset-password',
  verifySameOriginCsrf,
  requireRole(['OWNER']),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id || '');
    if (!isValidId(id)) {
      res.status(400).json({ error: 'ID staf tidak valid.' });
      return;
    }
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as DbRow;
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
    if (newPassword.length < 8 || newPassword.length > 128) {
      res.status(400).json({ error: 'Password baru harus terdiri dari 8 hingga 128 karakter.' });
      return;
    }

    const target = db.prepare('SELECT id FROM users WHERE id = ?').get(id);
    if (!target) {
      res.status(404).json({ error: 'Akun staf tidak ditemukan.' });
      return;
    }

    const newHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(
      newHash,
      nowIso(),
      id,
    );

    if (id === req.staffUser!.id) {
      revokeAllUserSessions(id);
      const { rawToken } = createSession(id);
      setSessionCookie(res, rawToken);
    } else {
      revokeAllUserSessions(id);
    }

    res.json({ ok: true });
  }),
);

app.delete(
  '/api/admin/staff/:id',
  verifySameOriginCsrf,
  requireRole(['OWNER']),
  asyncHandler((req, res) => {
    const id = String(req.params.id || '');
    if (!isValidId(id)) {
      res.status(400).json({ error: 'ID staf tidak valid.' });
      return;
    }
    if (id === req.staffUser!.id) {
      res.status(400).json({ error: 'Anda tidak dapat menghapus akun sendiri.' });
      return;
    }
    const target = db.prepare('SELECT role, is_active FROM users WHERE id = ?').get(id) as
      | { role: string; is_active: number }
      | undefined;
    if (!target) {
      res.status(404).json({ error: 'Akun staf tidak ditemukan.' });
      return;
    }
    if (String(target.role) === 'OWNER' && Boolean(target.is_active) && !hasOtherActiveOwner(id)) {
      res.status(400).json({ error: 'Minimal harus ada satu akun Owner yang aktif.' });
      return;
    }

    revokeAllUserSessions(id);
    db.prepare('DELETE FROM users WHERE id = ?').run(id);
    broadcastStaff('staff', ['OWNER']);
    res.json({ ok: true });
  }),
);

// Catch unknown API paths cleanly with JSON 404 before SPA fallback.
app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'Endpoint tidak ditemukan.' });
});

// Generic API error handler (never expose stack traces or raw SQL errors).
app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
  if (err && typeof err === 'object' && 'type' in err && (err as { type?: string }).type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Format payload JSON tidak valid.' });
    return;
  }
  console.error('Server error:', err instanceof Error ? err.message : 'Unknown error');
  if (req.path.startsWith('/api/')) {
    res.status(500).json({ error: 'Terjadi kesalahan pada server. Silakan coba kembali.' });
    return;
  }
  res.status(500).send('Terjadi kesalahan pada server.');
});

/* -------------------------- STATIC / VITE DEV ----------------------------- */

async function startServer(): Promise<void> {
  const distDir = path.resolve(__dirname, 'dist');
  const distIndex = path.join(distDir, 'index.html');

  if (IS_DEV) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: process.env.DISABLE_HMR === 'true' ? null : undefined,
      },
      appType: 'spa',
      plugins: [
        {
          name: 'disable-client-ws-when-hmr-off',
          enforce: 'post',
          transform(code, id) {
            if (id.includes('vite/dist/client/client.mjs') || id.endsWith('/@vite/client')) {
              return {
                code: code.replace(
                  'const createWebSocketModuleRunnerTransport = (options) => {',
                  'const createWebSocketModuleRunnerTransport = () => ({ async connect() {}, async disconnect() {}, send() {} }); const __unusedCreateWsTransport = (options) => {',
                ),
                map: null,
              };
            }
            return null;
          },
        },
      ],
    });
    app.use(vite.middlewares);
  } else {
    app.use('/src/assets/images', express.static(path.resolve(__dirname, 'src', 'assets', 'images')));
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      if (fs.existsSync(distIndex)) {
        res.sendFile(distIndex);
      } else {
        res.status(503).send('Aplikasi belum selesai dibangun. Jalankan npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kedai Wulan Merindu server ready on port ${PORT} (${IS_DEV ? 'dev' : 'prod'})`);
  });
}

void startServer();
