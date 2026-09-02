import type { LlmProvider } from "@src/llm/llm-provider";
import type { Race, RaceEntry } from "@src/races/race.types";
import type { RacesService } from "@src/races/races.service";
import { PredictionsService } from "./predictions.service";

type RacesServiceMock = Pick<RacesService, "getRace" | "getRaceEntries">;
type LlmProviderMock = Pick<LlmProvider, "generateStructured">;

const RACE: Race = {
  id: "0198c9a0-0000-7000-8000-000000000001",
  raceDate: "2026-08-01",
  track: "東京",
  distance: 2400,
  surface: "turf",
  createdAt: new Date("2026-08-01T00:00:00.000Z"),
  updatedAt: new Date("2026-08-01T00:00:00.000Z"),
};

const ENTRIES: RaceEntry[] = [
  {
    id: "0198c9a0-0000-7000-8000-000000000031",
    horseNumber: 1,
    horse: { id: "h-1", name: "スピードスター", sex: "male", birthYear: 2022 },
    jockey: { id: "j-1", name: "田中 太郎" },
  },
  {
    id: "0198c9a0-0000-7000-8000-000000000032",
    horseNumber: 2,
    horse: { id: "h-2", name: "グリーンライト", sex: "female", birthYear: 2022 },
    jockey: { id: "j-2", name: "鈴木 花子" },
  },
  {
    id: "0198c9a0-0000-7000-8000-000000000033",
    horseNumber: 3,
    horse: { id: "h-3", name: "サイレントウィンド", sex: "gelding", birthYear: 2021 },
    jockey: { id: "j-3", name: "佐藤 一郎" },
  },
  {
    id: "0198c9a0-0000-7000-8000-000000000034",
    horseNumber: 4,
    horse: { id: "h-4", name: "ブルーホライゾン", sex: "male", birthYear: 2021 },
    jockey: { id: "j-4", name: "高橋 次郎" },
  },
];

function llmOutputFor(ranking: number[]) {
  return {
    predictedRanking: ranking,
    rankingReasons: ranking.slice(0, Math.min(3, ranking.length)).map((horseNumber) => ({
      horseNumber,
      reason: `reason-${horseNumber}`,
    })),
    buyRecommendations: [],
  };
}

function createService({
  race,
  entries,
  llmOutput,
}: {
  race: Race | null;
  entries: RaceEntry[] | null;
  llmOutput: Promise<unknown>;
}) {
  const racesService: RacesServiceMock = {
    getRace: jest.fn().mockResolvedValue(race),
    getRaceEntries: jest.fn().mockResolvedValue(entries),
  };
  const llmProvider: LlmProviderMock = {
    generateStructured: jest.fn().mockImplementation(() => llmOutput),
  };

  return {
    service: new PredictionsService(racesService as RacesService, llmProvider),
    racesService,
    llmProvider,
  };
}

describe("PredictionsService", () => {
  it("予想順位を predictions + buyRecommendations の形式で返す", async () => {
    const { service, llmProvider } = createService({
      race: RACE,
      entries: ENTRIES,
      llmOutput: Promise.resolve({
        ...llmOutputFor([3, 1, 2, 4]),
        buyRecommendations: [
          { betType: "win", horseNumbers: [3], reason: "1着予想の馬を単勝で狙う" },
        ],
      }),
    });

    const result = await service.predictRace(RACE.id);

    expect(result).toEqual({
      ok: true,
      data: {
        predictions: [
          { rank: 1, entry: ENTRIES[2], reason: "reason-3" },
          { rank: 2, entry: ENTRIES[0], reason: "reason-1" },
          { rank: 3, entry: ENTRIES[1], reason: "reason-2" },
          { rank: 4, entry: ENTRIES[3], reason: undefined },
        ],
        buyRecommendations: [
          { betType: "win", horseNumbers: [3], reason: "1着予想の馬を単勝で狙う" },
        ],
      },
    });
    expect(llmProvider.generateStructured).toHaveBeenCalledWith(
      expect.objectContaining({
        schemaName: "predicted_ranking",
      }),
    );
  });

  it("レースが存在しない場合は RACE_NOT_FOUND を返す", async () => {
    const { service, racesService, llmProvider } = createService({
      race: null,
      entries: ENTRIES,
      llmOutput: Promise.resolve(llmOutputFor([1, 2, 3, 4])),
    });

    const result = await service.predictRace(RACE.id);

    expect(result).toEqual({
      ok: false,
      code: "RACE_NOT_FOUND",
      message: `Race not found: ${RACE.id}`,
    });
    expect(racesService.getRaceEntries).not.toHaveBeenCalled();
    expect(llmProvider.generateStructured).not.toHaveBeenCalled();
  });

  it("出走馬が 0 件の場合は NO_ENTRIES を返す", async () => {
    const { service, llmProvider } = createService({
      race: RACE,
      entries: [],
      llmOutput: Promise.resolve({ predictedRanking: [] }),
    });

    const result = await service.predictRace(RACE.id);

    expect(result).toEqual({
      ok: false,
      code: "NO_ENTRIES",
      message: `No race entries found: ${RACE.id}`,
    });
    expect(llmProvider.generateStructured).not.toHaveBeenCalled();
  });

  it("LLM 呼び出しが失敗した場合は LLM_FAILED を返す", async () => {
    const { service } = createService({
      race: RACE,
      entries: ENTRIES,
      llmOutput: Promise.reject(new Error("openai failed")),
    });

    const result = await service.predictRace(RACE.id);

    expect(result).toEqual({
      ok: false,
      code: "LLM_FAILED",
      message: "Failed to generate prediction result",
    });
  });

  it("LLM 出力が契約違反なら LLM_FAILED を返す", async () => {
    const { service } = createService({
      race: RACE,
      entries: ENTRIES,
      llmOutput: Promise.resolve({
        predictedRanking: [1, 1, 2],
      }),
    });

    const result = await service.predictRace(RACE.id);

    expect(result).toEqual({
      ok: false,
      code: "LLM_FAILED",
      message: "LLM output did not match prediction contract",
    });
  });
});
