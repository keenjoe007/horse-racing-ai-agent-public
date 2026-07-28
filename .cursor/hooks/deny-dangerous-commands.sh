#!/bin/bash

# deny-dangerous-commands.sh - beforeShellExecution フック
# terraform apply/state 操作・git merge・drizzle の直接適用を deny、
# kubectl/helm/gcloud の変更系・git push・git 破壊系・gh pr・db:migrate・DB ボリューム削除を ask にする

# フックプロセスの PATH に Homebrew が含まれない可能性への対策
PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

input=$(cat)

if ! command -v jq >/dev/null 2>&1; then
  # 検査不能時は allow に倒さない
  echo '{ "permission": "ask", "user_message": "フック内で jq が見つからないためコマンドを検査できません。" }'
  exit 0
fi

raw_cmd=$(printf '%s' "$input" | jq -r '.command // empty')

if [ -z "$raw_cmd" ]; then
  echo '{ "permission": "allow" }'
  exit 0
fi

# 前処理: 1行化し、引用符で囲まれた部分を除去
# （コミットメッセージ等の引数内文字列に "git push" 等が含まれても誤爆しないようにする）
cmd=$(printf '%s' "$raw_cmd" | tr '\n' ' ' | sed -E 's/"[^"]*"/ /g' | sed -E "s/'[^']*'/ /g")

# コマンド先頭・チェーン（;, &&, ||, |, サブシェル）のどこに現れても検出する境界
wb='(^|[;&|`(]|[[:space:]])'
# git は -C <dir> / -c <key=val> のように引数が別トークンになるグローバルオプションを取る
git_opts='([[:space:]]+(-[Cc][[:space:]]+[^[:space:]]+|-[^[:space:]]+))*'

matches() {
  printf '%s' "$cmd" | grep -Eq "$1"
}

deny() {
  printf '{ "permission": "deny", "user_message": "%s", "agent_message": "%s" }\n' "$1" "$2"
  exit 0
}

ask() {
  printf '{ "permission": "ask", "user_message": "%s" }\n' "$1"
  exit 0
}

# ---------- deny ----------

if matches "${wb}(terraform|tofu)([[:space:]]+-[^[:space:]]+)*[[:space:]]+(apply|destroy)([[:space:]]|$)"; then
  deny "フックにより terraform apply/destroy をブロックしました。手動で実行してください。" \
    "terraform apply/destroy はフックで禁止されています。plan までに留め、apply はユーザーに依頼してください。"
fi

if matches "${wb}(terraform|tofu)([[:space:]]+-[^[:space:]]+)*[[:space:]]+(import|taint|untaint|force-unlock)([[:space:]]|$)"; then
  deny "フックにより terraform の state 操作をブロックしました。手動で実行してください。" \
    "terraform の state 操作（import/taint/untaint/force-unlock）はフックで禁止されています。ユーザーに依頼してください。"
fi

if matches "${wb}(terraform|tofu)([[:space:]]+-[^[:space:]]+)*[[:space:]]+state[[:space:]]+(rm|mv|push|replace-provider)([[:space:]]|$)"; then
  deny "フックにより terraform state の変更操作をブロックしました。手動で実行してください。" \
    "terraform state rm/mv/push/replace-provider はフックで禁止されています。state list/show のみ使用可能です。"
fi

if matches "${wb}git${git_opts}[[:space:]]+merge([[:space:]]|$)"; then
  deny "フックにより git merge をブロックしました。merge は手動で行ってください。" \
    "git merge はフックで禁止されています。ユーザーに依頼してください。"
fi

# 本プロジェクトの ORM は drizzle。generate（SQL 生成）のみ許可し、適用系は deny する
if matches "${wb}drizzle-kit([[:space:]]+[^[:space:]]+)*[[:space:]]+(migrate|push|drop)([[:space:]]|$)"; then
  deny "フックにより drizzle-kit migrate/push/drop をブロックしました。" \
    "drizzle の適用操作はフックで禁止されています。drizzle-kit generate で SQL 生成までに留め、適用はユーザーに依頼してください。"
fi

# db:push / db:reset / db:drop は差分 SQL のレビューを経ないため deny（db:migrate は ask）
if matches "${wb}(npm|pnpm|yarn|bun)([[:space:]]+run)?[[:space:]]+db:(push|reset|drop)([[:space:]]|$)"; then
  deny "フックにより npm scripts 経由の DB 適用（db:push/db:reset/db:drop）をブロックしました。" \
    "db:push/db:reset/db:drop はフックで禁止されています。レビュー済みの差分 SQL を db:migrate で適用してください。"
fi

# ---------- ask ----------

# 生成済み SQL の適用は承認付きで実行できる経路として残す（直接の drizzle-kit migrate は deny）
if matches "${wb}(npm|pnpm|yarn|bun)([[:space:]]+run)?[[:space:]]+db:migrate([[:space:]]|$)"; then
  ask "db:migrate（マイグレーション適用）を実行しようとしています。生成 SQL を確認済みですか？"
fi

if matches "${wb}git${git_opts}[[:space:]]+push([[:space:]]|$)"; then
  ask "git push を実行しようとしています。許可しますか？"
fi

if matches "${wb}gh[[:space:]]+pr[[:space:]]+(create|merge)([[:space:]]|$)"; then
  ask "gh pr create/merge を実行しようとしています。許可しますか？"
fi

if matches "${wb}kubectl([[:space:]]+-[^[:space:]]+)*[[:space:]]+(apply|delete|patch|replace|scale|drain|cordon|uncordon|rollout|exec|edit)([[:space:]]|$)"; then
  ask "kubectl の変更系コマンドを実行しようとしています。許可しますか？"
fi

if matches "${wb}helm([[:space:]]+-[^[:space:]]+)*[[:space:]]+(install|upgrade|uninstall|delete|rollback)([[:space:]]|$)"; then
  ask "helm の変更系コマンドを実行しようとしています。許可しますか？"
fi

if matches "${wb}git${git_opts}[[:space:]]+reset([[:space:]]|$)" && matches '(^|[[:space:]])--hard([[:space:]]|$)'; then
  ask "git reset --hard を実行しようとしています。許可しますか？"
fi

if matches "${wb}git${git_opts}[[:space:]]+rebase([[:space:]]|$)"; then
  ask "git rebase を実行しようとしています。許可しますか？"
fi

if matches "${wb}git${git_opts}[[:space:]]+clean([[:space:]]|$)"; then
  ask "git clean を実行しようとしています。許可しますか？"
fi

if matches "${wb}git${git_opts}[[:space:]]+branch([[:space:]]|$)" && matches '(^|[[:space:]])-D([[:space:]]|$)'; then
  ask "git branch -D を実行しようとしています。許可しますか？"
fi

if matches "${wb}git${git_opts}[[:space:]]+stash[[:space:]]+(drop|clear)([[:space:]]|$)"; then
  ask "git stash drop/clear を実行しようとしています。許可しますか？"
fi

if matches "${wb}gcloud([[:space:]]+[^[:space:]]+)*[[:space:]]+delete([[:space:]]|$)"; then
  ask "gcloud の削除系コマンドを実行しようとしています。許可しますか？"
fi

# ローカル DB は docker compose のボリュームに乗っているため、削除系は確認する
if matches "${wb}docker([[:space:]]+compose|-compose)?[[:space:]]+down([[:space:]]|$)" && matches '(^|[[:space:]])(-v|--volumes)([[:space:]]|$)'; then
  ask "docker compose down -v（DB ボリューム削除）を実行しようとしています。許可しますか？"
fi

if matches "${wb}docker[[:space:]]+volume[[:space:]]+(rm|prune)([[:space:]]|$)"; then
  ask "docker volume の削除を実行しようとしています。許可しますか？"
fi

# ---------- allow ----------

echo '{ "permission": "allow" }'
exit 0
