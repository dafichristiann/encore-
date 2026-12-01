import React, { useState, useMemo, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, Minus, Plus, X, Check } from 'lucide-react';
import type { CartItem, Product } from '../types/api';
import { formatRupiah, PRODUCT_OPTION_SECTIONS } from '../data/kopiKenanganData';
import { ProductCupVisual } from './ProductCupVisual';

interface Props {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (item: CartItem) => void;
  isFavorite: boolean;
  onToggleFavorite: (productId: number) => void;
}

export const ProductCustomizerModal: React.FC<Props> = ({
  product,
  onClose,
  onAddToCart,
  isFavorite,
  onToggleFavorite,
}) => {
  const [temp, setTemp] = useState<string>('Cold');
  const [size, setSize] = useState<string>('Regular');
  const [ice, setIce] = useState<string>('Normal Ice');
  const [sugar, setSugar] = useState<string>('Normal Sugar');
  const [addons, setAddons] = useState<string[]>([]);
  const [quantity, setQuantity] = useState<number>(1);
  const [note, setNote] = useState<string>('');

  useEffect(() => {
    if (product) {
      setTemp('Cold');
      setSize('Regular');
      setIce('Normal Ice');
      setSugar('Normal Sugar');
      setAddons([]);
      setQuantity(1);
      setNote('');
    }
  }, [product]);

  const isDrink = product?.type === 'Drink';

  const unitPrice = useMemo(() => {
    if (!product) return 0;
    let total = product.price;
    if (isDrink) {
      if (size === 'Large') total += 5000;
      const addonSection = PRODUCT_OPTION_SECTIONS.find((s) => s.id === 'addons');
      addons.forEach((a) => {
        const found = addonSection?.values.find((v) => v.label === a);
        if (found) total += found.priceDelta;
      });
    }
    return total;
  }, [product, isDrink, size, addons]);

  const toggleAddon = (label: string) => {
    setAddons((prev) => (prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]));
  };

  const handleConfirm = () => {
    if (!product) return;
    const parts = isDrink
      ? [temp, size, ...(temp === 'Cold' ? [ice] : []), sugar, ...addons]
      : [product.category];
    const subtitle = parts.join(', ');
    onAddToCart({
      cart_item_id: `${product.id}-${Date.now()}`,
      product,
      quantity,
      selectedOptions: isDrink ? { temp, size, ice: temp === 'Cold' ? ice : undefined, sugar, addons } : { addons: [] },
      unitPrice,
      note,
      subtitle,
    });
    onClose();
  };

  return (
    <AnimatePresence>
      {product && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ y: 50, opacity: 0, scale: 0.97 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 50, opacity: 0, scale: 0.97 }}
            transition={{ type: 'spring', damping: 28, stiffness: 340 }}
            className="relative z-10 w-full md:max-w-xl bg-white rounded-t-3xl md:rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
          >
            {/* Header */}
            <div className="relative bg-gradient-to-b from-[#FAF7F4] to-white px-6 pt-6 pb-4 border-b border-[#EAECEF] flex items-center gap-5">
              <button
                onClick={onClose}
                aria-label="Tutup"
                className="absolute right-4 top-4 p-2 rounded-full bg-white shadow-sm border border-[#EAECEF] text-[#6E7179] hover:text-[#1D1D1F]"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="w-24 h-28 shrink-0 flex items-center justify-center bg-white rounded-2xl border border-[#EAECEF] shadow-xs">
                <ProductCupVisual visual={product.visual} name={product.name} image={product.image} className="w-24 h-24" />
              </div>

              <div className="pr-8">
                <div className="flex items-center gap-2 mb-1">
                  {product.badge && (
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                        product.badge === 'New'
                          ? 'bg-[#E6F4EA] text-[#2E7D32]'
                          : 'bg-[#FCEBEC] text-[#D42C36]'
                      }`}
                    >
                      {product.badge}
                    </span>
                  )}
                  <span className="text-xs text-[#6E7179]">{product.category}</span>
                </div>
                <h2 className="text-xl font-bold text-[#1D1D1F] leading-tight">{product.name}</h2>
                <p className="text-xs text-[#6E7179] mt-1.5 leading-relaxed">{product.description}</p>
                <div className="flex items-center gap-3 mt-2.5">
                  <span className="text-base font-bold text-[#1D1D1F]">{formatRupiah(product.price)}</span>
                  <button
                    onClick={() => onToggleFavorite(product.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#6E7179] hover:text-[#D42C36]"
                  >
                    <Heart
                      className={`w-4 h-4 ${isFavorite ? 'fill-[#D42C36] text-[#D42C36]' : 'text-[#6E7179]'}`}
                    />
                    {isFavorite ? 'Favorit' : 'Simpan'}
                  </button>
                </div>
              </div>
            </div>

            {/* Options Scroll Area */}
            <div className="overflow-y-auto px-6 py-5 space-y-5 flex-1">
              {isDrink && (
                <>
                  {/* Temp & Size */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-[#1D1D1F] uppercase tracking-wide block mb-2">
                        Suhu
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {['Cold', 'Hot'].map((opt) => (
                          <button
                            key={opt}
                            onClick={() => setTemp(opt)}
                            className={`py-2.5 px-3 rounded-xl text-sm font-semibold border transition-all ${
                              temp === opt
                                ? 'border-[#D42C36] bg-[#FCEBEC]/60 text-[#D42C36]'
                                : 'border-[#EAECEF] text-[#1D1D1F] hover:border-[#A67C52]'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-[#1D1D1F] uppercase tracking-wide block mb-2">
                        Ukuran
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { label: 'Regular', delta: '' },
                          { label: 'Large', delta: '+Rp5.000' },
                        ].map((opt) => (
                          <button
                            key={opt.label}
                            onClick={() => setSize(opt.label)}
                            className={`py-2 px-3 rounded-xl text-sm font-semibold border transition-all flex flex-col items-center ${
                              size === opt.label
                                ? 'border-[#D42C36] bg-[#FCEBEC]/60 text-[#D42C36]'
                                : 'border-[#EAECEF] text-[#1D1D1F] hover:border-[#A67C52]'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {opt.delta && <span className="text-[10px] opacity-75">{opt.delta}</span>}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Ice Level (only if Cold) */}
                  {temp === 'Cold' && (
                    <div>
                      <label className="text-xs font-bold text-[#1D1D1F] uppercase tracking-wide block mb-2">
                        Level Es
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {['Normal Ice', 'Less Ice', 'No Ice'].map((opt) => (
                          <button
                            key={opt}
                            onClick={() => setIce(opt)}
                            className={`py-2.5 px-2 rounded-xl text-xs sm:text-sm font-semibold border transition-all ${
                              ice === opt
                                ? 'border-[#D42C36] bg-[#FCEBEC]/60 text-[#D42C36]'
                                : 'border-[#EAECEF] text-[#1D1D1F] hover:border-[#A67C52]'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Sugar Level */}
                  <div>
                    <label className="text-xs font-bold text-[#1D1D1F] uppercase tracking-wide block mb-2">
                      Level Gula
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {['Normal Sugar', 'Less Sugar'].map((opt) => (
                        <button
                          key={opt}
                          onClick={() => setSugar(opt)}
                          className={`py-2.5 px-3 rounded-xl text-sm font-semibold border transition-all ${
                            sugar === opt
                              ? 'border-[#D42C36] bg-[#FCEBEC]/60 text-[#D42C36]'
                              : 'border-[#EAECEF] text-[#1D1D1F] hover:border-[#A67C52]'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Ekstra Topping */}
                  <div>
                    <label className="text-xs font-bold text-[#1D1D1F] uppercase tracking-wide block mb-2">
                      Ekstra Topping (Opsional)
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {PRODUCT_OPTION_SECTIONS.find((s) => s.id === 'addons')?.values.map((addon) => {
                        const checked = addons.includes(addon.label);
                        return (
                          <button
                            key={addon.id}
                            onClick={() => toggleAddon(addon.label)}
                            className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all ${
                              checked
                                ? 'border-[#D42C36] bg-[#FCEBEC]/45'
                                : 'border-[#EAECEF] hover:border-[#A67C52]'
                            }`}
                          >
                            <div>
                              <div className="text-sm font-semibold text-[#1D1D1F]">{addon.label}</div>
                              <div className="text-xs text-[#6E7179]">+{formatRupiah(addon.priceDelta)}</div>
                            </div>
                            <div
                              className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                                checked ? 'bg-[#D42C36] border-[#D42C36] text-white' : 'border-[#D0D4DC]'
                              }`}
                            >
                              {checked && <Check className="w-3.5 h-3.5" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {/* Notes */}
              <div>
                <label className="text-xs font-bold text-[#1D1D1F] uppercase tracking-wide block mb-2">
                  Catatan Tambahan
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Contoh: Sedotan dipisah ya..."
                  className="w-full px-3.5 py-2.5 border border-[#EAECEF] rounded-xl text-sm focus:outline-none focus:border-[#A67C52]"
                />
              </div>
            </div>

            {/* Footer CTA */}
            <div className="px-6 py-4 border-t border-[#EAECEF] bg-white flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 bg-[#F7F7F8] rounded-xl px-2 py-1.5 border border-[#EAECEF]">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-8 h-8 rounded-lg bg-white shadow-xs flex items-center justify-center text-[#1D1D1F] hover:text-[#D42C36]"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-6 text-center font-bold text-sm">{quantity}</span>
                <button
                  onClick={() => setQuantity((q) => q + 1)}
                  className="w-8 h-8 rounded-lg bg-white shadow-xs flex items-center justify-center text-[#1D1D1F] hover:text-[#D42C36]"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                onClick={handleConfirm}
                className="flex-1 py-3 px-5 rounded-xl text-white font-bold text-sm shadow-md transition-all flex items-center justify-between"
                style={{ backgroundColor: 'var(--kk-red)' }}
              >
                <span>Tambah ke Keranjang</span>
                <span>{formatRupiah(unitPrice * quantity)}</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
