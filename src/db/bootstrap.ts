import type { PGlite } from '@electric-sql/pglite';

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS "admins" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "login" varchar(64) NOT NULL UNIQUE,
  "password_hash" text NOT NULL,
  "role" varchar(16) DEFAULT 'owner' NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE "admins" ADD COLUMN IF NOT EXISTS "is_active" boolean DEFAULT true NOT NULL;

CREATE TABLE IF NOT EXISTS "clients" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "full_name" varchar(120) NOT NULL,
  "phone" varchar(20) NOT NULL UNIQUE,
  "telegram_id" bigint UNIQUE,
  "telegram_username" varchar(64),
  "language" varchar(2) DEFAULT 'ru' NOT NULL,
  "default_district" varchar(80),
  "default_address" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "slot_rules" (
  "id" serial PRIMARY KEY NOT NULL,
  "day_of_week" smallint NOT NULL,
  "start_time" varchar(5) NOT NULL,
  "end_time" varchar(5) NOT NULL,
  "max_bookings" smallint DEFAULT 1 NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "slot_rules_day_time_uidx"
  ON "slot_rules" ("day_of_week", "start_time", "end_time");

CREATE TABLE IF NOT EXISTS "slot_overrides" (
  "id" serial PRIMARY KEY NOT NULL,
  "override_date" date NOT NULL,
  "time_slot" varchar(11),
  "max_bookings" smallint DEFAULT 0 NOT NULL,
  "reason" varchar(120)
);

CREATE INDEX IF NOT EXISTS "slot_overrides_date_idx"
  ON "slot_overrides" ("override_date");

CREATE TABLE IF NOT EXISTS "specialists" (
  "id" serial PRIMARY KEY NOT NULL,
  "full_name" varchar(120) NOT NULL,
  "role_title_ru" varchar(120) NOT NULL,
  "role_title_uz" varchar(120) NOT NULL,
  "specialty" varchar(64) DEFAULT 'all' NOT NULL,
  "districts" text DEFAULT 'ALL' NOT NULL,
  "experience_years" smallint DEFAULT 3 NOT NULL,
  "phone" varchar(20),
  "telegram_id" bigint,
  "bio_ru" text,
  "bio_uz" text,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "bookings" (
  "id" serial PRIMARY KEY NOT NULL,
  "client_id" uuid NOT NULL REFERENCES "clients"("id") ON DELETE CASCADE,
  "specialist_id" integer REFERENCES "specialists"("id") ON DELETE SET NULL,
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

CREATE INDEX IF NOT EXISTS "bookings_visit_date_slot_idx"
  ON "bookings" ("visit_date", "time_slot");
CREATE INDEX IF NOT EXISTS "bookings_client_id_idx"
  ON "bookings" ("client_id");
ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "specialist_id" integer REFERENCES "specialists"("id") ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS "bookings_specialist_id_idx"
  ON "bookings" ("specialist_id");
CREATE INDEX IF NOT EXISTS "bookings_status_idx"
  ON "bookings" ("status");

CREATE TABLE IF NOT EXISTS "orders_accounting" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "booking_id" integer NOT NULL UNIQUE REFERENCES "bookings"("id") ON DELETE CASCADE,
  "windows_count" integer DEFAULT 0 NOT NULL,
  "total_area_sqm" numeric(8, 2) DEFAULT '0' NOT NULL,
  "fabric_code" varchar(80),
  "total_amount_uzs" bigint DEFAULT 0 NOT NULL,
  "prepayment_uzs" bigint DEFAULT 0 NOT NULL,
  "material_cost_uzs" bigint DEFAULT 0 NOT NULL,
  "payment_method" varchar(16) DEFAULT 'cash' NOT NULL,
  "payment_status" varchar(16) DEFAULT 'unpaid' NOT NULL,
  "closed_at" timestamp with time zone
);

CREATE TABLE IF NOT EXISTS "notification_logs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "booking_id" integer NOT NULL REFERENCES "bookings"("id") ON DELETE CASCADE,
  "client_id" uuid NOT NULL REFERENCES "clients"("id") ON DELETE CASCADE,
  "channel" varchar(20) NOT NULL,
  "event_type" varchar(24) NOT NULL,
  "payload_text" text NOT NULL,
  "delivery_status" varchar(20) NOT NULL,
  "error_message" text,
  "sent_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "notification_logs_booking_id_idx"
  ON "notification_logs" ("booking_id");

CREATE TABLE IF NOT EXISTS "catalog_systems" (
  "id" serial PRIMARY KEY NOT NULL,
  "slug" varchar(32) NOT NULL UNIQUE,
  "display_index" varchar(8) DEFAULT '01' NOT NULL,
  "sort_order" smallint DEFAULT 0 NOT NULL,
  "title_ru" varchar(160) NOT NULL,
  "title_uz" varchar(160) NOT NULL,
  "subtitle_ru" text NOT NULL,
  "subtitle_uz" text NOT NULL,
  "light_transmission" varchar(64) NOT NULL,
  "width_range" varchar(64) NOT NULL,
  "price_per_sqm_uzs" integer DEFAULT 0 NOT NULL,
  "price_label_ru" varchar(80),
  "price_label_uz" varchar(80),
  "warranty_months" smallint DEFAULT 24 NOT NULL,
  "image_url" text NOT NULL,
  "specs_ru" text DEFAULT '[]' NOT NULL,
  "specs_uz" text DEFAULT '[]' NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "catalog_systems_sort_idx"
  ON "catalog_systems" ("sort_order", "id");
`;

export async function ensurePgliteSchema(client: PGlite): Promise<void> {
  await client.exec(SCHEMA_SQL);

  // Start human-readable booking IDs at #1001 when table is empty
  const res = await client.query<{ count: string; last_value: string }>(
    `SELECT (SELECT COUNT(*) FROM bookings)::text AS count,
            (SELECT last_value FROM bookings_id_seq)::text AS last_value`
  );
  const row = res.rows[0];
  if (row && Number(row.count) === 0 && Number(row.last_value) < 1001) {
    await client.exec(`ALTER SEQUENCE bookings_id_seq RESTART WITH 1001;`);
  }
}
