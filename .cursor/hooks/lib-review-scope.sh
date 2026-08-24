#!/bin/bash

# 共通: レビュー対象 diff の範囲解決とハッシュ計算

resolve_base_ref() {
  local repo_root="$1"
  local remote_head

  remote_head=$(git -C "$repo_root" symbolic-ref refs/remotes/origin/HEAD 2>/dev/null || true)
  if [ -n "$remote_head" ]; then
    echo "${remote_head#refs/remotes/}"
    return 0
  fi

  echo "origin/main"
}

review_diff() {
  local repo_root="$1"
  local scope="${2:-}"
  local all_flag="${3:-}"

  case "$scope" in
    commit)
      if [ "$all_flag" = "--all" ]; then
        git -C "$repo_root" diff HEAD
      else
        git -C "$repo_root" diff --cached
      fi
      ;;
    push)
      local base_ref
      base_ref=$(resolve_base_ref "$repo_root")
      git -C "$repo_root" diff "${base_ref}...HEAD"
      ;;
    *)
      echo "unsupported review scope: $scope" >&2
      return 1
      ;;
  esac
}

review_diff_hash() {
  local repo_root="$1"
  local scope="${2:-}"
  local all_flag="${3:-}"
  local diff_content

  diff_content=$(review_diff "$repo_root" "$scope" "$all_flag") || return 1
  printf '%s' "$diff_content" | shasum -a 256 | awk '{print $1}'
}
