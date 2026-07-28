# requirements.md

North Star: `docs/north-star.md`  
運用ロードマップ: `docs/roadmap.md`

## 目的

**複数の AI エージェントと対話しながら、ユーザー自身が納得できる意思決定を支援するマルチエージェントサービス**を、競馬ドメインを題材に段階的に構築する。

- 技術（LLM / Agent / RAG / Workflow / Evaluation / Orchestration）は手段
- 各 Phase 終了時に「サービスが一段成長している」ことを完了条件に含める
- 予想精度の最大化そのものは最終目的にしない（Human in the Loop）

## スコープ（現在）

| Phase  | 状態     | スコープ                                      |
| ------ | -------- | --------------------------------------------- |
| 0      | 実装済み | NestJS 基盤、Docker、health、lint             |
| 1      | 次       | Tool Calling、最小ドメイン DB、レース情報取得 |
| 2 以降 | 未着手   | `roadmap.md` 参照                             |

## 機能要件（サービス全体・段階導入）

1. **Conversation First**
   - 中心 UI はチャット（Phase 10 で本実装）
   - Persona 選択 → 会話 → 必要時に他 Persona 参加（Phase 3, 7, 9）
2. **Persona Agent**
   - Personality / Prompt / Tool / Evaluation で定義（Evaluation は Phase 8 まで段階導入）
3. **On Demand Agent**
   - 初回から全 Agent を起動しない（Phase 7, 9）
4. **データと Tool**
   - レース・出走情報を Tool 経由で Agent が参照（Phase 1）
5. **学習プロセス**
   - Plan / Review / Self Review / Phase Gate を各 Phase で実施

## 非機能要件

- **保守性**: Provider パターンと責務分離（Clean Architecture）
- **拡張性**: 競馬以外のドメインへ Persona / Tool を差し替え可能
- **可観測性**: 判断は `decisions.md`、ビジョンは `north-star.md` に記録
- **安全性**: rules/hooks による無承認実装・破壊的操作の抑制
- **コスト意識**: On Demand Agent による API コスト抑制

## ユースケース（North Star ベース）

1. ユーザーが Persona（例: Data Agent）を選び、レースについて質問する
2. Agent が Tool / RAG で情報を取得し、Structured Output で回答する
3. ユーザーが「穴党にも聞いて」と依頼し、別 Persona が On Demand で参加する
4. Editor Agent が議論を要約し、ユーザーが買い目を自分で決める

## スコープ外（現 Phase 以前）

- 本番チャット UI（Phase 10 まで API / CLI / HTTP で検証）
- Multi-Agent 合議の本実装（Phase 7 以降）
- 本格的 Evals 自動化（Phase 8 以降）

## 進行（Step 制）

各 Phase は `roadmap.md` の **Step 表**に従う。Step ごとに Learning Gate（理解確認）→ Build → Reflect を行う。

## Phase 0 完了条件

- [x] NestJS API がルート直下で起動する（ポート 3366）
- [x] Docker Compose で PostgreSQL + pgvector が起動する（ポート 5436）
- [x] `GET /health` / `GET /health/db` が仕様どおり動作
- [x] DB 停止状態で `npm run test:e2e` が通る
- [x] `npm run lint` がエラー 0
- [x] Node.js 24.18.0 を `.nvmrc` / `engines` で固定
- [x] README に Quick Start 手順がある
- [ ] Phase Gate で構成を説明できる（Step 0.1〜0.6 完了扱い）

## Phase 1 進行（Step 表は roadmap.md）

| Step | 内容                                | 状態 |
| ---- | ----------------------------------- | ---- |
| 1.1  | ドメイン設計（`db-design.md` 確定） | ✅   |
| 1.2  | スキーマ + migrate                  | ✅   |
| 1.3  | 読み取り API                        | ✅   |
| 1.4  | Tool 契約（`tools.md`）             | ⬜   |
| 1.5  | Tool 実行 API                       | ⬜   |

## Phase 1 完了条件（Step 1.1〜1.5 完了時）

- [x] 最小ドメインスキーマが DB に適用されている
- [ ] レース情報取得 Tool が定義・実行できる
- [ ] Tool 失敗時の挙動が仕様化されている
- [x] `db-design.md` が確定している
- [ ] `tools.md` が確定している
- [ ] Phase Gate で Tool と DB の責務を説明できる
