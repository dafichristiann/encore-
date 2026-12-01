package handlers

import (
	"encoding/json"
	"fmt"
	"math/rand"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"kopi-kenangan-backend/internal/auth"
)

type PublicHandler struct {
	Pool *pgxpool.Pool
}

type StoreDTO struct {
	ID          int64  `json:"id"`
	Code        string `json:"code"`
	Name        string `json:"name"`
	Alias       string `json:"alias"`
	Category    string `json:"category"`
	Address     string `json:"address"`
	Phone       string `json:"phone"`
	Latitude    string `json:"latitude"`
	Longitude   string `json:"longitude"`
	DistanceStr string `json:"distance_str"`
	IsOpen      bool   `json:"is_open"`
	OpenStatus  string `json:"open_status"`
	OrderMsg    string `json:"order_msg"`
	Open        string `json:"open"`
	Close       string `json:"close"`
	WaitingTime int    `json:"waiting_time"`
}

type CategoryDTO struct {
	GroupID   int64  `json:"group_id"`
	GroupCode string `json:"group_code"`
	GroupName string `json:"group_name"`
	SortOrder int    `json:"sort_order"`
	IsActive  bool   `json:"is_active"`
}

type ProductDTO struct {
	ID            int64           `json:"id"`
	CategoryID    int64           `json:"category_id"`
	Category      string          `json:"category"`
	BundleCode    string          `json:"bundle_code"`
	Type          string          `json:"type"`
	Name          string          `json:"name"`
	Description   string          `json:"description"`
	Price         int64           `json:"price"`
	PriceBase     int64           `json:"price_base"`
	PriceTax      int64           `json:"price_tax"`
	PriceDiscount *int64          `json:"price_discount"`
	Badge         *string         `json:"badge,omitempty"`
	Image         string          `json:"image"`
	IsFavorite    bool            `json:"is_favorite"`
	IsSoldOut     bool            `json:"is_sold_out"`
	IsActive      bool            `json:"is_active"`
	SortOrder     int             `json:"sort_order"`
	Visual        json.RawMessage `json:"visual"`
}

type PromoDTO struct {
	ID          int64  `json:"id"`
	Tag         string `json:"tag"`
	Title       string `json:"title"`
	Subtitle    string `json:"subtitle"`
	GradientCSS string `json:"gradient_css"`
	IsActive    bool   `json:"is_active"`
	SortOrder   int    `json:"sort_order"`
}

type VoucherDTO struct {
	ID             int64  `json:"id"`
	Code           string `json:"code"`
	Title          string `json:"title"`
	Description    string `json:"description"`
	DiscountAmount int64  `json:"discountAmount"`
	MinSpend       int64  `json:"minSpend"`
	ValidUntil     string `json:"validUntil"`
	UsageLimit     int    `json:"usage_limit"`
	UsedCount      int    `json:"used_count"`
	IsActive       bool   `json:"is_active"`
}

type OrderItemDTO struct {
	ID              int64           `json:"id"`
	ProductID       *int64          `json:"product_id"`
	ProductName     string          `json:"product_name"`
	Image           string          `json:"image"`
	Quantity        int             `json:"quantity"`
	UnitPrice       int64           `json:"unit_price"`
	Subtitle        string          `json:"subtitle"`
	Note            string          `json:"note"`
	SelectedOptions json.RawMessage `json:"selected_options"`
}

type OrderDTO struct {
	ID              int64          `json:"id"`
	ReceiptNumber   string         `json:"receipt_number"`
	OutletName      string         `json:"outlet_name"`
	CustomerName    string         `json:"customer_name"`
	Mode            string         `json:"mode"`
	Status          string         `json:"status"`
	StatusTitle     string         `json:"status_title"`
	StatusDesc      string         `json:"status_desc"`
	PickupCode      string         `json:"pickup_code"`
	EstimateMinutes int            `json:"estimate_minutes"`
	VoucherCode     *string        `json:"voucher_code,omitempty"`
	Subtotal        int64          `json:"subtotal"`
	DeliveryFee     int64          `json:"delivery_fee"`
	DiscountAmount  int64          `json:"discount_amount"`
	TaxAmount       int64          `json:"tax_amount"`
	GrandTotal      int64          `json:"grand_total"`
	PaymentName     string         `json:"payment_name"`
	QRISPayload     string         `json:"qris_payload"`
	CreatedAt       string         `json:"created_at"`
	Items           []OrderItemDTO `json:"items"`
}

func (h *PublicHandler) Health(w http.ResponseWriter, r *http.Request) {
	if err := h.Pool.Ping(r.Context()); err != nil {
		writeError(w, http.StatusServiceUnavailable, "database unavailable")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"status": "ok", "db": "postgres"})
}

func (h *PublicHandler) Bootstrap(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	var store StoreDTO
	err := h.Pool.QueryRow(ctx, `
		SELECT id, code, name, alias, category, address, phone, latitude, longitude, distance_str,
		       is_open, open_status, order_msg, open_time, close_time, waiting_time
		FROM stores ORDER BY id ASC LIMIT 1
	`).Scan(
		&store.ID, &store.Code, &store.Name, &store.Alias, &store.Category,
		&store.Address, &store.Phone, &store.Latitude, &store.Longitude, &store.DistanceStr,
		&store.IsOpen, &store.OpenStatus, &store.OrderMsg, &store.Open, &store.Close, &store.WaitingTime,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to load store")
		return
	}

	catRows, err := h.Pool.Query(ctx, `
		SELECT id, code, name, sort_order, is_active
		FROM categories WHERE is_active = true ORDER BY sort_order ASC, id ASC
	`)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to load categories")
		return
	}
	defer catRows.Close()

	categories := []CategoryDTO{}
	for catRows.Next() {
		var c CategoryDTO
		if err := catRows.Scan(&c.GroupID, &c.GroupCode, &c.GroupName, &c.SortOrder, &c.IsActive); err != nil {
			writeError(w, http.StatusInternalServerError, "failed scanning category")
			return
		}
		categories = append(categories, c)
	}

	prodRows, err := h.Pool.Query(ctx, `
		SELECT p.id, p.category_id, c.name, p.bundle_code, p.product_type, p.name, p.description,
		       p.price, p.price_discount, p.badge, p.image_url, p.is_favorite, p.is_sold_out, p.is_active,
		       p.sort_order, p.visual_json
		FROM products p
		JOIN categories c ON c.id = p.category_id
		WHERE p.is_active = true
		ORDER BY p.sort_order ASC, p.id ASC
	`)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to load products")
		return
	}
	defer prodRows.Close()

	products := []ProductDTO{}
	for prodRows.Next() {
		var p ProductDTO
		if err := prodRows.Scan(
			&p.ID, &p.CategoryID, &p.Category, &p.BundleCode, &p.Type, &p.Name, &p.Description,
			&p.Price, &p.PriceDiscount, &p.Badge, &p.Image, &p.IsFavorite, &p.IsSoldOut, &p.IsActive,
			&p.SortOrder, &p.Visual,
		); err != nil {
			writeError(w, http.StatusInternalServerError, "failed scanning product")
			return
		}
		p.PriceTax = p.Price / 11
		p.PriceBase = p.Price - p.PriceTax
		products = append(products, p)
	}

	promoRows, err := h.Pool.Query(ctx, `
		SELECT id, tag, title, subtitle, gradient_css, is_active, sort_order
		FROM promos WHERE is_active = true ORDER BY sort_order ASC, id ASC
	`)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to load promos")
		return
	}
	defer promoRows.Close()

	promos := []PromoDTO{}
	for promoRows.Next() {
		var pr PromoDTO
		if err := promoRows.Scan(&pr.ID, &pr.Tag, &pr.Title, &pr.Subtitle, &pr.GradientCSS, &pr.IsActive, &pr.SortOrder); err != nil {
			writeError(w, http.StatusInternalServerError, "failed scanning promo")
			return
		}
		promos = append(promos, pr)
	}

	vRows, err := h.Pool.Query(ctx, `
		SELECT id, code, title, description, discount_amount, min_spend, valid_until, usage_limit, used_count, is_active
		FROM vouchers WHERE is_active = true AND used_count < usage_limit ORDER BY id ASC
	`)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to load vouchers")
		return
	}
	defer vRows.Close()

	vouchers := []VoucherDTO{}
	for vRows.Next() {
		var v VoucherDTO
		if err := vRows.Scan(&v.ID, &v.Code, &v.Title, &v.Description, &v.DiscountAmount, &v.MinSpend, &v.ValidUntil, &v.UsageLimit, &v.UsedCount, &v.IsActive); err != nil {
			writeError(w, http.StatusInternalServerError, "failed scanning voucher")
			return
		}
		vouchers = append(vouchers, v)
	}

	settings, err := loadSettingsMap(ctx, h.Pool)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to load settings")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"store":      store,
		"categories": categories,
		"products":   products,
		"promos":     promos,
		"vouchers":   vouchers,
		"settings":   settings,
	})
}

func (h *PublicHandler) ValidateVoucher(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Code     string `json:"code"`
		Subtotal int64  `json:"subtotal"`
	}
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	code := strings.ToUpper(strings.TrimSpace(req.Code))
	if code == "" {
		writeError(w, http.StatusBadRequest, "kode voucher wajib diisi")
		return
	}

	var v VoucherDTO
	err := h.Pool.QueryRow(r.Context(), `
		SELECT id, code, title, description, discount_amount, min_spend, valid_until, usage_limit, used_count, is_active
		FROM vouchers WHERE upper(code) = $1
	`, code).Scan(&v.ID, &v.Code, &v.Title, &v.Description, &v.DiscountAmount, &v.MinSpend, &v.ValidUntil, &v.UsageLimit, &v.UsedCount, &v.IsActive)
	if err == pgx.ErrNoRows {
		writeError(w, http.StatusNotFound, fmt.Sprintf(`Kode "%s" tidak ditemukan`, code))
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memvalidasi voucher")
		return
	}
	if !v.IsActive || v.UsedCount >= v.UsageLimit {
		writeError(w, http.StatusBadRequest, "Voucher sudah tidak aktif atau kuota habis")
		return
	}
	if req.Subtotal < v.MinSpend {
		writeError(w, http.StatusBadRequest, fmt.Sprintf("Minimal belanja Rp%d untuk memakai %s", v.MinSpend, v.Code))
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"valid": true, "voucher": v})
}

type createOrderItemReq struct {
	ProductID       int64           `json:"product_id"`
	Quantity        int             `json:"quantity"`
	Subtitle        string          `json:"subtitle"`
	Note            string          `json:"note"`
	SelectedOptions json.RawMessage `json:"selected_options"`
	UnitPrice       int64           `json:"unit_price"`
}

func (h *PublicHandler) CreateOrder(w http.ResponseWriter, r *http.Request) {
	var req struct {
		CustomerName string               `json:"customer_name"`
		OrderMode    string               `json:"order_mode"`
		VoucherCode  string               `json:"voucher_code"`
		Items        []createOrderItemReq `json:"items"`
	}
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid order payload")
		return
	}
	if len(req.Items) == 0 {
		writeError(w, http.StatusBadRequest, "keranjang kosong")
		return
	}
	if req.OrderMode != "pickup" && req.OrderMode != "dine_in" {
		req.OrderMode = "pickup"
	}

	// Optionally attach user from Bearer token (guests allowed)
	var userID *int64
	userClaims := auth.GetUserClaims(r.Context())
	if userClaims != nil {
		userID = &userClaims.UserID
		if strings.TrimSpace(req.CustomerName) == "" {
			req.CustomerName = userClaims.Name
		}
	}
	if strings.TrimSpace(req.CustomerName) == "" {
		req.CustomerName = "Pelanggan Web"
	}

	ctx := r.Context()
	tx, err := h.Pool.Begin(ctx)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to start transaction")
		return
	}
	defer tx.Rollback(ctx)

	var storeID int64
	var storeName string
	var waitingTime int
	var isOpen bool
	err = tx.QueryRow(ctx, `SELECT id, name, waiting_time, is_open FROM stores ORDER BY id ASC LIMIT 1`).
		Scan(&storeID, &storeName, &waitingTime, &isOpen)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "outlet tidak ditemukan")
		return
	}
	if !isOpen {
		writeError(w, http.StatusBadRequest, "outlet sedang tutup")
		return
	}

	var subtotal int64
	resolvedItems := make([]OrderItemDTO, 0, len(req.Items))
	for _, it := range req.Items {
		if it.Quantity <= 0 {
			writeError(w, http.StatusBadRequest, "jumlah item tidak valid")
			return
		}
		var dbName, dbImg string
		var dbPrice int64
		var soldOut, active bool
		err := tx.QueryRow(ctx, `
			SELECT name, image_url, price, is_sold_out, is_active FROM products WHERE id = $1
		`, it.ProductID).Scan(&dbName, &dbImg, &dbPrice, &soldOut, &active)
		if err != nil {
			writeError(w, http.StatusBadRequest, "produk tidak ditemukan")
			return
		}
		if !active || soldOut {
			writeError(w, http.StatusBadRequest, fmt.Sprintf("produk %s sedang tidak tersedia", dbName))
			return
		}
		// Compute unitPrice safely (>= base DB price)
		unitPrice := it.UnitPrice
		if unitPrice < dbPrice {
			unitPrice = dbPrice
		}
		subtotal += unitPrice * int64(it.Quantity)
		pid := it.ProductID
		opts := it.SelectedOptions
		if len(opts) == 0 {
			opts = json.RawMessage(`{}`)
		}
		resolvedItems = append(resolvedItems, OrderItemDTO{
			ProductID:       &pid,
			ProductName:     dbName,
			Image:           dbImg,
			Quantity:        it.Quantity,
			UnitPrice:       unitPrice,
			Subtitle:        it.Subtitle,
			Note:            it.Note,
			SelectedOptions: opts,
		})
	}

	settings, _ := loadSettingsMap(ctx, h.Pool)
	var deliveryFee int64 = 0

	var discount int64
	var appliedVoucher *string
	vCode := strings.ToUpper(strings.TrimSpace(req.VoucherCode))
	if vCode != "" {
		var vID, vDiscount, vMinSpend int64
		var usedCount, usageLimit int
		var vActive bool
		err := tx.QueryRow(ctx, `
			SELECT id, discount_amount, min_spend, used_count, usage_limit, is_active
			FROM vouchers WHERE upper(code) = $1 FOR UPDATE
		`, vCode).Scan(&vID, &vDiscount, &vMinSpend, &usedCount, &usageLimit, &vActive)
		if err != nil {
			writeError(w, http.StatusBadRequest, "voucher tidak valid")
			return
		}
		if !vActive || usedCount >= usageLimit || subtotal < vMinSpend {
			writeError(w, http.StatusBadRequest, "syarat voucher tidak terpenuhi")
			return
		}
		discount = vDiscount
		if discount > subtotal {
			discount = subtotal
		}
		appliedVoucher = &vCode
		if _, err := tx.Exec(ctx, `UPDATE vouchers SET used_count = used_count + 1 WHERE id = $1`, vID); err != nil {
			writeError(w, http.StatusInternalServerError, "gagal memperbarui kuota voucher")
			return
		}
	}

	grandTotal := subtotal + deliveryFee - discount
	if grandTotal < 0 {
		grandTotal = 0
	}
	taxAmount := grandTotal / 11

	receipt := fmt.Sprintf("EC-%d-%04d", time.Now().Year(), rand.Intn(9000)+1000)
	pickupCode := fmt.Sprintf("EC-%03d", rand.Intn(900)+100)
	qrisPayload := fmt.Sprintf("00020101021226620014ID.CO.QRIS.WWW0215%s0303UME540%d5802ID5924%s6304ABCD",
		settings["qris_nmid"], grandTotal, settings["qris_merchant_name"])

	var orderID int64
	var createdAt time.Time
	err = tx.QueryRow(ctx, `
		INSERT INTO orders (
			receipt_number, store_id, user_id, customer_name, order_mode, status, status_title, status_desc,
			pickup_code, estimate_minutes, voucher_code, subtotal, delivery_fee, discount_amount,
			tax_amount, grand_total, payment_method, qris_payload
		) VALUES (
			$1, $2, $3, $4, $5, 'ORDER_WAITING_PAYMENT', 'Menunggu Pembayaran QRIS',
			$6, $7, $8, $9, $10, $11, $12, $13, $14, 'QRIS', $15
		) RETURNING id, created_at
	`,
		receipt, storeID, userID, req.CustomerName, req.OrderMode,
		fmt.Sprintf("Scan QRIS untuk menyelesaikan pesanan di %s.", storeName),
		pickupCode, waitingTime, appliedVoucher, subtotal, deliveryFee, discount,
		taxAmount, grandTotal, qrisPayload,
	).Scan(&orderID, &createdAt)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal membuat pesanan")
		return
	}

	for i := range resolvedItems {
		it := &resolvedItems[i]
		err := tx.QueryRow(ctx, `
			INSERT INTO order_items (order_id, product_id, product_name, image_url, quantity, unit_price, subtitle, note, selected_options)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
			RETURNING id
		`, orderID, it.ProductID, it.ProductName, it.Image, it.Quantity, it.UnitPrice, it.Subtitle, it.Note, it.SelectedOptions).Scan(&it.ID)
		if err != nil {
			writeError(w, http.StatusInternalServerError, "gagal menyimpan item pesanan")
			return
		}
	}

	if err := tx.Commit(ctx); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal commit pesanan")
		return
	}

	writeJSON(w, http.StatusCreated, OrderDTO{
		ID:              orderID,
		ReceiptNumber:   receipt,
		OutletName:      storeName,
		CustomerName:    req.CustomerName,
		Mode:            req.OrderMode,
		Status:          "ORDER_WAITING_PAYMENT",
		StatusTitle:     "Menunggu Pembayaran QRIS",
		StatusDesc:      fmt.Sprintf("Scan QRIS untuk menyelesaikan pesanan di %s.", storeName),
		PickupCode:      pickupCode,
		EstimateMinutes: waitingTime,
		VoucherCode:     appliedVoucher,
		Subtotal:        subtotal,
		DeliveryFee:     deliveryFee,
		DiscountAmount:  discount,
		TaxAmount:       taxAmount,
		GrandTotal:      grandTotal,
		PaymentName:     "QRIS",
		QRISPayload:     qrisPayload,
		CreatedAt:       createdAt.Format("02 Jan 2006 15:04"),
		Items:           resolvedItems,
	})
}

func (h *PublicHandler) ListOrders(w http.ResponseWriter, r *http.Request) {
	orders, err := fetchOrders(r.Context(), h.Pool, 30)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memuat pesanan")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"orders": orders})
}

func (h *PublicHandler) PayQRIS(w http.ResponseWriter, r *http.Request) {
	idStr := r.PathValue("id")
	orderID, err := strconv.ParseInt(idStr, 10, 64)
	if err != nil {
		writeError(w, http.StatusBadRequest, "invalid order id")
		return
	}

	var pickupCode, storeName string
	err = h.Pool.QueryRow(r.Context(), `
		UPDATE orders o
		SET status = 'ORDER_PREPARING',
		    status_title = 'Pesanan Sedang Dibuat',
		    status_desc = 'Pembayaran QRIS berhasil! Tunjukkan kode pickup ' || o.pickup_code || ' di ' || s.name || '.',
		    updated_at = now()
		FROM stores s
		WHERE o.id = $1 AND o.store_id = s.id AND o.status = 'ORDER_WAITING_PAYMENT'
		RETURNING o.pickup_code, s.name
	`, orderID).Scan(&pickupCode, &storeName)
	if err == pgx.ErrNoRows {
		writeError(w, http.StatusBadRequest, "pesanan tidak ditemukan atau sudah dibayar")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal konfirmasi pembayaran QRIS")
		return
	}

	orders, err := fetchOrders(r.Context(), h.Pool, 30)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memuat pesanan")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"ok": true, "pickup_code": pickupCode, "orders": orders})
}

func fetchOrders(ctxRaw interface{ Done() <-chan struct{} }, pool *pgxpool.Pool, limit int) ([]OrderDTO, error) {
	ctx := ctxRaw.(interface {
		Done() <-chan struct{}
		Deadline() (time.Time, bool)
		Err() error
		Value(any) any
	})
	rows, err := pool.Query(ctx, `
		SELECT o.id, o.receipt_number, s.name, o.customer_name, o.order_mode, o.status,
		       o.status_title, o.status_desc, o.pickup_code, o.estimate_minutes, o.voucher_code,
		       o.subtotal, o.delivery_fee, o.discount_amount, o.tax_amount, o.grand_total,
		       o.payment_method, o.qris_payload, o.created_at
		FROM orders o
		JOIN stores s ON s.id = o.store_id
		ORDER BY o.created_at DESC, o.id DESC
		LIMIT $1
	`, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	orders := []OrderDTO{}
	orderMap := map[int64]int{}
	orderIDs := []int64{}

	for rows.Next() {
		var o OrderDTO
		var createdAt time.Time
		if err := rows.Scan(
			&o.ID, &o.ReceiptNumber, &o.OutletName, &o.CustomerName, &o.Mode, &o.Status,
			&o.StatusTitle, &o.StatusDesc, &o.PickupCode, &o.EstimateMinutes, &o.VoucherCode,
			&o.Subtotal, &o.DeliveryFee, &o.DiscountAmount, &o.TaxAmount, &o.GrandTotal,
			&o.PaymentName, &o.QRISPayload, &createdAt,
		); err != nil {
			return nil, err
		}
		o.CreatedAt = createdAt.Format("02 Jan 2006 15:04")
		o.Items = []OrderItemDTO{}
		orderMap[o.ID] = len(orders)
		orderIDs = append(orderIDs, o.ID)
		orders = append(orders, o)
	}

	if len(orderIDs) > 0 {
		itemRows, err := pool.Query(ctx, `
			SELECT id, order_id, product_id, product_name, image_url, quantity, unit_price, subtitle, note, selected_options
			FROM order_items
			WHERE order_id = ANY($1)
			ORDER BY id ASC
		`, orderIDs)
		if err != nil {
			return nil, err
		}
		defer itemRows.Close()

		for itemRows.Next() {
			var it OrderItemDTO
			var oid int64
			if err := itemRows.Scan(&it.ID, &oid, &it.ProductID, &it.ProductName, &it.Image, &it.Quantity, &it.UnitPrice, &it.Subtitle, &it.Note, &it.SelectedOptions); err != nil {
				return nil, err
			}
			if idx, ok := orderMap[oid]; ok {
				orders[idx].Items = append(orders[idx].Items, it)
			}
		}
	}

	return orders, nil
}

func loadSettingsMap(ctx interface {
	Done() <-chan struct{}
	Deadline() (time.Time, bool)
	Err() error
	Value(any) any
}, pool *pgxpool.Pool) (map[string]string, error) {
	rows, err := pool.Query(ctx, `SELECT setting_key, setting_value FROM site_settings`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	res := map[string]string{}
	for rows.Next() {
		var k, v string
		if err := rows.Scan(&k, &v); err != nil {
			return nil, err
		}
		res[k] = v
	}
	return res, nil
}

// fetchUserOrders fetches orders belonging to a specific user.
func fetchUserOrders(ctx interface {
	Done() <-chan struct{}
	Deadline() (time.Time, bool)
	Err() error
	Value(any) any
}, pool *pgxpool.Pool, userID int64, limit int) ([]OrderDTO, error) {
	rows, err := pool.Query(ctx, `
		SELECT o.id, o.receipt_number, s.name, o.customer_name, o.order_mode, o.status,
		       o.status_title, o.status_desc, o.pickup_code, o.estimate_minutes, o.voucher_code,
		       o.subtotal, o.delivery_fee, o.discount_amount, o.tax_amount, o.grand_total,
		       o.payment_method, o.qris_payload, o.created_at
		FROM orders o
		JOIN stores s ON s.id = o.store_id
		WHERE o.user_id = $1
		ORDER BY o.created_at DESC, o.id DESC
		LIMIT $2
	`, userID, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	orders := []OrderDTO{}
	orderMap := map[int64]int{}
	orderIDs := []int64{}

	for rows.Next() {
		var o OrderDTO
		var createdAt time.Time
		if err := rows.Scan(
			&o.ID, &o.ReceiptNumber, &o.OutletName, &o.CustomerName, &o.Mode, &o.Status,
			&o.StatusTitle, &o.StatusDesc, &o.PickupCode, &o.EstimateMinutes, &o.VoucherCode,
			&o.Subtotal, &o.DeliveryFee, &o.DiscountAmount, &o.TaxAmount, &o.GrandTotal,
			&o.PaymentName, &o.QRISPayload, &createdAt,
		); err != nil {
			return nil, err
		}
		o.CreatedAt = createdAt.Format("02 Jan 2006 15:04")
		o.Items = []OrderItemDTO{}
		orderMap[o.ID] = len(orders)
		orderIDs = append(orderIDs, o.ID)
		orders = append(orders, o)
	}

	if len(orderIDs) > 0 {
		itemRows, err := pool.Query(ctx, `
			SELECT id, order_id, product_id, product_name, image_url, quantity, unit_price, subtitle, note, selected_options
			FROM order_items WHERE order_id = ANY($1) ORDER BY id ASC
		`, orderIDs)
		if err != nil {
			return nil, err
		}
		defer itemRows.Close()
		for itemRows.Next() {
			var it OrderItemDTO
			var oid int64
			if err := itemRows.Scan(&it.ID, &oid, &it.ProductID, &it.ProductName, &it.Image, &it.Quantity, &it.UnitPrice, &it.Subtitle, &it.Note, &it.SelectedOptions); err != nil {
				return nil, err
			}
			if idx, ok := orderMap[oid]; ok {
				orders[idx].Items = append(orders[idx].Items, it)
			}
		}
	}
	return orders, nil
}
