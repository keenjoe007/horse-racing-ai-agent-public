import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { TestingModule } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import { AppModule } from "@src/app.module";
import { LLM_PROVIDER } from "@src/llm/llm-provider.token";
import { RacesService } from "@src/races/races.service";

async function pickRaceForPrediction(
  racesService: RacesService,
): Promise<{ raceId: string; horseNumbers: number[] }> {
  const races = await racesService.listRaces();

  for (const race of races) {
    const entries = await racesService.getRaceEntries(race.id);
    if (!entries || entries.length < 2) {
      continue;
    }

    return {
      raceId: race.id,
      horseNumbers: entries.map((entry) => entry.horseNumber),
    };
  }

  throw new Error("Prediction e2e requires at least one race with 2+ entries");
}

describe("PredictionsController (e2e)", () => {
  let app: INestApplication<App>;
  let racesService: RacesService;
  let raceId: string;
  let horseNumbers: number[];
  const mockGenerateStructured = jest.fn();

  beforeEach(async () => {
    mockGenerateStructured.mockReset();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(LLM_PROVIDER)
      .useValue({ generateStructured: mockGenerateStructured })
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    racesService = app.get(RacesService);
    const pickedRace = await pickRaceForPrediction(racesService);
    raceId = pickedRace.raceId;
    horseNumbers = pickedRace.horseNumbers;
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await app.close();
  });

  it("POST /races/:raceId/predictions returns predictions and buy recommendations", async () => {
    const ranking = [...horseNumbers].reverse();
    mockGenerateStructured.mockResolvedValue({
      predictedRanking: ranking,
      rankingReasons: ranking.slice(0, Math.min(3, ranking.length)).map((horseNumber) => ({
        horseNumber,
        reason: "test reason",
      })),
      buyRecommendations: [{ betType: "win", horseNumbers: [ranking[0]], reason: "test reason" }],
    });

    const response = await request(app.getHttpServer())
      .post(`/races/${raceId}/predictions`)
      .expect(200);

    const body = response.body as {
      predictions: Array<{
        rank: number;
        reason?: string;
        entry: {
          horseNumber: number;
          horse: { name: string };
          jockey: { name: string };
        };
      }>;
      buyRecommendations: Array<{
        betType: "win" | "show" | "wide";
        horseNumbers: number[];
        reason: string;
      }>;
    };
    expect(Array.isArray(body.predictions)).toBe(true);
    expect(Array.isArray(body.buyRecommendations)).toBe(true);
    expect(body.predictions).toHaveLength(ranking.length);
    expect(body.predictions[0]).toMatchObject({
      rank: 1,
      reason: "test reason",
      entry: {
        horseNumber: ranking[0],
      },
    });
    expect(body.buyRecommendations[0]).toMatchObject({
      betType: "win",
      horseNumbers: [ranking[0]],
      reason: "test reason",
    });
  });

  it("POST /races/:raceId/predictions returns 503 when LLM output is invalid", async () => {
    const invalidRanking = [...horseNumbers];
    invalidRanking[1] = invalidRanking[0];
    mockGenerateStructured.mockResolvedValue({ predictedRanking: invalidRanking });

    await request(app.getHttpServer()).post(`/races/${raceId}/predictions`).expect(503);
  });

  it("POST /races/:raceId/predictions returns 503 when LLM request fails", async () => {
    mockGenerateStructured.mockRejectedValue(new Error("openai failed"));

    await request(app.getHttpServer()).post(`/races/${raceId}/predictions`).expect(503);
  });

  it("POST /races/:raceId/predictions returns 422 when race has no entries", async () => {
    jest.spyOn(racesService, "getRaceEntries").mockResolvedValueOnce([]);

    await request(app.getHttpServer()).post(`/races/${raceId}/predictions`).expect(422);
  });

  it("POST /races/:raceId/predictions returns 404 when race does not exist", async () => {
    await request(app.getHttpServer()).post(`/races/${randomUUID()}/predictions`).expect(404);

    expect(mockGenerateStructured).not.toHaveBeenCalled();
  });

  it("POST /races/:raceId/predictions returns 400 for invalid uuid", async () => {
    await request(app.getHttpServer()).post("/races/not-a-uuid/predictions").expect(400);

    expect(mockGenerateStructured).not.toHaveBeenCalled();
  });
});
