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
          <h1 className="text-2xl md:text-3xl font-bold mt-1">Kenangan Tumbler & Gear</h1>
          <p className="text-sm text-white/75 mt-1.5 max-w-md">
            Bawa tumblermu ke outlet Kopi Kenangan dan nikmati potongan khusus untuk setiap minuman.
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
            className="cursor-pointer rounded-2xl border border-[#EAECEF] bg-white p-5 hover:shadow-md transition-all flex flex-col"
          >
            <div className="bg-[#FAFAFB] rounded-2xl py-6 flex items-center justify-center mb-4">
              <ProductCupVisual visual={item.visual} name={item.name} image={item.image} className="w-32 h-32" />
            </div>
            {item.badge && (
              <span className="self-start text-[11px] font-semibold px-2 py-0.5 rounded bg-[#FCEBEC] text-[#D42C36] mb-2">
                {item.badge}
              </span>
            )}
            <h3 className="font-bold text-base text-[#1D1D1F]">{item.name}</h3>
            <p className="text-xs text-[#6E7179] mt-1 flex-1">{item.description}</p>
            <div className="flex items-center justify-between mt-4 pt-3 border-t border-[#EAECEF]">
              <div>
                <span className="font-bold text-base text-[#1D1D1F]">{formatRupiah(item.price)}</span>
                {item.price_discount && (
                  <span className="text-xs text-[#6E7179] line-through ml-2">
                    {formatRupiah(item.price_discount)}
                  </span>
                )}
              </div>
              <span className="w-8 h-8 rounded-full bg-[#D42C36] text-white flex items-center justify-center">
                <Plus className="w-4 h-4" />
              </span>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};
