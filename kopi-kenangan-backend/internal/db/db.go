package db

import (
	"context"
	_ "embed"
	"fmt"
	"net/url"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"kopi-kenangan-backend/internal/auth"
)

// EnsureDatabaseExists connects to the default postgres DB first to create target DB if missing.
func EnsureDatabaseExists(ctx context.Context, databaseURL string) error {
	u, err := url.Parse(databaseURL)
	if err != nil {
		return err
	}
	dbName := strings.TrimPrefix(u.Path, "/")
	if dbName == "" || dbName == "postgres" {
		return nil
	}

	adminURL := *u
	adminURL.Path = "/postgres"
	conn, err := pgx.Connect(ctx, adminURL.String())
	if err != nil {
		return fmt.Errorf("connect admin postgres: %w", err)
	}
	defer conn.Close(ctx)

	var exists bool
	err = conn.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM pg_database WHERE datname = $1)`, dbName).Scan(&exists)
	if err != nil {
		return err
	}
	if !exists {
		safeName := strings.ReplaceAll(dbName, `"`, `""`)
		_, err = conn.Exec(ctx, fmt.Sprintf(`CREATE DATABASE "%s"`, safeName))
		if err != nil {
			return fmt.Errorf("create database %s: %w", dbName, err)
		}
	}
	return nil
}

func Connect(ctx context.Context, databaseURL string) (*pgxpool.Pool, error) {
	if err := EnsureDatabaseExists(ctx, databaseURL); err != nil {
		// Log/continue if DB already exists or user lacks CREATEDB permission
		_ = err
	}

	cfg, err := pgxpool.ParseConfig(databaseURL)
	if err != nil {
		return nil, err
	}
	// Best-practice pool bounds
	cfg.MaxConns = 15
	cfg.MinConns = 2
	cfg.MaxConnLifetime = 30 * time.Minute
	cfg.MaxConnIdleTime = 5 * time.Minute

	pool, err := pgxpool.NewWithConfig(ctx, cfg)
	if err != nil {
		return nil, err
	}
	if err := pool.Ping(ctx); err != nil {
		pool.Close()
		return nil, err
	}
	return pool, nil
}

func MigrateAndSeed(ctx context.Context, pool *pgxpool.Pool, schemaSQL string) error {
	if _, err := pool.Exec(ctx, schemaSQL); err != nil {
		return fmt.Errorf("apply schema: %w", err)
	}

	if err := seedStore(ctx, pool); err != nil {
		return err
	}
	if err := seedCategoriesAndProducts(ctx, pool); err != nil {
		return err
	}
	if err := seedOptions(ctx, pool); err != nil {
		return err
	}
	if err := seedPromosAndVouchers(ctx, pool); err != nil {
		return err
	}
	if err := seedSettingsAndAdmin(ctx, pool); err != nil {
		return err
	}
	return nil
}

func seedStore(ctx context.Context, pool *pgxpool.Pool) error {
	_, err := pool.Exec(ctx, `
		INSERT INTO stores (code, name, alias, category, address, phone, latitude, longitude, distance_str, is_open, open_status, order_msg, open_time, close_time, waiting_time)
		VALUES ('RUKO.FUNF', 'Ruko Fünf', 'Encore Coffee Ruko Fünf', 'Shop House',
		        'Ruko Fünf, Blok A No. 5, Pusat Kuliner & Bisnis', '0817 9875 555',
		        '-6.902412', '107.669412', '0.2 KM', true,
		        'BUKA · Tutup pukul 22:00', 'Siap melayani Dine In & Pickup',
		        '07:00:00', '22:00:00', 8)
		ON CONFLICT (code) DO UPDATE SET alias = EXCLUDED.alias
	`)
	return err
}

func seedCategoriesAndProducts(ctx context.Context, pool *pgxpool.Pool) error {
	cats := []struct {
		code  string
		name  string
		order int
	}{
		{"promo", "Promo & Combo", 1},
		{"baru", "Baru!", 2},
		{"coffee", "Coffee", 3},
		{"non_coffee", "Non Coffee", 4},
		{"frappe", "Encore Frappe", 5},
		{"food", "Makanan", 6},
		{"merch", "Merchandise", 7},
	}

	catIDs := map[string]int64{}
	for _, c := range cats {
		var id int64
		err := pool.QueryRow(ctx, `
			INSERT INTO categories (code, name, sort_order)
			VALUES ($1, $2, $3)
			ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name
			RETURNING id
		`, c.code, c.name, c.order).Scan(&id)
		if err != nil {
			return err
		}
		catIDs[c.code] = id
	}

	products := []struct {
		catCode   string
		bundle    string
		ptype     string
		name      string
		desc      string
		price     int64
		discount  *int64
		badge     *string
		img       string
		fav       bool
		visual    string
		sortOrder int
	}{
		{"coffee", "BLB", "Drink", "Bluebericano", "Perpaduan segar espresso khas Encore Coffee dengan sirup blueberry yang manis-asam menyegarkan.", 19000, nil, ptrStr("New"), "/assets/products/bluebericano.jpg", true, `{"cupType":"iced-clear","topColor":"#4A2511","midColor":"#7B3F22","bottomColor":"#5B2A86"}`, 1},
		{"coffee", "STR", "Drink", "Strawbericano", "Americano dingin berpadu dengan kesegaran buah stroberi yang ringan dan aromatik.", 19000, nil, ptrStr("New"), "/assets/products/strawbericano.jpg", false, `{"cupType":"iced-clear","topColor":"#4A2511","midColor":"#8B3A2B","bottomColor":"#C81E32"}`, 2},
		{"coffee", "CCL", "Drink", "Creamy Cheesecake Latte", "Espresso signature dipadukan dengan susu creamy dan krim cheesecake gurih yang lembut.", 22000, nil, ptrStr("New"), "/assets/products/cheesecake-latte.jpg", false, `{"cupType":"iced-clear","topColor":"#6F3E22","midColor":"#D7B594","bottomColor":"#F5EFE6"}`, 3},
		{"coffee", "MCB", "Drink", "Mocha Caramel", "Perpaduan cokelat kaya rasa, saus karamel, dan espresso dengan sentuhan renyah karamel.", 26000, nil, nil, "/assets/products/mocha-caramel.jpg", false, `{"cupType":"iced-clear","topColor":"#7B4F37","midColor":"#5B3422","bottomColor":"#3A1E12"}`, 4},
		{"coffee", "KKM", "Drink", "Encore Aren Signature", "Kopi susu signature dengan gula aren asli Indonesia, manis lembut dan espresso seimbang khas Encore Coffee.", 18000, ptrInt64(24000), ptrStr("Best Seller"), "/assets/products/encore-signature-aren.jpg", true, `{"cupType":"iced-black","topColor":"#C59B6D","midColor":"#8B5A2B","bottomColor":"#231F20"}`, 5},
		{"coffee", "KLSK", "Drink", "Kopi Klasik", "Kopi lembut klasik khas Indonesia dengan rasa autentik yang menenangkan.", 15000, nil, nil, "/assets/products/kopi-klasik.jpg", false, `{"cupType":"iced-clear","topColor":"#A97850","midColor":"#C9A482","bottomColor":"#EAD7C3"}`, 6},
		{"coffee", "DSIS", "Drink", "Dua Shot Iced Shaken", "Double shot espresso dikocok dingin dengan susu segar dan sentuhan gula aren.", 24000, nil, ptrStr("Best Seller"), "/assets/products/dua-shot-shaken.jpg", false, `{"cupType":"iced-black"}`, 7},
		{"coffee", "OAT_KKM", "Drink", "Oatside Encore Aren", "Kopi susu gula aren signature dengan susu oat Oatside yang creamy dan plant-based.", 25000, nil, ptrStr("New"), "/assets/products/oatside-encore-aren.jpg", false, `{"cupType":"iced-clear"}`, 8},
		{"coffee", "HZL", "Drink", "Hazelnut Latte", "Espresso Arabica berpadu susu segar dan sirup hazelnut panggang yang wangi.", 24000, nil, nil, "/assets/products/hazelnut-latte.jpg", false, `{"cupType":"iced-clear"}`, 9},
		{"coffee", "SLT_C", "Drink", "Salted Caramel Latte", "Keseimbangan espresso lembut, susu segar, dan saus karamel gurih manis.", 25000, nil, nil, "/assets/products/salted-caramel-latte.jpg", false, `{"cupType":"iced-clear"}`, 10},
		{"non_coffee", "MTC", "Drink", "Matcha Espresso", "Matcha Jepang premium berlapis susu segar dan shot espresso yang seimbang.", 25000, nil, ptrStr("Best Seller"), "/assets/products/matcha-espresso.jpg", true, `{"cupType":"iced-clear","topColor":"#5C8D3E","midColor":"#79A852","bottomColor":"#4A2B18"}`, 11},
		{"non_coffee", "MBG", "Drink", "Milk Tea Bobba Gula Aren", "Teh susu creamy berpadu dengan boba kenyal dan sirup gula aren karamel.", 20000, nil, nil, "/assets/products/milk-tea-boba.jpg", false, `{"cupType":"iced-clear","topColor":"#D8B38E","midColor":"#B5835A","bottomColor":"#4E2A14"}`, 12},
		{"non_coffee", "MTC_L", "Drink", "Pure Matcha Latte", "Uji Matcha Jepang autentik dipadukan dengan susu segar dingin tanpa kopi.", 24000, nil, ptrStr("New"), "/assets/products/pure-matcha-latte.jpg", false, `{"cupType":"iced-clear"}`, 13},
		{"non_coffee", "DRK_CH", "Drink", "Belgian Dark Chocolate", "Minuman cokelat pekat premium dengan tekstur lembut dan rasa cokelat asli.", 24000, nil, nil, "/assets/products/belgian-dark-chocolate.jpg", false, `{"cupType":"iced-clear"}`, 14},
		{"non_coffee", "THAI_B", "Drink", "Thai Tea Boba", "Teh Thailand aromatik manis creamy lengkap dengan topping boba kenyal.", 22000, nil, nil, "/assets/products/thai-tea-boba.jpg", false, `{"cupType":"iced-clear"}`, 15},
		{"frappe", "FRP_CC", "Drink", "Caramel Macchiato Frappe", "Es blended lembut dengan aroma espresso, susu, dan drizzle karamel keemasan.", 29000, nil, ptrStr("Promo"), "/assets/products/caramel-frappe.jpg", false, `{"cupType":"frappe","topColor":"#FFF7EC","midColor":"#C58F5E","bottomColor":"#8B572A"}`, 16},
		{"frappe", "FRP_MC", "Drink", "Mocha Chip Frappe", "Ice blended cokelat espresso dengan cokelat chip renyah dan whipped cream.", 31000, nil, ptrStr("Best Seller"), "/assets/products/mocha-chip-frappe.jpg", false, `{"cupType":"frappe"}`, 17},
		{"frappe", "FRP_CH", "Drink", "Cheesecake Cream Frappe", "Frappe lembut rasa cheesecake gurih manis dengan topping krim keju.", 32000, nil, ptrStr("New"), "/assets/products/cheesecake-frappe.jpg", false, `{"cupType":"frappe"}`, 18},
		{"frappe", "FRP_MT", "Drink", "Matcha Cream Frappe", "Ice blended Uji Matcha segar dengan whipped cream lembut di atasnya.", 30000, nil, nil, "/assets/products/matcha-frappe.jpg", false, `{"cupType":"frappe"}`, 19},
		{"promo", "PDB_001", "Drink", "Combo Duo Encore", "2x Es Encore Aren Signature (Regular) lebih hemat untuk dinikmati berdua.", 32000, ptrInt64(48000), ptrStr("Promo"), "/assets/products/combo-duo-encore.jpg", false, `{"cupType":"iced-black","topColor":"#D42C36","midColor":"#8B5A2B","bottomColor":"#1E1E1E"}`, 20},
		{"promo", "CMB_BERI", "Drink", "Combo Segar Berry Duo", "1x Bluebericano + 1x Strawbericano dengan harga spesial Ruko Fünf.", 33000, ptrInt64(38000), ptrStr("Promo"), "/assets/products/combo-berry-duo.jpg", false, `{"cupType":"iced-clear"}`, 21},
		{"promo", "CMB_PAGI", "Drink", "Combo Ngopi & Roti", "1x Kopi Klasik (Regular) + 1x Roti Susu Gula Aren hangat.", 26000, ptrInt64(31000), ptrStr("Promo"), "/assets/products/combo-ngopi-roti.jpg", false, `{"cupType":"iced-clear"}`, 22},
		{"food", "ROT_01", "Food", "Roti Susu Gula Aren", "Roti panggang lembut dengan isian krim susu dan saus gula aren hangat.", 16000, nil, ptrStr("New"), "/assets/products/roti-gula-aren.jpg", false, `{"cupType":"food","topColor":"#D99B52","midColor":"#B87430","bottomColor":"#8B4F1C"}`, 23},
		{"food", "ROT_02", "Food", "Roti Martabak Cokelat Keju", "Roti empuk isi cokelat lumer dan keju parut gurih manis.", 18000, nil, ptrStr("Best Seller"), "/assets/products/roti-cokelat-keju.jpg", false, `{"cupType":"food"}`, 24},
		{"food", "ROT_03", "Food", "Butter Croissant", "Croissant renyah berlapis mentega Prancis, cocok teman ngopi pagi.", 22000, nil, nil, "/assets/products/butter-croissant.jpg", false, `{"cupType":"food"}`, 25},
		{"merch", "MRC_TUM_BLK", "Merch", "Encore Matte Tumbler 500ml", "Tumbler stainless steel double-wall menjaga suhu minuman dingin 12 jam dan panas 8 jam.", 149000, ptrInt64(179000), ptrStr("Best Seller"), "/assets/products/tumbler-matte-black.jpg", true, `{"cupType":"merch","topColor":"#1F1F23","midColor":"#2D2D34","bottomColor":"#D42C36"}`, 26},
		{"merch", "MRC_TUM_RED", "Merch", "Encore Terracotta Cup Tumbler", "Tumbler edisi khusus dengan emblem Encore Coffee dan sedotan reusable.", 119000, nil, ptrStr("New"), "/assets/products/tumbler-red.jpg", false, `{"cupType":"merch","topColor":"#D42C36","midColor":"#B51F28","bottomColor":"#FFFFFF"}`, 27},
		{"merch", "MRC_TUM_MIN", "Merch", "Encore Mini Travel Mug 350ml", "Travel mug ringkas anti-tumpah untuk dibawa ke kampus atau kantor.", 99000, ptrInt64(125000), ptrStr("Promo"), "/assets/products/tumbler-mini-espresso.jpg", false, `{"cupType":"merch"}`, 28},
	}

	for _, p := range products {
		_, err := pool.Exec(ctx, `
			INSERT INTO products (category_id, bundle_code, product_type, name, description, price, price_discount, badge, image_url, is_favorite, visual_json, sort_order)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12)
			ON CONFLICT (bundle_code) DO UPDATE SET
			  name = EXCLUDED.name,
			  description = EXCLUDED.description,
			  image_url = EXCLUDED.image_url
		`, catIDs[p.catCode], p.bundle, p.ptype, p.name, p.desc, p.price, p.discount, p.badge, p.img, p.fav, p.visual, p.sortOrder)
		if err != nil {
			return err
		}
	}
	return nil
}

func seedOptions(ctx context.Context, pool *pgxpool.Pool) error {
	sections := []struct {
		code  string
		title string
		otype int
		ctype string
		def   *int
		order int
		vals  []struct {
			code  int
			label string
			delta int64
		}
	}{
		{"temp", "Suhu", 111, "radio", ptrInt(1), 1, []struct {
			code  int
			label string
			delta int64
		}{{1, "Cold", 0}, {2, "Hot", 0}}},
		{"size", "Ukuran", 112, "radio", ptrInt(1), 2, []struct {
			code  int
			label string
			delta int64
		}{{1, "Regular", 0}, {2, "Large", 5000}}},
		{"ice", "Level Es", 114, "radio", ptrInt(1), 3, []struct {
			code  int
			label string
			delta int64
		}{{1, "Normal Ice", 0}, {2, "Less Ice", 0}, {3, "No Ice", 0}}},
		{"sugar", "Level Gula", 113, "radio", ptrInt(1), 4, []struct {
			code  int
			label string
			delta int64
		}{{1, "Normal Sugar", 0}, {2, "Less Sugar", 0}}},
		{"addons", "Ekstra Topping", 1000, "check", nil, 5, []struct {
			code  int
			label string
			delta int64
		}{{1003, "Extra Espresso", 5000}, {1004, "Gula Aren", 4000}, {1001, "Bubble", 5000}, {1005, "Oat Milk", 7000}}},
	}

	for _, s := range sections {
		var secID int64
		err := pool.QueryRow(ctx, `
			INSERT INTO product_option_sections (code, title, option_type, check_type, default_value, sort_order)
			VALUES ($1, $2, $3, $4, $5, $6)
			ON CONFLICT (code) DO UPDATE SET title = EXCLUDED.title
			RETURNING id
		`, s.code, s.title, s.otype, s.ctype, s.def, s.order).Scan(&secID)
		if err != nil {
			return err
		}
		for i, v := range s.vals {
			_, err := pool.Exec(ctx, `
				INSERT INTO product_option_values (section_id, value_code, label, price_delta, sort_order)
				VALUES ($1, $2, $3, $4, $5)
				ON CONFLICT (section_id, label) DO NOTHING
			`, secID, v.code, v.label, v.delta, i+1)
			if err != nil {
				return err
			}
		}
	}
	return nil
}

func seedPromosAndVouchers(ctx context.Context, pool *pgxpool.Pool) error {
	var promoCount int
	if err := pool.QueryRow(ctx, `SELECT count(*) FROM promos`).Scan(&promoCount); err != nil {
		return err
	}
	if promoCount == 0 {
		_, err := pool.Exec(ctx, `
			INSERT INTO promos (tag, title, subtitle, gradient_css, sort_order) VALUES
			('Menu Baru!', 'Segarnya Bluebericano & Strawbericano', 'Espresso khas berpadu buah beri segar mulai Rp19.000', 'from-[#3B2314] via-[#5B2A86] to-[#D42C36]', 1),
			('Promo Ruko Fünf', 'Pakai Kode FUNF10 & NGOPIHEMAT', 'Potongan langsung hingga Rp15.000 dengan pembayaran QRIS', 'from-[#1C1C1E] via-[#3A2E25] to-[#A67C52]', 2)
		`)
		if err != nil {
			return err
		}
	}

	// Migrate legacy voucher code if present
	_, _ = pool.Exec(ctx, `UPDATE vouchers SET code = 'ENCORE50' WHERE code = 'KENANGAN50' AND NOT EXISTS (SELECT 1 FROM vouchers WHERE code = 'ENCORE50')`)
	_, _ = pool.Exec(ctx, `DELETE FROM vouchers WHERE code = 'KENANGAN50'`)

	vouchers := []struct {
		code     string
		title    string
		desc     string
		discount int64
		minSpend int64
		valid    string
	}{
		{"ENCORE50", "Diskon Rp15.000 Menu Kopi", "Potongan langsung Rp15.000 untuk minimal belanja Rp30.000.", 15000, 30000, "31 Des 2026"},
		{"NGOPIHEMAT", "Potongan Rp5.000 Dine In & Pickup", "Berlaku untuk semua menu dengan minimal belanja Rp15.000.", 5000, 15000, "15 Des 2026"},
		{"FUNF10", "Spesial Ruko Fünf Rp10.000", "Diskon Rp10.000 khusus order di Ruko Fünf min. Rp25.000.", 10000, 25000, "31 Des 2026"},
	}
	for _, v := range vouchers {
		_, err := pool.Exec(ctx, `
			INSERT INTO vouchers (code, title, description, discount_amount, min_spend, valid_until)
			VALUES ($1, $2, $3, $4, $5, $6)
			ON CONFLICT (code) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description
		`, v.code, v.title, v.desc, v.discount, v.minSpend, v.valid)
		if err != nil {
			return err
		}
	}
	return nil
}

func seedSettingsAndAdmin(ctx context.Context, pool *pgxpool.Pool) error {
	settings := map[string]string{
		"tax_percent":        "10",
		"qris_merchant_name": "ENCORE COFFEE RUKO FUNF",
		"qris_nmid":          "ID1020039485712",
	}
	for k, v := range settings {
		if k == "qris_merchant_name" {
			_, err := pool.Exec(ctx, `
				INSERT INTO site_settings (setting_key, setting_value)
				VALUES ($1, $2)
				ON CONFLICT (setting_key) DO UPDATE SET setting_value = EXCLUDED.setting_value
			`, k, v)
			if err != nil {
				return err
			}
			continue
		}
		_, err := pool.Exec(ctx, `
			INSERT INTO site_settings (setting_key, setting_value)
			VALUES ($1, $2)
			ON CONFLICT (setting_key) DO NOTHING
		`, k, v)
		if err != nil {
			return err
		}
	}

	// Migrate legacy admin & demo user emails to Encore Coffee
	_, _ = pool.Exec(ctx, `UPDATE admin_users SET email = 'admin@encorecoffee.id', name = 'Admin Encore Ruko Fünf' WHERE email = 'admin@kopikenangan.id' AND NOT EXISTS (SELECT 1 FROM admin_users WHERE email = 'admin@encorecoffee.id')`)
	_, _ = pool.Exec(ctx, `UPDATE users SET email = 'dafi@encorecoffee.id' WHERE email = 'dafi@kopikenangan.id' AND NOT EXISTS (SELECT 1 FROM users WHERE email = 'dafi@encorecoffee.id')`)

	var count int
	if err := pool.QueryRow(ctx, `SELECT count(*) FROM admin_users`).Scan(&count); err != nil {
		return err
	}
	if count == 0 {
		hash, err := auth.HashPassword("admin123")
		if err != nil {
			return err
		}
		_, err = pool.Exec(ctx, `
			INSERT INTO admin_users (email, name, password_hash, role)
			VALUES ('admin@encorecoffee.id', 'Admin Encore Ruko Fünf', $1, 'super_admin')
		`, hash)
		if err != nil {
			return err
		}
	}

	// Seed 1 demo customer account if missing
	var userCount int
	if err := pool.QueryRow(ctx, `SELECT count(*) FROM users`).Scan(&userCount); err == nil && userCount == 0 {
		uHash, err := auth.HashPassword("kopi1234")
		if err != nil {
			return err
		}
		_, err = pool.Exec(ctx, `
			INSERT INTO users (name, email, phone, password_hash)
			VALUES ('Dafi Christian', 'dafi@encorecoffee.id', '081234567890', $1)
			ON CONFLICT (email) DO NOTHING
		`, uHash)
		if err != nil {
			return err
		}
	}
	return nil
}

func ptrStr(s string) *string { return &s }
func ptrInt64(n int64) *int64 { return &n }
func ptrInt(n int) *int { return &n }
