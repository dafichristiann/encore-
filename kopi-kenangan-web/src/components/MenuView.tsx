import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Search, Heart, Plus, Sparkles, Tag, Award } from 'lucide-react';
import type { CategoryGroup, Product } from '../types/api';
import { formatRupiah } from '../data/kopiKenanganData';
import { ProductCupVisual } from './ProductCupVisual';

interface Props {
  products: Product[];
  categories: CategoryGroup[];
  favorites: number[];
  onToggleFavorite: (id: number) => void;
  onSelectProduct: (product: Product) => void;
}

export const MenuView: React.FC<Props> = ({
  products,
  categories,
  favorites,
  onToggleFavorite,
  onSelectProduct,
}) => {
  const menuCats = categories.filter((c) => c.group_code !== 'merch');
  const defaultCat = menuCats.find((c) => c.group_code === 'coffee')?.group_id ?? menuCats[0]?.group_id ?? 3;
  const [activeGroupId, setActiveGroupId] = useState<number>(defaultCat);
  const [searchQuery, setSearchQuery] = useState('');

  const activeCategoryObj = menuCats.find((c) => c.group_id === activeGroupId);

  const filteredProducts = useMemo(() => {
    const nonMerch = products.filter((p) => p.type !== 'Merch' && p.is_active !== false);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return nonMerch.filter(
        (p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
      );
    }
    if (activeCategoryObj?.group_code === 'baru') {
      return nonMerch.filter((p) => p.badge === 'New');
    }
    return nonMerch.filter((p) => p.category_id === activeGroupId);
  }, [products, activeGroupId, activeCategoryObj, searchQuery]);

  const activeCategoryName =
    searchQuery.trim()
      ? `Hasil pencarian "${searchQuery}"`
      : activeCategoryObj?.group_name ?? 'Menu';

  return (
    <div className="space-y-4">
      {/* Category Tabs */}
      <div className="sticky top-[68px] md:top-[72px] z-20 bg-white/95 backdrop-blur-md border-b border-[#EAECEF] -mx-4 px-4 md:mx-0 md:px-0">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-center gap-6 overflow-x-auto no-scrollbar pt-2">
            {menuCats.map((cat) => {
              const isActive = !searchQuery.trim() && activeGroupId === cat.group_id;
              return (
                <button
                  key={cat.group_id}
                  onClick={() => {
                    setSearchQuery('');
                    setActiveGroupId(cat.group_id);
                  }}
                  className={`relative pb-3 text-sm whitespace-nowrap transition-colors ${
                    isActive
                      ? 'font-bold text-[#A67C52]'
                      : 'font-semibold text-[#1D1D1F] hover:text-[#A67C52]'
                  }`}
                >
                  {cat.group_name}
                  {isActive && (
                    <motion.div
                      layoutId="menu-category-underline"
                      className="absolute bottom-0 left-0 right-0 h-[3px] rounded-full bg-[#A67C52]"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="relative pb-2 md:pb-2 md:w-64">
            <Search className="w-4 h-4 text-[#6E7179] absolute left-3 top-1/2 -translate-y-1/2 -mt-1" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kopi atau makanan..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F7F7F8] border border-[#EAECEF] rounded-full focus:outline-none focus:border-[#A67C52]"
            />
          </div>
        </div>
      </div>

      {/* Section Title */}
      <div className="flex items-center justify-between pt-1">
        <h2 className="text-lg md:text-xl font-bold text-[#1D1D1F]">{activeCategoryName}</h2>
        <span className="text-xs text-[#6E7179]">{filteredProducts.length} menu tersedia</span>
      </div>

      {/* Responsive Product Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-5">
        {filteredProducts.map((product) => {
          const isFav = favorites.includes(product.id);
          return (
            <motion.div
              key={product.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={product.is_sold_out ? undefined : { y: -3 }}
              transition={{ duration: 0.2 }}
              onClick={() => !product.is_sold_out && onSelectProduct(product)}
              className={`group rounded-2xl p-3 border border-[var(--kk-border)] transition-all flex flex-col ${
                product.is_sold_out
                  ? 'bg-[#F7F7F8] opacity-65 cursor-not-allowed'
                  : 'bg-white cursor-pointer hover:shadow-md'
              }`}
            >
              <div className="relative flex items-center justify-center py-3 bg-[#FAFAFB] rounded-2xl mb-2.5 overflow-hidden">
                <ProductCupVisual
                  visual={product.visual}
                  name={product.name}
                  image={product.image}
                  className="w-28 h-28 md:w-32 md:h-32 group-hover:scale-105 transition-transform duration-300"
                />
                {product.is_sold_out && (
                  <span className="absolute inset-x-3 bottom-2 text-center text-[10px] font-bold uppercase tracking-wider py-1 rounded-lg bg-black/75 text-white">
                    Habis / Sold Out
                  </span>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFavorite(product.id);
                  }}
                  aria-label="Favorit"
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-white/90 backdrop-blur-xs shadow-xs"
                >
                  <Heart
                    className="w-3.5 h-3.5"
                    style={
                      isFav
                        ? { fill: 'var(--kk-red)', color: 'var(--kk-red)' }
                        : { color: '#6E7179' }
                    }
                  />
                </button>
              </div>

              {/* Badge with Icon + Text */}
              <div className="min-h-[24px] mb-1">
                {product.badge === 'New' && (
                  <span
                    className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md border"
                    style={{
                      backgroundColor: 'var(--kk-mint-bg)',
                      color: 'var(--kk-mint-text)',
                      borderColor: 'var(--kk-mint-text)',
                    }}
                  >
                    <Sparkles className="w-3 h-3" /> New
                  </span>
                )}
                {product.badge === 'Promo' && (
                  <span
                    className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md border"
                    style={{
                      backgroundColor: 'var(--kk-red-soft)',
                      color: 'var(--kk-red)',
                      borderColor: 'var(--kk-red)',
                    }}
                  >
                    <Tag className="w-3 h-3" /> Promo
                  </span>
                )}
                {product.badge === 'Best Seller' && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md border border-[#B45309] bg-[#FFF3E0] text-[#B45309]">
                    <Award className="w-3 h-3" /> Best Seller
                  </span>
                )}
              </div>

              <h3 className="font-bold text-sm md:text-[15px] text-[#1D1D1F] line-clamp-1">
                {product.name}
              </h3>

              <div className="flex items-center justify-between mt-1.5 pt-1">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-bold text-sm text-[#1D1D1F]">{formatRupiah(product.price)}</span>
                  {product.price_discount && (
                    <span className="text-[11px] text-[#6E7179] line-through">
                      {formatRupiah(product.price_discount)}
                    </span>
                  )}
                </div>
                {!product.is_sold_out && (
                  <span
                    className="w-7 h-7 rounded-full flex items-center justify-center transition-colors"
                    style={{
                      backgroundColor: 'var(--kk-red-soft)',
                      color: 'var(--kk-red)',
                    }}
                  >
                    <Plus className="w-4 h-4" />
                  </span>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
