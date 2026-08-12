# db-design.md

Phase 1 スコープ（`races` / `horses` / `jockeys` / `horse_race_entries`）を **確定** する。
predictions・RAG 系テーブルは Phase 1 では作成しない。

## 方針

- DB は PostgreSQL を採用する
- Phase 1 は **出走事実データ** のみ。予想・RAG は後 Phase
- `horses` / `jockeys` はマスタとして 1 实体 1 レコード。レースごとに増やさない
- レースと馬の多対多は **`horse_race_entries`** 中間テーブルで表現する
- **枠番**は DB に持たない。JRA ルールで `horse_number` + 出走頭数から Domain 層で算出する
- ドメインデータと RAG 文書データを論理的に分離する（RAG テーブルは Phase 5）

## Phase 1 ER

```mermaid
flowchart LR
  races[races] --> horse_race_entries[horse_race_entries]
  horses[horses] --> horse_race_entries
  jockeys[jockeys] --> horse_race_entries
```

## 共通: 監査列

Phase 1 の全テーブルに以下を付ける。

| 列           | 型            | 制約                      |
| ------------ | ------------- | ------------------------- |
| `created_at` | `timestamptz` | NOT NULL, default `now()` |
| `updated_at` | `timestamptz` | NOT NULL, default `now()` |

`updated_at` は更新時に Application 層でセットする（Phase 1 では DB トリガーは使わない）。

## Phase 1 テーブル（確定）

### races

| 列                   | 型             | 制約                            | 説明                              |
| -------------------- | -------------- | ------------------------------- | --------------------------------- |
| `id`                 | `uuid`         | PK, default `gen_random_uuid()` | レース ID                         |
| `source_race_id`     | `varchar(16)`  | NOT NULL, UNIQUE                | netkeiba の自然キー               |
| `name`               | `varchar(128)` | NOT NULL                        | レース名                          |
| `race_number`        | `smallint`     | NOT NULL                        | R 番号（1..12）                   |
| `race_date`          | `date`         | NOT NULL                        | 開催日                            |
| `track`              | `varchar(32)`  | NOT NULL                        | 競馬場（例: `東京`）              |
| `distance`           | `integer`      | NOT NULL                        | 距離（m）                         |
| `surface`            | `varchar(8)`   | NOT NULL                        | `turf` / `dirt`                   |
| `entry_ingested_at`  | `timestamptz`  | NULL                            | 出馬取り込み時刻（未取得は NULL） |
| `result_ingested_at` | `timestamptz`  | NULL                            | 結果取り込み時刻（未取得は NULL） |
| `created_at`         | `timestamptz`  | NOT NULL, default `now()`       | 作成日時                          |
| `updated_at`         | `timestamptz`  | NOT NULL, default `now()`       | 更新日時                          |

### horses

| 列                | 型            | 制約                            | 説明                                        |
| ----------------- | ------------- | ------------------------------- | ------------------------------------------- |
| `id`              | `uuid`        | PK, default `gen_random_uuid()` | 馬 ID（レース横断で不変）                   |
| `source_horse_id` | `varchar(16)` | NOT NULL, UNIQUE                | netkeiba の自然キー                         |
| `name`            | `varchar(64)` | NOT NULL                        | 馬名                                        |
| `sex`             | `varchar(8)`  | NOT NULL                        | `male` / `female` / `gelding`               |
| `birth_year`      | `smallint`    | NOT NULL                        | 生年。`race_year - age`（2001年以降ルール） |
| `created_at`      | `timestamptz` | NOT NULL, default `now()`       | 作成日時                                    |
| `updated_at`      | `timestamptz` | NOT NULL, default `now()`       | 更新日時                                    |

**設計意図:** `age` 列は持たない。同じ馬が複数レースに出走しても `horses` レコードは 1 つのまま。出走履歴は `horse_race_entries` 経由で辿る。生年月日は直接取れないため `birth_year` を保持する。

### jockeys

| 列                 | 型            | 制約                            | 説明                |
| ------------------ | ------------- | ------------------------------- | ------------------- |
| `id`               | `uuid`        | PK, default `gen_random_uuid()` | 騎手 ID             |
| `source_jockey_id` | `varchar(16)` | NOT NULL, UNIQUE                | netkeiba の自然キー |
| `name`             | `varchar(64)` | NOT NULL                        | 騎手名              |
| `created_at`       | `timestamptz` | NOT NULL, default `now()`       | 作成日時            |
| `updated_at`       | `timestamptz` | NOT NULL, default `now()`       | 更新日時            |

**設計意図:** 自然キーを `source_jockey_id` に寄せることで、同姓同名や改名を許容する。

### horse_race_entries

レース（`races`）・馬（`horses`）・騎手（`jockeys`）を結ぶ **中間テーブル**。
1 行 = 「あるレースに、ある馬が、ある馬番・騎手で出走した」事実。

| 列             | 型            | 制約                            | 説明                        |
| -------------- | ------------- | ------------------------------- | --------------------------- |
| `id`           | `uuid`        | PK, default `gen_random_uuid()` | 出走エントリ ID             |
| `race_id`      | `uuid`        | NOT NULL, FK → `races.id`       | レース                      |
| `horse_id`     | `uuid`        | NOT NULL, FK → `horses.id`      | 馬                          |
| `jockey_id`    | `uuid`        | NOT NULL, FK → `jockeys.id`     | 騎手                        |
| `horse_number` | `smallint`    | NOT NULL                        | 馬番（1–N、レース内一意）   |
| `rank`         | `smallint`    | NULL                            | 着順（結果未取得時は NULL） |
| `created_at`   | `timestamptz` | NOT NULL, default `now()`       | 作成日時                    |
| `updated_at`   | `timestamptz` | NOT NULL, default `now()`       | 更新日時                    |

**UNIQUE 制約**

| 名前（案）                                    | 列                        | 意図                          |
| --------------------------------------------- | ------------------------- | ----------------------------- |
| `horse_race_entries_race_horse_unique`        | `(race_id, horse_id)`     | 同一レースに同じ馬は 1 回だけ |
| `horse_race_entries_race_horse_number_unique` | `(race_id, horse_number)` | 1 レース内で馬番は重複しない  |

**インデックス（Phase 1）**

- `horse_race_entries.race_id`
- `horse_race_entries.horse_id` — 馬の出走履歴取得用
- `horse_race_entries.jockey_id` — 騎手の出走履歴取得用

**Phase 1 で意図的に省略（列として持たない）**

- **枠番** — 下記「枠番の算出」参照
- 斤量・オッズ（Tool / API 拡張時に列追加可能）

## 枠番の算出（DB 外・Domain 層）

JRA では **出走頭数 + 馬番** から枠番が決定的に決まる（9 頭以上では同一枠に複数頭あり得る）。
Phase 1 は **JRA ルール固定** とし、lookup テーブルまたは関数を Domain 層に置く。

```
fieldSize = COUNT(horse_race_entries WHERE race_id = ?)
gateNumber = resolveGateNumber(horseNumber, fieldSize)  // JRA ルール
```

DB に `gate_number` を持たない理由:

- 馬番と頭数から導出可能（冗長）
- 9 頭以上で枠番が被るため `(race_id, gate_number)` UNIQUE は不適切

## 年齢の扱い

`birth_year` を保持し、年齢はレース開催年から算出する。

```
age_at_race = race_year - birth_year
```

JRA の 1月1日加齢ルールに合わせるため、取り込み対象は 2001 年以降に限定する。

## 将来 Phase のテーブル（Phase 1 では未作成）

### predictions（Phase 2 以降）

LLM / モデル出力。事実データではないため Phase 1 には含めない。

- `race_id`, `horse_id`, `model_name`, `reasoning_json`, `created_at`, `updated_at` 等

### documents / embeddings（Phase 5）

RAG 用。ドメインテーブルと分離。

```mermaid
flowchart LR
  races[races] --> horse_race_entries[horse_race_entries]
  horses[horses] --> horse_race_entries
  jockeys[jockeys] --> horse_race_entries
  races -.-> predictions[predictions_Phase2+]
  horses -.-> predictions
  documents[documents_Phase5] --> embeddings[embeddings_Phase5]
```

## インデックス方針（将来）

- `embeddings.embedding` — ANN（HNSW 予定、Phase 5）
- `embeddings.content_tsv` — 全文検索（Phase 5）
- `predictions` — `race_id`, `created_at`（Phase 2 以降）

## 未決事項（Phase 1 外）

- 枠番 lookup の実装場所（Domain 純関数 vs 設定ファイル）— Step 1.3 以降で決定
- RAG: 最適チャンクサイズ、Embedding 次元数
- RAG とドメインクエリの重みづけ戦略
