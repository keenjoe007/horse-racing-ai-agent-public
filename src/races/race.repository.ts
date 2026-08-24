import { Inject, Injectable } from "@nestjs/common";
import { asc, eq } from "drizzle-orm";
import { DRIZZLE } from "@src/database/drizzle.token";
import type { DrizzleDB } from "@src/database/drizzle.types";
import { horseRaceEntries, horses, jockeys, races } from "@src/database/schema";
import type { Race, RaceEntry } from "./race.types";

@Injectable()
export class RaceRepository {
  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  async findAllRaces(): Promise<Race[]> {
    const rows = await this.db.select().from(races).orderBy(asc(races.raceDate));

    return rows.map((row) => ({
      id: row.id,
      raceDate: row.raceDate,
      track: row.track,
      distance: row.distance,
      surface: row.surface,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));
  }

  async findRaceById(raceId: string): Promise<Race | null> {
    const rows = await this.db.select().from(races).where(eq(races.id, raceId)).limit(1);
    const row = rows[0];
    if (!row) {
      return null;
    }

    return {
      id: row.id,
      raceDate: row.raceDate,
      track: row.track,
      distance: row.distance,
      surface: row.surface,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async raceExists(raceId: string): Promise<boolean> {
    const rows = await this.db
      .select({ id: races.id })
      .from(races)
      .where(eq(races.id, raceId))
      .limit(1);

    return rows.length > 0;
  }

  async findEntriesByRaceId(raceId: string): Promise<RaceEntry[]> {
    const rows = await this.db
      .select({
        id: horseRaceEntries.id,
        horseNumber: horseRaceEntries.horseNumber,
        horseId: horses.id,
        horseName: horses.name,
        horseSex: horses.sex,
        horseBirthYear: horses.birthYear,
        jockeyId: jockeys.id,
        jockeyName: jockeys.name,
      })
      .from(horseRaceEntries)
      .innerJoin(horses, eq(horseRaceEntries.horseId, horses.id))
      .innerJoin(jockeys, eq(horseRaceEntries.jockeyId, jockeys.id))
      .where(eq(horseRaceEntries.raceId, raceId))
      .orderBy(asc(horseRaceEntries.horseNumber));

    return rows.map((row) => ({
      id: row.id,
      horseNumber: row.horseNumber,
      horse: {
        id: row.horseId,
        name: row.horseName,
        sex: row.horseSex,
        birthYear: row.horseBirthYear,
      },
      jockey: {
        id: row.jockeyId,
        name: row.jockeyName,
      },
    }));
  }
}
