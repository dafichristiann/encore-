import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronRight, Sparkles, Clock, MapPin, Eye } from 'lucide-react';
import type { ActiveOrder, NavTab, OrderMode, Product, PromoBanner, Store } from '../types/api';
import { formatRupiah } from '../data/kopiKenanganData';
import { ProductCupVisual } from './ProductCupVisual';

interface Props {
  selectedStore: Store;
  orderMode: OrderMode;
  onChangeMode: (mode: OrderMode) => void;
  onNavigate: (tab: NavTab) => void;
  products: Product[];
  promos: PromoBanner[];
  onSelectProduct: (p: Product) => void;
  activeOrder: ActiveOrder | null;
  onOpenColorVision: () => void;
}

export const BerandaView: React.FC<Props> = ({
  selectedStore,
  orderMode,
  onChangeMode,
  onNavigate,
  products,
  promos,
  onSelectProduct,
  activeOrder,
  onOpenColorVision,
}) => {
  const [slideIdx, setSlideIdx] = useState(0);
  const safeSlides = promos.length > 0 ? promos : [
    {
      id: 1,
      tag: 'Menu Baru!',
      title: 'Segarnya Bluebericano & Strawbericano',
      subtitle: 'Espresso khas berpadu buah beri segar mulai Rp19.000',
      gradient_css: 'from-[#3B2314] via-[#5B2A86] to-[#D42C36]',
      is_active: true,
      sort_order: 1,
    },
  ];
  const slide = safeSlides[slideIdx % safeSlides.length];
  const featured = products.filter((p) => p.type !== 'Merch' && !p.is_sold_out).slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Hero Promo Banner + Outlet & Accessibility Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div
          className={`lg:col-span-2 relative rounded-3xl overflow-hidden bg-gradient-to-r ${slide.gradient_css} text-white p-6 md:p-8 flex flex-col justify-between min-h-[200px] shadow-md`}
        >
          <motion.div
            key={slide.id}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
          >
            <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs mb-3">
              <Sparkles className="w-3.5 h-3.5" /> {slide.tag}
            </span>
            <h1 className="text-2xl md:text-3xl font-bold leading-tight max-w-lg">{slide.title}</h1>
            <p className="text-sm text-white/85 mt-2 max-w-md">{slide.subtitle}</p>
          </motion.div>

          <div className="flex items-center justify-between mt-6">
            <button
              onClick={() => onNavigate('menu')}
              className="px-5 py-2.5 rounded-xl bg-white text-[#1D1D1F] font-bold text-xs md:text-sm hover:opacity-90 transition-opacity inline-flex items-center gap-1.5"
            >
              Pesan Sekarang <ChevronRight className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2">
              {safeSlides.map((s, idx) => (
                <button
                  key={s.id}
                  onClick={() => setSlideIdx(idx)}
                  aria-label={`Slide ${idx + 1}`}
                  className={`h-2 rounded-full transition-all ${
                    idx === slideIdx % safeSlides.length ? 'w-6 bg-white' : 'w-2 bg-white/40'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Single Outlet Info + Color Vision Accessibility Card */}
        <div className="rounded-3xl bg-[#1D1D1F] text-white p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-white/70">
              <MapPin className="w-4 h-4 text-[#E7C26B]" /> Outlet Resmi
            </div>
            <h2 className="text-xl font-bold mt-1">{selectedStore.name}</h2>
            <p className="text-xs text-white/75 mt-1 leading-relaxed">{selectedStore.address}</p>
            <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white/10 text-[#E7C26B]">
              <Clock className="w-3.5 h-3.5" /> {selectedStore.open_status}
            </div>
          </div>

          <button
            onClick={onOpenColorVision}
            className="w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold flex items-center justify-between transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#E7C26B]" /> Mode Buta Warna & RGB
            </span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Active Order Banner */}
      {activeOrder && (
        <div
          onClick={() => onNavigate('saya')}
          className="cursor-pointer rounded-2xl border p-4 flex items-center justify-between gap-4 transition-colors"
          style={{
            backgroundColor: 'var(--kk-red-soft)',
            borderColor: 'var(--kk-red)',
          }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--kk-red)', color: 'var(--kk-on-red)' }}
            >
              <Clock className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--kk-red)' }}>
                Pesanan Aktif · #{activeOrder.pickup_code}
              </div>
              <div className="font-bold text-sm" style={{ color: 'var(--kk-text)' }}>
                {activeOrder.status_title} @ {activeOrder.outlet_name}
              </div>
            </div>
          </div>
          <span className="text-xs font-bold shrink-0 flex items-center gap-1" style={{ color: 'var(--kk-red)' }}>
            Lihat Detail <ChevronRight className="w-4 h-4" />
          </span>
        </div>
      )}

      {/* Pickup vs Dine In Mode Cards (Only On-Site Ordering) */}
      <div className="grid grid-cols-2 gap-4">
        <button
          onClick={() => {
            onChangeMode('pickup');
            onNavigate('menu');
          }}
          className={`relative overflow-hidden rounded-2xl p-5 text-left border transition-all ${
            orderMode === 'pickup' ? 'shadow-sm' : 'hover:border-[#A67C52]'
          }`}
          style={{
            borderColor: orderMode === 'pickup' ? 'var(--kk-red)' : 'var(--kk-border)',
            backgroundColor: orderMode === 'pickup' ? 'var(--kk-red-soft)' : 'var(--kk-card-bg)',
          }}
        >
          <div className="relative z-10">
            <span
              className="inline-flex items-center gap-1.5 text-[11px] font-bold mb-1"
              style={{ color: 'var(--kk-teal)' }}
            >
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--kk-teal)' }} /> Tanpa Antre
            </span>
            <h3 className="text-base md:text-lg font-bold" style={{ color: 'var(--kk-text)' }}>
              Pickup
            </h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--kk-muted)' }}>
              Ambil langsung di {selectedStore.name} (~{selectedStore.waiting_time} mnt)
            </p>
          </div>
          <img
            src="/assets/images/home_pickup_bg.svg"
            alt=""
            className="hidden sm:block absolute right-3 bottom-2 w-20 h-20 opacity-85 pointer-events-none"
          />
        </button>

        <button
          onClick={() => {
            onChangeMode('dine_in');
            onNavigate('menu');
          }}
          className={`relative overflow-hidden rounded-2xl p-5 text-left border transition-all ${
            orderMode === 'dine_in' ? 'shadow-sm' : 'hover:border-[#A67C52]'
          }`}
          style={{
            borderColor: orderMode === 'dine_in' ? 'var(--kk-red)' : 'var(--kk-border)',
            backgroundColor: orderMode === 'dine_in' ? 'var(--kk-red-soft)' : 'var(--kk-card-bg)',
          }}
        >
          <div className="relative z-10">
            <span
              className="inline-flex items-center gap-1.5 text-[11px] font-bold mb-1"
              style={{ color: 'var(--kk-red)' }}
            >
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--kk-red)' }} /> Minum di Tempat
            </span>
            <h3 className="text-base md:text-lg font-bold" style={{ color: 'var(--kk-text)' }}>
              Dine In
            </h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--kk-muted)' }}>
              Nikmati langsung di outlet {selectedStore.name}
            </p>
          </div>
          <img
            src="/assets/images/icon_menu_dine_in.svg"
            alt=""
            className="hidden sm:block absolute right-4 bottom-3 w-16 h-16 opacity-85 pointer-events-none"
          />
        </button>
      </div>

      {/* Menu Pilihan Hari Ini */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold" style={{ color: 'var(--kk-text)' }}>
            Menu Terbaru & Favorit
          </h2>
          <button
            onClick={() => onNavigate('menu')}
            className="text-xs font-bold hover:underline flex items-center gap-0.5"
            style={{ color: 'var(--kk-red)' }}
          >
            Semua Menu <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {featured.map((p) => (
            <div
              key={p.id}
              onClick={() => onSelectProduct(p)}
              className="cursor-pointer rounded-2xl border p-3.5 hover:shadow-md transition-all flex flex-col items-center text-center"
              style={{
                backgroundColor: 'var(--kk-card-bg)',
                borderColor: 'var(--kk-border)',
              }}
            >
              <ProductCupVisual visual={p.visual} name={p.name} image={p.image} className="w-24 h-24 mb-2" />
              {p.badge && (
                <span
                  className="text-[10px] font-semibold px-2 py-0.5 rounded mb-1 border"
                  style={{
                    backgroundColor: 'var(--kk-mint-bg)',
                    color: 'var(--kk-mint-text)',
                    borderColor: 'var(--kk-mint-text)',
                  }}
                >
                  ★ {p.badge}
                </span>
              )}
              <div className="font-bold text-sm line-clamp-1" style={{ color: 'var(--kk-text)' }}>
                {p.name}
              </div>
              <div className="text-xs font-bold mt-1" style={{ color: 'var(--kk-red)' }}>
                {formatRupiah(p.price)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
