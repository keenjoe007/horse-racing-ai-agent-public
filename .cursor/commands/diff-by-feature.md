# 機能毎のdiff表示

## Usage

```
/diff-by-feature                                  ← HEAD 基準で modified + staged + untracked を機能毎に表示
/diff-by-feature --base main                      ← origin/main などとの差分（含むコミット済み）を機能毎に表示
/diff-by-feature --paths "src/lib/**" "infra/**"  ← 対象を絞る（スペース区切りで複数 glob、--paths は 1 回のみ）
```

このコマンドは **読み取り専用**。1ブランチに混ざった変更を機能単位にグルーピングして、順番に diff と解説をチャット上に出すための運用補助。PR 化や commit 分割はやらない。

## 入力仕様（オプション）

- `--base <ref>`: 比較元 ref。未指定時は `HEAD`（= 未コミット変更を見る）。
- `--paths <glob>...`: 1 回のみ指定可。スペース区切りで複数 glob を渡せる。

## 手順

### 1. 対象差分の洗い出し

- **既定（`--base` 未指定）**: `HEAD` を基準に **modified + staged + untracked** を対象。
  - `git status --short`
  - `git diff --stat HEAD`
  - `git ls-files --others --exclude-standard`
- **`--base <ref>` 指定時**: `<ref>...HEAD` の差分 + 未コミット差分の和集合。
  - `git diff --stat <ref>...HEAD`
  - 上記の未コミット系コマンド
- **`--paths` 指定時**: 上記出力をユーザー指定 glob で絞り込む。

### 2. 機能グループへの分類

ファイルを以下の評価順で **先勝ち** に 1 ファイル 1 グループに割り当てる。

| 優先順 | パターン | グループ |
|---|---|---|
| 1 | `prisma/**` | DB / migration |
| 2 | `src/app/api/**` | API ルート |
| 3 | `src/lib/**`, `src/workers/**` | ドメイン / バックエンド |
| 4 | `src/app/**`（API 除く） | UI |
| 5 | `infra/**` | Terraform / インフラ |
| 6 | `k8s/**` | Kubernetes |
| 7 | `.github/**` | CI |
| 8 | `docs/**` | ドキュメント |
| 9 | `*.env*`, `pnpm-lock.yaml`, `package.json`, `package-lock.json`, `yarn.lock`, root 直下の `*.config.{ts,js,mjs,cjs}` / `tsconfig*.json` / `biome.json` / `.prettierrc*` / `.eslintrc*` | 設定 / 依存 |

どれにも該当しないファイルは **「その他」** グループ。

> 実例: 過去レビューで `next.config.ts` を「その他」扱いにして取りこぼした事例あり。
> root 直下の各種 config ファイル（`next.config.ts` `tailwind.config.*` `postcss.config.*`
> `tsconfig.json` `biome.json` 等）も「設定 / 依存」に含める。
> 該当パスがどのグループに入るか曖昧な場合は、ハードルール通りユーザーに確認すること
> （今回はこの確認を怠ったことが取りこぼしの根本原因）。

### 3. 最初にグループ一覧を出す

各機能ごとに diff を出し始める前に、以下のような表で全体像を提示する：

| # | グループ名 | ファイル数 |
|---|---|---|
| 1 | DB / migration | 2 |
| 2 | API ルート | 3 |
| ... | ... | ... |

### 4. グループ毎に出力（順番に）

各グループは以下の構造で出す：

```
## <番号>. <グループ名>

**意図**
（このグループでなぜこの変更を行っているかの推定）

**対象ファイル**
- path/a
- path/b

**diff**
（後述の表示ルールに従う）

**ポイント / 注意点**
- 観点 1
- 観点 2
```

#### diff の表示ルール

- **tracked（modified / staged）**: `git --no-pager diff [<base>] -- <files>` の出力
- **untracked**: 各ファイルの内容を fenced code block で表示
- **要約モード**（後述「巨大 diff の扱い」に該当する場合）: diff 全文を出さず、行数サマリと変更要点のみ

### 5. 1 グループごとに進行確認

1 グループ出力したら、次の応答パターンでユーザーに尋ねる。

| 応答 | 動作 |
|---|---|
| `next` / 空入力 / `y` | 次のグループへ進む |
| `all` | 残りのグループを一気に出す |
| `skip` | 現グループ以降をスキップして次へ |
| `stop` / `n` | ここで終了 |
| `jump N` | N 番目のグループへジャンプ |

## 巨大 diff の扱い

以下のいずれかに該当するファイルは **diff 全文を展開せず**、行数サマリ＋変更要点だけを出す。

- 追加 + 削除の合計が **400 行以上**
- 自動生成 / ロック系
  - `pnpm-lock.yaml`, `package-lock.json`, `yarn.lock`
  - `*.snap`
  - `.next/**`, `dist/**`
  - その他 Prisma 自動生成物（ただし `prisma/migrations/**/migration.sql` は **レビュー対象として全文出す**）
- バイナリ判定されたファイル（`git diff` が `Binary files differ` を返すもの）

ユーザーが明示的に「全部見せて」と要求した場合のみ全文を展開する。

## 出力形式

- 各グループは **意図 / 対象ファイル / diff / ポイント・注意点** の 4 要素を必ず含む
- グループ間は `---` で区切る
- diff は fenced code block で出す（言語タグは `diff` を推奨）

## 注意事項（ハードルール）

- このコマンドは **読み取り専用**。以下は禁止：
  - ファイル編集
  - `git add`, `git commit`, `git push`, `git stash`, `git reset` などの状態変更操作
  - `gh` での書き込み（コメント・PR 作成・ラベル変更など）
- 「機能グループ」はあくまでヒューリスティック。**明らかにグルーピングが合っていない場合はユーザーに確認**して、その回のみ分類を調整する（コマンドファイル自体は書き換えない）。
- PR 化や commit 分割が必要になったら、ユーザーへ PR 分割の手順を **案内するだけ** にとどめる（このコマンドからは実行しない）。
