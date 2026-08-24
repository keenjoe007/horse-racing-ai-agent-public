#!/bin/bash

# deny-dangerous-commands.sh - beforeShellExecution フック
# terraform apply/state 操作・drizzle の直接適用を deny、
# kubectl/helm/gcloud の変更系・gh pr・db:migrate・DB ボリューム削除を ask にする
# 追加で git commit / git push のレビューゲートを設ける

# フックプロセスの PATH に Homebrew が含まれない可能性への対策
PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

input=$(cat)

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
scope_helper="${script_dir}/lib-review-scope.sh"

if ! command -v jq >/dev/null 2>&1; then
  # 検査不能時は allow に倒さない
  echo '{ "permission": "ask", "user_message": "フック内で jq が見つからないためコマンドを検査できません。" }'
  exit 0
fi

if [ ! -f "$scope_helper" ]; then
  echo '{ "permission": "deny", "user_message": "レビュー範囲ヘルパーが見つからないためコマンドをブロックしました。", "agent_message": ".cursor/hooks/lib-review-scope.sh が見つかりません。ヘルパーを復旧してから再実行してください。" }'
  exit 0
fi

# shellcheck source=/dev/null
source "$scope_helper"

raw_cmd=$(printf '%s' "$input" | jq -r '.command // empty')
cwd=$(printf '%s' "$input" | jq -r '.cwd // empty')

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

# ---------- git commit review gate ----------
# git commit の staged diff が Bugbot/Security Review 済みかを
# .cursor/hooks-state/last-reviewed.json のハッシュ一致で確認する。
# 未レビューなら deny してエージェントにレビュー手順を指示する。
#
# /usr/bin/git も拾うため / を境界に含める。
# bash -c 'git commit ...' は引用除去で中身が消えるため、シェル -c ラッパーのみ raw_cmd で追加検出する。
git_commit_re='(^|[;&|`(/]|[[:space:]])git([[:space:]]+(-[Cc][[:space:]]+[^[:space:]]+|-[^[:space:]]+))*[[:space:]]+commit([[:space:]]|$)'
is_git_commit=false
if printf '%s' "$cmd" | grep -Eq "$git_commit_re"; then
  is_git_commit=true
elif printf '%s' "$raw_cmd" | tr '\n' ' ' | grep -Eq '(^|[;&|`(]|[[:space:]])(bash|sh|zsh)[[:space:]]+([^;&|`]*[[:space:]])?-c[[:space:]]+["'\''][^"'\'']*git[[:space:]].*commit'; then
  is_git_commit=true
fi

if [ "$is_git_commit" = true ]; then
  repo_root=""
  workspace_root=$(printf '%s' "$input" | jq -r '.workspace_roots[0] // empty')

  # git -C <dir> がある場合は、実際に commit される側のリポジトリを見る
  git_c_dir=$(printf '%s' "$cmd" | grep -oE -- '-C[[:space:]]+[^[:space:]]+' | head -1 | awk '{print $2}')
  if [ -z "$git_c_dir" ]; then
    git_c_dir=$(printf '%s' "$raw_cmd" | tr '\n' ' ' | grep -oE -- '-C[[:space:]]+[^[:space:]]+' | head -1 | awk '{print $2}')
  fi

  if [ -n "$git_c_dir" ]; then
    case "$git_c_dir" in
      /*) ;;
      *)
        if [ -n "$cwd" ]; then
          git_c_dir="${cwd%/}/${git_c_dir}"
        elif [ -n "$workspace_root" ]; then
          git_c_dir="${workspace_root%/}/${git_c_dir}"
        fi
        ;;
    esac
    repo_root=$(git -C "$git_c_dir" rev-parse --show-toplevel 2>/dev/null || true)
  elif [ -n "$cwd" ]; then
    repo_root=$(git -C "$cwd" rev-parse --show-toplevel 2>/dev/null || true)
  fi
  if [ -z "$repo_root" ] && [ -n "$workspace_root" ]; then
    repo_root=$(git -C "$workspace_root" rev-parse --show-toplevel 2>/dev/null || true)
  fi

  if [ -z "$repo_root" ]; then
    deny "git commit の対象リポジトリを特定できないためブロックしました。" \
      "cwd / workspace_roots / git -C からリポジトリを解決できませんでした。リポジトリルートで git commit するか、正しい -C を指定してください。"
  fi

  commit_all_flag=""
  # git commit -a/--all は index 外の変更も取り込むため HEAD との差分で判定する
  if printf '%s' "$raw_cmd" | tr '\n' ' ' | grep -Eq '(^|[[:space:]])(-a|--all)([[:space:]]|$)'; then
    commit_all_flag="--all"
  fi

  diff_content=$(review_diff "$repo_root" commit "$commit_all_flag" 2>/dev/null || true)

  if [ -z "$diff_content" ]; then
    # pathspec 付き（未 stage のファイル指定）は空 index のまま commit されうるため拒否。
    # -m 等の引数は引用除去済みで空になりやすいので、残トークンがあれば pathspec とみなす。
    leftover=$(printf '%s' "$cmd" |
      sed -E 's/(^|[;&|`(]|[[:space:]])git([[:space:]]+(-[Cc][[:space:]]+[^[:space:]]+|-[^[:space:]]+))*[[:space:]]+commit([[:space:]]|$)//' |
      sed -E 's/(^|[[:space:]])(-[a-zA-Z]|--[a-zA-Z0-9-]+)([[:space:]]+[^[:space:]]+)?//g' |
      tr -s ' ' | sed -E 's/^[[:space:]]+//;s/[[:space:]]+$//')
    if [ -n "$leftover" ]; then
      deny "pathspec 付きの git commit はレビューゲート対象です。先に git add してから実行してください。" \
        "未ステージの pathspec commit はブロックしました。対象ファイルを git add し、レビュー → .cursor/hooks/mark-reviewed.sh → git commit の順で再実行してください。"
    fi
    # staged diff が空(メッセージのみの --amend 等)はレビュー対象なしとして許可
  else
    diff_hash=$(review_diff_hash "$repo_root" commit "$commit_all_flag" 2>/dev/null || true)
    if [ -z "$diff_hash" ]; then
      deny "git commit のレビュー対象差分を計算できないためブロックしました。" \
        "レビュー対象差分のハッシュ計算に失敗しました。'.cursor/hooks/lib-review-scope.sh' の commit スコープ実装を確認してください。"
    fi
    state_file="$repo_root/.cursor/hooks-state/last-reviewed.json"
    reviewed=false

    if [ -f "$state_file" ]; then
      stored_hash=$(jq -r '.hash // empty' "$state_file" 2>/dev/null)
      stored_repo=$(jq -r '.repo // empty' "$state_file" 2>/dev/null)
      if [ "$stored_hash" = "$diff_hash" ] && [ "$stored_repo" = "$repo_root" ]; then
        reviewed=true
      fi
    fi

    if [ "$reviewed" = false ]; then
      deny "この commit はレビュー未完了のためブロックされました。Bugbot / Security Review を実行し、指摘を修正してから再試行してください。" \
        "git commit がレビューゲートによりブロックされました。リポジトリ: ${repo_root} 。次を実施してください: (1) bugbotサブエージェントを起動し、Full Repository Path=${repo_root} / Diff='uncommitted changes' でレビュー。(2) security-reviewサブエージェントを起動し、同条件でレビュー。(3) Severityが Critical/High/Medium の指摘があれば修正し、git add で再ステージする(Lowのみなら無視してよい)。(4) 修正後、${repo_root} をカレントディレクトリとして .cursor/hooks/mark-reviewed.sh を実行し、レビュー済みマーカーを記録する。(5) 再度 git commit を実行する。"
    fi
  fi
fi

# ---------- git push review gate ----------
# push 用のレビュー済みマーカー（last-reviewed-push.json）との一致を確認する。
# --dry-run / --delete / --tags / refs/tags/* は対象外。
git_push_re='(^|[;&|`(/]|[[:space:]])git([[:space:]]+(-[Cc][[:space:]]+[^[:space:]]+|-[^[:space:]]+))*[[:space:]]+push([[:space:]]|$)'
is_git_push=false
if printf '%s' "$cmd" | grep -Eq "$git_push_re"; then
  is_git_push=true
elif printf '%s' "$raw_cmd" | tr '\n' ' ' | grep -Eq '(^|[;&|`(]|[[:space:]])(bash|sh|zsh)[[:space:]]+([^;&|`]*[[:space:]])?-c[[:space:]]+["'\''][^"'\'']*git[[:space:]].*push'; then
  is_git_push=true
fi

if [ "$is_git_push" = true ]; then
  if printf '%s' "$cmd" | grep -Eq '(^|[[:space:]])(--dry-run|-n)([[:space:]]|$)'; then
    is_git_push=false
  fi
  if printf '%s' "$cmd" | grep -Eq '(^|[[:space:]])(--delete|-d)([[:space:]]|$)'; then
    is_git_push=false
  fi
  if printf '%s' "$cmd" | grep -Eq '(^|[[:space:]])--tags([[:space:]]|$)|refs/tags/'; then
    is_git_push=false
  fi
fi

if [ "$is_git_push" = true ]; then
  repo_root=""
  workspace_root=$(printf '%s' "$input" | jq -r '.workspace_roots[0] // empty')

  git_c_dir=$(printf '%s' "$cmd" | grep -oE -- '-C[[:space:]]+[^[:space:]]+' | head -1 | awk '{print $2}')
  if [ -z "$git_c_dir" ]; then
    git_c_dir=$(printf '%s' "$raw_cmd" | tr '\n' ' ' | grep -oE -- '-C[[:space:]]+[^[:space:]]+' | head -1 | awk '{print $2}')
  fi

  if [ -n "$git_c_dir" ]; then
    case "$git_c_dir" in
      /*) ;;
      *)
        if [ -n "$cwd" ]; then
          git_c_dir="${cwd%/}/${git_c_dir}"
        elif [ -n "$workspace_root" ]; then
          git_c_dir="${workspace_root%/}/${git_c_dir}"
        fi
        ;;
    esac
    repo_root=$(git -C "$git_c_dir" rev-parse --show-toplevel 2>/dev/null || true)
  elif [ -n "$cwd" ]; then
    repo_root=$(git -C "$cwd" rev-parse --show-toplevel 2>/dev/null || true)
  fi
  if [ -z "$repo_root" ] && [ -n "$workspace_root" ]; then
    repo_root=$(git -C "$workspace_root" rev-parse --show-toplevel 2>/dev/null || true)
  fi

  if [ -z "$repo_root" ]; then
    deny "git push の対象リポジトリを特定できないためブロックしました。" \
      "cwd / workspace_roots / git -C からリポジトリを解決できませんでした。リポジトリルートで git push するか、正しい -C を指定してください。"
  fi

  diff_content=$(review_diff "$repo_root" push 2>/dev/null || true)
  if [ -z "$diff_content" ]; then
    echo '{ "permission": "allow" }'
    exit 0
  fi

  diff_hash=$(review_diff_hash "$repo_root" push 2>/dev/null || true)
  if [ -z "$diff_hash" ]; then
    deny "git push のレビュー対象差分を計算できないためブロックしました。" \
      "レビュー対象差分のハッシュ計算に失敗しました。'.cursor/hooks/lib-review-scope.sh' の push スコープ実装を確認してください。"
  fi

  state_file="$repo_root/.cursor/hooks-state/last-reviewed-push.json"
  reviewed=false

  if [ -f "$state_file" ]; then
    stored_hash=$(jq -r '.hash // empty' "$state_file" 2>/dev/null)
    stored_repo=$(jq -r '.repo // empty' "$state_file" 2>/dev/null)
    if [ "$stored_hash" = "$diff_hash" ] && [ "$stored_repo" = "$repo_root" ]; then
      reviewed=true
    fi
  fi

  if [ "$reviewed" = false ]; then
    deny "この push はレビュー未完了のためブロックされました。レビュー実施後に再試行してください。" \
      "git push がレビューゲートによりブロックされました。リポジトリ: ${repo_root} 。次を実施してください: (1) bugbotサブエージェントを起動し、Full Repository Path=${repo_root} / Diff='branch changes' でレビュー。(2) security-reviewサブエージェントを起動し、同条件でレビュー。(3) .cursor/commands/review-code-changes.md を読み、3モデル並列レビューを実行する。(4) 5レビュー統合表の影響度 高・中 を修正する（低は任意）。(5) 修正後、${repo_root} をカレントディレクトリとして .cursor/hooks/mark-reviewed.sh --scope push を実行し、レビュー済みマーカーを記録する。(6) 再度 git push を実行する。"
  fi
fi

# ---------- ask ----------

# 生成済み SQL の適用は承認付きで実行できる経路として残す（直接の drizzle-kit migrate は deny）
if matches "${wb}(npm|pnpm|yarn|bun)([[:space:]]+run)?[[:space:]]+db:migrate([[:space:]]|$)"; then
  ask "db:migrate（マイグレーション適用）を実行しようとしています。生成 SQL を確認済みですか？"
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
