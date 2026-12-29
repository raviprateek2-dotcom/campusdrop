#!/usr/bin/env bash
set -euo pipefail

# CampusDrop Guarded Git Checkpoint & Push Automation
# Usage:
#   bash scripts/git-checkpoint.sh "chore(db): ..." [--push] [--check-only]

MSG="${1:-}"
DO_PUSH=false
CHECK_ONLY=false

for arg in "$@"; do
  case "$arg" in
    --push) DO_PUSH=true ;;
    --check-only) CHECK_ONLY=true ;;
  esac
done

BRANCH="$(git rev-parse --abbrev-ref HEAD)"
if [ "$BRANCH" = "main" ] || [ "$BRANCH" = "master" ]; then
  echo "ERROR: Refusing to commit/push directly on protected branch '$BRANCH'. Use a feature branch." >&2
  exit 1
fi

run_secret_and_size_guard() {
  local files
  files="$(git status --porcelain | awk '{print $NF}')"
  if [ -z "$files" ]; then
    return 0
  fi

  while IFS= read -r f; do
    [ -z "$f" ] && continue
    # Block .env files (allow .env.example)
    if [[ "$f" =~ ^\.env($|\.) ]] && [[ "$f" != ".env.example" ]]; then
      echo "BLOCKED: Refusing to stage secret env file: $f" >&2
      exit 2
    fi
    # Block private keys / certs / zip masters
    if [[ "$f" =~ \.(pem|key|p12|pfx|zip)$ ]]; then
      echo "BLOCKED: Refusing to stage key or zip archive: $f" >&2
      exit 2
    fi
    # Block oversized files (> 5MB)
    if [ -f "$f" ]; then
      local size
      size="$(wc -c < "$f" | tr -d ' ')"
      if [ "$size" -gt 5242880 ]; then
        echo "BLOCKED: Oversized file (>5MB): $f ($size bytes)" >&2
        exit 2
      fi
      # Scan for private key headers or live secret tokens
      if grep -qE "BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY|sk_live_[0-9a-zA-Z]{16,}|rzp_live_[0-9a-zA-Z]{12,}" "$f" 2>/dev/null; then
        echo "BLOCKED: Potential live credential or private key detected in $f" >&2
        exit 2
      fi
    fi
  done <<< "$files"
}

run_secret_and_size_guard

if [ "$CHECK_ONLY" = true ]; then
  echo "Secret and binary guard passed."
  exit 0
fi

if [ -z "$MSG" ]; then
  echo "Usage: bash scripts/git-checkpoint.sh \"<commit-message>\" [--push]" >&2
  exit 1
fi

git add -A
# Re-verify staged files after git add
STAGED="$(git diff --cached --name-only)"
if [ -z "$STAGED" ]; then
  echo "Nothing to commit."
  exit 0
fi

git commit -m "$MSG"

AUTO_PUSH="${GIT_AUTO_PUSH:-false}"
if [ "$DO_PUSH" = true ] || [ "$AUTO_PUSH" = "true" ]; then
  echo "Running mandatory verification gates before push..."
  npx tsc --noEmit
  npx oxlint
  npm test
  if git remote get-url origin >/dev/null 2>&1; then
    git push -u origin "$BRANCH"
  else
    echo "No git remote 'origin' configured; skipping push."
  fi
fi
