CREATE TABLE "specialists" (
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
--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "specialist_id" integer;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_specialist_id_specialists_id_fk" FOREIGN KEY ("specialist_id") REFERENCES "public"."specialists"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "bookings_specialist_id_idx" ON "bookings" USING btree ("specialist_id");