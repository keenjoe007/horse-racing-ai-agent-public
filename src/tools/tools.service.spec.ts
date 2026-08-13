import { Logger } from "@nestjs/common";
import type { RacesService } from "@src/races/races.service";
import { ToolsService } from "./tools.service";

const RACE_ID = "0198c9a0-0000-7000-8000-000000000001";
type RacesServiceMock = Pick<RacesService, "listRaces" | "getRaceEntries">;

describe("ToolsService", () => {
  let loggerSpy: jest.SpiedFunction<Logger["error"]>;

  beforeEach(() => {
    loggerSpy = jest.spyOn(Logger.prototype, "error").mockImplementation();
  });

  afterEach(() => {
    loggerSpy.mockRestore();
  });

  it("list_races を成功で返す", async () => {
    const service = new ToolsService({
      listRaces: jest.fn().mockResolvedValue([
        {
          id: RACE_ID,
          raceDate: "2026-08-01",
          track: "東京",
          distance: 2400,
          surface: "turf",
          createdAt: new Date("2026-08-01T00:00:00.000Z"),
          updatedAt: new Date("2026-08-01T00:00:00.000Z"),
        },
      ]),
      getRaceEntries: jest.fn(),
    } as RacesServiceMock as RacesService);

    const result = await service.execute({ name: "list_races", input: {} });

    expect(result).toEqual({
      ok: true,
      data: [
        {
          id: RACE_ID,
          raceDate: "2026-08-01",
          track: "東京",
          distance: 2400,
          surface: "turf",
          createdAt: "2026-08-01T00:00:00.000Z",
          updatedAt: "2026-08-01T00:00:00.000Z",
        },
      ],
    });
  });

  it("get_race_entries の NOT_FOUND を返す", async () => {
    const service = new ToolsService({
      listRaces: jest.fn(),
      getRaceEntries: jest.fn().mockResolvedValue(null),
    } as RacesServiceMock as RacesService);

    const result = await service.execute({
      name: "get_race_entries",
      input: { raceId: RACE_ID },
    });

    expect(result).toEqual({
      ok: false,
      code: "NOT_FOUND",
      message: `Race not found: ${RACE_ID}`,
    });
  });

  it("UUID 形式不正なら INVALID_INPUT を返す", async () => {
    const service = new ToolsService({
      listRaces: jest.fn(),
      getRaceEntries: jest.fn(),
    } as RacesServiceMock as RacesService);

    const result = await service.execute({
      name: "get_race_entries",
      input: { raceId: "not-a-uuid" },
    });

    expect(result).toEqual({
      ok: false,
      code: "INVALID_INPUT",
      message: "get_race_entries の入力が不正です",
    });
  });

  it("未知の Tool 名なら INVALID_INPUT を返す", async () => {
    const service = new ToolsService({
      listRaces: jest.fn(),
      getRaceEntries: jest.fn(),
    } as RacesServiceMock as RacesService);

    const result = await service.execute({ name: "unknown", input: {} });

    expect(result).toEqual({
      ok: false,
      code: "INVALID_INPUT",
      message: "Tool 実行リクエストの形式が不正です",
    });
  });

  it("内部例外を INTERNAL_ERROR に変換する", async () => {
    const service = new ToolsService({
      listRaces: jest.fn().mockRejectedValue(new Error("db down")),
      getRaceEntries: jest.fn(),
    } as RacesServiceMock as RacesService);

    const result = await service.execute({ name: "list_races", input: {} });

    expect(result).toEqual({
      ok: false,
      code: "INTERNAL_ERROR",
      message: "list_races の実行中に内部エラーが発生しました",
    });
  });
});
