import type { Race, RaceEntry } from "@src/races/race.types";
import { buildPredictedRankingPrompt } from "./predicted-ranking.prompt";

const RACE: Race = {
  id: "0198c9a0-0000-7000-8000-000000000001",
  raceDate: "2026-08-01",
  track: "東京",
  distance: 2400,
  surface: "turf",
  createdAt: new Date("2026-08-01T00:00:00.000Z"),
  updatedAt: new Date("2026-08-01T00:00:00.000Z"),
};

const ENTRIES: RaceEntry[] = [
  {
    id: "0198c9a0-0000-7000-8000-000000000031",
    horseNumber: 1,
    horse: {
      id: "0198c9a0-0000-7000-8000-000000000011",
      name: "スピードスター",
      sex: "male",
      birthYear: 2022,
    },
    jockey: {
      id: "0198c9a0-0000-7000-8000-000000000021",
      name: "田中 太郎",
    },
  },
  {
    id: "0198c9a0-0000-7000-8000-000000000032",
    horseNumber: 2,
    horse: {
      id: "0198c9a0-0000-7000-8000-000000000012",
      name: "グリーンライト",
      sex: "female",
      birthYear: 2022,
    },
    jockey: {
      id: "0198c9a0-0000-7000-8000-000000000022",
      name: "鈴木 花子",
    },
  },
];

describe("buildPredictedRankingPrompt", () => {
  it("必要なレース情報・出走情報を Prompt に含める", () => {
    const prompt = buildPredictedRankingPrompt({ race: RACE, entries: ENTRIES });

    expect(prompt).toContain('"raceDate": "2026-08-01"');
    expect(prompt).toContain('"track": "東京"');
    expect(prompt).toContain('"distance": 2400');
    expect(prompt).toContain('"surface": "turf"');
    expect(prompt).toContain('"horseNumber": 1');
    expect(prompt).toContain('"name": "スピードスター"');
    expect(prompt).toContain('"name": "田中 太郎"');
    expect(prompt).toContain('"horseNumber": 2');
  });

  it("Phase 3 の出力契約（rankingReasons / buyRecommendations）を Prompt に含める", () => {
    const prompt = buildPredictedRankingPrompt({ race: RACE, entries: ENTRIES });

    expect(prompt).toContain("rankingReasons");
    expect(prompt).toContain("buyRecommendations");
    expect(prompt).toContain('"win" | "show" | "wide"');
    expect(prompt).toContain("同じ betType を複数件提案してよい");
    expect(prompt).toContain("predictedRanking の 2 位以内から選ぶ");
    expect(prompt).toContain("勝率・複勝率など、入力データに無い数値を作って説明しない");
  });

  it("8頭立て以上では複勝の閾値を3着以内で指示する", () => {
    const entries = Array.from({ length: 8 }, (_, index) => ({
      id: `entry-${index + 1}`,
      horseNumber: index + 1,
      horse: {
        id: `horse-${index + 1}`,
        name: `馬${index + 1}`,
        sex: "male",
        birthYear: 2022,
      },
      jockey: {
        id: `jockey-${index + 1}`,
        name: `騎手${index + 1}`,
      },
    })) satisfies RaceEntry[];
    const prompt = buildPredictedRankingPrompt({ race: RACE, entries });

    expect(prompt).toContain("predictedRanking の 3 位以内から選ぶ");
    expect(prompt).toContain("rankingReasons は上位 3 頭分");
  });

  it("UUID を Prompt に含めない", () => {
    const prompt = buildPredictedRankingPrompt({ race: RACE, entries: ENTRIES });

    expect(prompt).not.toContain(RACE.id);
    expect(prompt).not.toContain(ENTRIES[0].id);
    expect(prompt).not.toContain(ENTRIES[0].horse.id);
    expect(prompt).not.toContain(ENTRIES[0].jockey.id);
  });
});
