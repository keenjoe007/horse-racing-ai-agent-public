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

## ADR-0015: netkeiba 定期取り込み基盤の設計を採用する

- 日付: 2026-08-12
- 内容: netkeiba（KeibaScraper）から実データを取り込み、予想入力と評価用着順を継続的に更新する基盤を `src/ingestion` に追加する
- 決定:
  - 実行は HTTP サーバから分離し、`src/ingestion/main.ts` + `NestFactory.createApplicationContext()` の CLI とする
  - 取得元は `RaceDataSource` interface 経由に固定し、初期実装は `PythonRaceDataSource`（`scripts/netkeiba/fetch.py` を subprocess 実行）にする
  - 冪等性は `races.source_race_id` / `horses.source_horse_id` / `jockeys.source_jockey_id` の自然キー + upsert で担保する
  - 取り込みは entry / result の2段に分け、`entry_ingested_at` / `result_ingested_at` で進捗を管理する
  - 差分取得は2経路に分ける
    - 定期: entry は「未登録 or 7日以内かつ当日未取得」、result は「DB 起点で `race_date < today(JST)` かつ `result_ingested_at IS NULL`」
    - 一括（`--from` / `--to`）: race_list 起点で「未登録 or `result_ingested_at IS NULL`」
  - 障害競走と JRA 以外の開催を除外する（取り込み対象は平地 JRA のみ）
  - result 取り込みでは `rank = null` 行を starters から除外し、結果に存在しない馬の entry を削除して「出走した馬」だけ残す
  - `birth_date` は廃止し `birth_year` に統一する（`birth_year = race_year - age`、対象は 2001 年以降）
  - `horse_race_entries.rank` は保存するが Tool 出力には含めない（評価リーク防止）
- 理由:
  - Phase 2（順位予想）の入力を seed 依存から実データへ切り替えるため
  - Phase 7（Evaluation）で本物の着順を答え合わせに使うため
  - API サーバとバッチ実行を分離し、将来のジョブ実行環境へ移行しやすくするため
- メリット:
  - 再実行可能で、部分失敗を次回実行で自然回復できる
  - Provider/取得手段の差し替えが `RaceDataSource` 境界内に閉じる
  - レース前後で必要データを段階的に取り込める
- デメリット:
  - Python 実行環境（venv / keibascraper）を運用対象に追加する必要がある
  - スクレイピング元の仕様変更に影響を受ける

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

## ADR-0016: netkeiba 取得実装を Python subprocess から TypeScript ネイティブへ置き換える

- 日付: 2026-08-12
- 内容: `scripts/netkeiba/fetch.py` + `PythonRaceDataSource` を廃止し、`scripts/netkeiba/fetch.ts` + `NetkeibaScraperDataSource` に置き換える
- 決定:
  - `RaceDataSource` interface は維持し、`IngestionService`/`IngestionRepository` は変更しない
  - スクレイパーは `scripts/netkeiba/` 配下で完結させ、`@nestjs/*` や DB 実装へ依存させない
  - `fetch.ts` の CLI 契約（`race-list` / `entry` / `result`、stdin・stdout JSON、1秒間隔、指数バックオフ3回）は従来と同等に保つ
  - 注記（公開版）: `scripts/netkeiba/fixtures` / `survey` は公開版リポジトリには含めない
  - parser の回帰検証は `scripts/netkeiba/fixtures/*.html` と `scripts/netkeiba/survey/*.json` の比較で行う
  - `db.netkeiba.com` の `euc-jp` を含むため、HTTP レスポンスは charset を見て復号する
- 理由:
  - venv / `jq` C拡張ビルドといった Python 依存を無くし、Node 実行環境に一本化するため
  - 将来 `scripts/netkeiba/` を OSS として切り出す際の障壁を下げるため
  - 取得手段を TypeScript に揃え、保守対象を単一言語に集約するため
- メリット:
  - ローカルセットアップが軽くなる（Node のみ）
  - 既存の TypeScript lint/test/typecheck の枠組みに統合できる
  - 取得ロジックの将来切り出しが容易になる
- デメリット:
  - `db.netkeiba.com` 側レイアウト変更（列追加等）への追従コストが増える
  - 本番向けの事前コンパイル導線は別途設計が必要（現状は `ts-node/register` 実行）

## ADR-0018: result 取り込みの恒久的失敗（中止レース等）は Phase 2 Provider 完成後に LLM 判定へ回す

- 日付: 2026-08-13
- 背景:
  - `--from 2024-01` の一括バックフィルで 8 件のレースが `required field missing: result.race.race_number` で失敗した
  - 実態は落雷・降雨・積雪による JRA のレース取りやめで、着順が存在しないため再フェッチしても解決しない（ニュース記事で裏取り済み、パイプライン自身は原因を判別していない）
  - 現状の `entry_ingested_at` / `result_ingested_at` は「成功時刻」のみを表し、「未来のレース」「中止」「一時的な取得失敗」を区別できない。加えて中止レースはパース失敗のため `races` 行自体が作られない
- 決定:
  - 恒久的失敗の判定は Phase 2（LLM Provider 完成）後に着手する。Phase 1 Gate → Phase 2 Provider 完成 → その最初の利用例として ingestion 拡張を積む、の順序を守る
  - 列設計は `cancelled_at` のような原因限定の列ではなく、`errored_at` + `errored_reason`（生エラー + 判定材料）という抽象度で持たせる方向とする
  - 二段構えとする: ① fetch 失敗時は原因を判定せず `errored_at` / `errored_reason` を記録するだけ、② 次回実行時に Structured Output で `{ retryable: boolean, reason: string }` を LLM に判定させ、`retryable: false` のものだけ以後の対象から除外する
  - 呼び出し対象は「result が確定しないまま日数が経ったレース」のみとし、全件呼び出しはしない（今回時点で対象は 8/8607 件）
- 未決 / 次に検討:
  - LLM 判定に何を渡すか（エラーメッセージのみでは原因不明。day-list の行テキストや取得済み HTML 断片を含める必要がありそう）
  - `errored_reason` を人間が読める形で溜めるログ/列の形式
  - 中止レースの `races` 行をどう作るか（day-list 由来の断片情報だけで NOT NULL 列を埋められるか）
- 優先度: 低（バックフィル済みの 8 件は着順が存在しないため、放置しても評価用データとしては支障がない）

## ADR-0019: 初期 LLM Provider を Ollama/Qwen から OpenAI(GPT-5.6 Terra) に変更する

- 日付: 2026-08-13
- 背景:
  - Phase 2 Step 2.1 着手前にローカル環境で Ollama をインストールし `qwen2.5:7b`（Q4量化・4.7GB）を pull・動作確認した
  - 開発機は 16GB メモリ / 10コアで、7Bモデルのロードが想定より大きくメモリを消費し、IDE・Docker（Postgres）と同時稼働時の負荷が気になるレベルだった
  - 予算を確認したところ、月5000円（≒$33）まで許容できることが分かった。この予算枠であれば OpenAI/Gemini/Claude いずれのクラウドAPIも、開発中の呼び出し頻度（1回あたり2,000 in/500 out token 換算）で数千回/月まで収まり、コストは実質的に決定要因にならないと判断した
- 決定:
  - 初期 Provider を Ollama/Qwen から OpenAI（`gpt-5.6-terra`）に変更する。Ollama はローカル前提の運用負荷（メモリ消費）を理由に初期実装対象から完全に外す（将来 Provider の候補としては残る）
  - モデルは精度とコストのバランスを重視し、フロンティア級の `gpt-5.6-sol`（$5.00/$30.00 per 1M）ではなく、バランス型の `gpt-5.6-terra`（$2.00/$12.00 per 1M）を選定した
  - OpenAI Platform 側で Spend Alert（50%=$16.5, 75%=$25 目安）と Hard Spend Limit（$33/月）を設定し、想定外の呼び出しでも予算超過を防ぐ
  - API Key は `.env`（`OPENAI_API_KEY` / `OPENAI_MODEL`）で管理し、リポジトリにコミットしない
- 理由:
  - `LlmProvider` interface で抽象化してあるため、Provider の変更は `Application`/`Domain` 層に影響しない（`llm.mdc` の設計方針通り）
  - ローカルLLMのリソース制約よりも、予算内に収まるクラウドAPIの方が学習・開発サイクルを妨げないため
- 影響:
  - `.cursor/rules/llm.mdc` の「初期 Provider は Ollama/Qwen」を「初期 Provider は OpenAI（GPT-5.6 Terra）」に変更
  - `.cursor/plans/phase-2/umbrella.plan.md` の Step 2.1 成果物・Infrastructure・影響範囲・やらないこと を OpenAI 前提に更新
- 優先度: 高（Step 2.1 の実装方針に直結するため、Phase 2 着手前に確定が必要）

## ADR-0020: Step 2.2 の順位予想は「全馬の順位」を出力契約とし、シミュレーション構想は Phase 7 以降に保留する

- 日付: 2026-08-14
- 背景:
  - Step 2.2（順位予想の入出力契約）を検討中、「同じ馬場条件で擬似的にレースを最低100回シミュレーションし、
    実際のレース展開に近そうな評価関数で上位5回を選び、その中央値・平均値等から予想する」という将来構想が出た
  - この構想は的中率向上に有効そうだが、`docs/roadmap.md` の Phase 2 スコープ（Tool 結果をそのまま LLM に渡し、
    1 回の Provider 呼び出しで構造化順位予想を返すだけ）を大きく超える。評価関数・シミュレーションエンジンは
    Domain 層の新規コンポーネントであり、Phase 7（Evaluation）以降でなければ評価軸自体が定まらない
  - 「予想に使う頭数は 3 頭か 5 頭か全頭か」は、この評価軸が決まらないと根拠を持って決められない
- 決定:
  - Step 2.2 の出力契約は「予想に使う頭数を今決めない」ため、出走馬全員の順位を返す形にする
  - シミュレーション + 評価関数による予想ロジックの高度化は Phase 2 では着手しない。Phase 7（Evaluation）で
    評価軸（的中率・妥当性）を定義した後、そのロジックの是非・要否を再検討する
- 理由:
  - 全馬順位を出力契約にしておけば、後で評価軸が決まって「上位 N 頭で十分」と分かっても、既存データを
    スライスするだけで済み、出力契約・スキーマの再設計が不要になる（先送り可能な決定を先送りする）
  - 賞金対象（着順 5〜6 位程度、出走数により変動）等の実務的な参考値はあるが、それを N の根拠にするのは
    Phase 7 の評価軸議論を経ていないため時期尚早
- 未決 / 次に検討:
  - シミュレーションエンジンをどの層（Domain / 新規 Infrastructure）に置くか
  - 評価関数の具体的な軸（レース展開の再現度をどう定量化するか）
  - LLM 呼び出し回数が増える場合の予算（ADR-0019 の Hard Spend Limit）との整合
  - 入力データの拡張も同様に保留する: 斤量・馬体重はスクレイピング済みだが DB 未保存・Tool 未公開、
    オッズはスクレイピング自体が未実装（取得タイミングを誤るとレース結果の事後情報漏洩になり得るため
    設計論点が別途必要）。いずれも Phase 7 の評価軸が定まった後、必要性を判断してから着手する
- 優先度: 低（Phase 2 の実装には影響しない。Phase 7 着手時に再検討する）

### 追記（2026-08-25、Phase 3 相談時）

- 背景:
  - Phase 3（買い目提案）の設計中、最終的に追いたい KPI は「的中率」ではなく**還元率**（オッズが示す市場の暗黙確率と、モデルが評価する馬の実力の数値化との差分＝エッジ）であるという方針が明確になった
  - 的中率だけを最適化する評価軸と、還元率（value betting）を最適化する評価軸は根本的に異なる。的中率は「1着を当てたか」だけを見るが、還元率は「市場が過小評価している馬を見つけられたか」を見る
- 影響:
  - 還元率を計算するには市場オッズが必須。上記の「オッズはスクレイピング自体が未実装」という保留は、Phase 7 の評価軸を「的中率」ではなく「還元率」で設計する場合、**Phase 7 着手より前にオッズ取得を検討する必要が生じる**可能性がある
  - Phase 3（買い目提案）の出力契約自体はこの KPI に依存しない設計にした（`betType` の選択を「順位という相対情報」から導出し、勝率・複勝率のような未検証の確信度を LLM に捏造させない）。順位予想が将来確率分布を持つように拡張されても、買い目提案のスキーマ自体は変更不要な想定
- 次に検討: Phase 7 の Learn/Discuss で、評価軸を的中率・還元率のどちらで（あるいは両方で）設計するかを確定させ、その結果に応じてオッズ取得の着手タイミングを判断する

## ADR-0021: featureブランチのpush/PR作成を承認不要にし、保護ブランチ判定はユーザーレベルhookのブラックリストへ一元化する

- 日付: 2026-08-15
- 背景:
  - 本番/develop以外のfeatureブランチであれば、pushとPR作成までエージェントの判断で進めてよいのではという提案が出た
  - `.cursor/rules/agent-boundaries.mdc`（このリポジトリのみ）を変更し、保護ブランチ（main/master/dev/develop）以外へのpush・PR作成を承認不要にした
  - 実際に動作テストしたところ、`~/.cursor/hooks/deny-dangerous-commands.sh`（ユーザーレベル、全リポジトリ共通）が `git push` をブランチ問わず無条件で deny していたため、ルール文書を変更しても実際の push は一切通らなかった
  - ADR-0017 は「Project > User の優先順位により、ユーザーレベルの git push deny は実質無効化される」と想定していたが、実測（プロジェクトhookに明示的な `allow` を追加した実験）では **deny はソースを問わず常に勝つ**ことを確認した。Cursor公式ドキュメントの優先順位（Project > User）とは異なる挙動で、Cursorコミュニティフォーラムでも既知の挙動として報告されている
- 決定:
  - プロジェクトhook側で保護ブランチ判定を持たせる方式（ADR-0017の想定）は採用しない。実装上 User の deny を Project から上書きできないため
  - 代わりに `~/.cursor/hooks/deny-dangerous-commands.sh`（ユーザーレベル）の `git push` 判定を、無条件 deny から「push先ブランチを判定し、ブラックリストなら deny、それ以外は ask」に変更する
  - ブラックリストはブランチ名の完全一致（大文字小文字を区別しない）: `main` / `master` / `dev` / `develop` / `staging` / `stg` / `stage` / `production` / `prod`
  - push先ブランチは、refspec（`local:remote`）・`--delete` 指定・ブランチ省略時（現在のブランチにフォールバック）を含めて判定する。`--all` / `--mirror` / `--tags` 等でブランチを一意に判定できない場合は安全側で deny する
  - `gh pr create` / `gh pr merge` はプロジェクトhook・ユーザーレベルhookのいずれでも変更せず、引き続き `ask` のまま維持する（`agent-boundaries.mdc` 上は feature ブランチの `gh pr create` を承認不要としているが、hook側は ask のままのため実際には確認が入る。この不一致は許容する）
- 理由:
  - ユーザーレベルhookは全リポジトリに影響するため、他プロジェクトでも同じブラックリストで最低限の保護ブランチ抑止を維持できる
  - ブランチ名の完全一致判定にすることで、`dev-taro` や `feature/main-fix` のような一見紛らわしい名前を誤ってdenyしない
- メリット:
  - featureブランチへのpushが、ユーザーの都度承認なしで（ask経由の許可のみで）行えるようになる
  - 保護ブランチへの誤push・削除pushは引き続き機械的にブロックされる
- デメリット:
  - ブラックリストに列挙していない保護的なブランチ名（プロジェクト固有の命名）は素通りしてしまう
  - push先ブランチの判定ロジック（refspec解析等）が複雑になり、将来のgitオプション追加に追従するメンテナンスコストが発生する
- 意図的トレードオフ:
  - ADR-0017の「Project > User」という前提は誤りだったため撤回する。今後 Project hook で User hook の deny を上書きする設計は行わない

## ADR-0022: Step 2.4 の推論 API は LLM 失敗時にリトライせず `LLM_FAILED` を返す

- 日付: 2026-08-23
- 背景:
  - Phase 2 Step 2.4 では「Tool 結果 → LLM → 構造化 JSON」の最短経路を実装し、Structured Output の土台を安定させることが目的
  - `OpenAiProvider.generateStructured` の失敗要因は大きく 2 種類ある
    - API リクエスト失敗（429/5xx/ネットワーク等）
    - 応答 JSON が契約違反（重複、件数不一致、存在しない horseNumber 等）
  - どちらも Step 2.4 の段階で自動リトライを入れると、遅延・コスト増・ログ複雑化が先に立ち、失敗原因の可観測性を下げる
- 決定:
  - `PredictionsService` は LLM 呼び出し失敗と Zod 検証失敗を `LLM_FAILED` に集約し、Controller から 503 を返す
  - **自動リトライは実装しない**
  - 失敗時は `Logger` に理由（例外メッセージ / Zod エラー + 生出力）を残し、運用上の再試行はクライアント側の再リクエストで行う
- 理由:
  - Phase 2 の達成条件は「推論 API が構造化出力を返せること」であり、耐障害性の最適化は Phase 2 の責務外
  - リトライは「どのエラーを何回・どの間隔で再試行するか」「冪等性・タイムアウト・料金上限をどう扱うか」を同時に決める必要があり、現時点の材料では過剰設計になりやすい
  - まずは失敗を明確に観測できる形を優先し、実データで頻度を見てから設計する方が判断精度が高い
- 未決 / 次に検討:
  - エラー分類ごとの再試行方針（例: 429/5xx のみ指数バックオフで 1〜2 回）
  - クライアント側リトライとの役割分担とタイムアウト設計
  - 失敗率・再試行率を収集するメトリクス（Phase 7 Evaluation と合わせて判断）
- 優先度: 中（Phase 2 では非実装だが、運用データが集まり次第再検討する）

## ADR-0023: push レビューゲートと PR 自動同期を導入する

- 日付: 2026-08-25
- 背景:
  - 既存のレビュー強制は commit 時（bugbot + security-review）のみで、push 後に PR 全体差分を再評価する導線がなかった
  - ADR-0017 で `git push` 抑止を撤廃しているが、同 ADR で「運用段階で再制限する」余地を残していた
  - PR body を毎回上書きすると、手書きの補足（レビュー観点、判断メモ）が消える懸念がある
  - User Rules 上はサブエージェントを原則ファーストパーティモデルで運用するが、本件ではユーザー明示指示により GPT-5.3 Codex / Sonnet 5 を併用する
- 決定:
  - `.cursor/hooks/deny-dangerous-commands.sh` に push レビューゲートを追加する
    - 対象 diff は `git diff <base>...HEAD`（base は `origin/HEAD` 優先、失敗時 `origin/main`）
    - `--dry-run` / `--delete` / タグ push はゲート対象外
    - `last-reviewed-push.json` のハッシュ一致でレビュー済み判定
  - commit / push の diff 範囲・ハッシュ計算は `.cursor/hooks/lib-review-scope.sh` に共通化する
  - `mark-reviewed.sh` は `--scope commit|push` を受ける
    - commit は `--cached` 固定（`git commit -a` はマーカー不一致で通らない、現行運用を維持）
  - push 成功後は `postToolUse` フックから `additional_context` で PR 同期手順を注入する
    - PR 未作成時は `gh pr create`
    - 既存 PR は `gh pr edit` で title/body 更新
    - body は `<!-- auto-summary:start --> ... <!-- auto-summary:end -->` のマーカー内のみ自動更新し、手書き領域は保持
  - push 時の追加レビューは 3 モデル（GPT-5.3 Codex / Sonnet 5 / Grok 4.6）を並列起動し、bugbot / security-review を含めた 5 レビュワー結果を 1 表に統合する
  - コスト運用として、月額 API 消費が $20 を超えた場合は 3 モデルを Grok 4.6 単独へ縮退する
- 理由:
  - commit 時レビューだけでは、複数コミットを束ねた PR 差分に潜む整合性問題を取りこぼすため
  - ハッシュ共通化により、ゲートとマーカーで base 解決がずれて deny ループする事故を防げるため
  - PR body マーカー更新により、自動更新と手書き情報保持を両立できるため
- メリット:
  - push 前に PR 掲載差分を機械的にレビューできる
  - PR 作成・更新の手間を削減しつつ、`gh pr create` / `gh pr edit` の ask による人間確認を維持できる
  - 5 レビュワー統合で重複指摘を抑え、修正優先度を高/中/低で一元化できる
- デメリット:
  - push ごとに追加レビューが走るため、待ち時間とトークン消費が増える
  - `git fetch` を行わない方針のため、ローカル `origin/main` が古いとレビュー範囲がずれることがある
  - `git commit -a` は運用上使えない（`git add` 前提）という制約が残る
