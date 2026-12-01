package main

import (
	"context"
	_ "embed"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"kopi-kenangan-backend/internal/auth"
	"kopi-kenangan-backend/internal/config"
	"kopi-kenangan-backend/internal/db"
	"kopi-kenangan-backend/internal/handlers"
)

func main() {
	cfg := config.Load()

	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()

	pool, err := db.Connect(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("PostgreSQL connection failed: %v\nPastikan PostgreSQL aktif dan DATABASE_URL di .env sudah sesuai.", err)
	}
	defer pool.Close()

	schemaBytes, err := os.ReadFile("db/schema.sql")
	if err != nil {
		log.Fatalf("Failed to read db/schema.sql: %v", err)
	}
	if err := db.MigrateAndSeed(ctx, pool, string(schemaBytes)); err != nil {
		log.Fatalf("Database migration/seed failed: %v", err)
	}
	log.Println("PostgreSQL connected, schema migrated, and initial Kopi Kenangan data seeded.")

	pub := &handlers.PublicHandler{Pool: pool}
	adm := &handlers.AdminHandler{Pool: pool, JWTSecret: cfg.JWTSecret}
	usr := &handlers.UserHandler{Pool: pool, JWTSecret: cfg.JWTSecret}

	mux := http.NewServeMux()

	// Public Storefront API
	mux.HandleFunc("GET /api/v1/health", pub.Health)
	mux.HandleFunc("GET /api/v1/bootstrap", pub.Bootstrap)
	mux.HandleFunc("POST /api/v1/vouchers/validate", pub.ValidateVoucher)
	mux.HandleFunc("GET /api/v1/orders", pub.ListOrders)
	mux.HandleFunc("POST /api/v1/orders", handlers.OptionalUser(cfg.JWTSecret, pub.CreateOrder))
	mux.HandleFunc("POST /api/v1/orders/{id}/pay-qris", pub.PayQRIS)

	// User Auth & Profile API
	mux.HandleFunc("POST /api/v1/auth/register", usr.Register)
	mux.HandleFunc("POST /api/v1/auth/login", usr.Login)
	mux.HandleFunc("POST /api/v1/auth/forgot-password", usr.ForgotPassword)
	mux.HandleFunc("POST /api/v1/auth/reset-password", usr.ResetPassword)
	mux.HandleFunc("GET /api/v1/auth/me", handlers.RequireUser(cfg.JWTSecret, usr.Me))
	mux.HandleFunc("PUT /api/v1/auth/me", handlers.RequireUser(cfg.JWTSecret, usr.UpdateProfile))
	mux.HandleFunc("GET /api/v1/auth/my-orders", handlers.RequireUser(cfg.JWTSecret, usr.MyOrders))

	// Admin Auth & Management API
	mux.HandleFunc("POST /api/v1/admin/login", adm.Login)
	mux.HandleFunc("GET /api/v1/admin/dashboard", auth.RequireAdmin(cfg.JWTSecret, adm.Dashboard))
	mux.HandleFunc("PATCH /api/v1/admin/orders/{id}/status", auth.RequireAdmin(cfg.JWTSecret, adm.UpdateOrderStatus))

	mux.HandleFunc("POST /api/v1/admin/products", auth.RequireAdmin(cfg.JWTSecret, adm.CreateProduct))
	mux.HandleFunc("PUT /api/v1/admin/products/{id}", auth.RequireAdmin(cfg.JWTSecret, adm.UpdateProduct))
	mux.HandleFunc("DELETE /api/v1/admin/products/{id}", auth.RequireAdmin(cfg.JWTSecret, adm.DeleteProduct))

	mux.HandleFunc("POST /api/v1/admin/categories", auth.RequireAdmin(cfg.JWTSecret, adm.UpsertCategory))
	mux.HandleFunc("DELETE /api/v1/admin/categories/{id}", auth.RequireAdmin(cfg.JWTSecret, adm.DeleteCategory))

	mux.HandleFunc("POST /api/v1/admin/vouchers", auth.RequireAdmin(cfg.JWTSecret, adm.UpsertVoucher))
	mux.HandleFunc("DELETE /api/v1/admin/vouchers/{id}", auth.RequireAdmin(cfg.JWTSecret, adm.DeleteVoucher))

	mux.HandleFunc("POST /api/v1/admin/promos", auth.RequireAdmin(cfg.JWTSecret, adm.UpsertPromo))
	mux.HandleFunc("DELETE /api/v1/admin/promos/{id}", auth.RequireAdmin(cfg.JWTSecret, adm.DeletePromo))

	mux.HandleFunc("PUT /api/v1/admin/store-settings", auth.RequireAdmin(cfg.JWTSecret, adm.UpdateStoreAndSettings))

	srv := &http.Server{
		Addr:         ":" + cfg.Port,
		Handler:      corsMiddleware(cfg.CORSOrigin, mux),
		ReadTimeout:  10 * time.Second,
		WriteTimeout: 15 * time.Second,
	}

	go func() {
		log.Printf("Kopi Kenangan Go Backend listening on http://localhost:%s", cfg.Port)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("server error: %v", err)
		}
	}()

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, syscall.SIGINT, syscall.SIGTERM)
	<-stop

	shutdownCtx, shutdownCancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer shutdownCancel()
	_ = srv.Shutdown(shutdownCtx)
}

func corsMiddleware(origin string, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", origin)
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}
