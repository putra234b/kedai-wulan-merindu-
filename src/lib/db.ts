import {
  type Category,
  type DiningTable,
  type GalleryItem,
  type KitchenSubStatus,
  type MenuItem,
  type Order,
  type OrderMethod,
  type OrderStatus,
  type OrderStatusPublic,
  type PaymentMethod,
  type RestaurantSettings,
  type StaffMember,
  type StaffRole,
  type StockLog,
  type Transaction,
} from '../types.ts';
import { isSafeImageUrl } from '../utils/format.ts';
import { apiFetch } from './api.ts';

function clip(value: string, max: number): string {
  return value.trim().slice(0, max);
}

export interface PublicCatalogPayload {
  settings: RestaurantSettings;
  categories: Category[];
  menuItems: MenuItem[];
  tables: DiningTable[];
  galleryItems: GalleryItem[];
}

export function fetchPublicCatalog(): Promise<PublicCatalogPayload> {
  return apiFetch<PublicCatalogPayload>('/api/public/catalog');
}

export async function fetchOrderStatusPublic(token: string): Promise<OrderStatusPublic | null> {
  const res = await apiFetch<{ orderStatus: OrderStatusPublic }>(
    `/api/public/orders/${encodeURIComponent(token.trim())}`,
  );
  return res.orderStatus;
}

export async function fetchStaffOrders(): Promise<Order[]> {
  const res = await apiFetch<{ orders: Order[] }>('/api/staff/orders');
  return res.orders;
}

export async function fetchStaffTransactions(): Promise<Transaction[]> {
  const res = await apiFetch<{ transactions: Transaction[] }>('/api/staff/transactions');
  return res.transactions;
}

export async function fetchStaffStockLogs(): Promise<StockLog[]> {
  const res = await apiFetch<{ stockLogs: StockLog[] }>('/api/staff/stock-logs');
  return res.stockLogs;
}

export async function fetchStaffList(): Promise<StaffMember[]> {
  const res = await apiFetch<{ staff: StaffMember[] }>('/api/admin/staff');
  return res.staff;
}

export async function initializeRestaurantData(
  _ownerEmail?: string,
  _ownerName?: string,
  _ownerUid?: string,
): Promise<void> {
  const origin = typeof window !== 'undefined' ? window.location.origin.replace(/\/+$/, '') : '';
  await apiFetch<{ ok: boolean }>('/api/admin/initialize', {
    method: 'POST',
    body: JSON.stringify({ origin }),
  });
}

export async function saveSettings(
  data: Omit<RestaurantSettings, 'updatedAt' | 'ownerClaimed'> & { ownerClaimed?: boolean },
): Promise<void> {
  if (!isSafeImageUrl(data.logoUrl) || !isSafeImageUrl(data.heroImageUrl)) {
    throw new Error('URL logo atau banner harus menggunakan alamat gambar yang valid.');
  }
  await apiFetch<{ ok: boolean }>('/api/admin/settings', {
    method: 'PUT',
    body: JSON.stringify({
      name: clip(data.name, 120),
      tagline: clip(data.tagline, 200),
      description: clip(data.description, 1000),
      logoUrl: clip(data.logoUrl, 500),
      heroImageUrl: clip(data.heroImageUrl, 500),
      phone: clip(data.phone, 40),
      address: clip(data.address, 400),
      operatingHours: clip(data.operatingHours, 600),
      promoText: clip(data.promoText, 240),
      productionUrl: clip(data.productionUrl, 300),
      stockEnabled: Boolean(data.stockEnabled),
      initialized: Boolean(data.initialized),
    }),
  });
}

export async function saveCategory(
  input: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<string> {
  const payload = {
    name: clip(input.name, 80),
    sortOrder: Number.isFinite(input.sortOrder) ? Math.max(0, Math.round(input.sortOrder)) : 1,
    isActive: Boolean(input.isActive),
  };
  if (existingId) {
    const res = await apiFetch<{ id: string }>(`/api/admin/categories/${encodeURIComponent(existingId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res.id;
  }
  const res = await apiFetch<{ id: string }>('/api/admin/categories', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.id;
}

export async function deleteCategory(id: string): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/api/admin/categories/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function saveMenuItem(
  input: Omit<MenuItem, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<string> {
  if (!isSafeImageUrl(input.imageUrl)) {
    throw new Error('URL foto menu tidak valid. Gunakan URL http/https atau aset bawaan.');
  }
  const payload = {
    name: clip(input.name, 120),
    description: clip(input.description, 600),
    price: Number.isFinite(input.price) ? Math.max(0, Math.round(input.price)) : 0,
    categoryId: clip(input.categoryId, 128),
    categoryName: clip(input.categoryName, 80),
    imageUrl: clip(input.imageUrl, 500),
    isAvailable: Boolean(input.isAvailable),
    isBestseller: Boolean(input.isBestseller),
    isRecommended: Boolean(input.isRecommended),
    stock: Number.isFinite(input.stock) ? Math.max(0, Math.round(input.stock)) : 0,
    lowStockThreshold: Number.isFinite(input.lowStockThreshold)
      ? Math.max(0, Math.round(input.lowStockThreshold))
      : 5,
    sortOrder: Number.isFinite(input.sortOrder) ? Math.max(0, Math.round(input.sortOrder)) : 1,
  };
  if (existingId) {
    const res = await apiFetch<{ id: string }>(`/api/admin/menu-items/${encodeURIComponent(existingId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res.id;
  }
  const res = await apiFetch<{ id: string }>('/api/admin/menu-items', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.id;
}

export async function toggleMenuItemAvailability(id: string, isAvailable: boolean): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/api/admin/menu-items/${encodeURIComponent(id)}/availability`, {
    method: 'PATCH',
    body: JSON.stringify({ isAvailable }),
  });
}

export async function deleteMenuItem(id: string): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/api/admin/menu-items/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function adjustMenuStock(
  item: MenuItem,
  delta: number,
  reason: string,
  _actorEmail: string,
  autoDisableOnZero: boolean,
): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/api/admin/menu-items/${encodeURIComponent(item.id)}/stock`, {
    method: 'POST',
    body: JSON.stringify({
      delta: Math.round(delta),
      reason: clip(reason || 'Penyesuaian manual', 240),
      autoDisableOnZero,
    }),
  });
}

export async function saveTable(
  input: Omit<DiningTable, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<string> {
  const payload = {
    number: input.number,
    label: clip(input.label, 60),
    area: clip(input.area || 'Saung Utama', 80),
    capacity: Number.isFinite(input.capacity) ? Math.max(1, Math.min(100, Math.round(input.capacity))) : 4,
    isActive: Boolean(input.isActive),
  };
  if (existingId) {
    const res = await apiFetch<{ id: string }>(`/api/admin/tables/${encodeURIComponent(existingId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res.id;
  }
  const res = await apiFetch<{ id: string }>('/api/admin/tables', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.id;
}

export async function toggleTableActive(id: string, isActive: boolean): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/api/admin/tables/${encodeURIComponent(id)}/active`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive }),
  });
}

export async function deleteTable(id: string): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/api/admin/tables/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function saveGalleryItem(
  input: Omit<GalleryItem, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<string> {
  if (!isSafeImageUrl(input.imageUrl) || !input.imageUrl.trim()) {
    throw new Error('URL foto galeri wajib diisi dan valid.');
  }
  const payload = {
    title: clip(input.title, 120),
    caption: clip(input.caption, 300),
    imageUrl: clip(input.imageUrl, 500),
    sortOrder: Number.isFinite(input.sortOrder) ? Math.max(0, Math.round(input.sortOrder)) : 1,
    isActive: Boolean(input.isActive),
  };
  if (existingId) {
    const res = await apiFetch<{ id: string }>(`/api/admin/gallery/${encodeURIComponent(existingId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res.id;
  }
  const res = await apiFetch<{ id: string }>('/api/admin/gallery', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.id;
}

export async function deleteGalleryItem(id: string): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/api/admin/gallery/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function createStaffWithPassword(input: {
  email: string;
  name: string;
  role: StaffRole;
  password: string;
}): Promise<string> {
  const res = await apiFetch<{ id: string }>('/api/admin/staff', {
    method: 'POST',
    body: JSON.stringify({
      email: input.email.trim().toLowerCase(),
      name: clip(input.name, 120),
      role: input.role,
      password: input.password,
    }),
  });
  return res.id;
}

export async function saveStaffMember(
  input: { email: string; name: string; role: StaffRole; isActive: boolean },
  existingId: string,
): Promise<string> {
  const res = await apiFetch<{ id: string }>(`/api/admin/staff/${encodeURIComponent(existingId)}`, {
    method: 'PUT',
    body: JSON.stringify({
      name: clip(input.name, 120),
      role: input.role,
      isActive: Boolean(input.isActive),
    }),
  });
  return res.id;
}

export async function resetStaffPassword(staffId: string, newPassword: string): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/api/admin/staff/${encodeURIComponent(staffId)}/reset-password`, {
    method: 'POST',
    body: JSON.stringify({ newPassword }),
  });
}

export async function deleteStaffMember(id: string): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/api/admin/staff/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function changeMyPassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  await apiFetch<{ ok: boolean }>('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export interface PlaceOrderInput {
  customerName: string;
  customerPhone: string;
  orderMethod: OrderMethod;
  tableNumber: string;
  deliveryAddress: string;
  notes: string;
  items: {
    menuItem: MenuItem;
    quantity: number;
    note: string;
  }[];
}

export interface PlaceOrderResult {
  orderId: string;
  orderNumber: string;
  trackingToken: string;
  paymentMethod: PaymentMethod;
  total: number;
}

export async function placeCustomerOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  if (!navigator.onLine) {
    throw new Error('Koneksi internet diperlukan untuk mengirim pesanan.');
  }
  return apiFetch<PlaceOrderResult>('/api/public/orders', {
    method: 'POST',
    body: JSON.stringify({
      customerName: clip(input.customerName, 120),
      customerPhone: clip(input.customerPhone, 40),
      orderMethod: input.orderMethod,
      tableNumber: clip(input.tableNumber, 40),
      deliveryAddress: clip(input.deliveryAddress, 500),
      notes: clip(input.notes, 500),
      items: input.items.map((entry) => ({
        menuItemId: entry.menuItem.id,
        quantity: Math.max(1, Math.min(99, Math.round(entry.quantity))),
        note: clip(entry.note, 200),
      })),
    }),
  });
}

export async function updateOrderStatus(
  order: Order,
  nextStatus: OrderStatus,
  nextKitchenSubStatus?: KitchenSubStatus,
): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/api/staff/orders/${encodeURIComponent(order.id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({
      status: nextStatus,
      kitchenSubStatus: nextKitchenSubStatus,
    }),
  });
}

export async function updateKitchenStatus(
  order: Order,
  nextKitchenSubStatus: KitchenSubStatus,
): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/api/staff/orders/${encodeURIComponent(order.id)}/kitchen`, {
    method: 'PATCH',
    body: JSON.stringify({ kitchenSubStatus: nextKitchenSubStatus }),
  });
}

export async function confirmOrderPayment(
  order: Order,
  amountPaid: number,
  _cashier: { email: string; name: string },
  markOrderCompleted: boolean,
): Promise<{ txId: string; transactionNumber: string }> {
  return apiFetch<{ txId: string; transactionNumber: string }>(
    `/api/staff/orders/${encodeURIComponent(order.id)}/pay`,
    {
      method: 'POST',
      body: JSON.stringify({
        amountPaid: Math.round(amountPaid),
        markOrderCompleted,
      }),
    },
  );
}
