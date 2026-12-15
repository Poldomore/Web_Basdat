# Last Surprise API (Laravel 12 + MySQL Raw SQL)

Backend REST API untuk aplikasi toko sneakers **Last Surprise** (`Web_Basdat`), dibuat menggunakan **Laravel 12** dan **100% Raw SQL (tanpa ORM / Eloquent)** langsung ke **MySQL / MariaDB** (XAMPP).

- **DDL Skema SQL Murni**: [`database/sql/schema.sql`](database/sql/schema.sql) (dieksekusi oleh migrasi via `DB::unprepared`)
- **Query API & Seeder**: seluruh query memakai `DB::select`, `DB::selectOne`, `DB::insert`, `DB::update`, `DB::delete`, dan `DB::transaction` dengan *prepared statement* (`?` parameter binding)
- **Autentikasi Token**: middleware [`RawTokenAuth.php`](app/Http/Middleware/RawTokenAuth.php) dengan tabel `api_tokens` (SHA-256 hash)

## Prasyarat

- **XAMPP** (modul **MySQL** / MariaDB aktif di port `3306`)
- **PHP >= 8.2** (otomatis memakai `C:\xampp\php\php.exe` jika kompatibel, atau `php` dari `PATH`)
- **Composer** (hanya dibutuhkan jika folder `backend/vendor` belum ada)

## Quick Start (3 Langkah)

1. Buka **XAMPP Control Panel**, lalu klik **Start** pada modul **MySQL**.
2. Buka folder `backend/` dan klik dua kali **`start.bat`** (atau jalankan `.\start.bat` dari terminal).
   - Script otomatis membuat database `last_surprise` (`php artisan db:create`), menjalankan migrasi, mengisi data katalog (63 produk dari frontend) + akun demo, lalu menyalakan server API.
3. Buka browser atau tool API ke **`http://127.0.0.1:8000/api`**.

> Untuk mereset seluruh tabel dan mengisi ulang data awal, jalankan **`reset-db.bat`**.

## Akun Demo

Seeder otomatis membuat akun berikut beserta 1 alamat default dan 3 item keranjang:

- **Username**: `demo`
- **Email**: `demo@lastsurprise.test`
- **Password**: `password`

## Skema Database (ERD)

```mermaid
erDiagram
    users ||--o{ api_tokens : "has tokens"
    users ||--o{ addresses : "has many"
    users ||--o{ cart_items : "has many"
    users ||--o{ wishlists : "has many"
    users ||--o{ orders : "places"
    brands ||--o{ products : "owns"
    categories ||--o{ products : "categorizes"
    products ||--o{ cart_items : "in"
    products ||--o{ wishlists : "saved in"
    products ||--o{ order_items : "referenced by"
    orders ||--|{ order_items : "contains"

    users {
        bigint id PK
        string username UK
        string name
        string email UK
        string password
    }
    api_tokens {
        bigint id PK
        bigint user_id FK
        string name
        char token_hash UK
        timestamp last_used_at
    }
    brands {
        bigint id PK
        string name UK
        string logo
    }
    categories {
        bigint id PK
        string name UK
    }
    products {
        bigint id PK
        bigint brand_id FK
        bigint category_id FK
        string model
        enum audience
        decimal price
        decimal rating
        int reviews_count
        string image
    }
    addresses {
        bigint id PK
        bigint user_id FK
        string recipient_name
        string phone
        string street
        string city
        boolean is_default
    }
    cart_items {
        bigint id PK
        bigint user_id FK
        bigint product_id FK
        string size
        int quantity
    }
    wishlists {
        bigint id PK
        bigint user_id FK
        bigint product_id FK
    }
    orders {
        bigint id PK
        string order_number UK
        bigint user_id FK
        string recipient_name
        string phone
        string street
        string city
        enum shipping_method
        decimal shipping_cost
        enum payment_method
        decimal subtotal
        decimal total
        enum status
    }
    order_items {
        bigint id PK
        bigint order_id FK
        bigint product_id FK
        string product_name
        string size
        int quantity
        decimal unit_price
        decimal line_total
    }
```

## Daftar Endpoint API

Base URL: `http://127.0.0.1:8000/api`

### Publik

| Method | Endpoint | Keterangan |
| :--- | :--- | :--- |
| `GET` | `/api` | Health check API |
| `POST` | `/api/register` | Registrasi user baru (`username`, `email`, `password`, `password_confirmation`) |
| `POST` | `/api/login` | Login dengan `login` (username atau email) & `password`, mengembalikan Bearer token |
| `GET` | `/api/brands` | Daftar brand beserta `products_count` |
| `GET` | `/api/categories` | Daftar kategori beserta `products_count` |
| `GET` | `/api/products` | Daftar produk paginated. Filter: `audience`, `category`, `brand`, `search`, `min_price`, `max_price`, `sort` (`price_asc`, `price_desc`, `rating`, `newest`), `per_page` (default 12, max 100) |
| `GET` | `/api/products/{id}` | Detail satu produk |

### Terautentikasi (`Authorization: Bearer <token>`)

| Method | Endpoint | Keterangan |
| :--- | :--- | :--- |
| `POST` | `/api/logout` | Hapus token aktif |
| `GET` | `/api/me` | Profil user yang sedang login |
| `GET` | `/api/cart` | Isi keranjang & `subtotal` |
| `POST` | `/api/cart` | Tambah produk ke keranjang (`product_id`, `size`, `quantity`); menambah quantity jika produk & ukuran sudah ada |
| `PATCH` | `/api/cart/{cartItem}` | Ubah `quantity` item keranjang (min 1) |
| `DELETE` | `/api/cart/{cartItem}` | Hapus satu item keranjang |
| `DELETE` | `/api/cart` | Kosongkan seluruh keranjang |
| `GET` | `/api/wishlist` | Daftar produk favorit |
| `POST` | `/api/wishlist` | Tambah produk ke wishlist (`product_id`, idempoten) |
| `DELETE` | `/api/wishlist/{product}` | Hapus produk dari wishlist |
| `GET` | `/api/addresses` | Daftar alamat user |
| `POST` | `/api/addresses` | Tambah alamat baru (`is_default: true` menonaktifkan default lainnya) |
| `GET` | `/api/addresses/{address}` | Detail alamat |
| `PATCH` | `/api/addresses/{address}` | Ubah alamat |
| `DELETE` | `/api/addresses/{address}` | Hapus alamat |
| `GET` | `/api/orders` | Riwayat pesanan user (terbaru di atas) |
| `GET` | `/api/orders/{order}` | Detail pesanan beserta item |
| `POST` | `/api/orders` | Checkout keranjang menjadi order (`address_id`, `shipping_method`: `regular`/`express`, `payment_method`: `card`/`wallet`/`bank`) |
| `PATCH` | `/api/orders/{order}/cancel` | Batalkan order (hanya jika status masih `pending`) |

## Cara Mencoba API

### 1. Postman
1. Buka Postman → **Import** → pilih file `backend/Last-Surprise-API.postman_collection.json`.
2. Jalankan request **Auth → Login (Demo)**. Test script di request tersebut otomatis menyimpan `token` ke variable koleksi sehingga semua endpoint terautentikasi bisa langsung dicoba.

### 2. VS Code REST Client
1. Install ekstensi **REST Client** (`humao.rest-client`) di VS Code.
2. Buka `backend/api-tests.http`, lalu klik **Send Request** pada request yang diinginkan.

### 3. cURL (PowerShell / Terminal)

```bash
# Cek katalog produk
curl http://127.0.0.1:8000/api/products?per_page=3

# Login akun demo
curl -X POST http://127.0.0.1:8000/api/login ^
  -H "Accept: application/json" ^
  -H "Content-Type: application/json" ^
  -d "{\"login\":\"demo\",\"password\":\"password\"}"
```

## Troubleshooting

1. **Port `3306` bentrok / MySQL XAMPP gagal Start atau tabel masuk ke MySQL lain**
   - Di komputer ini terdeteksi **MySQL Server 8.0** terpisah (`C:\Program Files\MySQL\Server 8.0`). Jika service MySQL 8.0 sedang berjalan, port `3306` sudah terpakai sehingga MySQL XAMPP tidak bisa start (atau Laravel terhubung ke MySQL 8.0 dengan password berbeda).
   - **Solusi**: Buka `Win + R` → ketik `services.msc` → cari service `MySQL80` → klik **Stop** (dan ubah Startup type ke *Manual* jika ingin memakai XAMPP), lalu klik **Start** pada MySQL di XAMPP Control Panel.
   - Alternatif lain: ubah port MySQL XAMPP (misal ke `3307`), lalu sesuaikan `DB_PORT=3307` di `backend/.env`.

2. **Error `"could not find driver"` saat migrasi / koneksi MySQL**
   - Buka `C:\xampp\php\php.ini` (atau `php.ini` dari PHP yang aktif), cari baris `;extension=pdo_mysql`, hapus tanda `;` di depannya menjadi `extension=pdo_mysql`, lalu jalankan ulang `start.bat`.

3. **Access denied untuk user `root@localhost`**
   - Default XAMPP menggunakan `root` tanpa password (`DB_PASSWORD=`). Jika instalasi MySQL Anda memiliki password, isi `DB_PASSWORD=password_anda` di `backend/.env`.
