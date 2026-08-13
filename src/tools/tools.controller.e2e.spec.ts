import type { INestApplication } from "@nestjs/common";
import type { TestingModule } from "@nestjs/testing";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import { AppModule } from "@src/app.module";
import { listRacesOutputSchema } from "./race-tools.schema";

describe("ToolsController (e2e)", () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it("POST /tools/execute returns 200 for list_races", async () => {
    const response = await request(app.getHttpServer())
      .post("/tools/execute")
      .send({ name: "list_races", input: {} })
      .expect(200);

    const parsed = listRacesOutputSchema.safeParse(response.body);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.ok).toBe(true);
      if (parsed.data.ok) {
        expect(Array.isArray(parsed.data.data)).toBe(true);
      }
    }
  });

  it("POST /tools/execute returns INVALID_INPUT for invalid raceId", async () => {
    const response = await request(app.getHttpServer())
      .post("/tools/execute")
      .send({
        name: "get_race_entries",
        input: { raceId: "not-a-uuid" },
      })
      .expect(200);

    expect(response.body).toEqual({
      ok: false,
      code: "INVALID_INPUT",
      message: "get_race_entries の入力が不正です",
    });
  });
});
