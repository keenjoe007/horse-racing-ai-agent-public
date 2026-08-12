-- netkeiba ingestion schema update
-- NOTE:
-- Existing seed rows do not have source_* columns. Keep migration deterministic by
-- deleting existing rows before NOT NULL column additions.

DELETE FROM "horse_race_entries";
DELETE FROM "races";
DELETE FROM "horses";
DELETE FROM "jockeys";

ALTER TABLE "races"
  ADD COLUMN "source_race_id" varchar(16) NOT NULL,
  ADD COLUMN "name" varchar(128) NOT NULL,
  ADD COLUMN "race_number" smallint NOT NULL,
  ADD COLUMN "entry_ingested_at" timestamp with time zone,
  ADD COLUMN "result_ingested_at" timestamp with time zone,
  ADD CONSTRAINT "races_source_race_id_unique" UNIQUE("source_race_id");

ALTER TABLE "horses"
  ADD COLUMN "source_horse_id" varchar(16) NOT NULL,
  ADD COLUMN "birth_year" smallint NOT NULL,
  ADD CONSTRAINT "horses_source_horse_id_unique" UNIQUE("source_horse_id");

ALTER TABLE "horses" DROP COLUMN "birth_date";

ALTER TABLE "jockeys"
  ADD COLUMN "source_jockey_id" varchar(16) NOT NULL,
  ADD CONSTRAINT "jockeys_source_jockey_id_unique" UNIQUE("source_jockey_id");

ALTER TABLE "jockeys" DROP CONSTRAINT "jockeys_name_unique";

ALTER TABLE "horse_race_entries" ADD COLUMN "rank" smallint;