package handlers

import (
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

// UserHandler handles customer-facing auth endpoints.
type UserHandler struct {
	Pool      *pgxpool.Pool
	JWTSecret string
}

// UserDTO represents public customer profile fields.
type UserDTO struct {
	ID        int64  `json:"id"`
	Name      string `json:"name"`
	Email     string `json:"email"`
	Phone     string `json:"phone"`
	CreatedAt string `json:"created_at"`
}

func maskEmail(email string) string {
	parts := strings.SplitN(email, "@", 2)
	if len(parts) != 2 || len(parts[0]) == 0 {
		return email
	}
	local := parts[0]
	if len(local) <= 2 {
		return local[:1] + "***@" + parts[1]
	}
	return local[:2] + strings.Repeat("*", len(local)-2) + "@" + parts[1]
}

// RequireUser validates a customer JWT token.
func RequireUser(secret string, next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		header := r.Header.Get("Authorization")
		if !strings.HasPrefix(header, "Bearer ") {
			writeError(w, http.StatusUnauthorized, "Login terlebih dahulu")
			return
		}
		token := strings.TrimSpace(strings.TrimPrefix(header, "Bearer "))
		claims, err := auth.VerifyUserToken(token, secret)
		if err != nil {
			writeError(w, http.StatusUnauthorized, "Sesi login tidak valid, silakan login ulang")
			return
		}
		ctx := auth.WithUserClaims(r.Context(), claims)
		next(w, r.WithContext(ctx))
	}
}

// OptionalUser attaches customer JWT claims when present, allowing guest requests through.
func OptionalUser(secret string, next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		header := r.Header.Get("Authorization")
		if strings.HasPrefix(header, "Bearer ") {
			token := strings.TrimSpace(strings.TrimPrefix(header, "Bearer "))
			if claims, err := auth.VerifyUserToken(token, secret); err == nil {
				ctx := auth.WithUserClaims(r.Context(), claims)
				r = r.WithContext(ctx)
			}
		}
		next(w, r)
	}
}

// Register creates a new customer account and returns a JWT session.
func (h *UserHandler) Register(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Name     string `json:"name"`
		Email    string `json:"email"`
		Phone    string `json:"phone"`
		Password string `json:"password"`
	}
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "Data tidak valid")
		return
	}
	req.Email = strings.ToLower(strings.TrimSpace(req.Email))
	req.Name = strings.TrimSpace(req.Name)
	req.Phone = strings.TrimSpace(req.Phone)

	if req.Name == "" || req.Email == "" || req.Password == "" {
		writeError(w, http.StatusBadRequest, "Nama, email, dan password wajib diisi")
		return
	}
	if !strings.Contains(req.Email, "@") {
		writeError(w, http.StatusBadRequest, "Format email tidak valid")
		return
	}
	if len(req.Password) < 6 {
		writeError(w, http.StatusBadRequest, "Password minimal 6 karakter")
		return
	}

	hash, err := auth.HashPassword(req.Password)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Gagal memproses password")
		return
	}

	var id int64
	var createdAt time.Time
	err = h.Pool.QueryRow(r.Context(), `
		INSERT INTO users (name, email, phone, password_hash)
		VALUES ($1, $2, $3, $4)
		RETURNING id, created_at
	`, req.Name, req.Email, req.Phone, hash).Scan(&id, &createdAt)
	if err != nil {
		if strings.Contains(err.Error(), "unique") || strings.Contains(err.Error(), "duplicate") {
			writeError(w, http.StatusConflict, "Email sudah terdaftar, silakan masuk atau gunakan Lupa Akun")
			return
		}
		writeError(w, http.StatusInternalServerError, "Gagal mendaftar: "+err.Error())
		return
	}

	token, err := auth.SignUserToken(auth.UserClaims{
		UserID: id,
		Email:  req.Email,
		Name:   req.Name,
	}, h.JWTSecret)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Gagal membuat sesi login")
		return
	}

	writeJSON(w, http.StatusCreated, map[string]any{
		"token": token,
		"user": UserDTO{
			ID:        id,
			Name:      req.Name,
			Email:     req.Email,
			Phone:     req.Phone,
			CreatedAt: createdAt.Format("02 Jan 2006"),
		},
	})
}

// Login authenticates a customer by email or phone number and password.
func (h *UserHandler) Login(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Identifier string `json:"identifier"`
		Email      string `json:"email"`
		Password   string `json:"password"`
	}
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "Data tidak valid")
		return
	}
	ident := strings.ToLower(strings.TrimSpace(req.Identifier))
	if ident == "" {
		ident = strings.ToLower(strings.TrimSpace(req.Email))
	}
	if ident == "" || req.Password == "" {
		writeError(w, http.StatusBadRequest, "Email/No. HP dan password wajib diisi")
		return
	}

	var user UserDTO
	var hash string
	var createdAt time.Time
	err := h.Pool.QueryRow(r.Context(), `
		SELECT id, name, email, phone, password_hash, created_at
		FROM users
		WHERE lower(email) = $1 OR (phone <> '' AND phone = $1)
		LIMIT 1
	`, ident).Scan(&user.ID, &user.Name, &user.Email, &user.Phone, &hash, &createdAt)

	if err == pgx.ErrNoRows || !auth.CheckPassword(hash, req.Password) {
		writeError(w, http.StatusUnauthorized, "Email/No. HP atau password salah")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Gagal memproses login")
		return
	}

	user.CreatedAt = createdAt.Format("02 Jan 2006")

	token, err := auth.SignUserToken(auth.UserClaims{
		UserID: user.ID,
		Email:  user.Email,
		Name:   user.Name,
	}, h.JWTSecret)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Gagal membuat sesi login")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{"token": token, "user": user})
}

// ForgotPassword looks up an account by email or phone and generates a 6-digit recovery code.
func (h *UserHandler) ForgotPassword(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Identifier string `json:"identifier"`
		Email      string `json:"email"`
	}
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "Data tidak valid")
		return
	}
	ident := strings.ToLower(strings.TrimSpace(req.Identifier))
	if ident == "" {
		ident = strings.ToLower(strings.TrimSpace(req.Email))
	}
	if ident == "" {
		writeError(w, http.StatusBadRequest, "Masukkan email atau nomor HP yang terdaftar")
		return
	}

	code := fmt.Sprintf("%06d", rand.Intn(1000000))
	expires := time.Now().Add(15 * time.Minute)

	var foundID int64
	var foundName, foundEmail string
	err := h.Pool.QueryRow(r.Context(), `
		UPDATE users
		SET reset_code = $1, reset_expires_at = $2, updated_at = now()
		WHERE lower(email) = $3 OR (phone <> '' AND phone = $3)
		RETURNING id, name, email
	`, code, expires, ident).Scan(&foundID, &foundName, &foundEmail)

	if err == pgx.ErrNoRows {
		writeError(w, http.StatusNotFound, "Akun dengan email atau nomor HP tersebut tidak ditemukan")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Gagal mencari akun")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"found":        true,
		"message":      "Akun ditemukan! Gunakan kode OTP di bawah untuk reset password.",
		"account_name": foundName,
		"email":        foundEmail,
		"masked_email": maskEmail(foundEmail),
		"reset_code":   code,
		"expires_in":   "15 menit",
	})
}

// ResetPassword validates the 6-digit code and sets a new password, returning a fresh JWT session.
func (h *UserHandler) ResetPassword(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Identifier  string `json:"identifier"`
		Email       string `json:"email"`
		Code        string `json:"code"`
		NewPassword string `json:"new_password"`
	}
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "Data tidak valid")
		return
	}
	ident := strings.ToLower(strings.TrimSpace(req.Identifier))
	if ident == "" {
		ident = strings.ToLower(strings.TrimSpace(req.Email))
	}
	if len(req.NewPassword) < 6 {
		writeError(w, http.StatusBadRequest, "Password baru minimal 6 karakter")
		return
	}

	var storedCode string
	var expiresAt *time.Time
	var user UserDTO
	var createdAt time.Time
	err := h.Pool.QueryRow(r.Context(), `
		SELECT id, name, email, phone, reset_code, reset_expires_at, created_at
		FROM users
		WHERE lower(email) = $1 OR (phone <> '' AND phone = $1)
		LIMIT 1
	`, ident).Scan(&user.ID, &user.Name, &user.Email, &user.Phone, &storedCode, &expiresAt, &createdAt)

	if err == pgx.ErrNoRows {
		writeError(w, http.StatusBadRequest, "Akun tidak ditemukan")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Gagal memproses reset password")
		return
	}
	if storedCode == "" || storedCode != strings.TrimSpace(req.Code) {
		writeError(w, http.StatusBadRequest, "Kode reset tidak valid")
		return
	}
	if expiresAt == nil || time.Now().After(*expiresAt) {
		writeError(w, http.StatusBadRequest, "Kode reset sudah kadaluarsa, minta kode baru")
		return
	}

	hash, err := auth.HashPassword(req.NewPassword)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Gagal memproses password baru")
		return
	}

	_, err = h.Pool.Exec(r.Context(), `
		UPDATE users SET password_hash = $1, reset_code = '', reset_expires_at = NULL, updated_at = now()
		WHERE id = $2
	`, hash, user.ID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Gagal menyimpan password baru")
		return
	}

	user.CreatedAt = createdAt.Format("02 Jan 2006")
	token, _ := auth.SignUserToken(auth.UserClaims{
		UserID: user.ID,
		Email:  user.Email,
		Name:   user.Name,
	}, h.JWTSecret)

	writeJSON(w, http.StatusOK, map[string]any{
		"message": "Password berhasil direset! Kamu otomatis masuk ke akun.",
		"token":   token,
		"user":    user,
	})
}

// Me returns the authenticated customer's profile.
func (h *UserHandler) Me(w http.ResponseWriter, r *http.Request) {
	claims := auth.GetUserClaims(r.Context())
	if claims == nil {
		writeError(w, http.StatusUnauthorized, "Tidak terautentikasi")
		return
	}

	var user UserDTO
	var createdAt time.Time
	err := h.Pool.QueryRow(r.Context(), `
		SELECT id, name, email, phone, created_at FROM users WHERE id = $1
	`, claims.UserID).Scan(&user.ID, &user.Name, &user.Email, &user.Phone, &createdAt)
	if err != nil {
		writeError(w, http.StatusNotFound, "Akun tidak ditemukan")
		return
	}
	user.CreatedAt = createdAt.Format("02 Jan 2006")
	writeJSON(w, http.StatusOK, map[string]any{"user": user})
}

// UpdateProfile updates the authenticated customer's name and phone number.
func (h *UserHandler) UpdateProfile(w http.ResponseWriter, r *http.Request) {
	claims := auth.GetUserClaims(r.Context())
	if claims == nil {
		writeError(w, http.StatusUnauthorized, "Tidak terautentikasi")
		return
	}

	var req struct {
		Name  string `json:"name"`
		Phone string `json:"phone"`
	}
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "Data tidak valid")
		return
	}
	req.Name = strings.TrimSpace(req.Name)
	req.Phone = strings.TrimSpace(req.Phone)
	if req.Name == "" {
		writeError(w, http.StatusBadRequest, "Nama tidak boleh kosong")
		return
	}

	var user UserDTO
	var createdAt time.Time
	err := h.Pool.QueryRow(r.Context(), `
		UPDATE users SET name = $1, phone = $2, updated_at = now()
		WHERE id = $3
		RETURNING id, name, email, phone, created_at
	`, req.Name, req.Phone, claims.UserID).Scan(&user.ID, &user.Name, &user.Email, &user.Phone, &createdAt)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Gagal memperbarui profil")
		return
	}
	user.CreatedAt = createdAt.Format("02 Jan 2006")
	writeJSON(w, http.StatusOK, map[string]any{"ok": true, "user": user})
}

// MyOrders returns orders placed by the authenticated customer.
func (h *UserHandler) MyOrders(w http.ResponseWriter, r *http.Request) {
	claims := auth.GetUserClaims(r.Context())
	if claims == nil {
		writeError(w, http.StatusUnauthorized, "Tidak terautentikasi")
		return
	}

	limitStr := r.URL.Query().Get("limit")
	limit, _ := strconv.Atoi(limitStr)
	if limit <= 0 || limit > 50 {
		limit = 20
	}

	orders, err := fetchUserOrders(r.Context(), h.Pool, claims.UserID, limit)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Gagal memuat riwayat pesanan")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"orders": orders})
}
