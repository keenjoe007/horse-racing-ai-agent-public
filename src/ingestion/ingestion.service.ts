import { Inject, Injectable, Logger } from "@nestjs/common";
import {
  type IngestionMode,
  IngestionRepository,
  type UpsertEntryRecord,
  type UpsertHorseRecord,
  type UpsertJockeyRecord,
  type UpsertRacePayload,
} from "./ingestion.repository";
import type {
  NetkeibaEntry,
  NetkeibaRace,
  NetkeibaResult,
  NetkeibaResultRow,
} from "./netkeiba.schema";
import type { DayRaceRef, RaceDataSource } from "./race-data-source";
import { RACE_DATA_SOURCE } from "./race-data-source.token";

const JRA_PLACE_NAMES = new Set([
  "札幌",
  "函館",
  "福島",
  "新潟",
  "東京",
  "中山",
  "中京",
  "京都",
  "阪神",
  "小倉",
]);

const JRA_PLACE_CODES = new Set(["01", "02", "03", "04", "05", "06", "07", "08", "09", "10"]);

const DAYS_7 = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

export type IngestionRunOptions = {
  from?: string;
  to?: string;
};

export type IngestionSummary = {
  mode: IngestionMode;
  targetRaceCount: number;
  fetchedRaceCount: number;
  ingestedRaceCount: number;
  excludedRaceCount: number;
  errorCount: number;
  errors: string[];
};

type ProcessRaceIdsResult = {
  fetchedRaceCount: number;
  ingestedRaceCount: number;
  excludedRaceCount: number;
  errors: string[];
};

type MonthlyRaceTargets = {
  year: number;
  month: number;
  raceIds: string[];
};

type DayListVerificationResult = {
  raceIds: string[];
  verifiedRaceCount: number;
  obstacleExcludedCount: number;
  ghostExcludedCount: number;
};

@Injectable()
export class IngestionService {
  private readonly logger = new Logger(IngestionService.name);

  constructor(
    @Inject(RACE_DATA_SOURCE) private readonly raceDataSource: RaceDataSource,
    private readonly ingestionRepository: IngestionRepository,
  ) {}

  async run(mode: IngestionMode, options: IngestionRunOptions): Promise<IngestionSummary> {
    const now = new Date();
    const todayJst = this.toJstDateString(now);
    const hasRange = Boolean(options.from && options.to);

    if (mode === "result" && hasRange) {
      return this.runResultRangeByMonth(now, options);
    }

    const targetRaceIds = await this.resolveTargetRaceIds(mode, options, todayJst);
    if (targetRaceIds.length === 0) {
      return {
        mode,
        targetRaceCount: 0,
        fetchedRaceCount: 0,
        ingestedRaceCount: 0,
        excludedRaceCount: 0,
        errorCount: 0,
        errors: [],
      };
    }

    const processed = await this.processRaceIds(mode, targetRaceIds, now);
    return {
      mode,
      targetRaceCount: targetRaceIds.length,
      fetchedRaceCount: processed.fetchedRaceCount,
      ingestedRaceCount: processed.ingestedRaceCount,
      excludedRaceCount: processed.excludedRaceCount,
      errorCount: processed.errors.length,
      errors: processed.errors,
    };
  }

  private async runResultRangeByMonth(
    now: Date,
    options: IngestionRunOptions,
  ): Promise<IngestionSummary> {
    const from = options.from ?? "";
    const to = options.to ?? "";
    const todayJst = this.toJstDateString(now);
    const monthlyTargets = await this.resolveResultRangeTargetsByMonth(from, to, todayJst);

    let targetRaceCount = 0;
    let fetchedRaceCount = 0;
    let ingestedRaceCount = 0;
    let excludedRaceCount = 0;
    const errors: string[] = [];

    for (const monthlyTarget of monthlyTargets) {
      const monthLabel = `${String(monthlyTarget.year)}-${String(monthlyTarget.month).padStart(2, "0")}`;
      if (monthlyTarget.raceIds.length === 0) {
        this.logger.log(`${monthLabel}: target=0 fetched=0 ingested=0 excluded=0 errors=0`);
        continue;
      }

      let verifiedRaceIds = monthlyTarget.raceIds;
      let verificationLogSuffix = "";
      const monthErrors: string[] = [];
      try {
        const verification = await this.verifyResultRaceIdsByDayList(monthlyTarget.raceIds);
        verifiedRaceIds = verification.raceIds;
        verificationLogSuffix = ` verified=${String(verification.verifiedRaceCount)} obstacle=${String(verification.obstacleExcludedCount)} ghost=${String(verification.ghostExcludedCount)}`;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const errorMessage = `day-list verification failed month=${monthLabel}: ${message}`;
        this.logger.warn(errorMessage);
        monthErrors.push(errorMessage);
        verificationLogSuffix = " verified=skipped";
      }

      if (verifiedRaceIds.length === 0) {
        errors.push(...monthErrors);
        this.logger.log(
          `${monthLabel}: target=0 fetched=0 ingested=0 excluded=0 errors=${String(monthErrors.length)}${verificationLogSuffix}`,
        );
        continue;
      }

      const processed = await this.processRaceIds("result", verifiedRaceIds, now);
      targetRaceCount += verifiedRaceIds.length;
      fetchedRaceCount += processed.fetchedRaceCount;
      ingestedRaceCount += processed.ingestedRaceCount;
      excludedRaceCount += processed.excludedRaceCount;
      monthErrors.push(...processed.errors);
      errors.push(...monthErrors);
      this.logger.log(
        `${monthLabel}: target=${String(verifiedRaceIds.length)} fetched=${String(processed.fetchedRaceCount)} ingested=${String(processed.ingestedRaceCount)} excluded=${String(processed.excludedRaceCount)} errors=${String(monthErrors.length)}${verificationLogSuffix}`,
      );
    }

    return {
      mode: "result",
      targetRaceCount,
      fetchedRaceCount,
      ingestedRaceCount,
      excludedRaceCount,
      errorCount: errors.length,
      errors,
    };
  }

  private async verifyResultRaceIdsByDayList(
    raceIds: string[],
  ): Promise<DayListVerificationResult> {
    const kaisaiIds = [...new Set(raceIds.map((raceId) => this.extractKaisaiIdFromRaceId(raceId)))];
    const dayRaces = await this.raceDataSource.listDayRaces(kaisaiIds);
    const dayRaceTypeMap = this.buildDayRaceTypeMap(dayRaces);

    let obstacleExcludedCount = 0;
    let ghostExcludedCount = 0;
    const filteredRaceIds: string[] = [];

    for (const raceId of raceIds) {
      const raceType = dayRaceTypeMap.get(raceId);
      if (!raceType) {
        ghostExcludedCount += 1;
        continue;
      }
      if (raceType === "障害") {
        obstacleExcludedCount += 1;
        continue;
      }
      filteredRaceIds.push(raceId);
    }

    return {
      raceIds: filteredRaceIds,
      verifiedRaceCount: dayRaceTypeMap.size,
      obstacleExcludedCount,
      ghostExcludedCount,
    };
  }

  private extractKaisaiIdFromRaceId(raceId: string): string {
    if (!/^\d{12}$/u.test(raceId)) {
      throw new Error(`invalid race_id format: ${raceId}`);
    }
    return raceId.slice(2, 10);
  }

  private buildDayRaceTypeMap(dayRaces: DayRaceRef[]): Map<string, DayRaceRef["raceType"]> {
    const raceTypeMap = new Map<string, DayRaceRef["raceType"]>();
    for (const dayRace of dayRaces) {
      if (!raceTypeMap.has(dayRace.raceId)) {
        raceTypeMap.set(dayRace.raceId, dayRace.raceType);
      }
    }
    return raceTypeMap;
  }

  private async processRaceIds(
    mode: IngestionMode,
    targetRaceIds: string[],
    now: Date,
  ): Promise<ProcessRaceIdsResult> {
    const errors: string[] = [];
    let excludedRaceCount = 0;
    let ingestedRaceCount = 0;

    if (mode === "entry") {
      const fetchResult = await this.raceDataSource.fetchEntries(targetRaceIds);
      const fetchErrors = fetchResult.errors.map(
        (error) => `fetch failed raceId=${error.raceId}: ${error.message}`,
      );
      errors.push(...fetchErrors);

      for (const item of fetchResult.data) {
        if (!this.isJraPlace(item.race.place) || this.isObstacleRace(item.race)) {
          excludedRaceCount += 1;
          continue;
        }
        try {
          const payload = this.buildEntryPayload(item);
          await this.ingestionRepository.upsertRacePayload(payload, now);
          ingestedRaceCount += 1;
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          errors.push(`transform/upsert failed raceId=${item.race.id}: ${message}`);
        }
      }

      if (fetchErrors.length > 0) {
        this.logger.warn(`fetch errors count=${fetchErrors.length}`);
      }

      return {
        fetchedRaceCount: fetchResult.data.length,
        ingestedRaceCount,
        excludedRaceCount,
        errors,
      };
    }

    const fetchResult = await this.raceDataSource.fetchResults(targetRaceIds);
    const fetchErrors = fetchResult.errors.map(
      (error) => `fetch failed raceId=${error.raceId}: ${error.message}`,
    );
    errors.push(...fetchErrors);

    for (const item of fetchResult.data) {
      if (!this.isJraPlace(item.race.place) || this.isObstacleRace(item.race)) {
        excludedRaceCount += 1;
        continue;
      }
      try {
        const payload = this.buildResultPayload(item);
        await this.ingestionRepository.upsertRacePayload(payload, now);
        ingestedRaceCount += 1;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        errors.push(`transform/upsert failed raceId=${item.race.id}: ${message}`);
      }
    }

    if (fetchErrors.length > 0) {
      this.logger.warn(`fetch errors count=${fetchErrors.length}`);
    }

    return {
      fetchedRaceCount: fetchResult.data.length,
      ingestedRaceCount,
      excludedRaceCount,
      errors,
    };
  }

  private async resolveResultRangeTargetsByMonth(
    from: string,
    to: string,
    todayJst: string,
  ): Promise<MonthlyRaceTargets[]> {
    const monthRange = this.listMonthsInRange(from, to);
    const raceRefsPerMonth = await Promise.all(
      monthRange.map(({ year, month }) => this.raceDataSource.listRaceRefs(year, month)),
    );

    const seenRaceIds = new Set<string>();
    const monthlyCandidates = monthRange.map((month, index) => {
      const refs = raceRefsPerMonth[index] ?? [];
      const raceIds = refs
        .filter((ref) => JRA_PLACE_CODES.has(ref.placeCode))
        .filter((ref) => ref.raceDate < todayJst)
        .map((ref) => ref.raceId)
        .filter((raceId) => {
          if (seenRaceIds.has(raceId)) {
            return false;
          }
          seenRaceIds.add(raceId);
          return true;
        });

      return {
        year: month.year,
        month: month.month,
        raceIds,
      };
    });

    const allRaceIds = monthlyCandidates.flatMap((candidate) => candidate.raceIds);
    if (allRaceIds.length === 0) {
      return monthlyCandidates;
    }

    const states = await this.ingestionRepository.findRaceStatesBySourceIds(allRaceIds);
    return monthlyCandidates.map((candidate) => ({
      year: candidate.year,
      month: candidate.month,
      raceIds: candidate.raceIds.filter((raceId) => {
        const state = states.get(raceId);
        if (!state) {
          return true;
        }
        if (state.raceDate >= todayJst) {
          return false;
        }
        return state.resultIngestedAt === null;
      }),
    }));
  }

  private async resolveTargetRaceIds(
    mode: IngestionMode,
    options: IngestionRunOptions,
    todayJst: string,
  ): Promise<string[]> {
    const hasRange = Boolean(options.from && options.to);

    if (mode === "result" && !hasRange) {
      return this.ingestionRepository.findPendingResultRaceIds(todayJst);
    }

    const monthRange = hasRange
      ? this.listMonthsInRange(options.from ?? "", options.to ?? "")
      : this.defaultPeriodicMonths();

    const raceRefsPerMonth = await Promise.all(
      monthRange.map(({ year, month }) => this.raceDataSource.listRaceRefs(year, month)),
    );
    const raceRefs = raceRefsPerMonth.flat().filter((ref) => JRA_PLACE_CODES.has(ref.placeCode));

    const raceIds = [...new Set(raceRefs.map((ref) => ref.raceId))];
    const states = await this.ingestionRepository.findRaceStatesBySourceIds(raceIds);

    if (hasRange) {
      return raceIds.filter((raceId) => {
        const state = states.get(raceId);
        if (!state) {
          return true;
        }
        return state.resultIngestedAt === null;
      });
    }

    if (mode === "entry") {
      return raceIds.filter((raceId) => {
        const state = states.get(raceId);
        if (!state) {
          return true;
        }
        if (!state.entryIngestedAt) {
          return true;
        }
        if (!this.isRaceWithinDays(state.raceDate, todayJst, DAYS_7)) {
          return false;
        }
        return this.toJstDateString(state.entryIngestedAt) < todayJst;
      });
    }

    return raceIds.filter((raceId) => {
      const state = states.get(raceId);
      if (!state) {
        return true;
      }
      return state.resultIngestedAt === null;
    });
  }

  private buildEntryPayload(item: NetkeibaEntry): UpsertRacePayload {
    return this.buildPayloadFromRows(item.race, item.entries, "entry");
  }

  private buildResultPayload(item: NetkeibaResult): UpsertRacePayload {
    return this.buildPayloadFromRows(item.race, this.filterResultRows(item.results), "result");
  }

  private buildPayloadFromRows(
    race: NetkeibaRace,
    rows: Array<{
      horse_id: string;
      horse_name: string;
      gender: string;
      age: number;
      jockey_id: string;
      jockey_name: string;
      horse_number: number;
      rank?: number | null;
    }>,
    mode: IngestionMode,
  ): UpsertRacePayload {
    const surface = this.resolveSurface(race);
    const raceYear = Number.parseInt(race.race_date.slice(0, 4), 10);

    const horseMap = new Map<string, UpsertHorseRecord>();
    const jockeyMap = new Map<string, UpsertJockeyRecord>();
    const entries: UpsertEntryRecord[] = [];

    for (const row of rows) {
      const sex = this.mapSex(row.gender);
      const birthYear = raceYear - row.age;

      horseMap.set(row.horse_id, {
        sourceHorseId: row.horse_id,
        name: row.horse_name,
        sex,
        birthYear,
      });
      jockeyMap.set(row.jockey_id, {
        sourceJockeyId: row.jockey_id,
        name: row.jockey_name,
      });
      entries.push({
        sourceHorseId: row.horse_id,
        sourceJockeyId: row.jockey_id,
        horseNumber: row.horse_number,
        rank: mode === "result" ? (row.rank ?? null) : null,
      });
    }

    return {
      mode,
      race: {
        sourceRaceId: race.id,
        name: race.race_name,
        raceNumber: race.race_number,
        raceDate: race.race_date,
        track: race.place,
        distance: race.length,
        surface,
      },
      horses: [...horseMap.values()],
      jockeys: [...jockeyMap.values()],
      entries,
    };
  }

  private filterResultRows(rows: NetkeibaResultRow[]): NetkeibaResultRow[] {
    return rows.filter((row) => row.rank !== null);
  }

  private mapSex(value: string): "male" | "female" | "gelding" {
    if (value === "牡") {
      return "male";
    }
    if (value === "牝") {
      return "female";
    }
    if (value === "セ") {
      return "gelding";
    }
    throw new Error(`unknown gender: ${value}`);
  }

  private resolveSurface(race: NetkeibaRace): "turf" | "dirt" {
    if (race.type.includes("芝") || race.course.includes("芝")) {
      return "turf";
    }
    if (race.type.includes("ダート") || race.course.includes("ダート")) {
      return "dirt";
    }
    throw new Error(
      `unsupported surface type raceId=${race.id} type=${race.type} course=${race.course}`,
    );
  }

  private isObstacleRace(race: NetkeibaRace): boolean {
    return race.type.includes("障") || race.course.includes("障害");
  }

  private isJraPlace(place: string): boolean {
    return JRA_PLACE_NAMES.has(place);
  }

  private toJstDateString(value: Date): string {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Tokyo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(value);
  }

  private parseJstDate(dateString: string): Date {
    return new Date(`${dateString}T00:00:00+09:00`);
  }

  private isRaceWithinDays(raceDate: string, todayJst: string, days: number): boolean {
    const raceMs = this.parseJstDate(raceDate).getTime();
    const todayMs = this.parseJstDate(todayJst).getTime();
    const diffDays = Math.floor((raceMs - todayMs) / DAY_MS);
    return diffDays >= 0 && diffDays <= days;
  }

  private defaultPeriodicMonths(): Array<{ year: number; month: number }> {
    const now = new Date();
    const todayJst = this.toJstDateString(now);
    const [yearText, monthText] = todayJst.split("-") as [string, string, string];
    const year = Number.parseInt(yearText, 10);
    const month = Number.parseInt(monthText, 10);
    if (month === 12) {
      return [
        { year, month },
        { year: year + 1, month: 1 },
      ];
    }
    return [
      { year, month },
      { year, month: month + 1 },
    ];
  }

  private listMonthsInRange(from: string, to: string): Array<{ year: number; month: number }> {
    const fromParsed = this.parseYearMonth(from);
    const toParsed = this.parseYearMonth(to);
    const fromIndex = fromParsed.year * 12 + (fromParsed.month - 1);
    const toIndex = toParsed.year * 12 + (toParsed.month - 1);
    if (fromIndex > toIndex) {
      throw new Error(`invalid range: from=${from}, to=${to}`);
    }

    const months: Array<{ year: number; month: number }> = [];
    for (let index = fromIndex; index <= toIndex; index += 1) {
      const year = Math.floor(index / 12);
      const month = (index % 12) + 1;
      months.push({ year, month });
    }
    return months;
  }

  private parseYearMonth(yearMonth: string): { year: number; month: number } {
    const match = yearMonth.match(/^(\d{4})-(\d{2})$/);
    if (!match) {
      throw new Error(`invalid year-month format: ${yearMonth}`);
    }
    const year = Number.parseInt(match[1], 10);
    const month = Number.parseInt(match[2], 10);
    if (month < 1 || month > 12) {
      throw new Error(`invalid month: ${yearMonth}`);
    }
    return { year, month };
  }
}
