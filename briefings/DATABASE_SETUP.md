# DATABASE_SETUP.md — Drizzle ORM + Neon PostgreSQL

Panduan lengkap konfigurasi database, definisi skema 5 tabel (sesuai Class Diagram 8.2), alur migrasi resmi (`generate` → `migrate`), dan *seed data* (sesuai Object Diagram 8.3a & 8.3b).

---

## 1. Environment Variables & Keamanan

Buat file `.env.local` di root proyek (JANGAN pernah di-commit ke Git; pastikan `.env*.local` tercantum di `.gitignore`):

```env
DATABASE_URL="postgresql://<user>:<password>@<neon-pooler-host>/<dbname>?sslmode=require"
SESSION_SECRET="ganti-dengan-minimal-32-karakter-acak-yang-aman"
```

### Catatan Teknis Kritis: `pg` (`node-postgres`) + Neon `channel_binding=require`
- Proyek ini memakai **`pg` (`node-postgres` Pool) + `drizzle-orm/node-postgres`** (bukan `neon-http`) agar mendukung **transaksi PostgreSQL interaktif dengan `SELECT ... FOR UPDATE`** yang diwajibkan untuk `lockSlot()` (*concurrency control* FR-04 & FR-05).
- Pada sebagian versi `pg` di Windows/Node.js, parameter `?channel_binding=require` pada connection string Neon dapat memicu error handshake SSL/SCRAM.
- **Aturan di `db/index.ts` dan `drizzle.config.ts`:**
  1. Baca `process.env.DATABASE_URL`.
  2. Gunakan `ssl: { rejectUnauthorized: false }` (atau parsing URL aman yang tetap mempertahankan `sslmode=require` dan secara opsional menghapus parameter `channel_binding` hanya jika `pg` gagal berjabat tangan saat migrasi/koneksi — uji saat `npx drizzle-kit migrate` di Tahap 1 dan catat hasilnya di `PROGRESS.md`).
  3. Di Next.js dev mode (*hot reload*), simpan instance `Pool` di `globalThis` agar tidak membocorkan koneksi ke Neon.

---

## 2. Paket yang Diinstal di Tahap 1

```bash
npm install drizzle-orm pg zod lucide-react dotenv
npm install -D drizzle-kit @types/pg tsx
```

Tambahkan juga script bantu di `package.json`:

```json
{
  "scripts": {
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate",
    "db:seed": "tsx db/seed.ts",
    "db:studio": "drizzle-kit studio"
  }
}
```

---

## 3. Konfigurasi `drizzle.config.ts`

```ts
import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: ".env.local" });

export default defineConfig({
  schema: "./db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
  verbose: true,
  strict: true,
});
```

---

## 4. Spesifikasi Skema Database (`db/schema.ts`) — 5 Domain Class

Seluruh nama tabel, kolom, enum, dan relasi diturunkan langsung dari **Section 8.2 Domain Class Diagram** dan **Section 9.4 CRUDE Matrix**.

### 4.1 PostgreSQL Enums (`pgEnum`)

| Nama Enum Drizzle | Nilai Valid (Persis UML Section 8 & 9) |
|---|---|
| `userRoleEnum` (`user_role`) | `'Student'`, `'Lecturer'`, `'Staff'`, `'Admin'`, `'Facility Manager'` |
| `facilityStatusEnum` (`facility_status`) | `'Active'`, `'Maintenance'`, `'Cleaning'`, `'Inactive'` |
| `slotStatusEnum` (`slot_status`) | `'Available'`, `'Booked'`, `'Blocked'` |
| `bookingStatusEnum` (`booking_status`) | `'Pending'`, `'Confirmed'`, `'Modified'`, `'Cancelled'`, `'Completed'`, `'Rejected'` |
| `reportTypeEnum` (`report_type`) | `'DailyReservation'`, `'MonthlyUtilization'` |

### 4.2 Tabel 1: `users` (Class `User`)

| Kolom SQL | Property TS | Tipe & Constraint | Keterangan UML |
|---|---|---|---|
| `user_id` | `userId` | `varchar(32)` PK | Format `USR-001`, `USR-ADM01`, `USR-FM01`, atau `USR-<shortid>` |
| `binus_id` | `binusId` | `varchar(32)` NOT NULL UNIQUE | BINUS ID resmi 11 karakter `BN` + 9 digit (`/^BN\d{9}$/i`, disimpan uppercase, mis. `BN001234567`); akun JIT: `BN00` + 7 digit acak unik |
| `name` | `name` | `varchar(120)` NOT NULL | Nama lengkap civitas akademika |
| `email` | `email` | `varchar(160)` NOT NULL UNIQUE | Email `@binus.ac.id` |
| `role` | `role` | `userRoleEnum` NOT NULL DEFAULT `'Student'` | Menentukan RBAC |
| `is_two_factor_enabled` | `isTwoFactorEnabled` | `boolean` NOT NULL DEFAULT `true` | Status 2FA / Passkey (UC-01) |
| `session_expiry` | `sessionExpiry` | `timestamp with time zone` NULL | Diperbarui +24 jam setiap login |
| `created_at` | `createdAt` | `timestamp with time zone` NOT NULL DEFAULT `now()` | Waktu provisioning pertama |

### 4.3 Tabel 2: `sports_facilities` (Class `SportsFacility`)

| Kolom SQL | Property TS | Tipe & Constraint | Keterangan UML |
|---|---|---|---|
| `facility_id` | `facilityId` | `varchar(32)` PK | `FAC-01` s.d. `FAC-04` (atau `FAC-XX` untuk tambahan in-web CRUD) |
| `facility_name` | `facilityName` | `varchar(100)` NOT NULL UNIQUE | `Basketball Court`, `Futsal Court`, `Volleyball Court`, `Badminton Court` |
| `operating_start_time` | `operatingStartTime` | `varchar(5)` NOT NULL DEFAULT `'06:00'` | Format `HH:MM` (24-jam WIB) |
| `operating_end_time` | `operatingEndTime` | `varchar(5)` NOT NULL DEFAULT `'19:00'` | Format `HH:MM` (24-jam WIB) |
| `status` | `status` | `facilityStatusEnum` NOT NULL DEFAULT `'Active'` | `Active` / `Maintenance` / `Cleaning` / `Inactive` (soft delete) |
| `updated_at` | `updatedAt` | `timestamp with time zone` NOT NULL DEFAULT `now()` | Audit pembaruan admin |

### 4.4 Tabel 3: `schedules` (Class `Schedule` — Komposisi `SportsFacility (1) — Schedule (1..*)`)

| Kolom SQL | Property TS | Tipe & Constraint | Keterangan UML |
|---|---|---|---|
| `schedule_id` | `scheduleId` | `varchar(48)` PK | Format konsisten: `SCH-<FACNUM>-YYYYMMDD-HH` (mis. `SCH-04-20261216-16`) |
| `facility_id` | `facilityId` | `varchar(32)` NOT NULL FK → `sports_facilities.facility_id` (`ON DELETE CASCADE`) | Relasi komposisi |
| `date` | `date` | `varchar(10)` NOT NULL | Format ISO `YYYY-MM-DD` (WIB) agar bebas bug pergeseran timezone |
| `start_time` | `startTime` | `varchar(5)` NOT NULL | Format `HH:MM` (mis. `'16:00'`) |
| `end_time` | `endTime` | `varchar(5)` NOT NULL | Format `HH:MM`, tepat +1 jam (`'17:00'`) |
| `slot_status` | `slotStatus` | `slotStatusEnum` NOT NULL DEFAULT `'Available'` | `Available` / `Booked` / `Blocked` |

- **Unique Index Wajib:** `uniqueIndex('schedules_facility_date_start_uidx').on(table.facilityId, table.date, table.startTime)` — mencegah duplikasi slot untuk lapangan, tanggal, dan jam yang sama.

### 4.5 Tabel 4: `bookings` (Class `Booking` — `Schedule (1) — Booking (0..1)` aktif)

| Kolom SQL | Property TS | Tipe & Constraint | Keterangan UML |
|---|---|---|---|
| `booking_id` | `bookingId` | `varchar(36)` PK | Format `BK-YYYYMMDD-XXX` |
| `user_id` | `userId` | `varchar(32)` NOT NULL FK → `users.user_id` | Pemesan |
| `facility_id` | `facilityId` | `varchar(32)` NOT NULL FK → `sports_facilities.facility_id` | Lapangan yang dipesan |
| `schedule_id` | `scheduleId` | `varchar(48)` NOT NULL FK → `schedules.schedule_id` | Slot waktu yang ditempati |
| `booking_status` | `bookingStatus` | `bookingStatusEnum` NOT NULL DEFAULT `'Pending'` | 6 status State Machine 9.3a |
| `created_at` | `createdAt` | `timestamp with time zone` NOT NULL DEFAULT `now()` | Timestamp pembuatan |
| `action_reason` | `actionReason` | `text` NULL | Alasan wajib saat Admin Modify/Cancel (FR-10 / UC-10) |
| `modified_by` | `modifiedBy` | `varchar(32)` NULL FK → `users.user_id` | `userId` Admin yang mengubah/membatalkan |

- **Partial Unique Index Anti-Double-Booking (FR-04 & NFR Reliability — WAJIB!):**
  ```ts
  uniqueIndex("bookings_active_schedule_uidx")
    .on(table.scheduleId)
    .where(sql`${table.bookingStatus} IN ('Pending', 'Confirmed', 'Modified')`)
  ```
  *Alasan:* Menjamin pada level PostgreSQL bahwa satu `schedule_id` hanya boleh ditempati maksimal **1 booking aktif**, sambil tetap memperbolehkan banyak riwayat `Cancelled` / `Rejected` pada slot yang sama (persis penjelasan relasi `Schedule (1) — Booking (0..1)` pada Section 8.2!).
- **Index Performa:** `index('bookings_user_status_idx').on(table.userId, table.bookingStatus)` untuk mempercepat validasi FR-05 dan halaman `/history`.

### 4.6 Tabel 5: `reports` (Class `Report`)

| Kolom SQL | Property TS | Tipe & Constraint | Keterangan UML |
|---|---|---|---|
| `report_id` | `reportId` | `varchar(36)` PK | Format `REP-YYYYMMDD-XXX` atau `REP-YYYYMM-XXX` |
| `report_type` | `reportType` | `reportTypeEnum` NOT NULL | `'DailyReservation'` atau `'MonthlyUtilization'` |
| `period_start` | `periodStart` | `varchar(10)` NOT NULL | `YYYY-MM-DD` |
| `period_end` | `periodEnd` | `varchar(10)` NOT NULL | `YYYY-MM-DD` |
| `total_bookings` | `totalBookings` | `integer` NOT NULL | Jumlah booking pada periode |
| `utilization_rate` | `utilizationRate` | `doublePrecision` NOT NULL | Persentase utilisasi (0.0 – 100.0) |
| `generated_at` | `generatedAt` | `timestamp with time zone` NOT NULL DEFAULT `now()` | Waktu laporan dibuat |
| `generated_by` | `generatedBy` | `varchar(32)` NOT NULL FK → `users.user_id` | `userId` Admin pembuat laporan |

---

## 5. Alur Migrasi Resmi (`generate` → `migrate`)

Setiap kali `db/schema.ts` dibuat (Tahap 1) atau diubah:

```bash
# 1. Generate file migrasi SQL terverifikasi di folder drizzle/
npx drizzle-kit generate

# 2. Periksa file SQL yang baru dibuat di drizzle/0000_*.sql
#    Pastikan partial unique index bookings_active_schedule_uidx tercetak benar!

# 3. Jalankan migrasi ke Neon PostgreSQL
npx drizzle-kit migrate

# 4. Isi data awal (idempotent)
npx tsx db/seed.ts
```

**Aturan Penting:**
- File di dalam folder `drizzle/` **WAJIB** di-commit ke Git agar riwayat skema terlacak.
- Jangan mengedit manual file `.sql` yang sudah ter-migrate; buat migrasi baru jika ada perubahan kolom.

---

## 6. Spesifikasi Seed Data & Reset Demo (`db/seed.ts`)

Buat fungsi `seedDemoData()` yang dapat dipanggil baik dari CLI (`npx tsx db/seed.ts`) maupun dari endpoint `POST /api/demo/reset` (yang membersihkan tabel secara berurutan `reports` → `bookings` → `schedules` → `sports_facilities` → `users` lalu mengisi ulang data demo bersih).

Data seed wajib menyertakan entitas nyata yang selaras dengan **Object Diagram 8.3a & 8.3b** serta **Survei $n=16$**:

1. **4 Akun Pengguna Demo (`users`):**
   - `USR-001` | `binusId: 'BN001234567'` | `Raka Pratama` | `raka.pratama@binus.ac.id` | `Student`
   - `USR-002` | `binusId: 'BN001234568'` | `Nadia Kusuma` | `nadia.kusuma@binus.ac.id` | `Student`
   - `USR-ADM01` | `binusId: 'BN009001001'` | `Sports Facility Admin` | `admin.sport@binus.ac.id` | `Admin`
   - `USR-FM01` | `binusId: 'BN009002001'` | `BINUS Facility Manager` | `manager.sport@binus.ac.id` | `Facility Manager`
   - Keempat akun **fiktif** (bukan nama/NIM anggota tim) dan harus identik dengan `QUICK_DEMO_ACCOUNTS` di `lib/validators.ts`. Tidak ada perubahan struktur tabel: kolom `binus_id varchar(32) UNIQUE` tetap, hanya format nilainya yang distandarkan.
2. **4 Fasilitas Olahraga (`sports_facilities`):**
   - `FAC-01` | `Basketball Court` | `06:00`–`19:00` | `Active`
   - `FAC-02` | `Futsal Court` | `06:00`–`19:00` | `Active` *(biarkan `Active` secara default agar bisa didemokan perubahan ke `Maintenance` oleh Admin saat presentasi, sambil tetap punya contoh historis `Cancelled` akibat perawatan)*
   - `FAC-03` | `Volleyball Court` | `06:00`–`19:00` | `Active`
   - `FAC-04` | `Badminton Court` | `06:00`–`19:00` | `Active`
3. **Jadwal (`schedules`):**
   - Generate otomatis seluruh slot 1 jam (`06:00–19:00`, 13 slot/hari) untuk ke-4 fasilitas dari **2 hari sebelum hari ini s.d. 7 hari ke depan** (WIB).
4. **Booking Contoh (`bookings`) — untuk langsung menghidupkan halaman `/book`, `/history`, `/admin/bookings`, dan `/reports`:**
   - 2–3 booking **`Completed`** pada 1–2 hari lalu (terbanyak di `Badminton Court` sesuai survei 93,8%).
   - 2–3 booking **`Confirmed`** pada hari ini (jam sore, mis. `16:00–17:00` & `17:00–18:00`) dan besok untuk `USR-001` & `USR-002` (pastikan `slotStatus` jadwal terkait di-set `'Booked'`).
   - 1 booking **`Cancelled`** oleh `USR-ADM01` dengan `actionReason = "Perawatan lantai lapangan mendadak"` dan `modifiedBy = 'USR-ADM01'` (cerminan langsung Object Diagram 8.3b!).
   - 1 snapshot laporan **`DailyReservation`** contoh di tabel `reports` dibuat oleh `USR-ADM01`.
