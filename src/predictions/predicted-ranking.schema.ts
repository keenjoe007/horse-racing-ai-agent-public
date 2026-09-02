import { z } from "zod";

const horseNumberSchema = z.number().int().positive();

const rankingReasonSchema = z.strictObject({
  horseNumber: horseNumberSchema,
  reason: z.string().min(1),
});

const winRecommendationSchema = z.strictObject({
  betType: z.literal("win"),
  horseNumbers: z.tuple([horseNumberSchema]),
  reason: z.string().min(1),
});

const showRecommendationSchema = z.strictObject({
  betType: z.literal("show"),
  horseNumbers: z.tuple([horseNumberSchema]),
  reason: z.string().min(1),
});

const wideRecommendationSchema = z.strictObject({
  betType: z.literal("wide"),
  horseNumbers: z
    .tuple([horseNumberSchema, horseNumberSchema])
    .refine(([first, second]) => first !== second, {
      message: "ワイドの horseNumbers は異なる2頭である必要があります",
    }),
  reason: z.string().min(1),
});

export const buyRecommendationSchema = z.discriminatedUnion("betType", [
  winRecommendationSchema,
  showRecommendationSchema,
  wideRecommendationSchema,
]);

export type BuyRecommendation = z.infer<typeof buyRecommendationSchema>;
export type RankingReason = z.infer<typeof rankingReasonSchema>;

export function showFinishThreshold(fieldSize: number): number {
  return fieldSize <= 7 ? 2 : 3;
}

export function rankingReasonCount(fieldSize: number): number {
  return Math.min(3, fieldSize);
}

function sameHorseNumberSet(left: readonly number[], right: readonly number[]): boolean {
  if (left.length !== right.length) {
    return false;
  }
  const rightSet = new Set(right);
  return left.every((horseNumber) => rightSet.has(horseNumber));
}

// prompt-design.md の出力契約: 出走馬全員の horseNumber を、予想順位順（1着→最下位）に列挙した配列。
// 検証対象のレースに実在する horseNumber 集合は実行時にしか分からないため、
// 固定スキーマではなく「対象レースの horseNumber 一覧」を受け取るファクトリ関数にする。
export function createPredictedRankingSchema(validHorseNumbers: readonly number[]) {
  const validSet = new Set(validHorseNumbers);
  const reasonCount = rankingReasonCount(validHorseNumbers.length);

  return z
    .strictObject({
      predictedRanking: z
        .array(horseNumberSchema)
        .refine((ranking) => ranking.length === validHorseNumbers.length, {
          message: `predictedRanking の要素数が出走馬数（${validHorseNumbers.length}）と一致しません`,
        })
        .refine((ranking) => new Set(ranking).size === ranking.length, {
          message: "predictedRanking に重複した horseNumber が含まれています",
        })
        .refine((ranking) => ranking.every((horseNumber) => validSet.has(horseNumber)), {
          message: "predictedRanking に対象レースに存在しない horseNumber が含まれています",
        }),
      rankingReasons: z.array(rankingReasonSchema),
      buyRecommendations: z.array(buyRecommendationSchema).max(3, {
        message: "buyRecommendations は 0〜3 件である必要があります",
      }),
    })
    .refine(
      (output) =>
        output.buyRecommendations.every((recommendation) =>
          recommendation.horseNumbers.every((horseNumber) => validSet.has(horseNumber)),
        ),
      {
        message: "buyRecommendations に対象レースに存在しない horseNumber が含まれています",
      },
    )
    .refine((output) => output.rankingReasons.length === reasonCount, {
      message: `rankingReasons の要素数は上位 ${reasonCount} 頭分である必要があります`,
    })
    .refine(
      (output) => {
        const horseNumbers = output.rankingReasons.map((item) => item.horseNumber);
        return new Set(horseNumbers).size === horseNumbers.length;
      },
      {
        message: "rankingReasons に重複した horseNumber が含まれています",
      },
    )
    .refine(
      (output) =>
        sameHorseNumberSet(
          output.rankingReasons.map((item) => item.horseNumber),
          output.predictedRanking.slice(0, reasonCount),
        ),
      {
        message:
          "rankingReasons の horseNumber は predictedRanking の上位馬と一致する必要があります",
      },
    )
    .refine(
      (output) => {
        const threshold = showFinishThreshold(output.predictedRanking.length);
        return output.buyRecommendations.every((recommendation) => {
          if (recommendation.betType !== "show") {
            return true;
          }
          const rank = output.predictedRanking.indexOf(recommendation.horseNumbers[0]) + 1;
          return rank > 0 && rank <= threshold;
        });
      },
      {
        message:
          "複勝の推奨馬は predictedRanking 上の対込順位（7頭以下は2着以内、8頭以上は3着以内）に入っている必要があります",
      },
    );
}

export type PredictedRanking = z.infer<ReturnType<typeof createPredictedRankingSchema>>;
