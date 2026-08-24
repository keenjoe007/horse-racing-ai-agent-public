import { Injectable, Logger } from "@nestjs/common";
import type { Race, RaceEntry } from "@src/races/race.types";
import { RacesService } from "@src/races/races.service";
import {
  executeRaceToolRequestSchema,
  getRaceEntriesInputSchema,
  getRaceEntriesOutputSchema,
  listRacesInputSchema,
  listRacesOutputSchema,
  raceToolDefinitions,
  type GetRaceEntriesOutput,
  type ListRacesOutput,
} from "./race-tools.schema";
import type { ToolFailure } from "./tool-result";

type ExecuteRaceToolResult = ListRacesOutput | GetRaceEntriesOutput;

@Injectable()
export class ToolsService {
  private readonly logger = new Logger(ToolsService.name);

  constructor(private readonly racesService: RacesService) {}

  async execute(requestBody: unknown): Promise<ExecuteRaceToolResult> {
    const requestResult = executeRaceToolRequestSchema.safeParse(requestBody);
    if (!requestResult.success) {
      return this.invalidInputFailure("Tool 実行リクエストの形式が不正です");
    }

    const request = requestResult.data;
    const input = request.input ?? {};

    switch (request.name) {
      case raceToolDefinitions.list_races.name:
        return this.executeListRaces(input);
      case raceToolDefinitions.get_race_entries.name:
        return this.executeGetRaceEntries(input);
    }
  }

  private async executeListRaces(input: unknown): Promise<ListRacesOutput> {
    const inputResult = listRacesInputSchema.safeParse(input);
    if (!inputResult.success) {
      return this.invalidInputFailure("list_races の入力が不正です");
    }

    try {
      const races = await this.racesService.listRaces();
      return listRacesOutputSchema.parse({
        ok: true,
        data: races.map((race) => this.toToolRace(race)),
      });
    } catch (error: unknown) {
      this.logUnexpectedError("list_races", error);
      return this.internalErrorFailure("list_races の実行中に内部エラーが発生しました");
    }
  }

  private async executeGetRaceEntries(input: unknown): Promise<GetRaceEntriesOutput> {
    const inputResult = getRaceEntriesInputSchema.safeParse(input);
    if (!inputResult.success) {
      return this.invalidInputFailure("get_race_entries の入力が不正です");
    }

    try {
      const entries = await this.racesService.getRaceEntries(inputResult.data.raceId);
      if (entries === null) {
        return {
          ok: false,
          code: "NOT_FOUND",
          message: `Race not found: ${inputResult.data.raceId}`,
        };
      }

      return getRaceEntriesOutputSchema.parse({
        ok: true,
        data: entries.map((entry) => this.toToolRaceEntry(entry)),
      });
    } catch (error: unknown) {
      this.logUnexpectedError("get_race_entries", error);
      return this.internalErrorFailure("get_race_entries の実行中に内部エラーが発生しました");
    }
  }

  private toToolRace(race: Race) {
    return {
      ...race,
      createdAt: race.createdAt.toISOString(),
      updatedAt: race.updatedAt.toISOString(),
    };
  }

  private toToolRaceEntry(entry: RaceEntry) {
    return {
      ...entry,
    };
  }

  private invalidInputFailure(message: string): ToolFailure {
    return {
      ok: false,
      code: "INVALID_INPUT",
      message,
    };
  }

  private internalErrorFailure(message: string): ToolFailure {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message,
    };
  }

  private logUnexpectedError(toolName: string, error: unknown): void {
    if (error instanceof Error) {
      this.logger.error(`${toolName} failed: ${error.message}`, error.stack);
      return;
    }

    this.logger.error(`${toolName} failed with non-Error throwable`);
  }
}
