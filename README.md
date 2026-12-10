# Horse Racing AI Agent Project

> [!IMPORTANT]
> この公開版リポジトリには、netkeiba 由来の取得コード・取得データ（HTML fixtures / survey JSON）を含めていません。`ingest:*` は公開版向けのダミー `RaceDataSource` を使って動作します。

**North Star:** 複数の AI エージェントと対話しながら、ユーザー自身が納得できる意思決定を支援するマルチエージェントサービス（競馬は最初のドメイン）。

詳細は [`docs/north-star.md`](docs/north-star.md) を参照。

## このリポジトリの目的

- North Star に沿ってサービスを一 Phase ずつ完成させながら LLM / Agent 技術を学ぶ
- Conversation First / Persona First / On Demand Agent / Human in the Loop を実践する
- Provider パターンで LLM ベンダーロックインを避ける
- フェーズごとに Phase Gate で理解と成果を確認する

## 技術スタック

- Frontend: React, TypeScript, Tailwind CSS, shadcn/ui（Phase 10）
- Backend: NestJS, TypeScript
- Database: PostgreSQL, pgvector
- 初期 LLM: Ollama, Qwen（Phase 2 以降）
- 将来対応: OpenAI, Claude, Gemini

## Prerequisites

- Node.js **24.18.0**（[Volta](https://volta.sh/) 推奨。`.nvmrc` あり）
- pnpm **10.25.0**（`package.json` の `packageManager` / Volta で固定）
- Docker / Docker Compose

```bash
volta install node@24.18.0
volta install pnpm@10.25.0
```

Volta 未使用の場合は [Corepack](https://nodejs.org/api/corepack.html) で pnpm を有効化する。

```bash
corepack enable
corepack prepare pnpm@10.25.0 --activate
```

## Quick Start（Phase 0）

```bash
# 1. 依存関係
pnpm install

# 2. 環境変数（任意。未設定時は .env.example と同じデフォルト）
cp .env.example .env

# 3. DB 起動（ポート 5436）
docker compose up -d

# 4. API 起動（ポート 3366）
pnpm run start:dev
```

### 動作確認

```bash
curl http://localhost:3366/health
curl http://localhost:3366/health/db
pnpm run test:e2e
pnpm run lint
```

エンドポイント一覧の手動確認は [`requests.http`](requests.http)（REST Client）でも実行できる。

### Phase 1 API（読み取り・Step 1.3）

| Method | Path                     | 説明                    |
| ------ | ------------------------ | ----------------------- |
| `GET`  | `/races`                 | レース一覧              |
| `GET`  | `/races/:raceId/entries` | 出走表（馬・騎手 JOIN） |

```bash
curl http://localhost:3366/races
curl http://localhost:3366/races/<race-uuid>/entries
```

### Phase 1 Tool API（Step 1.5）

```bash
# Tool 実行 API（バックフィル済みのデータを利用）
curl -X POST http://localhost:3366/tools/execute \
  -H "Content-Type: application/json" \
  -d '{"name":"list_races","input":{}}'
```

## 公開版の ingestion 動作確認

公開版ではダミーデータソースを使って取り込み処理のフローを確認できます。

```bash
# 事前に DB を起動してマイグレーションを適用する
docker compose up -d
# drizzle migration はプロジェクト運用ルールに従って手動で適用

# サンプルデータ取り込み（過去の年月を指定）
pnpm run ingest:result -- --from 2024-05 --to 2024-05
pnpm run ingest:entry
```

## 進め方（Step 進行）

Phase 内は **Step** 単位で学習 → 理解確認 → 実装 → 振り返りを繰り返す。  
詳細は [`docs/roadmap.md`](docs/roadmap.md) の Step 表を参照。

## 進め方（対話型進行プロトコル）

1. 相談・要件整理
2. Plan 作成（`north-star.md` / `roadmap.md` と整合）
3. Plan Review
4. ユーザー承認
5. 実装
6. Self Review
7. Phase Gate 対話
8. 次 Phase へ

各ステップで停止し、明示的な指示があるまで次へ進みません。

## docs

- [`docs/north-star.md`](docs/north-star.md) — ビジョン・設計原則・Phase 概要（**正本**）
- [`docs/roadmap.md`](docs/roadmap.md) — Phase 詳細・完了条件
- [`docs/requirements.md`](docs/requirements.md) — 機能・非機能要件
- [`docs/architecture.md`](docs/architecture.md) — 技術構成
- [`docs/db-design.md`](docs/db-design.md) — DB ドラフト
- [`docs/ingestion.md`](docs/ingestion.md) — 公開版の取り込みフロー
- [`docs/decisions.md`](docs/decisions.md) — ADR

Phase 専用 docs（`tools.md`, `prompt-design.md`, `personas.md`, `rag.md`, `evals.md`）は該当 Phase の Plan 前に作成する。
