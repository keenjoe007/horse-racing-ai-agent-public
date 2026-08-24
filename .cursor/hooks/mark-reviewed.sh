#!/bin/bash

# mark-reviewed.sh - レビュー完了後にエージェントが実行する。
# scope に応じた diff ハッシュを状態ファイルに記録し、
# deny-dangerous-commands.sh のレビューゲートに許可させる。

set -euo pipefail

repo_root=$(git rev-parse --show-toplevel 2>/dev/null) || {
  echo "エラー: git リポジトリ内で実行してください。" >&2
  exit 1
}

scope="commit"
if [ "${1:-}" = "--scope" ]; then
  scope="${2:-}"
fi

if [ "$scope" != "commit" ] && [ "$scope" != "push" ]; then
  echo "エラー: --scope は commit または push を指定してください。" >&2
  exit 1
fi

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
scope_helper="${script_dir}/lib-review-scope.sh"

if [ ! -f "$scope_helper" ]; then
  echo "エラー: $scope_helper が見つかりません。" >&2
  exit 1
fi

# shellcheck source=/dev/null
source "$scope_helper"

diff_content=$(review_diff "$repo_root" "$scope")
if [ -z "$diff_content" ]; then
  if [ "$scope" = "commit" ]; then
    echo "エラー: staged diff が空です。git add でステージしてから実行してください。" >&2
  else
    echo "エラー: push 対象の差分が空です。レビュー対象のコミットを確認してください。" >&2
  fi
  exit 1
fi

diff_hash=$(review_diff_hash "$repo_root" "$scope")
if [ -z "$diff_hash" ]; then
  echo "エラー: レビュー対象差分のハッシュ計算に失敗しました。" >&2
  exit 1
fi

state_dir="$repo_root/.cursor/hooks-state"
mkdir -p "$state_dir"

if [ "$scope" = "commit" ]; then
  state_file="$state_dir/last-reviewed.json"
else
  state_file="$state_dir/last-reviewed-push.json"
fi

jq -n --arg hash "$diff_hash" --arg repo "$repo_root" --argjson at "$(date +%s)" \
  '{hash: $hash, repo: $repo, at: $at}' > "$state_file"

echo "レビュー済みマーカーを記録しました: $state_file (hash=${diff_hash:0:12}...)"
