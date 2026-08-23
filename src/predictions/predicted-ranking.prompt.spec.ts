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

  it("UUID を Prompt に含めない", () => {
    const prompt = buildPredictedRankingPrompt({ race: RACE, entries: ENTRIES });

    expect(prompt).not.toContain(RACE.id);
    expect(prompt).not.toContain(ENTRIES[0].id);
    expect(prompt).not.toContain(ENTRIES[0].horse.id);
    expect(prompt).not.toContain(ENTRIES[0].jockey.id);
  });
});
