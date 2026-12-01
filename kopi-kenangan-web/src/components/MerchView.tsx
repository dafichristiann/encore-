import React from 'react';
import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import type { Product } from '../types/api';
import { formatRupiah } from '../data/kopiKenanganData';
import { ProductCupVisual } from './ProductCupVisual';

interface Props {
  merchProducts: Product[];
  onSelectProduct: (p: Product) => void;
}

export const MerchView: React.FC<Props> = ({ merchProducts, onSelectProduct }) => {
  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-gradient-to-r from-[#231F20] to-[#3B2314] text-white p-6 md:p-8 flex items-center justify-between">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#E7C26B]">
            Official Merchandise
          </span>
          <h1 className="text-2xl md:text-3xl font-bold mt-1">Encore Tumbler & Gear</h1>
          <p className="text-sm text-white/75 mt-1.5 max-w-md">
            Bawa tumblermu ke outlet Encore Coffee dan nikmati potongan khusus untuk setiap minuman.
          </p>
        </div>
        <img
          src="/assets/images/main/merch_active.svg"
          alt=""
          className="hidden sm:block w-16 h-16 opacity-90 invert"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {merchProducts.map((item) => (
          <motion.div
            key={item.id}
            whileHover={{ y: -3 }}
            onClick={() => onSelectProduct(item)}
            className="cursor-pointer rounded-2xl border border-[var(--kk-border)] p-5 hover:shadow-md transition-all flex flex-col"
            style={{ backgroundColor: 'var(--kk-card-bg)', color: 'var(--kk-text)' }}
          >
            <div
              className="rounded-2xl py-6 flex items-center justify-center mb-4"
              style={{ backgroundColor: 'var(--kk-surface)' }}
            >
              <ProductCupVisual visual={item.visual} name={item.name} image={item.image} className="w-32 h-32" />
            </div>
            {item.badge && (
              <span
                className="self-start text-[11px] font-semibold px-2 py-0.5 rounded border mb-2"
                style={{
                  backgroundColor: 'var(--kk-red-soft)',
                  color: 'var(--kk-red)',
                  borderColor: 'var(--kk-red)',
                }}
              >
                {item.badge}
              </span>
            )}
            <h3 className="font-bold text-base" style={{ color: 'var(--kk-text)' }}>
              {item.name}
            </h3>
            <p className="text-xs mt-1 flex-1" style={{ color: 'var(--kk-muted)' }}>
              {item.description}
            </p>
            <div
              className="flex items-center justify-between mt-4 pt-3 border-t"
              style={{ borderColor: 'var(--kk-border)' }}
            >
              <div>
                <span className="font-bold text-base" style={{ color: 'var(--kk-text)' }}>
                  {formatRupiah(item.price)}
                </span>
                {item.price_discount && (
                  <span className="text-xs line-through ml-2" style={{ color: 'var(--kk-muted)' }}>
                    {formatRupiah(item.price_discount)}
                  </span>
                )}
              </div>
              <span
                className="w-8 h-8 rounded-full flex items-center justify-center"
                style={{ backgroundColor: 'var(--kk-red)', color: 'var(--kk-on-red)' }}
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </span>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};
