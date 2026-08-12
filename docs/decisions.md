# decisions.md

## ADR-0001: 新規リポジトリで開始する

- 日付: 2026-07-25
- 内容: `llm_backend` とは別に新規ディレクトリで開始する
- 理由:
  - 学習プロジェクトの方針転換を明確に分離するため
  - 既存実装の試行錯誤と新方針を混在させないため
- メリット:
  - 学習フェーズ単位で履歴が明確になる
  - rules/docs を最初から設計意図に合わせられる
- デメリット:
  - 初期セットアップの作業が重複する

## ADR-0002: 初期 LLM は Ollama + Qwen を採用する

- 日付: 2026-07-25
- 内容: 初期 Provider を Ollama + Qwen とする
- 理由:
  - ローカル中心でコストを抑えて学習できるため
  - Provider 抽象化の検証を早期に行えるため
- メリット:
  - モデル切替の検証がしやすい
  - ランニングコストを低く保てる
- デメリット:
  - クラウドモデルとの差分検証は後続フェーズで必要

## ADR-0003: Linter は ESLint + Prettier を採用する

- 日付: 2026-07-25
- 内容: Biome は採用せず、ESLint + Prettier を基準にする
- 理由:
  - NestJS/TypeScript で一般的な構成のため
  - 既存 `llm_backend` から設定知見を流用しやすいため
- メリット:
  - 学習資料や事例が多い
  - ルール拡張がしやすい
- デメリット:
  - 設定ファイルが複数になりやすい

## ADR-0004: docs は必要フェーズで作成する

- 日付: 2026-07-25
- 内容: 初回は docs 5 ファイルのみ作成し、残りは該当 Phase で追加する
- 理由:
  - 空テンプレート先行は学習効率を下げるため
  - 個人学習では「必要時に設計」を優先したいため
- メリット:
  - 更新コストを最小化できる
  - 各フェーズで具体性の高い docs を作れる
- デメリット:
  - 全体の見通しは roadmap を必ず参照する運用が必要

## ADR-0005: 対話型・Phase Gate 進行を採用する

- 日付: 2026-07-25
- 内容: 各フェーズを停止ポイントで区切り、明示承認ベースで進める
- 理由:
  - 学習理解を確認しながら進めることが最優先のため
  - エージェントの先走りによる設計逸脱を防ぐため
- メリット:
  - フェーズごとに理解度を検証できる
  - 判断の透明性が上がる
- デメリット:
  - 実装スピードは下がる

## ADR-0006: Backend 単体レイアウトで開始する

- 日付: 2026-07-25
- 内容: Phase 0 はルート直下に NestJS API のみ配置する（モノレポ化しない）
- 理由:
  - Phase 0 成果物に Frontend が含まれないため
  - 必要 Phase で `apps/web` 等を追加する方が学習コストが低いため
- メリット:
  - 初期セットアップが単純
  - docs/rules とコードの対応が明確
- デメリット:
  - Frontend 追加時にディレクトリ再編が必要になる可能性

## ADR-0007: ローカルポートを llm_backend と分離する

- 日付: 2026-07-25
- 内容: API `3366`、PostgreSQL `5436` をデフォルトとする（Plan 上は 5435 だったが、ローカルで 5435 が他プロジェクト使用中のため 5436 に変更）
- 理由:
  - 参考実装 `llm_backend`（3355 / 5434）と並行開発できるため
- メリット:
  - 両プロジェクトを同時起動できる
- デメリット:
  - ポート番号を覚える必要がある

## ADR-0008: Phase 0 では DB 接続確認のみ行う

- 日付: 2026-07-25
- 内容: Phase 0 は `SELECT 1` による接続確認まで。スキーマ定義・migrate は Phase 1
- 理由:
  - 基盤起動とドメインモデル設計を分離するため
  - `llm_backend` 由来の起動時 migrate 自動実行を Phase 0 に持ち込まないため
- メリット:
  - Phase 1 でスキーマを十分に議論してから適用できる
- デメリット:
  - Phase 0 時点ではテーブルが存在しない

## ADR-0009: Node.js 24.18.0（Active LTS）を採用する

- 日付: 2026-07-25
- 内容: Node.js 24.18.0 を Volta / `.nvmrc` / `engines` で固定する
- 理由:
  - 2026-07 時点の Active LTS 最新 patch であるため
  - `llm_backend` の `@types/node ^24` と整合するため
- メリット:
  - 再現性が高い
  - LTS サポート期間内
- デメリット:
  - Volta 未使用環境では `.nvmrc` 等のセットアップが必要

## ADR-0010: North Star ベースの Phase 再設計

- 日付: 2026-07-27
- 内容: ロードマップを「理解の積み上げ順」から「サービスを一歩ずつ完成させながら学習する順」に再設計する
- 理由:
  - 最終ゴールをマルチエージェント意思決定支援サービスとして明確化したため
  - 各 Phase を North Star のサービス機能に対応付け、学習とプロダクト成長を両立するため
- 主な変更:
  - `docs/north-star.md` を正本として追加
  - Tool Calling を Phase 1 に前倒し（レース情報取得）
  - 旧 Phase 1（ドメイン CRUD）は Phase 1 の Tool データ層に統合
  - 旧 Phase 2（LLM Provider）は Phase 2 に統合
  - Frontend を Phase 10 として明示
- メリット:
  - モチベーションと設計判断の軸がぶれにくい
  - Phase 完了時にユーザー価値が増える
- デメリット:
  - 旧 `roadmap.md` と Phase 番号の対応が変わる
  - Phase 1 Plan を新方針で作り直す必要がある
- 旧ロードマップ: 本 ADR 以前の Phase 0〜13 定義は superseded（Phase 0 実装は維持）

## ADR-0011: パッケージマネージャーを pnpm に統一する

- 日付: 2026-07-27
- 内容: npm から pnpm に統一し、`pnpm-lock.yaml` を正とする
- 理由:
  - ローカル開発環境が pnpm 中心のため
  - ロックファイルの再現性を一本化するため
- 固定方法:
  - `package.json` の `packageManager: pnpm@10.25.0`（Corepack / CI 向け）
  - `volta.pnpm: 10.25.0`（Volta 利用者向け）
- メリット:
  - Node / pnpm ともにプロジェクト単位で再現可能
- デメリット:
  - npm 前提の手順・資料との差分が出る

## ADR-0013: ロードマップを Race Agent Development（Part 1）に再スコープする

- 日付: 2026-07-30
- 内容: `roadmap.md` の対象を「単体 Race Agent の完成と継続改善サイクル」に絞り、Persona Design / Multi-Agent / Agent Orchestration / Frontend / Optimization / Production / Polish を `roadmap-part2.md`（将来）へ移動する
- 理由:
  - 現在の学習・実装目的に対して旧ロードマップ（Phase 0〜13）の範囲が広すぎたため
  - 「最終サービス」を一度に狙うより、「単体 Agent の予想・買い目・理由生成 + 評価による改善サイクル」を先に完成させる方が学習と成果物の対応が明確になるため
  - Evaluation を技術要素ではなく最重要成果物（LLM Judge・回帰テスト・Prompt 改善・継続改善 Workflow）と位置付け直すため
- 主な変更:
  - 新 Phase 構成（8 Phase）: 0 基盤 → 1 情報取得 → 2 順位予想 → 3 理由説明 → 4 会話継続 → 5 RAG → 6 Workflow → 7 評価 → 8 改善サイクル完成
  - 旧 Phase 2（Structured Output）を新 Phase 2（順位予想）・新 Phase 3（理由説明）に分割
  - 旧 Phase 8（Evaluation）を新 Phase 7（評価できる）・新 Phase 8（改善サイクル、LLM Judge/回帰テスト等を新規追加）に拡張
  - 旧 Phase 3, 7, 9, 10, 11, 12, 13 を `roadmap-part2.md` へ全面移動（削除ではない）
  - `docs/north-star.md` の Phase Mapping 表を Part 1 / Part 2 の2段構成に更新（Vision・Design Principles は変更なし）
- メリット:
  - ロードマップを見れば「Race Agent が今どこまで育ったか」が一目で分かる
  - Part 1 完了時点で「予想 → 評価 → 改善」の閉じたサイクルという明確な完成状態を持てる
  - Part 2（Persona・Multi-Agent・チャット UX）は Part 1 の成果物を土台にあらためて Plan 化できる
- デメリット:
  - 旧 `roadmap.md` の Phase 番号・対応表と一致しなくなる
  - Part 2 の Step 番号・詳細粒度は着手時に再設計が必要
- 旧ロードマップ: ADR-0010 時点の Phase 0〜13 定義は本 ADR により再構成（Phase 0・1・4・5・6 は内容維持のうえ番号維持、他は分割・移動）

## ADR-0014: Tool 契約は Zod + 結果オブジェクト、REST と同形データを共有する（Phase 1 Reflect）

- 日付: 2026-08-06
- 内容: Step 1.4〜1.5 で確定した Tool Calling の契約と実行方針を記録する
- 決定:
  - Tool は `list_races` / `get_race_entries` の2本。LLM 向け名は `snake_case`
  - 入出力は Zod。成功時のデータ形状は REST（`race.types.ts`）と同形
  - 失敗は HTTP ステータスではなく `{ ok: false, code, message }`（`INVALID_INPUT` / `NOT_FOUND` / `INTERNAL_ERROR`）。`POST /tools/execute` は HTTP 200 で結果オブジェクトを返す
  - `list_races` の空配列は成功。`get_race_entries` でレース不存在は `NOT_FOUND`
  - Tool 実行は `RacesService`（既存 UseCase）を呼び、ロジックを二重化しない
  - Phase 1 の seed は最小の架空データ（`pnpm db:seed`）。本物のレースデータ化は未決（下記）
- 学んだこと:
  - Tool Calling の本質は「LLM が DB を触る」ことではなく、「呼べる関数の契約を先に固定し、アプリが実行して結果を返す」こと
  - Phase 1 完了時点では LLM からはまだ呼べない。契約と実行口（API）の土台まで
- 未決 / 次に検討:
  - seed を本物のレース情報に近づけるか（出典・ライセンス・手動投入 vs 取り込みスクリプト）。Phase Gate 後または Phase 2/7 前に方針決定する
- メリット:
  - LLM 接続前に失敗契約まで検証できる
  - Provider 差し替え時も Tool 契約を再利用しやすい
- デメリット:
  - REST と Tool で成功時の形を揃えたため、将来どちらかだけ変えたいときに同期コストが出る

## ADR-0012: Phase 内 Step 進行を導入する

- 日付: 2026-07-28
- 内容: 各 Phase を Step に分割し、Step ごとに Learning Gate → Build → Reflect で進める
- 理由:
  - Plan Review だけでは学習にならないため
  - 小さな成果物と理解確認を繰り返す方が North Star の「サービスを一歩ずつ完成」に合うため
- ルール:
  - **Learning Gate**（Build 前の理解チェック）を必須とする
  - `/review-plan` は毎 Step 必須にせず、大きい Step / Phase umbrella Plan のみ
  - Step 表は `docs/roadmap.md` に Phase 0〜13 一括で定義
- メリット:
  - 学習と実装のリズムが明確
  - Phase 1 から段階的に着手できる
- デメリット:
  - roadmap / Plan の記述量が増える

## ADR-0017: git commit 前のレビューゲートをプロジェクトフックに統合する

- 日付: 2026-08-12
- 内容: このリポジトリの `.cursor/hooks/deny-dangerous-commands.sh` に、`git commit` 実行前のレビューゲートを追加する。未レビューの staged diff は commit を deny し、`/review-bugbot` と `/review-security` の実施後に `.cursor/hooks/mark-reviewed.sh` でマーカー記録した場合のみ許可する
- 決定:
  - 適用範囲は `project_only`（プロジェクトレベルフックのみ）。`~/.cursor/hooks/*` のユーザーレベル設定は変更しない
  - 判定は staged diff の SHA-256 ハッシュ一致のみ（TTL なし）
  - `git merge` の deny と `git push` / `git reset --hard` / `git rebase` / `git clean` / `git branch -D` / `git stash drop|clear` の ask をプロジェクトフックから撤廃する
  - 既存の terraform / drizzle-kit / db:* / kubectl / helm / gcloud / docker volume / gh pr のルールは維持する
- 理由:
  - 同一イベントで複数hookを並べた場合の同一ソース内マージ挙動が未文書化のため、既存1スクリプトへ統合して挙動を明確化したい
  - commit 前レビューゲートを導入することで、現在フェーズでは git 操作の細かい抑止よりも「変更内容レビューの強制」を優先できる
  - ユーザーレベルフックを触らないことで、他リポジトリへの影響を避けられる
- メリット:
  - このリポジトリで「レビュー→修正→再レビュー→commit」の運用を機械的に強制できる
  - staged diff が変われば自動で再レビュー要求になるため、レビュー後の変更漏れを防げる
  - 他リポジトリの既存運用は維持できる
- デメリット:
  - `failClosed: true` のフックにロジックが増えるため、将来のスクリプト不具合時に shell 実行が広くブロックされるリスクがある
  - レビュー完了後に `mark-reviewed.sh` 実行を忘れると commit が通らない運用負荷がある
- 意図的トレードオフ（Security Review Medium として検出済み・現状採用）:
  - `mark-reviewed.sh` はレビュー実行の暗号的証明ではなく、エージェント協調のための自己宣言マーカーである
  - このリポジトリでは Project > User により、ユーザーレベル hook の git push/merge 等の抑止が実質無効化される（個人開発フェーズの方針。運用段階で再制限する）
