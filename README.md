# BINUS Sports Facility Booking System

Prototipe web full-stack untuk reservasi terpusat 4 fasilitas olahraga di *Sports and Multipurpose Hall* BINUS @Malang (`Basketball Court`, `Futsal Court`, `Volleyball Court`, `Badminton Court`), jam operasional `06:00–19:00` WIB dengan slot tepat 1 jam.

Dibuat untuk **Final Project Program Design Methods (COMP6840004)** dan **GSLC AI-Assisted Web Application Design**, BINUS University @Malang. Implementasi mengikuti 12 Functional Requirement, 6 Non-Functional Requirement, 11 Use Case, 5 Domain Class, State Machine, dan CRUDE Matrix pada System Proposal (`briefings/SYSTEM_PROPOSAL.md`, diagram UML di `diagrams/`).

## Akun Demo

Buka `/login`. Ada dua cara masuk:

1. **Akses Cepat Demo** — satu klik pada salah satu dari 3 baris akun (`Student`, `Admin`, `Facility Manager`; peran, nama, dan BINUS ID tampil utuh).
2. **Alur lengkap Simulated Microsoft SSO (UC-01)** — isi BINUS ID (11 karakter `BN` + 9 digit, mis. `BN001234567`) atau email `@binus.ac.id`, jawab CAPTCHA matematika, tekan **Masuk dengan Akun Microsoft**, lalu verifikasi 2FA dengan OTP simulasi **`123456`** atau tombol Passkey (simulasi).

| Peran | Nama | BINUS ID / Email | Halaman awal |
|---|---|---|---|
| `Student` | Raka Pratama | `BN001234567` / `raka.pratama@binus.ac.id` | `/book` |
| `Student` | Nadia Kusuma | `BN001234568` / `nadia.kusuma@binus.ac.id` (hanya lewat alur SSO) | `/book` |
| `Admin` | Sports Facility Admin | `BN009001001` / `admin.sport@binus.ac.id` | `/admin/bookings` |
| `Facility Manager` | BINUS Facility Manager | `BN009002001` / `manager.sport@binus.ac.id` | `/reports` |

Semua akun demo bersifat fiktif (bukan data mahasiswa/staf nyata).

Email `@binus.ac.id` lain yang belum terdaftar otomatis dibuatkan akun `Student` baru (JIT provisioning) setelah 2FA, lengkap dengan BINUS ID baru berformat `BN00` + 7 digit (mis. `BN004829103`). BINUS ID ini ditampilkan lewat notifikasi setelah login pertama dan di sidebar, sehingga login berikutnya bisa memakai BINUS ID tersebut. BINUS ID berformat benar yang belum terdaftar ditolak dengan pesan: *"BINUS ID belum terhubung di portal ini. Untuk login pertama kali, gunakan email @binus.ac.id agar akun aktif otomatis."* Sesi berlaku 24 jam.

**Reset Data Demo:** masuk sebagai Admin → `Fasilitas & Jadwal` → tombol `Reset Data Demo` di bagian bawah halaman (dengan dialog konfirmasi). Semua data dikembalikan ke kondisi awal Object Diagram 8.3a & 8.3b, tanggal booking contoh disesuaikan dengan hari berjalan (WIB), dan sesi login yang aktif tetap dipertahankan. Dari terminal: `npm run db:reset`.

## Tech Stack

- **Next.js 16** (App Router, Server Components, Server Actions, Cache Components) + **React 19** + TypeScript strict
- **Tailwind CSS v4** (`@theme inline`, light mode) + **Shadcn UI** (Radix) + `lucide-react`
- **Drizzle ORM** + driver `pg` ke **Neon PostgreSQL** (transaksi interaktif `SELECT … FOR UPDATE`)
- **Zod** untuk validasi input di server
- Deploy: **Vercel** (Node.js runtime)

## Menjalankan Secara Lokal

Prasyarat: Node.js 20+ dan database Neon PostgreSQL.

```bash
npm install
cp .env.example .env.local      # lalu isi DATABASE_URL dan SESSION_SECRET
npm run db:generate             # opsional: hanya bila db/schema.ts diubah
npm run db:migrate              # terapkan migrasi drizzle/*.sql ke Neon
npm run db:seed                 # isi data demo (idempotent)
npm run dev                     # http://localhost:3000
```

| Variabel | Keterangan |
|---|---|
| `DATABASE_URL` | Connection string Neon (endpoint `-pooler`). Disimpan hanya di `.env.local` / environment Vercel, tidak pernah di repo. |
| `SESSION_SECRET` | String acak minimal 32 karakter untuk tanda tangan HMAC cookie sesi. |

Perintah lain: `npm run db:reset` (reset data demo), `npm run db:studio`, `npx tsc --noEmit`, `npx eslint .`, `npm run build`.

## Deploy ke Vercel

1. Push repo ke GitHub lalu *Import Project* di Vercel (framework terdeteksi otomatis sebagai Next.js).
2. Tambahkan environment variable `DATABASE_URL` dan `SESSION_SECRET` untuk *Production* (dan *Preview* bila perlu).
3. Jalankan migrasi dan seed sekali dari komputer lokal ke database yang sama (`npm run db:migrate && npm run db:seed`).
4. Setelah deploy, cek `GET /api/health` → `{"status":"ok","database":"connected"}`.

Semua perhitungan tanggal dan jam memakai zona `Asia/Jakarta` secara eksplisit, sehingga hasilnya sama walaupun server Vercel berjalan dalam UTC.

## Pemetaan Requirement ke Aplikasi

### Functional Requirements

| FR | Ringkasan | Rute / Fitur |
|---|---|---|
| FR-01 | Login BINUS ID / Microsoft SSO + CAPTCHA + 2FA/Passkey, sesi 24 jam | `/login`, cookie HTTP-only bertanda tangan HMAC, `proxy.ts` + `requireSession()` |
| FR-02 | Cek ketersediaan slot secara *real-time* | `/book` (pilih lapangan + tanggal → grid 13 slot) |
| FR-03 | Booking hanya pada jam operasional dan lapangan `Active` | `/book`, `validateBookingRules()` |
| FR-04 | Cegah *double booking* | Transaksi + `FOR UPDATE` pada `schedules` + *partial unique index* `bookings(schedule_id)` |
| FR-05 | Maksimal 1 lapangan per pengguna pada jam yang sama | Validasi di dalam transaksi + advisory lock per pengguna |
| FR-06 | Pembatalan mandiri sebelum jam mulai (WIB) | `/history` → `Batalkan Pesanan` (`cancelByUser`) |
| FR-07 | Status slot otomatis berubah saat booking / batal | `Booked` ↔ `Available` dalam transaksi yang sama |
| FR-08 | Riwayat booking *Upcoming* & *Past* | `/history` (tab `Akan Datang` / `Riwayat Lalu`, termasuk alasan Admin) |
| FR-09 | Admin mengelola fasilitas & jam operasional | `/admin/facilities` (tambah, ubah jam, status `Maintenance`/`Cleaning`/`Inactive`) |
| FR-10 | Admin mengubah/membatalkan booking dengan alasan wajib | `/admin/bookings` (`Ubah` / `Batalkan`, `actionReason` + `modifiedBy`) |
| FR-11 | Laporan harian & utilisasi bulanan | `/reports` (simpan ke tabel `reports`, CSV `/api/reports/export`, Cetak / PDF) |
| FR-12 | Layar konfirmasi sebelum booking disimpan | Modal `Konfirmasi Pemesanan` di `/book` |

### Non-Functional Requirements

| NFR | Implementasi |
|---|---|
| Security | TLS terverifikasi ke Neon, cookie sesi HTTP-only 24 jam (HMAC-SHA256), CAPTCHA + 2FA/Passkey simulasi, batas < 300 sesi aktif, role guard di setiap halaman, Server Action, dan API |
| Data Validation & Reliability | Zod di server, transaksi PostgreSQL dengan row lock, *partial unique index* status aktif, soft delete untuk `bookings` & `sports_facilities` |
| System Availability | Deploy stateless Vercel + Neon managed (backup/PITR bawaan), `GET /api/health` |
| Performance | Pool koneksi ke endpoint `-pooler`, indeks `(facility_id, date)` & `(user_id, booking_status)`, Server Components |
| Usability | Alur booking ≤ 5 klik, sidebar + drawer mobile, 375px tanpa scroll horizontal, pesan error Bahasa Indonesia |
| Maintainability | CRUD fasilitas & jam operasional langsung dari web, tanpa mengubah kode |

## Struktur Singkat

```
app/            rute App Router: /login, (portal)/{book,history,admin/*,reports}, api/{health,demo/reset,reports/export}
components/     ui (Shadcn), layout, booking, admin, auth
db/             schema.ts (5 tabel), seed.ts (seed + resetDemoData), index.ts
lib/            auth, time (WIB), validators (Zod), services/* (auth, facility, schedule, booking, report)
drizzle/        file migrasi SQL hasil drizzle-kit generate
```

Catatan proses dan keputusan desain per tahap ada di `PROGRESS.md`.

## Batasan Prototipe

- Microsoft SSO, 2FA, dan Passkey **disimulasikan** (bukan integrasi Microsoft Entra ID produksi).
- Status `Completed` disinkronkan saat halaman riwayat, admin, atau laporan dibuka (bukan *cron job*).
- Di luar cakupan (sesuai *scope freeze*): pembayaran, notifikasi email/WhatsApp, QR check-in, galeri foto lapangan, dark mode.
