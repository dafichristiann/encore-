import React, { useEffect, useState, useCallback } from 'react';
import {
  ShieldCheck,
  Package,
  Ticket,
  Store as StoreIcon,
  ClipboardList,
  Layers,
  Plus,
  Pencil,
  Trash2,
  LogOut,
  RefreshCw,
  Megaphone,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import type {
  AdminDashboardData,
  CategoryGroup,
  Product,
  PromoBanner,
  Store,
  Voucher,
} from '../types/api';
import { formatRupiah } from '../data/kopiKenanganData';
import { apiClient } from '../services/apiClient';

interface Props {
  onRefreshStorefront: () => Promise<void> | void;
  isBackendOnline: boolean;
}

type AdminSection = 'overview' | 'orders' | 'products' | 'categories' | 'vouchers' | 'store';

const PRODUCT_IMAGE_CHOICES = [
  '/assets/products/bluebericano.jpg',
  '/assets/products/strawbericano.jpg',
  '/assets/products/cheesecake-latte.jpg',
  '/assets/products/mocha-caramel.jpg',
  '/assets/products/encore-signature-aren.jpg',
  '/assets/products/kopi-klasik.jpg',
  '/assets/products/dua-shot-shaken.jpg',
  '/assets/products/oatside-encore-aren.jpg',
  '/assets/products/hazelnut-latte.jpg',
  '/assets/products/salted-caramel-latte.jpg',
  '/assets/products/matcha-espresso.jpg',
  '/assets/products/milk-tea-boba.jpg',
  '/assets/products/pure-matcha-latte.jpg',
  '/assets/products/belgian-dark-chocolate.jpg',
  '/assets/products/thai-tea-boba.jpg',
  '/assets/products/caramel-frappe.jpg',
  '/assets/products/mocha-chip-frappe.jpg',
  '/assets/products/cheesecake-frappe.jpg',
  '/assets/products/matcha-frappe.jpg',
  '/assets/products/combo-duo-encore.jpg',
  '/assets/products/combo-berry-duo.jpg',
  '/assets/products/combo-ngopi-roti.jpg',
  '/assets/products/roti-gula-aren.jpg',
  '/assets/products/roti-cokelat-keju.jpg',
  '/assets/products/butter-croissant.jpg',
  '/assets/products/tumbler-matte-black.jpg',
  '/assets/products/tumbler-red.jpg',
  '/assets/products/tumbler-mini-espresso.jpg',
];

const STATUS_LABELS: Record<string, string> = {
  ORDER_WAITING_PAYMENT: 'Menunggu QRIS',
  ORDER_PREPARING: 'Sedang Dibuat',
  ORDER_READY: 'Siap Diambil',
  ORDER_COMPLETED: 'Selesai',
  ORDER_CANCELLED: 'Dibatalkan',
};

export const AdminDashboard: React.FC<Props> = ({ onRefreshStorefront, isBackendOnline }) => {
  const [token, setToken] = useState<string>(() => localStorage.getItem('kk_admin_token') || '');
  const [email, setEmail] = useState('admin@encorecoffee.id');
  const [password, setPassword] = useState('admin123');
  const [authError, setAuthError] = useState('');
  const [loading, setLoading] = useState(false);

  const [section, setSection] = useState<AdminSection>('overview');
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Forms state
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [editingCategory, setEditingCategory] = useState<Partial<CategoryGroup> | null>(null);
  const [editingVoucher, setEditingVoucher] = useState<Partial<Voucher> | null>(null);
  const [editingPromo, setEditingPromo] = useState<Partial<PromoBanner> | null>(null);
  const [storeForm, setStoreForm] = useState<Store | null>(null);
  const [settingsForm, setSettingsForm] = useState<Record<string, string>>({});

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  };

  const loadDashboard = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await apiClient.adminDashboard(token);
      setData(res);
      setStoreForm(res.store);
      setSettingsForm(res.settings || {});
    } catch (err) {
      const msg = (err as Error).message;
      if (msg.toLowerCase().includes('unauthorized') || msg.toLowerCase().includes('token')) {
        localStorage.removeItem('kk_admin_token');
        setToken('');
      }
      showToast('err', msg);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token && isBackendOnline) {
      loadDashboard();
    }
  }, [token, isBackendOnline, loadDashboard]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setLoading(true);
    try {
      const res = await apiClient.adminLogin(email, password);
      localStorage.setItem('kk_admin_token', res.token);
      setToken(res.token);
    } catch (err) {
      setAuthError((err as Error).message || 'Gagal login admin');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('kk_admin_token');
    setToken('');
    setData(null);
  };

  const syncAll = async (msg: string) => {
    await loadDashboard();
    await onRefreshStorefront();
    showToast('ok', msg);
  };

  if (!isBackendOnline) {
    return (
      <div className="rounded-3xl bg-[var(--kk-card-bg)] border border-[var(--kk-border)] p-8 text-center space-y-3">
        <AlertCircle className="w-10 h-10 mx-auto" style={{ color: 'var(--kk-red)' }} />
        <h2 className="text-lg font-bold text-[var(--kk-text)]">Backend Golang & PostgreSQL Belum Terhubung</h2>
        <p className="text-xs text-[var(--kk-muted)] max-w-md mx-auto leading-relaxed">
          Panel Admin memerlukan koneksi ke server Golang (`http://localhost:8080`) dan database PostgreSQL.
          Pastikan `.env` di `kopi-kenangan-backend` terisi dan jalankan `go run ./cmd/server`.
        </p>
      </div>
    );
  }

  if (!token) {
    return (
      <div
        className="max-w-md mx-auto my-6 rounded-3xl border border-[var(--kk-border)] p-6 md:p-8 shadow-sm"
        style={{ backgroundColor: 'var(--kk-card-bg)', color: 'var(--kk-text)' }}
      >
        <div className="flex items-center gap-3 mb-5">
          <div
            className="w-11 h-11 rounded-2xl flex items-center justify-center"
            style={{ backgroundColor: 'var(--kk-red)', color: 'var(--kk-on-red)' }}
          >
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold" style={{ color: 'var(--kk-text)' }}>
              Admin Encore Coffee
            </h1>
            <p className="text-xs" style={{ color: 'var(--kk-muted)' }}>
              Kelola Menu, Pesanan QRIS, Voucher & Outlet Ruko Fünf
            </p>
          </div>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold mb-1" style={{ color: 'var(--kk-text)' }}>
              Email Admin
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--kk-border)] text-sm focus:outline-none focus:border-[var(--kk-red)]"
              style={{ backgroundColor: 'var(--kk-card-bg)', color: 'var(--kk-text)' }}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1" style={{ color: 'var(--kk-text)' }}>
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--kk-border)] text-sm focus:outline-none focus:border-[var(--kk-red)]"
              style={{ backgroundColor: 'var(--kk-card-bg)', color: 'var(--kk-text)' }}
              required
            />
          </div>
          {authError && (
            <div
              className="text-xs font-semibold px-3 py-2 rounded-xl border"
              style={{
                backgroundColor: 'var(--kk-red-soft)',
                color: 'var(--kk-red)',
                borderColor: 'var(--kk-red)',
              }}
            >
              {authError}
            </div>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl font-bold text-sm transition-opacity disabled:opacity-60"
            style={{ backgroundColor: 'var(--kk-red)', color: 'var(--kk-on-red)' }}
          >
            {loading ? 'Masuk...' : 'Masuk ke Panel Admin'}
          </button>
          <p className="text-[11px] text-center" style={{ color: 'var(--kk-muted)' }}>
            Default akun: <code>admin@encorecoffee.id</code> / <code>admin123</code>
          </p>
        </form>
      </div>
    );
  }

  const tabs: { id: AdminSection; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Ringkasan', icon: <ShieldCheck className="w-4 h-4" /> },
    { id: 'orders', label: 'Pesanan', icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'products', label: 'Menu & Merch', icon: <Package className="w-4 h-4" /> },
    { id: 'categories', label: 'Kategori', icon: <Layers className="w-4 h-4" /> },
    { id: 'vouchers', label: 'Voucher & Promo', icon: <Ticket className="w-4 h-4" /> },
    { id: 'store', label: 'Outlet & QRIS', icon: <StoreIcon className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-5">
      {/* Top Admin Bar */}
      <div
        className="rounded-3xl border border-[var(--kk-border)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        style={{ backgroundColor: 'var(--kk-card-bg)', color: 'var(--kk-text)' }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--kk-red)', color: 'var(--kk-on-red)' }}
          >
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold" style={{ color: 'var(--kk-text)' }}>
              Panel Admin — Ruko Fünf
            </h1>
            <p className="text-xs" style={{ color: 'var(--kk-muted)' }}>
              Terhubung ke Backend Golang & Database PostgreSQL
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={loadDashboard}
            className="px-3.5 py-2 rounded-xl border border-[var(--kk-border)] text-xs font-bold inline-flex items-center gap-1.5"
            style={{ backgroundColor: 'var(--kk-surface)', color: 'var(--kk-text)' }}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button
            onClick={handleLogout}
            className="px-3.5 py-2 rounded-xl border border-[var(--kk-border)] text-xs font-bold inline-flex items-center gap-1.5"
            style={{ color: 'var(--kk-muted)' }}
          >
            <LogOut className="w-3.5 h-3.5" /> Keluar
          </button>
        </div>
      </div>

      {/* Toast Feedback */}
      {toast && (
        <div
          className="px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-2 border"
          style={
            toast.type === 'ok'
              ? {
                  backgroundColor: 'var(--kk-mint-bg)',
                  color: 'var(--kk-mint-text)',
                  borderColor: 'var(--kk-mint-text)',
                }
              : {
                  backgroundColor: 'var(--kk-red-soft)',
                  color: 'var(--kk-red)',
                  borderColor: 'var(--kk-red)',
                }
          }
        >
          {toast.type === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {toast.text}
        </div>
      )}

      {/* Admin Sub-Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {tabs.map((t) => {
          const active = section === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setSection(t.id)}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap inline-flex items-center gap-2 border transition-all ${
                active ? 'border-transparent shadow-xs' : 'border-[var(--kk-border)]'
              }`}
              style={
                active
                  ? { backgroundColor: 'var(--kk-red)', color: 'var(--kk-on-red)' }
                  : { backgroundColor: 'var(--kk-card-bg)', color: 'var(--kk-muted)' }
              }
            >
              {t.icon} {t.label}
            </button>
          );
        })}
      </div>

      {/* OVERVIEW */}
      {section === 'overview' && data && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Pendapatan', value: formatRupiah(data.stats.total_revenue), accent: true },
            { label: 'Total Pesanan', value: String(data.stats.total_orders) },
            { label: 'Menunggu QRIS', value: String(data.stats.waiting_payment) },
            { label: 'Sedang Dibuat / Siap', value: `${data.stats.preparing_orders} / ${data.stats.ready_orders}` },
            { label: 'Produk Aktif', value: String(data.stats.active_products) },
            { label: 'Produk Habis (Sold Out)', value: String(data.stats.sold_out_products) },
            { label: 'Voucher Aktif', value: String(data.stats.active_vouchers) },
            { label: 'Status Outlet', value: data.store.is_open ? 'BUKA' : 'TUTUP' },
          ].map((card) => (
            <div key={card.label} className="rounded-2xl bg-[var(--kk-card-bg)] border border-[var(--kk-border)] p-4">
              <div className="text-xs text-[var(--kk-muted)]">{card.label}</div>
              <div
                className="text-xl font-bold mt-1"
                style={card.accent ? { color: 'var(--kk-red)' } : { color: 'var(--kk-text)' }}
              >
                {card.value}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ORDERS */}
      {section === 'orders' && data && (
        <div className="space-y-3">
          {data.orders.length === 0 ? (
            <div className="rounded-2xl bg-[var(--kk-card-bg)] border border-[var(--kk-border)] p-8 text-center text-sm text-[var(--kk-muted)]">
              Belum ada pesanan masuk.
            </div>
          ) : (
            data.orders.map((ord) => (
              <div key={ord.id} className="rounded-2xl bg-[var(--kk-card-bg)] border border-[var(--kk-border)] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-sm text-[var(--kk-text)]">{ord.receipt_number}</span>
                    <span className="text-xs text-[var(--kk-muted)] ml-2">
                      · {ord.customer_name || 'Pelanggan'} · {ord.mode === 'dine_in' ? 'DINE IN' : 'PICKUP'} · Kode {ord.pickup_code}
                    </span>
                  </div>
                  <span
                    className="text-xs font-bold px-2.5 py-1 rounded-full"
                    style={{ backgroundColor: 'var(--kk-red-soft)', color: 'var(--kk-red)' }}
                  >
                    {STATUS_LABELS[ord.status] || ord.status}
                  </span>
                </div>

                {ord.order_items && ord.order_items.length > 0 && (
                  <div className="text-xs text-[var(--kk-muted)] bg-[var(--kk-surface)] rounded-xl p-3 space-y-1">
                    {ord.order_items.map((it) => (
                      <div key={it.id} className="flex justify-between">
                        <span>
                          {it.quantity}x <strong>{it.product_name}</strong> ({it.subtitle})
                        </span>
                        <span>{formatRupiah(it.unit_price * it.quantity)}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="text-xs">
                    <span className="text-[var(--kk-muted)]">Total QRIS: </span>
                    <strong className="text-sm text-[var(--kk-text)]">{formatRupiah(ord.grand_total)}</strong>
                    {ord.voucher_code && (
                      <span className="ml-2 font-semibold" style={{ color: 'var(--kk-mint-text)' }}>
                        (Voucher: {ord.voucher_code})
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { status: 'ORDER_PREPARING', label: 'Konfirmasi & Buat' },
                      { status: 'ORDER_READY', label: 'Siap Diambil' },
                      { status: 'ORDER_COMPLETED', label: 'Selesai' },
                      { status: 'ORDER_CANCELLED', label: 'Batalkan' },
                    ].map((btn) => (
                      <button
                        key={btn.status}
                        disabled={ord.status === btn.status}
                        onClick={async () => {
                          try {
                            await apiClient.adminUpdateOrderStatus(token, ord.id, btn.status);
                            await syncAll(`Status pesanan ${ord.pickup_code} diubah ke ${STATUS_LABELS[btn.status]}`);
                          } catch (err) {
                            showToast('err', (err as Error).message);
                          }
                        }}
                        className="px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors disabled:opacity-40"
                        style={
                          btn.status === 'ORDER_CANCELLED'
                            ? {
                                borderColor: 'var(--kk-red)',
                                color: 'var(--kk-red)',
                                backgroundColor: 'var(--kk-red-soft)',
                              }
                            : {
                                borderColor: 'var(--kk-border)',
                                backgroundColor: 'var(--kk-surface)',
                                color: 'var(--kk-text)',
                              }
                        }
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* PRODUCTS */}
      {section === 'products' && data && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-base text-[var(--kk-text)]">Daftar Produk & Merchandise ({data.products.length})</h2>
            <button
              onClick={() =>
                setEditingProduct({
                  category_id: data.categories[0]?.group_id ?? 1,
                  bundle_code: '',
                  type: 'Drink',
                  name: '',
                  description: '',
                  price: 20000,
                  price_discount: null,
                  badge: null,
                  image: PRODUCT_IMAGE_CHOICES[0],
                  is_sold_out: false,
                  is_active: true,
                  sort_order: data.products.length + 1,
                })
              }
              className="px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
              style={{ backgroundColor: 'var(--kk-red)', color: 'var(--kk-on-red)' }}
            >
              <Plus className="w-4 h-4" /> Tambah Produk
            </button>
          </div>

          {editingProduct && (
            <div className="rounded-2xl bg-[var(--kk-card-bg)] border-2 border-[#A67C52] p-5 space-y-3">
              <h3 className="font-bold text-sm text-[var(--kk-text)]">
                {editingProduct.id ? `Edit Produk: ${editingProduct.name}` : 'Tambah Produk Baru'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="font-bold block mb-1">Nama Produk</label>
                  <input
                    value={editingProduct.name || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                    className="w-full px-3 py-2 border border-[var(--kk-border)] rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Kode Unik (Bundle Code)</label>
                  <input
                    value={editingProduct.bundle_code || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, bundle_code: e.target.value.toUpperCase() })}
                    placeholder="CTH: KKM_NEW"
                    className="w-full px-3 py-2 border border-[var(--kk-border)] rounded-xl uppercase"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Kategori</label>
                  <select
                    value={editingProduct.category_id}
                    onChange={(e) => setEditingProduct({ ...editingProduct, category_id: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-[var(--kk-border)] rounded-xl bg-[var(--kk-card-bg)]"
                  >
                    {data.categories.map((c) => (
                      <option key={c.group_id} value={c.group_id}>
                        {c.group_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold block mb-1">Tipe</label>
                  <select
                    value={editingProduct.type || 'Drink'}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, type: e.target.value as Product['type'] })
                    }
                    className="w-full px-3 py-2 border border-[var(--kk-border)] rounded-xl bg-[var(--kk-card-bg)]"
                  >
                    <option value="Drink">Drink</option>
                    <option value="Food">Food</option>
                    <option value="Merch">Merch</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold block mb-1">Harga (Rp)</label>
                  <input
                    type="number"
                    value={editingProduct.price ?? 0}
                    onChange={(e) => setEditingProduct({ ...editingProduct, price: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-[var(--kk-border)] rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Badge</label>
                  <select
                    value={editingProduct.badge || ''}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        badge: (e.target.value || null) as Product['badge'],
                      })
                    }
                    className="w-full px-3 py-2 border border-[var(--kk-border)] rounded-xl bg-[var(--kk-card-bg)]"
                  >
                    <option value="">Tanpa Badge</option>
                    <option value="New">New</option>
                    <option value="Best Seller">Best Seller</option>
                    <option value="Promo">Promo</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="font-bold block mb-1">Foto Produk</label>
                  <select
                    value={editingProduct.image || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, image: e.target.value })}
                    className="w-full px-3 py-2 border border-[var(--kk-border)] rounded-xl bg-[var(--kk-card-bg)]"
                  >
                    {PRODUCT_IMAGE_CHOICES.map((img) => (
                      <option key={img} value={img}>
                        {img}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-4 pt-4">
                  <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(editingProduct.is_sold_out)}
                      onChange={(e) => setEditingProduct({ ...editingProduct, is_sold_out: e.target.checked })}
                    />
                    Sold Out
                  </label>
                  <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingProduct.is_active !== false}
                      onChange={(e) => setEditingProduct({ ...editingProduct, is_active: e.target.checked })}
                    />
                    Aktif
                  </label>
                </div>
                <div className="sm:col-span-3">
                  <label className="font-bold block mb-1">Deskripsi</label>
                  <input
                    value={editingProduct.description || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                    className="w-full px-3 py-2 border border-[var(--kk-border)] rounded-xl"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2 rounded-xl border border-[var(--kk-border)] text-xs font-bold"
                >
                  Batal
                </button>
                <button
                  onClick={async () => {
                    try {
                      const payload = {
                        category_id: editingProduct.category_id,
                        bundle_code: editingProduct.bundle_code,
                        type: editingProduct.type || 'Drink',
                        name: editingProduct.name,
                        description: editingProduct.description || '',
                        price: editingProduct.price ?? 0,
                        price_discount: editingProduct.price_discount ?? null,
                        badge: editingProduct.badge ?? null,
                        image: editingProduct.image || '/assets/products/encore-signature-aren.jpg',
                        is_sold_out: Boolean(editingProduct.is_sold_out),
                        is_active: editingProduct.is_active !== false,
                        sort_order: editingProduct.sort_order ?? 1,
                      };
                      if (editingProduct.id) {
                        await apiClient.adminUpdateProduct(token, editingProduct.id, payload);
                      } else {
                        await apiClient.adminCreateProduct(token, payload);
                      }
                      setEditingProduct(null);
                      await syncAll('Produk berhasil disimpan ke PostgreSQL');
                    } catch (err) {
                      showToast('err', (err as Error).message);
                    }
                  }}
                  className="px-5 py-2 rounded-xl text-xs font-bold"
                  style={{ backgroundColor: 'var(--kk-red)', color: 'var(--kk-on-red)' }}
                >
                  Simpan Produk
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.products.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl bg-[var(--kk-card-bg)] border border-[var(--kk-border)] p-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={p.image || '/assets/products/encore-signature-aren.jpg'}
                    alt={p.name}
                    className="w-14 h-14 object-contain rounded-xl bg-[var(--kk-surface)] border border-[var(--kk-border)] shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-[var(--kk-text)] truncate">{p.name}</div>
                    <div className="text-xs text-[var(--kk-muted)]">
                      {p.category} · {formatRupiah(p.price)} {p.is_sold_out ? '· SOLD OUT' : ''}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => setEditingProduct(p)}
                    className="p-2 rounded-xl border border-[var(--kk-border)] hover:border-[#A67C52] text-[var(--kk-text)]"
                    title="Edit"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={async () => {
                      try {
                        await apiClient.adminDeleteProduct(token, p.id);
                        await syncAll(`Produk ${p.name} dihapus`);
                      } catch (err) {
                        showToast('err', (err as Error).message);
                      }
                    }}
                    className="p-2 rounded-xl border border-[var(--kk-red)] text-[var(--kk-red)] hover:bg-[var(--kk-red-soft)] hover:bg-red-50"
                    title="Hapus"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CATEGORIES */}
      {section === 'categories' && data && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-base text-[var(--kk-text)]">Kategori Menu</h2>
            <button
              onClick={() =>
                setEditingCategory({
                  group_code: '',
                  group_name: '',
                  sort_order: data.categories.length + 1,
                  is_active: true,
                })
              }
              className="px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
              style={{ backgroundColor: 'var(--kk-red)', color: 'var(--kk-on-red)' }}
            >
              <Plus className="w-4 h-4" /> Tambah Kategori
            </button>
          </div>

          {editingCategory && (
            <div className="rounded-2xl bg-[var(--kk-card-bg)] border-2 border-[#A67C52] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <input
                placeholder="Kode (cth: tea)"
                value={editingCategory.group_code || ''}
                onChange={(e) => setEditingCategory({ ...editingCategory, group_code: e.target.value })}
                className="px-3 py-2 border border-[var(--kk-border)] rounded-xl"
              />
              <input
                placeholder="Nama Kategori"
                value={editingCategory.group_name || ''}
                onChange={(e) => setEditingCategory({ ...editingCategory, group_name: e.target.value })}
                className="px-3 py-2 border border-[var(--kk-border)] rounded-xl"
              />
              <div className="flex gap-2">
                <button
                  onClick={async () => {
                    try {
                      await apiClient.adminUpsertCategory(token, {
                        id: editingCategory.group_id || 0,
                        code: editingCategory.group_code,
                        name: editingCategory.group_name,
                        sort_order: editingCategory.sort_order ?? 1,
                        is_active: editingCategory.is_active !== false,
                      });
                      setEditingCategory(null);
                      await syncAll('Kategori disimpan');
                    } catch (err) {
                      showToast('err', (err as Error).message);
                    }
                  }}
                  className="px-4 py-2 rounded-xl text-white font-bold"
                  style={{ backgroundColor: 'var(--kk-red)' }}
                >
                  Simpan
                </button>
                <button
                  onClick={() => setEditingCategory(null)}
                  className="px-3 py-2 rounded-xl border border-[var(--kk-border)] font-bold"
                >
                  Batal
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.categories.map((c) => (
              <div
                key={c.group_id}
                className="rounded-2xl bg-[var(--kk-card-bg)] border border-[var(--kk-border)] p-4 flex items-center justify-between"
              >
                <div>
                  <div className="font-bold text-sm text-[var(--kk-text)]">{c.group_name}</div>
                  <div className="text-xs text-[var(--kk-muted)]">Kode: {c.group_code}</div>
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setEditingCategory(c)}
                    className="p-2 rounded-xl border border-[var(--kk-border)]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={async () => {
                      try {
                        await apiClient.adminDeleteCategory(token, c.group_id);
                        await syncAll('Kategori dihapus');
                      } catch (err) {
                        showToast('err', (err as Error).message);
                      }
                    }}
                    className="p-2 rounded-xl border border-[var(--kk-red)] text-[var(--kk-red)] hover:bg-[var(--kk-red-soft)]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VOUCHERS & PROMOS */}
      {section === 'vouchers' && data && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Vouchers */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <h2 className="font-bold text-base text-[var(--kk-text)] flex items-center gap-2">
                <Ticket className="w-4 h-4" style={{ color: 'var(--kk-red)' }} /> Voucher Diskon
              </h2>
              <button
                onClick={() =>
                  setEditingVoucher({
                    code: '',
                    title: '',
                    description: '',
                    discountAmount: 10000,
                    minSpend: 20000,
                    validUntil: '31 Des 2026',
                    usage_limit: 500,
                    is_active: true,
                  })
                }
                className="px-3.5 py-2 rounded-xl text-white text-xs font-bold inline-flex items-center gap-1"
                style={{ backgroundColor: 'var(--kk-red)' }}
              >
                <Plus className="w-3.5 h-3.5" /> Tambah Voucher
              </button>
            </div>

            {editingVoucher && (
              <div className="rounded-2xl bg-[var(--kk-card-bg)] border-2 border-[#A67C52] p-4 space-y-2.5 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    placeholder="Kode (cth: KOPI20)"
                    value={editingVoucher.code || ''}
                    onChange={(e) => setEditingVoucher({ ...editingVoucher, code: e.target.value.toUpperCase() })}
                    className="px-3 py-2 border border-[var(--kk-border)] rounded-xl uppercase"
                  />
                  <input
                    placeholder="Judul Voucher"
                    value={editingVoucher.title || ''}
                    onChange={(e) => setEditingVoucher({ ...editingVoucher, title: e.target.value })}
                    className="px-3 py-2 border border-[var(--kk-border)] rounded-xl"
                  />
                  <input
                    type="number"
                    placeholder="Nominal Diskon"
                    value={editingVoucher.discountAmount ?? 0}
                    onChange={(e) =>
                      setEditingVoucher({ ...editingVoucher, discountAmount: Number(e.target.value) })
                    }
                    className="px-3 py-2 border border-[var(--kk-border)] rounded-xl"
                  />
                  <input
                    type="number"
                    placeholder="Minimal Belanja"
                    value={editingVoucher.minSpend ?? 0}
                    onChange={(e) => setEditingVoucher({ ...editingVoucher, minSpend: Number(e.target.value) })}
                    className="px-3 py-2 border border-[var(--kk-border)] rounded-xl"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setEditingVoucher(null)}
                    className="px-3 py-1.5 rounded-xl border border-[var(--kk-border)] font-bold"
                  >
                    Batal
                  </button>
                  <button
                    onClick={async () => {
                      try {
                        await apiClient.adminUpsertVoucher(token, {
                          id: Number(editingVoucher.id) || 0,
                          code: editingVoucher.code,
                          title: editingVoucher.title,
                          description: editingVoucher.description || editingVoucher.title,
                          discountAmount: editingVoucher.discountAmount,
                          minSpend: editingVoucher.minSpend,
                          validUntil: editingVoucher.validUntil || '31 Des 2026',
                          usage_limit: editingVoucher.usage_limit || 500,
                          is_active: editingVoucher.is_active !== false,
                        });
                        setEditingVoucher(null);
                        await syncAll('Voucher berhasil disimpan');
                      } catch (err) {
                        showToast('err', (err as Error).message);
                      }
                    }}
                    className="px-4 py-1.5 rounded-xl text-white font-bold"
                    style={{ backgroundColor: 'var(--kk-red)' }}
                  >
                    Simpan
                  </button>
                </div>
              </div>
            )}

            {data.vouchers.map((v) => (
              <div
                key={v.id}
                className="rounded-2xl bg-[var(--kk-card-bg)] border border-[var(--kk-border)] p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="font-bold text-sm text-[var(--kk-text)]">
                    {v.code} · <span style={{ color: 'var(--kk-red)' }}>-{formatRupiah(v.discountAmount)}</span>
                  </div>
                  <div className="text-xs text-[var(--kk-muted)]">
                    {v.title} · Min. {formatRupiah(v.minSpend)} · Terpakai {v.used_count ?? 0}/{v.usage_limit ?? 1000}
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setEditingVoucher(v)}
                    className="p-2 rounded-xl border border-[var(--kk-border)]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={async () => {
                      try {
                        await apiClient.adminDeleteVoucher(token, v.id);
                        await syncAll(`Voucher ${v.code} dihapus`);
                      } catch (err) {
                        showToast('err', (err as Error).message);
                      }
                    }}
                    className="p-2 rounded-xl border border-[var(--kk-red)] text-[var(--kk-red)] hover:bg-[var(--kk-red-soft)]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Hero Promo Banners */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <h2 className="font-bold text-base text-[var(--kk-text)] flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-[#A67C52]" /> Banner Promo Beranda
              </h2>
              <button
                onClick={() =>
                  setEditingPromo({
                    tag: 'Promo Spesial',
                    title: '',
                    subtitle: '',
                    gradient_css: 'from-[#3B2314] via-[#5B2A86] to-[#D42C36]',
                    is_active: true,
                    sort_order: data.promos.length + 1,
                  })
                }
                className="px-3.5 py-2 rounded-xl text-white text-xs font-bold inline-flex items-center gap-1"
                style={{ backgroundColor: 'var(--kk-red)' }}
              >
                <Plus className="w-3.5 h-3.5" /> Tambah Banner
              </button>
            </div>

            {editingPromo && (
              <div className="rounded-2xl bg-[var(--kk-card-bg)] border-2 border-[#A67C52] p-4 space-y-2.5 text-xs">
                <input
                  placeholder="Tag (cth: Menu Baru!)"
                  value={editingPromo.tag || ''}
                  onChange={(e) => setEditingPromo({ ...editingPromo, tag: e.target.value })}
                  className="w-full px-3 py-2 border border-[var(--kk-border)] rounded-xl"
                />
                <input
                  placeholder="Judul Banner"
                  value={editingPromo.title || ''}
                  onChange={(e) => setEditingPromo({ ...editingPromo, title: e.target.value })}
                  className="w-full px-3 py-2 border border-[var(--kk-border)] rounded-xl"
                />
                <input
                  placeholder="Subjudul"
                  value={editingPromo.subtitle || ''}
                  onChange={(e) => setEditingPromo({ ...editingPromo, subtitle: e.target.value })}
                  className="w-full px-3 py-2 border border-[var(--kk-border)] rounded-xl"
                />
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setEditingPromo(null)}
                    className="px-3 py-1.5 rounded-xl border border-[var(--kk-border)] font-bold"
                  >
                    Batal
                  </button>
                  <button
                    onClick={async () => {
                      try {
                        await apiClient.adminUpsertPromo(token, {
                          id: editingPromo.id || 0,
                          tag: editingPromo.tag,
                          title: editingPromo.title,
                          subtitle: editingPromo.subtitle,
                          gradient_css: editingPromo.gradient_css,
                          is_active: editingPromo.is_active !== false,
                          sort_order: editingPromo.sort_order || 1,
                        });
                        setEditingPromo(null);
                        await syncAll('Banner promo disimpan');
                      } catch (err) {
                        showToast('err', (err as Error).message);
                      }
                    }}
                    className="px-4 py-1.5 rounded-xl text-white font-bold"
                    style={{ backgroundColor: 'var(--kk-red)' }}
                  >
                    Simpan
                  </button>
                </div>
              </div>
            )}

            {data.promos.map((pr) => (
              <div
                key={pr.id}
                className="rounded-2xl bg-[var(--kk-card-bg)] border border-[var(--kk-border)] p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-[11px] font-bold text-[#A67C52]">{pr.tag}</div>
                  <div className="font-bold text-sm text-[var(--kk-text)]">{pr.title}</div>
                  <div className="text-xs text-[var(--kk-muted)]">{pr.subtitle}</div>
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setEditingPromo(pr)}
                    className="p-2 rounded-xl border border-[var(--kk-border)]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={async () => {
                      try {
                        await apiClient.adminDeletePromo(token, pr.id);
                        await syncAll('Banner promo dihapus');
                      } catch (err) {
                        showToast('err', (err as Error).message);
                      }
                    }}
                    className="p-2 rounded-xl border border-[var(--kk-red)] text-[var(--kk-red)] hover:bg-[var(--kk-red-soft)]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* STORE & QRIS SETTINGS */}
      {section === 'store' && storeForm && (
        <div className="rounded-3xl bg-[var(--kk-card-bg)] border border-[var(--kk-border)] p-6 space-y-5">
          <h2 className="font-bold text-base text-[var(--kk-text)]">Pengaturan Outlet Ruko Fünf & Merchant QRIS</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="font-bold block mb-1">Nama Outlet</label>
              <input
                value={storeForm.name}
                onChange={(e) => setStoreForm({ ...storeForm, name: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-[var(--kk-border)] rounded-xl"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">Telepon Outlet</label>
              <input
                value={storeForm.phone}
                onChange={(e) => setStoreForm({ ...storeForm, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-[var(--kk-border)] rounded-xl"
              />
            </div>
            <div className="md:col-span-2">
              <label className="font-bold block mb-1">Alamat Lengkap</label>
              <input
                value={storeForm.address}
                onChange={(e) => setStoreForm({ ...storeForm, address: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-[var(--kk-border)] rounded-xl"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">Status Jam Operasional</label>
              <input
                value={storeForm.open_status}
                onChange={(e) => setStoreForm({ ...storeForm, open_status: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-[var(--kk-border)] rounded-xl"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">Estimasi Tunggu (Menit)</label>
              <input
                type="number"
                value={storeForm.waiting_time}
                onChange={(e) => setStoreForm({ ...storeForm, waiting_time: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 border border-[var(--kk-border)] rounded-xl"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">Nama Merchant QRIS</label>
              <input
                value={settingsForm.qris_merchant_name || ''}
                onChange={(e) => setSettingsForm({ ...settingsForm, qris_merchant_name: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-[var(--kk-border)] rounded-xl"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">NMID QRIS</label>
              <input
                value={settingsForm.qris_nmid || ''}
                onChange={(e) => setSettingsForm({ ...settingsForm, qris_nmid: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-[var(--kk-border)] rounded-xl"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={storeForm.is_open}
              onChange={(e) => setStoreForm({ ...storeForm, is_open: e.target.checked })}
            />
            Outlet Sedang Buka (Menerima Pesanan Dine In & Pickup)
          </label>

          <div className="pt-2">
            <button
              onClick={async () => {
                try {
                  await apiClient.adminUpdateStoreSettings(token, storeForm, settingsForm);
                  await syncAll('Pengaturan outlet & QRIS diperbarui');
                } catch (err) {
                  showToast('err', (err as Error).message);
                }
              }}
              className="px-6 py-2.5 rounded-xl text-xs font-bold"
              style={{ backgroundColor: 'var(--kk-red)', color: 'var(--kk-on-red)' }}
            >
              Simpan Perubahan
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
