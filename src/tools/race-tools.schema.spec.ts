import {
  getRaceEntriesInputSchema,
  getRaceEntriesOutputSchema,
  listRacesInputSchema,
  listRacesOutputSchema,
} from "./race-tools.schema";

const RACE_ID = "0198c9a0-0000-7000-8000-000000000001";

describe("listRacesInputSchema", () => {
  it("空オブジェクトを受け付ける", () => {
    expect(listRacesInputSchema.safeParse({}).success).toBe(true);
  });

  it("未知のキーを拒否する", () => {
    expect(listRacesInputSchema.safeParse({ extra: 1 }).success).toBe(false);
  });
});

describe("getRaceEntriesInputSchema", () => {
  it("UUID の raceId を受け付ける", () => {
    expect(getRaceEntriesInputSchema.safeParse({ raceId: RACE_ID }).success).toBe(true);
  });

  it("UUID でない raceId を拒否する", () => {
    expect(getRaceEntriesInputSchema.safeParse({ raceId: "not-a-uuid" }).success).toBe(false);
  });

  it("raceId 欠落を拒否する", () => {
    expect(getRaceEntriesInputSchema.safeParse({}).success).toBe(false);
  });
});

describe("listRacesOutputSchema", () => {
  it("成功（レース一覧）を受け付ける", () => {
    const output = {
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
    };

    expect(listRacesOutputSchema.safeParse(output).success).toBe(true);
  });

  it("成功（空配列）を受け付ける", () => {
    expect(listRacesOutputSchema.safeParse({ ok: true, data: [] }).success).toBe(true);
  });

  it("surface が不正な値なら拒否する", () => {
    const output = {
      ok: true,
      data: [
        {
          id: RACE_ID,
          raceDate: "2026-08-01",
          track: "東京",
          distance: 2400,
          surface: "grass",
          createdAt: "2026-08-01T00:00:00.000Z",
          updatedAt: "2026-08-01T00:00:00.000Z",
        },
      ],
    };

    expect(listRacesOutputSchema.safeParse(output).success).toBe(false);
  });
});

describe("getRaceEntriesOutputSchema", () => {
  it("成功（出走馬一覧）を受け付ける", () => {
    const output = {
      ok: true,
      data: [
        {
          id: "0198c9a0-0000-7000-8000-000000000002",
          horseNumber: 1,
          horse: {
            id: "0198c9a0-0000-7000-8000-000000000003",
            name: "テストホース",
            sex: "male",
            birthDate: "2022-03-01",
          },
          jockey: {
            id: "0198c9a0-0000-7000-8000-000000000004",
            name: "テスト騎手",
          },
        },
      ],
    };

    expect(getRaceEntriesOutputSchema.safeParse(output).success).toBe(true);
  });

  it("失敗（NOT_FOUND）を受け付ける", () => {
    const output = {
      ok: false,
      code: "NOT_FOUND",
      message: `Race not found: ${RACE_ID}`,
    };

    expect(getRaceEntriesOutputSchema.safeParse(output).success).toBe(true);
  });

  it("未定義のエラーコードを拒否する", () => {
    const output = {
      ok: false,
      code: "UNKNOWN_CODE",
      message: "something",
    };

    expect(getRaceEntriesOutputSchema.safeParse(output).success).toBe(false);
  });

  it("ok: false で message 欠落を拒否する", () => {
    expect(getRaceEntriesOutputSchema.safeParse({ ok: false, code: "NOT_FOUND" }).success).toBe(
      false,
    );
  });
});
