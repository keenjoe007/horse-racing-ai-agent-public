export const predictedRankingSchemaName = "predicted_ranking";

export const predictedRankingJsonSchema: Record<string, unknown> = {
  type: "object",
  properties: {
    predictedRanking: {
      type: "array",
      items: { type: "integer" },
    },
  },
  required: ["predictedRanking"],
  additionalProperties: false,
};
