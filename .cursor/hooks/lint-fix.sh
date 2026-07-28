#!/bin/bash

# lint-fix.sh - afterFileEdit フック
# 編集ファイルに対して eslint --fix と prettier --write を実行する

PATH="$HOME/.volta/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"

# フックの実行 cwd に依存せずリポジトリルートで実行する
repo_root=$(cd "$(dirname "$0")/../.." && pwd) || exit 0
cd "$repo_root" || exit 0

run() {
  if command -v pnpm >/dev/null 2>&1; then
    pnpm exec "$@"
  else
    npx "$@"
  fi
}

json_input=$(cat)

if ! command -v jq >/dev/null 2>&1; then
  exit 0
fi

file_path=$(echo "$json_input" | jq -r '.file_path // .path // empty')

if [ -z "$file_path" ]; then
  exit 0
fi

# ESLint/Prettier 導入前（docs-only 段階）は no-op にする
if [ ! -f "package.json" ]; then
  exit 0
fi

case "$file_path" in
  *.ts|*.tsx|*.js|*.jsx|*.cjs|*.mjs)
    run eslint --fix "$file_path" 2>/dev/null || true
    run prettier --write "$file_path" 2>/dev/null || true
    ;;
  *.json|*.jsonc|*.md|*.yml|*.yaml)
    run prettier --write "$file_path" 2>/dev/null || true
    ;;
esac

exit 0
