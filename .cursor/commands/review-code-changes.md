# コードレビュー（5レビュワー統合）

## Usage

```bash
/review-code-changes 123   # PR #123 の差分をレビュー
/review-code-changes       # 現在ブランチの差分をレビュー
```

## 目的

- bugbot / security-review / 3モデル（GPT-5.3 Codex, Sonnet 5, Grok 4.6）の結果を、重複除去した 1 つの表に統合する
- コード品質だけでなく、サービス機能（North Star / roadmap / ADR 整合）もレビューする

---

## 第1層: 汎用コア（プロジェクト非依存）

### 1) 差分取得

- PR番号があれば `gh pr diff <番号>`
- 省略時は `git diff <base>...HEAD`
  - base は `git symbolic-ref refs/remotes/origin/HEAD` を優先、失敗時は `origin/main`

### 2) 3モデル並列レビュー

`generalPurpose` サブエージェントを 1 メッセージで並列起動する。

- `gpt-5.3-codex`
- `claude-sonnet-5-thinking-medium`
- `cursor-grok-4.6-xhigh-fast`

各モデルへ同一のレビュー観点・判定基準を渡し、以下列で返させる。

- 影響度 / 確信度 / ファイル:行 / 指摘 / 直さないと何が起きるか / 推奨対応 / 検出元

### 3) 影響度と確信度

- 影響度
  - 高: データ破壊、評価リーク、公開契約破壊、Phaseスコープ逸脱
  - 中: 規約違反、保守性低下、将来バグ誘発
  - 低: 体裁、表記ゆれ、実害のない重複
- 確信度
  - 確実: diff と引用行から断定可能
  - 推定: コード読解はできるが実行時挙動依存
  - 疑い: 根拠が弱い

### 4) 5レビュー統合ルール

- bugbot / security-review / 3モデル結果を最終的に 1 表へ統合
- 同一ファイル・同一行・同一趣旨は 1 行へ集約し、検出元を併記
- 影響度語彙を正規化
  - bugbot / security-review: Critical/High=高, Medium=中, Low=低
- 1モデルのみ + 確信度「疑い」はノイズとして除外
- 既存コード由来で diff が直接導入していない問題は影響度を 1 段下げる

---

## 第2層: リポジトリ適応（実行時に組み立て）

実行時に次を読み、プロジェクト固有観点を組み立てる。

- `.cursor/rules/`
- `docs/north-star.md`
- `docs/roadmap.md`
- `docs/decisions.md`
- `.cursor/plans/`（進行中 plan がある場合）

### 必須チェック（プロジェクト固有）

- レイヤー責務・依存方向（Domain が Infrastructure 詳細を知らない）
- LLM 呼び出しが Provider interface 経由か
- Structured Output のスキーマ検証漏れ
- LLM 失敗時挙動が ADR と整合（本リポでは ADR-0022: リトライせず `LLM_FAILED`）
- テスト配置規約（実装と同ディレクトリ、`*.spec.ts` / `*.e2e.spec.ts`）

### 必須チェック（サービス機能観点）

- 変更が対象 Phase/Step 成果物に寄与しているか
- Phase の「含めないもの」を先取りしていないか
- North Star 原則（Provider抽象化、On Demand Agent、Human in the Loop 等）を壊していないか
- 評価リークと推論ログ欠落がないか
- ドメインルール（JRA平地のみ等）を壊していないか

---

## 付録: 本リポ固有の具体例（昇格時に差し替え）

- 時刻/エンコーディング/数値: JST境界、年跨ぎ、euc-jp、浮動小数
- NestJS固有: DIスコープ、モジュール境界、例外とHTTPステータス
- 外部I/O: 1秒間隔、指数バックオフ、恒久失敗と一時失敗の区別
- 可観測性: 秘匿値混入防止、原因追跡可能なログ
- 移行漏れ: ADR・docs・設定の更新漏れ

---

## 出力形式

最終出力は必ず次の列順を守る。

| 影響度 | 確信度 | ファイル:行 | 指摘 | 直さないと何が起きるか | 推奨対応 | 検出元 |
| ------ | ------ | ----------- | ---- | ---------------------- | -------- | ------ |

- 影響度の降順（高→中→低）で並べる
- 高・中は修正必須、低は任意
