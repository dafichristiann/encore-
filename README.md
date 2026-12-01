# Encore Coffee — Ruko Fünf (Web + Admin + Golang + PostgreSQL)

Aplikasi web pemesanan online **Encore Coffee — Outlet Ruko Fünf** (Dine In & Pickup, QRIS, Voucher, Aksesibilitas Buta Warna & RGB, Autentikasi Pelanggan full-page, serta Dashboard Admin CRUD) dibangun menggunakan **React (Vite + TypeScript + Tailwind CSS)**, **Golang (`net/http`, `pgx/v5`)**, dan **PostgreSQL**.

## Struktur Proyek

- `kopi-kenangan-web/` — Frontend React + TypeScript + Tailwind CSS
- `kopi-kenangan-backend/` — REST API Golang + migrasi skema & seed PostgreSQL (`db/schema.sql`)

## Menjalankan Secara Lokal

### 1. Backend (Golang + PostgreSQL)

1. Salin `kopi-kenangan-backend/.env.example` menjadi `kopi-kenangan-backend/.env` dan sesuaikan `DATABASE_URL` PostgreSQL Anda.
2. Jalankan server backend (otomatis membuat database jika belum ada, migrasi skema, dan seed 28 produk + kategori + promo + voucher + akun demo):

```bash
cd kopi-kenangan-backend
go run ./cmd/server
```

Backend berjalan di `http://localhost:8080`.

### 2. Frontend (React + Vite)

```bash
cd kopi-kenangan-web
npm install
npm run dev -- --port 5173
```

Buka `http://localhost:5173`.

## Akun Demo

- **Pelanggan**: `dafi@encorecoffee.id` / `kopi1234` (No. HP: `081234567890`)
- **Admin**: `admin@encorecoffee.id` / `admin123`
