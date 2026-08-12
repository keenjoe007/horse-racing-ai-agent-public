import {
  date,
  index,
  integer,
  pgTable,
  smallint,
  timestamp,
  unique,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const races = pgTable("races", {
  id: uuid("id").primaryKey().defaultRandom(),
  sourceRaceId: varchar("source_race_id", { length: 16 }).notNull().unique(),
  name: varchar("name", { length: 128 }).notNull(),
  raceNumber: smallint("race_number").notNull(),
  raceDate: date("race_date").notNull(),
  track: varchar("track", { length: 32 }).notNull(),
  distance: integer("distance").notNull(),
  surface: varchar("surface", { length: 8 }).notNull(),
  entryIngestedAt: timestamp("entry_ingested_at", { withTimezone: true }),
  resultIngestedAt: timestamp("result_ingested_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const horses = pgTable("horses", {
  id: uuid("id").primaryKey().defaultRandom(),
  sourceHorseId: varchar("source_horse_id", { length: 16 }).notNull().unique(),
  name: varchar("name", { length: 64 }).notNull(),
  sex: varchar("sex", { length: 8 }).notNull(),
  birthYear: smallint("birth_year").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const jockeys = pgTable("jockeys", {
  id: uuid("id").primaryKey().defaultRandom(),
  sourceJockeyId: varchar("source_jockey_id", { length: 16 }).notNull().unique(),
  name: varchar("name", { length: 64 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const horseRaceEntries = pgTable(
  "horse_race_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    raceId: uuid("race_id")
      .notNull()
      .references(() => races.id),
    horseId: uuid("horse_id")
      .notNull()
      .references(() => horses.id),
    jockeyId: uuid("jockey_id")
      .notNull()
      .references(() => jockeys.id),
    horseNumber: smallint("horse_number").notNull(),
    rank: smallint("rank"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("horse_race_entries_race_horse_unique").on(table.raceId, table.horseId),
    unique("horse_race_entries_race_horse_number_unique").on(table.raceId, table.horseNumber),
    index("horse_race_entries_race_id_idx").on(table.raceId),
    index("horse_race_entries_horse_id_idx").on(table.horseId),
    index("horse_race_entries_jockey_id_idx").on(table.jockeyId),
  ],
);
