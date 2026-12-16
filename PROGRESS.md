# PROGRESS — BINUS Sports Facility Booking System

Memori lintas sesi untuk Claude Code. **Baca file ini segera setelah `CLAUDE.md`, sebelum menulis atau mengubah kode apa pun.**

---

## Status per Tahap

| Tahap | Cakupan Utama | FR / UC Tercakup | Status |
|---|---|---|---|
| **1** | Setup packages (Drizzle, pg, Shadcn UI, Zod, Lucide), konfigurasi Tailwind v4 (`STYLE.md`), schema 5 tabel + `drizzle-kit generate` & `migrate` ke Neon Postgres, `db/seed.ts`, dan Simulated Microsoft SSO + CAPTCHA + 2FA/Passkey + sesi 24 jam + Quick Demo Switcher | FR-01, NFR Security, Performance (<300) / UC-01 | **Selesai (2026-12-16)** |
| **2** | Portal Pengguna Akhir: cek ketersediaan slot 1 jam (06:00–19:00), alur booking ≤ 5 langkah dengan DB transaction + `lockSlot()`, validasi anti-konflik (FR-03/04/05), layar konfirmasi (FR-12), auto-update slot `Booked` (FR-07), halaman Riwayat (*Upcoming* & *Past*), dan pembatalan mandiri sebelum jam mulai (FR-06) | FR-02 s.d. FR-08, FR-12, NFR Reliability & Usability / UC-02 s.d. UC-07 | **Selesai (2026-12-16)** |
| **3** | Portal Admin & Facility Manager: panel *in-web CRUD* fasilitas & jadwal (termasuk *soft delete* `Maintenance`/`Cleaning`/`Inactive` -> blokir slot, dan *hard delete* khusus slot `Available` di luar jam operasional baru), kelola seluruh booking + modal wajib `actionReason`, serta halaman Laporan Harian & Utilisasi Bulanan + export CSV/Print | FR-09, FR-10, FR-11, NFR Maintainability / UC-08 s.d. UC-11 | **Belum dimulai** |
| **4** | Audit responsif *mobile browser* (375px–1440px), tombol Reset Demo Data, pengujian skenario konflik bersamaan + batas waktu + alasan kosong, cek `npx tsc --noEmit` & `npm run build`, serta kesiapan deploy Vercel + Neon Postgres | Seluruh 12 FR & 6 NFR | **Belum dimulai** |

---

## Kondisi Awal Repo (2026-12-16)

- Framework terpasang: **Next.js 16 (App Router)** + **Tailwind CSS v4**.
- Package tambahan (Drizzle ORM, `pg`, Shadcn UI, Zod, Lucide, `tsx`): **terpasang di Tahap 1**.
- Folder `diagrams/` sudah lengkap berisi 14 PNG UML inti (`Section 7`, `Section 8`, `Section 9`).
- Folder `briefings/` sudah lengkap berisi `SYSTEM_PROPOSAL.md`, `PRD.md`, `DATABASE_SETUP.md`, dan `STYLE.md`.
- Database target: **Neon PostgreSQL** (region `ap-southeast-1`, pooled connection string diletakkan pemilik proyek di `.env.local` sebelum migrasi dijalankan).

---

## Log Tahap (Diisi Claude Code Setiap Akhir Tahap)

### Tahap 1 — Fondasi, Database Drizzle/Neon & Autentikasi (UC-01)
- **Status:** Selesai & terverifikasi (2026-12-16)
- **File dibuat/diubah:**
  - Konfigurasi: `package.json` (deps + script `db:generate`, `db:migrate`, `db:seed`, `db:reset`, `db:studio`), `drizzle.config.ts`, `components.json` (Shadcn), `.gitignore` (tambah `!.env.example` agar contoh env tanpa rahasia ikut ter-commit; `.env.local` tetap diabaikan), `proxy.ts`.
  - Database: `db/schema.ts` (5 tabel, 5 pgEnum, unique index `schedules_facility_date_start_uidx`, partial unique index `bookings_active_schedule_uidx`, index `bookings_user_status_idx`, relations), `db/index.ts` (Pool `pg` di `globalThis` + Drizzle, tipe `Transaction`), `db/connection.ts` (normalisasi URL Neon), `db/load-env.ts` (`.env.local` lalu fallback `.env` untuk CLI), `db/seed.ts` (`seedDemoData()` idempotent + `resetDemoData()`), `drizzle/0000_mushy_random.sql` + `drizzle/meta/*`.
  - Lib: `lib/time.ts` (helper WIB, generate slot 1 jam), `lib/ids.ts` (format `SCH-`, `BK-`, `REP-`), `lib/session-token.ts` (token HMAC-SHA256 murni, dipakai proxy & server), `lib/auth.ts` (getSession, requireSession, RBAC `ROUTE_ACCESS`, `roleHomePath`, set/clear cookie), `lib/validators.ts` (Zod UC-01 + daftar akun Quick Demo), `lib/services/auth.service.ts` (authenticate, verify2FAOrPasskey, completeSignIn + JIT provisioning, startDemoSession, logout, checkActiveLimit, CAPTCHA), `lib/utils.ts` (Shadcn).
  - App: `app/globals.css` (Tailwind v4 `@theme inline` + palet BINUS, light only), `app/layout.tsx` (Plus Jakarta Sans + JetBrains Mono, Toaster), `app/page.tsx` (redirect sesuai peran), `app/login/page.tsx`, `app/login/actions.ts`, `app/(portal)/layout.tsx`, `app/(portal)/actions.ts` (logout), halaman kerangka ber-role-guard `app/(portal)/{book,history,admin/bookings,admin/facilities,reports}/page.tsx`, `app/api/health/route.ts`.
  - Komponen: `components/auth/{SimulatedSsoForm,CaptchaWidget,TwoFactorStep,QuickRoleButtons,FormError}.tsx`, `components/layout/{TopNav,NavLinks,nav-items,PortalNav,RoleBadge,SessionRemaining,PagePlaceholder}.tsx`, `components/ui/*` (Shadcn: button, card, badge, dialog, input, label, select, tabs, textarea, table, alert, sonner, separator).
- **Keputusan desain:**
  1. **Koneksi `pg` ke Neon (`channel_binding`):** diuji 3 mode di Windows — URL mentah, TLS terverifikasi + channel binding, dan TLS terverifikasi saja — **ketiganya berhasil**. Dipilih: parameter `sslmode`/`channel_binding` dilepas dari URL lalu diganti opsi eksplisit `ssl: { rejectUnauthorized: true }` (setara `verify-full`, lebih aman dari `rejectUnauthorized: false`) + `enableChannelBinding: true` (SCRAM-SHA-256-PLUS). drizzle-kit memakai URL dengan `sslmode=verify-full` (tanpa channel binding — hanya untuk migrasi). Ini juga menghilangkan SECURITY WARNING `pg` tentang alias `sslmode=require`.
  2. **Cookie sesi:** `binus_session` = `base64url(payload).HMAC-SHA256(SESSION_SECRET)`, payload `{typ:"session", sub:userId, role, exp}`; `httpOnly`, `sameSite=lax`, `secure` di production, `expires` = tepat 24 jam. Sesi sah bila tanda tangan & `exp` valid **dan** `users.session_expiry` > now serta tidak lebih awal dari `exp` token → logout (mengosongkan `session_expiry`) langsung membatalkan semua cookie user tersebut. Verifikasi pakai `timingSafeEqual`.
  3. **Next.js 16 Cache Components aktif** (`cacheComponents: true` + `partialPrefetching: true` sudah ada di `next.config.ts`): semua pembacaan `cookies()`/DB dibungkus `<Suspense>` (pola resmi `authentication-with-cache-components.md`); hitung sesi aktif memanggil `connection()` agar tidak dibekukan ke static shell. `getSession()` memanggil `await io()` (dari `next/cache`) sebelum memvalidasi `exp` token dengan `Date.now()` — tanpa ini `next dev` melempar *"encountered the unstable value `Date.now()` while prerendering"* saat `/login` dibuka dengan cookie sesi aktif (validasi runtime-prefetch Cache Components). Semua halaman portal tercatat sebagai *Partial Prerender*.
  4. **`proxy.ts` (pengganti middleware di Next 16, runtime Node):** hanya cek optimistis tanda tangan/exp cookie → redirect ke `/login` (atau `/login?reason=expired` + hapus cookie). Validasi otoritatif (DB + role) tetap di `requireSession()` pada layout, setiap page, dan Server Action.
  5. **Alur UC-01:** Langkah 1 = BINUS ID/email `@binus.ac.id` + CAPTCHA matematika (soal & token HMAC dibuat server, jawaban tak pernah dikirim ke klien) + cek `< 300` sesi aktif → token sementara `binus_sso_pending` (5 menit, HTTP-only). Langkah 2 = OTP simulasi `123456` atau Passkey simulasi → JIT provisioning (role `Student`) bila email belum ada → `session_expiry = now + 24 jam` → cookie. BINUS ID numerik yang tidak terdaftar ditolak (JIT hanya lewat email, karena NIM saja tidak cukup untuk membuat profil). JIT: `userId = USR-<6 hex>`, `binusId = MS<8 hex hash email>` (simulasi direktori Microsoft), nama diturunkan dari email.
  6. **Quick Demo:** 3 akun (`USR-001`, `USR-ADM01`, `USR-FM01`) divalidasi Zod `z.enum` di server; tetap tunduk pada batas 300 sesi.
  7. **Batas 300 sesi:** dihitung sebagai jumlah `users` dengan `session_expiry > now()` (jam DB), tidak menghitung user yang sedang login ulang.
  8. **RBAC (`ROUTE_ACCESS` di `lib/auth.ts`):** `/book` = Student/Lecturer/Staff/Admin; `/history` = Student/Lecturer/Staff; `/admin/*` = Admin; `/reports` = Admin & Facility Manager. Peran tak berhak diarahkan ke dashboard perannya (`/book`, `/admin/bookings`, `/reports`).
  9. **Shadcn UI:** `radix-nova` (base Radix). Shadcn v4 memakai paket resmi `cn` (pengganti clsx + tailwind-merge) dan `shadcn/tailwind.css`, jadi `shadcn` tercatat di dependencies. `next-themes` dihapus; Toaster dikunci `theme="light"`. Varian `dark:` diikat ke kelas `.dark` yang tidak pernah dipasang agar tidak aktif walau OS pengguna bertema gelap.
  10. **Format ID:** `scheduleId = SCH-<FACNUM>-YYYYMMDD-HH` (mengikuti DATABASE_SETUP; Object Diagram menulis `SCH-20261214-16` tanpa nomor lapangan yang tidak unik antar-lapangan). `bookingId = BK-<tanggal slot>-<urutan per tanggal slot>` (sesuai Object Diagram 8.3a: slot 14 Des → `BK-20261214-001`). `reportId = REP-YYYYMMDD-XXX`. Helper ada di `lib/ids.ts`.
  11. **Seed:** jadwal H-2 s.d. H+7 (10 hari × 4 lapangan × 13 slot = 520 slot). 8 booking: 3 `Completed` (2 Badminton), 4 `Confirmed` (hari ini Badminton 16:00 & 17:00 seperti Object Diagram 8.3a + 2 besok), 1 `Cancelled` Futsal 10:00 kemarin oleh `USR-ADM01` dengan `actionReason = "Perawatan lantai lapangan mendadak"` (Object Diagram 8.3b). Slot booking aktif/selesai = `Booked`, slot booking batal = `Available` (Futsal `Active`). Laporan `DailyReservation` kemarin dihitung dari data seed (rumus PRD 4.7) → `totalBookings = 3`, `utilizationRate = 3.8`.
- **Verifikasi:**
  - [x] `npx drizzle-kit generate` menghasilkan `drizzle/0000_mushy_random.sql` (partial unique index tercetak `WHERE booking_status IN ('Pending','Confirmed','Modified')`)
  - [x] `npx drizzle-kit migrate` berhasil ke Neon PostgreSQL (PostgreSQL 18.7, ap-southeast-1)
  - [x] `npx tsx db/seed.ts` mengisi 4 user, 4 lapangan, 520 slot, 8 booking, 1 report; dijalankan 3× → jumlah tetap (idempotent). Uji langsung: insert booking aktif kedua pada slot yang sama ditolak `23505 bookings_active_schedule_uidx`.
  - [x] Login SSO simulasi + CAPTCHA + 2FA/Passkey + Quick Demo Switcher berfungsi & bertahan setelah *hard refresh* — **uji E2E browser (Edge headless, playwright-core di luar repo) 40/40 lulus** terhadap `npm start` + Neon: `/` tanpa sesi → 307 `/login`; CAPTCHA salah, BINUS ID tak terdaftar, email non-BINUS, OTP salah → ditolak dengan pesan jelas; OTP benar → `/book`; cookie HTTP-only berumur 24,000 jam; `users.session_expiry` = now + 24 jam; *hard refresh* tetap login; RBAC Student/Admin/FM; logout mengosongkan `session_expiry`; sesi kedaluwarsa → `/login?reason=expired` + pesan; cookie palsu ditolak & dihapus; JIT via Passkey membuat User `Student` baru (akun uji dihapus lagi); 375px tanpa horizontal overflow + bottom nav; 0 console error.
  - [x] `GET /api/health` → `{"status":"ok","database":"connected"}`
  - [x] `npx tsc --noEmit` (0 error), `npx eslint .` (0 masalah) & `npm run build` lulus
- **Keterbatasan diketahui:**
  - Token CAPTCHA dapat dipakai ulang selama masa berlakunya (5 menit) karena tidak ada penyimpanan *nonce* sekali pakai — wajar untuk simulasi; jawaban tetap diverifikasi server dengan HMAC.
  - Satu kolom `session_expiry` per user (sesuai UML) → logout di satu perangkat juga mengakhiri sesi user itu di perangkat lain; hitungan "sesi aktif" = jumlah *user* aktif, bukan jumlah perangkat.
  - Object Diagram 8.3b memakai `USR-005` yang tidak termasuk 4 akun demo resmi; booking batal contoh dipasang pada `USR-002` agar FK valid tanpa menambah akun.
  - Slot masa lalu tanpa booking tetap `Available` di DB; penandaan *"Waktu lewat"* dan sinkronisasi otomatis `Confirmed → Completed` (`currentTime >= endTime`) dikerjakan di Tahap 2. Booking seed hari ini (16:00 & 17:00) akan "lewat" bila demo dilakukan sore hari — jalankan `npm run db:reset` sebelum presentasi.
  - Halaman `/book`, `/history`, `/admin/*`, `/reports` masih kerangka (menampilkan info sesi) — isi fungsional Tahap 2 & 3.
- **Catatan untuk tahap berikutnya:**
  - Gunakan `Transaction` dari `db/index.ts` untuk `lockSlot(tx, ...)`; `buildScheduleId`/`buildBookingId` dari `lib/ids.ts`; `generateHourlySlots`, `nowInJakarta`, `jakartaDateTime` dari `lib/time.ts`.
  - Setiap Server Action baru wajib memanggil `requireSession(ROUTE_ACCESS.xxx)` sendiri.
  - Definisi laporan yang dipakai seed (selaraskan di Tahap 3): `totalBookings` = seluruh booking pada periode (semua status); `utilizationRate` = round(booking `Confirmed`/`Modified`/`Completed` ÷ slot lapangan `Active` × 100, 1).
  - `npm run db:reset` (= `tsx db/seed.ts --reset`) mengosongkan & mengisi ulang data demo dalam 1 transaksi; endpoint `POST /api/demo/reset` dibuat di Tahap 4 memakai `resetDemoData()`.
- **Catatan Eksperimen AI (untuk refleksi GSLC):**
  - *Mudah dipahami AI:* spesifikasi tabel/enum di `DATABASE_SETUP.md` dan Class Diagram 8.2 dapat diterjemahkan 1-ke-1 ke Drizzle tanpa revisi; partial unique index langsung benar di SQL hasil generate. Object Diagram 8.3a/8.3b memberi nilai seed konkret (ID, nama, alasan batal) yang langsung dipakai.
  - *Perlu koreksi/penyesuaian:* (1) Next.js 16 yang terpasang berbeda dari pengetahuan umum AI — `middleware` kini `proxy.ts`, dan `cacheComponents` mewajibkan `<Suspense>` di sekitar `cookies()`/DB; build pertama gagal karena `new Date()` saat prerender sehingga perlu `connection()`. AI harus membaca dokumentasi di `node_modules/next/dist/docs` dulu. (2) Inkonsistensi kecil antar-dokumen: format `scheduleId` Object Diagram (`SCH-20261214-16`) vs DATABASE_SETUP (`SCH-04-20261216-16`) dan `USR-005` di 8.3b yang tidak ada di daftar akun demo — diputuskan mengikuti DATABASE_SETUP. (3) Uji E2E otomatis menemukan *race condition* nyata di CAPTCHA (soal lama masih tampil saat soal baru dimuat) yang tidak terlihat dari membaca kode — diperbaiki dengan mengikat jawaban ke token soal.
  - *Bug yang lolos verifikasi awal:* error `Date.now()` saat prerender hanya muncul di `next dev` **dengan** cookie sesi aktif; `npm run build` (tanpa cookie) dan uji E2E pada `npm start` tidak memicunya. Ditemukan pemilik proyek saat mencoba manual, diperbaiki dengan `await io()` di `getSession()`. Pelajaran: uji juga di mode `next dev` dalam kondisi sudah login.
  - *Kekhawatiran yang ternyata tidak terjadi:* isu `channel_binding=require` + `pg` di Windows yang diperingatkan briefing tidak muncul pada `pg` 8.23 — tetap diuji eksplisit sebelum memilih konfigurasi.

---

### Tahap 1 (Revisi UI/UX) — Left Sidebar, Split Login, Branding BINUS
- **Status:** Selesai & terverifikasi (2026-12-16), atas permintaan pemilik proyek sebelum Tahap 2.
- **Ringkasan perubahan:**
  1. **Favicon & branding:** `app/favicon.ico` bawaan dihapus → `app/icon.png` (logo BINUS) jadi ikon tab; `/favicon.ico` di-*rewrite* ke `/icon.png` di `next.config.ts` karena Chromium tetap memeriksa `/favicon.ico` secara otomatis (sebelumnya memicu 404 di console). Logo `/binus-logo.png` (615×369) ditampilkan di `/login` dan header sidebar dengan tinggi tetap + `w-auto` (rasio terukur 1,667 = asli).
  2. **Shell portal baru (STYLE.md 5.1):** Top Navbar + Bottom Nav diganti **Left Sidebar `w-64`** (fixed, header logo, navigasi terkelompok `LAYANAN PENGGUNA` / `ADMINISTRASI` / `PELAPORAN`, state aktif `bg-[#0B3D6B]/10 text-[#0B3D6B]` + indikator, footer profil inisial + RoleBadge + sisa sesi + Keluar) dan **Top Utility Bar `h-14`** (tombol menu mobile, breadcrumb grup › halaman, tanggal hari ini WIB). Mobile: Shadcn `Sheet` kiri berisi komponen sidebar yang sama; klik menu menutup drawer.
  3. **Logout via Shadcn `AlertDialog`:** "Keluar dari BINUS Sports?" + `Batal` / `Ya, Keluar` (Navy, spinner). Tombol Keluar tidak lagi langsung logout.
  4. **`/login` Split-Screen:** panel kiri Navy solid + pola grid halus (logo dalam kotak putih, judul, 3 fakta operasional, `Sesi aktif X / 300`), panel kanan putih berisi form SSO + CAPTCHA + 2FA/Passkey dan Akses Cepat Demo grid 3 kolom. Border input dinaikkan ke `#CBD5E1` (`--input`), ring fokus Navy; tombol utama Navy solid tidak lagi disabled/pudar saat kosong (validasi tetap server-side Zod).
  5. `suppressHydrationWarning` pada `<body>` (atribut injeksi ekstensi browser seperti ColorZilla `cz-shortcut-listen`).
  6. Dokumentasi: `briefings/STYLE.md` 5.1 & 5.2 ditulis ulang untuk pola Left Sidebar + Top Utility Bar + Split Login + AlertDialog Logout; komentar folder `components/layout/` di `CLAUDE.md` disesuaikan.
- **File dibuat:** `components/layout/{PortalChrome,SidebarContent,PortalTopBar,LogoutDialog,BrandMark}.tsx`, `components/layout/portal-user.ts`, `components/ui/{alert-dialog,sheet}.tsx`.
- **File diubah:** `app/(portal)/layout.tsx`, `app/login/page.tsx`, `app/layout.tsx`, `app/globals.css`, `next.config.ts`, `components/layout/nav-items.ts`, `components/auth/{SimulatedSsoForm,CaptchaWidget,TwoFactorStep,QuickRoleButtons}.tsx`, `lib/time.ts` (`formatDateShortId`), `briefings/STYLE.md`, `CLAUDE.md` (1 baris komentar).
- **File dihapus:** `app/favicon.ico`, `components/layout/{TopNav,NavLinks,PortalNav}.tsx`.
- **Verifikasi:**
  - [x] `npx tsc --noEmit` 0 error, `npx eslint .` bersih, `npm run build` lulus.
  - [x] Uji E2E browser (Edge headless vs `npm start` + Neon) **42/42 lulus, 3× berturut-turut, 0 console error**: favicon logo BINUS; login 1366×768 & 1440×900 muat 1 layar (scrollHeight = tinggi viewport, `Sesi aktif` terlihat utuh), split 50/50, panel navy solid, logo proporsional; sidebar 256px penuh tinggi + grup & state aktif benar untuk Student/Admin/FM; breadcrumb & tanggal WIB; hard refresh tetap login; AlertDialog: `Batal` tetap login, `Ya, Keluar` mengosongkan `session_expiry`; 375px: panel navy tersembunyi, sidebar → drawer Sheet, klik menu menutup drawer, logout via drawer + AlertDialog, 0 horizontal scroll; sesi kedaluwarsa → `/login?reason=expired`. Uji logout/kedaluwarsa memakai akun uji JIT sementara (dihapus setelahnya) agar sesi akun demo tidak terputus.
- **Catatan untuk Tahap 2–4:** halaman baru cukup mengisi `<main>` portal; menu baru ditambahkan di `navGroupsForRole` (`components/layout/nav-items.ts`); aksi berisiko (batal booking, ubah status) memakai pola `AlertDialog` yang sama. PRD bagian 6 (NFR Usability) masih menyebut *bottom nav* di mobile — kini diganti drawer `Sheet` atas keputusan pemilik proyek (STYLE.md 5.1 adalah acuan terbaru).
- **Catatan Eksperimen AI:** uji E2E menangkap 404 intermiten yang tidak terlihat saat membaca kode (permintaan otomatis browser ke `/favicon.ico` setelah file bawaan dihapus); sumbernya dipastikan dari lokasi pesan console sebelum diperbaiki, bukan ditebak.

---

### Tahap 2 — Portal Pengguna Akhir (UC-02 s.d. UC-07)
- **Status:** Selesai & terverifikasi (2026-12-16)
- **File dibuat:**
  - Service: `lib/services/schedule.service.ts` (`ensureSchedulesForDate`, `getSchedulesForDate`, `getScheduleById`, `checkSlotAvailability`, `lockSlot` = `SELECT … FOR UPDATE`, `updateSlotStatus`, `advisoryXactLock`), `lib/services/facility.service.ts` (`listBookingFacilities`, `getFacilityById`, `getAvailableSlots`), `lib/services/booking.service.ts` (`validateBookingRules`, `previewBooking`, `createBooking`, `confirmBooking`, `cancelByUser`, `syncCompletedBookings`, `getBookingHistory`, `BookingError`).
  - Lib: `lib/roles.ts` (`REGISTERED_USER_ROLES`, modul murni tanpa `next/headers` agar service bisa dipakai/diuji di luar request; di-*re-export* dari `lib/auth.ts`).
  - Server Actions: `app/(portal)/book/actions.ts` (`previewBookingAction`, `confirmBookingAction`), `app/(portal)/history/actions.ts` (`cancelBookingAction`) — masing-masing memanggil `requireSession(ROUTE_ACCESS.xxx)` + Zod.
  - Komponen `components/booking/`: `BookingWorkspace` (alur 5 langkah), `BookingStepBar`, `FacilityCard`, `SlotGrid`, `ConfirmModal` (Shadcn `Dialog`, FR-12), `BookingStatusBadge` (warna semantik STYLE.md untuk semua status Booking/Schedule/SportsFacility), `BookingHistoryList` (Shadcn `Tabs`), `CancelBookingDialog` (Shadcn `AlertDialog`, UC-06).
- **File diubah:** `app/(portal)/book/page.tsx`, `app/(portal)/history/page.tsx` (kerangka → fungsional), `lib/validators.ts` (`bookingRequestSchema`, `cancelBookingSchema`, `BOOKING_WINDOW_DAYS = 30`), `lib/time.ts` (`hasReachedJakarta`), `lib/auth.ts` (impor `REGISTERED_USER_ROLES` dari `lib/roles.ts`).
- **Keputusan desain:**
  1. **State di URL:** lapangan & tanggal di `/book?facility=FAC-0X&date=YYYY-MM-DD` → bertahan saat *hard refresh*, bisa dibagikan, dan divalidasi server (tanggal di luar `hari ini … +30 hari` / format salah → kembali ke hari ini; lapangan tidak dikenal → lapangan `Active` pertama).
  2. **Alur ≤ 5 langkah (Activity 7.3a):** 1 klik kartu lapangan → 2 klik chip tanggal (atau *date picker*) → 3 klik slot → 4 modal Konfirmasi Pemesanan → 5 klik `Konfirmasi Pemesanan`. Step bar 3 fase (STYLE.md 5.3); fase 3 aktif saat modal terbuka.
  3. **Pratinjau vs simpan (Sequence 9.1a 2.4 → 2.5 → 3):** klik slot memanggil `previewBooking` (validasi FR-03/04/05 + waktu, **tanpa menulis DB**) agar konflik (mis. FR-05) langsung tampil sebagai banner merah sebelum modal. Sesuai PRD 4.3 langkah 5, menutup modal tidak membuat booking `Pending` yang mengunci slot. Validasi yang sama **diulang di dalam transaksi** saat konfirmasi.
  4. **`createBooking` (1 transaksi atomik):** `pg_advisory_xact_lock(user)` → `lockSlot` (`FOR UPDATE`) → `validateBookingRules` → insert `Pending` → `confirmBooking` (`Confirmed`) → `updateSlotStatus(Booked)`. Urutan lock tetap (user → slot → nomor urut) sehingga tidak ada siklus *deadlock*. Advisory lock per user diperlukan karena `FOR UPDATE` hanya mengunci 1 baris slot: tanpa itu, 2 request bersamaan dari user yang sama ke 2 lapangan berbeda pada jam yang sama bisa sama-sama lolos cek FR-05.
  5. **Penolakan dicatat `Rejected`** (State Machine 9.3a: `Pending → Rejected`, tampil di tab Riwayat Lalu FR-08): bila validasi gagal di dalam transaksi konfirmasi, baris `Rejected` disimpan dengan pesan penolakan di `actionReason` (`modifiedBy = null`, ditampilkan sebagai *"Ditolak sistem: …"*); slot tidak berubah. Penolakan saat pratinjau tidak dicatat (belum ada `requestBooking`/konfirmasi).
  6. **Kode error 23505** (partial unique index `bookings_active_schedule_uidx`): Drizzle membungkus error `pg` di `cause`; `pgErrorInfo` menelusuri rantai `cause` lalu menerjemahkannya ke `BookingError("SLOT_TAKEN", "Slot … baru saja dipesan pengguna lain (FR-04)…")`.
  7. **`bookingId` berurutan per tanggal slot** (`BK-YYYYMMDD-XXX`, Object Diagram 8.3a): nomor berikutnya = `MAX(split_part(id,'-',3))+1` di bawah `pg_advisory_xact_lock('booking-seq:<tanggal>')` agar 2 booking bersamaan pada tanggal sama tidak bentrok PK.
  8. **Waktu WIB:** seluruh perbandingan memakai `hasReachedJakarta(date, time)` (string `YYYY-MM-DD`/`HH:MM` dari `Intl` zona `Asia/Jakarta`, bukan jam UTC server): slot *"Waktu lewat"* (`now >= startTime`), FR-06 (`now < startTime`, dicek ulang di server), dan `syncCompletedBookings` (`UPDATE … SET Completed WHERE (date, end_time) <= now WIB`). Sinkronisasi `Completed` dijalankan setiap `/history` dimuat.
  9. **Generate slot otomatis** (PRD 4.2): `ensureSchedulesForDate` dipanggil saat `/book` dibuka untuk tanggal yang dipilih, `INSERT … ON CONFLICT DO NOTHING` (idempotent & aman bersamaan). Lapangan `Maintenance`/`Cleaning` mendapat slot `Blocked`; `Inactive` tidak ditampilkan & tidak digenerate. Batas 30 hari ke depan mencegah pembuatan baris tanpa batas dari URL.
  10. **Tampilan slot:** `Booked` > `Blocked` (slot `Blocked` atau lapangan non-`Active`) > `Waktu lewat` > `Available`. Hanya `Available` yang bisa diklik.
  11. **Admin di `/book` = mode pantau** (PRD 3: "/book (pantau)", Use Case 7.1 Admin tidak memiliki UC-03): grid tampil tetapi tombol nonaktif + catatan; server juga menolak (`FORBIDDEN`).
  12. **Pembatalan mandiri:** `SELECT … FOR UPDATE` pada baris booking milik user → `lockSlot` → cek status `Confirmed`/`Modified` & FR-06 → `Cancelled` + slot `Available` (atau `Blocked` bila lapangan sedang non-`Active`) dalam 1 transaksi. Booking milik orang lain dilaporkan "tidak ditemukan".
  13. **Riwayat (FR-08):** `Akan Datang` = `Confirmed`/`Modified` yang belum selesai (urut terdekat); `Riwayat Lalu` = sisanya (urut terbaru). Tiap baris: `bookingId`, lapangan, tanggal, jam, badge status, waktu dibuat, dan catatan alasan (`Diubah/Dibatalkan oleh <nama admin> (<peran>): <actionReason>` untuk transparansi FR-10). Booking yang sudah mulai menampilkan tombol nonaktif + *"Tidak dapat dibatalkan setelah waktu bermain dimulai (FR-06)"*.
  14. Setelah mutasi, Server Action memanggil `refresh()` (`next/cache`, Next 16) agar grid/riwayat langsung sinkron tanpa reload; pratinjau yang gagal memanggil `router.refresh()` sehingga slot yang baru direbut langsung tampil `Booked`.
- **Verifikasi:**
  - [x] Alur booking dari halaman `/book` selesai dalam ≤ 5 langkah (E2E: tepat 5 klik → `BK-20261218-001` `Confirmed`)
  - [x] Uji FR-03 (lapangan `Maintenance` → semua slot nonaktif & server menolak; slot hanya 06:00–19:00, ID slot 20:00 tidak ada), FR-04 (slot `Booked` ditolak — baik saat klik dengan UI usang maupun saat slot direbut ketika modal sudah terbuka), FR-05 (1 user 2 lapangan jam sama ditolak, banner merah, modal tidak muncul)
  - [x] Uji FR-12 (modal menampilkan Lapangan, Tanggal, Slot 1 jam, Pemesan; tutup modal → jumlah baris `bookings` tidak berubah) & FR-07 (slot langsung `Booked`, kembali `Available` setelah batal, diverifikasi langsung di Neon)
  - [x] Uji FR-06 (batal sebelum `startTime` berhasil; booking yang sedang berlangsung → tombol nonaktif + keterangan; server menolak `cancelByUser` pada/lewat `startTime` WIB; tidak bisa batal booking orang lain / booking `Cancelled`)
  - [x] Uji FR-08 (Upcoming & Past lengkap: `Confirmed`, `Completed`, `Cancelled`, `Rejected`; `actionReason` + nama Admin tampil; sinkronisasi `Confirmed → Completed` saat `currentTime >= endTime` WIB)
  - [x] Concurrency (service-level, `Promise.all`): 2 user → slot sama: tepat 1 berhasil, yang kalah mendapat pesan FR-04, hanya 1 booking aktif; 1 user → 2 lapangan jam sama bersamaan: tepat 1 berhasil. Insert langsung booking aktif ganda → `23505` (dibaca via `cause`).
  - [x] *Hard refresh* setelah booking & setelah batal → status tetap (persist Neon); 375px: `/book` & `/history` `scrollWidth = 375`, grid slot 2 kolom, modal muat layar; RBAC Admin `/history` → dialihkan; 0 console error.
  - [x] Hasil: uji service `tsx` **30/30 lulus**, uji E2E browser (Edge headless vs `npm start` + Neon) **37/37 lulus**. Skrip uji disimpan di luar repo (scratchpad) sesuai arahan hemat; data demo dikembalikan dengan `npm run db:reset` setelah uji.
  - [x] `npx tsc --noEmit` (0 error), `npx eslint .` bersih & `npm run build` lulus (`/book`, `/history` = Partial Prerender)
- **Keterbatasan diketahui:**
  - Sinkronisasi `Completed` bersifat *lazy* (saat `/history` dibuka), bukan *cron*; slot tetap `Booked` sebagai arsip. Laporan Tahap 3 sebaiknya memanggil `syncCompletedBookings()` juga sebelum menghitung.
  - Perbandingan waktu beresolusi menit (`HH:MM`): pada `15:59:30` WIB slot `16:00` masih dianggap belum mulai.
  - Baris `Rejected` hanya tercipta bila penolakan terjadi saat konfirmasi (mis. kalah *race*); penolakan pada pratinjau hanya ditampilkan sebagai banner.
  - `actionReason` dipakai juga untuk alasan penolakan sistem pada booking `Rejected` (kolom alasan tunggal di Class Diagram 8.2); dibedakan di UI lewat `modifiedBy = null`.
  - Label tombol tutup bawaan Shadcn Dialog (`sr-only "Close"`) masih Bahasa Inggris (hanya untuk pembaca layar).
- **Catatan Eksperimen AI (untuk refleksi GSLC):**
  - *Mudah dipahami AI:* Sequence 9.1a dan State Machine 9.3a memberi urutan pemanggilan (`createBooking → lockSlot → validateBookingRules → confirmBooking → updateSlotStatus`) yang langsung menjadi kerangka fungsi service; PRD 5.1 (matriks transisi) menjadi daftar uji.
  - *Perlu keputusan manusia/penafsiran:* diagram 9.1a menempatkan pembuatan `Pending` sebelum modal (FR-12), sedangkan PRD 4.3 meminta modal yang ditutup tidak mengunci slot. AI memilih pratinjau tanpa tulis + validasi ulang dalam transaksi, dan mencatat keputusan ini agar bisa ditinjau.
  - *Celah yang ditemukan AI sendiri:* `SELECT … FOR UPDATE` pada slot **tidak cukup** untuk FR-05 bersamaan (2 slot berbeda = 2 lock berbeda) — ditambah advisory lock per user, lalu dibuktikan dengan uji `Promise.all`. Begitu juga nomor urut `bookingId` per tanggal yang bisa bentrok saat bersamaan.
  - *Bug yang tertangkap uji, bukan pembacaan kode:* `createBooking` melempar exception untuk peran Admin padahal tipe kembaliannya `{ ok: false }` (ditemukan uji service); uji E2E awal gagal karena Next.js punya elemen `role="alert"` sendiri (route announcer) dan konten Suspense belum selesai di-stream — keduanya masalah skrip uji, bukan aplikasi, dan dibedakan dengan memeriksa pesan error sebelum memperbaiki.
  - *Pelajaran Next.js 16:* `refresh()` dari `next/cache` (khusus Server Action) menggantikan pola `revalidatePath` untuk menyegarkan halaman saat ini; `searchParams` harus dibaca di dalam `<Suspense>` karena Cache Components.

---

### Tahap 3 — Portal Admin & Facility Manager (UC-08 s.d. UC-11)
- **Status:** Belum dimulai
- **File dibuat/diubah:** *(isi saat selesai)*
- **Keputusan desain:** *(isi saat selesai)*
- **Verifikasi:**
  - [ ] UC-08: tambah/edit lapangan & jam operasional via in-web CRUD; status `Maintenance`/`Cleaning`/`Inactive` otomatis memblokir slot; memperpendek jam buka menghapus slot `Available` di luar jam baru (1-satunya hard delete)
  - [ ] UC-09 & UC-10: pindah jadwal (`Modify`) & batalkan (`Cancel`) booking mewajibkan `actionReason` tidak kosong dan mencatat `modifiedBy`; slot lama/baru otomatis tersinkronisasi
  - [ ] UC-11: laporan harian & utilisasi bulanan terhitung akurat dari data Neon, tersimpan ke tabel `reports`, dapat dilihat `Facility Manager`, dan dapat diekspor CSV / print
  - [ ] Role guard: `Student` tidak bisa mengakses `/admin/*` atau `/reports`; `Facility Manager` hanya bisa meninjau `/reports` (read-only)
  - [ ] `npx tsc --noEmit` (0 error) & `npm run build` lulus
- **Keterbatasan diketahui:** *(isi bila ada)*
- **Catatan Eksperimen AI (untuk refleksi GSLC):** *(isi saat selesai)*

---

### Tahap 4 — Polish Mobile, Reset Demo, QA & Deploy Vercel
- **Status:** Belum dimulai
- **File dibuat/diubah:** *(isi saat selesai)*
- **Verifikasi:**
  - [ ] Uji tampilan mobile (`375px`) tanpa horizontal overflow pada grid slot, modal konfirmasi, dan tabel admin
  - [ ] Tombol Reset Demo Data mengembalikan data bersih (sinkron Object Diagram 8.3a & 8.3b)
  - [ ] Uji concurrency (2 request bersamaan ke slot sama -> tepat 1 berhasil, 1 ditolak dengan pesan jelas)
  - [ ] `npx tsc --noEmit` (0 error) & `npm run build` (production build sukses)
  - [ ] Siap deploy ke Vercel dengan environment variable `DATABASE_URL` & `SESSION_SECRET`
- **Catatan Eksperimen AI (untuk refleksi GSLC):** *(ringkasan akhir kelebihan & keterbatasan AI selama 4 tahap)*

---

## Langkah Berikutnya

1. Mulai **Sesi 3 (Tahap 3)** di sesi baru: baca `CLAUDE.md`, `PROGRESS.md`, lalu `briefings/PRD.md` (Bagian 4–7 & Tahap 3), `briefings/STYLE.md`, dan diagram Tahap 3 (`7.3c`, `9_1b`, `9_1c`, `9_3b`).
2. Untuk Tahap 3, gunakan ulang `lockSlot`, `updateSlotStatus`, `advisoryXactLock`, `validateBookingRules` (FR-05 untuk pemesan saat `modifyByAdmin`), `BookingStatusBadge`, dan `syncCompletedBookings` (panggil sebelum menghitung laporan).
3. Sebelum demo/uji, jalankan `npm run db:reset` agar booking contoh "hari ini" sesuai tanggal berjalan.
