# prompt-design.md

Phase 2 Step 2.2 の成果物。**順位予想 Prompt の入出力契約**を定義する。スキーマの実装（Zod 検証）は Step 2.3、Tool 結果 → 順位予想 JSON を返す推論 API の実装は Step 2.4 で行う。

## 位置づけ（重要な前提）

この Prompt は **Structured Output のパイプライン（Tool 結果 → LLM → 構造化 JSON）が壊れずに動くことの確認**を主目的とする。的中率などの予想精度そのものは Phase 2 の目標にしない。

- 入力に渡せる情報は現状の Tool 契約（`docs/tools.md`）のまま。斤量・馬体重・オッズ等は未対応（`docs/decisions.md` ADR-0020 参照）
- 「何頭を予想に使うか」「信頼度スコアを持たせるか」は評価軸（Phase 7）が無いと根拠を持って決められないため、今は決定を先送りできる形（全馬順位・スコアなし）にする
- 予想の精度改善は Tool/API 拡張、Phase 5（RAG）、Phase 7（Evaluation）に委ねる

## 方針

- LLM は **Tool 結果として受け取ったデータをそのまま使って順位を判断するだけ**とし、データを再生成させない（馬名・騎手名等の出力は求めない）
- 出力は **馬番号（`horseNumber`）の配列のみ**とする。馬情報との結合は Application 層の責務とし、Prompt/LLM の責務にしない
- 自由記述の理由・根拠は含めない（Phase 3 の理由生成 Prompt に譲る。ADR は Step 2.2 の Discuss で確認済み）

## 入力契約

`RacesService.getRaceEntries` の結果（`docs/tools.md` の `get_race_entries` と同一データ）と、対象レースの情報（`docs/tools.md` の `list_races` と同一データ）を元に Prompt を組み立てる。
ただし Prompt にそのまま全フィールドを渡すのではなく、**推論に不要な UUID は省く**（Application 層での結合に必要な UUID はメモリ上の `entries` が保持しているため、LLM 入力に載せる必要はない）。

| 項目      | 型            | 説明                                    |
| --------- | ------------- | --------------------------------------- |
| `race`    | `Race`        | 対象レース 1 件（`race.types.ts`）      |
| `entries` | `RaceEntry[]` | 出走馬一覧（馬番昇順、`race.types.ts`） |

```jsonc
// Prompt に渡す入力データの例
{
  "race": {
    "raceDate": "2026-08-01",
    "track": "東京",
    "distance": 2400,
    "surface": "turf",
  },
  "entries": [
    {
      "horseNumber": 1,
      "horse": { "name": "テストホース", "sex": "male", "birthYear": 2022 },
      "jockey": { "name": "テスト騎手" },
    },
    // ...出走馬数分
  ],
}
```

- 含めないもの: UUID（`race.id` / `entry.id` / `horse.id` / `jockey.id`）、着順（`rank`）、斤量・馬体重・オッズ（未対応）、過去成績（未対応）

## 出力契約

```jsonc
// LLM の Structured Output
{
  "predictedRanking": [5, 2, 11, 1, 8 /* ...entries.length 件、horseNumber を予想順位順に列挙 */],
}
```

| 項目               | 型         | 説明                                                              |
| ------------------ | ---------- | ----------------------------------------------------------------- |
| `predictedRanking` | `number[]` | 出走馬全員の `horseNumber` を、予想 1 着 → 最下位の順に並べた配列 |

- 要素数は必ず入力の `entries.length` と一致する（全馬分。一部だけの予想は許容しない）
- 各要素は入力に存在する `horseNumber` のいずれかで、重複を含まない（順列であること）
- 信頼度スコア・根拠文言は含めない

### Application 層での結合（Step 2.4 で実装）

推論 API の最終レスポンスは、`predictedRanking` の各 `horseNumber` を入力の `entries` と結合して構成する。

```jsonc
// API 最終レスポンスの例（イメージ。Step 2.4 で確定）
[
  { "rank": 1, "entry": { "horseNumber": 5, "horse": { "name": "…" }, "jockey": { "name": "…" } } },
  { "rank": 2, "entry": { "horseNumber": 2 /* ... */ } },
  // ...
]
```

## スコープ外（このドキュメントで扱わないもの）

- Zod によるスキーマ検証の実装 — Step 2.3
- 推論 API の実装（エンドポイント、Application 層の結合処理） — Step 2.4
- 買い目提案・理由生成 Prompt — Phase 3
- 斤量・馬体重・オッズを入力に含めること、シミュレーション/評価関数による予想ロジックの高度化 — `docs/decisions.md` ADR-0020（Phase 7 以降に保留）
