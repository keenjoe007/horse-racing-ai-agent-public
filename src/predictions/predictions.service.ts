import { Inject, Injectable, Logger } from "@nestjs/common";
import type { LlmProvider } from "@src/llm/llm-provider";
import { LLM_PROVIDER } from "@src/llm/llm-provider.token";
import type { RaceEntry } from "@src/races/race.types";
import { RacesService } from "@src/races/races.service";
import {
  predictedRankingJsonSchema,
  predictedRankingSchemaName,
} from "./predicted-ranking.json-schema";
import { buildPredictedRankingPrompt } from "./predicted-ranking.prompt";
import { createPredictedRankingSchema } from "./predicted-ranking.schema";
import type { BuyRecommendation } from "./predicted-ranking.schema";

type PredictionFailureCode = "RACE_NOT_FOUND" | "NO_ENTRIES" | "LLM_FAILED";

type PredictionFailure = {
  ok: false;
  code: PredictionFailureCode;
  message: string;
};

type PredictionSuccess = {
  ok: true;
  data: PredictionResult;
};

export type PredictionResultItem = {
  rank: number;
  entry: RaceEntry;
  reason?: string;
};

export type PredictionResult = {
  predictions: PredictionResultItem[];
  buyRecommendations: BuyRecommendation[];
};

export type PredictRaceResult = PredictionSuccess | PredictionFailure;

@Injectable()
export class PredictionsService {
  private readonly logger = new Logger(PredictionsService.name);

  constructor(
    private readonly racesService: RacesService,
    @Inject(LLM_PROVIDER) private readonly llmProvider: LlmProvider,
  ) {}

  async predictRace(raceId: string): Promise<PredictRaceResult> {
    const race = await this.racesService.getRace(raceId);
    if (!race) {
      return {
        ok: false,
        code: "RACE_NOT_FOUND",
        message: `Race not found: ${raceId}`,
      };
    }

    const entries = await this.racesService.getRaceEntries(raceId);
    if (!entries) {
      return {
        ok: false,
        code: "RACE_NOT_FOUND",
        message: `Race not found: ${raceId}`,
      };
    }
    if (entries.length === 0) {
      return {
        ok: false,
        code: "NO_ENTRIES",
        message: `No race entries found: ${raceId}`,
      };
    }

    const prompt = buildPredictedRankingPrompt({ race, entries });
    let llmOutput: unknown;
    try {
      llmOutput = await this.llmProvider.generateStructured({
        prompt,
        schema: predictedRankingJsonSchema,
        schemaName: predictedRankingSchemaName,
      });
    } catch (error: unknown) {
      const detail = error instanceof Error ? error.message : String(error);
      this.logger.warn(`LLM request failed for raceId=${raceId}: ${detail}`);
      return {
        ok: false,
        code: "LLM_FAILED",
        message: "Failed to generate prediction result",
      };
    }

    const horseNumbers = entries.map((entry) => entry.horseNumber);
    const parsed = createPredictedRankingSchema(horseNumbers).safeParse(llmOutput);
    if (!parsed.success) {
      this.logger.warn(
        `LLM output validation failed for raceId=${raceId}: ${parsed.error.message}; output=${this.safeSerialize(llmOutput)}`,
      );
      return {
        ok: false,
        code: "LLM_FAILED",
        message: "LLM output did not match prediction contract",
      };
    }

    const entryMap = new Map(entries.map((entry) => [entry.horseNumber, entry] as const));
    const reasonByHorseNumber = new Map(
      parsed.data.rankingReasons.map((item) => [item.horseNumber, item.reason] as const),
    );
    const rankedEntries: PredictionResultItem[] = [];
    for (const [index, horseNumber] of parsed.data.predictedRanking.entries()) {
      const entry = entryMap.get(horseNumber);
      if (!entry) {
        this.logger.warn(
          `Race entry mapping failed for raceId=${raceId}: horseNumber=${horseNumber}`,
        );
        return {
          ok: false,
          code: "LLM_FAILED",
          message: "LLM output did not match prediction contract",
        };
      }
      rankedEntries.push({
        rank: index + 1,
        entry,
        reason: reasonByHorseNumber.get(horseNumber),
      });
    }

    return {
      ok: true,
      data: {
        predictions: rankedEntries,
        buyRecommendations: parsed.data.buyRecommendations,
      },
    };
  }

  private safeSerialize(value: unknown): string {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
}
