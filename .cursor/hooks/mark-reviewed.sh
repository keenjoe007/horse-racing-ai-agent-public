#!/bin/bash

# mark-reviewed.sh - Bugbot / Security Review 完了後にエージェントが実行する。
# カレントディレクトリ(リポジトリルート)の staged diff ハッシュを状態ファイルに
# 記録し、直後の git commit を deny-dangerous-commands.sh のレビューゲートに
# 許可させる。

set -euo pipefail

repo_root=$(git rev-parse --show-toplevel 2>/dev/null) || {
  echo "エラー: git リポジトリ内で実行してください。" >&2
  exit 1
}

diff_content=$(git -C "$repo_root" diff --cached)
if [ -z "$diff_content" ]; then
  echo "エラー: staged diff が空です。git add でステージしてから実行してください。" >&2
  exit 1
fi

diff_hash=$(printf '%s' "$diff_content" | shasum -a 256 | awk '{print $1}')
state_dir="$repo_root/.cursor/hooks-state"
mkdir -p "$state_dir"

jq -n --arg hash "$diff_hash" --arg repo "$repo_root" --argjson at "$(date +%s)" \
  '{hash: $hash, repo: $repo, at: $at}' > "$state_dir/last-reviewed.json"

echo "レビュー済みマーカーを記録しました: $state_dir/last-reviewed.json (hash=${diff_hash:0:12}...)"
