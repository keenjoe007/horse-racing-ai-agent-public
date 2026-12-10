import { Injectable } from "@nestjs/common";
import type {
  NetkeibaEntry,
  NetkeibaFetchError,
  NetkeibaFetchResult,
  NetkeibaResult,
} from "./netkeiba.schema";
import type { DayRaceRef, RaceDataSource, RaceListRef } from "./race-data-source";

const PLACE_CODE_TO_NAME: Record<string, string> = {
  "05": "東京",
  "06": "中山",
};

const RACE_DAYS = [1, 7, 14, 21, 28] as const;
const RACE_NUMBERS = [1, 2, 3] as const;

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function buildRaceId(
  year: number,
  month: number,
  placeCode: string,
  day: number,
  raceNumber: number,
): string {
  return `${year}${placeCode}99${pad2(day)}${pad2(raceNumber)}`;
}

function isSupportedRaceId(raceId: string): boolean {
  if (!/^\d{12}$/u.test(raceId)) {
    return false;
  }
  const placeCode = raceId.slice(4, 6);
  const kaisaiRound = raceId.slice(6, 8);
  const day = Number.parseInt(raceId.slice(8, 10), 10);
  const raceNumber = Number.parseInt(raceId.slice(10, 12), 10);

  return (
    placeCode in PLACE_CODE_TO_NAME &&
    kaisaiRound === "99" &&
    day >= 1 &&
    day <= 31 &&
    raceNumber >= 1 &&
    raceNumber <= 12
  );
}

function raceTypeByNumber(raceNumber: number): DayRaceRef["raceType"] {
  if (raceNumber === 3) {
    return "障害";
  }
  return raceNumber % 2 === 0 ? "ダート" : "芝";
}

function raceMetaFromId(raceId: string): {
  year: number;
  placeCode: string;
  placeName: string;
  day: number;
  raceNumber: number;
  raceType: DayRaceRef["raceType"];
} {
  const year = Number.parseInt(raceId.slice(0, 4), 10);
  const placeCode = raceId.slice(4, 6);
  const placeName = PLACE_CODE_TO_NAME[placeCode] ?? "東京";
  const day = Number.parseInt(raceId.slice(8, 10), 10);
  const raceNumber = Number.parseInt(raceId.slice(10, 12), 10);
  const raceType = raceTypeByNumber(raceNumber);
  return { year, placeCode, placeName, day, raceNumber, raceType };
}

@Injectable()
export class SampleRaceDataSource implements RaceDataSource {
  private readonly raceDateById = new Map<string, string>();

  listRaceRefs(year: number, month: number): Promise<RaceListRef[]> {
    const datePrefix = `${year}-${pad2(month)}`;
    const refs = Object.keys(PLACE_CODE_TO_NAME).flatMap((placeCode) =>
      RACE_DAYS.flatMap((day) =>
        RACE_NUMBERS.map((raceNumber) => ({
          raceId: buildRaceId(year, month, placeCode, day, raceNumber),
          placeCode,
          raceDate: `${datePrefix}-${pad2(day)}`,
        })),
      ),
    );
    for (const ref of refs) {
      this.raceDateById.set(ref.raceId, ref.raceDate);
    }
    return Promise.resolve(refs);
  }

  listDayRaces(kaisaiIds: string[]): Promise<DayRaceRef[]> {
    const dayRaces = kaisaiIds.flatMap((kaisaiId) => {
      if (!/^\d{8}$/u.test(kaisaiId)) {
        return [];
      }
      return RACE_NUMBERS.map((raceNumber) => ({
        raceId: `20${kaisaiId}${pad2(raceNumber)}`,
        raceType: raceTypeByNumber(raceNumber),
      }));
    });
    return Promise.resolve(dayRaces);
  }

  fetchEntries(raceIds: string[]): Promise<NetkeibaFetchResult<NetkeibaEntry>> {
    const data: NetkeibaEntry[] = [];
    const errors: NetkeibaFetchError[] = [];

    for (const raceId of raceIds) {
      if (!isSupportedRaceId(raceId)) {
        errors.push({ raceId, message: "sample data not found" });
        continue;
      }

      const meta = raceMetaFromId(raceId);
      const raceDate = this.raceDateById.get(raceId) ?? `${meta.year}-01-${pad2(meta.day)}`;
      data.push({
        race: {
          id: raceId,
          race_number: meta.raceNumber,
          race_name: `サンプル${meta.placeName}${meta.raceNumber}R`,
          race_date: raceDate,
          type: meta.raceType,
          length: meta.raceType === "芝" ? 1800 : 1200,
          place: meta.placeName,
          course: `${meta.placeName}${meta.raceType}${meta.raceType === "芝" ? "1800" : "1200"}`,
          head_count: 2,
        },
        entries: [
          {
            id: `${raceId}01`,
            race_id: raceId,
            horse_number: 1,
            horse_id: "209900001001",
            horse_name: "サンプルホース1",
            gender: "牡",
            age: 3,
            jockey_id: "90001",
            jockey_name: "サンプル騎手A",
            burden: 56,
            weight: 470,
            weight_diff: 0,
          },
          {
            id: `${raceId}02`,
            race_id: raceId,
            horse_number: 2,
            horse_id: "209900001002",
            horse_name: "サンプルホース2",
            gender: "牝",
            age: 3,
            jockey_id: "90002",
            jockey_name: "サンプル騎手B",
            burden: 54,
            weight: 452,
            weight_diff: -2,
          },
        ],
      });
    }

    return Promise.resolve({ data, errors });
  }

  fetchResults(raceIds: string[]): Promise<NetkeibaFetchResult<NetkeibaResult>> {
    const data: NetkeibaResult[] = [];
    const errors: NetkeibaFetchError[] = [];

    for (const raceId of raceIds) {
      if (!isSupportedRaceId(raceId)) {
        errors.push({ raceId, message: "sample data not found" });
        continue;
      }

      const meta = raceMetaFromId(raceId);
      const raceDate = this.raceDateById.get(raceId) ?? `${meta.year}-01-${pad2(meta.day)}`;
      data.push({
        race: {
          id: raceId,
          race_number: meta.raceNumber,
          race_name: `サンプル${meta.placeName}${meta.raceNumber}R`,
          race_date: raceDate,
          type: meta.raceType,
          length: meta.raceType === "芝" ? 1800 : 1200,
          place: meta.placeName,
          course: `${meta.placeName}${meta.raceType}${meta.raceType === "芝" ? "1800" : "1200"}`,
          head_count: 2,
        },
        results: [
          {
            id: `${raceId}01`,
            race_id: raceId,
            rank: 1,
            horse_number: 1,
            horse_id: "209900001001",
            horse_name: "サンプルホース1",
            gender: "牡",
            age: 3,
            jockey_id: "90001",
            jockey_name: "サンプル騎手A",
            burden: 56,
            weight: 470,
            weight_diff: 0,
          },
          {
            id: `${raceId}02`,
            race_id: raceId,
            rank: null,
            horse_number: 2,
            horse_id: "209900001002",
            horse_name: "サンプルホース2",
            gender: "牝",
            age: 3,
            jockey_id: "90002",
            jockey_name: "サンプル騎手B",
            burden: 54,
            weight: 452,
            weight_diff: -2,
          },
        ],
      });
    }

    return Promise.resolve({ data, errors });
  }
}
