# STYLE.md — Design System & Panduan UI Anti-AI-Slop

Panduan visual wajib untuk seluruh komponen UI dan halaman **BINUS Sports Facility Booking System** menggunakan **Tailwind CSS v4** dan **Shadcn UI**.

---

## 1. Arah Visual & Karakter Produk

- **Karakter:** *Campus Operational Portal* — bersih, tegas, efisien, dan bernuansa institusi akademik modern (seperti portal reservasi universitas yang serius, bukan landing page startup generik).
- **Mode:** **Light Mode Only** (latar putih/abu sangat terang agar konsisten dengan seluruh grafik survei & diagram UML di System Proposal, serta paling terbaca saat diproyeksikan di layar kelas).
- **Entry Point:** Tidak ada *marketing hero* atau *landing page* panjang. Rute `/` langsung mengarahkan pengguna ke `/login` (jika belum masuk) atau langsung ke workspace operasional sesuai peran (`/book` untuk Student/Lecturer/Staff, `/admin/bookings` untuk Admin, `/reports` untuk Facility Manager).
- **Bahasa Campuran Natural:** Navigasi, instruksi, tombol, dan pesan error menggunakan **Bahasa Indonesia yang ringkas & jelas**, sementara nama lapangan (`Basketball Court`, `Futsal Court`, `Volleyball Court`, `Badminton Court`) dan label status domain (`Available`, `Booked`, `Blocked`, `Pending`, `Confirmed`, `Modified`, `Cancelled`, `Completed`, `Rejected`, `Active`, `Maintenance`, `Cleaning`, `Inactive`) menggunakan istilah baku UML.

---

## 2. Palet Warna (Selaras Grafik Survei & Diagram UML Proposal)

Definisikan token warna di `app/globals.css` menggunakan sintaks **Tailwind CSS v4 (`@import "tailwindcss";` + `@theme inline`)**:

| Peran Warna | Hex | Penggunaan |
|---|---|---|
| **Primary — BINUS Deep Navy** | `#0B3D6B` | Header/brand mark, tombol aksi utama (`Primary Button`), heading utama, border fokus/aktif |
| **Primary Hover** | `#082E52` | State hover tombol primary |
| **Secondary — Medium Blue** | `#1F6FB2` | Link, indikator langkah aktif, highlight grafik utilisasi, badge informasi |
| **Accent — Warm Amber** | `#D97706` | Dipakai SANGAT HEMAT (maks. 5% layar): status `Maintenance` / `Cleaning` / `Modified`, peringatan kapasitas |
| **Canvas Background** | `#F8FAFC` | Latar utama area konten portal (Slate 50) |
| **Surface / Card** | `#FFFFFF` | Permukaan panel, tabel, modal, dan kartu slot |
| **Border Halus** | `#E2E8F0` | Garis pemisah tipis (`1px solid`), pembatas tabel, border kartu |
| **Text Primary** | `#0F172A` | Teks judul & isi utama (kontras tinggi, jangan pakai hitam pekat `#000000`) |
| **Text Muted** | `#475569` | Label sekunder, keterangan jam, metadata |

### Warna Semantik Status (Konsisten di Seluruh Halaman)

| Status | Background | Text | Border |
|---|---|---|---|
| `Available` / `Active` / `Completed` | `#ECFDF5` | `#166534` | `#BBF7D0` |
| `Confirmed` | `#EFF6FF` | `#1E40AF` | `#BFDBFE` |
| `Booked` (slot terisi di grid) | `#F1F5F9` | `#64748B` | `#CBD5E1` |
| `Pending` / `Modified` / `Maintenance` / `Cleaning` | `#FFFBEB` | `#92400E` | `#FDE68A` |
| `Blocked` / `Inactive` | `#F1F5F9` | `#475569` | `#CBD5E1` |
| `Cancelled` / `Rejected` / Error | `#FEF2F2` | `#991B1B` | `#FECACA` |

---

## 3. Tipografi (Next.js `next/font/google`)

- **UI & Body Font:** `Plus Jakarta Sans` atau `Inter` (muat via `next/font/google` di `app/layout.tsx`, hubungkan ke `--font-sans` di `@theme inline`).
- **Angka, Jam, & Kode ID (`BK-...`, `FAC-04`, `06:00–07:00`):** Gunakan `tabular-nums` (dan opsional `JetBrains Mono` untuk kode ID) agar kolom jam dan tabel angka sejajar rapi.
- **Skala Tipografi:**
  - Judul Halaman (`h1`): `22px–24px` (`text-xl sm:text-2xl font-semibold tracking-tight text-slate-900`)
  - Judul Seksi (`h2`): `16px–18px` (`text-base sm:text-lg font-semibold text-slate-900`)
  - Body & Label Form: `14px` (`text-sm`)
  - Metadata / Badge: `12px` (`text-xs font-medium`)

---

## 4. Aturan Anti-AI-Slop (Larangan Keras)

1. **DILARANG memakai emoji** di mana pun pada antarmuka (judul, tombol, badge, toast, label lapangan). Gunakan ikon garis tipis yang seragam dari **`lucide-react`** (`strokeWidth={1.75}`, ukuran `16px–18px`).
2. **DILARANG memakai gradien neon/ungu/biru mencolok** pada background halaman, tombol, atau kartu. Gunakan warna solid bersih dan border tipis `1px solid #E2E8F0`.
3. **DILARANG memakai pola "left-accent colored border cards"** (`border-l-4 border-blue-500`) secara berulang-ulang pada setiap daftar atau KPI. Gunakan border rata `1px` dan ruang kosong (*whitespace*) yang lega.
4. **DILARANG memakai bayangan tebal (`shadow-xl`, `shadow-2xl`)** pada kartu konten biasa. Kartu cukup `border border-slate-200 bg-white rounded-lg` (tanpa shadow atau maksimal `shadow-xs`); shadow sedang (`shadow-lg`) hanya untuk modal/dialog.
5. **DILARANG membuat animasi berlebihan** (tidak ada bounce, pulse terus-menerus, atau animasi masuk lambat). Cukup transisi halus `transition-colors duration-150`.
6. **DILARANG menumpuk terlalu banyak *pill badge* dekoratif** di atas judul halaman (seperti kicker `AI-POWERED`, `REAL-TIME SYSTEM`, dsb.). Tampilkan hanya informasi operasional yang memang dipakai pengguna.

---

## 5. Pola Layout Utama (Mobile-First 375px → Desktop 1280px)

### 5.1 Shell Navigasi Portal (`(portal)/layout.tsx`) — Left Sidebar + Top Utility Bar

> **Pola baku sejak revisi UI Tahap 1 (2026-12-16). JANGAN kembali ke Top Navbar horizontal atau Bottom Navigation Bar.**

- **Struktur:** `div.min-h-dvh.bg-slate-50/80.md:pl-64` → `<Suspense><PortalChrome/></Suspense>` (sidebar + top bar, membaca sesi saat request) → `<main class="mx-auto max-w-6xl 2xl:max-w-7xl px-4 py-6 sm:px-6 md:px-8 md:py-8">`. Halaman baru cukup mengisi `<main>`; jangan membuat header/nav sendiri.
- **Left Sidebar (desktop `md:` ke atas):** `fixed inset-y-0 left-0 w-64 bg-white border-r border-slate-200`, kolom flex penuh tinggi, dipisah `Separator` tipis antar-seksi:
  1. **Header (`h-14`)**: logo BINUS `/binus-logo.png` (tinggi tetap `h-9 w-auto`, proporsi 615×369 dijaga — tidak pernah di-stretch) + garis vertikal tipis + teks `BINUS Sports` (Navy, semibold) / `@Malang` (muted).
  2. **Navigasi terkelompok per peran** dengan label grup `text-[11px] font-semibold uppercase tracking-wider text-slate-400`:
     - Student/Lecturer/Staff → `LAYANAN PENGGUNA`: `Pesan Lapangan` (`/book`), `Riwayat Saya` (`/history`).
     - Admin → `ADMINISTRASI`: `Kelola Booking`, `Fasilitas & Jadwal`, `Pantau Slot` (`/book`); `PELAPORAN`: `Laporan`.
     - Facility Manager → `PELAPORAN`: `Laporan`.
     - Item: `min-h-10 rounded-lg px-3 gap-3 text-sm`, ikon `lucide-react` `18px strokeWidth 1.75`. **Aktif:** `bg-[#0B3D6B]/10 text-[#0B3D6B] font-medium` + indikator batang kecil `3px` rounded di sisi kiri item (hanya pada item nav, bukan pola kartu). Hover: `bg-slate-100 text-slate-900`.
     - Sumber data tunggal: `components/layout/nav-items.ts` (`navGroupsForRole`). Tambah menu baru di sana, bukan hard-code di komponen.
  3. **Footer (pinned bawah)**: avatar lingkaran inisial (`size-9 bg-[#0B3D6B]/10 text-[#0B3D6B]`), nama (truncate), `RoleBadge`, sisa sesi `Sesi 24j · sisa Xj YYm` (ikon jam), lalu tombol `Keluar` (outline, lebar penuh).
- **Top Utility Bar:** `sticky top-0 h-14 bg-white border-b border-slate-200`: tombol menu (`md:hidden`), breadcrumb `Grup › Halaman aktif` (grup disembunyikan < `sm`), dan tanggal hari ini WIB di kanan (`Rabu, 16 Desember 2026 WIB`; ringkas `16 Des WIB` di mobile). Judul halaman (`h1`) tetap ditulis di dalam konten.
- **Mobile (`< 768px`):** sidebar desktop disembunyikan; tombol menu membuka Shadcn **`Sheet` side="left"** (`w-72 max-w-[85vw]`) berisi komponen sidebar yang sama (`SidebarContent`); klik item menutup drawer. Tidak ada bottom bar, tidak ada tumpang tindih, 0 horizontal scroll di 375px.
- **Logout wajib via Shadcn `AlertDialog`** (`components/layout/LogoutDialog.tsx`): judul `Keluar dari BINUS Sports?`, deskripsi bahwa sesi login aktif akan diakhiri, tombol `Batal` (outline) dan `Ya, Keluar` (Navy `#0B3D6B` solid, spinner saat proses). Tombol `Keluar` tidak pernah langsung logout. Pola konfirmasi yang sama dipakai untuk aksi berisiko lain (mis. batal booking) di Tahap 2–3.
- **Favicon:** `app/icon.png` (logo BINUS); `/favicon.ico` di-*rewrite* ke `/icon.png` di `next.config.ts`.

### 5.2 Halaman `/login` — Split-Screen Institutional Login

- **Tata letak:** `main.grid.min-h-dvh lg:grid-cols-2` (dua kolom seimbang mulai `lg`), harus **muat 1 layar** di 1366×768 dan 1440×900 tanpa scroll dan tanpa teks terpotong.
- **Rasio split `lg:grid-cols-2` seimbang** di proyektor `1280x720`/`1366x768` maupun monitor `1440x900`/`1920x1080`: konten panel kiri terpusat `max-w-lg`, form panel kanan `max-w-[440px] w-full`; seluruh form + 3 akun demo muat 1 layar di `1366x768`.
- **Panel kiri (desktop saja):** latar Navy solid `#0B3D6B` + pola **garis grid geometris sangat halus** (`white/6%`, ukuran 44px — bukan gradien warna/neon):
  - Kotak putih `rounded-xl px-4 py-3` berisi `/binus-logo.png` (`h-14 w-auto`).
  - Judul `BINUS Sports Facility Booking System` (`text-3xl font-semibold`), subjudul `Sports and Multipurpose Hall — BINUS @Malang` (`white/70`).
  - Garis pemisah `white/15`, lalu 3 fakta operasional dengan ikon dalam kotak `border-white/15`: 4 lapangan olahraga; `06:00–19:00 WIB` slot 1 jam; Microsoft SSO + 2FA/Passkey (sesi 24 jam).
  - Baris bawah (dipisah `border-white/15`): `Sesi aktif: X / 300` (NFR Performance) dan catatan `Prototipe: SSO, 2FA & Passkey disimulasikan`.
- **Panel kanan (`bg-white`):** form terpusat `max-w-[440px] w-full`, `h1` `Masuk ke portal` + deskripsi singkat, lalu:
  - Input BINUS ID (placeholder `BN001234567 atau nama@binus.ac.id`, hint format 11 karakter) / email `@binus.ac.id`, tombol utama **`Masuk dengan Akun Microsoft`**, dan CAPTCHA matematika → langkah 2FA (OTP 6 digit) / Passkey (simulasi) di tempat yang sama.
  - Border input `#CBD5E1` (token `--input`) dengan fokus ring Navy; tombol utama Navy `#0B3D6B` solid dan **tidak dibuat disabled/pudar** saat form kosong — validasi ditangani server (Zod) dengan pesan jelas.
  - Pemisah `Akses cepat demo` lalu **daftar vertikal 3 baris ringkas (1 kolom)**: peran (teks Navy kecil), nama lengkap, dan BINUS ID `BN00...` (mono, rata kanan) tampil utuh **tanpa elipsis**, plus ikon chevron.
- **Portal setelah login:** sidebar menampilkan BINUS ID (mono) di bawah nama; akun baru hasil JIT provisioning mendapat toast sekali `Akun aktif. BINUS ID Anda: BN00xxxxxxx`.
- **Mobile (< `lg`):** 1 kolom: header ringkas (logo `h-8` + nama layanan) di atas, form di tengah, `Sesi aktif` + catatan prototipe di footer; 0 horizontal scroll di 375px.
- Tanpa kartu mengambang tunggal di tengah layar kosong, tanpa ilustrasi hero, tanpa emoji.

### 5.3 Halaman `/book` (Alur ≤ 5 Langkah — Paling Kritis Saat Demo)
- **Step Bar Ringkas** di bagian atas (3 fase visual jelas: `1. Pilih Lapangan & Tanggal` → `2. Pilih Slot 1 Jam` → `3. Konfirmasi`). Mobile (`< sm`): `grid-cols-3 gap-2`, nomor di atas + label ringkas utuh di bawah (`Lapangan`, `Slot 1 Jam`, `Konfirmasi`); `sm:` horizontal lengkap dengan garis penghubung.
- **Kartu lapangan:** header `flex-wrap gap-1.5` + `min-w-0` pada nama sehingga badge status (`shrink-0`) turun ke baris berikutnya alih-alih keluar kartu di 375px.
- **Baris `Tanggal lain` (juga di `/reports`):** `flex flex-col sm:flex-row sm:items-center gap-2 w-full`, tombol DatePicker `w-full min-w-0 sm:w-44`. Strip 7 hari menggulir di dalam kontainernya sendiri (`min-w-0 overflow-x-auto`) — halaman tidak boleh horizontal scroll (`scrollWidth <= innerWidth`).
- **Selector 4 Lapangan:** Grid 2×2 di mobile, 4 kolom di desktop (`Basketball Court`, `Futsal Court`, `Volleyball Court`, `Badminton Court`), menampilkan nama, jam operasional (`06:00–19:00`), status badge (`Active` / `Maintenance` / `Cleaning`), dan jumlah slot kosong hari itu.
- **Pemilih Tanggal:** Strip tanggal cepat (Hari Ini, Besok, +2 s.d. +6 hari) + date picker standar.
- **Grid Slot Waktu (13 Slot: 06:00–19:00):** Grid 2 kolom (mobile), 3–4 kolom (desktop). Tiap sel slot adalah tombol bersih dengan jam (`tabular-nums`) dan badge status (`Available` / `Booked` / `Blocked`).
- **Modal Konfirmasi (FR-12):** Ringkasan rapi dalam format *key–value* (Lapangan, Tanggal, Slot Waktu 1 Jam, Pemesan) + tombol primer `Konfirmasi Pemesanan` (`#0B3D6B`) dan tombol sekunder `Batal`.
- **Error Banner Jelas:** Jika terjadi penolakan (FR-03/04/05), tampilkan alert merah bersih (`#FEF2F2`, teks `#991B1B`) dengan penyebab spesifik agar mudah dibaca pengguna.

### 5.4 Halaman Admin (`/admin/facilities`, `/admin/bookings`) & `/reports`
- **KPI Strip Ringkas:** 3–4 metrik angka datar (`bg-white border border-slate-200 rounded-lg p-4`, angka besar `text-2xl font-semibold tabular-nums`, label kecil muted) — tanpa ikon besar berwarna mencolok.
- **Tabel Data:** Header latar `#F8FAFC`, teks `text-xs font-medium uppercase tracking-wider text-slate-600`, tinggi baris lega (`py-3`), dan di layar mobile berubah menjadi daftar kartu tumpuk (*stacked card list*) agar tidak pernah ada *horizontal scroll* yang merusak tampilan HP.
- **Modal Alasan Wajib Admin (FR-10):** Textarea `Alasan Perubahan / Pembatalan *` disertai teks pembantu *"Wajib diisi untuk transparansi pengguna dan catatan audit (FR-10)"*; tombol submit tetap `disabled` selama teks kosong.
- **Print Styling (`/reports`):** Sembunyikan navbar, filter, dan tombol aksi dengan kelas `print:hidden` sehingga saat klik `Cetak / PDF`, hanya kop laporan, metrik utilisasi, dan tabel ringkasan yang tercetak rapi.

---

## 6. Komponen Shadcn UI yang Direkomendasikan

Pasang hanya komponen yang benar-benar dipakai (jangan instal semua):
```bash
npx shadcn@latest init
npx shadcn@latest add button card badge dialog input label select tabs textarea table alert sonner separator
```
*(Sesuaikan warna `--primary` di `app/globals.css` ke `#0B3D6B` dan `--primary-foreground` ke `#FFFFFF` agar seluruh komponen Shadcn otomatis mengikuti identitas BINUS Deep Navy.)*
