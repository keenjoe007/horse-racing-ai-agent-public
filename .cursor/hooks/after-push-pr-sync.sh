#!/bin/bash

set -euo pipefail

input=$(cat)

tool_name=$(printf '%s' "$input" | jq -r '.tool_name // empty')
if [ "$tool_name" != "Shell" ]; then
  echo "{}"
  exit 0
fi

raw_cmd=$(printf '%s' "$input" | jq -r '.tool_input.command // empty')
if [ -z "$raw_cmd" ]; then
  echo "{}"
  exit 0
fi

cmd=$(printf '%s' "$raw_cmd" | tr '\n' ' ' | sed -E 's/"[^"]*"/ /g' | sed -E "s/'[^']*'/ /g")
git_opts='([[:space:]]+(-[Cc][[:space:]]+[^[:space:]]+|-[^[:space:]]+))*'
git_push_re="(^|[;&|\\\`(/]|[[:space:]])git${git_opts}[[:space:]]+push([[:space:]]|$)"
if ! printf '%s' "$cmd" | grep -Eq "$git_push_re"; then
  echo "{}"
  exit 0
fi

tool_output=$(printf '%s' "$input" | jq -r '.tool_output // empty')
exit_code=$(printf '%s' "$tool_output" | jq -r '.exitCode // empty' 2>/dev/null || true)
if [ -n "$exit_code" ] && [ "$exit_code" != "0" ]; then
  echo "{}"
  exit 0
fi

cwd=$(printf '%s' "$input" | jq -r '.cwd // empty')
if [ -z "$cwd" ]; then
  echo "{}"
  exit 0
fi

repo_root=$(git -C "$cwd" rev-parse --show-toplevel 2>/dev/null || true)
if [ -z "$repo_root" ]; then
  echo "{}"
  exit 0
fi

resolve_target_branch() {
  local command="$1"
  local current_branch="$2"
  local push_segment
  local push_args
  local remote_seen=false
  local tok
  local branch=""

  push_segment=$(printf '%s' "$command" | grep -oE "git${git_opts}[[:space:]]+push([[:space:]][^;&|]*)?" | head -1 || true)
  if [ -z "$push_segment" ]; then
    echo "$current_branch"
    return 0
  fi

  push_args=$(printf '%s' "$push_segment" | sed -E "s/^git${git_opts}[[:space:]]+push[[:space:]]*//")

  for tok in $push_args; do
    case "$tok" in
      --dry-run|-n|--delete|-d|--force|-f|-u|--set-upstream)
        continue
        ;;
      --all|--mirror|--tags)
        echo ""
        return 0
        ;;
    esac

    if printf '%s' "$tok" | grep -Eq '^-'; then
      continue
    fi

    if [ "$remote_seen" = false ]; then
      remote_seen=true
      continue
    fi

    branch="$tok"
    break
  done

  if [ -z "$branch" ]; then
    echo "$current_branch"
    return 0
  fi

  if printf '%s' "$branch" | grep -Eq '^refs/tags/'; then
    echo ""
    return 0
  fi

  if printf '%s' "$branch" | grep -q ':'; then
    branch="${branch#*:}"
  fi

  branch="${branch#refs/heads/}"
  if [ -z "$branch" ] || [ "$branch" = "HEAD" ]; then
    echo "$current_branch"
    return 0
  fi

  echo "$branch"
}

current_branch=$(git -C "$repo_root" rev-parse --abbrev-ref HEAD 2>/dev/null || true)
if [ -z "$current_branch" ] || [ "$current_branch" = "HEAD" ]; then
  echo "{}"
  exit 0
fi

target_branch=$(resolve_target_branch "$cmd" "$current_branch")
if [ -z "$target_branch" ]; then
  echo "{}"
  exit 0
fi

remote_head=$(git -C "$repo_root" symbolic-ref refs/remotes/origin/HEAD 2>/dev/null || true)
if [ -n "$remote_head" ]; then
  base_ref="${remote_head#refs/remotes/}"
else
  base_ref="origin/main"
fi

read -r -d '' additional_context <<EOF || true
git push が成功しました。次を実行して PR を同期してください（リポジトリ: ${repo_root}, branch: ${target_branch}, base: ${base_ref}）。

1) 既存 PR の確認:
   gh pr list --head "${target_branch}" --json number,title,body,url --limit 1

2) PR が無い場合:
   - git diff "${base_ref}...HEAD" をもとに title と body を作成
   - body は次のマーカー付きで作成
     <!-- auto-summary:start -->
     （diff から生成した変更概要）
     <!-- auto-summary:end -->
   - gh pr create を実行

3) PR がある場合:
   - git diff "${base_ref}...HEAD" をもとに title を更新
   - body はマーカー内のみ差し替え、マーカー外の手書き部分は保持
   - マーカーが無い既存 body なら、末尾にマーカーブロックを追記
   - gh pr edit --title ... --body ... を実行
EOF

jq -n --arg additional_context "$additional_context" '{additional_context: $additional_context}'
