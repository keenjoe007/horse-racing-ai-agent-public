import { Logger } from "@nestjs/common";
import type { RaceState, UpsertRacePayload } from "./ingestion.repository";
import type { IngestionRepository } from "./ingestion.repository";
import { IngestionService } from "./ingestion.service";
import type { NetkeibaEntry, NetkeibaResult } from "./netkeiba.schema";
import type { DayRaceRef, RaceDataSource } from "./race-data-source";

type RaceDataSourceMock = {
  listRaceRefs: jest.MockedFunction<RaceDataSource["listRaceRefs"]>;
  listDayRaces: jest.MockedFunction<RaceDataSource["listDayRaces"]>;
  fetchEntries: jest.MockedFunction<RaceDataSource["fetchEntries"]>;
  fetchResults: jest.MockedFunction<RaceDataSource["fetchResults"]>;
};

type IngestionRepositoryMock = {
  findRaceStatesBySourceIds: jest.MockedFunction<IngestionRepository["findRaceStatesBySourceIds"]>;
  findPendingResultRaceIds: jest.MockedFunction<IngestionRepository["findPendingResultRaceIds"]>;
  upsertRacePayload: jest.MockedFunction<IngestionRepository["upsertRacePayload"]>;
};

function createRaceStateMap(states: RaceState[]): Map<string, RaceState> {
  return new Map(states.map((state) => [state.sourceRaceId, state]));
}

function createEntry(raceId: string, overrides?: Partial<NetkeibaEntry["race"]>): NetkeibaEntry {
  return {
    race: {
      id: raceId,
      race_number: 1,
      race_name: "テストレース",
      race_date: "2026-08-14",
      type: "ダート",
      length: 1200,
      place: "中山",
      course: "中山ダート1200",
      head_count: 16,
      ...overrides,
    },
    entries: [
      {
        id: `${raceId}01`,
        race_id: raceId,
        horse_number: 1,
        horse_id: "2021100001",
        horse_name: "テストホース1",
        gender: "牡",
        age: 3,
        jockey_id: "01001",
        jockey_name: "騎手A",
        burden: 56,
        weight: 470,
        weight_diff: 2,
      },
    ],
  };
}

function createResult(raceId: string, rows: NetkeibaResult["results"]): NetkeibaResult {
  return {
    race: {
      id: raceId,
      race_number: 1,
      race_name: "テストレース",
      race_date: "2026-08-14",
      type: "ダート",
      length: 1200,
      place: "中山",
      course: "中山ダート1200",
      head_count: 16,
    },
    results: rows,
  };
}

function createDayRacesForKaisai(kaisaiId: string): DayRaceRef[] {
  return Array.from({ length: 12 }, (_, index) => ({
    raceId: `20${kaisaiId}${String(index + 1).padStart(2, "0")}`,
    raceType: "芝",
  }));
}

describe("IngestionService", () => {
  let dataSource: RaceDataSourceMock;
  let repository: IngestionRepositoryMock;
  let service: IngestionService;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-08-12T09:00:00+09:00"));

    dataSource = {
      listRaceRefs: jest.fn(),
      listDayRaces: jest.fn(),
      fetchEntries: jest.fn(),
      fetchResults: jest.fn(),
    };
    dataSource.listDayRaces.mockImplementation((kaisaiIds) =>
      Promise.resolve(kaisaiIds.flatMap((kaisaiId) => createDayRacesForKaisai(kaisaiId))),
    );
    repository = {
      findRaceStatesBySourceIds: jest.fn(),
      findPendingResultRaceIds: jest.fn(),
      upsertRacePayload: jest.fn(),
    };
    service = new IngestionService(dataSource, repository as never);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("entry 定期実行で差分条件を満たす race のみ取り込む", async () => {
    dataSource.listRaceRefs
      .mockResolvedValueOnce([
        { raceId: "202606010101", placeCode: "06", raceDate: "2026-08-14" },
        { raceId: "202606010102", placeCode: "06", raceDate: "2026-08-14" },
      ])
      .mockResolvedValueOnce([
        { raceId: "202608010101", placeCode: "08", raceDate: "2026-08-14" },
        { raceId: "202608010102", placeCode: "08", raceDate: "2026-08-20" },
      ]);
    repository.findRaceStatesBySourceIds.mockResolvedValue(
      createRaceStateMap([
        {
          sourceRaceId: "202606010102",
          raceDate: "2026-08-14",
          entryIngestedAt: new Date("2026-08-11T01:00:00.000Z"),
          resultIngestedAt: null,
        },
        {
          sourceRaceId: "202608010101",
          raceDate: "2026-08-14",
          entryIngestedAt: new Date("2026-08-12T00:30:00.000Z"),
          resultIngestedAt: null,
        },
        {
          sourceRaceId: "202608010102",
          raceDate: "2026-08-20",
          entryIngestedAt: new Date("2026-08-11T01:00:00.000Z"),
          resultIngestedAt: null,
        },
      ]),
    );
    dataSource.fetchEntries.mockResolvedValue({
      data: [createEntry("202606010101"), createEntry("202606010102")],
      errors: [],
    });
    repository.upsertRacePayload.mockResolvedValue(undefined);

    const summary = await service.run("entry", {});

    expect(dataSource.fetchEntries).toHaveBeenCalledWith(["202606010101", "202606010102"]);
    expect(repository.upsertRacePayload).toHaveBeenCalledTimes(2);
    expect(summary.targetRaceCount).toBe(2);
    expect(summary.ingestedRaceCount).toBe(2);
  });

  it("result 定期実行は DB 起点で対象 race を決める", async () => {
    repository.findPendingResultRaceIds.mockResolvedValue(["202606010201"]);
    dataSource.fetchResults.mockResolvedValue({
      data: [
        createResult("202606010201", [
          {
            id: "20260601020101",
            race_id: "202606010201",
            rank: 1,
            horse_number: 1,
            horse_id: "2021100001",
            horse_name: "テストホース1",
            gender: "牡",
            age: 3,
            jockey_id: "01001",
            jockey_name: "騎手A",
            burden: 56,
            weight: 470,
            weight_diff: 2,
          },
        ]),
      ],
      errors: [],
    });
    repository.upsertRacePayload.mockResolvedValue(undefined);

    const summary = await service.run("result", {});

    expect(dataSource.listRaceRefs).not.toHaveBeenCalled();
    expect(dataSource.fetchResults).toHaveBeenCalledWith(["202606010201"]);
    expect(summary.ingestedRaceCount).toBe(1);
  });

  it("result 一括取り込みは race_list 起点で未登録または未結果のみ対象にする", async () => {
    dataSource.listRaceRefs.mockResolvedValue([
      { raceId: "202606010301", placeCode: "06", raceDate: "2026-06-20" },
      { raceId: "202690010301", placeCode: "90", raceDate: "2026-06-20" },
      { raceId: "202606010302", placeCode: "06", raceDate: "2026-06-20" },
    ]);
    repository.findRaceStatesBySourceIds.mockResolvedValue(
      createRaceStateMap([
        {
          sourceRaceId: "202606010302",
          raceDate: "2026-06-20",
          entryIngestedAt: null,
          resultIngestedAt: new Date("2026-06-21T00:00:00.000Z"),
        },
      ]),
    );
    dataSource.fetchResults.mockResolvedValue({
      data: [
        createResult("202606010301", [
          {
            id: "20260601030101",
            race_id: "202606010301",
            rank: 1,
            horse_number: 1,
            horse_id: "2021100001",
            horse_name: "テストホース1",
            gender: "牡",
            age: 3,
            jockey_id: "01001",
            jockey_name: "騎手A",
            burden: 56,
            weight: 470,
            weight_diff: 2,
          },
        ]),
      ],
      errors: [],
    });
    repository.upsertRacePayload.mockResolvedValue(undefined);

    await service.run("result", { from: "2026-06", to: "2026-06" });

    expect(repository.findRaceStatesBySourceIds).toHaveBeenCalledWith([
      "202606010301",
      "202606010302",
    ]);
    expect(dataSource.fetchResults).toHaveBeenCalledWith(["202606010301"]);
  });

  it("result 一括取り込みは月単位でfetchし進捗ログを出す", async () => {
    const logSpy = jest.spyOn(Logger.prototype, "log").mockImplementation(() => undefined);
    try {
      dataSource.listRaceRefs
        .mockResolvedValueOnce([
          { raceId: "202606010301", placeCode: "06", raceDate: "2026-06-20" },
          { raceId: "202606010302", placeCode: "06", raceDate: "2026-06-20" },
        ])
        .mockResolvedValueOnce([
          { raceId: "202607010401", placeCode: "07", raceDate: "2026-07-11" },
        ]);
      repository.findRaceStatesBySourceIds.mockResolvedValue(
        createRaceStateMap([
          {
            sourceRaceId: "202606010302",
            raceDate: "2026-06-20",
            entryIngestedAt: null,
            resultIngestedAt: new Date("2026-06-21T00:00:00.000Z"),
          },
        ]),
      );
      dataSource.fetchResults
        .mockResolvedValueOnce({
          data: [
            createResult("202606010301", [
              {
                id: "20260601030101",
                race_id: "202606010301",
                rank: 1,
                horse_number: 1,
                horse_id: "2021100001",
                horse_name: "テストホース1",
                gender: "牡",
                age: 3,
                jockey_id: "01001",
                jockey_name: "騎手A",
                burden: 56,
                weight: 470,
                weight_diff: 2,
              },
            ]),
          ],
          errors: [],
        })
        .mockResolvedValueOnce({
          data: [
            createResult("202607010401", [
              {
                id: "20260701040101",
                race_id: "202607010401",
                rank: 1,
                horse_number: 1,
                horse_id: "2021100001",
                horse_name: "テストホース1",
                gender: "牡",
                age: 3,
                jockey_id: "01001",
                jockey_name: "騎手A",
                burden: 56,
                weight: 470,
                weight_diff: 2,
              },
            ]),
          ],
          errors: [],
        });
      repository.upsertRacePayload.mockResolvedValue(undefined);

      const summary = await service.run("result", { from: "2026-06", to: "2026-07" });

      expect(dataSource.fetchResults).toHaveBeenCalledTimes(2);
      expect(dataSource.fetchResults).toHaveBeenNthCalledWith(1, ["202606010301"]);
      expect(dataSource.fetchResults).toHaveBeenNthCalledWith(2, ["202607010401"]);
      expect(summary.targetRaceCount).toBe(2);
      expect(summary.fetchedRaceCount).toBe(2);
      expect(summary.ingestedRaceCount).toBe(2);

      const logs = logSpy.mock.calls.map(([message]) => String(message));
      expect(
        logs.some((line) =>
          line.includes("2026-06: target=1 fetched=1 ingested=1 excluded=0 errors=0"),
        ),
      ).toBe(true);
      expect(
        logs.some((line) =>
          line.includes("2026-07: target=1 fetched=1 ingested=1 excluded=0 errors=0"),
        ),
      ).toBe(true);
    } finally {
      logSpy.mockRestore();
    }
  });

  it("result 一括取り込みは未来開催のレースを race_list の開催日で除外する", async () => {
    // race_id の 5-8 桁目は場コードと開催回であり開催日ではないため、race_list の開催日で判定する
    dataSource.listRaceRefs.mockResolvedValue([
      { raceId: "202601010501", placeCode: "01", raceDate: "2026-08-08" },
      { raceId: "202601010701", placeCode: "01", raceDate: "2026-08-15" },
    ]);
    repository.findRaceStatesBySourceIds.mockResolvedValue(new Map());
    dataSource.fetchResults.mockResolvedValue({
      data: [
        createResult("202601010501", [
          {
            id: "20260101050101",
            race_id: "202601010501",
            rank: 1,
            horse_number: 1,
            horse_id: "2021100001",
            horse_name: "テストホース1",
            gender: "牡",
            age: 3,
            jockey_id: "01001",
            jockey_name: "騎手A",
            burden: 56,
            weight: 470,
            weight_diff: 2,
          },
        ]),
      ],
      errors: [],
    });
    repository.upsertRacePayload.mockResolvedValue(undefined);

    await service.run("result", { from: "2026-08", to: "2026-08" });

    expect(dataSource.fetchResults).toHaveBeenCalledWith(["202601010501"]);
  });

  it("result 一括取り込みは day-list 照合で障害とゴーストを fetch 前に除外する", async () => {
    dataSource.listRaceRefs.mockResolvedValue([
      { raceId: "202606010301", placeCode: "06", raceDate: "2026-06-20" },
      { raceId: "202606010302", placeCode: "06", raceDate: "2026-06-20" },
      { raceId: "202606010303", placeCode: "06", raceDate: "2026-06-20" },
    ]);
    dataSource.listDayRaces.mockResolvedValue([
      { raceId: "202606010301", raceType: "芝" },
      { raceId: "202606010302", raceType: "障害" },
    ]);
    repository.findRaceStatesBySourceIds.mockResolvedValue(new Map());
    dataSource.fetchResults.mockResolvedValue({
      data: [
        createResult("202606010301", [
          {
            id: "20260601030101",
            race_id: "202606010301",
            rank: 1,
            horse_number: 1,
            horse_id: "2021100001",
            horse_name: "テストホース1",
            gender: "牡",
            age: 3,
            jockey_id: "01001",
            jockey_name: "騎手A",
            burden: 56,
            weight: 470,
            weight_diff: 2,
          },
        ]),
      ],
      errors: [],
    });
    repository.upsertRacePayload.mockResolvedValue(undefined);

    const summary = await service.run("result", { from: "2026-06", to: "2026-06" });

    expect(dataSource.fetchResults).toHaveBeenCalledWith(["202606010301"]);
    expect(summary.targetRaceCount).toBe(1);
  });

  it("result 一括取り込みで候補0件の月は day-list を呼ばない", async () => {
    dataSource.listRaceRefs.mockResolvedValue([
      { raceId: "202606010351", placeCode: "06", raceDate: "2026-06-20" },
      { raceId: "202606010352", placeCode: "06", raceDate: "2026-06-20" },
    ]);
    repository.findRaceStatesBySourceIds.mockResolvedValue(
      createRaceStateMap([
        {
          sourceRaceId: "202606010351",
          raceDate: "2026-06-20",
          entryIngestedAt: new Date("2026-06-21T00:00:00.000Z"),
          resultIngestedAt: new Date("2026-06-21T00:00:00.000Z"),
        },
        {
          sourceRaceId: "202606010352",
          raceDate: "2026-06-20",
          entryIngestedAt: new Date("2026-06-21T00:00:00.000Z"),
          resultIngestedAt: new Date("2026-06-21T00:00:00.000Z"),
        },
      ]),
    );

    const summary = await service.run("result", { from: "2026-06", to: "2026-06" });

    expect(dataSource.listDayRaces).not.toHaveBeenCalled();
    expect(dataSource.fetchResults).not.toHaveBeenCalled();
    expect(summary.targetRaceCount).toBe(0);
  });

  it("result 一括取り込みは day-list 照合失敗時に当該月だけフォールバックし処理を継続する", async () => {
    const logSpy = jest.spyOn(Logger.prototype, "log").mockImplementation(() => undefined);
    const warnSpy = jest.spyOn(Logger.prototype, "warn").mockImplementation(() => undefined);
    try {
      dataSource.listRaceRefs
        .mockResolvedValueOnce([
          { raceId: "202606010451", placeCode: "06", raceDate: "2026-06-20" },
        ])
        .mockResolvedValueOnce([
          { raceId: "202607010451", placeCode: "07", raceDate: "2026-07-20" },
        ]);
      repository.findRaceStatesBySourceIds.mockResolvedValue(new Map());
      dataSource.listDayRaces
        .mockRejectedValueOnce(new Error("day-list timeout"))
        .mockResolvedValueOnce([{ raceId: "202607010451", raceType: "芝" }]);
      dataSource.fetchResults
        .mockResolvedValueOnce({
          data: [
            createResult("202606010451", [
              {
                id: "20260601045101",
                race_id: "202606010451",
                rank: 1,
                horse_number: 1,
                horse_id: "2021100001",
                horse_name: "テストホース1",
                gender: "牡",
                age: 3,
                jockey_id: "01001",
                jockey_name: "騎手A",
                burden: 56,
                weight: 470,
                weight_diff: 2,
              },
            ]),
          ],
          errors: [],
        })
        .mockResolvedValueOnce({
          data: [
            createResult("202607010451", [
              {
                id: "20260701045101",
                race_id: "202607010451",
                rank: 1,
                horse_number: 1,
                horse_id: "2021100001",
                horse_name: "テストホース1",
                gender: "牡",
                age: 3,
                jockey_id: "01001",
                jockey_name: "騎手A",
                burden: 56,
                weight: 470,
                weight_diff: 2,
              },
            ]),
          ],
          errors: [],
        });
      repository.upsertRacePayload.mockResolvedValue(undefined);

      const summary = await service.run("result", { from: "2026-06", to: "2026-07" });

      expect(dataSource.fetchResults).toHaveBeenCalledTimes(2);
      expect(dataSource.fetchResults).toHaveBeenNthCalledWith(1, ["202606010451"]);
      expect(dataSource.fetchResults).toHaveBeenNthCalledWith(2, ["202607010451"]);
      expect(summary.errorCount).toBe(1);
      expect(
        summary.errors.some((message) => message.includes("day-list verification failed")),
      ).toBe(true);
      const logs = logSpy.mock.calls.map(([message]) => String(message));
      expect(
        logs.some((line) =>
          line.includes(
            "2026-06: target=1 fetched=1 ingested=1 excluded=0 errors=1 verified=skipped",
          ),
        ),
      ).toBe(true);
      expect(
        logs.some((line) =>
          line.includes(
            "2026-07: target=1 fetched=1 ingested=1 excluded=0 errors=0 verified=1 obstacle=0 ghost=0",
          ),
        ),
      ).toBe(true);
      expect(
        warnSpy.mock.calls.some(([message]) =>
          String(message).includes("day-list verification failed month=2026-06"),
        ),
      ).toBe(true);
    } finally {
      logSpy.mockRestore();
      warnSpy.mockRestore();
    }
  });

  it("entry 一括取り込みは result_ingested_at を基準に対象を決める", async () => {
    dataSource.listRaceRefs.mockResolvedValue([
      { raceId: "202606010351", placeCode: "06", raceDate: "2026-06-10" },
      { raceId: "202606010352", placeCode: "06", raceDate: "2026-06-11" },
    ]);
    repository.findRaceStatesBySourceIds.mockResolvedValue(
      createRaceStateMap([
        {
          sourceRaceId: "202606010351",
          raceDate: "2026-06-10",
          entryIngestedAt: new Date("2026-06-10T01:00:00.000Z"),
          resultIngestedAt: null,
        },
        {
          sourceRaceId: "202606010352",
          raceDate: "2026-06-11",
          entryIngestedAt: null,
          resultIngestedAt: new Date("2026-06-12T01:00:00.000Z"),
        },
      ]),
    );
    dataSource.fetchEntries.mockResolvedValue({
      data: [createEntry("202606010351", { race_date: "2026-06-10" })],
      errors: [],
    });
    repository.upsertRacePayload.mockResolvedValue(undefined);

    await service.run("entry", { from: "2026-06", to: "2026-06" });

    expect(dataSource.fetchEntries).toHaveBeenCalledWith(["202606010351"]);
  });

  it("entry 一括取り込みは複数月でもfetchEntriesを1回だけ呼ぶ", async () => {
    dataSource.listRaceRefs
      .mockResolvedValueOnce([{ raceId: "202606010451", placeCode: "06", raceDate: "2026-06-15" }])
      .mockResolvedValueOnce([{ raceId: "202607010451", placeCode: "07", raceDate: "2026-07-15" }]);
    repository.findRaceStatesBySourceIds.mockResolvedValue(new Map());
    dataSource.fetchEntries.mockResolvedValue({
      data: [
        createEntry("202606010451", { race_date: "2026-06-15" }),
        createEntry("202607010451", { race_date: "2026-07-15" }),
      ],
      errors: [],
    });
    repository.upsertRacePayload.mockResolvedValue(undefined);

    await service.run("entry", { from: "2026-06", to: "2026-07" });

    expect(dataSource.fetchEntries).toHaveBeenCalledTimes(1);
    expect(dataSource.fetchEntries).toHaveBeenCalledWith(["202606010451", "202607010451"]);
  });

  it("障害競走と JRA 以外の開催は除外する", async () => {
    dataSource.listRaceRefs
      .mockResolvedValueOnce([{ raceId: "202606010401", placeCode: "06", raceDate: "2026-06-13" }])
      .mockResolvedValueOnce([]);
    repository.findRaceStatesBySourceIds.mockResolvedValue(new Map());
    dataSource.fetchEntries.mockResolvedValue({
      data: [
        createEntry("202606010401", { type: "障害", course: "中山障害2880" }),
        createEntry("202606010402", { place: "大井" }),
        createEntry("202606010403"),
      ],
      errors: [],
    });
    repository.upsertRacePayload.mockResolvedValue(undefined);

    const summary = await service.run("entry", {});

    expect(repository.upsertRacePayload).toHaveBeenCalledTimes(1);
    expect(summary.excludedRaceCount).toBe(2);
  });

  it("fetch エラーと upsert エラーを集約して返す", async () => {
    dataSource.listRaceRefs
      .mockResolvedValueOnce([{ raceId: "202606010501", placeCode: "06", raceDate: "2026-06-13" }])
      .mockResolvedValueOnce([]);
    repository.findRaceStatesBySourceIds.mockResolvedValue(new Map());
    dataSource.fetchEntries.mockResolvedValue({
      data: [createEntry("202606010501")],
      errors: [{ raceId: "202606010599", message: "timeout" }],
    });
    repository.upsertRacePayload.mockRejectedValue(new Error("db failed"));

    const summary = await service.run("entry", {});

    expect(summary.errorCount).toBe(2);
    expect(summary.errors.some((message) => message.includes("timeout"))).toBe(true);
    expect(summary.errors.some((message) => message.includes("db failed"))).toBe(true);
  });

  it("result では rank=null 行を upsert 対象から除外する", async () => {
    repository.findPendingResultRaceIds.mockResolvedValue(["202606010601"]);
    dataSource.fetchResults.mockResolvedValue({
      data: [
        createResult("202606010601", [
          {
            id: "20260601060101",
            race_id: "202606010601",
            rank: 1,
            horse_number: 1,
            horse_id: "2021100001",
            horse_name: "テストホース1",
            gender: "牡",
            age: 3,
            jockey_id: "01001",
            jockey_name: "騎手A",
            burden: 56,
            weight: 470,
            weight_diff: 2,
          },
          {
            id: "20260601060102",
            race_id: "202606010601",
            rank: null,
            horse_number: 2,
            horse_id: "2021100002",
            horse_name: "テストホース2",
            gender: "牝",
            age: 3,
            jockey_id: "01002",
            jockey_name: "騎手B",
            burden: 54,
            weight: null,
            weight_diff: null,
          },
        ]),
      ],
      errors: [],
    });
    repository.upsertRacePayload.mockResolvedValue(undefined);

    await service.run("result", {});

    const payload = repository.upsertRacePayload.mock.calls[0]?.[0] as
      UpsertRacePayload | undefined;
    expect(payload).toBeDefined();
    expect(payload?.entries).toHaveLength(1);
    expect(payload?.entries[0]?.sourceHorseId).toBe("2021100001");
  });
});
