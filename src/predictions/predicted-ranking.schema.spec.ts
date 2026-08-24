import { createPredictedRankingSchema } from "./predicted-ranking.schema";

describe("createPredictedRankingSchema", () => {
  const validHorseNumbers = [1, 2, 3, 4, 5];

  it("全馬分の順列を正常に検証する", () => {
    const schema = createPredictedRankingSchema(validHorseNumbers);

    const result = schema.safeParse({ predictedRanking: [5, 2, 1, 4, 3] });

    expect(result.success).toBe(true);
  });

  it("要素数が出走馬数と一致しない場合は失敗する", () => {
    const schema = createPredictedRankingSchema(validHorseNumbers);

    const result = schema.safeParse({ predictedRanking: [5, 2, 1, 4] });

    expect(result.success).toBe(false);
  });

  it("horseNumber が重複している場合は失敗する", () => {
    const schema = createPredictedRankingSchema(validHorseNumbers);

    const result = schema.safeParse({ predictedRanking: [5, 2, 1, 4, 4] });

    expect(result.success).toBe(false);
  });

  it("対象レースに存在しない horseNumber を含む場合は失敗する", () => {
    const schema = createPredictedRankingSchema(validHorseNumbers);

    const result = schema.safeParse({ predictedRanking: [5, 2, 1, 4, 99] });

    expect(result.success).toBe(false);
  });

  it("整数でない horseNumber を含む場合は失敗する", () => {
    const schema = createPredictedRankingSchema(validHorseNumbers);

    const result = schema.safeParse({ predictedRanking: [5, 2, 1, 4, 3.5] });

    expect(result.success).toBe(false);
  });

  it("未知のキーを含む場合は失敗する（strictObject）", () => {
    const schema = createPredictedRankingSchema(validHorseNumbers);

    const result = schema.safeParse({ predictedRanking: [5, 2, 1, 4, 3], extra: "unexpected" });

    expect(result.success).toBe(false);
  });
});
