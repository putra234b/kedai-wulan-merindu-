import React, { useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { PRESET_IMAGE_OPTIONS } from '../../constants.ts';
import {
  deleteCategory,
  deleteGalleryItem,
  deleteMenuItem,
  deleteTable,
  saveCategory,
  saveGalleryItem,
  saveMenuItem,
  saveTable,
  toggleMenuItemAvailability,
  toggleTableActive,
} from '../../lib/db.ts';
import type { Category, DiningTable, GalleryItem, MenuItem } from '../../types.ts';
import { formatRupiah } from '../../utils/format.ts';
import { SafeImage } from '../BrandLogo.tsx';
import { ModalBackdrop } from '../MotionPrimitives.tsx';

/* -------------------------------------------------------------------------- */
/*                               MENU MANAGEMENT                              */
/* -------------------------------------------------------------------------- */

interface MenuManagementViewProps {
  menuItems: MenuItem[];
  categories: Category[];
  stockEnabled: boolean;
}

interface MenuFormState {
  name: string;
  description: string;
  price: string;
  categoryId: string;
  imageUrl: string;
  isAvailable: boolean;
  isBestseller: boolean;
  isRecommended: boolean;
  stock: string;
  lowStockThreshold: string;
  sortOrder: string;
}

export const MenuManagementView: React.FC<MenuManagementViewProps> = ({
  menuItems,
  categories,
  stockEnabled,
}) => {
  const [filterCat, setFilterCat] = useState('ALL');
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<MenuFormState>({
    name: '',
    description: '',
    price: '',
    categoryId: categories[0]?.id || '',
    imageUrl: '',
    isAvailable: true,
    isBestseller: false,
    isRecommended: false,
    stock: '0',
    lowStockThreshold: '5',
    sortOrder: '1',
  });

  const openCreate = () => {
    setEditing(null);
    setError(null);
    setForm({
      name: '',
      description: '',
      price: '',
      categoryId: categories[0]?.id || '',
      imageUrl: '',
      isAvailable: true,
      isBestseller: false,
      isRecommended: false,
      stock: '0',
      lowStockThreshold: '5',
      sortOrder: String(menuItems.length + 1),
    });
    setModalOpen(true);
  };

  const openEdit = (item: MenuItem) => {
    setEditing(item);
    setError(null);
    setForm({
      name: item.name,
      description: item.description,
      price: item.price > 0 ? String(item.price) : '',
      categoryId: item.categoryId,
      imageUrl: item.imageUrl,
      isAvailable: item.isAvailable,
      isBestseller: item.isBestseller,
      isRecommended: item.isRecommended,
      stock: String(item.stock),
      lowStockThreshold: String(item.lowStockThreshold),
      sortOrder: String(item.sortOrder),
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!form.name.trim()) {
      setError('Nama menu wajib diisi.');
      return;
    }
    const cat = categories.find((c) => c.id === form.categoryId);
    if (!cat) {
      setError('Pilih kategori menu yang valid.');
      return;
    }
    setSaving(true);
    try {
      await saveMenuItem(
        {
          name: form.name,
          description: form.description,
          price: Number(form.price) || 0,
          categoryId: cat.id,
          categoryName: cat.name,
          imageUrl: form.imageUrl,
          isAvailable: form.isAvailable,
          isBestseller: form.isBestseller,
          isRecommended: form.isRecommended,
          stock: Number(form.stock) || 0,
          lowStockThreshold: Number(form.lowStockThreshold) || 5,
          sortOrder: Number(form.sortOrder) || 1,
        },
        editing?.id,
      );
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan menu.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: MenuItem) => {
    try {
      await deleteMenuItem(item.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus menu.');
    }
  };

  const filtered = menuItems.filter((m) => (filterCat === 'ALL' ? true : m.categoryId === filterCat));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <select
          value={filterCat}
          onChange={(e) => setFilterCat(e.target.value)}
          className="rounded-lg border border-[#DDD1BC] bg-[#FFFDF6] px-3.5 py-2 text-sm text-[#292A24] sm:w-64"
        >
          <option value="ALL">Semua Kategori ({menuItems.length})</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 self-start sm:self-auto px-4 py-2 text-xs font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] whitespace-nowrap"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Tambah Menu</span>
        </button>
      </div>

      <div className="rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#DDD1BC] bg-[#F3EBDD]/70 text-xs text-[#5A5C50]">
              <tr>
                <th className="px-6 py-3 font-medium">Menu</th>
                <th className="px-4 py-3 font-medium">Kategori</th>
                <th className="px-4 py-3 font-medium text-right">Harga</th>
                {stockEnabled && <th className="px-4 py-3 font-medium text-right">Stok</th>}
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE0CE]">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-[#F3EBDD]/50 transition-colors">
                  <td className="px-6 py-3">
                    <div className="flex items-center gap-3 min-w-[200px]">
                      <SafeImage
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-12 h-12 rounded-lg object-cover border border-[#DDD1BC] shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-medium text-[#292A24] truncate">{item.name}</p>
                        <p className="text-xs text-[#5A5C50] truncate">
                          {[
                            item.isBestseller ? 'Bestseller' : null,
                            item.isRecommended ? 'Rekomendasi' : null,
                          ]
                            .filter(Boolean)
                            .join(' · ') || 'Menu reguler'}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#5A5C50] whitespace-nowrap">
                    {item.categoryName}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                    {item.price > 0 ? (
                      <span className="font-semibold text-[#292A24]">
                        {formatRupiah(item.price)}
                      </span>
                    ) : (
                      <span className="font-sans text-[#8B5A1B]">Belum diatur</span>
                    )}
                  </td>
                  {stockEnabled && (
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                      <span
                        className={
                          item.stock <= item.lowStockThreshold ? 'text-[#9B2C2C] font-semibold' : ''
                        }
                      >
                        {item.stock}
                      </span>
                    </td>
                  )}
                  <td className="px-4 py-3 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleMenuItemAvailability(item.id, !item.isAvailable)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md border ${
                        item.isAvailable
                          ? 'border-[#234D35]/30 bg-[#E5ECE5] text-[#234D35]'
                          : 'border-[#DDD1BC] bg-[#EAE0CE] text-[#5A5C50]'
                      }`}
                    >
                      {item.isAvailable ? 'Tersedia' : 'Habis'}
                    </button>
                  </td>
                  <td className="px-6 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="p-2 rounded-lg text-[#5A5C50] hover:bg-[#EAE0CE] hover:text-[#292A24]"
                        aria-label={`Edit ${item.name}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="p-2 rounded-lg text-[#5A5C50] hover:bg-red-50 hover:text-[#9B2C2C]"
                        aria-label={`Hapus ${item.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={stockEnabled ? 6 : 5} className="p-10 text-center text-sm text-[#5A5C50]">
                    Belum ada menu pada kategori ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ModalBackdrop
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        maxWidthClass="max-w-lg"
      >
        <form
          onSubmit={handleSave}
          className="w-full rounded-2xl bg-[#FFFDF6] border border-[#DDD1BC] shadow-xl max-h-[90vh] flex flex-col overflow-hidden"
        >
          <div className="flex items-center justify-between border-b border-[#DDD1BC] px-6 py-4">
            <h3 className="font-display text-lg font-semibold text-[#183B2B]">
              {editing ? 'Edit Menu' : 'Tambah Menu Baru'}
            </h3>
            <button type="button" onClick={() => setModalOpen(false)} aria-label="Tutup" className="p-1 text-[#5A5C50] hover:text-[#292A24]">
              <X className="w-5 h-5" />
            </button>
          </div>
            <div className="p-6 space-y-4 overflow-y-auto">
              {error && (
                <p className="rounded-lg border border-[#9B2C2C]/30 bg-red-50 px-3 py-2 text-xs text-[#9B2C2C]">
                  {error}
                </p>
              )}
              <div>
                <label className="block text-xs font-medium mb-1.5">Nama Menu *</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-lg border border-[#DDD1BC] px-3.5 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1.5">Kategori *</label>
                  <select
                    required
                    value={form.categoryId}
                    onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                    className="w-full rounded-lg border border-[#DDD1BC] px-3.5 py-2 text-sm bg-[#FFFDF6]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5">Harga (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    max={100000000}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    placeholder="Masukkan harga asli"
                    className="w-full rounded-lg border border-[#DDD1BC] px-3.5 py-2 font-mono text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5">Deskripsi</label>
                <textarea
                  rows={2}
                  maxLength={600}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Deskripsi singkat sesuai sajian asli"
                  className="w-full rounded-lg border border-[#DDD1BC] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5">Foto Menu (URL atau Pilih Aset)</label>
                <input
                  type="text"
                  maxLength={500}
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder="https://... atau pilih di bawah"
                  className="w-full rounded-lg border border-[#DDD1BC] px-3.5 py-2 text-sm"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {PRESET_IMAGE_OPTIONS.map((opt) => (
                    <button
                      key={opt.url}
                      type="button"
                      onClick={() => setForm({ ...form, imageUrl: opt.url })}
                      className={`px-2.5 py-1 text-[11px] rounded-md border ${
                        form.imageUrl === opt.url
                          ? 'border-[#234D35] bg-[#E5ECE5] text-[#234D35]'
                          : 'border-[#DDD1BC] text-[#5A5C50] hover:bg-[#EAE0CE]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1.5">Stok</label>
                  <input
                    type="number"
                    min={0}
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="w-full rounded-lg border border-[#DDD1BC] px-3 py-2 font-mono text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5">Batas Menipis</label>
                  <input
                    type="number"
                    min={0}
                    value={form.lowStockThreshold}
                    onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
                    className="w-full rounded-lg border border-[#DDD1BC] px-3 py-2 font-mono text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5">Urutan</label>
                  <input
                    type="number"
                    min={0}
                    value={form.sortOrder}
                    onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
                    className="w-full rounded-lg border border-[#DDD1BC] px-3 py-2 font-mono text-sm tabular-nums"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-5 pt-1 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isAvailable}
                    onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
                    className="accent-[#234D35]"
                  />
                  <span>Tersedia</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isBestseller}
                    onChange={(e) => setForm({ ...form, isBestseller: e.target.checked })}
                    className="accent-[#234D35]"
                  />
                  <span>Label Bestseller</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isRecommended}
                    onChange={(e) => setForm({ ...form, isRecommended: e.target.checked })}
                    className="accent-[#234D35]"
                  />
                  <span>Rekomendasi</span>
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-[#DDD1BC] bg-[#F3EBDD] px-6 py-4">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-[#DDD1BC] bg-[#FFFDF6] hover:bg-[#EAE0CE]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] disabled:opacity-50"
              >
                {saving ? 'Menyimpan...' : 'Simpan Menu'}
              </button>
            </div>
        </form>
      </ModalBackdrop>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*                                 CATEGORIES                                 */
/* -------------------------------------------------------------------------- */

export const CategoriesView: React.FC<{ categories: Category[] }> = ({ categories }) => {
  const [name, setName] = useState('');
  const [sortOrder, setSortOrder] = useState(String(categories.length + 1));
  const [editing, setEditing] = useState<Category | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await saveCategory(
        {
          name: name.trim(),
          sortOrder: Number(sortOrder) || 1,
          isActive: editing ? editing.isActive : true,
        },
        editing?.id,
      );
      setName('');
      setSortOrder(String(categories.length + 2));
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form onSubmit={handleSubmit} className="lg:col-span-4 rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] p-6 space-y-4 self-start">
        <h3 className="font-display text-lg font-semibold text-[#183B2B]">
          {editing ? 'Edit Kategori' : 'Tambah Kategori'}
        </h3>
        <div>
          <label className="block text-xs font-medium mb-1.5">Nama Kategori *</label>
          <input
            type="text"
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Sambal & Lalapan"
            className="w-full rounded-lg border border-[#DDD1BC] px-3.5 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1.5">Urutan Tampil</label>
          <input
            type="number"
            min={0}
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            className="w-full rounded-lg border border-[#DDD1BC] px-3.5 py-2 font-mono text-sm tabular-nums"
          />
        </div>
        <div className="flex gap-2">
          {editing && (
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setName('');
              }}
              className="flex-1 py-2 text-xs font-medium rounded-lg border border-[#DDD1BC] hover:bg-[#EAE0CE]"
            >
              Batal
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="flex-1 py-2 text-xs font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : editing ? 'Perbarui' : 'Tambah'}
          </button>
        </div>
      </form>

      <div className="lg:col-span-8 rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#DDD1BC] bg-[#F3EBDD]/70 text-xs text-[#5A5C50]">
            <tr>
              <th className="px-6 py-3 font-medium">Urutan</th>
              <th className="px-4 py-3 font-medium">Nama Kategori</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-6 py-3 font-medium text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EAE0CE]">
            {categories.map((cat) => (
              <tr key={cat.id}>
                <td className="px-6 py-3 font-mono text-xs text-[#5A5C50] tabular-nums">
                  {cat.sortOrder}
                </td>
                <td className="px-4 py-3 font-medium text-[#292A24]">{cat.name}</td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() =>
                      saveCategory(
                        { name: cat.name, sortOrder: cat.sortOrder, isActive: !cat.isActive },
                        cat.id,
                      )
                    }
                    className={`px-2.5 py-1 text-xs font-medium rounded-md border ${
                      cat.isActive
                        ? 'border-[#234D35]/30 bg-[#E5ECE5] text-[#234D35]'
                        : 'border-[#DDD1BC] bg-[#EAE0CE] text-[#5A5C50]'
                    }`}
                  >
                    {cat.isActive ? 'Aktif' : 'Disembunyikan'}
                  </button>
                </td>
                <td className="px-6 py-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(cat);
                      setName(cat.name);
                      setSortOrder(String(cat.sortOrder));
                    }}
                    className="p-2 text-[#5A5C50] hover:text-[#292A24]"
                    aria-label={`Edit ${cat.name}`}
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCategory(cat.id)}
                    className="p-2 text-[#5A5C50] hover:text-[#9B2C2C]"
                    aria-label={`Hapus ${cat.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*                                   TABLES                                   */
/* -------------------------------------------------------------------------- */

export const TablesView: React.FC<{ tables: DiningTable[] }> = ({ tables }) => {
  const [number, setNumber] = useState('');
  const [label, setLabel] = useState('');
  const [area, setArea] = useState('Saung Utama');
  const [capacity, setCapacity] = useState('4');
  const [editing, setEditing] = useState<DiningTable | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!number.trim()) return;
    setSaving(true);
    try {
      await saveTable(
        {
          number,
          label: label.trim() || `Meja ${number.trim().padStart(2, '0')}`,
          area: area.trim() || 'Saung Utama',
          capacity: Number(capacity) || 4,
          isActive: editing ? editing.isActive : true,
        },
        editing?.id,
      );
      setNumber('');
      setLabel('');
      setCapacity('4');
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form onSubmit={handleSubmit} className="lg:col-span-4 rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] p-6 space-y-4 self-start">
        <h3 className="font-display text-lg font-semibold text-[#183B2B]">
          {editing ? 'Edit Meja' : 'Tambah Meja'}
        </h3>
        <div>
          <label className="block text-xs font-medium mb-1.5">Nomor Meja *</label>
          <input
            type="text"
            required
            maxLength={12}
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            placeholder="Contoh: 17"
            className="w-full rounded-lg border border-[#DDD1BC] px-3.5 py-2 font-mono text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1.5">Label Tampilan</label>
          <input
            type="text"
            maxLength={60}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Contoh: Meja 17"
            className="w-full rounded-lg border border-[#DDD1BC] px-3.5 py-2 text-sm"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1.5">Area</label>
            <input
              type="text"
              maxLength={80}
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className="w-full rounded-lg border border-[#DDD1BC] px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">Kapasitas</label>
            <input
              type="number"
              min={1}
              max={50}
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              className="w-full rounded-lg border border-[#DDD1BC] px-3.5 py-2 font-mono text-sm tabular-nums"
            />
          </div>
        </div>
        <div className="flex gap-2">
          {editing && (
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setNumber('');
                setLabel('');
              }}
              className="flex-1 py-2 text-xs font-medium rounded-lg border border-[#DDD1BC] hover:bg-[#EAE0CE]"
            >
              Batal
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="flex-1 py-2 text-xs font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : editing ? 'Perbarui' : 'Tambah Meja'}
          </button>
        </div>
      </form>

      <div className="lg:col-span-8 rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#DDD1BC] bg-[#F3EBDD]/70 text-xs text-[#5A5C50]">
              <tr>
                <th className="px-6 py-3 font-medium">Meja</th>
                <th className="px-4 py-3 font-medium">Area</th>
                <th className="px-4 py-3 font-medium text-right">Kapasitas</th>
                <th className="px-4 py-3 font-medium">Status QR</th>
                <th className="px-6 py-3 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE0CE]">
              {tables.map((t) => (
                <tr key={t.id}>
                  <td className="px-6 py-3 font-medium text-[#292A24] whitespace-nowrap">
                    {t.label}{' '}
                    <span className="font-mono text-xs text-[#5A5C50]">(#{t.number})</span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#5A5C50] whitespace-nowrap">{t.area}</td>
                  <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                    {t.capacity} kursi
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleTableActive(t.id, !t.isActive)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md border ${
                        t.isActive
                          ? 'border-[#234D35]/30 bg-[#E5ECE5] text-[#234D35]'
                          : 'border-[#DDD1BC] bg-[#EAE0CE] text-[#5A5C50]'
                      }`}
                    >
                      {t.isActive ? 'Aktif' : 'Nonaktif'}
                    </button>
                  </td>
                  <td className="px-6 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(t);
                        setNumber(t.number);
                        setLabel(t.label);
                        setArea(t.area);
                        setCapacity(String(t.capacity));
                      }}
                      className="p-2 text-[#5A5C50] hover:text-[#292A24]"
                      aria-label={`Edit ${t.label}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTable(t.id)}
                      className="p-2 text-[#5A5C50] hover:text-[#9B2C2C]"
                      aria-label={`Hapus ${t.label}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*                                  GALLERY                                   */
/* -------------------------------------------------------------------------- */

export const GalleryView: React.FC<{ galleryItems: GalleryItem[] }> = ({ galleryItems }) => {
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [editing, setEditing] = useState<GalleryItem | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !imageUrl.trim()) return;
    setSaving(true);
    try {
      await saveGalleryItem(
        {
          title,
          caption,
          imageUrl,
          sortOrder: editing ? editing.sortOrder : galleryItems.length + 1,
          isActive: editing ? editing.isActive : true,
        },
        editing?.id,
      );
      setTitle('');
      setCaption('');
      setImageUrl('');
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] p-6 space-y-4">
        <h3 className="font-display text-lg font-semibold text-[#183B2B]">
          {editing ? 'Edit Foto Galeri' : 'Tambah Foto Galeri'}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input
            type="text"
            required
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul foto *"
            className="rounded-lg border border-[#DDD1BC] px-3.5 py-2 text-sm"
          />
          <input
            type="text"
            maxLength={300}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Keterangan singkat (opsional)"
            className="rounded-lg border border-[#DDD1BC] px-3.5 py-2 text-sm"
          />
          <input
            type="text"
            required
            maxLength={500}
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="URL foto (https://...) *"
            className="rounded-lg border border-[#DDD1BC] px-3.5 py-2 text-sm"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {PRESET_IMAGE_OPTIONS.map((opt) => (
              <button
                key={opt.url}
                type="button"
                onClick={() => setImageUrl(opt.url)}
                className="px-2.5 py-1 text-[11px] rounded-md border border-[#DDD1BC] text-[#5A5C50] hover:bg-[#EAE0CE]"
              >
                {opt.label}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            {editing && (
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setTitle('');
                  setCaption('');
                  setImageUrl('');
                }}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-[#DDD1BC] hover:bg-[#EAE0CE]"
              >
                Batal
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-[#234D35] text-[#FFFDF6] hover:bg-[#183B2B] disabled:opacity-50"
            >
              {saving ? 'Menyimpan...' : editing ? 'Perbarui Foto' : 'Simpan Foto'}
            </button>
          </div>
        </div>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-5">
        {galleryItems.map((item) => (
          <article key={item.id} className="rounded-2xl border border-[#DDD1BC] bg-[#FFFDF6] overflow-hidden">
            <div className="aspect-[4/3] bg-[#EAE0CE]">
              <SafeImage src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
            </div>
            <div className="p-4">
              <p className="font-display text-base font-semibold text-[#292A24] truncate">
                {item.title}
              </p>
              <p className="mt-0.5 text-xs text-[#5A5C50] line-clamp-2 min-h-[2rem]">
                {item.caption || 'Tanpa keterangan'}
              </p>
              <div className="mt-3 pt-3 border-t border-[#EAE0CE] flex items-center justify-between">
                <button
                  type="button"
                  onClick={() =>
                    saveGalleryItem(
                      {
                        title: item.title,
                        caption: item.caption,
                        imageUrl: item.imageUrl,
                        sortOrder: item.sortOrder,
                        isActive: !item.isActive,
                      },
                      item.id,
                    )
                  }
                  className="text-xs font-medium text-[#234D35] hover:underline"
                >
                  {item.isActive ? 'Tampil di web' : 'Disembunyikan'}
                </button>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(item);
                      setTitle(item.title);
                      setCaption(item.caption);
                      setImageUrl(item.imageUrl);
                    }}
                    className="p-1.5 text-[#5A5C50] hover:text-[#292A24]"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteGalleryItem(item.id)}
                    className="p-1.5 text-[#5A5C50] hover:text-[#9B2C2C]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
