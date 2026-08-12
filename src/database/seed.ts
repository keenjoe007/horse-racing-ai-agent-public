import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { horseRaceEntries, horses, jockeys, races } from "./schema";

const SEEDED_RACE_ID = "0198c9a0-0000-7000-8000-000000000001";
const SEEDED_HORSE_IDS = [
  "0198c9a0-0000-7000-8000-000000000011",
  "0198c9a0-0000-7000-8000-000000000012",
  "0198c9a0-0000-7000-8000-000000000013",
] as const;
const SEEDED_SOURCE_HORSE_IDS = ["2022100001", "2022100002", "2021100003"] as const;
const SEEDED_JOCKEY_IDS = [
  "0198c9a0-0000-7000-8000-000000000021",
  "0198c9a0-0000-7000-8000-000000000022",
  "0198c9a0-0000-7000-8000-000000000023",
] as const;
const SEEDED_SOURCE_JOCKEY_IDS = ["01001", "01002", "01003"] as const;
const SEEDED_SOURCE_RACE_ID = "202608010101";

const SEEDED_HORSES: Array<typeof horses.$inferInsert> = [
  {
    id: SEEDED_HORSE_IDS[0],
    sourceHorseId: SEEDED_SOURCE_HORSE_IDS[0],
    name: "スピードスター",
    sex: "male",
    birthYear: 2022,
  },
  {
    id: SEEDED_HORSE_IDS[1],
    sourceHorseId: SEEDED_SOURCE_HORSE_IDS[1],
    name: "グリーンライト",
    sex: "female",
    birthYear: 2022,
  },
  {
    id: SEEDED_HORSE_IDS[2],
    sourceHorseId: SEEDED_SOURCE_HORSE_IDS[2],
    name: "サイレントウィンド",
    sex: "gelding",
    birthYear: 2021,
  },
];

const SEEDED_JOCKEYS: Array<typeof jockeys.$inferInsert> = [
  { id: SEEDED_JOCKEY_IDS[0], sourceJockeyId: SEEDED_SOURCE_JOCKEY_IDS[0], name: "田中 太郎" },
  { id: SEEDED_JOCKEY_IDS[1], sourceJockeyId: SEEDED_SOURCE_JOCKEY_IDS[1], name: "鈴木 花子" },
  { id: SEEDED_JOCKEY_IDS[2], sourceJockeyId: SEEDED_SOURCE_JOCKEY_IDS[2], name: "佐藤 一郎" },
];

const SEEDED_ENTRIES: Array<typeof horseRaceEntries.$inferInsert> = [
  {
    id: "0198c9a0-0000-7000-8000-000000000031",
    raceId: SEEDED_RACE_ID,
    horseId: SEEDED_HORSE_IDS[0],
    jockeyId: SEEDED_JOCKEY_IDS[0],
    horseNumber: 1,
  },
  {
    id: "0198c9a0-0000-7000-8000-000000000032",
    raceId: SEEDED_RACE_ID,
    horseId: SEEDED_HORSE_IDS[1],
    jockeyId: SEEDED_JOCKEY_IDS[1],
    horseNumber: 2,
  },
  {
    id: "0198c9a0-0000-7000-8000-000000000033",
    raceId: SEEDED_RACE_ID,
    horseId: SEEDED_HORSE_IDS[2],
    jockeyId: SEEDED_JOCKEY_IDS[2],
    horseNumber: 3,
  },
];

function getDatabaseUrl(): string {
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL;
  }

  const host = process.env.DB_HOST ?? "localhost";
  const port = process.env.DB_PORT ?? "5436";
  const username = process.env.DB_USERNAME ?? "horse_racing_ai";
  const password = process.env.DB_PASSWORD ?? "horse_racing_ai";
  const database = process.env.DB_DATABASE ?? "horse_racing_ai";
  return `postgresql://${username}:${password}@${host}:${port}/${database}`;
}

async function main(): Promise<void> {
  const pool = new Pool({ connectionString: getDatabaseUrl() });
  const db = drizzle(pool, { schema: { races, horses, jockeys, horseRaceEntries } });

  try {
    await db
      .insert(races)
      .values({
        id: SEEDED_RACE_ID,
        sourceRaceId: SEEDED_SOURCE_RACE_ID,
        name: "サンプル特別",
        raceNumber: 11,
        raceDate: "2026-08-01",
        track: "東京",
        distance: 2400,
        surface: "turf",
      })
      .onConflictDoNothing();

    await db.insert(horses).values(SEEDED_HORSES).onConflictDoNothing();

    await db.insert(jockeys).values(SEEDED_JOCKEYS).onConflictDoNothing();

    await db.insert(horseRaceEntries).values(SEEDED_ENTRIES).onConflictDoNothing();
  } finally {
    await pool.end();
  }
  console.log(`Seed completed. raceId=${SEEDED_RACE_ID}`);
}

main().catch((error: unknown) => {
  console.error("Seed failed", error);
  process.exitCode = 1;
});
