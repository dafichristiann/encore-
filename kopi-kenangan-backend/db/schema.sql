-- Kopi Kenangan Web + Admin PostgreSQL Schema
-- Mengikuti best practices PostgreSQL: bigint identity PK, text, timestamptz, check constraints, dan indexed foreign keys.

CREATE TABLE IF NOT EXISTS stores (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  alias text NOT NULL,
  category text NOT NULL DEFAULT 'Shop House',
  address text NOT NULL,
  phone text NOT NULL DEFAULT '',
  latitude text NOT NULL DEFAULT '',
  longitude text NOT NULL DEFAULT '',
  distance_str text NOT NULL DEFAULT '0.2 KM',
  is_open boolean NOT NULL DEFAULT true,
  open_status text NOT NULL DEFAULT 'BUKA · Tutup pukul 22:00',
  order_msg text NOT NULL DEFAULT 'Siap melayani Dine In & Pickup',
  open_time text NOT NULL DEFAULT '07:00:00',
  close_time text NOT NULL DEFAULT '22:00:00',
  waiting_time integer NOT NULL DEFAULT 8 CHECK (waiting_time >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS categories (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  category_id bigint NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  bundle_code text NOT NULL UNIQUE,
  product_type text NOT NULL CHECK (product_type IN ('Drink', 'Food', 'Merch')),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  price bigint NOT NULL CHECK (price >= 0),
  price_discount bigint CHECK (price_discount IS NULL OR price_discount >= 0),
  badge text CHECK (badge IS NULL OR badge IN ('New', 'Best Seller', 'Promo')),
  image_url text NOT NULL DEFAULT '',
  is_favorite boolean NOT NULL DEFAULT false,
  is_sold_out boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  visual_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS products_category_id_idx ON products (category_id);
CREATE INDEX IF NOT EXISTS products_active_type_idx ON products (is_active, product_type);

CREATE TABLE IF NOT EXISTS product_option_sections (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code text NOT NULL UNIQUE,
  title text NOT NULL,
  option_type integer NOT NULL,
  check_type text NOT NULL CHECK (check_type IN ('radio', 'check')),
  default_value integer,
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS product_option_values (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  section_id bigint NOT NULL REFERENCES product_option_sections(id) ON DELETE CASCADE,
  value_code integer NOT NULL,
  label text NOT NULL,
  price_delta bigint NOT NULL DEFAULT 0 CHECK (price_delta >= 0),
  sort_order integer NOT NULL DEFAULT 0,
  UNIQUE (section_id, label)
);

CREATE INDEX IF NOT EXISTS product_option_values_section_id_idx ON product_option_values (section_id);

CREATE TABLE IF NOT EXISTS promos (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tag text NOT NULL,
  title text NOT NULL,
  subtitle text NOT NULL,
  gradient_css text NOT NULL DEFAULT 'from-[#3B2314] via-[#5B2A86] to-[#D42C36]',
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS vouchers (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  discount_amount bigint NOT NULL CHECK (discount_amount > 0),
  min_spend bigint NOT NULL DEFAULT 0 CHECK (min_spend >= 0),
  valid_until text NOT NULL DEFAULT '31 Des 2026',
  usage_limit integer NOT NULL DEFAULT 1000 CHECK (usage_limit >= 0),
  used_count integer NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ==================== USER AUTH ====================
CREATE TABLE IF NOT EXISTS users (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  phone text NOT NULL DEFAULT '',
  password_hash text NOT NULL,
  reset_code text NOT NULL DEFAULT '',
  reset_expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS users_email_idx ON users (email);
-- ===================================================

CREATE TABLE IF NOT EXISTS orders (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  receipt_number text NOT NULL UNIQUE,
  store_id bigint NOT NULL REFERENCES stores(id) ON DELETE RESTRICT,
  user_id bigint REFERENCES users(id) ON DELETE SET NULL,
  customer_name text NOT NULL DEFAULT 'Pelanggan Web',
  order_mode text NOT NULL CHECK (order_mode IN ('pickup', 'dine_in')),
  status text NOT NULL CHECK (status IN ('ORDER_WAITING_PAYMENT', 'ORDER_PREPARING', 'ORDER_READY', 'ORDER_COMPLETED', 'ORDER_CANCELLED')),
  status_title text NOT NULL,
  status_desc text NOT NULL DEFAULT '',
  pickup_code text NOT NULL,
  estimate_minutes integer NOT NULL DEFAULT 8,
  voucher_code text,
  subtotal bigint NOT NULL CHECK (subtotal >= 0),
  delivery_fee bigint NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0),
  discount_amount bigint NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  tax_amount bigint NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
  grand_total bigint NOT NULL CHECK (grand_total >= 0),
  payment_method text NOT NULL DEFAULT 'QRIS',
  qris_payload text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Add user_id to existing orders table if it doesn't have it yet
ALTER TABLE orders ADD COLUMN IF NOT EXISTS user_id bigint REFERENCES users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS orders_store_id_idx ON orders (store_id);
CREATE INDEX IF NOT EXISTS orders_user_id_idx ON orders (user_id);
CREATE INDEX IF NOT EXISTS orders_status_created_idx ON orders (status, created_at DESC);

CREATE TABLE IF NOT EXISTS order_items (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id bigint NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id bigint REFERENCES products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  image_url text NOT NULL DEFAULT '',
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_price bigint NOT NULL CHECK (unit_price >= 0),
  subtitle text NOT NULL DEFAULT '',
  note text NOT NULL DEFAULT '',
  selected_options jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS order_items_order_id_idx ON order_items (order_id);
CREATE INDEX IF NOT EXISTS order_items_product_id_idx ON order_items (product_id);

CREATE TABLE IF NOT EXISTS site_settings (
  setting_key text PRIMARY KEY,
  setting_value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS admin_users (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email text NOT NULL UNIQUE,
  name text NOT NULL,
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'super_admin',
  created_at timestamptz NOT NULL DEFAULT now()
);
