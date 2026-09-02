import type { Race, RaceEntry } from "@src/races/race.types";
import { rankingReasonCount, showFinishThreshold } from "./predicted-ranking.schema";

export type BuildPredictedRankingPromptInput = {
  race: Race;
  entries: RaceEntry[];
};

export function buildPredictedRankingPrompt(input: BuildPredictedRankingPromptInput): string {
  const fieldSize = input.entries.length;
  const showThreshold = showFinishThreshold(fieldSize);
  const reasonCount = rankingReasonCount(fieldSize);
  const race = {
    raceDate: input.race.raceDate,
    track: input.race.track,
    distance: input.race.distance,
    surface: input.race.surface,
  };
  const entries = input.entries.map((entry) => ({
    horseNumber: entry.horseNumber,
    horse: {
      name: entry.horse.name,
      sex: entry.horse.sex,
      birthYear: entry.horse.birthYear,
    },
    jockey: {
      name: entry.jockey.name,
    },
  }));

  return [
    "あなたは競馬レースの順位予想を行うアシスタントです。",
    "入力データに含まれる情報だけを使い、出力は JSON 形式で返してください。",
    "出力ルール:",
    "- predictedRanking は horseNumber の配列にする",
    "- predictedRanking は 1着予想から最下位予想までの順に並べる",
    `- predictedRanking の要素数は ${fieldSize} 件にする`,
    "- predictedRanking に重複を含めない",
    `- rankingReasons は上位 ${reasonCount} 頭分の { horseNumber, reason } 配列にする`,
    "- rankingReasons の horseNumber は predictedRanking の先頭から順に一致させる",
    "- rankingReasons に重複した horseNumber を含めない",
    "- buyRecommendations は 0〜3 件の配列にする",
    '- buyRecommendations[].betType は "win" | "show" | "wide" のいずれか',
    "- win/show の horseNumbers は 1 頭、wide の horseNumbers は異なる 2 頭にする",
    "- 同じ betType を複数件提案してよい",
    `- show の推奨馬は predictedRanking の ${showThreshold} 位以内から選ぶ`,
    "- 勝率・複勝率など、入力データに無い数値を作って説明しない",
    "- reason は入力データに含まれる事実だけを使って簡潔に書く",
    "",
    "入力データ(JSON):",
    JSON.stringify({ race, entries }, null, 2),
  ].join("\n");
}
