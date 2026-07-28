CREATE TABLE "horse_race_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"race_id" uuid NOT NULL,
	"horse_id" uuid NOT NULL,
	"jockey_id" uuid NOT NULL,
	"horse_number" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "horse_race_entries_race_horse_unique" UNIQUE("race_id","horse_id"),
	CONSTRAINT "horse_race_entries_race_horse_number_unique" UNIQUE("race_id","horse_number")
);
--> statement-breakpoint
CREATE TABLE "horses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(64) NOT NULL,
	"sex" varchar(8) NOT NULL,
	"birth_date" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "jockeys" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "jockeys_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "races" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"race_date" date NOT NULL,
	"track" varchar(32) NOT NULL,
	"distance" integer NOT NULL,
	"surface" varchar(8) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "horse_race_entries" ADD CONSTRAINT "horse_race_entries_race_id_races_id_fk" FOREIGN KEY ("race_id") REFERENCES "public"."races"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "horse_race_entries" ADD CONSTRAINT "horse_race_entries_horse_id_horses_id_fk" FOREIGN KEY ("horse_id") REFERENCES "public"."horses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "horse_race_entries" ADD CONSTRAINT "horse_race_entries_jockey_id_jockeys_id_fk" FOREIGN KEY ("jockey_id") REFERENCES "public"."jockeys"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "horse_race_entries_race_id_idx" ON "horse_race_entries" USING btree ("race_id");--> statement-breakpoint
CREATE INDEX "horse_race_entries_horse_id_idx" ON "horse_race_entries" USING btree ("horse_id");--> statement-breakpoint
CREATE INDEX "horse_race_entries_jockey_id_idx" ON "horse_race_entries" USING btree ("jockey_id");