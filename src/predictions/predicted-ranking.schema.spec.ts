import { createPredictedRankingSchema } from "./predicted-ranking.schema";

const FIVE_HORSES = [1, 2, 3, 4, 5] as const;
const EIGHT_HORSES = [1, 2, 3, 4, 5, 6, 7, 8] as const;
const TWO_HORSES = [1, 2] as const;

function rankingReasonsFor(ranking: readonly number[]) {
  return ranking.slice(0, Math.min(3, ranking.length)).map((horseNumber) => ({
    horseNumber,
    reason: "上がりが速い",
  }));
}

function validOutput(ranking: readonly number[], buyRecommendations: unknown[] = []) {
  return {
    predictedRanking: [...ranking],
    rankingReasons: rankingReasonsFor(ranking),
    buyRecommendations,
  };
}

describe("createPredictedRankingSchema", () => {
  const schema = createPredictedRankingSchema(FIVE_HORSES);

  it("全馬分の順列と空の買い目を正常に検証する", () => {
    const result = schema.safeParse(validOutput([5, 2, 1, 4, 3]));

    expect(result.success).toBe(true);
  });

  it("要素数が出走馬数と一致しない場合は失敗する", () => {
    const result = schema.safeParse(validOutput([5, 2, 1, 4]));

    expect(result.success).toBe(false);
  });

  it("horseNumber が重複している場合は失敗する", () => {
    const result = schema.safeParse(validOutput([5, 2, 1, 4, 4]));

    expect(result.success).toBe(false);
  });

  it("対象レースに存在しない horseNumber を含む場合は失敗する", () => {
    const result = schema.safeParse(validOutput([5, 2, 1, 4, 99]));

    expect(result.success).toBe(false);
  });

  it("整数でない horseNumber を含む場合は失敗する", () => {
    const result = schema.safeParse(validOutput([5, 2, 1, 4, 3.5]));

    expect(result.success).toBe(false);
  });

  it("未知のキーを含む場合は失敗する（strictObject）", () => {
    const result = schema.safeParse({
      ...validOutput([5, 2, 1, 4, 3]),
      extra: "unexpected",
    });

    expect(result.success).toBe(false);
  });

  it("買い目 0 件を許容する", () => {
    const result = schema.safeParse(validOutput([5, 2, 1, 4, 3], []));

    expect(result.success).toBe(true);
  });

  it("同じ betType を含む 3 件の買い目を許容する", () => {
    const result = schema.safeParse(
      validOutput(
        [5, 2, 1, 4, 3],
        [
          { betType: "wide", horseNumbers: [5, 2], reason: "上位2頭の組み合わせ" },
          { betType: "wide", horseNumbers: [5, 1], reason: "1着と3着の組み合わせ" },
          { betType: "win", horseNumbers: [5], reason: "1着予想を単勝で狙う" },
        ],
      ),
    );

    expect(result.success).toBe(true);
  });

  it("買い目が 4 件の場合は失敗する", () => {
    const result = schema.safeParse(
      validOutput(
        [5, 2, 1, 4, 3],
        [
          { betType: "win", horseNumbers: [5], reason: "1" },
          { betType: "show", horseNumbers: [5], reason: "2" },
          { betType: "wide", horseNumbers: [5, 2], reason: "3" },
          { betType: "win", horseNumbers: [2], reason: "4" },
        ],
      ),
    );

    expect(result.success).toBe(false);
  });

  it("単勝の頭数が 1 頭でない場合は失敗する", () => {
    const result = schema.safeParse(
      validOutput([5, 2, 1, 4, 3], [{ betType: "win", horseNumbers: [5, 2], reason: "単勝に2頭" }]),
    );

    expect(result.success).toBe(false);
  });

  it("ワイドの頭数が 2 頭でない場合は失敗する", () => {
    const result = schema.safeParse(
      validOutput([5, 2, 1, 4, 3], [{ betType: "wide", horseNumbers: [5], reason: "ワイドに1頭" }]),
    );

    expect(result.success).toBe(false);
  });

  it("ワイドの2頭が同一馬番の場合は失敗する", () => {
    const result = schema.safeParse(
      validOutput([5, 2, 1, 4, 3], [{ betType: "wide", horseNumbers: [5, 5], reason: "同じ馬" }]),
    );

    expect(result.success).toBe(false);
  });

  it("買い目に存在しない horseNumber が含まれる場合は失敗する", () => {
    const result = schema.safeParse(
      validOutput([5, 2, 1, 4, 3], [{ betType: "win", horseNumbers: [99], reason: "未出走" }]),
    );

    expect(result.success).toBe(false);
  });

  it("5頭立てで複勝が対込順位（2着以内）に入る馬なら成功する", () => {
    const result = schema.safeParse(
      validOutput([5, 2, 1, 4, 3], [{ betType: "show", horseNumbers: [2], reason: "2着予想" }]),
    );

    expect(result.success).toBe(true);
  });

  it("5頭立てで複勝が3着予想の馬なら失敗する", () => {
    const result = schema.safeParse(
      validOutput(
        [5, 2, 1, 4, 3],
        [{ betType: "show", horseNumbers: [1], reason: "3着予想に複勝" }],
      ),
    );

    expect(result.success).toBe(false);
  });

  it("8頭立てで複勝が3着以内なら成功する", () => {
    const eightHorseSchema = createPredictedRankingSchema(EIGHT_HORSES);
    const ranking = [8, 7, 6, 5, 4, 3, 2, 1];

    const result = eightHorseSchema.safeParse(
      validOutput(ranking, [{ betType: "show", horseNumbers: [6], reason: "3着予想に複勝" }]),
    );

    expect(result.success).toBe(true);
  });

  it("8頭立てで複勝が4着予想の馬なら失敗する", () => {
    const eightHorseSchema = createPredictedRankingSchema(EIGHT_HORSES);
    const ranking = [8, 7, 6, 5, 4, 3, 2, 1];

    const result = eightHorseSchema.safeParse(
      validOutput(ranking, [{ betType: "show", horseNumbers: [5], reason: "4着予想に複勝" }]),
    );

    expect(result.success).toBe(false);
  });

  it("rankingReasons が predictedRanking の上位馬と一致しない場合は失敗する", () => {
    const ranking = [5, 2, 1, 4, 3];
    const result = schema.safeParse({
      predictedRanking: ranking,
      rankingReasons: [
        { horseNumber: 5, reason: "1着" },
        { horseNumber: 2, reason: "2着" },
        { horseNumber: 4, reason: "4着の理由" },
      ],
      buyRecommendations: [],
    });

    expect(result.success).toBe(false);
  });

  it("rankingReasons が同じ馬番集合でも順序が違う場合は失敗する", () => {
    const ranking = [5, 2, 1, 4, 3];
    const result = schema.safeParse({
      predictedRanking: ranking,
      rankingReasons: [
        { horseNumber: 2, reason: "2着の理由" },
        { horseNumber: 5, reason: "1着の理由" },
        { horseNumber: 1, reason: "3着の理由" },
      ],
      buyRecommendations: [],
    });

    expect(result.success).toBe(false);
  });

  it("2頭立てでは rankingReasons は 2 件になる", () => {
    const twoHorseSchema = createPredictedRankingSchema(TWO_HORSES);
    const ranking = [2, 1];

    const result = twoHorseSchema.safeParse(validOutput(ranking));

    expect(result.success).toBe(true);
  });
});
