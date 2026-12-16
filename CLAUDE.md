# CLAUDE.md — BINUS Sports Facility Booking System (PDM Final Project)

Baca file ini **pertama kali** sebelum menyentuh kode apa pun di repo ini.

---

## 1. Konteks Proyek

Prototipe web full-stack untuk tugas **AI-Assisted Web Application Design (GSLC)** dan **Final Project mata kuliah Program Design Methods (COMP6840004)** — BINUS University @Malang.

- **Domain:** Sistem Reservasi Fasilitas Olahraga Terpusat di *Sports and Multipurpose Hall* BINUS @Malang (4 fasilitas: `Basketball Court`, `Futsal Court`, `Volleyball Court`, `Badminton Court`; operasional `06:00–19:00` WIB; durasi tepat `1 jam/slot`).
- **Stack Wajib:** Next.js 16 (App Router) + React 19 + TypeScript (strict) + Tailwind CSS v4 + Shadcn UI + Drizzle ORM + Neon PostgreSQL (`DATABASE_URL` di `.env.local`) + Deploy Vercel.
- **Target Presentasi:** Kamis, 17 Desember 2026. Fokus: **100% patuh pada 12 FR, 6 NFR, 11 Use Case, 5 Domain Class, State Machines, dan CRUDE Matrix** — rapi, ringan, siap demo di browser desktop maupun mobile.

---

## 2. Peta Baca Selektif (Hemat Token & Anti Context Bloat)

**JANGAN membaca semua file di `briefings/` dan `diagrams/` sekaligus di setiap sesi.** Setiap sesi = 1 tahap. Ikuti peta baca wajib per tahap berikut:

| Tahap | File yang WAJIB Dibaca | Diagram UML yang Dibaca (di `diagrams/`) |
|---|---|---|
| **Semua Sesi (Wajib)** | `CLAUDE.md` → `PROGRESS.md` | — |
| **Tahap 1** (DB, Drizzle, Seed, Auth UC-01) | `briefings/DATABASE_SETUP.md`, `briefings/PRD.md` (Bagian 1–6 & Tahap 1), `briefings/STYLE.md` | `Section 8/8.2 Class Diagram.drawio.png`, `Section 8/Object Diagram Snapshot 8.3a*.png`, `Section 8/Object Diagram Snapshot 8.3b*.png`, `Section 7/7.1UseCaseBINUS.png` |
| **Tahap 2** (Portal Pengguna UC-02 s.d. UC-07) | `briefings/PRD.md` (Bagian 4–7 & Tahap 2), `briefings/STYLE.md` | `Section 7/7.3aProsesPemesananLapangan.png`, `Section 7/7.3bProsesPembatalanPengguna.png`, `Section 9/Gambar_9_1a_Sequence_Book_Facility.png`, `Section 9/Gambar_9_3a_State_Machine_Booking.png` |
| **Tahap 3** (Portal Admin & Facility Manager UC-08 s.d. UC-11) | `briefings/PRD.md` (Bagian 4–7 & Tahap 3), `briefings/STYLE.md` | `Section 7/7.3c*.png`, `Section 9/Gambar_9_1b_Sequence_Cancel_Manage_Booking.png`, `Section 9/Gambar_9_1c_Sequence_Facility_Report.png`, `Section 9/Gambar_9_3b_State_Machine_SportsFacility.png` |
| **Tahap 4** (Mobile Polish, Reset Demo, QA 12 FR & Vercel) | `briefings/PRD.md` (Bagian 8–10 & Tahap 4), `briefings/STYLE.md` | Tidak perlu baca ulang gambar kecuali verifikasi silang |

- `briefings/SYSTEM_PROPOSAL.md` adalah salinan utuh 51 halaman System Proposal resmi (sumber kebenaran primer). Gunakan hanya untuk pencarian/verifikasi detail spesifik bila ada hal yang kurang jelas di `PRD.md` — **jangan muat seluruh file ke konteks di tiap sesi**.
- `diagrams/Section 9/Gambar_9_2a*` dan `9_2b*` (Communication Diagrams) bersifat isomorfik 1-ke-1 dengan `9_1a` dan `9_1b`, jadi tidak wajib dibaca ulang.

---

## 3. Aturan Keras (Jangan Dilanggar)

1. **Jangan menambah fitur di luar 12 FR dan 6 NFR** (scope freeze). Usulan Q13 (*QR code check-in*, *galeri foto lapangan*, *pengingat ganti password*) adalah *Future Enhancement* (Fase 2) — JANGAN dibangun.
2. **Nama entitas, enum, dan fungsi service wajib konsisten dengan UML Section 8 & 9:**
   - 5 Tabel DB: `users`, `sports_facilities`, `schedules`, `bookings`, `reports`.
   - `role`: `Student`, `Lecturer`, `Staff`, `Admin`, `Facility Manager`.
   - `SportsFacility.status`: `Active`, `Maintenance`, `Cleaning`, `Inactive`.
   - `Schedule.slotStatus`: `Available`, `Booked`, `Blocked`.
   - `Booking.bookingStatus`: `Pending`, `Confirmed`, `Modified`, `Cancelled`, `Completed`, `Rejected`.
   - `Report.reportType`: `DailyReservation`, `MonthlyUtilization`.
3. **Concurrency & Transaction Safety (FR-04, FR-05, FR-07, NFR Reliability):**
   - Pembuatan, konfirmasi, pembatalan, dan modifikasi booking **WAJIB** menggunakan transaksi PostgreSQL (`db.transaction(...)`) dengan row lock (`FOR UPDATE` pada baris `schedules`) + pengaman *partial unique index* pada `bookings(schedule_id)` untuk status aktif (`Pending`, `Confirmed`, `Modified`).
   - Perubahan `Booking.bookingStatus` dan `Schedule.slotStatus` harus selalu terjadi **dalam satu transaksi atomik yang sama**.
   - Validasi FR-05 (1 pengguna maksimal 1 fasilitas pada tanggal + jam mulai yang sama) wajib dicek **di dalam transaksi** sebelum booking dikonfirmasi/disimpan.
4. **Soft Delete vs. Hard Delete (CRUDE Matrix 9.4):**
   - `bookings` dan `sports_facilities` **TIDAK PERNAH** di-hard-delete (`DELETE`). Pembatalan hanya mengubah status menjadi `Cancelled`; penonaktifan lapangan hanya mengubah status menjadi `Inactive` / `Maintenance` / `Cleaning` sembari memblokir slot terkait (`Blocked`).
   - Satu-satunya *hard delete* (`DELETE`) yang diizinkan di seluruh sistem adalah menghapus baris `schedules` berstatus `Available` yang berada di luar rentang jam operasional baru saat Admin memperpendek jam buka (UC-08).
5. **Alasan Wajib Admin (UC-10 / FR-10):** `modifyByAdmin` dan `cancelByAdmin` **WAJIB** memvalidasi `actionReason.trim().length > 0` baik di sisi klien (tombol simpan nonaktif jika kosong) maupun di sisi server/Zod schema, lalu mencatat `modifiedBy = admin.userId`.
6. **Batas Waktu Batal Pengguna (UC-06 / FR-06):** `cancelByUser` **WAJIB** memverifikasi `currentTime < startTime` (zona waktu `Asia/Jakarta` / WIB) di sisi server dan menolak jika jadwal sudah dimulai/lewat.
7. **Simulated Microsoft SSO + Role Switcher (UC-01 / FR-01):**
   - Gunakan simulasi autentikasi Microsoft SSO + CAPTCHA + 2FA/Passkey yang realistis (bukan OAuth Azure AD asli) dengan sesi signed HTTP-only cookie berumur **24 jam** (`sessionExpiry`), pengecekan batas `< 300` sesi aktif, dan tombol *Quick Demo Account* (`Student`, `Admin`, `Facility Manager`) agar demo di kelas cepat.
8. **Keamanan Kredensial:** **JANGAN PERNAH** menaruh `DATABASE_URL` asli, password, atau `SESSION_SECRET` di file kode, `.md`, atau repo Git. Semua rahasia hanya di `.env.local` (pastikan `.env*.local` ada di `.gitignore`).
9. **Drizzle Migration Best Practice:** Gunakan `npx drizzle-kit generate` dan `npx drizzle-kit migrate` — **jangan** memakai `drizzle-kit push` sebagai pengganti migrasi agar riwayat `.sql` di folder `drizzle/` terlacak rapi.
10. **Tailwind CSS v4 & Light Mode Only:** Repo ini memakai **Next.js 16 + Tailwind CSS v4** (`@import "tailwindcss";` dan `@theme inline` di `app/globals.css`). Jangan membuat `tailwind.config.ts` v3 kecuali benar-benar diperlukan oleh plugin. **Light mode saja** — jangan buat toggle dark mode.
11. **Anti-AI-Slop UI:** Patuhi `briefings/STYLE.md` 100% — dilarang memakai emoji, dilarang membuat landing page marketing panjang, dilarang memakai kartu bergaris kiri tebal berulang-ulang, dilarang memakai gradien neon.
12. **Jika ada ambiguitas teknis, tanyakan — jangan menebak.**

---

## 4. Arsitektur Modular (Satu File = Satu Tanggung Jawab)

Jangan menumpuk query Drizzle atau validasi bisnis langsung di dalam komponen React (`app/**/page.tsx`). Pisahkan dengan tegas:

```
binus-sport-booking/
├── CLAUDE.md
├── PROGRESS.md
├── drizzle.config.ts
├── .env.example
├── .env.local                     # RAHASIA — jangan commit!
├── briefings/
│   ├── SYSTEM_PROPOSAL.md
│   ├── PRD.md
│   ├── DATABASE_SETUP.md
│   └── STYLE.md
├── diagrams/                      # Referensi UML (read-only, jangan ubah)
├── drizzle/                       # File migrasi SQL hasil drizzle-kit generate
├── db/
│   ├── index.ts                   # Pool node-postgres + Drizzle instance
│   ├── schema.ts                  # 5 tabel + pgEnum + indexes + relations
│   ├── seed.ts                    # Idempotent seed + helper resetDemoData()
│   └── migrate.ts                 # Runner migrasi (opsional via tsx)
├── lib/
│   ├── auth.ts                    # Signed HTTP-only cookie (24 jam), session helper, role guard
│   ├── time.ts                    # Helper tanggal/jam WIB (Asia/Jakarta), generate slot 1 jam
│   ├── validators.ts              # Zod schema semua input (booking, cancel, admin CRUD, reason)
│   └── services/
│       ├── auth.service.ts        # authenticate, verify2FAOrPasskey, logout, checkActiveLimit
│       ├── facility.service.ts    # getAvailableSlots, addFacility, updateFacility, setStatus
│       ├── schedule.service.ts    # checkSlotAvailability, lockSlot, updateSlotStatus, setOperatingSchedule
│       ├── booking.service.ts     # createBooking, validateBookingRules, confirmBooking, cancelByUser, modifyByAdmin, cancelByAdmin, getBookingHistory
│       └── report.service.ts      # generateDailyReport, generateMonthlyUtilization, exportSummary
├── components/
│   ├── ui/                        # Komponen Shadcn UI
│   ├── layout/                    # PortalChrome, SidebarContent, PortalTopBar (+Sheet mobile), LogoutDialog, RoleBadge (lihat STYLE.md 5.1)
│   ├── booking/                   # FacilityCard, SlotGrid, ConfirmModal, BookingStatusBadge
│   ├── admin/                     # FacilityFormDialog, AdminBookingActionDialog, ReportCharts
│   └── auth/                      # SimulatedSsoForm, CaptchaWidget, TwoFactorStep, QuickRoleButtons
└── app/
    ├── globals.css                # Tailwind v4 @theme inline + palet BINUS Light Mode
    ├── layout.tsx                 # Font Inter / Plus Jakarta Sans + Toaster
    ├── page.tsx                   # Redirect otomatis: belum login -> /login, sudah login -> dashboard sesuai role
    ├── login/page.tsx             # Portal Login Microsoft SSO + CAPTCHA + 2FA/Passkey + Quick Demo
    ├── (portal)/
    │   ├── layout.tsx             # Shell terproteksi sesi 24 jam + navigasi role-based
    │   ├── book/page.tsx          # Cek ketersediaan + alur booking <= 5 langkah (UC-02, 03, 04, 05)
    │   ├── history/page.tsx       # Riwayat Upcoming/Past + Cancel Mandiri (UC-06, 07)
    │   ├── admin/
    │   │   ├── facilities/page.tsx # In-Web CRUD Fasilitas & Jadwal (UC-08)
    │   │   └── bookings/page.tsx   # Kelola Booking + Alasan Wajib (UC-09, 10)
    │   └── reports/page.tsx       # Laporan Harian & Utilisasi Bulanan + Export CSV/Print (UC-11)
    └── api/
        ├── health/route.ts        # Cek koneksi DB
        ├── demo/reset/route.ts    # POST reset & re-seed data demo (eksplisit saja)
        └── reports/export/route.ts # GET export CSV laporan (exportSummary)
```

---

## 5. Alur Kerja Antar Sesi (Wajib Diikuti)

1. **Satu Tahap = Satu Sesi Baru.** Jangan loncat ke tahap berikutnya sebelum tahap berjalan lulus verifikasi.
2. **Awal Sesi:** Baca `CLAUDE.md` → baca `PROGRESS.md` → baca file `briefings/` dan `diagrams/` sesuai Peta Baca tahap tersebut.
3. **Jangan menebak isi file dari ingatan** — selalu baca file target sebelum mengedit.
4. **Verifikasi Wajib Sebelum Menutup Tahap:**
   - Jalankan `npx tsc --noEmit` → **0 error**.
   - Jalankan `npm run build` → **lulus tanpa error**.
   - Uji fungsional sesuai daftar cek tahap di `PRD.md` (termasuk *hard refresh* browser untuk memastikan persistensi di Neon PostgreSQL).
   - Perbarui `PROGRESS.md`: status tahap, daftar file dibuat/diubah, keputusan desain, keterbatasan diketahui, dan **Catatan Eksperimen AI** (untuk refleksi forum GSLC).
5. **Aturan Berhenti:** Jika perbaikan bug/error gagal 2 kali dengan pendekatan yang sama, berhenti dan jelaskan akar masalahnya ke pemilik proyek sebelum mencoba variasi ketiga.

---

## 6. Perintah Penting

```bash
# Development
npm run dev

# Type-check & Production Build (wajib lulus di tiap tahap)
npx tsc --noEmit
npm run build

# Drizzle ORM (Neon PostgreSQL)
npx drizzle-kit generate
npx drizzle-kit migrate
npx tsx db/seed.ts
```

## 7. Bahasa

- UI aplikasi (navigasi, label form, pesan error, notifikasi): **Bahasa Indonesia natural** dengan mempertahankan istilah domain UML resmi dalam Bahasa Inggris (`Basketball Court`, `Futsal Court`, `Volleyball Court`, `Badminton Court`, `Available`, `Booked`, `Blocked`, `Pending`, `Confirmed`, `Modified`, `Cancelled`, `Completed`, `Rejected`, `Active`, `Maintenance`, `Cleaning`, `Inactive`).
- Nama variabel, fungsi, file, tabel, dan kolom: **Bahasa Inggris** (`camelCase` di TypeScript, `snake_case` di PostgreSQL).
- Komentar singkat fungsi service boleh Bahasa Indonesia/Inggris yang jelas, merujuk kode FR/UC terkait.
