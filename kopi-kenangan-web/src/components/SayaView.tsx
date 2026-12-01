import React, { useState } from 'react';
import {
  Code2,
  Receipt,
  User,
  CheckCircle2,
  Clock,
  QrCode,
  Eye,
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
      <div
        className="rounded-3xl border border-[var(--kk-border)] overflow-hidden"
        style={{ backgroundColor: 'var(--kk-card-bg)', color: 'var(--kk-text)' }}
      >
        {/* Top gradient bar */}
        <div
          className="h-2"
          style={{ background: 'linear-gradient(90deg, var(--kk-espresso), var(--kk-red))' }}
        />

        <div className="p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          {currentUser ? (
            /* ── Logged In ── */
            <div className="flex items-start gap-4 min-w-0 flex-1">
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center shrink-0 text-xl font-bold"
                style={{ backgroundColor: 'var(--kk-red)', color: 'var(--kk-on-red)' }}
              >
                {currentUser.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                {isEditing ? (
                  <form onSubmit={saveEdit} className="space-y-2 max-w-xs">
                    {profileErr && (
                      <p className="text-xs font-semibold" style={{ color: 'var(--kk-red)' }}>
                        {profileErr}
                      </p>
                    )}
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      required
                      placeholder="Nama lengkap"
                      className="w-full px-3 py-1.5 rounded-xl border border-[var(--kk-border)] text-sm font-semibold"
                      style={{ backgroundColor: 'var(--kk-card-bg)', color: 'var(--kk-text)' }}
                    />
                    <input
                      type="tel"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      placeholder="Nomor HP"
                      className="w-full px-3 py-1.5 rounded-xl border border-[var(--kk-border)] text-xs"
                      style={{ backgroundColor: 'var(--kk-card-bg)', color: 'var(--kk-text)' }}
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={savingProfile}
                        className="px-3 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1"
                        style={{ backgroundColor: 'var(--kk-red)', color: 'var(--kk-on-red)' }}
                      >
                        <Check className="w-3.5 h-3.5" /> {savingProfile ? 'Menyimpan...' : 'Simpan'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsEditing(false)}
                        className="px-3 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 border border-[var(--kk-border)]"
                        style={{ backgroundColor: 'var(--kk-surface)', color: 'var(--kk-text)' }}
                      >
                        <X className="w-3.5 h-3.5" /> Batal
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <h1 className="text-xl font-bold truncate" style={{ color: 'var(--kk-text)' }}>
                        {currentUser.name}
                      </h1>
                      <button
                        onClick={startEdit}
                        aria-label="Edit profil"
                        title="Edit profil"
                        className="p-1 rounded-lg transition-colors"
                        style={{ color: 'var(--kk-muted)' }}
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1" style={{ color: 'var(--kk-muted)' }}>
                      <span className="flex items-center gap-1 text-xs">
                        <Mail className="w-3 h-3" /> {currentUser.email}
                      </span>
                      {currentUser.phone && (
                        <span className="flex items-center gap-1 text-xs">
                          <Phone className="w-3 h-3" /> {currentUser.phone}
                        </span>
                      )}
                      <span className="flex items-center gap-1 text-xs">
                        <Calendar className="w-3 h-3" /> Sejak {currentUser.created_at}
                      </span>
                    </div>
                    <p className="text-xs mt-1">
                      <span
                        className="font-semibold"
                        style={{ color: isBackendOnline ? 'var(--kk-mint-text)' : '#B45309' }}
                      >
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
                <h1 className="text-xl font-bold" style={{ color: 'var(--kk-text)' }}>
                  Tamu
                </h1>
                <p className="text-xs" style={{ color: 'var(--kk-muted)' }}>
                  Masuk atau daftar untuk menyimpan riwayat pesananmu
                </p>
                <p className="text-xs mt-1">
                  <span
                    className="font-semibold"
                    style={{ color: isBackendOnline ? 'var(--kk-mint-text)' : '#B45309' }}
                  >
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
              className="px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border border-[var(--kk-border)]"
              style={{ backgroundColor: 'var(--kk-surface)', color: 'var(--kk-text)' }}
            >
              <Eye className="w-3.5 h-3.5" style={{ color: 'var(--kk-red)' }} /> Buta Warna
            </button>
            {currentUser ? (
              <button
                onClick={onLogout}
                className="px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border"
                style={{
                  color: 'var(--kk-red)',
                  borderColor: 'var(--kk-red)',
                  backgroundColor: 'var(--kk-red-soft)',
                }}
              >
                <LogOut className="w-3.5 h-3.5" /> Keluar
              </button>
            ) : (
              <button
                onClick={() => onOpenAuth('login')}
                className="px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
                style={{ backgroundColor: 'var(--kk-red)', color: 'var(--kk-on-red)' }}
              >
                <LogIn className="w-3.5 h-3.5" /> Masuk / Daftar
              </button>
            )}
          </div>
        </div>

        {/* Sub-tab switcher */}
        <div className="border-t border-[var(--kk-border)] px-6 pb-0 flex gap-1">
          {(['orders', 'rea'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setSubTab(t)}
              className="px-4 py-2.5 text-xs font-bold border-b-2 transition-colors"
              style={{
                borderColor: subTab === t ? 'var(--kk-red)' : 'transparent',
                color: subTab === t ? 'var(--kk-red)' : 'var(--kk-muted)',
              }}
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
              <p className="font-bold mb-1" style={{ color: 'var(--kk-text)' }}>
                Masuk ke Akun Encore Coffee
              </p>
              <p className="text-xs mb-4" style={{ color: 'var(--kk-muted)' }}>
                Simpan riwayat pesanan, checkout lebih cepat, dan kelola profilmu di Ruko Fünf.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  onClick={() => onOpenAuth('login')}
                  className="px-5 py-2 rounded-xl text-xs font-bold"
                  style={{ backgroundColor: 'var(--kk-red)', color: 'var(--kk-on-red)' }}
                >
                  Masuk
                </button>
                <button
                  onClick={() => onOpenAuth('register')}
                  className="px-5 py-2 rounded-xl text-xs font-bold border border-[var(--kk-border)]"
                  style={{ backgroundColor: 'var(--kk-card-bg)', color: 'var(--kk-text)' }}
                >
                  Daftar Baru
                </button>
                <button
                  onClick={() => onOpenAuth('forgot')}
                  className="px-4 py-2 rounded-xl text-xs font-semibold underline"
                  style={{ color: 'var(--kk-muted)' }}
                >
                  Lupa Akun / Password?
                </button>
              </div>
            </div>
          )}

          {/* Active Order */}
          {activeOrder && (
            <div
              className="rounded-2xl border-2 p-5 space-y-4"
              style={{ borderColor: 'var(--kk-red)', backgroundColor: 'var(--kk-card-bg)' }}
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
                <div className="font-bold text-base" style={{ color: 'var(--kk-text)' }}>
                  {activeOrder.status_title}
                </div>
                <p className="text-xs mt-0.5" style={{ color: 'var(--kk-muted)' }}>
                  {activeOrder.status_desc}
                </p>
              </div>

              {activeOrder.status === 'ORDER_WAITING_PAYMENT' && (
                <div
                  className="p-4 rounded-2xl border border-[var(--kk-border)] flex flex-col sm:flex-row items-center justify-between gap-4"
                  style={{ backgroundColor: 'var(--kk-surface)' }}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-xl border border-[var(--kk-border)] flex items-center justify-center shrink-0"
                      style={{ backgroundColor: 'var(--kk-card-bg)' }}
                    >
                      <QrCode className="w-8 h-8" style={{ color: 'var(--kk-text)' }} />
                    </div>
                    <div>
                      <div className="text-xs font-bold" style={{ color: 'var(--kk-text)' }}>
                        Scan QRIS untuk Membayar
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--kk-muted)' }}>
                        Total: {formatRupiah(activeOrder.grand_total)} · {activeOrder.outlet_name}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={onConfirmQrisPayment}
                    className="px-4 py-2 rounded-xl text-xs font-bold shrink-0"
                    style={{ backgroundColor: 'var(--kk-red)', color: 'var(--kk-on-red)' }}
                  >
                    Simulasi Bayar QRIS
                  </button>
                </div>
              )}

              <div className="pt-2 border-t border-[var(--kk-border)] flex items-center justify-between text-xs flex-wrap gap-2">
                <span style={{ color: 'var(--kk-muted)' }}>
                  {activeOrder.outlet_name} · {activeOrder.payment_name}
                  {activeOrder.voucher_code ? ` · Voucher ${activeOrder.voucher_code}` : ''}
                </span>
                <span className="font-bold text-sm" style={{ color: 'var(--kk-text)' }}>
                  {formatRupiah(activeOrder.grand_total)}
                </span>
              </div>
            </div>
          )}

          {/* Order History */}
          <h2 className="text-base font-bold" style={{ color: 'var(--kk-text)' }}>
            Riwayat Pesanan
          </h2>
          {orderHistory.length === 0 ? (
            <div
              className="rounded-2xl border border-[var(--kk-border)] p-8 text-center text-sm"
              style={{ backgroundColor: 'var(--kk-card-bg)', color: 'var(--kk-muted)' }}
            >
              {currentUser ? 'Belum ada riwayat pesanan selesai.' : 'Belum ada riwayat pesanan.'}
            </div>
          ) : (
            <div className="space-y-3">
              {orderHistory.map((ord) => {
                const count = ord.order_items?.length ?? ord.items?.length ?? 1;
                return (
                  <div
                    key={ord.id}
                    className="rounded-2xl border border-[var(--kk-border)] p-4 flex items-center justify-between"
                    style={{ backgroundColor: 'var(--kk-card-bg)' }}
                  >
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="w-5 h-5 shrink-0" style={{ color: 'var(--kk-mint-text)' }} />
                      <div>
                        <div className="font-bold text-sm" style={{ color: 'var(--kk-text)' }}>
                          {ord.outlet_name} · {ord.mode === 'dine_in' ? 'Dine In' : 'Pickup'}
                        </div>
                        <div className="text-xs" style={{ color: 'var(--kk-muted)' }}>
                          {ord.created_at} · {count} item · {ord.payment_name}
                        </div>
                      </div>
                    </div>
                    <span className="font-bold text-sm" style={{ color: 'var(--kk-text)' }}>
                      {formatRupiah(ord.grand_total)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── ARCHITECTURE TAB ── */}
      {subTab === 'rea' && (
        <div
          className="rounded-2xl border border-[var(--kk-border)] p-5 space-y-4"
          style={{ backgroundColor: 'var(--kk-card-bg)' }}
        >
          <div>
            <h2 className="font-bold text-base" style={{ color: 'var(--kk-text)' }}>
              Arsitektur React + Golang + PostgreSQL
            </h2>
            <p className="text-xs mt-1" style={{ color: 'var(--kk-muted)' }}>
              API Server:{' '}
              <code
                className="px-1.5 py-0.5 rounded"
                style={{ backgroundColor: 'var(--kk-surface)' }}
              >
                http://localhost:8080/api/v1
              </code>
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {REA_ENDPOINTS.map((grp) => (
              <div
                key={grp.group}
                className="p-3.5 rounded-xl border border-[var(--kk-border)]"
                style={{ backgroundColor: 'var(--kk-surface)' }}
              >
                <div className="text-xs font-bold mb-2" style={{ color: 'var(--kk-text)' }}>
                  {grp.group}
                </div>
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
