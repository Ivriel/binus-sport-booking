# PRD: BINUS Sports Facility Booking System

**Mata Kuliah:** COMP6840004 — Program Design Methods (Final Project & GSLC AI-Assisted Web Application Design)  
**Institusi:** BINUS University @Malang (*Sports and Multipurpose Hall*)  
**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind CSS v4 + Shadcn UI + Drizzle ORM + Neon PostgreSQL + Vercel  
**Versi:** 1.0 (Selaras 100% dengan `briefings/SYSTEM_PROPOSAL.md` & 14 diagram di `diagrams/`)

---

## 1. Ringkasan Produk & Masalah yang Diselesaikan

BINUS Sports Facility Booking System adalah portal web reservasi terpusat untuk mengelola empat fasilitas olahraga di *Sports and Multipurpose Hall* BINUS @Malang (`Basketball Court`, `Futsal Court`, `Volleyball Court`, dan `Badminton Court`) dengan jam operasional harian `06:00–19:00` WIB (slot tepat 1 jam).

Berdasarkan survei validasi pengguna (*n = 16* mahasiswa BINUS @Malang, 11–13 Desember 2026), proses manual via formulir kertas dan aplikasi pesan menimbulkan masalah nyata yang langsung dijawab oleh fitur web ini:

| Masalah Tervalidasi (Survei *n = 16*) | Solusi pada Aplikasi Web | Peta FR / UC |
|---|---|---|
| 93,8% mengeluhkan risiko bentrok jadwal / *double booking* (dan 93,8% minat tertumpu di Badminton Court) | Penguncian slot atomik (`lockSlot()` + DB transaction + *partial unique index*), validasi anti-bentrok, dan batas 1 fasilitas per slot waktu | FR-03, FR-04, FR-05, NFR Reliability / UC-03 |
| 68,8% sulit cek ketersediaan *real-time* & konfirmasi lambat | Grid ketersediaan slot 1 jam *real-time* per tanggal + layar ringkasan konfirmasi + pembaruan status otomatis saat booking/batal | FR-02, FR-07, FR-12 / UC-02, UC-04, UC-05 |
| 87,5% memilih login BINUS ID / Microsoft via mobile browser; skor keamanan 4,75/5,00 & alur ≤ 5 langkah 4,69/5,00 | Alur login Simulated Microsoft SSO + CAPTCHA + 2FA/Passkey, sesi 24 jam, alur booking ≤ 5 langkah, dan UI *mobile-first* | FR-01, NFR Security & Usability / UC-01 |
| Pengelolaan jadwal, pembatalan, dan laporan masih manual | Pembatalan mandiri sebelum jam mulai, riwayat booking, panel admin *in-web CRUD*, alasan wajib ubah/batal, dan generator laporan harian/bulanan | FR-06, FR-08, FR-09, FR-10, FR-11 / UC-06 s.d. UC-11 |

---

## 2. Tujuan dan Non-Tujuan (Scope Freeze)

### Tujuan
1. Mengimplementasikan seluruh **12 Functional Requirements (FR-01 s.d. FR-12)** dan **6 kategori Non-Functional Requirements** secara nyata dan dapat didemokan pada web full-stack Next.js 16 + Neon PostgreSQL.
2. Menjaga kesesuaian 1-ke-1 dengan **11 Use Case** (Section 7), **5 Domain Class** (Section 8), **State Machines** (Section 9.3), dan **CRUDE Matrix** (Section 9.4).
3. Menyediakan pengalaman operasional yang langsung dapat diuji untuk 3 peran aktif: **Registered User** (`Student`/`Lecturer`/`Staff`), **Sports Facility Administrator** (`Admin`), dan **Facility Manager** (`Facility Manager`).

### Non-Tujuan (DILARANG Dikerjakan)
- **TIDAK** membangun integrasi OAuth Microsoft Entra ID / Azure AD produksi (gunakan Simulated Microsoft SSO yang mereplikasi alur UC-01 secara penuh dan jujur untuk demo prototipe).
- **TIDAK** membangun fitur *Future Enhancement* dari survei Q13 (*QR Code check-in*, *galeri foto kondisi lapangan*, *pengingat ganti password berkala*).
- **TIDAK** membangun halaman *landing page marketing* panjang (hero ilustrasi, testimoni, FAQ, pricing). Aplikasi langsung masuk ke alur operasional portal kampus (`/login` → dashboard sesuai peran).
- **TIDAK** membangun sistem pembayaran (fasilitas olahraga kampus gratis bagi civitas akademika terdaftar) atau notifikasi email/WhatsApp eksternal.
- **TIDAK** membangun *Dark Mode* (fokus **Light Mode** bersih sesuai `briefings/STYLE.md`).

---

## 3. Aktor, Peran & Matriks Hak Akses (RBAC)

Mengacu pada Use-Case Diagram 7.1 (`diagrams/Section 7/7.1UseCaseBINUS.png`) dan Class Diagram 8.2:

| Peran (`User.role`) | Halaman yang Dapat Diakses | Use Case yang Diizinkan | Catatan Hak Akses |
|---|---|---|---|
| **Registered User** (`Student`, `Lecturer`, `Staff`) | `/login`, `/book`, `/history` | UC-01, UC-02, UC-03 (+04, 05), UC-06 (+05), UC-07 | Hanya bisa melihat & membatalkan booking miliknya sendiri. Diblokir dari `/admin/*` dan `/reports`. |
| **Sports Facility Administrator** (`Admin`) | `/login`, `/book` (pantau), `/admin/facilities`, `/admin/bookings`, `/reports` | UC-01, UC-02, UC-08, UC-09 (+05, 10), UC-11 | Akses penuh *in-web CRUD* fasilitas/jadwal, kelola semua booking dengan alasan wajib, dan generate/export laporan. |
| **Facility Manager** (`Facility Manager`) | `/login`, `/reports` | UC-11 (peninjau & export laporan) | Akses *read-only* pada halaman laporan harian & utilisasi bulanan (serta melihat ringkasan audit alasan admin pada laporan). Diblokir dari CRUD fasilitas & ubah booking. |

> **Catatan Demo:** Di halaman `/login`, sediakan bagian **"Akses Cepat Demo"** berisi 3 tombol akun siap pakai (`Student — Jason Duncan Happy`, `Admin — Sports Facility Admin`, `Facility Manager — BINUS Facility Manager`) agar saat presentasi dapat berpindah peran dalam 1 klik, di samping alur penuh **Simulated Microsoft SSO + CAPTCHA + 2FA/Passkey** untuk mendemokan UC-01.

---

## 4. Spesifikasi Fungsional Lengkap (FR-01 s.d. FR-12 & UC-01 s.d. UC-11)

### 4.1 Autentikasi & Sesi (UC-01 / FR-01 / NFR Security & Performance)
- **Alur Penuh (Simulated Microsoft SSO):**
  1. Sistem memeriksa jumlah sesi aktif (`< 300` pengguna; NFR Performance & Security rate limiting). Sediakan toggle simulasi opsional di dev/demo atau tampilkan indikator status kapasitas aktif (mis. `4 / 300 sesi aktif`).
  2. Pengguna menyelesaikan **CAPTCHA matematika/kode sederhana** (validasi server-side; gagal → pesan error jelas tanpa membuka akses).
  3. Pengguna memilih/memasukkan kredensial **BINUS ID / Email `@binus.ac.id`** (mis. `3002783704` / `jason.happy@binus.ac.id` atau akun baru `@binus.ac.id`).
  4. Langkah **Verifikasi 2FA / Passkey (Simulasi)**: pengguna dapat memilih memasukkan kode OTP 6 digit simulasi (tampilkan hint kode demo mis. `123456` di banner demo kecil) atau klik **"Verifikasi dengan Passkey (Simulasi)"**.
  5. **Just-in-Time Provisioning (CRUDE `C` pada `User`):** Jika `binusId`/`email` valid berakhiran `@binus.ac.id` belum ada di tabel `users`, sistem otomatis membuat baris `User` baru dengan `role = 'Student'`, `isTwoFactorEnabled = true`.
  6. Sistem memperbarui `users.session_expiry = NOW() + 24 hours` (CRUDE `U`) dan menerbitkan **signed HTTP-only cookie** berdurasi 24 jam.
- **Session Expiry (> 24 jam):** Middleware/layout memeriksa `sessionExpiry`; jika kedaluwarsa, hapus cookie dan arahkan ke `/login` dengan pesan *"Sesi login 24 jam Anda telah berakhir. Silakan masuk kembali."*
- **Logout (`logout()`):** Menghapus cookie dan mengosongkan/mengakhiri `sessionExpiry`.

### 4.2 Cek Ketersediaan Lapangan (UC-02 / FR-02 & FR-03)
- Halaman `/book` menampilkan daftar seluruh fasilitas aktif (plus indikator jelas untuk lapangan berstatus `Maintenance` / `Cleaning` agar transparan bahwa lapangan tidak bisa dipesan; lapangan `Inactive` disembunyikan dari opsi pemesanan pengguna).
- Pengguna memilih **Lapangan** dan **Tanggal** (default: hari ini WIB; dukung pilih tanggal ke depan).
- Sistem memanggil `getAvailableSlots(facilityId, date)` dan `checkSlotAvailability()` untuk menampilkan tepat slot berdurasi **1 jam** pada rentang jam operasional lapangan (standar `06:00–19:00` → 13 slot: `06:00–07:00`, `07:00–08:00`, ..., `18:00–19:00`).
- Jika baris `schedules` untuk tanggal masa depan yang dipilih belum digenerate untuk fasilitas `Active`, sistem secara otomatis men-generate slot 1 jam sesuai `operatingStartTime`–`operatingEndTime` fasilitas tersebut secara *idempotent* (`ON CONFLICT DO NOTHING`) sehingga pengguna bisa memilih tanggal mana pun tanpa jadwal kosong.
- Status visual tiap slot:
  - `Available` (dapat diklik — kecuali waktu slot pada hari ini sudah lewat `currentTime >= startTime`, tampilkan nonaktif *"Waktu lewat"*).
  - `Booked` (tidak dapat diklik, label *"Booked"*).
  - `Blocked` (tidak dapat diklik, label *"Blocked — Maintenance/Cleaning"*).

### 4.3 Pemesanan Lapangan, Anti-Konflik & Konfirmasi (UC-03, UC-04, UC-05 / FR-03, FR-04, FR-05, FR-07, FR-12)
- **Target Alur Pengguna (≤ 5 Langkah — NFR Usability):**
  - Langkah 1: Pilih lapangan (`Basketball`, `Futsal`, `Volleyball`, atau `Badminton Court`).
  - Langkah 2: Pilih tanggal bermain (slot 06:00–19:00 langsung tampil).
  - Langkah 3: Klik 1 slot berstatus `Available`.
  - Langkah 4: Tinjau modal **Konfirmasi Pemesanan (UC-04 / FR-12)** yang menampilkan secara jelas: Nama Lapangan, Tanggal, Jam (`startTime – endTime`), dan Nama Pemesan.
  - Langkah 5: Klik **"Konfirmasi Pemesanan"**.
- **Logika Server (`booking.service.ts` — selaras Sequence 9.1a & State Machine 9.3a):**
  1. Saat tombol konfirmasi ditekan, jalankan **transaksi atomik PostgreSQL**:
  2. `lockSlot(tx, scheduleId)`: eksekusi `SELECT ... FROM schedules WHERE schedule_id = $1 FOR UPDATE` untuk mengunci baris slot (*concurrency control*).
  3. `validateBookingRules(tx, userId, schedule, facility)`:
     - Cek `facility.status === 'Active'` dan `schedule.startTime >= facility.operatingStartTime` serta `schedule.endTime <= facility.operatingEndTime` (**FR-03**).
     - Cek `schedule.slotStatus === 'Available'` dan tidak ada booking aktif pada `scheduleId` (**FR-04**).
     - Cek pengguna `userId` tidak memiliki booking berstatus aktif (`Confirmed` atau `Modified`) pada **tanggal dan `startTime` yang sama** di fasilitas mana pun (**FR-05**).
     - Cek waktu belum lewat (`currentTime < slotStartDateTime`).
  4. Jika **gagal validasi**: catat atau kembalikan status `Rejected` dengan pesan error spesifik dan jelas (mis. *"Slot ini baru saja dipesan pengguna lain (FR-04)"* atau *"Anda sudah memiliki pemesanan aktif pada jam 16:00–17:00 di lapangan lain (FR-05)"*), transaksi di-rollback/lock dilepas (`releaseSlotLock()`), slot tidak berubah.
  5. Jika **lolos validasi**: buat baris `bookings` dengan status `Confirmed` (alur `createBooking` [Pending] → `confirmBooking` [Confirmed] dalam transaksi atomik; apabila pengguna menutup modal sebelum klik konfirmasi, tidak ada booking aktif yang mengunci slot), dan langsung panggil `updateSlotStatus(tx, scheduleId, 'Booked')` (**UC-05 / FR-07**).
  6. Kembalikan `bookingId` (format `BK-YYYYMMDD-XXX`) + notifikasi sukses.

### 4.4 Riwayat Pemesanan & Pembatalan Mandiri (UC-06, UC-07 / FR-06, FR-07, FR-08)
- Halaman `/history` memanggil `getBookingHistory(userId)` dan mengelompokkan daftar dalam 2 tab bersih:
  - **Akan Datang (`Upcoming`):** booking berstatus `Confirmed` / `Modified` dengan waktu belum selesai (`endTime > now`).
  - **Riwayat Lalu (`Past`):** booking berstatus `Completed`, `Cancelled`, `Rejected`, atau yang sudah melewati `endTime` (secara otomatis disinkronkan statusnya ke `Completed` saat `currentTime >= endTime` sesuai State Machine 9.3a!).
- Setiap kartu/baris riwayat menampilkan: `bookingId`, Nama Lapangan, Tanggal, Jam, Badge Status, waktu dibuat, serta **`actionReason` + keterangan admin** bila pernah diubah/dibatalkan oleh Administrator (transparansi FR-10).
- **Pembatalan Mandiri (`cancelByUser` — UC-06 / FR-06):**
  - Tombol **"Batalkan Pesanan"** hanya aktif untuk booking milik user sendiri yang berstatus `Confirmed`/`Modified` DAN `currentTime < startTime`.
  - Jika `currentTime >= startTime`, tombol nonaktif dengan keterangan *"Tidak dapat dibatalkan setelah waktu bermain dimulai (FR-06)"* — dan validasi yang sama tetap dicek ulang di server.
  - Saat user menyetujui dialog konfirmasi batal, dalam **1 transaksi atomik**: ubah `bookings.bookingStatus = 'Cancelled'` (*soft delete*) dan panggil `updateSlotStatus(tx, scheduleId, 'Available')` (**UC-05 / FR-07**).

### 4.5 Manajemen Fasilitas & Jadwal — In-Web CRUD (UC-08 / FR-09 & NFR Maintainability)
- Halaman `/admin/facilities` (khusus `Admin`):
  - Menampilkan tabel seluruh fasilitas (termasuk yang `Maintenance`, `Cleaning`, `Inactive`).
  - **Tambah Fasilitas (`addFacility`):** Input nama fasilitas, jam buka (`operatingStartTime`), jam tutup (`operatingEndTime`), status awal `Active`. Otomatis men-generate slot 1 jam untuk rentang 7 hari ke depan.
  - **Ubah Fasilitas & Jam Operasional (`updateFacility` + `setOperatingSchedule`):**
    - Admin dapat mengubah nama dan rentang jam operasional langsung dari web tanpa ubah kode.
    - Jika jam operasional diperpanjang: buat slot baru berstatus `Available`.
    - Jika jam operasional diperpendek: **hapus permanen (`DELETE`)** slot berstatus `Available` yang berada di luar jam baru (satu-satunya operasi **`D`** di CRUDE Matrix 9.4!). Slot yang sudah `Booked` tetap dipertahankan dengan peringatan ke Admin agar ditangani lewat `/admin/bookings`.
  - **Ubah Status Fasilitas (`setStatus` — State Machine 9.3b):**
    - Pilihan: `Active`, `Maintenance`, `Cleaning`, `Inactive` (*soft delete*).
    - Saat diubah ke `Maintenance`, `Cleaning`, atau `Inactive`: otomatis mengubah semua slot `Available` (hari ini dan ke depan) menjadi `Blocked`, serta menampilkan peringatan jumlah booking `Confirmed` terdampak (dengan tautan langsung ke `/admin/bookings` untuk ditangani).
    - Saat dikembalikan ke `Active`: otomatis mengembalikan slot `Blocked` menjadi `Available`.

### 4.6 Kelola Catatan Pemesanan & Alasan Wajib (UC-09, UC-10 / FR-10 & FR-07)
- Halaman `/admin/bookings` (khusus `Admin`):
  - Menampilkan seluruh catatan booking lintas pengguna dengan filter status (`All`, `Confirmed`, `Modified`, `Cancelled`, `Completed`, `Rejected`), filter lapangan, dan pencarian nama/kode booking.
  - **Aksi `Modify Booking` (`modifyByAdmin`):**
    - Membuka modal pilih **Lapangan & Tanggal & Slot Pengganti (`Available`)** + **kolom wajib `Alasan Perubahan (actionReason)`**.
    - Validasi keras: tombol simpan terkunci & server menolak (`400 Bad Request: "Reason is required"`) jika `actionReason` kosong.
    - Dalam **1 transaksi atomik**: kunci slot baru (`FOR UPDATE`), pastikan masih `Available`, cek aturan FR-05 untuk pemesan, lepaskan slot lama ke `Available`, kunci slot baru ke `Booked`, perbarui `bookings` (`facilityId`, `scheduleId`, `bookingStatus = 'Confirmed'` disertai penanda riwayat dimodifikasi / atau `Modified` — tampilkan `Modified` agar konsisten dengan Object/UC-09, dan izinkan tetap bisa dibatalkan/diselesaikan), simpan `actionReason` dan `modifiedBy = admin.userId`.
  - **Aksi `Cancel Booking` (`cancelByAdmin`):**
    - Membuka modal konfirmasi + **kolom wajib `Alasan Pembatalan (actionReason)`**.
    - Dalam **1 transaksi atomik**: ubah `bookingStatus = 'Cancelled'`, simpan `actionReason` dan `modifiedBy = admin.userId`, serta kembalikan slot lama ke `Available` (kecuali fasilitas sedang `Maintenance`/`Cleaning`/`Inactive` → biarkan `Blocked`).

### 4.7 Laporan Harian & Utilisasi Bulanan (UC-11 / FR-11)
- Halaman `/reports` (dapat diakses `Admin` dan `Facility Manager`):
  - **Tab / Mode 1 — Daily Reservation Report (`DailyReservation`):** pilih tanggal → menampilkan total pemesanan, rincian status (`Confirmed`/`Completed`/`Cancelled`/`Modified`), tingkat utilisasi harian, dan tabel daftar reservasi hari tersebut (termasuk alasan admin bila ada).
  - **Tab / Mode 2 — Monthly Utilization Report (`MonthlyUtilization`):** pilih bulan & tahun → menampilkan total reservasi bulanan, tingkat utilisasi per lapangan (bar chart/progress bar bersih tanpa library berat atau dengan Recharts sederhana), rata-rata utilisasi keseluruhan, dan daftar lapangan terpopuler.
  - **Rumus Utilisasi Transparan:**
    - `totalSlotCapacity` = jumlah slot operasional (`schedules` pada periode terkait yang tidak dihapus, default 13 slot/hari × jumlah lapangan aktif × jumlah hari periode).
    - `usedBookings` = jumlah booking berstatus `Confirmed`, `Modified`, atau `Completed` pada periode tersebut.
    - `utilizationRate` = `totalSlotCapacity > 0 ? round((usedBookings / totalSlotCapacity) * 100, 1) : 0`.
  - **Persistensi Laporan (CRUDE `C, R, E` pada `Report`):** Saat `Admin` menekan **"Generate & Simpan Laporan"**, sistem menyimpan snapshot ke tabel `reports` (menampilkan riwayat laporan yang pernah dibuat di bagian bawah agar *Facility Manager* dapat langsung meninjau laporan yang sudah disimpan).
  - **Export (`exportSummary()`):** Tombol **"Unduh CSV"** (`/api/reports/export`) dan **"Cetak / Simpan PDF"** (`window.print()` dengan print stylesheet bersih).

---

## 5. Matriks Transisi Status (Sinkron State Machine 9.3a & 9.3b)

### 5.1 Siklus Hidup `Booking` (`bookingStatus`)
| Dari | Event / Method | Guard Condition | Ke | Efek Samping (`Schedule`) |
|---|---|---|---|---|
| `—` | `createBooking()` | — | `Pending` | `lockSlot()` |
| `Pending` | `validateBookingRules()` | Gagal FR-03 / FR-04 / FR-05 | `Rejected` | `releaseSlotLock()` (tetap `Available`/`Booked`) |
| `Pending` | User batal di modal FR-12 | `[user declines]` | `Cancelled` | `releaseSlotLock()` |
| `Pending` | `confirmBooking()` | `[valid]` | `Confirmed` | `updateSlotStatus(Booked)` |
| `Confirmed` / `Modified` | `modifyByAdmin()` | `[reason != null]` & slot baru `Available` | `Modified` | Slot lama → `Available`, slot baru → `Booked`; simpan `actionReason` & `modifiedBy` |
| `Confirmed` / `Modified` | `cancelByUser()` | `[currentTime < startTime]` | `Cancelled` | Slot → `Available` |
| `Confirmed` / `Modified` | `cancelByAdmin()` | `[reason != null]` | `Cancelled` | Slot → `Available` (atau tetap `Blocked` jika lapangan non-aktif); simpan `actionReason` & `modifiedBy` |
| `Confirmed` / `Modified` | Evaluasi waktu otomatis | `[currentTime >= endTime]` | `Completed` | Arsip ke riwayat (FR-08) & laporan (FR-11) |

### 5.2 Siklus Hidup `SportsFacility` (`status`)
| Dari | Event / Method | Ke | Efek Samping (`Schedule`) |
|---|---|---|---|
| `—` | `addFacility()` | `Active` | Generate slot 1 jam `operatingStartTime–operatingEndTime` (`Available`) |
| `Active` | `updateFacility()` / `setOperatingSchedule()` | `Active` | Tambah slot baru (`Available`) / hard-delete slot `Available` di luar jam baru |
| `Active` | `setStatus(Maintenance / Cleaning / Inactive)` | `Maintenance` / `Cleaning` / `Inactive` | Slot `Available` masa depan → `Blocked` (*soft delete*, riwayat tetap utuh) |
| `Maintenance` / `Cleaning` / `Inactive` | `setStatus(Active)` | `Active` | Slot `Blocked` masa depan → `Available` |

---

## 6. Kebutuhan Non-Fungsional (6 NFR) & Implementasi Konkretnya

| NFR | Spesifikasi Proposal | Implementasi Nyata di Web Ini |
|---|---|---|
| **Security** | Enkripsi data, 2FA, Passkey, rate limiting (<300), CAPTCHA, sesi 24 jam, pemisahan hak akses | SSL/TLS koneksi Neon (`sslmode=require`), HMAC-SHA256 signed HTTP-only cookie berumur tepat 24 jam (`sessionExpiry`), CAPTCHA + simulasi 2FA/Passkey di `/login`, pengecekan aktif `< 300`, dan server-side role guard di semua route & Server Actions. |
| **Data Validation & Reliability** | Zero duplicate/lost booking saat permintaan bersamaan | Validasi Zod di server + transaksi PostgreSQL `SELECT ... FOR UPDATE` + *partial unique index* pada `bookings(schedule_id)` untuk status aktif. |
| **System Availability** | Optimal 06:00–19:00 & daily backup | Deploy stateless di Vercel + Neon PostgreSQL managed cloud (Point-in-Time Recovery / automated snapshots harian bawaan Neon) + endpoint `/api/health`. |
| **Performance** | Mendukung 300 pengguna aktif | Connection pooling Neon (`-pooler` endpoint), query terindeks pada `(facility_id, date)` & `(user_id, booking_status)`, serta Next.js Server Components agar payload ringan. |
| **Usability** | ≤ 5 langkah booking, kompatibel mobile browser, error jelas | Layout *mobile-first* (bottom nav di mobile, 375px tanpa scroll horizontal), alur booking 5 langkah jelas dengan *step indicator* halus, dan pesan error spesifik dalam Bahasa Indonesia. |
| **Maintainability** | Admin ubah lapangan & jam operasional tanpa ubah kode | Panel `/admin/facilities` *in-web CRUD* yang langsung memperbarui tabel `sports_facilities` & `schedules` di Neon PostgreSQL. |

---

## 7. Rencana 4 Tahap Pengerjaan (1 Tahap = 1 Sesi Claude Code)

| Tahap | Deliverable Utama | Kriteria Selesai (Definition of Done) |
|---|---|---|
| **Tahap 1** | Install dependencies (Drizzle, `pg`, Zod, Lucide, Shadcn UI), setup Tailwind v4 theme (`STYLE.md`), buat `db/schema.ts` (5 tabel), jalankan `drizzle-kit generate` & `drizzle-kit migrate` ke Neon, buat `db/seed.ts`, bangun `lib/auth.ts` + `/login` (Simulated Microsoft SSO + CAPTCHA + 2FA/Passkey + Quick Demo Switcher) + shell layout `(portal)` + `/api/health`. | Migrasi sukses di Neon; seed masuk; bisa login via SSO simulasi maupun Quick Demo; sesi 24 jam bertahan setelah reload; `tsc --noEmit` & `npm run build` 0 error; `PROGRESS.md` terupdate. |
| **Tahap 2** | Bangun `facility.service.ts`, `schedule.service.ts`, `booking.service.ts`, halaman `/book` (UC-02, 03, 04, 05) dengan modal konfirmasi FR-12 & validasi FR-03/04/05 dalam transaksi DB, serta halaman `/history` (UC-06, 07) dengan tab Upcoming/Past & pembatalan mandiri sebelum jam mulai. | Alur booking ≤ 5 langkah berjalan penuh; uji bentrok FR-04 & 2 lapangan jam sama FR-05 ditolak dengan pesan jelas; batal mandiri mengembalikan slot ke `Available`; `tsc --noEmit` & `npm run build` 0 error; `PROGRESS.md` terupdate. |
| **Tahap 3** | Bangun halaman `/admin/facilities` (UC-08: in-web CRUD, ubah jam buka + hard delete slot `Available` di luar jam baru, status `Maintenance`/`Cleaning`/`Inactive` blokir slot), `/admin/bookings` (UC-09, 10: Modify & Cancel wajib `actionReason` + catat `modifiedBy`), serta `/reports` + `/api/reports/export` (UC-11: laporan harian & bulanan + simpan snapshot ke `reports` + export CSV/Print) untuk `Admin` & `Facility Manager`. | Semua aksi admin & laporan tersimpan permanen di Neon; alasan kosong ditolak klien & server; RBAC memblokir akses ilegal antar peran; `tsc --noEmit` & `npm run build` 0 error; `PROGRESS.md` terupdate. |
| **Tahap 4** | Tambah endpoint & tombol **Reset Demo Data** (`/api/demo/reset` khusus Admin / demo bar), audit responsif mobile (`375px`), uji skenario end-to-end 12 FR termasuk simulasi 2 request bersamaan (concurrency), lengkapi `README.md` singkat, pastikan production build siap deploy Vercel. | Seluruh 12 FR & 6 NFR teruji lulus; tampilan desktop & mobile bersih tanpa overflow; siap `vercel --prod` / push GitHub → Vercel; `PROGRESS.md` final terupdate. |

---

## 8. Skenario Uji Wajib Sebelum Demo (Checklist QA Tahap 4)

1. **UC-01 / FR-01:** Login dengan CAPTCHA salah → ditolak; login dengan email baru `@binus.ac.id` → otomatis membuat `User` baru (`Student`) + sesi 24 jam.
2. **UC-02 / FR-02 & FR-03:** Pilih `Badminton Court` → tampil tepat 13 slot 1 jam (`06:00–19:00`), tidak ada slot di luar jam operasional.
3. **UC-03 & UC-04 / FR-12 & FR-07:** Booking 1 slot `Available` → muncul modal konfirmasi detail → klik Konfirmasi → status `Confirmed`, slot langsung `Booked`.
4. **FR-04 (Concurrency):** Dua permintaan bersamaan pada `scheduleId` sama → tepat 1 berhasil, 1 ditolak dengan pesan jelas.
5. **FR-05 (1 User 1 Lapangan/Slot):** User yang sudah punya `Badminton Court 16:00–17:00` mencoba pesan `Basketball Court 16:00–17:00` di tanggal sama → ditolak dengan pesan FR-05.
6. **UC-06 / FR-06:** User membatalkan jadwal yang belum mulai → status `Cancelled`, slot kembali `Available`. Jadwal yang sudah mulai/lewat → pembatalan ditolak.
7. **UC-07 / FR-08:** Riwayat menampilkan tab Upcoming & Past serta menampilkan `actionReason` dari Admin.
8. **UC-08 / FR-09:** Admin mengubah `Futsal Court` ke `Maintenance` → slot `Available` otomatis `Blocked`; Admin memperpendek jam buka → slot kosong di luar jam baru terhapus permanen (`DELETE`).
9. **UC-09 & UC-10 / FR-10:** Admin mencoba Modify/Cancel tanpa mengisi `actionReason` → ditolak. Setelah diisi → status berubah, `actionReason` & `modifiedBy` tercatat, slot lama/baru tersinkronisasi.
10. **UC-11 / FR-11:** Admin men-generate laporan harian & bulanan → tersimpan di tabel `reports`, muncul di tampilan `Facility Manager`, dan bisa diunduh sebagai CSV.
