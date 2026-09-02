# prompt-design.md

Phase 2 Step 2.2 と Phase 3 Step 3.2 の成果物。**順位予想 + 買い目提案 + 理由生成 Prompt の入出力契約**を定義する。

## 位置づけ（重要な前提）

この Prompt の目的は、Structured Output のパイプラインを壊さずに動かすこと。予想精度の最適化（シミュレーション、勝率推定、還元率の実計算）は対象外とする。

- 入力は現状の Tool 契約（`docs/tools.md`）のみを使う
- LLM は入力にない勝率・複勝率などの数値を捏造しない
- API 側で Zod 検証に通らない出力は失敗として扱う

## 方針

- LLM はデータの再生成をしない（馬名・騎手名などの自由生成をしない）
- UUID は Prompt に含めない（Application 層で結合に必要な ID は保持済み）
- レスポンスは予想順位だけでなく、上位理由と買い目提案を含む
- 買い目は Human in the Loop を優先し、0 件を許容する

## 入力契約

`RacesService.getRaceEntries` の結果（`get_race_entries` と同一）と、対象レース情報（`list_races` と同一）を使う。

| 項目      | 型            | 説明                   |
| --------- | ------------- | ---------------------- |
| `race`    | `Race`        | 対象レース 1 件        |
| `entries` | `RaceEntry[]` | 出走馬一覧（馬番昇順） |

```jsonc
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
  ],
}
```

含めないもの: UUID、着順実績、斤量・馬体重・オッズ、過去成績

## 出力契約（Structured Output）

```jsonc
{
  "predictedRanking": [5, 2, 11, 1, 8],
  "rankingReasons": [
    { "horseNumber": 5, "reason": "..." },
    { "horseNumber": 2, "reason": "..." },
    { "horseNumber": 11, "reason": "..." },
  ],
  "buyRecommendations": [
    { "betType": "win", "horseNumbers": [5], "reason": "..." },
    { "betType": "wide", "horseNumbers": [5, 2], "reason": "..." },
  ],
}
```

### ルール

- `predictedRanking`
  - 要素数は `entries.length` と一致
  - 重複なし
  - すべて入力に存在する `horseNumber`
- `rankingReasons`
  - 要素数は `min(3, entries.length)`
  - `predictedRanking` 上位馬と同じ `horseNumber` を使う
  - 重複なし
- `buyRecommendations`
  - 件数は 0〜3
  - `betType` は `"win" | "show" | "wide"`
  - `horseNumbers` は win/show が1頭、wide が異なる2頭
  - 同じ `betType` を複数件提案してよい
  - `show`（複勝）は `predictedRanking` 上の対込順位内（7頭以下は2位以内、8頭以上は3位以内）から選ぶ
- `reason`
  - 入力データの事実に基づく短文
  - 勝率・複勝率など入力にない数値を使わない

## Application 層での結合（Step 3.4 で実装）

- `predictedRanking` を `entries` と結合して `predictions[]` を作る
- `rankingReasons` は `horseNumber` キーで `predictions[]` へマージする（上位3頭のみ `reason` を持つ）
- API レスポンスは `{ predictions, buyRecommendations }` のトップレベルオブジェクトへ拡張する

## スコープ外

- 還元率の実計算
- オッズ取得の実装
- シミュレーションや評価関数による予想ロジックの高度化
