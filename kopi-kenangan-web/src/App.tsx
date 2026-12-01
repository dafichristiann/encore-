import { useState, useMemo, useEffect, useCallback } from 'react';
import { ArrowLeft, Eye, LogIn, MapPin, Moon, ShieldCheck, ShoppingBag, Sun } from 'lucide-react';
import type {
  ActiveOrder,
  CartItem,
  CategoryGroup,
  ColorVisionSettings,
  NavTab,
  OrderMode,
  PaymentMethod,
  Product,
  PromoBanner,
  Store,
  UserProfile,
  Voucher,
} from './types/api';
import {
  CATEGORY_GROUPS,
  COLOR_VISION_PRESETS,
  formatRupiah,
  MERCH_PRODUCTS,
  PRODUCTS,
  SINGLE_STORE,
  VOUCHERS,
} from './data/kopiKenanganData';
import { apiClient } from './services/apiClient';
import { ProductCustomizerModal } from './components/ProductCustomizerModal';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { ColorVisionModal } from './components/ColorVisionModal';
import { BerandaView } from './components/BerandaView';
import { MenuView } from './components/MenuView';
import { MerchView } from './components/MerchView';
import { SayaView } from './components/SayaView';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthPage, type AuthMode } from './components/AuthPage';
import { EncoreBadgeLogo, EncoreHorizontalLogo } from './components/EncoreLogo';
import { NavTabIcon } from './components/NavTabIcon';
import {
  computeColorMatrixValues,
  computeCssVars,
  FONT_SCALE_MAP,
  isMatrixFilterActive,
  normalizeColorVisionSettings,
  switchThemeMode,
} from './utils/colorAccessibility';

const COLOR_VISION_STORAGE_KEY = 'kk_color_vision_v2';

const NAV_ITEMS: {
  id: 'beranda' | 'menu' | 'merch' | 'saya';
  label: string;
}[] = [
  { id: 'beranda', label: 'Beranda' },
  { id: 'menu', label: 'Menu' },
  { id: 'merch', label: 'Merch' },
  { id: 'saya', label: 'Saya' },
];

function parseRoute(): { tab: NavTab; authMode: AuthMode } {
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  if (path === '/admin' || path.startsWith('/admin/')) {
    return { tab: 'admin', authMode: 'login' };
  }
  const hash = window.location.hash.replace('#', '').toLowerCase();
  if (hash === 'admin') return { tab: 'admin', authMode: 'login' };
  if (hash === 'masuk') return { tab: 'auth', authMode: 'login' };
  if (hash === 'daftar') return { tab: 'auth', authMode: 'register' };
  if (hash === 'lupa-akun') return { tab: 'auth', authMode: 'forgot' };
  if (hash === 'beranda' || hash === 'menu' || hash === 'merch' || hash === 'saya') {
    return { tab: hash, authMode: 'login' };
  }
  return { tab: 'menu', authMode: 'login' };
}

export function App() {
  const initialRoute = parseRoute();
  const [activeTab, setActiveTab] = useState<NavTab>(initialRoute.tab);
  const [returnTab, setReturnTab] = useState<NavTab>(
    initialRoute.tab === 'auth' || initialRoute.tab === 'admin' ? 'menu' : initialRoute.tab
  );
  const [isBackendOnline, setIsBackendOnline] = useState(false);

  const [selectedStore, setSelectedStore] = useState<Store>(SINGLE_STORE);
  const [categories, setCategories] = useState<CategoryGroup[]>(CATEGORY_GROUPS);
  const [products, setProducts] = useState<Product[]>([...PRODUCTS, ...MERCH_PRODUCTS]);
  const [promos, setPromos] = useState<PromoBanner[]>([]);
  const [vouchers, setVouchers] = useState<Voucher[]>(VOUCHERS);

  const [orderMode, setOrderMode] = useState<OrderMode>('pickup');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isColorModalOpen, setIsColorModalOpen] = useState(false);
  const [colorSettings, setColorSettings] = useState<ColorVisionSettings>(() => {
    try {
      const saved = localStorage.getItem(COLOR_VISION_STORAGE_KEY);
      return saved
        ? normalizeColorVisionSettings(JSON.parse(saved) as Partial<ColorVisionSettings>)
        : { ...COLOR_VISION_PRESETS.normal };
    } catch {
      return { ...COLOR_VISION_PRESETS.normal };
    }
  });
  const [customizingProduct, setCustomizingProduct] = useState<Product | null>(null);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [favorites, setFavorites] = useState<number[]>([1, 201, 205]);
  const [orders, setOrders] = useState<ActiveOrder[]>([]);

  // ── User Auth ─────────────────────────────────────────────────
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem('kk_user');
      return saved ? (JSON.parse(saved) as UserProfile) : null;
    } catch { return null; }
  });
  const [userToken, setUserToken] = useState<string>(() => localStorage.getItem('kk_token') || '');
  const [authMode, setAuthMode] = useState<AuthMode>(initialRoute.authMode);

  const navigateTab = useCallback((tab: NavTab) => {
    setActiveTab(tab);
    if (tab === 'admin') {
      if (window.location.pathname !== '/admin') {
        window.history.pushState(null, '', '/admin');
      }
      return;
    }
    if (tab !== 'auth') {
      setReturnTab(tab);
      const nextUrl = `/#${tab}`;
      if (window.location.pathname !== '/' || window.location.hash !== `#${tab}`) {
        window.history.pushState(null, '', nextUrl);
      }
    }
  }, []);

  const openAuthPage = useCallback((mode: AuthMode = 'login') => {
    setAuthMode(mode);
    setActiveTab((prev) => {
      if (prev !== 'auth' && prev !== 'admin') setReturnTab(prev);
      return 'auth';
    });
    const hashTarget = mode === 'register' ? '#daftar' : mode === 'forgot' ? '#lupa-akun' : '#masuk';
    if (window.location.pathname !== '/' || window.location.hash !== hashTarget) {
      window.history.pushState(null, '', `/${hashTarget}`);
    }
  }, []);

  const handleAuthModeChange = useCallback((mode: AuthMode) => {
    setAuthMode(mode);
    const hashTarget = mode === 'register' ? '#daftar' : mode === 'forgot' ? '#lupa-akun' : '#masuk';
    if (window.location.pathname !== '/' || window.location.hash !== hashTarget) {
      window.history.replaceState(null, '', `/${hashTarget}`);
    }
  }, []);

  useEffect(() => {
    const syncRoute = () => {
      const parsed = parseRoute();
      setActiveTab(parsed.tab);
      if (parsed.tab === 'auth') {
        setAuthMode(parsed.authMode);
      } else if (parsed.tab !== 'admin') {
        setReturnTab(parsed.tab);
      }
    };
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  const handleAuthSuccess = useCallback((token: string, user: UserProfile) => {
    setUserToken(token);
    setCurrentUser(user);
    localStorage.setItem('kk_token', token);
    localStorage.setItem('kk_user', JSON.stringify(user));
    navigateTab('saya');
  }, [navigateTab]);

  const handleLogout = useCallback(() => {
    setUserToken('');
    setCurrentUser(null);
    localStorage.removeItem('kk_token');
    localStorage.removeItem('kk_user');
  }, []);

  const handleUpdateProfile = useCallback(async (name: string, phone: string) => {
    if (!userToken) return;
    const res = await apiClient.userUpdateProfile(userToken, name, phone);
    if (res.user) {
      setCurrentUser(res.user);
      localStorage.setItem('kk_user', JSON.stringify(res.user));
    }
  }, [userToken]);
  // ─────────────────────────────────────────────────────────────

  const loadFromBackend = useCallback(async () => {
    try {
      const boot = await apiClient.bootstrap();
      setSelectedStore(boot.store);
      setCategories(boot.categories);
      setProducts(boot.products);
      setPromos(boot.promos);
      setVouchers(boot.vouchers);

      if (userToken) {
        try {
          const myOrdRes = await apiClient.userMyOrders(userToken);
          setOrders(myOrdRes.orders || []);
        } catch {
          // Token may be expired; clear session & fall back to guest list
          handleLogout();
          const ordRes = await apiClient.listOrders();
          setOrders(ordRes.orders || []);
        }
      } else {
        const ordRes = await apiClient.listOrders();
        setOrders(ordRes.orders || []);
      }

      setIsBackendOnline(true);
    } catch {
      setIsBackendOnline(false);
    }
  }, [userToken, handleLogout]);

  useEffect(() => {
    loadFromBackend();
  }, [loadFromBackend]);

  const activeOrder =
    orders.find((o) => o.status !== 'ORDER_COMPLETED' && o.status !== 'ORDER_CANCELLED') || null;
  const orderHistory = orders.filter((o) => o.id !== activeOrder?.id);

  const merchProducts = products.filter((p) => p.type === 'Merch' && p.is_active !== false);
  const totalCartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const totalCartPrice = cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

  const cssVars = useMemo(
    () => computeCssVars(colorSettings) as React.CSSProperties,
    [colorSettings]
  );

  const isRgbFiltered = useMemo(() => isMatrixFilterActive(colorSettings), [colorSettings]);
  const colorMatrixValues = useMemo(
    () => computeColorMatrixValues(colorSettings),
    [colorSettings]
  );

  useEffect(() => {
    try {
      localStorage.setItem(COLOR_VISION_STORAGE_KEY, JSON.stringify(colorSettings));
    } catch {
      // Ignore storage quota errors
    }
    const root = document.documentElement;
    const vars = computeCssVars(colorSettings);
    Object.entries(vars).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });
    root.style.fontSize = FONT_SCALE_MAP[colorSettings.fontScale]?.rootPercent ?? '100%';
    root.dataset.highContrast = colorSettings.highContrast ? 'true' : 'false';
    root.dataset.theme = colorSettings.themeMode;
    root.style.colorScheme = colorSettings.themeMode;
  }, [colorSettings]);

  const handleToggleTheme = useCallback(() => {
    setColorSettings((prev) => switchThemeMode(prev, prev.themeMode === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleToggleFavorite = (id: number) => {
    setFavorites((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleAddToCart = (item: CartItem) => {
    setCart((prev) => [...prev, item]);
  };

  const handleUpdateQty = (cartItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.cart_item_id === cartItemId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const handleRemoveItem = (cartItemId: string) => {
    setCart((prev) => prev.filter((i) => i.cart_item_id !== cartItemId));
  };

  const handleCheckout = async (
    payment: PaymentMethod,
    voucher: Voucher | null,
    discount: number,
    grandTotal: number
  ) => {
    if (isBackendOnline) {
      const created = await apiClient.createOrder(
        {
          customer_name: currentUser?.name || 'Pelanggan Web',
          order_mode: orderMode,
          voucher_code: voucher?.code || '',
          items: cart,
        },
        userToken || undefined
      );
      setOrders((prev) => [created, ...prev]);
      await loadFromBackend();
    } else {
      const fallbackOrder: ActiveOrder = {
        id: Date.now(),
        receipt_number: `EC-${Math.floor(100000 + Math.random() * 900000)}`,
        outlet_name: selectedStore.name,
        mode: orderMode,
        status: 'ORDER_WAITING_PAYMENT',
        status_title: 'Menunggu Pembayaran QRIS',
        status_desc: `Scan QRIS untuk menyelesaikan pesanan di ${selectedStore.name}.`,
        pickup_code: `EC-${Math.floor(100 + Math.random() * 900)}`,
        estimate_minutes: selectedStore.waiting_time,
        discount_amount: discount,
        voucher_code: voucher?.code,
        grand_total: grandTotal,
        items: cart,
        payment_name: payment.name,
        created_at: 'Baru saja',
      };
      setOrders((prev) => [fallbackOrder, ...prev]);
    }
    setCart([]);
    setIsCartOpen(false);
    navigateTab('saya');
  };

  const handleConfirmQrisPayment = async () => {
    if (!activeOrder) return;
    if (isBackendOnline) {
      await apiClient.payQRIS(activeOrder.id);
      await loadFromBackend();
      return;
    }
    setOrders((prev) =>
      prev.map((o) =>
        o.id === activeOrder.id
          ? {
              ...o,
              status: 'ORDER_PREPARING',
              status_title: 'Pesanan Sedang Dibuat',
              status_desc: `Pembayaran QRIS berhasil! Tunjukkan kode pickup ${o.pickup_code} di ${o.outlet_name}.`,
            }
          : o
      )
    );
  };

  return (
    <div
      style={{
        ...cssVars,
        backgroundColor: 'var(--kk-bg)',
        color: 'var(--kk-text)',
      }}
      className={`min-h-screen flex flex-col ${activeTab === 'auth' ? '' : 'pb-28 md:pb-10'}`}
    >
      {/* Dynamic SVG ColorMatrix Filter (RGB Channels + Warmth + Achromatopsia) */}
      <svg className="hidden" aria-hidden="true">
        <defs>
          <filter id="kk-rgb-filter">
            <feColorMatrix type="matrix" values={colorMatrixValues} />
          </filter>
        </defs>
      </svg>

      {activeTab === 'auth' ? (
        <div style={{ filter: isRgbFiltered ? 'url(#kk-rgb-filter)' : undefined }} className="flex-1 flex flex-col">
          <AuthPage
            initialMode={authMode}
            onModeChange={handleAuthModeChange}
            onBack={() => navigateTab(returnTab === 'auth' || returnTab === 'admin' ? 'menu' : returnTab)}
            backLabel={
              returnTab === 'saya'
                ? 'Kembali ke Saya'
                : returnTab === 'beranda'
                  ? 'Kembali ke Beranda'
                  : returnTab === 'merch'
                    ? 'Kembali ke Merch'
                    : 'Kembali ke Menu'
            }
            onAuthSuccess={handleAuthSuccess}
            onOpenColorVision={() => setIsColorModalOpen(true)}
            themeMode={colorSettings.themeMode}
            onToggleTheme={handleToggleTheme}
            selectedStore={selectedStore}
            vouchers={vouchers}
            isBackendOnline={isBackendOnline}
          />
        </div>
      ) : activeTab === 'admin' ? (
        <div style={{ filter: isRgbFiltered ? 'url(#kk-rgb-filter)' : undefined }} className="flex-1 flex flex-col">
          <header
            className="sticky top-0 z-30 backdrop-blur-md border-b border-[var(--kk-border)]"
            style={{ backgroundColor: 'var(--kk-card-bg)' }}
          >
            <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 md:h-20 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <EncoreHorizontalLogo className="h-9 md:h-10 w-auto shrink-0" />
                <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1D1D1F] text-white text-[11px] font-bold">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Portal Admin</span>
                </div>
                <span className="hidden md:inline text-xs font-medium truncate" style={{ color: 'var(--kk-muted)' }}>
                  {selectedStore.name}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={handleToggleTheme}
                  aria-label={colorSettings.themeMode === 'dark' ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Malam'}
                  title={colorSettings.themeMode === 'dark' ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Malam'}
                  className="flex items-center gap-1.5 px-2.5 lg:px-3 py-2 rounded-xl border border-[var(--kk-border)] text-xs font-bold transition-colors cursor-pointer"
                  style={{ backgroundColor: 'var(--kk-card-bg)', color: 'var(--kk-text)' }}
                >
                  {colorSettings.themeMode === 'dark' ? (
                    <Sun className="w-4 h-4 shrink-0" style={{ color: 'var(--kk-red)' }} aria-hidden="true" />
                  ) : (
                    <Moon className="w-4 h-4 shrink-0" style={{ color: 'var(--kk-red)' }} aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">
                    {colorSettings.themeMode === 'dark' ? 'Terang' : 'Malam'}
                  </span>
                </button>
                <button
                  onClick={() => setIsColorModalOpen(true)}
                  title="Preferensi Aksesibilitas Buta Warna & RGB"
                  className="flex items-center gap-1.5 px-2.5 lg:px-3 py-2 rounded-xl border border-[var(--kk-border)] text-xs font-bold transition-colors cursor-pointer"
                  style={{ backgroundColor: 'var(--kk-card-bg)', color: 'var(--kk-text)' }}
                >
                  <Eye className="w-4 h-4 shrink-0" style={{ color: 'var(--kk-red)' }} aria-hidden="true" />
                  <span className="hidden sm:inline">Buta Warna</span>
                </button>
                <a
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    navigateTab('menu');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--kk-border)] text-xs font-bold transition-colors cursor-pointer"
                  style={{ backgroundColor: 'var(--kk-surface)', color: 'var(--kk-text)' }}
                >
                  <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Storefront</span>
                </a>
              </div>
            </div>
          </header>

          <main className="max-w-7xl mx-auto w-full px-4 md:px-6 pt-5 pb-12 flex-1">
            <AdminDashboard
              onRefreshStorefront={loadFromBackend}
              isBackendOnline={isBackendOnline}
            />
          </main>
        </div>
      ) : (
        <>
          {/* Top Header */}
          <header
            style={{
              filter: isRgbFiltered ? 'url(#kk-rgb-filter)' : undefined,
              backgroundColor: 'var(--kk-card-bg)',
            }}
            className="sticky top-0 z-30 backdrop-blur-md border-b border-[var(--kk-border)]"
          >
            <div className="max-w-7xl mx-auto px-3 md:px-4 lg:px-6 h-[68px] md:h-[72px] flex items-center justify-between gap-2 lg:gap-3">
              {/* Brand Logo */}
              <button
                onClick={() => navigateTab('beranda')}
                aria-label="Encore Coffee Beranda"
                className="flex items-center shrink-0"
              >
                <span className="lg:hidden">
                  <EncoreBadgeLogo size={34} />
                </span>
                <span className="hidden lg:block">
                  <EncoreHorizontalLogo height={40} />
                </span>
              </button>

              {/* Single Outlet Pill */}
              <div
                className="flex-1 min-w-0 md:flex-initial md:min-w-[112px] md:max-w-[128px] lg:max-w-xs border border-[var(--kk-border)] rounded-2xl px-2.5 lg:px-3.5 py-2 shadow-xs flex items-center gap-2"
                style={{ backgroundColor: 'var(--kk-card-bg)' }}
              >
                <MapPin className="w-4 h-4 shrink-0" style={{ color: 'var(--kk-red)' }} aria-hidden="true" />
                <div className="min-w-0">
                  <div className="font-bold text-xs lg:text-sm truncate" style={{ color: 'var(--kk-text)' }}>
                    {selectedStore.name}
                  </div>
                  <div className="text-[10px] lg:text-[11px] truncate" style={{ color: 'var(--kk-muted)' }}>
                    {selectedStore.address}
                  </div>
                </div>
              </div>

              {/* Desktop Navigation Tabs (Beranda, Menu, Merch, Saya) */}
              <nav
                className="hidden md:flex items-center gap-0.5 lg:gap-1 p-1 rounded-2xl border border-[var(--kk-border)] shrink-0"
                style={{ backgroundColor: 'var(--kk-surface)' }}
              >
                {NAV_ITEMS.map((item) => {
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => navigateTab(item.id)}
                      className="px-2 lg:px-3.5 py-2 rounded-xl text-[11px] lg:text-xs font-bold flex items-center gap-1 lg:gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer"
                      style={{
                        backgroundColor: isActive ? 'var(--kk-card-bg)' : 'transparent',
                        color: isActive ? 'var(--kk-red)' : 'var(--kk-muted)',
                      }}
                    >
                      <NavTabIcon tab={item.id} active={isActive} className="w-4 h-4" />
                      {item.label}
                    </button>
                  );
                })}
              </nav>

              {/* Right Actions: Auth Shortcut + Color Vision Customizer + Cart */}
              <div className="flex items-center gap-2 shrink-0">
                {currentUser ? (
                  <button
                    onClick={() => navigateTab('saya')}
                    aria-label="Profil Saya"
                    title={currentUser.name}
                    className="p-2 md:px-3 md:py-2 rounded-2xl border border-[var(--kk-border)] flex items-center gap-1.5 text-xs font-bold"
                    style={{ backgroundColor: 'var(--kk-card-bg)', color: 'var(--kk-text)' }}
                  >
                    <span
                      className="w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0"
                      style={{ backgroundColor: 'var(--kk-red)', color: 'var(--kk-on-red)' }}
                    >
                      {currentUser.name.charAt(0).toUpperCase()}
                    </span>
                    <span className="hidden lg:inline max-w-[90px] truncate">{currentUser.name.split(' ')[0]}</span>
                  </button>
                ) : (
                  <button
                    onClick={() => openAuthPage('login')}
                    aria-label="Masuk atau Daftar"
                    title="Masuk / Daftar Akun"
                    className="p-2.5 md:px-3 md:py-2.5 rounded-2xl border border-[var(--kk-border)] flex items-center gap-1.5 text-xs font-bold"
                    style={{ backgroundColor: 'var(--kk-card-bg)', color: 'var(--kk-text)' }}
                  >
                    <LogIn className="w-4 h-4" style={{ color: 'var(--kk-red)' }} aria-hidden="true" />
                    <span className="hidden lg:inline">Masuk</span>
                  </button>
                )}

                <button
                  onClick={handleToggleTheme}
                  aria-label={colorSettings.themeMode === 'dark' ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Malam'}
                  title={colorSettings.themeMode === 'dark' ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Malam'}
                  className="p-2.5 rounded-2xl border border-[var(--kk-border)] flex items-center gap-1.5 text-xs font-bold"
                  style={{ backgroundColor: 'var(--kk-card-bg)', color: 'var(--kk-text)' }}
                >
                  {colorSettings.themeMode === 'dark' ? (
                    <Sun className="w-4 h-4" style={{ color: 'var(--kk-red)' }} aria-hidden="true" />
                  ) : (
                    <Moon className="w-4 h-4" style={{ color: 'var(--kk-red)' }} aria-hidden="true" />
                  )}
                  <span className="hidden xl:inline">
                    {colorSettings.themeMode === 'dark' ? 'Terang' : 'Malam'}
                  </span>
                </button>

                <button
                  onClick={() => setIsColorModalOpen(true)}
                  aria-label="Pengaturan Buta Warna & RGB"
                  title="Pengaturan Buta Warna & RGB"
                  className="p-2.5 rounded-2xl border border-[var(--kk-border)] flex items-center gap-1.5 text-xs font-bold"
                  style={{ backgroundColor: 'var(--kk-card-bg)', color: 'var(--kk-text)' }}
                >
                  <Eye className="w-4 h-4" style={{ color: 'var(--kk-red)' }} aria-hidden="true" />
                  <span className="hidden lg:inline">Warna</span>
                </button>

                <button
                  onClick={() => setIsCartOpen(true)}
                  aria-label="Buka Keranjang"
                  className="relative px-3 lg:px-3.5 py-2.5 rounded-2xl font-bold text-xs flex items-center gap-2 shadow-sm transition-all shrink-0"
                  style={{ backgroundColor: 'var(--kk-red)', color: 'var(--kk-on-red)' }}
                >
                  <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden lg:inline">
                    {totalCartCount > 0 ? formatRupiah(totalCartPrice) : 'Keranjang'}
                  </span>
                  {totalCartCount > 0 && (
                    <span
                      className="px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none"
                      style={{ backgroundColor: 'var(--kk-on-red)', color: 'var(--kk-red)' }}
                    >
                      {totalCartCount}
                    </span>
                  )}
                </button>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main
            style={{ filter: isRgbFiltered ? 'url(#kk-rgb-filter)' : undefined }}
            className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-6 pt-4 md:pt-6"
          >
            {activeTab === 'beranda' && (
              <BerandaView
                selectedStore={selectedStore}
                orderMode={orderMode}
                onChangeMode={setOrderMode}
                onNavigate={navigateTab}
                products={products}
                promos={promos}
                onSelectProduct={setCustomizingProduct}
                activeOrder={activeOrder}
                onOpenColorVision={() => setIsColorModalOpen(true)}
              />
            )}
            {activeTab === 'menu' && (
              <MenuView
                products={products}
                categories={categories}
                favorites={favorites}
                onToggleFavorite={handleToggleFavorite}
                onSelectProduct={setCustomizingProduct}
              />
            )}
            {activeTab === 'merch' && (
              <MerchView merchProducts={merchProducts} onSelectProduct={setCustomizingProduct} />
            )}
            {activeTab === 'saya' && (
              <SayaView
                activeOrder={activeOrder}
                orderHistory={orderHistory}
                onConfirmQrisPayment={handleConfirmQrisPayment}
                onOpenColorVision={() => setIsColorModalOpen(true)}
                onOpenAuth={openAuthPage}
                onLogout={handleLogout}
                onUpdateProfile={handleUpdateProfile}
                currentUser={currentUser}
                isBackendOnline={isBackendOnline}
              />
            )}
          </main>

          {/* Mobile Floating Status Bar */}
          {(totalCartCount > 0 || activeOrder) && (
            <div
              style={{ filter: isRgbFiltered ? 'url(#kk-rgb-filter)' : undefined }}
              className="md:hidden fixed bottom-[72px] left-0 right-0 z-30 px-3"
            >
              <button
                type="button"
                onClick={() => (totalCartCount > 0 ? setIsCartOpen(true) : navigateTab('saya'))}
                className="w-full text-left backdrop-blur-md border border-[var(--kk-border)] rounded-2xl px-4 py-2.5 shadow-lg flex items-center justify-between gap-3 cursor-pointer"
                style={{ backgroundColor: 'var(--kk-card-bg)', color: 'var(--kk-text)' }}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-4 h-4 rounded-full border-4 inline-block"
                    style={{ borderColor: 'var(--kk-teal)', backgroundColor: 'var(--kk-card-bg)' }}
                  />
                  <span className="font-bold text-sm" style={{ color: 'var(--kk-text)' }}>
                    {orderMode === 'dine_in' ? 'Dine In' : 'Pickup'}
                  </span>
                </div>
                <div className="text-right min-w-0">
                  <div className="font-bold text-xs truncate" style={{ color: 'var(--kk-text)' }}>
                    {totalCartCount > 0
                      ? `${totalCartCount} Item · ${formatRupiah(totalCartPrice)}`
                      : activeOrder?.status_title}
                  </div>
                  <div className="text-[11px] truncate" style={{ color: 'var(--kk-muted)' }}>
                    @ {selectedStore.name}
                  </div>
                </div>
              </button>
            </div>
          )}

          {/* Mobile Bottom Navigation Bar */}
          <nav
            style={{
              filter: isRgbFiltered ? 'url(#kk-rgb-filter)' : undefined,
              backgroundColor: 'var(--kk-card-bg)',
            }}
            className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--kk-border)] h-[68px] px-2 flex items-center justify-around"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => navigateTab(item.id)}
                  className="relative flex flex-col items-center justify-center w-16 h-full"
                >
                  <div
                    className={`flex items-center justify-center transition-all ${
                      isActive && item.id === 'menu'
                        ? '-mt-5 w-12 h-12 rounded-full border-4 shadow-md'
                        : 'w-7 h-7'
                    }`}
                    style={
                      isActive && item.id === 'menu'
                        ? { backgroundColor: 'var(--kk-red-soft)', borderColor: 'var(--kk-card-bg)' }
                        : undefined
                    }
                  >
                    <NavTabIcon tab={item.id} active={isActive} className="w-6 h-6" />
                  </div>
                  <span
                    className={`text-[11px] mt-0.5 ${isActive ? 'font-bold' : 'font-medium'}`}
                    style={{ color: isActive ? 'var(--kk-red)' : 'var(--kk-muted)' }}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Modals & Drawers */}
          <div style={{ filter: isRgbFiltered ? 'url(#kk-rgb-filter)' : undefined }}>
            <ProductCustomizerModal
              product={customizingProduct}
              onClose={() => setCustomizingProduct(null)}
              onAddToCart={handleAddToCart}
              isFavorite={customizingProduct ? favorites.includes(customizingProduct.id) : false}
              onToggleFavorite={handleToggleFavorite}
            />

            <CartCheckoutDrawer
              isOpen={isCartOpen}
              onClose={() => setIsCartOpen(false)}
              items={cart}
              vouchers={vouchers}
              onUpdateQty={handleUpdateQty}
              onRemoveItem={handleRemoveItem}
              selectedStore={selectedStore}
              orderMode={orderMode}
              onChangeMode={setOrderMode}
              onCheckout={handleCheckout}
              isBackendOnline={isBackendOnline}
            />
          </div>
        </>
      )}

      <ColorVisionModal
        isOpen={isColorModalOpen}
        onClose={() => setIsColorModalOpen(false)}
        settings={colorSettings}
        onChange={setColorSettings}
      />
    </div>
  );
}

export default App;
