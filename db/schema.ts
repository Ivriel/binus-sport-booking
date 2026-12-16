/**
 * Skema database — 5 Domain Class (Class Diagram 8.2) + CRUDE Matrix 9.4.
 * Nama tabel/kolom/enum WAJIB persis UML (CLAUDE.md aturan 2).
 */
import { relations, sql } from "drizzle-orm";
import {
  boolean,
  doublePrecision,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------
export const userRoleEnum = pgEnum("user_role", [
  "Student",
  "Lecturer",
  "Staff",
  "Admin",
  "Facility Manager",
]);

export const facilityStatusEnum = pgEnum("facility_status", [
  "Active",
  "Maintenance",
  "Cleaning",
  "Inactive",
]);

export const slotStatusEnum = pgEnum("slot_status", ["Available", "Booked", "Blocked"]);

export const bookingStatusEnum = pgEnum("booking_status", [
  "Pending",
  "Confirmed",
  "Modified",
  "Cancelled",
  "Completed",
  "Rejected",
]);

export const reportTypeEnum = pgEnum("report_type", ["DailyReservation", "MonthlyUtilization"]);

// ---------------------------------------------------------------------------
// 1. users (Class User)
// ---------------------------------------------------------------------------
export const users = pgTable("users", {
  userId: varchar("user_id", { length: 32 }).primaryKey(),
  binusId: varchar("binus_id", { length: 32 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
  email: varchar("email", { length: 160 }).notNull().unique(),
  role: userRoleEnum("role").notNull().default("Student"),
  isTwoFactorEnabled: boolean("is_two_factor_enabled").notNull().default(true),
  sessionExpiry: timestamp("session_expiry", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ---------------------------------------------------------------------------
// 2. sports_facilities (Class SportsFacility)
// ---------------------------------------------------------------------------
export const sportsFacilities = pgTable("sports_facilities", {
  facilityId: varchar("facility_id", { length: 32 }).primaryKey(),
  facilityName: varchar("facility_name", { length: 100 }).notNull().unique(),
  operatingStartTime: varchar("operating_start_time", { length: 5 }).notNull().default("06:00"),
  operatingEndTime: varchar("operating_end_time", { length: 5 }).notNull().default("19:00"),
  status: facilityStatusEnum("status").notNull().default("Active"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ---------------------------------------------------------------------------
// 3. schedules (Class Schedule — komposisi SportsFacility 1 — 1..* Schedule)
// ---------------------------------------------------------------------------
export const schedules = pgTable(
  "schedules",
  {
    scheduleId: varchar("schedule_id", { length: 48 }).primaryKey(),
    facilityId: varchar("facility_id", { length: 32 })
      .notNull()
      .references(() => sportsFacilities.facilityId, { onDelete: "cascade" }),
    date: varchar("date", { length: 10 }).notNull(),
    startTime: varchar("start_time", { length: 5 }).notNull(),
    endTime: varchar("end_time", { length: 5 }).notNull(),
    slotStatus: slotStatusEnum("slot_status").notNull().default("Available"),
  },
  (table) => [
    uniqueIndex("schedules_facility_date_start_uidx").on(
      table.facilityId,
      table.date,
      table.startTime,
    ),
  ],
);

// ---------------------------------------------------------------------------
// 4. bookings (Class Booking — Schedule 1 — 0..1 Booking aktif)
// ---------------------------------------------------------------------------
export const bookings = pgTable(
  "bookings",
  {
    bookingId: varchar("booking_id", { length: 36 }).primaryKey(),
    userId: varchar("user_id", { length: 32 })
      .notNull()
      .references(() => users.userId),
    facilityId: varchar("facility_id", { length: 32 })
      .notNull()
      .references(() => sportsFacilities.facilityId),
    scheduleId: varchar("schedule_id", { length: 48 })
      .notNull()
      .references(() => schedules.scheduleId),
    bookingStatus: bookingStatusEnum("booking_status").notNull().default("Pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    actionReason: text("action_reason"),
    modifiedBy: varchar("modified_by", { length: 32 }).references(() => users.userId),
  },
  (table) => [
    // Anti-double-booking (FR-04, NFR Reliability): maksimal 1 booking aktif per slot,
    // riwayat Cancelled/Rejected/Completed pada slot yang sama tetap diizinkan.
    uniqueIndex("bookings_active_schedule_uidx")
      .on(table.scheduleId)
      .where(sql`${table.bookingStatus} IN ('Pending', 'Confirmed', 'Modified')`),
    // Validasi FR-05 & halaman /history.
    index("bookings_user_status_idx").on(table.userId, table.bookingStatus),
  ],
);

// ---------------------------------------------------------------------------
// 5. reports (Class Report)
// ---------------------------------------------------------------------------
export const reports = pgTable("reports", {
  reportId: varchar("report_id", { length: 36 }).primaryKey(),
  reportType: reportTypeEnum("report_type").notNull(),
  periodStart: varchar("period_start", { length: 10 }).notNull(),
  periodEnd: varchar("period_end", { length: 10 }).notNull(),
  totalBookings: integer("total_bookings").notNull(),
  utilizationRate: doublePrecision("utilization_rate").notNull(),
  generatedAt: timestamp("generated_at", { withTimezone: true }).notNull().defaultNow(),
  generatedBy: varchar("generated_by", { length: 32 })
    .notNull()
    .references(() => users.userId),
});

// ---------------------------------------------------------------------------
// Relations (asosiasi Class Diagram 8.2)
// ---------------------------------------------------------------------------
export const usersRelations = relations(users, ({ many }) => ({
  bookings: many(bookings, { relationName: "booking_owner" }),
  modifiedBookings: many(bookings, { relationName: "booking_modifier" }),
  reports: many(reports),
}));

export const sportsFacilitiesRelations = relations(sportsFacilities, ({ many }) => ({
  schedules: many(schedules),
  bookings: many(bookings),
}));

export const schedulesRelations = relations(schedules, ({ one, many }) => ({
  facility: one(sportsFacilities, {
    fields: [schedules.facilityId],
    references: [sportsFacilities.facilityId],
  }),
  bookings: many(bookings),
}));

export const bookingsRelations = relations(bookings, ({ one }) => ({
  user: one(users, {
    fields: [bookings.userId],
    references: [users.userId],
    relationName: "booking_owner",
  }),
  modifier: one(users, {
    fields: [bookings.modifiedBy],
    references: [users.userId],
    relationName: "booking_modifier",
  }),
  facility: one(sportsFacilities, {
    fields: [bookings.facilityId],
    references: [sportsFacilities.facilityId],
  }),
  schedule: one(schedules, {
    fields: [bookings.scheduleId],
    references: [schedules.scheduleId],
  }),
}));

export const reportsRelations = relations(reports, ({ one }) => ({
  generator: one(users, {
    fields: [reports.generatedBy],
    references: [users.userId],
  }),
}));

// ---------------------------------------------------------------------------
// Tipe turunan
// ---------------------------------------------------------------------------
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type SportsFacility = typeof sportsFacilities.$inferSelect;
export type NewSportsFacility = typeof sportsFacilities.$inferInsert;
export type Schedule = typeof schedules.$inferSelect;
export type NewSchedule = typeof schedules.$inferInsert;
export type Booking = typeof bookings.$inferSelect;
export type NewBooking = typeof bookings.$inferInsert;
export type Report = typeof reports.$inferSelect;
export type NewReport = typeof reports.$inferInsert;

export type UserRole = (typeof userRoleEnum.enumValues)[number];
export type FacilityStatus = (typeof facilityStatusEnum.enumValues)[number];
export type SlotStatus = (typeof slotStatusEnum.enumValues)[number];
export type BookingStatus = (typeof bookingStatusEnum.enumValues)[number];
export type ReportType = (typeof reportTypeEnum.enumValues)[number];
