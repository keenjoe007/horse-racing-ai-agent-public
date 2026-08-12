import { parseArgs } from "./main";

describe("parseArgs", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-08-12T09:00:00+09:00"));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("result は --from 必須で --to 未指定時は当月を補完する", () => {
    const parsed = parseArgs(["result", "--from", "2024-01"]);
    expect(parsed).toEqual({
      mode: "result",
      options: {
        from: "2024-01",
        to: "2026-08",
      },
    });
  });

  it("result は --from なしだとエラー", () => {
    expect(() => parseArgs(["result"])).toThrow(
      "Usage: ingest result --from YYYY-MM [--to YYYY-MM]",
    );
  });
});
