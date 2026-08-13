import { Inject, Injectable } from "@nestjs/common";
import { and, eq, inArray, isNull, lt } from "drizzle-orm";
import { DRIZZLE } from "@src/database/drizzle.token";
import type { DrizzleDB } from "@src/database/drizzle.types";
import { horseRaceEntries, horses, jockeys, races } from "@src/database/schema";

export type IngestionMode = "entry" | "result";

export type UpsertRaceRecord = {
  sourceRaceId: string;
  name: string;
  raceNumber: number;
  raceDate: string;
  track: string;
  distance: number;
  surface: "turf" | "dirt";
};

export type UpsertHorseRecord = {
  sourceHorseId: string;
  name: string;
  sex: "male" | "female" | "gelding";
  birthYear: number;
};

export type UpsertJockeyRecord = {
  sourceJockeyId: string;
  name: string;
};

export type UpsertEntryRecord = {
  sourceHorseId: string;
  sourceJockeyId: string;
  horseNumber: number;
  rank: number | null;
};

export type UpsertRacePayload = {
  mode: IngestionMode;
  race: UpsertRaceRecord;
  horses: UpsertHorseRecord[];
  jockeys: UpsertJockeyRecord[];
  entries: UpsertEntryRecord[];
};

export type RaceState = {
  sourceRaceId: string;
  raceDate: string;
  entryIngestedAt: Date | null;
  resultIngestedAt: Date | null;
};

@Injectable()
export class IngestionRepository {
  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  async findRaceStatesBySourceIds(sourceRaceIds: string[]): Promise<Map<string, RaceState>> {
    if (sourceRaceIds.length === 0) {
      return new Map();
    }

    const rows = await this.db
      .select({
        sourceRaceId: races.sourceRaceId,
        raceDate: races.raceDate,
        entryIngestedAt: races.entryIngestedAt,
        resultIngestedAt: races.resultIngestedAt,
      })
      .from(races)
      .where(inArray(races.sourceRaceId, sourceRaceIds));

    return new Map(rows.map((row) => [row.sourceRaceId, row]));
  }

  async findPendingResultRaceIds(todayJst: string): Promise<string[]> {
    const rows = await this.db
      .select({ sourceRaceId: races.sourceRaceId })
      .from(races)
      .where(and(lt(races.raceDate, todayJst), isNull(races.resultIngestedAt)));

    return rows.map((row) => row.sourceRaceId);
  }

  async upsertRacePayload(payload: UpsertRacePayload, now: Date): Promise<void> {
    await this.db.transaction(async (tx) => {
      const raceRows = await tx
        .insert(races)
        .values({
          sourceRaceId: payload.race.sourceRaceId,
          name: payload.race.name,
          raceNumber: payload.race.raceNumber,
          raceDate: payload.race.raceDate,
          track: payload.race.track,
          distance: payload.race.distance,
          surface: payload.race.surface,
          entryIngestedAt: payload.mode === "entry" ? now : undefined,
          resultIngestedAt: payload.mode === "result" ? now : undefined,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: races.sourceRaceId,
          set: {
            name: payload.race.name,
            raceNumber: payload.race.raceNumber,
            raceDate: payload.race.raceDate,
            track: payload.race.track,
            distance: payload.race.distance,
            surface: payload.race.surface,
            entryIngestedAt: payload.mode === "entry" ? now : undefined,
            resultIngestedAt: payload.mode === "result" ? now : undefined,
            updatedAt: now,
          },
        })
        .returning({ id: races.id });

      const raceId = raceRows[0]?.id;
      if (!raceId) {
        throw new Error(`Failed to upsert race: ${payload.race.sourceRaceId}`);
      }

      const horseRows: Array<{ id: string; sourceHorseId: string }> = [];
      for (const horse of payload.horses) {
        const rows = await tx
          .insert(horses)
          .values({
            sourceHorseId: horse.sourceHorseId,
            name: horse.name,
            sex: horse.sex,
            birthYear: horse.birthYear,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: horses.sourceHorseId,
            set: {
              name: horse.name,
              sex: horse.sex,
              birthYear: horse.birthYear,
              updatedAt: now,
            },
          })
          .returning({
            id: horses.id,
            sourceHorseId: horses.sourceHorseId,
          });
        const inserted = rows[0];
        if (!inserted) {
          throw new Error(`Failed to upsert horse: ${horse.sourceHorseId}`);
        }
        horseRows.push(inserted);
      }

      const jockeyRows: Array<{ id: string; sourceJockeyId: string }> = [];
      for (const jockey of payload.jockeys) {
        const rows = await tx
          .insert(jockeys)
          .values({
            sourceJockeyId: jockey.sourceJockeyId,
            name: jockey.name,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: jockeys.sourceJockeyId,
            set: {
              name: jockey.name,
              updatedAt: now,
            },
          })
          .returning({
            id: jockeys.id,
            sourceJockeyId: jockeys.sourceJockeyId,
          });
        const inserted = rows[0];
        if (!inserted) {
          throw new Error(`Failed to upsert jockey: ${jockey.sourceJockeyId}`);
        }
        jockeyRows.push(inserted);
      }

      const horseIdBySource = new Map(horseRows.map((row) => [row.sourceHorseId, row.id]));
      const jockeyIdBySource = new Map(jockeyRows.map((row) => [row.sourceJockeyId, row.id]));

      const entryValues = payload.entries.map((entry) => {
        const horseId = horseIdBySource.get(entry.sourceHorseId);
        if (!horseId) {
          throw new Error(`horse not found after upsert: ${entry.sourceHorseId}`);
        }

        const jockeyId = jockeyIdBySource.get(entry.sourceJockeyId);
        if (!jockeyId) {
          throw new Error(`jockey not found after upsert: ${entry.sourceJockeyId}`);
        }

        return {
          raceId,
          horseId,
          jockeyId,
          horseNumber: entry.horseNumber,
          rank: entry.rank,
          updatedAt: now,
        };
      });

      const existingRankByHorseId =
        payload.mode === "entry"
          ? new Map(
              (
                await tx
                  .select({
                    horseId: horseRaceEntries.horseId,
                    rank: horseRaceEntries.rank,
                  })
                  .from(horseRaceEntries)
                  .where(eq(horseRaceEntries.raceId, raceId))
              ).map((row) => [row.horseId, row.rank]),
            )
          : new Map<string, number | null>();

      // 出走馬構成を丸ごと置き換える。馬番入れ替わり時の (race_id, horse_number) unique 競合を回避するため、
      // 先に当該 race の行を全削除してから再挿入する。
      await tx.delete(horseRaceEntries).where(eq(horseRaceEntries.raceId, raceId));

      if (entryValues.length === 0) {
        return;
      }

      for (const entryValue of entryValues) {
        await tx.insert(horseRaceEntries).values({
          ...entryValue,
          // entry 再取得時は rank を受け取らないため、既存の結果取り込み値を引き継ぐ。
          rank:
            payload.mode === "result"
              ? entryValue.rank
              : (existingRankByHorseId.get(entryValue.horseId) ?? null),
        });
      }
    });
  }
}
