# roadmap.md

North Star（`docs/north-star.md`）に沿い、**サービスを一歩ずつ完成させながら学習する順**で Phase を設計する。
各 Phase は対話型で進め、停止ポイントごとにユーザー確認を挟む。

## フェーズ共通ルール

1. 相談 → Plan 作成 → Plan Review → 承認 → 実装 → Self Review → Phase Gate を守る。
2. Plan には **North Star のどのサービス機能に対応するか** を必ず記載する。
3. ユーザーの明示指示なしに次 Phase へ進まない。
4. 各 Phase 終了時に `decisions.md` へ判断メモを残す。

## フェーズ一覧

| Phase  | 学習テーマ          | サービス機能                  | 理解したいこと                        | 主な成果物                                | 完了条件（要約）                    | 作成・更新する docs                  |
| ------ | ------------------- | ----------------------------- | ------------------------------------- | ----------------------------------------- | ----------------------------------- | ------------------------------------ |
| **0**  | Foundation          | プロジェクト基盤              | NestJS + DB 基盤の責務                | API 雛形、Docker、lint                    | health / health/db 動作、lint 0     | `requirements.md`                    |
| **1**  | Tool Calling        | レース情報取得                | Tool 契約と失敗時制御                 | 最小ドメイン DB、Race Tool、Tool 実行 API | Tool 経由でレース情報を取得できる   | `db-design.md` 確定、`tools.md` 作成 |
| **2**  | Structured Output   | Agent 回答生成                | スキーマ検証付き LLM 出力             | LLM Provider、Structured Output 推論 API  | 型付き JSON で回答を再現取得できる  | `prompt-design.md` 作成              |
| **3**  | Persona Design      | Persona Agent                 | Persona = Personality + Prompt + Tool | Persona 定義、1 Persona の会話 API        | Persona 差分が出力に反映される      | `personas.md` 作成                   |
| **4**  | Memory              | 会話継続                      | 短期文脈の保持と参照                  | 会話履歴保存、コンテキスト注入            | 同一スレッドで文脈が維持される      | `architecture.md` 更新               |
| **5**  | RAG                 | 過去レース検索                | Chunk / Embedding / Retrieval         | pgvector 検索、引用付き回答               | 根拠付きで過去レースを参照できる    | `rag.md` 作成                        |
| **6**  | Workflow            | 推論フロー                    | 推論ステップの编排                    | 推論パイプライン（取得→分析→回答）        | フロー単位で再現実行できる          | `architecture.md` 更新               |
| **7**  | Multi-Agent         | AI 討論・反論                 | On Demand で Agent を追加起動         | 複数 Persona 連携、反論・比較             | ユーザー指示で別 Agent を呼び出せる | `architecture.md` 更新               |
| **8**  | Evaluation          | 回答品質評価                  | 指標設計と再現性                      | Eval スイート初版                         | 指標を再計算できる                  | `evals.md` 作成                      |
| **9**  | Agent Orchestration | Supervisor・Editor・Consensus | オーケストレーション境界              | Supervisor / Editor / Consensus フロー    | 要約・合議・最終レビューが動く      | `architecture.md` 更新               |
| **10** | Frontend            | チャット UI                   | Conversation First の UI              | React チャット UI、Persona 選択           | ブラウザから会話できる              | `requirements.md` 更新               |
| **11** | Optimization        | キャッシュ・速度改善          | コストとレイテンシのトレードオフ      | キャッシュ、並列制御                      | 体感速度・コストが改善              | `decisions.md` 更新                  |
| **12** | Production          | 本番運用                      | デプロイと監視の最小構成              | 本番設定、監視・ログ                      | 本番相当環境で起動確認              | `architecture.md` 更新               |
| **13** | Polish              | UX 改善・完成                 | Human in the Loop の UX               | UX 改善、エッジケース対応                 | North Star の UX が一通り触れる     | `north-star.md` 整合確認             |

---

## Phase 別詳細

### Phase 0: Foundation（完了）

- **サービス機能**: プロジェクト基盤
- **成果物**: NestJS、Docker（pgvector）、ESLint/Prettier、health エンドポイント
- **Phase Gate 例**: なぜ Provider 前に DB 基盤だけ用意したか？
- **状態**: 実装済み（Phase Gate 対話待ち）

### Phase 1: Tool Calling — レース情報取得

- **サービス機能**: Agent が参照するレース・出走情報を Tool 経由で取得
- **含めるもの**:
  - 最小ドメインスキーマ（`db-design.md` 確定 + migrate）
  - Tool 定義（例: レース一覧、出走表、馬情報）
  - Tool 実行ログと失敗時ハンドリング
- **含めないもの**: LLM 推論、Persona、チャット UI
- **Phase Gate 例**: Tool を使う判断条件は？DB と Tool の責務分担は？

### Phase 2: Structured Output — Agent 回答生成

- **サービス機能**: 構造化された Agent 回答の生成
- **含めるもの**:
  - LLM Provider 抽象化（Ollama/Qwen）
  - Structured Output スキーマと検証
  - Tool 結果を入力にした単発回答 API
- **Phase Gate 例**: なぜ Provider を Application から直接呼ばないか？

### Phase 3: Persona Design — Persona Agent

- **サービス機能**: ユーザーが選べる Persona Agent（Data / Longshot 等の初版）
- **含めるもの**: Persona 定義、Prompt、利用 Tool の束ね、切替
- **注記**: Evaluation は Phase 8 まで stub でよい
- **Phase Gate 例**: Persona を分ける評価軸は何か？

### Phase 4: Memory — 会話継続

- **サービス機能**: チャットスレッド内の文脈維持
- **Phase Gate 例**: 短期 Memory と将来の長期 Memory の境界は？

### Phase 5: RAG — 過去レース検索

- **サービス機能**: 過去レース・記事の根拠付き検索
- **Phase Gate 例**: Chunk 方針の根拠は？

### Phase 6: Workflow — 推論フロー

- **サービス機能**: 取得 → 分析 → 回答の推論パイプライン
- **Phase Gate 例**: Workflow と Multi-Agent の責務差は？

### Phase 7: Multi-Agent — AI 討論・反論

- **サービス機能**: On Demand で他 Persona を参加させる（反論・比較）
- **設計原則**: North Star の On Demand Agent に従い、初回から全 Agent は動かさない
- **Phase Gate 例**: 1 Agent 構成との差は？いつ追加起動するか？

### Phase 8: Evaluation — 回答品質評価

- **サービス機能**: Persona / 回答品質の評価基盤
- **Phase Gate 例**: 指標の限界は？

### Phase 9: Agent Orchestration — Supervisor・Editor・Consensus

- **サービス機能**: 要約・合議・最終レビュー（Editor Agent 等）
- **Phase Gate 例**: 人手介入点はどこか？

### Phase 10: Frontend — チャット UI

- **サービス機能**: Conversation First のチャット UI
- **注記**: API 検証用の最小 UI を Phase 3 前後で試すのは可（本 Phase で本実装）
- **Phase Gate 例**: Persona 選択 UX は North Star と一致しているか？

### Phase 11〜13: Optimization / Production / Polish

- 学習の主戦場ではなく、サービス完成度を上げる Phase
- 必要に応じてスコープを分割・統合してよい（Plan で都度確定）

---

## 旧ロードマップからの主な変更

| 旧 Phase | 旧テーマ                                               | 新 Phase への移行                                   |
| -------- | ------------------------------------------------------ | --------------------------------------------------- |
| 1        | 競馬ドメイン CRUD                                      | **Phase 1** の Tool データ層として統合              |
| 2        | LLM Provider                                           | **Phase 2** に統合                                  |
| 3        | Persona                                                | **Phase 3**                                         |
| 4        | 単独予想                                               | **Phase 2〜3**（Structured Output + Persona）に分解 |
| 5        | RAG                                                    | **Phase 5**                                         |
| 6        | Multi-Agent                                            | **Phase 7**                                         |
| 7        | Tool Calling                                           | **Phase 1**（前倒し）                               |
| 8        | Evals                                                  | **Phase 8**                                         |
| 9〜13    | Reflection / LTM / 自動 Persona / モデル比較 / 自律 AI | **Phase 4, 8, 9, 11〜13** に再配置または将来検討    |

詳細な方針転換理由は `decisions.md` ADR-0010 を参照。
