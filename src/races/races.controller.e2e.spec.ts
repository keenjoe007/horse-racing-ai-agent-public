import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import type { TestingModule } from "@nestjs/testing";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import { AppModule } from "@src/app.module";

describe("RacesController (e2e)", () => {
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

  it("GET /races returns 200 with array", () => {
    return request(app.getHttpServer())
      .get("/races")
      .expect(200)
      .expect((response) => {
        expect(Array.isArray(response.body)).toBe(true);
      });
  });

  it("GET /races/:raceId/entries returns 404 when race does not exist", () => {
    return request(app.getHttpServer()).get(`/races/${randomUUID()}/entries`).expect(404);
  });

  it("GET /races/:raceId/entries returns 400 for invalid uuid", () => {
    return request(app.getHttpServer()).get("/races/not-a-uuid/entries").expect(400);
  });
});
