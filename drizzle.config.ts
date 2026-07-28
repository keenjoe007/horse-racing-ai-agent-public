import { defineConfig } from "drizzle-kit";

const databaseUrl =
  process.env.DATABASE_URL ??
  `postgresql://${process.env.DB_USERNAME ?? "horse_racing_ai"}:${process.env.DB_PASSWORD ?? "horse_racing_ai"}@${process.env.DB_HOST ?? "localhost"}:${process.env.DB_PORT ?? "5436"}/${process.env.DB_DATABASE ?? "horse_racing_ai"}`;

export default defineConfig({
  schema: "./src/database/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: databaseUrl,
  },
});
