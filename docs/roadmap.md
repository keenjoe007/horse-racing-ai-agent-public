# roadmap.md

North Star（`docs/north-star.md`）に沿い、**サービスを一歩ずつ完成させながら学習する順**で Phase を設計する。
各 Phase は **Step** に分割し、Step ごとに理解を確認してから実装する。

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

| Phase  | 学習テーマ          | サービス機能                  | Step 数 | 主 docs                    |
| ------ | ------------------- | ----------------------------- | ------- | -------------------------- |
| **0**  | Foundation          | プロジェクト基盤              | 6       | `requirements.md`          |
| **1**  | Tool Calling        | レース情報取得                | 5       | `db-design.md`, `tools.md` |
| **2**  | Structured Output   | Agent 回答生成                | 4       | `prompt-design.md`         |
| **3**  | Persona Design      | Persona Agent                 | 4       | `personas.md`              |
| **4**  | Memory              | 会話継続                      | 3       | `architecture.md`          |
| **5**  | RAG                 | 過去レース検索                | 4       | `rag.md`                   |
| **6**  | Workflow            | 推論フロー                    | 3       | `architecture.md`          |
| **7**  | Multi-Agent         | AI 討論・反論                 | 3       | `architecture.md`          |
| **8**  | Evaluation          | 回答品質評価                  | 3       | `evals.md`                 |
| **9**  | Agent Orchestration | Supervisor・Editor・Consensus | 3       | `architecture.md`          |
| **10** | Frontend            | チャット UI                   | 3       | `requirements.md`          |
| **11** | Optimization        | キャッシュ・速度改善          | 2       | `decisions.md`             |
| **12** | Production          | 本番運用                      | 2       | `architecture.md`          |
| **13** | Polish              | UX 改善・完成                 | 2       | `north-star.md`            |

---

## Phase 0: Foundation — プロジェクト基盤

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

## Phase 1: Tool Calling — レース情報取得

**Phase Gate 例:** Tool を使う判断条件は？DB と Tool の責務分担は？

**含めないもの:** LLM 推論、Persona、チャット UI

| Step | 学習テーマ   | 成果物                                                               | Learning Gate 例                                          | 状態      |
| ---- | ------------ | -------------------------------------------------------------------- | --------------------------------------------------------- | --------- |
| 1.1  | ドメイン設計 | `db-design.md` 確定（races / horses / jockeys / horse_race_entries） | 3+1 テーブルに分けた理由は？枠番を DB に持たない理由は？  | ✅ 完了   |
| 1.2  | スキーマ適用 | Drizzle schema、`drizzle-kit generate`、migrate 適用                 | generate と migrate の違いは？誰が migrate を実行するか？ | ✅ 完了   |
| 1.3  | 読み取り層   | Repository、GET races / entries API                                  | Controller が DB を直接触らない理由は？                   | ✅ 完了   |
| 1.4  | Tool 契約    | `tools.md`、Tool 入出力型（JSON Schema 等）                          | Tool の入力・出力・失敗をどう定義するか？                 | ⬜ 未着手 |
| 1.5  | Tool 実行    | Tool 実行 API、エラーハンドリング、seed データ                       | Tool 失敗時に API は何を返すか？                          | ⬜ 未着手 |

---

## Phase 2: Structured Output — Agent 回答生成

**Phase Gate 例:** なぜ Provider を Application から直接呼ばないか？

| Step | 学習テーマ        | 成果物                               | Learning Gate 例                              | 状態      |
| ---- | ----------------- | ------------------------------------ | --------------------------------------------- | --------- |
| 2.1  | LLM Provider      | Provider interface、Ollama/Qwen 実装 | Infrastructure に閉じる理由は？               | ⬜ 未着手 |
| 2.2  | Prompt 契約       | `prompt-design.md`、入出力の責務     | Prompt をどこに置くか（Persona 前の最小版）？ | ⬜ 未着手 |
| 2.3  | Structured Output | Zod 等で出力スキーマ検証             | 自由形式文字列に頼らない理由は？              | ⬜ 未着手 |
| 2.4  | 推論 API          | Tool 結果 → 構造化回答 API           | 推論 API の入力に Tool 結果だけ渡す理由は？   | ⬜ 未着手 |

---

## Phase 3: Persona Design — Persona Agent

**Phase Gate 例:** Persona を分ける評価軸は何か？

**注記:** Evaluation は Phase 8 まで stub でよい

| Step | 学習テーマ     | 成果物                                               | Learning Gate 例                               | 状態      |
| ---- | -------------- | ---------------------------------------------------- | ---------------------------------------------- | --------- |
| 3.1  | Persona モデル | `personas.md`、Persona = Personality + Prompt + Tool | 4 要素の責務分担は？                           | ⬜ 未着手 |
| 3.2  | 初版 Persona   | Data Agent（1 体）の会話 API                         | 最初の Persona を Data にした理由は？          | ⬜ 未着手 |
| 3.3  | Persona 切替   | リクエストで Persona を選ぶ機構                      | Prompt / Tool の差分はどこで切り替えるか？     | ⬜ 未着手 |
| 3.4  | 2 体目         | Longshot Agent 等、出力差分の確認                    | 同じレースで結論が変わることをどう確認するか？ | ⬜ 未着手 |

---

## Phase 4: Memory — 会話継続

**Phase Gate 例:** 短期 Memory と将来の長期 Memory の境界は？

| Step | 学習テーマ       | 成果物                            | Learning Gate 例                 | 状態      |
| ---- | ---------------- | --------------------------------- | -------------------------------- | --------- |
| 4.1  | 会話モデル       | スレッド / メッセージの DB モデル | スレッドと Persona の関係は？    | ⬜ 未着手 |
| 4.2  | 履歴保存         | メッセージ永続化 API              | 何を保存し、何を保存しないか？   | ⬜ 未着手 |
| 4.3  | コンテキスト注入 | 直近 N 件を LLM 入力に含める      | トークン上限とのトレードオフは？ | ⬜ 未着手 |

---

## Phase 5: RAG — 過去レース検索

**Phase Gate 例:** Chunk 方針の根拠は？

| Step | 学習テーマ   | 成果物                            | Learning Gate 例                            | 状態      |
| ---- | ------------ | --------------------------------- | ------------------------------------------- | --------- |
| 5.1  | RAG スキーマ | documents / embeddings テーブル   | ドメインデータと RAG 文書を分離する理由は？ | ⬜ 未着手 |
| 5.2  | Chunk 戦略   | `rag.md`、チャンク分割実装        | Chunk サイズのトレードオフは？              | ⬜ 未着手 |
| 5.3  | Embedding    | Embedding Provider、ベクトル保存  | 次元数・モデル選定の理由は？                | ⬜ 未着手 |
| 5.4  | 検索と引用   | pgvector 検索、引用付きレスポンス | 検索結果を回答にどう載せるか？              | ⬜ 未着手 |

---

## Phase 6: Workflow — 推論フロー

**Phase Gate 例:** Workflow と Multi-Agent の責務差は？

| Step | 学習テーマ       | 成果物                         | Learning Gate 例                                  | 状態      |
| ---- | ---------------- | ------------------------------ | ------------------------------------------------- | --------- |
| 6.1  | フロー定義       | 取得 → 分析 → 回答のステップ列 | 1 リクエスト内の直列フローと Agent 分離の違いは？ | ⬜ 未着手 |
| 6.2  | パイプライン実装 | Workflow 実行エンジン（最小）  | 各ステップの入出力契約は？                        | ⬜ 未着手 |
| 6.3  | 再現性           | 実行ログ、同一入力の再実行     | デバッグに何を残すか？                            | ⬜ 未着手 |

---

## Phase 7: Multi-Agent — AI 討論・反論

**Phase Gate 例:** 1 Agent 構成との差は？いつ On Demand で追加起動するか？

**設計原則:** North Star の On Demand Agent — 初回から全 Agent は動かさない

| Step | 学習テーマ     | 成果物                                              | Learning Gate 例              | 状態      |
| ---- | -------------- | --------------------------------------------------- | ----------------------------- | --------- |
| 7.1  | On Demand 契約 | 「別 Persona を呼ぶ」API / 内部フロー               | いつ追加 Agent を起動するか？ | ⬜ 未着手 |
| 7.2  | 質問・依頼     | ユーザー指示で 2 体目参加（例: 「穴党にも聞いて」） | 会話履歴は誰が共有するか？    | ⬜ 未着手 |
| 7.3  | 反論・比較     | 反論生成、並列出力の比較表示（API レベル）          | 反論と合意の境界は？          | ⬜ 未着手 |

---

## Phase 8: Evaluation — 回答品質評価

**Phase Gate 例:** 指標の限界は？

| Step | 学習テーマ    | 成果物                            | Learning Gate 例                           | 状態      |
| ---- | ------------- | --------------------------------- | ------------------------------------------ | --------- |
| 8.1  | 指標設計      | `evals.md`、評価軸の定義          | 何を定量・定性で測るか？                   | ⬜ 未着手 |
| 8.2  | Eval スイート | 固定データセット + 実行スクリプト | 再現性をどう担保するか？                   | ⬜ 未着手 |
| 8.3  | Persona 評価  | Persona 別スコア比較（最小）      | Evaluation を Persona にどう結びつけるか？ | ⬜ 未着手 |

---

## Phase 9: Agent Orchestration — Supervisor・Editor・Consensus

**Phase Gate 例:** 人手介入点はどこか？

| Step | 学習テーマ | 成果物                                     | Learning Gate 例                   | 状態      |
| ---- | ---------- | ------------------------------------------ | ---------------------------------- | --------- |
| 9.1  | Supervisor | ルーティング（どの Agent / Tool を呼ぶか） | Supervisor の判断材料は？          | ⬜ 未着手 |
| 9.2  | Editor     | 要約 Agent、議論の圧縮                     | 要約で失われてはいけない情報は？   | ⬜ 未着手 |
| 9.3  | Consensus  | 合議・最終レビューフロー                   | Human in the Loop はどこで入るか？ | ⬜ 未着手 |

---

## Phase 10: Frontend — チャット UI

**Phase Gate 例:** Persona 選択 UX は North Star と一致しているか？

| Step | 学習テーマ    | 成果物                                     | Learning Gate 例                   | 状態      |
| ---- | ------------- | ------------------------------------------ | ---------------------------------- | --------- |
| 10.1 | Frontend 基盤 | React + Tailwind + shadcn（`apps/web` 等） | Backend 単体からの移行方針は？     | ⬜ 未着手 |
| 10.2 | Persona 選択  | Persona 一覧・選択 UI                      | Conversation First の最小導線は？  | ⬜ 未着手 |
| 10.3 | チャット UI   | メッセージ送受信、履歴表示、API 連携       | API のどのエンドポイントと繋ぐか？ | ⬜ 未着手 |

---

## Phase 11: Optimization — キャッシュ・速度改善

**Phase Gate 例:** 何をキャッシュし、何をキャッシュしないか？

| Step | 学習テーマ | 成果物                    | Learning Gate 例                 | 状態      |
| ---- | ---------- | ------------------------- | -------------------------------- | --------- |
| 11.1 | キャッシュ | Tool / RAG 結果キャッシュ | 鮮度とコストのトレードオフは？   | ⬜ 未着手 |
| 11.2 | 並列・制限 | 同時 Agent 数、レート制限 | On Demand とコスト抑制の両立は？ | ⬜ 未着手 |

---

## Phase 12: Production — 本番運用

**Phase Gate 例:** 本番で監視する最小指標は？

| Step | 学習テーマ | 成果物                               | Learning Gate 例     | 状態      |
| ---- | ---------- | ------------------------------------ | -------------------- | --------- |
| 12.1 | デプロイ   | 本番相当の構成（環境変数、DB）       | ローカルとの差分は？ | ⬜ 未着手 |
| 12.2 | 監視・ログ | ヘルス、エラーログ、LLM 呼び出しログ | 障害時に何を見るか？ | ⬜ 未着手 |

---

## Phase 13: Polish — UX 改善・サービス完成

**Phase Gate 例:** North Star の UX が一通り触れるか？

| Step | 学習テーマ | 成果物                                 | Learning Gate 例                         | 状態      |
| ---- | ---------- | -------------------------------------- | ---------------------------------------- | --------- |
| 13.1 | UX 改善    | エッジケース、エラー表示、ローディング | Human in the Loop が損なわれていないか？ | ⬜ 未着手 |
| 13.2 | 整合確認   | `north-star.md` とのギャップ洗い出し   | 未実装の North Star 要素は何か？         | ⬜ 未着手 |

---

## 旧ロードマップからの主な変更

| 旧 Phase | 旧テーマ                                               | 新 Phase への移行                  |
| -------- | ------------------------------------------------------ | ---------------------------------- |
| 1        | 競馬ドメイン CRUD                                      | **Phase 1** Step 1.1〜1.3          |
| 2        | LLM Provider                                           | **Phase 2** Step 2.1               |
| 3        | Persona                                                | **Phase 3**                        |
| 4        | 単独予想                                               | **Phase 2〜3** に分解              |
| 5        | RAG                                                    | **Phase 5**                        |
| 6        | Multi-Agent                                            | **Phase 7**                        |
| 7        | Tool Calling                                           | **Phase 1**（前倒し）              |
| 8        | Evals                                                  | **Phase 8**                        |
| 9〜13    | Reflection / LTM / 自動 Persona / モデル比較 / 自律 AI | **Phase 4, 8, 9, 11〜13** に再配置 |

詳細な方針転換理由は `decisions.md` ADR-0010、Step 導入は ADR-0012 を参照。
