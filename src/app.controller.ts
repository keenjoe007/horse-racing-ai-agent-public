import { Controller, Get, Inject, ServiceUnavailableException } from "@nestjs/common";
import { sql } from "drizzle-orm";
import { DRIZZLE } from "./database/drizzle.token";
import type { DrizzleDB } from "./database/drizzle.types";

@Controller()
export class AppController {
  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  @Get("health")
  health() {
    return { status: "ok" };
  }

  @Get("health/db")
  async healthDb() {
    try {
      await this.db.execute(sql`SELECT 1`);
      return { status: "ok" };
    } catch {
      throw new ServiceUnavailableException({ status: "error" });
    }
  }
}
