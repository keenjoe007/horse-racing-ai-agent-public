# architecture.md

North Star: `docs/north-star.md`

## 設計原則

- ベンダーロックインを避けるため、LLM 利用は Provider 経由に限定する
- 競馬ドメイン実装と LLM / Agent 実装を分離し、Phase ごとに増築可能にする
- **Conversation First**: 機能は最終的にチャット経由で提供する（Phase 10）
- **On Demand Agent**: 必要な Agent だけを起動する（Phase 7, 9）
- 実装前後の対話プロセスを rules と docs で固定する

## レイヤー構成

1. **Interface Layer**
   - Controller、DTO、Validation
   - Phase 10: チャット UI（Frontend）
2. **Application Layer**
   - UseCase / Service（フロー制御、Orchestration、依存注入）
3. **Domain Layer**
   - ドメインモデル、Persona 定義、業務ルール
4. **Infrastructure Layer**
   - Repository、DB、LLM Provider、Tool 実装、Vector 検索

## 主要コンポーネント（段階導入）

| コンポーネント                       | Phase | 役割                      |
| ------------------------------------ | ----- | ------------------------- |
| `ApiController`                      | 0     | HTTP リクエスト受付       |
| `DatabaseModule`                     | 0     | DB 接続                   |
| `RaceTool` / Tool Registry           | 1     | レース情報取得            |
| `LlmProvider` / Factory              | 2     | LLM 抽象化                |
| `PersonaService`                     | 3     | Persona 切替・Prompt 束ね |
| `ConversationMemory`                 | 4     | 会話履歴                  |
| `VectorRepository`                   | 5     | RAG 検索                  |
| `InferenceWorkflow`                  | 6     | 推論パイプライン          |
| `MultiAgentCoordinator`              | 7     | On Demand Agent 起動      |
| `EvaluationService`                  | 8     | 回答品質評価              |
| `Orchestrator` (Supervisor / Editor) | 9     | 要約・合議・レビュー      |
| `Chat UI`                            | 10    | Conversation First UI     |

## データフロー（Phase 0 時点）

```mermaid
flowchart LR
  client[Client] --> controller[ApiController]
  controller --> appService[ApplicationService]
  appService --> databaseModule[DatabaseModule]
  databaseModule --> postgres[PostgreSQL_pgvector]
```

## データフロー（North Star 完成形・目標）

```mermaid
flowchart TB
  user[User] --> chatUI[ChatUI]
  chatUI --> orchestrator[Orchestrator]
  orchestrator --> personaAgent[PersonaAgent]
  personaAgent --> tools[Tools]
  personaAgent --> rag[RAG]
  personaAgent --> llmProvider[LlmProvider]
  tools --> postgres[PostgreSQL]
  rag --> postgres
  personaAgent --> memory[ConversationMemory]
```

## 対話型進行フロー（開発プロセス）

```mermaid
flowchart LR
  discuss[Discuss] --> plan[Plan]
  plan --> review[PlanReview]
  review --> approve[UserApprove]
  approve --> implement[Implement]
  implement --> selfReview[SelfReview]
  selfReview --> phaseGate[PhaseGateDialog]
```

## 責務分離の指針

- Provider 依存コードは Infrastructure に閉じ込める
- Application 層は Provider 実装詳細を知らない
- Domain 層は LLM の SDK 型を参照しない
- Persona は Domain / Application 境界で定義し、Infrastructure の Tool / Provider を注入する

## Phase 別拡張方針

- Phase 0: API + DB 接続 + docs/rules
- Phase 1: ドメイン DB + Tool Calling
- Phase 2〜3: Provider + Structured Output + Persona
- Phase 4〜6: Memory + RAG + Workflow
- Phase 7〜9: Multi-Agent + Evaluation + Orchestration
- Phase 10: Frontend チャット UI

詳細設計は各 Phase の Plan 承認後に更新する。
