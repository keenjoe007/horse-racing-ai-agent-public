# roadmap.md — Race Agent Development編（Part 1）

North Star（`docs/north-star.md`）の中でも、**単体 Race Agent を育て、継続的に改善できる状態まで完成させる**部分を対象とする。
Persona Design・Multi-Agent・Chat UX 等、複数 Agent とサービス全体に関わる機能は `docs/roadmap-part2.md`（将来）に引き継ぐ。

## Race Agent の定義

**Race Agent** とは、レースを分析・推論する単体 Agent である。
入力（レース情報、過去データ 等）に対して分析・推論を行い、出力（予想、説明、応答 等）を返す。
具体的にどの分析軸・出力形式を持つかは Phase を通じて拡張されていく。

## このロードマップ（Part 1）のゴール

Race Agent の最初の実装として、レース情報を入力に

- 順位予想
- 買い目提案
- 理由生成

を行える状態を完成させ、Evaluation を組み込んで継続的に改善できる状態にする。

```
Race情報取得
  ↓
Race Agent
  ↓
順位予想
  ↓
レース結果
  ↓
Evaluation
  ↓
改善
  ↓
再評価
```

各 Phase は「どの技術を学ぶか」ではなく **Race Agent がどのように成長するか** を成果物として設計する。

## 進行ルール

### Phase レベル

1. 相談 → **Phase umbrella Plan**（Step 一覧・スコープ）→ （任意）`/review-plan` → 承認
2. Step を順に完了 → **Phase Gate** → 次 Phase

### Step レベル（学習の本体）

各 Step は次のサイクルで進める。

```
Learn → Discuss → Learning Gate → （任意）ミニ Plan / review-plan → Build → Verify → Reflect
```

| Gate              | 目的                         | タイミング               |
| ----------------- | ---------------------------- | ------------------------ |
| **Learning Gate** | 概念を自分の言葉で説明できる | **Build 前**（必須）     |
| **Plan Review**   | 手戻り・スコープ漏れ防止     | 大きい Step のみ（任意） |
| **Phase Gate**    | Phase 全体の統合理解         | Phase 最後の Step 後     |

- `/review-plan` は **毎 Step 必須ではない**。Learning Gate を優先する。
- Reflect では `decisions.md` に短いメモを残してよい。
- ユーザーの明示指示なしに次 Step / 次 Phase へ進まない。

---

## Phase 一覧（概要）

| Phase | Race Agent の成長      | Learning テーマ                 | Deliverables（ユーザー視点）                                   | Step 数 | 主 docs                    | 状態      |
| ----- | ---------------------- | ------------------------------- | -------------------------------------------------------------- | ------- | -------------------------- | --------- |
| **0** | 開発の土台ができる     | Foundation                      | API・DB が動く開発環境                                         | 6       | `requirements.md`          | ✅ 完了   |
| **1** | レース情報を取得できる | Tool Calling                    | レース・出走馬情報を API / Tool 経由で取得できる               | 5       | `db-design.md`, `tools.md` | 🔶 進行中 |
| **2** | 順位予想ができる       | LLM Provider, Structured Output | レース情報を渡すと構造化された順位予想が返る                   | 4       | `prompt-design.md`         | ⬜ 未着手 |
| **3** | 理由を説明できる       | Prompt Engineering、出力拡張    | 順位予想 + 買い目提案 + 理由がセットで返る                     | 4       | `prompt-design.md`         | ⬜ 未着手 |
| **4** | 会話を継続できる       | Memory                          | 同じレースについて追加質問できる（例:「11 番は？」）           | 3       | `architecture.md`          | ⬜ 未着手 |
| **5** | 過去レースを検索できる | RAG, Embedding                  | 過去の類似レースを根拠として引用した予想理由が返る             | 4       | `rag.md`                   | ⬜ 未着手 |
| **6** | 推論 Workflow を持つ   | Workflow                        | 取得 → 分析 → 予想 → 説明のフローが再現可能な形で残る          | 3       | `architecture.md`          | ⬜ 未着手 |
| **7** | 評価できる             | Evaluation, LLM Judge           | 予想の品質を指標・LLM Judge でスコア確認できる                 | 3       | `evals.md`                 | ⬜ 未着手 |
| **8** | 改善サイクルが完成する | 継続的改善 Workflow             | 評価結果から Prompt を改善し、回帰テストで劣化なく再評価できる | 3       | `evals.md`, `decisions.md` | ⬜ 未着手 |

---

## Phase 0: Foundation — 開発の土台ができる

**Phase Gate 例:** なぜ Provider 前に DB 基盤だけ用意したか？migrate を Phase 0 でやらなかった理由は？

| Step | 学習テーマ     | 成果物                                   | Learning Gate 例                        | 状態    |
| ---- | -------------- | ---------------------------------------- | --------------------------------------- | ------- |
| 0.1  | 実行環境固定   | Node 24.18.0、pnpm、Volta / `.nvmrc`     | なぜ LTS を pin するか？                | ✅ 完了 |
| 0.2  | NestJS 基盤    | API 雛形、ConfigModule                   | 非空リポジトリへの scaffold 方針は？    | ✅ 完了 |
| 0.3  | ローカル DB    | Docker Compose + pgvector                | なぜ Phase 0 から pgvector イメージか？ | ✅ 完了 |
| 0.4  | 品質ゲート     | ESLint + Prettier                        | lint-standards の any 禁止の意味は？    | ✅ 完了 |
| 0.5  | DB 接続        | Drizzle Pool、`SELECT 1`（migrate なし） | migrate を入れなかった理由は？          | ✅ 完了 |
| 0.6  | ヘルスチェック | `/health`, `/health/db`                  | liveness と readiness の分離理由は？    | ✅ 完了 |

---

## Phase 1: Tool Calling — レース情報を取得できる

**Phase Gate 例:** Tool を使う判断条件は？DB と Tool の責務分担は？

**含めないもの:** LLM 推論、買い目・理由生成、チャット

| Step | 学習テーマ   | 成果物                                                               | Learning Gate 例                                          | 状態    |
| ---- | ------------ | -------------------------------------------------------------------- | --------------------------------------------------------- | ------- |
| 1.1  | ドメイン設計 | `db-design.md` 確定（races / horses / jockeys / horse_race_entries） | 3+1 テーブルに分けた理由は？枠番を DB に持たない理由は？  | ✅ 完了 |
| 1.2  | スキーマ適用 | Drizzle schema、`drizzle-kit generate`、migrate 適用                 | generate と migrate の違いは？誰が migrate を実行するか？ | ✅ 完了 |
| 1.3  | 読み取り層   | Repository、GET races / entries API                                  | Controller が DB を直接触らない理由は？                   | ✅ 完了 |
| 1.4  | Tool 契約    | `tools.md`、Tool 入出力型（JSON Schema 等）                          | Tool の入力・出力・失敗をどう定義するか？                 | ✅ 完了 |
| 1.5  | Tool 実行    | Tool 実行 API、エラーハンドリング                                    | Tool 失敗時に API は何を返すか？                          | ✅ 完了 |

Phase 1 と Phase 2 の間で、Phase 外の基盤タスクとして `netkeiba` データ取り込み基盤（`src/ingestion/*`）を実施する。

---

## Phase 2: Structured Output — 順位予想ができる

**Phase Gate 例:** なぜ Provider を Application から直接呼ばないか？順位予想の出力契約は何が最小か？

**含めないもの:** 買い目提案・理由生成（Phase 3）、Persona 差し替え（Part 2）

| Step | 学習テーマ        | 成果物                                       | Learning Gate 例                             | 状態      |
| ---- | ----------------- | -------------------------------------------- | -------------------------------------------- | --------- |
| 2.1  | LLM Provider      | Provider interface、Ollama/Qwen 実装         | Infrastructure に閉じる理由は？              | ⬜ 未着手 |
| 2.2  | Prompt 契約       | `prompt-design.md`（順位予想の入出力の責務） | 順位予想 Prompt に何を含め、何を含めないか？ | ⬜ 未着手 |
| 2.3  | Structured Output | Zod 等で順位予想スキーマを検証               | 自由形式文字列に頼らない理由は？             | ⬜ 未着手 |
| 2.4  | 推論 API          | Tool 結果 → 順位予想 JSON を返す API         | 推論 API の入力に Tool 結果だけ渡す理由は？  | ⬜ 未着手 |

---

## Phase 3: Persona 手前の Prompt 拡張 — 理由を説明できる

**Phase Gate 例:** 予想・買い目・理由を1レスポンスにまとめる設計の妥当性は？

**含めないもの:** 複数 Persona（Part 2）、会話継続（Phase 4）

| Step | 学習テーマ                 | 成果物                                      | Learning Gate 例                                 | 状態      |
| ---- | -------------------------- | ------------------------------------------- | ------------------------------------------------ | --------- |
| 3.1  | 買い目スキーマ             | 買い目提案の出力スキーマ拡張                | 買い目をどう構造化するか（単勝/複勝/馬連 等）？  | ⬜ 未着手 |
| 3.2  | 理由生成 Prompt            | 順位・買い目の根拠を言語化する Prompt 設計  | 「なぜその順位か」を Prompt にどう組み込むか？   | ⬜ 未着手 |
| 3.3  | 理由付き Structured Output | 理由フィールドを含むスキーマ検証            | 自由記述の理由文とスキーマ検証をどう両立するか？ | ⬜ 未着手 |
| 3.4  | 統合 API                   | 順位予想 + 買い目 + 理由を1レスポンスで返す | 3要素を1回の LLM 呼び出しで返す理由は？          | ⬜ 未着手 |

---

## Phase 4: Memory — 会話を継続できる

**Phase Gate 例:** 短期 Memory と将来の長期 Memory の境界は？

| Step | 学習テーマ       | 成果物                            | Learning Gate 例                 | 状態      |
| ---- | ---------------- | --------------------------------- | -------------------------------- | --------- |
| 4.1  | 会話モデル       | スレッド / メッセージの DB モデル | スレッドと Race Agent の関係は？ | ⬜ 未着手 |
| 4.2  | 履歴保存         | メッセージ永続化 API              | 何を保存し、何を保存しないか？   | ⬜ 未着手 |
| 4.3  | コンテキスト注入 | 直近 N 件を LLM 入力に含める      | トークン上限とのトレードオフは？ | ⬜ 未着手 |

---

## Phase 5: RAG — 過去レースを検索できる

**Phase Gate 例:** Chunk 方針の根拠は？

| Step | 学習テーマ   | 成果物                            | Learning Gate 例                            | 状態      |
| ---- | ------------ | --------------------------------- | ------------------------------------------- | --------- |
| 5.1  | RAG スキーマ | documents / embeddings テーブル   | ドメインデータと RAG 文書を分離する理由は？ | ⬜ 未着手 |
| 5.2  | Chunk 戦略   | `rag.md`、チャンク分割実装        | Chunk サイズのトレードオフは？              | ⬜ 未着手 |
| 5.3  | Embedding    | Embedding Provider、ベクトル保存  | 次元数・モデル選定の理由は？                | ⬜ 未着手 |
| 5.4  | 検索と引用   | pgvector 検索、引用付きレスポンス | 検索結果を予想理由にどう載せるか？          | ⬜ 未着手 |

---

## Phase 6: Workflow — 推論 Workflow を持つ

**Phase Gate 例:** Workflow を導入する前後で何が変わったか？

| Step | 学習テーマ       | 成果物                                | Learning Gate 例                                   | 状態      |
| ---- | ---------------- | ------------------------------------- | -------------------------------------------------- | --------- |
| 6.1  | フロー定義       | 取得 → 分析 → 予想 → 説明のステップ列 | 1 リクエスト内の直列フローをステップ化する理由は？ | ⬜ 未着手 |
| 6.2  | パイプライン実装 | Workflow 実行エンジン（最小）         | 各ステップの入出力契約は？                         | ⬜ 未着手 |
| 6.3  | 再現性           | 実行ログ、同一入力の再実行            | デバッグ・評価に何を残すか？                       | ⬜ 未着手 |

---

## Phase 7: Evaluation — 評価できる

**Phase Gate 例:** 指標の限界は？何を測れば「良い予想」と言えるか？

| Step | 学習テーマ      | 成果物                                        | Learning Gate 例                        | 状態      |
| ---- | --------------- | --------------------------------------------- | --------------------------------------- | --------- |
| 7.1  | 指標設計        | `evals.md`、評価軸の定義（的中率・妥当性 等） | 何を定量・定性で測るか？                | ⬜ 未着手 |
| 7.2  | Eval スイート   | 固定データセット + 実行スクリプト             | 再現性をどう担保するか？                | ⬜ 未着手 |
| 7.3  | Race Agent 評価 | 実際のレース結果との突き合わせ・スコア化      | 評価結果を Agent の改善にどう繋げるか？ | ⬜ 未着手 |

---

## Phase 8: Continuous Improvement — 改善サイクルが完成する

**Phase Gate 例:** Race Agent は継続的に改善できる状態か？回帰テストは何を守るか？

**Phase 完了時点で完成しているもの:**

- 評価指標
- LLM Judge
- 回答品質評価
- 回帰テスト
- Prompt 改善
- 継続改善 Workflow

| Step | 学習テーマ        | 成果物                                                   | Learning Gate 例                         | 状態      |
| ---- | ----------------- | -------------------------------------------------------- | ---------------------------------------- | --------- |
| 8.1  | LLM Judge         | LLM による定性評価の自動化                               | 人手評価と LLM Judge の役割分担は？      | ⬜ 未着手 |
| 8.2  | Prompt 改善ループ | 評価結果から Prompt を修正する手順の確立                 | 何を根拠に Prompt を変更したと言えるか？ | ⬜ 未着手 |
| 8.3  | 回帰テスト運用    | 変更のたびに Eval スイートを再実行し劣化を検知する仕組み | 劣化を検知したら誰が・どう対応するか？   | ⬜ 未着手 |

**Phase Gate 通過条件（= Race Agent Development 完了条件）:**

- Race Agent が「順位予想・買い目提案・理由生成」を一貫して行える
- 評価結果に基づいて Prompt を改善し、再評価できるサイクルが実際に回っている
- 回帰テストにより、変更による品質劣化を検知できる

---

## Part 2 への接続

Race Agent が完成した後、その上に Persona Agent・Multi-Agent・Chat UX を積み上げる。詳細候補は `docs/roadmap-part2.md` を参照。

- Persona Design（複数 Agent 化）
- Multi-Agent（討論・反論・比較）
- Agent Orchestration（Supervisor・Editor・Consensus）
- Frontend（チャット UI・Persona 切替）
- Optimization（キャッシュ・速度改善）
- Production（本番運用）
- Polish（UX 改善・サービス完成）

---

## 旧ロードマップからの主な変更

| 旧 Phase | 旧テーマ            | 新ロードマップへの移行                                           |
| -------- | ------------------- | ---------------------------------------------------------------- |
| 0        | Foundation          | **Phase 0**（変更なし）                                          |
| 1        | Tool Calling        | **Phase 1**（変更なし）                                          |
| 2        | Structured Output   | **Phase 2**（順位予想部分）+ **Phase 3**（理由生成部分に再分割） |
| 3        | Persona Design      | **roadmap-part2.md** へ移動                                      |
| 4        | Memory              | **Phase 4**（番号維持）                                          |
| 5        | RAG                 | **Phase 5**（番号維持）                                          |
| 6        | Workflow            | **Phase 6**（番号維持）                                          |
| 7        | Multi-Agent         | **roadmap-part2.md** へ移動                                      |
| 8        | Evaluation          | **Phase 7**（評価できる）+ **Phase 8**（改善サイクル、新規拡張） |
| 9        | Agent Orchestration | **roadmap-part2.md** へ移動                                      |
| 10       | Frontend            | **roadmap-part2.md** へ移動                                      |
| 11       | Optimization        | **roadmap-part2.md** へ移動                                      |
| 12       | Production          | **roadmap-part2.md** へ移動                                      |
| 13       | Polish              | **roadmap-part2.md** へ移動                                      |

方針転換理由は `decisions.md` ADR-0013 を参照。旧 North Star ベース再設計（ADR-0010）・Step 導入（ADR-0012）は本改訂の前提として維持する。
