export enum StaffRole {
  OWNER = 'OWNER',
  ADMIN = 'ADMIN',
  KASIR = 'KASIR',
  DAPUR = 'DAPUR',
}

export enum OrderMethod {
  MAKAN_DI_TEMPAT = 'MAKAN_DI_TEMPAT',
  TAKE_AWAY = 'TAKE_AWAY',
  DIBUNGKUS = 'DIBUNGKUS',
  DELIVERY = 'DELIVERY',
}

export enum PaymentMethod {
  BAYAR_DI_KASIR = 'BAYAR_DI_KASIR',
  COD = 'COD',
}

export enum PaymentStatus {
  BELUM_BAYAR = 'BELUM_BAYAR',
  LUNAS = 'LUNAS',
  DIBATALKAN = 'DIBATALKAN',
}

export enum OrderStatus {
  PESANAN_BARU = 'PESANAN_BARU',
  DIKONFIRMASI = 'DIKONFIRMASI',
  SEDANG_DIMASAK = 'SEDANG_DIMASAK',
  SIAP_DISAJIKAN = 'SIAP_DISAJIKAN',
  SELESAI = 'SELESAI',
  DIBATALKAN = 'DIBATALKAN',
}

export enum KitchenSubStatus {
  MENUNGGU = 'MENUNGGU',
  MULAI_DIMASAK = 'MULAI_DIMASAK',
  SEDANG_DIPROSES = 'SEDANG_DIPROSES',
  SIAP_DISAJIKAN = 'SIAP_DISAJIKAN',
}

export interface TimestampLike {
  toDate: () => Date;
  seconds: number;
  nanoseconds: number;
}

export type DateValue = TimestampLike | Date | string | null;

export interface RestaurantSettings {
  name: string;
  tagline: string;
  description: string;
  logoUrl: string;
  heroImageUrl: string;
  phone: string;
  address: string;
  operatingHours: string;
  promoText: string;
  productionUrl: string;
  stockEnabled: boolean;
  initialized: boolean;
  ownerClaimed: boolean;
  updatedAt?: DateValue;
}

export interface StaffMember {
  id: string;
  email: string;
  name: string;
  role: StaffRole;
  isActive: boolean;
  uid: string;
  createdAt?: DateValue;
  updatedAt?: DateValue;
}

export interface Category {
  id: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
  createdAt?: DateValue;
  updatedAt?: DateValue;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  /** 0 indicates price has not yet been configured by Owner/Admin. */
  price: number;
  categoryId: string;
  categoryName: string;
  imageUrl: string;
  isAvailable: boolean;
  isBestseller: boolean;
  isRecommended: boolean;
  stock: number;
  lowStockThreshold: number;
  sortOrder: number;
  createdAt?: DateValue;
  updatedAt?: DateValue;
}

export interface DiningTable {
  id: string;
  number: string;
  label: string;
  area: string;
  capacity: number;
  isActive: boolean;
  createdAt?: DateValue;
  updatedAt?: DateValue;
}

export interface GalleryItem {
  id: string;
  title: string;
  caption: string;
  imageUrl: string;
  sortOrder: number;
  isActive: boolean;
  createdAt?: DateValue;
  updatedAt?: DateValue;
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  subtotal: number;
  imageUrl: string;
  note: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  trackingToken: string;
  customerName: string;
  customerPhone: string;
  orderMethod: OrderMethod;
  tableNumber: string;
  deliveryAddress: string;
  notes: string;
  items: OrderItem[];
  itemCount: number;
  subtotal: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  kitchenSubStatus: KitchenSubStatus;
  createdAt?: DateValue;
  updatedAt?: DateValue;
}

export interface OrderStatusPublic {
  id: string;
  orderId: string;
  orderNumber: string;
  orderMethod: OrderMethod;
  tableNumber: string;
  total: number;
  itemCount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  createdAt?: DateValue;
  updatedAt?: DateValue;
}

export interface Transaction {
  id: string;
  transactionNumber: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  orderMethod: OrderMethod;
  tableNumber: string;
  paymentMethod: PaymentMethod;
  items: OrderItem[];
  subtotal: number;
  total: number;
  amountPaid: number;
  changeAmount: number;
  cashierEmail: string;
  cashierName: string;
  createdAt?: DateValue;
}

export interface StockLog {
  id: string;
  menuItemId: string;
  menuItemName: string;
  change: number;
  previousStock: number;
  newStock: number;
  reason: string;
  actorEmail: string;
  createdAt?: DateValue;
}

export interface CartItem {
  menuItem: MenuItem;
  quantity: number;
  note: string;
}

export type AdminSection =
  | 'overview'
  | 'orders'
  | 'kitchen'
  | 'cashier'
  | 'menu'
  | 'categories'
  | 'tables'
  | 'qrcodes'
  | 'gallery'
  | 'customers'
  | 'sales-report'
  | 'finance-report'
  | 'stock'
  | 'settings'
  | 'users'
  | 'account';
