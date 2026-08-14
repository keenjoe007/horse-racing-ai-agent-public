import { z } from "zod";

// prompt-design.md の出力契約: 出走馬全員の horseNumber を、予想順位順（1着→最下位）に列挙した配列。
// 検証対象のレースに実在する horseNumber 集合は実行時にしか分からないため、
// 固定スキーマではなく「対象レースの horseNumber 一覧」を受け取るファクトリ関数にする。
export function createPredictedRankingSchema(validHorseNumbers: readonly number[]) {
  const validSet = new Set(validHorseNumbers);

  return z.strictObject({
    predictedRanking: z
      .array(z.number().int().positive())
      .refine((ranking) => ranking.length === validHorseNumbers.length, {
        message: `predictedRanking の要素数が出走馬数（${validHorseNumbers.length}）と一致しません`,
      })
      .refine((ranking) => new Set(ranking).size === ranking.length, {
        message: "predictedRanking に重複した horseNumber が含まれています",
      })
      .refine((ranking) => ranking.every((horseNumber) => validSet.has(horseNumber)), {
        message: "predictedRanking に対象レースに存在しない horseNumber が含まれています",
      }),
  });
}

export type PredictedRanking = z.infer<ReturnType<typeof createPredictedRankingSchema>>;
