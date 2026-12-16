CREATE TYPE "public"."booking_status" AS ENUM('Pending', 'Confirmed', 'Modified', 'Cancelled', 'Completed', 'Rejected');--> statement-breakpoint
CREATE TYPE "public"."facility_status" AS ENUM('Active', 'Maintenance', 'Cleaning', 'Inactive');--> statement-breakpoint
CREATE TYPE "public"."report_type" AS ENUM('DailyReservation', 'MonthlyUtilization');--> statement-breakpoint
CREATE TYPE "public"."slot_status" AS ENUM('Available', 'Booked', 'Blocked');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('Student', 'Lecturer', 'Staff', 'Admin', 'Facility Manager');--> statement-breakpoint
CREATE TABLE "bookings" (
	"booking_id" varchar(36) PRIMARY KEY NOT NULL,
	"user_id" varchar(32) NOT NULL,
	"facility_id" varchar(32) NOT NULL,
	"schedule_id" varchar(48) NOT NULL,
	"booking_status" "booking_status" DEFAULT 'Pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"action_reason" text,
	"modified_by" varchar(32)
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"report_id" varchar(36) PRIMARY KEY NOT NULL,
	"report_type" "report_type" NOT NULL,
	"period_start" varchar(10) NOT NULL,
	"period_end" varchar(10) NOT NULL,
	"total_bookings" integer NOT NULL,
	"utilization_rate" double precision NOT NULL,
	"generated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"generated_by" varchar(32) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "schedules" (
	"schedule_id" varchar(48) PRIMARY KEY NOT NULL,
	"facility_id" varchar(32) NOT NULL,
	"date" varchar(10) NOT NULL,
	"start_time" varchar(5) NOT NULL,
	"end_time" varchar(5) NOT NULL,
	"slot_status" "slot_status" DEFAULT 'Available' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sports_facilities" (
	"facility_id" varchar(32) PRIMARY KEY NOT NULL,
	"facility_name" varchar(100) NOT NULL,
	"operating_start_time" varchar(5) DEFAULT '06:00' NOT NULL,
	"operating_end_time" varchar(5) DEFAULT '19:00' NOT NULL,
	"status" "facility_status" DEFAULT 'Active' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sports_facilities_facility_name_unique" UNIQUE("facility_name")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"user_id" varchar(32) PRIMARY KEY NOT NULL,
	"binus_id" varchar(32) NOT NULL,
	"name" varchar(120) NOT NULL,
	"email" varchar(160) NOT NULL,
	"role" "user_role" DEFAULT 'Student' NOT NULL,
	"is_two_factor_enabled" boolean DEFAULT true NOT NULL,
	"session_expiry" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_binus_id_unique" UNIQUE("binus_id"),
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_user_id_users_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_facility_id_sports_facilities_facility_id_fk" FOREIGN KEY ("facility_id") REFERENCES "public"."sports_facilities"("facility_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_schedule_id_schedules_schedule_id_fk" FOREIGN KEY ("schedule_id") REFERENCES "public"."schedules"("schedule_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_modified_by_users_user_id_fk" FOREIGN KEY ("modified_by") REFERENCES "public"."users"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_generated_by_users_user_id_fk" FOREIGN KEY ("generated_by") REFERENCES "public"."users"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schedules" ADD CONSTRAINT "schedules_facility_id_sports_facilities_facility_id_fk" FOREIGN KEY ("facility_id") REFERENCES "public"."sports_facilities"("facility_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "bookings_active_schedule_uidx" ON "bookings" USING btree ("schedule_id") WHERE "bookings"."booking_status" IN ('Pending', 'Confirmed', 'Modified');--> statement-breakpoint
CREATE INDEX "bookings_user_status_idx" ON "bookings" USING btree ("user_id","booking_status");--> statement-breakpoint
CREATE UNIQUE INDEX "schedules_facility_date_start_uidx" ON "schedules" USING btree ("facility_id","date","start_time");