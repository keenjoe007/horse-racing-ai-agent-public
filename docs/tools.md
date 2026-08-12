# tools.md

Phase 1 Step 1.4 / 1.5 の成果物。**Race Agent（Phase 2 以降の LLM）が呼び出せる Tool 契約と実行 API**を定義する。
LLM との接続は Phase 2 で行う。

実装の実体:

- 契約・型: `src/tools/tool-result.ts`, `src/tools/race-tools.schema.ts`（Zod）
- 実行 API: `src/tools/tools.controller.ts`, `src/tools/tools.service.ts`
- seed: `src/database/seed.ts`（`pnpm db:seed`）

## 方針

- Tool は **LLM が呼べる関数の契約**。名前・説明・入力・出力・失敗の5点を先に固定する
- Tool は REST API と同じ **Application 層の UseCase（`RacesService`）** を呼ぶ。ロジックを重複させない
- 入出力は **Zod スキーマ** で定義・検証する（LLM Provider へ渡す JSON Schema は Zod から変換する）
- 失敗は HTTP ステータスではなく **結果オブジェクト**で表現する（LLM が結果を読んで会話に反映できるようにするため）

## Tool 一覧（Phase 1）

| Tool 名（LLM 向け） | 実装（UseCase）               | 用途                                           |
| ------------------- | ----------------------------- | ---------------------------------------------- |
| `list_races`        | `RacesService.listRaces`      | レース一覧の取得。対象レースの特定・確認に使う |
| `get_race_entries`  | `RacesService.getRaceEntries` | 指定レースの出走馬一覧（馬番・馬・騎手）の取得 |

命名規約: LLM 向け Tool 名は `snake_case`、TypeScript 実装は `camelCase`。

## 結果オブジェクト（共通）

すべての Tool は次のいずれかを返す。

```ts
// 成功
{ ok: true, data: <Tool ごとのデータ> }

// 失敗
{ ok: false, code: <エラーコード>, message: <人間・LLM が読める説明> }
```

### エラーコード

| code             | 意味                         | 例                           |
| ---------------- | ---------------------------- | ---------------------------- |
| `INVALID_INPUT`  | 入力がスキーマ検証を通らない | `raceId` が UUID でない      |
| `NOT_FOUND`      | 対象リソースが存在しない     | 指定 `raceId` のレースがない |
| `INTERNAL_ERROR` | DB 障害など想定外の失敗      | DB 接続断                    |

## 契約詳細

### list_races

- **説明（LLM 向け）:** 登録されているレースの一覧を取得する。どのレースについて話しているか特定できないとき、利用可能なレースを確認したいときに使う
- **入力:** なし（空オブジェクト。未知のキーは拒否）
- **成功:** `data` = レースの配列。**0 件でも成功**（`{ ok: true, data: [] }`）
- **失敗:** `INTERNAL_ERROR` のみ想定

```jsonc
// 成功例
{
  "ok": true,
  "data": [
    {
      "id": "0198c9a0-…",
      "raceDate": "2026-08-01", // ISO 8601 (date)
      "track": "東京",
      "distance": 2400,
      "surface": "turf", // "turf" | "dirt"
      "createdAt": "2026-08-01T00:00:00.000Z",
      "updatedAt": "2026-08-01T00:00:00.000Z",
    },
  ],
}
```

### get_race_entries

- **説明（LLM 向け）:** 指定したレースの出走馬一覧（馬番・馬・騎手）を取得する
- **入力:** `raceId`（UUID・必須。未知のキーは拒否）
- **成功:** `data` = 出走エントリの配列（馬番昇順）
- **注記:** DB には着順（`rank`）を保持するが、Tool 出力には含めない（予想時のリーク防止）
- **失敗:** `INVALID_INPUT`（UUID でない等）/ `NOT_FOUND`（レースが存在しない）/ `INTERNAL_ERROR`

```jsonc
// 成功例
{
  "ok": true,
  "data": [
    {
      "id": "0198c9a0-…",
      "horseNumber": 1,
      "horse": {
        "id": "0198c9a0-…",
        "name": "テストホース",
        "sex": "male", // "male" | "female" | "gelding"
        "birthYear": 2022,
      },
      "jockey": { "id": "0198c9a0-…", "name": "テスト騎手" },
    },
  ],
}
```

```jsonc
// 失敗例
{ "ok": false, "code": "NOT_FOUND", "message": "Race not found: 0198c9a0-…" }
```

## データ形状の決定

- 成功時のデータ形状は **REST API（`race.types.ts`）と同一**とする。Tool 専用に項目を削らない（Step 1.4 の決定。ズレの管理コストを避ける）
- Tool 出力は **JSON 化された形**を契約とする。日時は ISO 8601 文字列（REST のレスポンスと同じシリアライズ結果）

## 失敗時の設計判断

- 例外を投げるのではなく `{ ok: false, ... }` を返す。理由: Tool の結果はそのまま LLM に渡され、「レースが見つからなかった」という事実を LLM が会話に反映できる必要があるため
- `list_races` の 0 件は失敗ではなく成功（空配列）。「レースが登録されていない」は正常な状態
- 入力検証（`INVALID_INPUT`）は UseCase 実行**前**に Zod で行う

## Tool 実行 API（Step 1.5）

- **エンドポイント:** `POST /tools/execute`
- **入力:** `{ name: "list_races" | "get_race_entries", input?: unknown }`
- **実行方針:** `name` ごとに入力スキーマ検証 → 同じ UseCase（`RacesService`）を呼び出し → 結果オブジェクトで返却
- **HTTP 方針:** Tool 失敗は HTTP エラーではなく、`{ ok: false, code, message }` を HTTP 200 で返す（Tool の戻り値として扱うため）

### seed データ（Step 1.5）

- コマンド: `pnpm db:seed`
- 目的: Tool 実行 API の手動確認用に、最小の 1 レース + 3 頭 + 3 騎手 + 3 エントリを投入する
- 特徴: 同じコマンドを再実行しても壊れない（`onConflictDoNothing`）

## スコープ外（このドキュメントで扱わないもの）

- LLM Provider との接続、Tool 選択の判断 — Phase 2
- 買い目・理由生成に必要な追加 Tool — Phase 3 以降で拡張
