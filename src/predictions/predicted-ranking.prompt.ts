import type { Race, RaceEntry } from "@src/races/race.types";

export type BuildPredictedRankingPromptInput = {
  race: Race;
  entries: RaceEntry[];
};

export function buildPredictedRankingPrompt(input: BuildPredictedRankingPromptInput): string {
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
    `- predictedRanking の要素数は ${entries.length} 件にする`,
    "- predictedRanking に重複を含めない",
    "",
    "入力データ(JSON):",
    JSON.stringify({ race, entries }, null, 2),
  ].join("\n");
}
