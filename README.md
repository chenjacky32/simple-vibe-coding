# 🦊 Simple Vibe Coding (User Management REST API)

REST API Server manajemen pengguna (User Management) yang cepat, modern, dan dikembangkan menggunakan **Bun**, **ElysiaJS**, **Drizzle ORM**, serta **MySQL**. Proyek ini menerapkan arsitektur berlapis (layered architecture) yang rapi, validasi request yang kuat, keamanan error handling anti-sql-leak, serta pengujian otomatis (*automated testing*) komprehensif.

---

## 📋 Daftar Isi
- [Tentang Aplikasi](#-tentang-aplikasi)
- [Teknologi Stack & Library](#-teknologi-stack--library)
- [Arsitektur & Struktur Folder](#-arsitektur--struktur-folder)
- [Skema Database](#-skema-database)
- [Dokumentasi API](#-dokumentasi-api)
- [Cara Setup Project](#-cara-setup-project)
- [Cara Menjalankan Aplikasi](#-cara-menjalankan-aplikasi)
- [Cara Pengujian (Unit & Integration Test)](#-cara-pengujian-unit--integration-test)

---

## 🚀 Tentang Aplikasi

Aplikasi ini menyediakan layanan API fundamental untuk manajemen pengguna, meliputi:
1. **Registrasi Pengguna (`POST /api/users/`)**: Pendaftaran akun baru dengan validasi ketat panjang karakter dan format email.
2. **Autentikasi & Login (`POST /api/users/login`)**: Verifikasi kredensial pengguna dan pembuatan token sesi (*Bearer Token*).
3. **Profil Pengguna (`GET /api/users/current`)**: Pengambilan data profil akun yang sedang login melalui penjagaan rute (*auth guard*).
4. **Logout Sesi (`DELETE /api/users/logout`)**: Penghapusan sesi aktif dari database.

---

## 🛠️ Teknologi Stack & Library

| Kategori | Teknologi / Library | Versi | Kegunaan |
| :--- | :--- | :--- | :--- |
| **Runtime & Test Runner** | [Bun](https://bun.sh/) | `^1.3.14` | Runtime JavaScript/TypeScript berkinerja tinggi sekaligus *native test runner*. |
| **Web Framework** | [Elysia](https://elysiajs.com/) | `^1.4.29` | Framework web yang sangat cepat dengan dukungan validasi skema internal via `Elysia.t`. |
| **ORM & Schema Builder** | [Drizzle ORM](https://orm.drizzle.team/) | `^0.45.2` | Headless TypeScript ORM untuk query database yang aman bertipe (*type-safe*). |
| **Database Migration Tool** | Drizzle Kit | `^0.31.10` | CLI tool untuk sinkronisasi dan manajemen skema database MySQL (`db:push`). |
| **Database Driver** | `mysql2` | `^3.22.6` | Driver koneksi MySQL berkinerja tinggi berbasis *promise*. |
| **Bahasa Pemrograman** | TypeScript | `^5.0` | Bahasa pemrograman ber-tipe data statis untuk menjaga keamanan kode. |

---

## 📂 Arsitektur & Struktur Folder

Aplikasi ini menerapkan pemisahan tanggung jawab (*Separation of Concerns*) dengan arsitektur berlapis:

```text
vibe-coding/
├── src/
│   ├── index.ts              # Entry point yang memulai HTTP server pada port tertentu.
│   ├── app.ts                # Inisialisasi Elysia, global error handler (khususnya HTTP 422 untuk validasi panjang), & mount routes.
│   ├── routes/
│   │   └── users-route.ts    # Definisi endpoint API (/api/users/*), validasi request body/header, dan status code handling.
│   ├── services/
│   │   └── users-service.ts  # Logika bisnis (hashing, verifikasi kredensial, pengecekan duplikasi, & manajemen sesi).
│   └── db/
│       ├── index.ts          # Konfigurasi koneksi MySQL pool dan inisialisasi Drizzle ORM instance.
│       └── schema.ts         # Definisi skema tabel MySQL (users & sessions) secara type-safe.
├── tests/
│   └── api.test.ts           # Automated Unit & Integration Test untuk seluruh skenario API menggunakan Bun Test.
├── drizzle.config.ts         # Konfigurasi Drizzle Kit untuk migrasi database.
├── package.json              # Daftar dependensi dan scripts eksekusi proyek.
└── tsconfig.json             # Konfigurasi TypeScript compiler.
```

---

## 🗄️ Skema Database

Aplikasi menggunakan 2 tabel relasional di MySQL yang didefinisikan dalam [src/db/schema.ts](file:///src/db/schema.ts):

### 1. Tabel `users`
| Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `INT (serial)` | Primary Key, Auto Increment |
| `name` | `VARCHAR(255)` | Wajib diisi (`Not Null`) |
| `email` | `VARCHAR(255)` | Wajib diisi (`Not Null`), Unik (`Unique`) |
| `password` | `VARCHAR(255)` | Wajib diisi (`Not Null`), menyimpan hash password |
| `created_at` | `TIMESTAMP` | Default `NOW()` |

### 2. Tabel `sessions`
| Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `INT (serial)` | Primary Key, Auto Increment |
| `token` | `VARCHAR(255)` | Wajib diisi (`Not Null`), menyimpan token autentikasi |
| `user_id` | `INT` | Wajib diisi (`Not Null`), *Foreign Key* merujuk ke `users.id` |
| `created_at` | `TIMESTAMP` | Default `NOW()` |

---

## 🔌 Dokumentasi API

### 1. Health Check
- **Endpoint:** `GET /`
- **Respons (200 OK):**
  ```json
  {
    "status": "ok",
    "message": "Welcome to Elysia, Drizzle, & MySQL API Server!",
    "timestamp": "2026-07-13T10:00:00.000Z"
  }
  ```

---

### 2. Registrasi Pengguna Baru
- **Endpoint:** `POST /api/users/`
- **Header:** `Content-Type: application/json`
- **Request Body:**
  ```json
  {
    "name": "Budi Santoso",
    "email": "budi@example.com",
    "password": "rahasia_budi"
  }
  ```
- **Aturan Validasi Input:**
  - `name`: String, minLength: 3, maxLength: 255
  - `email`: Format email valid, maxLength: 255
  - `password`: String, minLength: 6, maxLength: 255
- **Respons Berhasil (201 Created):**
  ```json
  {
    "data": "Ok"
  }
  ```
- **Respons Error:**
  - `400 Bad Request`: Jika email sudah terdaftar (`{"message": "Email Sudah Terdaftar"}`).
  - `422 Unprocessable Entity`: Jika panjang karakter (`name` < 3 atau `password` < 6) atau format input melanggar skema validasi.
  - `500 Internal Server Error`: Jika terjadi kesalahan internal server.

---

### 3. Login Pengguna
- **Endpoint:** `POST /api/users/login`
- **Header:** `Content-Type: application/json`
- **Request Body:**
  ```json
  {
    "email": "budi@example.com",
    "password": "rahasia_budi"
  }
  ```
- **Respons Berhasil (200 OK):**
  ```json
  {
    "data": "a1b2c3d4-e5f6-7890-abcd-1234567890ab"
  }
  ```
- **Respons Error:**
  - `400 Bad Request`: Jika kombinasi email dan password tidak cocok (`{"error": "Email atau password salah"}`).
  - `422 Unprocessable Entity`: Jika panjang karakter input kurang dari spesifikasi minimum.

---

### 4. Mendapatkan Data Pengguna Saat Ini (*Current User*)
- **Endpoint:** `GET /api/users/current`
- **Header:** `Authorization: Bearer <token_sesi_anda>`
- **Respons Berhasil (200 OK):**
  ```json
  {
    "data": {
      "id": 1,
      "name": "Budi Santoso",
      "email": "budi@example.com",
      "created_at": "2026-07-13T10:05:00.000Z"
    }
  }
  ```
- **Respons Error:**
  - `401 Unauthorized`: Jika header `Authorization` tidak dikirimkan, token tidak sah, atau sesi tidak ditemukan (`{"error": "Unauthorized"}`).

---

### 5. Logout Pengguna
- **Endpoint:** `DELETE /api/users/logout`
- **Header:** `Authorization: Bearer <token_sesi_anda>`
- **Respons Berhasil (200 OK):**
  ```json
  {
    "data": "OK"
  }
  ```
- **Respons Error:**
  - `401 Unauthorized`: Jika token tidak sah atau pengguna belum login (`{"error": "Unauthorized"}`).

---

## ⚙️ Cara Setup Project

### 1. Prasyarat Sistem
Pastikan Anda telah menginstal:
- [Bun](https://bun.sh/) versi `1.x` atau terbaru.
- **MySQL Server** versi `8.x` / MariaDB yang sedang berjalan.

### 2. Clone & Install Dependensi
```bash
git clone https://github.com/chenjacky32/simple-vibe-coding.git
cd simple-vibe-coding
bun install
```

### 3. Konfigurasi Database & Variabel Lingkungan
Buat database baru di MySQL dengan nama default `simple_vibe_coding`:
```sql
CREATE DATABASE simple_vibe_coding;
```

Buat file `.env` di direktori root (jika belum ada) dan sesuaikan dengan kredensial database Anda:
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=simple_vibe_coding
PORT=3000
```
*(Catatan: Anda juga dapat menyesuaikan `dbCredentials` di file `drizzle.config.ts` jika menggunakan nama database/user yang berbeda).*

### 4. Sinkronisasi Skema Database
Push skema Drizzle ke dalam MySQL agar tabel `users` dan `sessions` otomatis terbentuk:
```bash
bun run db:push
```

---

## ▶️ Cara Menjalankan Aplikasi

### Mode Development (Live Reload)
Untuk menjalankan server dalam mode pengembangan dengan pemantauan perubahan file otomatis:
```bash
bun run dev
```

### Mode Production / Standar
Untuk menjalankan HTTP server secara normal:
```bash
bun run start
# atau
bun run index.ts
```
Server akan aktif di `http://localhost:3000`.

---

## 🧪 Cara Pengujian (Unit & Integration Test)

Proyek ini menggunakan *built-in test runner* dari Bun (`bun test`) yang terintegrasi secara natif, cepat, serta otomatis mereset dan membersihkan data pengujian pada setiap skenario agar pengujian berjalan konsisten dan terisolasi.

Untuk menjalankan seluruh unit dan integration test:
```bash
bun test
```

Contoh output yang diharapkan saat pengujian berhasil:
```text
bun test v1.3.14 (f6fd76cf)

tests/api.test.ts:
✓ API User Management Tests > Health Check > harus mengembalikan status 200 ok pada root [/] [X.XXms]
✓ API User Management Tests > POST /api/users/ - Registrasi > harus berhasil mendaftarkan user baru (201 Created) [X.XXms]
✓ API User Management Tests > POST /api/users/ - Registrasi > harus menolak registrasi dengan email yang sudah terdaftar (400 Bad Request) [X.XXms]
✓ API User Management Tests > POST /api/users/ - Registrasi > harus menolak registrasi dengan name < 3 karakter (422 Unprocessable Entity) [X.XXms]
...

 15 pass
 0 fail
 Ran 15 tests across 1 files.
```

