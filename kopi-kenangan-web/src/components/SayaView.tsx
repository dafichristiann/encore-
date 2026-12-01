import React, { useState } from 'react';
import {
  Code2,
  Receipt,
  User,
  CheckCircle2,
  Clock,
  QrCode,
  Eye,
  ShieldCheck,
  LogIn,
  LogOut,
  Edit2,
  Phone,
  Mail,
  Calendar,
  Check,
  X,
} from 'lucide-react';
import type { ActiveOrder, UserProfile } from '../types/api';
import { formatRupiah } from '../data/kopiKenanganData';

interface Props {
  activeOrder: ActiveOrder | null;
  orderHistory: ActiveOrder[];
  onConfirmQrisPayment: () => void;
  onOpenColorVision: () => void;
  onOpenAdmin: () => void;
  onOpenAuth: (initialView?: 'login' | 'register' | 'forgot') => void;
  onLogout: () => void;
  onUpdateProfile: (name: string, phone: string) => Promise<void>;
  currentUser: UserProfile | null;
  isBackendOnline: boolean;
}

const REA_ENDPOINTS = [
  {
    group: 'Storefront API (Golang)',
    endpoints: [
      'GET /api/v1/bootstrap',
      'POST /api/v1/vouchers/validate',
      'POST /api/v1/orders',
      'POST /api/v1/orders/{id}/pay-qris',
    ],
  },
  {
    group: 'User Auth API (JWT + Postgres)',
    endpoints: [
      'POST /api/v1/auth/register',
      'POST /api/v1/auth/login',
      'POST /api/v1/auth/forgot-password',
      'POST /api/v1/auth/reset-password',
      'GET/PUT /api/v1/auth/me',
      'GET /api/v1/auth/my-orders',
    ],
  },
  {
    group: 'Admin API (JWT + Postgres)',
    endpoints: [
      'POST /api/v1/admin/login',
      'GET /api/v1/admin/dashboard',
      'POST/PUT/DELETE /api/v1/admin/products',
      'PATCH /api/v1/admin/orders/{id}/status',
    ],
  },
  {
    group: 'PostgreSQL Tables',
    endpoints: [
      'stores, categories, products',
      'users, orders, order_items',
      'vouchers, promos, site_settings',
      'admin_users',
    ],
  },
];

export const SayaView: React.FC<Props> = ({
  activeOrder,
  orderHistory,
  onConfirmQrisPayment,
  onOpenColorVision,
  onOpenAdmin,
  onOpenAuth,
  onLogout,
  onUpdateProfile,
  currentUser,
  isBackendOnline,
}) => {
  const [subTab, setSubTab] = useState<'orders' | 'rea'>('orders');
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileErr, setProfileErr] = useState('');

  const startEdit = () => {
    if (!currentUser) return;
    setEditName(currentUser.name);
    setEditPhone(currentUser.phone || '');
    setProfileErr('');
    setIsEditing(true);
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileErr('');
    setSavingProfile(true);
    try {
      await onUpdateProfile(editName.trim(), editPhone.trim());
      setIsEditing(false);
    } catch (err: unknown) {
      setProfileErr(err instanceof Error ? err.message : 'Gagal memperbarui profil');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Profile Card */}
      <div className="rounded-3xl bg-white border border-[var(--kk-border)] overflow-hidden">
        {/* Top gradient bar */}
        <div className="h-2" style={{ background: 'linear-gradient(90deg, #3B2314, #D42C36)' }} />

        <div className="p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          {currentUser ? (
            /* ── Logged In ── */
            <div className="flex items-start gap-4 min-w-0 flex-1">
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center shrink-0 text-xl font-bold text-white"
                style={{ backgroundColor: 'var(--kk-red)' }}
              >
                {currentUser.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                {isEditing ? (
                  <form onSubmit={saveEdit} className="space-y-2 max-w-xs">
                    {profileErr && <p className="text-xs text-red-600">{profileErr}</p>}
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      required
                      placeholder="Nama lengkap"
                      className="w-full px-3 py-1.5 rounded-xl border border-[#EAECEF] text-sm font-semibold"
                    />
                    <input
                      type="tel"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      placeholder="Nomor HP"
                      className="w-full px-3 py-1.5 rounded-xl border border-[#EAECEF] text-xs"
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={savingProfile}
                        className="px-3 py-1 rounded-lg text-xs font-bold text-white inline-flex items-center gap-1"
                        style={{ backgroundColor: 'var(--kk-red)' }}
                      >
                        <Check className="w-3.5 h-3.5" /> {savingProfile ? 'Menyimpan...' : 'Simpan'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsEditing(false)}
                        className="px-3 py-1 rounded-lg text-xs font-bold bg-[#F7F7F8] text-[#6E7179] inline-flex items-center gap-1"
                      >
                        <X className="w-3.5 h-3.5" /> Batal
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <h1 className="text-xl font-bold text-[#1D1D1F] truncate">{currentUser.name}</h1>
                      <button
                        onClick={startEdit}
                        aria-label="Edit profil"
                        title="Edit profil"
                        className="p-1 rounded-lg text-[#6E7179] hover:text-[#1D1D1F] hover:bg-[#F7F7F8]"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1">
                      <span className="flex items-center gap-1 text-xs text-[#6E7179]">
                        <Mail className="w-3 h-3" /> {currentUser.email}
                      </span>
                      {currentUser.phone && (
                        <span className="flex items-center gap-1 text-xs text-[#6E7179]">
                          <Phone className="w-3 h-3" /> {currentUser.phone}
                        </span>
                      )}
                      <span className="flex items-center gap-1 text-xs text-[#6E7179]">
                        <Calendar className="w-3 h-3" /> Sejak {currentUser.created_at}
                      </span>
                    </div>
                    <p className="text-xs mt-1">
                      <span className={isBackendOnline ? 'text-[#2E7D32] font-semibold' : 'text-amber-600 font-semibold'}>
                        {isBackendOnline ? '● PostgreSQL Live' : '● Mode Offline'}
                      </span>
                    </p>
                  </>
                )}
              </div>
            </div>
          ) : (
            /* ── Guest ── */
            <div className="flex items-center gap-4">
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--kk-red-soft)' }}
              >
                <User className="w-7 h-7" style={{ color: 'var(--kk-red)' }} />
              </div>
              <div>
                <h1 className="text-xl font-bold text-[#1D1D1F]">Tamu</h1>
                <p className="text-xs text-[#6E7179]">
                  Masuk atau daftar untuk menyimpan riwayat pesananmu
                </p>
                <p className="text-xs mt-1">
                  <span className={isBackendOnline ? 'text-[#2E7D32] font-semibold' : 'text-amber-600 font-semibold'}>
                    {isBackendOnline ? '● PostgreSQL Live' : '● Mode Offline'}
                  </span>
                </p>
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              onClick={onOpenColorVision}
              className="px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 bg-[#F7F7F8] border border-[#EAECEF] text-[#1D1D1F] hover:border-[#A67C52]"
            >
              <Eye className="w-3.5 h-3.5" /> Buta Warna
            </button>
            <button
              onClick={onOpenAdmin}
              className="px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 bg-[#1D1D1F] text-white hover:opacity-90"
            >
              <ShieldCheck className="w-3.5 h-3.5" /> Admin
            </button>
            {currentUser ? (
              <button
                onClick={onLogout}
                className="px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border text-red-600 border-red-200 hover:bg-red-50"
              >
                <LogOut className="w-3.5 h-3.5" /> Keluar
              </button>
            ) : (
              <button
                onClick={() => onOpenAuth('login')}
                className="px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 text-white"
                style={{ backgroundColor: 'var(--kk-red)' }}
              >
                <LogIn className="w-3.5 h-3.5" /> Masuk / Daftar
              </button>
            )}
          </div>
        </div>

        {/* Sub-tab switcher */}
        <div className="border-t border-[#EAECEF] px-6 pb-0 flex gap-1">
          {(['orders', 'rea'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setSubTab(t)}
              className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors ${
                subTab === t
                  ? 'border-[var(--kk-red)] text-[var(--kk-red)]'
                  : 'border-transparent text-[#6E7179] hover:text-[#1D1D1F]'
              }`}
            >
              {t === 'orders' ? (
                <span className="inline-flex items-center gap-1.5">
                  <Receipt className="w-3.5 h-3.5" /> Pesanan Saya
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <Code2 className="w-3.5 h-3.5" /> Arsitektur
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* ── ORDERS TAB ── */}
      {subTab === 'orders' && (
        <div className="space-y-4">
          {/* Not-logged-in prompt */}
          {!currentUser && (
            <div className="rounded-2xl border border-dashed border-[var(--kk-red)] bg-[var(--kk-red-soft)] p-6 text-center">
              <User className="w-8 h-8 mx-auto mb-2" style={{ color: 'var(--kk-red)' }} />
              <p className="font-bold text-[#1D1D1F] mb-1">Masuk ke Akun Encore Coffee</p>
              <p className="text-xs text-[#6E7179] mb-4">
                Simpan riwayat pesanan, checkout lebih cepat, dan kelola profilmu di Ruko Fünf.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  onClick={() => onOpenAuth('login')}
                  className="px-5 py-2 rounded-xl text-xs font-bold text-white"
                  style={{ backgroundColor: 'var(--kk-red)' }}
                >
                  Masuk
                </button>
                <button
                  onClick={() => onOpenAuth('register')}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-white border border-[#EAECEF] text-[#1D1D1F]"
                >
                  Daftar Baru
                </button>
                <button
                  onClick={() => onOpenAuth('forgot')}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#6E7179] hover:text-[#1D1D1F] underline"
                >
                  Lupa Akun / Password?
                </button>
              </div>
            </div>
          )}

          {/* Active Order */}
          {activeOrder && (
            <div
              className="rounded-2xl border-2 bg-white p-5 space-y-4"
              style={{ borderColor: 'var(--kk-red)' }}
            >
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--kk-red)' }}>
                  <Clock className="w-4 h-4" /> Pesanan Aktif ({activeOrder.mode === 'dine_in' ? 'DINE IN' : 'PICKUP'})
                </span>
                <span
                  className="text-xs font-bold px-2.5 py-1 rounded-full"
                  style={{ backgroundColor: 'var(--kk-red-soft)', color: 'var(--kk-red)' }}
                >
                  Kode Pickup: {activeOrder.pickup_code}
                </span>
              </div>

              <div>
                <div className="font-bold text-base text-[#1D1D1F]">{activeOrder.status_title}</div>
                <p className="text-xs text-[#6E7179] mt-0.5">{activeOrder.status_desc}</p>
              </div>

              {activeOrder.status === 'ORDER_WAITING_PAYMENT' && (
                <div className="p-4 rounded-2xl bg-[#F7F7F8] border border-[#EAECEF] flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-white border border-[#EAECEF] flex items-center justify-center shrink-0">
                      <QrCode className="w-8 h-8 text-[#1D1D1F]" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#1D1D1F]">Scan QRIS untuk Membayar</div>
                      <div className="text-[11px] text-[#6E7179]">
                        Total: {formatRupiah(activeOrder.grand_total)} · {activeOrder.outlet_name}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={onConfirmQrisPayment}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-white shrink-0"
                    style={{ backgroundColor: 'var(--kk-red)' }}
                  >
                    Simulasi Bayar QRIS
                  </button>
                </div>
              )}

              <div className="pt-2 border-t border-[#EAECEF] flex items-center justify-between text-xs flex-wrap gap-2">
                <span className="text-[#6E7179]">
                  {activeOrder.outlet_name} · {activeOrder.payment_name}
                  {activeOrder.voucher_code ? ` · Voucher ${activeOrder.voucher_code}` : ''}
                </span>
                <span className="font-bold text-sm text-[#1D1D1F]">{formatRupiah(activeOrder.grand_total)}</span>
              </div>
            </div>
          )}

          {/* Order History */}
          <h2 className="text-base font-bold text-[#1D1D1F]">Riwayat Pesanan</h2>
          {orderHistory.length === 0 ? (
            <div className="rounded-2xl border border-[#EAECEF] bg-white p-8 text-center text-sm text-[#6E7179]">
              {currentUser ? 'Belum ada riwayat pesanan selesai.' : 'Belum ada riwayat pesanan.'}
            </div>
          ) : (
            <div className="space-y-3">
              {orderHistory.map((ord) => {
                const count = ord.order_items?.length ?? ord.items?.length ?? 1;
                return (
                  <div
                    key={ord.id}
                    className="rounded-2xl border border-[#EAECEF] bg-white p-4 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="w-5 h-5 shrink-0" style={{ color: 'var(--kk-mint-text)' }} />
                      <div>
                        <div className="font-bold text-sm text-[#1D1D1F]">
                          {ord.outlet_name} · {ord.mode === 'dine_in' ? 'Dine In' : 'Pickup'}
                        </div>
                        <div className="text-xs text-[#6E7179]">
                          {ord.created_at} · {count} item · {ord.payment_name}
                        </div>
                      </div>
                    </div>
                    <span className="font-bold text-sm text-[#1D1D1F]">{formatRupiah(ord.grand_total)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── ARCHITECTURE TAB ── */}
      {subTab === 'rea' && (
        <div className="rounded-2xl border border-[#EAECEF] bg-white p-5 space-y-4">
          <div>
            <h2 className="font-bold text-base text-[#1D1D1F]">Arsitektur React + Golang + PostgreSQL</h2>
            <p className="text-xs text-[#6E7179] mt-1">
              API Server: <code className="bg-[#F7F7F8] px-1.5 py-0.5 rounded">http://localhost:8080/api/v1</code>
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {REA_ENDPOINTS.map((grp) => (
              <div key={grp.group} className="p-3.5 rounded-xl bg-[#F7F7F8] border border-[#EAECEF]">
                <div className="text-xs font-bold text-[#1D1D1F] mb-2">{grp.group}</div>
                <ul className="space-y-1">
                  {grp.endpoints.map((ep) => (
                    <li key={ep} className="text-[11px] font-mono text-[#A67C52]">{ep}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
