import { z } from "zod";
import { toolFailureSchema, toolSuccessSchema } from "./tool-result";

// --- 入力契約 ---

export const listRacesInputSchema = z.strictObject({});

export const getRaceEntriesInputSchema = z.strictObject({
  raceId: z.uuid(),
});

export type ListRacesInput = z.infer<typeof listRacesInputSchema>;
export type GetRaceEntriesInput = z.infer<typeof getRaceEntriesInputSchema>;

// --- 出力契約 ---
// Tool 出力は JSON 化された形を契約とする（日時は ISO 8601 文字列）。
// データ形状は REST（race.types.ts）と同一。Tool 専用に削らない（Step 1.4 の決定）。

export const raceSchema = z.strictObject({
  id: z.uuid(),
  raceDate: z.iso.date(),
  track: z.string().min(1),
  distance: z.number().int().positive(),
  surface: z.enum(["turf", "dirt"]),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const raceEntrySchema = z.strictObject({
  id: z.uuid(),
  horseNumber: z.number().int().positive(),
  horse: z.strictObject({
    id: z.uuid(),
    name: z.string().min(1),
    sex: z.enum(["male", "female", "gelding"]),
    birthYear: z.number().int().positive(),
  }),
  jockey: z.strictObject({
    id: z.uuid(),
    name: z.string().min(1),
  }),
});

export const listRacesOutputSchema = z.union([
  toolSuccessSchema(z.array(raceSchema)),
  toolFailureSchema,
]);

export const getRaceEntriesOutputSchema = z.union([
  toolSuccessSchema(z.array(raceEntrySchema)),
  toolFailureSchema,
]);

// race.types.ts の Race / RaceEntry（Date 型を含む）と区別するため Tool プレフィックスを付ける
export type ToolRace = z.infer<typeof raceSchema>;
export type ToolRaceEntry = z.infer<typeof raceEntrySchema>;
export type ListRacesOutput = z.infer<typeof listRacesOutputSchema>;
export type GetRaceEntriesOutput = z.infer<typeof getRaceEntriesOutputSchema>;

// --- Tool 定義（LLM に渡す名前・説明。実行 API は Step 1.5）---

export const raceToolDefinitions = {
  list_races: {
    name: "list_races",
    description:
      "登録されているレースの一覧を取得する。ユーザーがどのレースについて話しているか特定できないとき、または利用可能なレースを確認したいときに使う。",
    inputSchema: listRacesInputSchema,
    outputSchema: listRacesOutputSchema,
  },
  get_race_entries: {
    name: "get_race_entries",
    description:
      "指定したレース（raceId: UUID）の出走馬一覧（馬番・馬・騎手）を取得する。特定のレースの出走情報について答えるときに使う。",
    inputSchema: getRaceEntriesInputSchema,
    outputSchema: getRaceEntriesOutputSchema,
  },
} as const;

export type RaceToolName = keyof typeof raceToolDefinitions;

// --- Tool 実行 API（Step 1.5） ---

export const raceToolNameSchema = z.enum(["list_races", "get_race_entries"]);

export const executeRaceToolRequestSchema = z.strictObject({
  name: raceToolNameSchema,
  input: z.unknown().optional(),
});

export type ExecuteRaceToolRequest = z.infer<typeof executeRaceToolRequestSchema>;
