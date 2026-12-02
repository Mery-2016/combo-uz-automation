CREATE TABLE "admins" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"login" varchar(64) NOT NULL,
	"password_hash" text NOT NULL,
	"role" varchar(16) DEFAULT 'owner' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "admins_login_unique" UNIQUE("login")
);
--> statement-breakpoint
CREATE TABLE "bookings" (
	"id" serial PRIMARY KEY NOT NULL,
	"client_id" uuid NOT NULL,
	"source" varchar(16) DEFAULT 'landing' NOT NULL,
	"visit_date" date NOT NULL,
	"time_slot" varchar(11) NOT NULL,
	"district" varchar(80) NOT NULL,
	"address" text NOT NULL,
	"geo_lat" numeric(9, 6),
	"geo_lng" numeric(9, 6),
	"product_interest" varchar(32) DEFAULT 'combo' NOT NULL,
	"mount_type" varchar(16),
	"status" varchar(24) DEFAULT 'NEW' NOT NULL,
	"client_note" text,
	"admin_note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "clients" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"full_name" varchar(120) NOT NULL,
	"phone" varchar(20) NOT NULL,
	"telegram_id" bigint,
	"telegram_username" varchar(64),
	"language" varchar(2) DEFAULT 'ru' NOT NULL,
	"default_district" varchar(80),
	"default_address" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "clients_phone_unique" UNIQUE("phone"),
	CONSTRAINT "clients_telegram_id_unique" UNIQUE("telegram_id")
);
--> statement-breakpoint
CREATE TABLE "notification_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_id" integer NOT NULL,
	"client_id" uuid NOT NULL,
	"channel" varchar(20) NOT NULL,
	"event_type" varchar(24) NOT NULL,
	"payload_text" text NOT NULL,
	"delivery_status" varchar(20) NOT NULL,
	"error_message" text,
	"sent_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "orders_accounting" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_id" integer NOT NULL,
	"windows_count" integer DEFAULT 0 NOT NULL,
	"total_area_sqm" numeric(8, 2) DEFAULT '0' NOT NULL,
	"fabric_code" varchar(80),
	"total_amount_uzs" bigint DEFAULT 0 NOT NULL,
	"prepayment_uzs" bigint DEFAULT 0 NOT NULL,
	"material_cost_uzs" bigint DEFAULT 0 NOT NULL,
	"payment_method" varchar(16) DEFAULT 'cash' NOT NULL,
	"payment_status" varchar(16) DEFAULT 'unpaid' NOT NULL,
	"closed_at" timestamp with time zone,
	CONSTRAINT "orders_accounting_booking_id_unique" UNIQUE("booking_id")
);
--> statement-breakpoint
CREATE TABLE "slot_overrides" (
	"id" serial PRIMARY KEY NOT NULL,
	"override_date" date NOT NULL,
	"time_slot" varchar(11),
	"max_bookings" smallint DEFAULT 0 NOT NULL,
	"reason" varchar(120)
);
--> statement-breakpoint
CREATE TABLE "slot_rules" (
	"id" serial PRIMARY KEY NOT NULL,
	"day_of_week" smallint NOT NULL,
	"start_time" varchar(5) NOT NULL,
	"end_time" varchar(5) NOT NULL,
	"max_bookings" smallint DEFAULT 1 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_logs" ADD CONSTRAINT "notification_logs_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_logs" ADD CONSTRAINT "notification_logs_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders_accounting" ADD CONSTRAINT "orders_accounting_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "bookings_visit_date_slot_idx" ON "bookings" USING btree ("visit_date","time_slot");--> statement-breakpoint
CREATE INDEX "bookings_client_id_idx" ON "bookings" USING btree ("client_id");--> statement-breakpoint
CREATE INDEX "bookings_status_idx" ON "bookings" USING btree ("status");--> statement-breakpoint
CREATE INDEX "notification_logs_booking_id_idx" ON "notification_logs" USING btree ("booking_id");--> statement-breakpoint
CREATE INDEX "slot_overrides_date_idx" ON "slot_overrides" USING btree ("override_date");--> statement-breakpoint
CREATE UNIQUE INDEX "slot_rules_day_time_uidx" ON "slot_rules" USING btree ("day_of_week","start_time","end_time");