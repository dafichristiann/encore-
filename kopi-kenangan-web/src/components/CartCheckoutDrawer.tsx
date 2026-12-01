import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, Ticket, X, CheckCircle2, ShoppingBag, QrCode, AlertCircle } from 'lucide-react';
import type { CartItem, OrderMode, PaymentMethod, Store, Voucher } from '../types/api';
import { formatRupiah, PAYMENT_METHODS } from '../data/kopiKenanganData';
import { apiClient } from '../services/apiClient';
import { ProductCupVisual } from './ProductCupVisual';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  vouchers: Voucher[];
  onUpdateQty: (cartItemId: string, delta: number) => void;
  onRemoveItem: (cartItemId: string) => void;
  selectedStore: Store;
  orderMode: OrderMode;
  onChangeMode: (mode: OrderMode) => void;
  onCheckout: (payment: PaymentMethod, voucher: Voucher | null, discount: number, grandTotal: number) => Promise<void> | void;
  isBackendOnline: boolean;
}

export const CartCheckoutDrawer: React.FC<Props> = ({
  isOpen,
  onClose,
  items,
  vouchers,
  onUpdateQty,
  onRemoveItem,
  selectedStore,
  orderMode,
  onChangeMode,
  onCheckout,
  isBackendOnline,
}) => {
  const [selectedVoucher, setSelectedVoucher] = useState<Voucher | null>(null);
  const [voucherInput, setVoucherInput] = useState('');
  const [voucherFeedback, setVoucherFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const qrisPayment = PAYMENT_METHODS[0];

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const isVoucherValid = selectedVoucher !== null && subtotal >= selectedVoucher.minSpend;
  const discount = isVoucherValid && selectedVoucher ? Math.min(selectedVoucher.discountAmount, subtotal) : 0;
  const grandTotal = Math.max(0, subtotal - discount);
  const taxIncluded = Math.round(grandTotal / 11);

  const handleApplyVoucherCode = async () => {
    const code = voucherInput.trim().toUpperCase();
    if (!code) {
      setVoucherFeedback({ type: 'err', text: 'Masukkan kode voucher terlebih dahulu.' });
      return;
    }

    if (isBackendOnline) {
      try {
        const res = await apiClient.validateVoucher(code, subtotal);
        setSelectedVoucher(res.voucher);
        setVoucherFeedback({
          type: 'ok',
          text: `Voucher ${res.voucher.code} aktif! Hemat ${formatRupiah(res.voucher.discountAmount)}.`,
        });
        return;
      } catch (err) {
        setVoucherFeedback({ type: 'err', text: (err as Error).message });
        return;
      }
    }

    const found = vouchers.find((v) => v.code.toUpperCase() === code);
    if (!found) {
      setVoucherFeedback({ type: 'err', text: `Kode "${code}" tidak ditemukan.` });
      return;
    }
    if (subtotal < found.minSpend) {
      setVoucherFeedback({
        type: 'err',
        text: `Minimal belanja ${formatRupiah(found.minSpend)} untuk memakai ${found.code}.`,
      });
      return;
    }
    setSelectedVoucher(found);
    setVoucherFeedback({
      type: 'ok',
      text: `Voucher ${found.code} aktif! Hemat ${formatRupiah(found.discountAmount)}.`,
    });
  };

  const handleSelectVoucherCard = (v: Voucher) => {
    if (selectedVoucher?.code === v.code) {
      setSelectedVoucher(null);
      setVoucherInput('');
      setVoucherFeedback(null);
      return;
    }
    if (subtotal < v.minSpend) {
      setVoucherFeedback({
        type: 'err',
        text: `Tambah ${formatRupiah(v.minSpend - subtotal)} lagi untuk memakai ${v.code}.`,
      });
      return;
    }
    setSelectedVoucher(v);
    setVoucherInput(v.code);
    setVoucherFeedback({
      type: 'ok',
      text: `Voucher ${v.code} aktif! Hemat ${formatRupiah(v.discountAmount)}.`,
    });
  };

  const handleCheckoutClick = async () => {
    setSubmitting(true);
    try {
      await onCheckout(qrisPayment, isVoucherValid ? selectedVoucher : null, discount, grandTotal);
      setSelectedVoucher(null);
      setVoucherInput('');
      setVoucherFeedback(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 320 }}
            className="relative z-10 w-full max-w-md h-full shadow-2xl flex flex-col"
            style={{ backgroundColor: 'var(--kk-surface)', color: 'var(--kk-text)' }}
          >
            {/* Header */}
            <div
              className="px-5 py-4 border-b border-[var(--kk-border)] flex items-center justify-between"
              style={{ backgroundColor: 'var(--kk-card-bg)' }}
            >
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5" style={{ color: 'var(--kk-red)' }} aria-hidden="true" />
                <div>
                  <h2 className="font-bold text-base" style={{ color: 'var(--kk-text)' }}>
                    Keranjang Pesanan
                  </h2>
                  <p className="text-xs" style={{ color: 'var(--kk-muted)' }}>
                    Outlet: {selectedStore.name}
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                aria-label="Tutup keranjang"
                className="p-2 rounded-full transition-opacity hover:opacity-80"
                style={{ backgroundColor: 'var(--kk-surface)', color: 'var(--kk-text)' }}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                <div
                  className="w-20 h-20 rounded-full flex items-center justify-center mb-4"
                  style={{ backgroundColor: 'var(--kk-red-soft)' }}
                >
                  <ShoppingBag className="w-9 h-9" style={{ color: 'var(--kk-red)' }} />
                </div>
                <h3 className="font-bold text-lg" style={{ color: 'var(--kk-text)' }}>
                  Keranjang Masih Kosong
                </h3>
                <p className="text-sm mt-1 max-w-xs" style={{ color: 'var(--kk-muted)' }}>
                  Pilih kopi favoritmu dari menu untuk mulai memesan di {selectedStore.name}.
                </p>
                <button
                  onClick={onClose}
                  className="mt-5 px-6 py-2.5 rounded-xl font-semibold text-sm transition-colors"
                  style={{ backgroundColor: 'var(--kk-red)', color: 'var(--kk-on-red)' }}
                >
                  Lihat Menu
                </button>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {/* Pickup / Dine In Switch */}
                  <div
                    className="p-1.5 rounded-2xl border border-[var(--kk-border)] grid grid-cols-2 gap-1.5"
                    style={{ backgroundColor: 'var(--kk-card-bg)' }}
                  >
                    {(['pickup', 'dine_in'] as OrderMode[]).map((mode) => {
                      const active = orderMode === mode;
                      return (
                        <button
                          key={mode}
                          onClick={() => onChangeMode(mode)}
                          className="py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all"
                          style={
                            active
                              ? { backgroundColor: 'var(--kk-red)', color: 'var(--kk-on-red)' }
                              : { color: 'var(--kk-muted)' }
                          }
                        >
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: active ? 'var(--kk-on-red)' : 'var(--kk-teal)' }}
                          />
                          {mode === 'pickup' ? 'Pickup (Ambil Sendiri)' : 'Dine In (Makan di Tempat)'}
                        </button>
                      );
                    })}
                  </div>

                  {/* Items */}
                  <div
                    className="rounded-2xl border border-[var(--kk-border)] divide-y divide-[var(--kk-border)]"
                    style={{ backgroundColor: 'var(--kk-card-bg)' }}
                  >
                    {items.map((item) => (
                      <div key={item.cart_item_id} className="p-3.5 flex gap-3">
                        <div
                          className="w-14 h-16 rounded-xl border border-[var(--kk-border)] flex items-center justify-center shrink-0"
                          style={{ backgroundColor: 'var(--kk-surface)' }}
                        >
                          <ProductCupVisual
                            visual={item.product.visual}
                            name={item.product.name}
                            image={item.product.image}
                            className="w-14 h-14"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-bold text-sm truncate" style={{ color: 'var(--kk-text)' }}>
                              {item.product.name}
                            </h4>
                            <button
                              onClick={() => onRemoveItem(item.cart_item_id)}
                              className="p-1 transition-colors"
                              style={{ color: 'var(--kk-muted)' }}
                              aria-label={`Hapus ${item.product.name}`}
                              title="Hapus"
                            >
                              <img src="/assets/images/icon_cart_trash.svg" alt="" className="w-4 h-4" />
                            </button>
                          </div>
                          <p className="text-xs mt-0.5 line-clamp-2" style={{ color: 'var(--kk-muted)' }}>
                            {item.subtitle}
                          </p>
                          {item.note && (
                            <p className="text-[11px] text-[#A67C52] mt-0.5 italic">"{item.note}"</p>
                          )}
                          <div className="flex items-center justify-between mt-2.5">
                            <span className="font-bold text-sm" style={{ color: 'var(--kk-text)' }}>
                              {formatRupiah(item.unitPrice * item.quantity)}
                            </span>
                            <div
                              className="flex items-center gap-2 rounded-lg px-1.5 py-1 border border-[var(--kk-border)]"
                              style={{ backgroundColor: 'var(--kk-surface)' }}
                            >
                              <button
                                onClick={() => onUpdateQty(item.cart_item_id, -1)}
                                aria-label="Kurangi item"
                                className="w-6 h-6 rounded-md flex items-center justify-center"
                                style={{ backgroundColor: 'var(--kk-card-bg)', color: 'var(--kk-text)' }}
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="text-xs font-bold w-4 text-center">{item.quantity}</span>
                              <button
                                onClick={() => onUpdateQty(item.cart_item_id, 1)}
                                aria-label="Tambah item"
                                className="w-6 h-6 rounded-md flex items-center justify-center"
                                style={{ backgroundColor: 'var(--kk-card-bg)', color: 'var(--kk-text)' }}
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Vouchers */}
                  <div
                    className="rounded-2xl border border-[var(--kk-border)] p-4 space-y-3"
                    style={{ backgroundColor: 'var(--kk-card-bg)' }}
                  >
                    <div className="flex items-center gap-2">
                      <Ticket className="w-4 h-4" style={{ color: 'var(--kk-red)' }} />
                      <h3 className="font-bold text-sm" style={{ color: 'var(--kk-text)' }}>
                        Voucher & Promo
                      </h3>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={voucherInput}
                        onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
                        placeholder="Masukkan kode (cth: NGOPIHEMAT)"
                        className="flex-1 px-3 py-2 text-xs border border-[var(--kk-border)] rounded-xl focus:outline-none focus:border-[var(--kk-red)] uppercase"
                        style={{ backgroundColor: 'var(--kk-card-bg)', color: 'var(--kk-text)' }}
                      />
                      <button
                        onClick={handleApplyVoucherCode}
                        className="px-4 py-2 rounded-xl text-xs font-bold shrink-0"
                        style={{ backgroundColor: 'var(--kk-red)', color: 'var(--kk-on-red)' }}
                      >
                        Pakai
                      </button>
                    </div>

                    {voucherFeedback && (
                      <div
                        className="text-[11px] font-semibold px-3 py-2 rounded-xl flex items-center gap-1.5 border"
                        style={
                          voucherFeedback.type === 'ok'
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
                        {voucherFeedback.type === 'ok' ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{voucherFeedback.text}</span>
                      </div>
                    )}

                    <div className="space-y-2">
                      {vouchers.map((v) => {
                        const eligible = subtotal >= v.minSpend;
                        const active = selectedVoucher?.code === v.code && eligible;
                        return (
                          <button
                            key={v.id}
                            onClick={() => handleSelectVoucherCard(v)}
                            className={`w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between gap-2 ${
                              eligible ? '' : 'opacity-65'
                            }`}
                            style={{
                              borderColor: active ? 'var(--kk-red)' : 'var(--kk-border)',
                              backgroundColor: active ? 'var(--kk-red-soft)' : 'var(--kk-card-bg)',
                            }}
                          >
                            <div>
                              <div className="text-xs font-bold" style={{ color: 'var(--kk-text)' }}>
                                {v.title}
                              </div>
                              <div className="text-[11px]" style={{ color: 'var(--kk-muted)' }}>
                                Min. belanja {formatRupiah(v.minSpend)} · Kode: {v.code}
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="text-xs font-bold block" style={{ color: 'var(--kk-red)' }}>
                                -{formatRupiah(v.discountAmount)}
                              </span>
                              <span className="text-[10px] font-semibold" style={{ color: 'var(--kk-muted)' }}>
                                {active ? 'Dipakai' : eligible ? 'Klik pakai' : 'Blm cukup'}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Payment Method — QRIS Only */}
                  <div
                    className="rounded-2xl border border-[var(--kk-border)] p-4"
                    style={{ backgroundColor: 'var(--kk-card-bg)' }}
                  >
                    <h3 className="font-bold text-sm mb-3" style={{ color: 'var(--kk-text)' }}>
                      Metode Pembayaran
                    </h3>
                    <div
                      className="flex items-center justify-between p-3.5 rounded-xl border"
                      style={{
                        borderColor: 'var(--kk-red)',
                        backgroundColor: 'var(--kk-red-soft)',
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-10 h-10 rounded-xl border border-[var(--kk-border)] flex items-center justify-center shrink-0"
                          style={{ backgroundColor: 'var(--kk-card-bg)' }}
                        >
                          <QrCode className="w-6 h-6" style={{ color: 'var(--kk-text)' }} />
                        </div>
                        <div className="text-left">
                          <div className="text-xs font-bold" style={{ color: 'var(--kk-text)' }}>
                            {qrisPayment.name}
                          </div>
                          <div className="text-[11px]" style={{ color: 'var(--kk-muted)' }}>
                            {qrisPayment.subtitle}
                          </div>
                        </div>
                      </div>
                      <CheckCircle2 className="w-5 h-5 shrink-0" style={{ color: 'var(--kk-red)' }} />
                    </div>
                  </div>

                  {/* Summary */}
                  <div
                    className="rounded-2xl border border-[var(--kk-border)] p-4 space-y-2 text-xs"
                    style={{ backgroundColor: 'var(--kk-card-bg)' }}
                  >
                    <div className="flex justify-between" style={{ color: 'var(--kk-muted)' }}>
                      <span>Subtotal</span>
                      <span>{formatRupiah(subtotal)}</span>
                    </div>
                    {discount > 0 && (
                      <div className="flex justify-between font-semibold" style={{ color: 'var(--kk-mint-text)' }}>
                        <span>Diskon Voucher ({selectedVoucher?.code})</span>
                        <span>-{formatRupiah(discount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between" style={{ color: 'var(--kk-muted)' }}>
                      <span>Termasuk Pajak (10%)</span>
                      <span>{formatRupiah(taxIncluded)}</span>
                    </div>
                    <div
                      className="pt-2 border-t border-[var(--kk-border)] flex justify-between text-sm font-bold"
                      style={{ color: 'var(--kk-text)' }}
                    >
                      <span>Total Pembayaran</span>
                      <span style={{ color: 'var(--kk-red)' }}>{formatRupiah(grandTotal)}</span>
                    </div>
                  </div>
                </div>

                {/* Checkout Button */}
                <div
                  className="p-4 border-t border-[var(--kk-border)]"
                  style={{ backgroundColor: 'var(--kk-card-bg)' }}
                >
                  <button
                    disabled={submitting}
                    onClick={handleCheckoutClick}
                    className="w-full py-3.5 px-5 rounded-xl font-bold text-sm shadow-lg transition-all flex items-center justify-between disabled:opacity-60"
                    style={{ backgroundColor: 'var(--kk-red)', color: 'var(--kk-on-red)' }}
                  >
                    <span>{submitting ? 'Memproses Pesanan...' : 'Bayar dengan QRIS'}</span>
                    <span>{formatRupiah(grandTotal)}</span>
                  </button>
                </div>
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
