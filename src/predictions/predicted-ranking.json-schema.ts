export const predictedRankingSchemaName = "predicted_ranking";

export const predictedRankingJsonSchema: Record<string, unknown> = {
  type: "object",
  properties: {
    predictedRanking: {
      type: "array",
      items: { type: "integer" },
    },
    rankingReasons: {
      type: "array",
      items: {
        type: "object",
        properties: {
          horseNumber: { type: "integer" },
          reason: { type: "string" },
        },
        required: ["horseNumber", "reason"],
        additionalProperties: false,
      },
    },
    buyRecommendations: {
      type: "array",
      items: {
        type: "object",
        properties: {
          betType: { type: "string", enum: ["win", "show", "wide"] },
          horseNumbers: {
            type: "array",
            items: { type: "integer" },
          },
          reason: { type: "string" },
        },
        required: ["betType", "horseNumbers", "reason"],
        additionalProperties: false,
      },
    },
  },
  required: ["predictedRanking", "rankingReasons", "buyRecommendations"],
  additionalProperties: false,
};
