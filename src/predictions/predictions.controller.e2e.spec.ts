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

  it("POST /races/:raceId/predictions returns ranked entries", async () => {
    const ranking = [...horseNumbers].reverse();
    mockGenerateStructured.mockResolvedValue({ predictedRanking: ranking });

    const response = await request(app.getHttpServer())
      .post(`/races/${raceId}/predictions`)
      .expect(200);

    expect(Array.isArray(response.body)).toBe(true);
    const body = response.body as Array<{
      rank: number;
      entry: {
        horseNumber: number;
        horse: { name: string };
        jockey: { name: string };
      };
    }>;
    expect(body).toHaveLength(ranking.length);
    expect(body[0]).toMatchObject({
      rank: 1,
      entry: {
        horseNumber: ranking[0],
      },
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
