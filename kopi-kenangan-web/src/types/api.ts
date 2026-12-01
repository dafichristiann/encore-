// TypeScript interfaces matching Golang + PostgreSQL backend & IMK Accessibility

export type OrderMode = 'pickup' | 'dine_in';

export type NavTab = 'beranda' | 'menu' | 'merch' | 'saya' | 'admin' | 'auth';

export type ColorBlindMode =
  | 'normal'
  | 'protanopia'
  | 'deuteranopia'
  | 'tritanopia'
  | 'achromatopsia'
  | 'eye_comfort'
  | 'dark_mode'
  | 'custom';

export type ThemeMode = 'light' | 'dark';
export type SurfaceTone = 'white' | 'warm_cream' | 'soft_gray' | 'dark_espresso' | 'dark_charcoal';
export type FontScale = 'normal' | 'large' | 'xlarge';

export interface ColorVisionSettings {
  mode: ColorBlindMode;
  themeMode: ThemeMode;
  redChannel: number;
  greenChannel: number;
  blueChannel: number;
  warmth: number;
  primaryAccent: string;
  successColor: string;
  infoColor: string;
  textColor: string;
  mutedTextColor: string;
  surfaceTone: SurfaceTone;
  fontScale: FontScale;
  highContrast: boolean;
}

// ── User Auth ──────────────────────────────────────────────
export interface UserProfile {
  id: number;
  name: string;
  email: string;
  phone: string;
  created_at: string;
}
// ───────────────────────────────────────────────────────────

export interface Store {
  id: number;
  code: string;
  name: string;
  alias: string;
  category: string;
  address: string;
  phone: string;
  latitude: string;
  longitude: string;
  distance_str: string;
  is_open: boolean;
  open_status: string;
  order_msg: string;
  open: string;
  close: string;
  waiting_time: number;
}

export interface ProductVisual {
  cupType: 'iced-clear' | 'iced-black' | 'hot-cup' | 'frappe' | 'food' | 'merch';
  topColor: string;
  midColor: string;
  bottomColor: string;
  accentNote?: string;
}

export interface Product {
  id: number;
  category_id: number;
  category: string;
  bundle_code: string;
  type: 'Drink' | 'Food' | 'Merch';
  name: string;
  description: string;
  price: number;
  price_base: number;
  price_tax: number;
  price_discount: number | null;
  badge?: 'New' | 'Best Seller' | 'Promo' | null;
  is_favorite: boolean;
  is_sold_out: boolean;
  is_active?: boolean;
  sort_order?: number;
  image?: string;
  visual: ProductVisual;
}

export interface CategoryGroup {
  group_id: number;
  group_code: string;
  group_name: string;
  sort_order?: number;
  is_active?: boolean;
}

export interface PromoBanner {
  id: number;
  tag: string;
  title: string;
  subtitle: string;
  gradient_css: string;
  is_active: boolean;
  sort_order: number;
}

export interface ProductOptionValue {
  id: number;
  label: string;
  priceDelta: number;
  iconUrl?: string;
}

export interface ProductOptionSection {
  id: string;
  title: string;
  option_type: number;
  check_type: 'radio' | 'check';
  values: ProductOptionValue[];
  defaultValue?: number;
}

export interface CartItem {
  cart_item_id: string;
  product: Product;
  quantity: number;
  selectedOptions: {
    temp?: string;
    size?: string;
    ice?: string;
    sugar?: string;
    addons: string[];
  };
  unitPrice: number;
  note: string;
  subtitle: string;
}

export interface Voucher {
  id: string | number;
  code: string;
  title: string;
  description: string;
  discountAmount: number;
  minSpend: number;
  validUntil: string;
  usage_limit?: number;
  used_count?: number;
  is_active?: boolean;
}

export interface PaymentMethod {
  code: number;
  id: string;
  name: string;
  subtitle: string;
  iconPath: string;
}

export interface OrderItemRecord {
  id: number;
  product_id: number | null;
  product_name: string;
  image: string;
  quantity: number;
  unit_price: number;
  subtitle: string;
  note: string;
}

export interface ActiveOrder {
  id: number;
  receipt_number: string;
  outlet_name: string;
  customer_name?: string;
  mode: OrderMode;
  status: 'ORDER_WAITING_PAYMENT' | 'ORDER_PREPARING' | 'ORDER_READY' | 'ORDER_COMPLETED' | 'ORDER_CANCELLED';
  status_title: string;
  status_desc: string;
  pickup_code: string;
  estimate_minutes: number;
  subtotal?: number;
  discount_amount: number;
  tax_amount?: number;
  voucher_code?: string | null;
  grand_total: number;
  items: CartItem[];
  order_items?: OrderItemRecord[];
  payment_name: string;
  qris_payload?: string;
  created_at: string;
}

export interface BootstrapResponse {
  store: Store;
  categories: CategoryGroup[];
  products: Product[];
  promos: PromoBanner[];
  vouchers: Voucher[];
  settings: Record<string, string>;
}

export interface AdminDashboardData {
  stats: {
    total_revenue: number;
    total_orders: number;
    waiting_payment: number;
    preparing_orders: number;
    ready_orders: number;
    active_products: number;
    sold_out_products: number;
    active_vouchers: number;
  };
  store: Store;
  categories: CategoryGroup[];
  products: Product[];
  vouchers: Voucher[];
  promos: PromoBanner[];
  orders: ActiveOrder[];
  settings: Record<string, string>;
}
