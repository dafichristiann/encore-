package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"
	"kopi-kenangan-backend/internal/auth"
)

type AdminHandler struct {
	Pool      *pgxpool.Pool
	JWTSecret string
}

func (h *AdminHandler) Login(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid login body")
		return
	}

	var id int64
	var email, name, hash, role string
	err := h.Pool.QueryRow(r.Context(), `
		SELECT id, email, name, password_hash, role FROM admin_users WHERE lower(email) = lower($1)
	`, strings.TrimSpace(req.Email)).Scan(&id, &email, &name, &hash, &role)
	if err != nil || !auth.CheckPassword(hash, req.Password) {
		writeError(w, http.StatusUnauthorized, "Email atau password admin salah")
		return
	}

	token, err := auth.SignToken(auth.Claims{
		AdminID: id,
		Email:   email,
		Name:    name,
		Role:    role,
	}, h.JWTSecret)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal membuat token")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"token": token,
		"admin": map[string]any{"id": id, "email": email, "name": name, "role": role},
	})
}

func (h *AdminHandler) Dashboard(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	var totalRevenue int64
	var totalOrders, waitingPayment, preparing, readyOrders, activeProducts, soldOutProducts, activeVouchers int

	_ = h.Pool.QueryRow(ctx, `
		SELECT COALESCE(SUM(grand_total), 0), COUNT(*)
		FROM orders WHERE status <> 'ORDER_CANCELLED'
	`).Scan(&totalRevenue, &totalOrders)

	_ = h.Pool.QueryRow(ctx, `SELECT COUNT(*) FROM orders WHERE status = 'ORDER_WAITING_PAYMENT'`).Scan(&waitingPayment)
	_ = h.Pool.QueryRow(ctx, `SELECT COUNT(*) FROM orders WHERE status = 'ORDER_PREPARING'`).Scan(&preparing)
	_ = h.Pool.QueryRow(ctx, `SELECT COUNT(*) FROM orders WHERE status = 'ORDER_READY'`).Scan(&readyOrders)
	_ = h.Pool.QueryRow(ctx, `SELECT COUNT(*) FROM products WHERE is_active = true`).Scan(&activeProducts)
	_ = h.Pool.QueryRow(ctx, `SELECT COUNT(*) FROM products WHERE is_sold_out = true AND is_active = true`).Scan(&soldOutProducts)
	_ = h.Pool.QueryRow(ctx, `SELECT COUNT(*) FROM vouchers WHERE is_active = true`).Scan(&activeVouchers)

	orders, err := fetchOrders(ctx, h.Pool, 50)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memuat orders")
		return
	}

	// All products (including inactive/sold out) for admin table
	pRows, err := h.Pool.Query(ctx, `
		SELECT p.id, p.category_id, c.name, p.bundle_code, p.product_type, p.name, p.description,
		       p.price, p.price_discount, p.badge, p.image_url, p.is_favorite, p.is_sold_out, p.is_active,
		       p.sort_order, p.visual_json
		FROM products p
		JOIN categories c ON c.id = p.category_id
		ORDER BY p.sort_order ASC, p.id ASC
	`)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memuat produk")
		return
	}
	defer pRows.Close()

	products := []ProductDTO{}
	for pRows.Next() {
		var p ProductDTO
		if err := pRows.Scan(
			&p.ID, &p.CategoryID, &p.Category, &p.BundleCode, &p.Type, &p.Name, &p.Description,
			&p.Price, &p.PriceDiscount, &p.Badge, &p.Image, &p.IsFavorite, &p.IsSoldOut, &p.IsActive,
			&p.SortOrder, &p.Visual,
		); err != nil {
			writeError(w, http.StatusInternalServerError, "gagal scan produk")
			return
		}
		products = append(products, p)
	}

	catRows, err := h.Pool.Query(ctx, `SELECT id, code, name, sort_order, is_active FROM categories ORDER BY sort_order ASC, id ASC`)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memuat kategori")
		return
	}
	defer catRows.Close()
	categories := []CategoryDTO{}
	for catRows.Next() {
		var c CategoryDTO
		if err := catRows.Scan(&c.GroupID, &c.GroupCode, &c.GroupName, &c.SortOrder, &c.IsActive); err != nil {
			writeError(w, http.StatusInternalServerError, "gagal scan kategori")
			return
		}
		categories = append(categories, c)
	}

	vRows, err := h.Pool.Query(ctx, `SELECT id, code, title, description, discount_amount, min_spend, valid_until, usage_limit, used_count, is_active FROM vouchers ORDER BY id ASC`)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memuat voucher")
		return
	}
	defer vRows.Close()
	vouchers := []VoucherDTO{}
	for vRows.Next() {
		var v VoucherDTO
		if err := vRows.Scan(&v.ID, &v.Code, &v.Title, &v.Description, &v.DiscountAmount, &v.MinSpend, &v.ValidUntil, &v.UsageLimit, &v.UsedCount, &v.IsActive); err != nil {
			writeError(w, http.StatusInternalServerError, "gagal scan voucher")
			return
		}
		vouchers = append(vouchers, v)
	}

	prRows, err := h.Pool.Query(ctx, `SELECT id, tag, title, subtitle, gradient_css, is_active, sort_order FROM promos ORDER BY sort_order ASC, id ASC`)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memuat promo")
		return
	}
	defer prRows.Close()
	promos := []PromoDTO{}
	for prRows.Next() {
		var pr PromoDTO
		if err := prRows.Scan(&pr.ID, &pr.Tag, &pr.Title, &pr.Subtitle, &pr.GradientCSS, &pr.IsActive, &pr.SortOrder); err != nil {
			writeError(w, http.StatusInternalServerError, "gagal scan promo")
			return
		}
		promos = append(promos, pr)
	}

	var store StoreDTO
	_ = h.Pool.QueryRow(ctx, `
		SELECT id, code, name, alias, category, address, phone, latitude, longitude, distance_str,
		       is_open, open_status, order_msg, open_time, close_time, waiting_time
		FROM stores ORDER BY id ASC LIMIT 1
	`).Scan(
		&store.ID, &store.Code, &store.Name, &store.Alias, &store.Category,
		&store.Address, &store.Phone, &store.Latitude, &store.Longitude, &store.DistanceStr,
		&store.IsOpen, &store.OpenStatus, &store.OrderMsg, &store.Open, &store.Close, &store.WaitingTime,
	)

	settings, _ := loadSettingsMap(ctx, h.Pool)

	writeJSON(w, http.StatusOK, map[string]any{
		"stats": map[string]any{
			"total_revenue":     totalRevenue,
			"total_orders":      totalOrders,
			"waiting_payment":   waitingPayment,
			"preparing_orders":  preparing,
			"ready_orders":      readyOrders,
			"active_products":   activeProducts,
			"sold_out_products": soldOutProducts,
			"active_vouchers":   activeVouchers,
		},
		"store":      store,
		"categories": categories,
		"products":   products,
		"vouchers":   vouchers,
		"promos":     promos,
		"orders":     orders,
		"settings":   settings,
	})
}

func (h *AdminHandler) UpdateOrderStatus(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		writeError(w, http.StatusBadRequest, "invalid order id")
		return
	}
	var req struct {
		Status string `json:"status"`
	}
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid body")
		return
	}

	titles := map[string]string{
		"ORDER_WAITING_PAYMENT": "Menunggu Pembayaran QRIS",
		"ORDER_PREPARING":       "Pesanan Sedang Dibuat",
		"ORDER_READY":           "Pesanan Siap Diambil",
		"ORDER_COMPLETED":       "Pesanan Selesai",
		"ORDER_CANCELLED":       "Pesanan Dibatalkan",
	}
	descs := map[string]string{
		"ORDER_WAITING_PAYMENT": "Menunggu konfirmasi pembayaran QRIS.",
		"ORDER_PREPARING":       "Barista Ruko Fünf sedang meracik pesananmu.",
		"ORDER_READY":           "Silakan ambil pesanan di meja pickup Ruko Fünf.",
		"ORDER_COMPLETED":       "Terima kasih sudah memesan di Encore Coffee.",
		"ORDER_CANCELLED":       "Pesanan telah dibatalkan oleh admin.",
	}
	title, ok := titles[req.Status]
	if !ok {
		writeError(w, http.StatusBadRequest, "status tidak valid")
		return
	}

	tag, err := h.Pool.Exec(r.Context(), `
		UPDATE orders SET status = $1, status_title = $2, status_desc = $3, updated_at = now() WHERE id = $4
	`, req.Status, title, descs[req.Status], id)
	if err != nil || tag.RowsAffected() == 0 {
		writeError(w, http.StatusBadRequest, "gagal memperbarui status pesanan")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"ok": true})
}

type productReq struct {
	CategoryID    int64   `json:"category_id"`
	BundleCode    string  `json:"bundle_code"`
	Type          string  `json:"type"`
	Name          string  `json:"name"`
	Description   string  `json:"description"`
	Price         int64   `json:"price"`
	PriceDiscount *int64  `json:"price_discount"`
	Badge         *string `json:"badge"`
	Image         string  `json:"image"`
	IsSoldOut     bool    `json:"is_sold_out"`
	IsActive      bool    `json:"is_active"`
	SortOrder     int     `json:"sort_order"`
}

func (h *AdminHandler) CreateProduct(w http.ResponseWriter, r *http.Request) {
	var req productReq
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid product payload")
		return
	}
	if req.Name == "" || req.BundleCode == "" || req.Price < 0 {
		writeError(w, http.StatusBadRequest, "nama, kode bundle, dan harga wajib diisi")
		return
	}
	if req.Type == "" {
		req.Type = "Drink"
	}
	if req.Image == "" {
		req.Image = "/assets/products/encore-signature-aren.jpg"
	}
	var badge *string
	if req.Badge != nil && strings.TrimSpace(*req.Badge) != "" {
		b := strings.TrimSpace(*req.Badge)
		badge = &b
	}

	var id int64
	err := h.Pool.QueryRow(r.Context(), `
		INSERT INTO products (category_id, bundle_code, product_type, name, description, price, price_discount, badge, image_url, is_sold_out, is_active, visual_json, sort_order)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, '{"cupType":"iced-clear"}'::jsonb, $12)
		RETURNING id
	`, req.CategoryID, strings.ToUpper(req.BundleCode), req.Type, req.Name, req.Description, req.Price, req.PriceDiscount, badge, req.Image, req.IsSoldOut, req.IsActive, req.SortOrder).Scan(&id)
	if err != nil {
		writeError(w, http.StatusBadRequest, "gagal menambah produk: "+err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, map[string]any{"id": id})
}

func (h *AdminHandler) UpdateProduct(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		writeError(w, http.StatusBadRequest, "invalid product id")
		return
	}
	var req productReq
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid product payload")
		return
	}
	var badge *string
	if req.Badge != nil && strings.TrimSpace(*req.Badge) != "" {
		b := strings.TrimSpace(*req.Badge)
		badge = &b
	}

	_, err = h.Pool.Exec(r.Context(), `
		UPDATE products
		SET category_id = $1, bundle_code = $2, product_type = $3, name = $4, description = $5,
		    price = $6, price_discount = $7, badge = $8, image_url = $9, is_sold_out = $10,
		    is_active = $11, sort_order = $12, updated_at = now()
		WHERE id = $13
	`, req.CategoryID, strings.ToUpper(req.BundleCode), req.Type, req.Name, req.Description,
		req.Price, req.PriceDiscount, badge, req.Image, req.IsSoldOut, req.IsActive, req.SortOrder, id)
	if err != nil {
		writeError(w, http.StatusBadRequest, "gagal mengubah produk: "+err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"ok": true})
}

func (h *AdminHandler) DeleteProduct(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		writeError(w, http.StatusBadRequest, "invalid product id")
		return
	}
	if _, err := h.Pool.Exec(r.Context(), `DELETE FROM products WHERE id = $1`, id); err != nil {
		writeError(w, http.StatusBadRequest, "gagal menghapus produk")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"ok": true})
}

func (h *AdminHandler) UpsertCategory(w http.ResponseWriter, r *http.Request) {
	var req struct {
		ID        int64  `json:"id"`
		Code      string `json:"code"`
		Name      string `json:"name"`
		SortOrder int    `json:"sort_order"`
		IsActive  bool   `json:"is_active"`
	}
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid category payload")
		return
	}
	if req.ID > 0 {
		_, err := h.Pool.Exec(r.Context(), `
			UPDATE categories SET code = $1, name = $2, sort_order = $3, is_active = $4 WHERE id = $5
		`, strings.ToLower(req.Code), req.Name, req.SortOrder, req.IsActive, req.ID)
		if err != nil {
			writeError(w, http.StatusBadRequest, err.Error())
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"ok": true})
		return
	}
	var newID int64
	err := h.Pool.QueryRow(r.Context(), `
		INSERT INTO categories (code, name, sort_order, is_active) VALUES ($1, $2, $3, $4) RETURNING id
	`, strings.ToLower(req.Code), req.Name, req.SortOrder, req.IsActive).Scan(&newID)
	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, map[string]any{"id": newID})
}

func (h *AdminHandler) DeleteCategory(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		writeError(w, http.StatusBadRequest, "invalid category id")
		return
	}
	if _, err := h.Pool.Exec(r.Context(), `DELETE FROM categories WHERE id = $1`, id); err != nil {
		writeError(w, http.StatusBadRequest, "kategori masih digunakan oleh produk")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"ok": true})
}

func (h *AdminHandler) UpsertVoucher(w http.ResponseWriter, r *http.Request) {
	var req struct {
		ID             int64  `json:"id"`
		Code           string `json:"code"`
		Title          string `json:"title"`
		Description    string `json:"description"`
		DiscountAmount int64  `json:"discountAmount"`
		MinSpend       int64  `json:"minSpend"`
		ValidUntil     string `json:"validUntil"`
		UsageLimit     int    `json:"usage_limit"`
		IsActive       bool   `json:"is_active"`
	}
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid voucher payload")
		return
	}
	code := strings.ToUpper(strings.TrimSpace(req.Code))
	if req.ID > 0 {
		_, err := h.Pool.Exec(r.Context(), `
			UPDATE vouchers
			SET code = $1, title = $2, description = $3, discount_amount = $4, min_spend = $5,
			    valid_until = $6, usage_limit = $7, is_active = $8
			WHERE id = $9
		`, code, req.Title, req.Description, req.DiscountAmount, req.MinSpend, req.ValidUntil, req.UsageLimit, req.IsActive, req.ID)
		if err != nil {
			writeError(w, http.StatusBadRequest, err.Error())
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"ok": true})
		return
	}
	var newID int64
	err := h.Pool.QueryRow(r.Context(), `
		INSERT INTO vouchers (code, title, description, discount_amount, min_spend, valid_until, usage_limit, is_active)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id
	`, code, req.Title, req.Description, req.DiscountAmount, req.MinSpend, req.ValidUntil, req.UsageLimit, req.IsActive).Scan(&newID)
	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, map[string]any{"id": newID})
}

func (h *AdminHandler) DeleteVoucher(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		writeError(w, http.StatusBadRequest, "invalid voucher id")
		return
	}
	if _, err := h.Pool.Exec(r.Context(), `DELETE FROM vouchers WHERE id = $1`, id); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"ok": true})
}

func (h *AdminHandler) UpsertPromo(w http.ResponseWriter, r *http.Request) {
	var req struct {
		ID          int64  `json:"id"`
		Tag         string `json:"tag"`
		Title       string `json:"title"`
		Subtitle    string `json:"subtitle"`
		GradientCSS string `json:"gradient_css"`
		IsActive    bool   `json:"is_active"`
		SortOrder   int    `json:"sort_order"`
	}
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid promo payload")
		return
	}
	if req.GradientCSS == "" {
		req.GradientCSS = "from-[#3B2314] via-[#5B2A86] to-[#D42C36]"
	}
	if req.ID > 0 {
		_, err := h.Pool.Exec(r.Context(), `
			UPDATE promos SET tag = $1, title = $2, subtitle = $3, gradient_css = $4, is_active = $5, sort_order = $6 WHERE id = $7
		`, req.Tag, req.Title, req.Subtitle, req.GradientCSS, req.IsActive, req.SortOrder, req.ID)
		if err != nil {
			writeError(w, http.StatusBadRequest, err.Error())
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"ok": true})
		return
	}
	var newID int64
	err := h.Pool.QueryRow(r.Context(), `
		INSERT INTO promos (tag, title, subtitle, gradient_css, is_active, sort_order)
		VALUES ($1, $2, $3, $4, $5, $6) RETURNING id
	`, req.Tag, req.Title, req.Subtitle, req.GradientCSS, req.IsActive, req.SortOrder).Scan(&newID)
	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, map[string]any{"id": newID})
}

func (h *AdminHandler) DeletePromo(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		writeError(w, http.StatusBadRequest, "invalid promo id")
		return
	}
	if _, err := h.Pool.Exec(r.Context(), `DELETE FROM promos WHERE id = $1`, id); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"ok": true})
}

func (h *AdminHandler) UpdateStoreAndSettings(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Store struct {
			Name        string `json:"name"`
			Address     string `json:"address"`
			Phone       string `json:"phone"`
			IsOpen      bool   `json:"is_open"`
			OpenStatus  string `json:"open_status"`
			OrderMsg    string `json:"order_msg"`
			Open        string `json:"open"`
			Close       string `json:"close"`
			WaitingTime int    `json:"waiting_time"`
		} `json:"store"`
		Settings map[string]string `json:"settings"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid store/settings payload")
		return
	}

	ctx := r.Context()
	if req.Store.Name != "" {
		_, err := h.Pool.Exec(ctx, `
			UPDATE stores
			SET name = $1, address = $2, phone = $3, is_open = $4, open_status = $5,
			    order_msg = $6, open_time = $7, close_time = $8, waiting_time = $9, updated_at = now()
			WHERE id = (SELECT id FROM stores ORDER BY id ASC LIMIT 1)
		`, req.Store.Name, req.Store.Address, req.Store.Phone, req.Store.IsOpen, req.Store.OpenStatus,
			req.Store.OrderMsg, req.Store.Open, req.Store.Close, req.Store.WaitingTime)
		if err != nil {
			writeError(w, http.StatusBadRequest, "gagal update outlet: "+err.Error())
			return
		}
	}

	for k, v := range req.Settings {
		_, err := h.Pool.Exec(ctx, `
			INSERT INTO site_settings (setting_key, setting_value, updated_at)
			VALUES ($1, $2, now())
			ON CONFLICT (setting_key) DO UPDATE SET setting_value = EXCLUDED.setting_value, updated_at = now()
		`, k, v)
		if err != nil {
			writeError(w, http.StatusBadRequest, "gagal update pengaturan: "+err.Error())
			return
		}
	}

	writeJSON(w, http.StatusOK, map[string]any{"ok": true})
}
