#!/usr/bin/env bash
# ATLAS auto-commit hook.
#
# Modes:
#   stop      → called by Stop hook (end of every assistant turn)
#   pre-bash  → called by PreToolUse hook on Bash; reads JSON from stdin,
#               only triggers commit if the command is destructive
#
# Safety rules (apply to every mode):
#   - Refuses to commit on any branch that isn't claude/*
#   - Refuses to commit if smoke test fails
#   - Gracefully no-ops if there's nothing to commit
#   - Never uses --no-verify, never force-pushes

set -u

MODE="${1:-stop}"
REPO_ROOT="/home/user/ATLAS-Mission-Control-"
SMOKE_CMD=(python -m marketing.run_campaign hygiene)
BRANCH_PREFIX="claude/"
LOG_PREFIX="[auto-commit]"

cd "$REPO_ROOT" || { echo "$LOG_PREFIX repo not found: $REPO_ROOT" >&2; exit 0; }

# ---------------------------------------------------------------------------
# Mode: pre-bash — read stdin, only proceed for destructive commands
# ---------------------------------------------------------------------------
if [[ "$MODE" == "pre-bash" ]]; then
  STDIN_JSON="$(cat)"
  CMD="$(printf '%s' "$STDIN_JSON" | jq -r '.tool_input.command // ""' 2>/dev/null)"

  # Destructive patterns — ordered by frequency
  DESTRUCTIVE='(rm[[:space:]]+-rf|git[[:space:]]+reset[[:space:]]+--hard|git[[:space:]]+push[[:space:]]+--force|git[[:space:]]+push[[:space:]]+-f[[:space:]]|git[[:space:]]+checkout[[:space:]]+--|git[[:space:]]+clean[[:space:]]+-f|git[[:space:]]+branch[[:space:]]+-D)'

  if ! [[ "$CMD" =~ $DESTRUCTIVE ]]; then
    exit 0   # not destructive — nothing to do
  fi

  echo "$LOG_PREFIX destructive command detected, checkpointing..." >&2
fi

# ---------------------------------------------------------------------------
# Shared commit flow
# ---------------------------------------------------------------------------

# 1. Branch guard
BRANCH="$(git symbolic-ref --short HEAD 2>/dev/null || echo '')"
if [[ -z "$BRANCH" ]]; then
  exit 0   # detached HEAD, not our problem
fi
if [[ "$BRANCH" != ${BRANCH_PREFIX}* ]]; then
  # Silent on Stop to avoid noise; loud on pre-bash because user probably wants to know
  if [[ "$MODE" == "pre-bash" ]]; then
    echo "$LOG_PREFIX skipped: not on ${BRANCH_PREFIX}* branch (current: $BRANCH)" >&2
  fi
  exit 0
fi

# 2. Change detection
if git diff --quiet && git diff --cached --quiet && [[ -z "$(git ls-files --others --exclude-standard)" ]]; then
  exit 0   # nothing to commit
fi

# 3. Smoke test
if ! "${SMOKE_CMD[@]}" >/dev/null 2>&1; then
  echo "$LOG_PREFIX skipped: smoke test failed (${SMOKE_CMD[*]})" >&2
  exit 0   # don't block the turn — just skip the commit
fi

# 4. Build summary from diff --stat
SUMMARY="$(git diff --stat HEAD 2>/dev/null | tail -n1 | sed 's/^ *//')"
UNTRACKED_COUNT="$(git ls-files --others --exclude-standard | wc -l | tr -d ' ')"
if [[ "$UNTRACKED_COUNT" != "0" ]]; then
  SUMMARY="${SUMMARY:-changes}, ${UNTRACKED_COUNT} new file(s)"
fi
SUMMARY="${SUMMARY:-working tree changes}"

# 5. Commit
git add -A
COMMIT_TAG="auto"
[[ "$MODE" == "pre-bash" ]] && COMMIT_TAG="auto-checkpoint"

if git commit -m "$(cat <<EOF
${COMMIT_TAG}: ${SUMMARY}

Automated commit from Claude Code ${MODE} hook on branch ${BRANCH}.
EOF
)" >/dev/null 2>&1; then
  SHA="$(git rev-parse --short HEAD)"
  echo "$LOG_PREFIX committed ${SHA} on ${BRANCH}: ${SUMMARY}" >&2
else
  echo "$LOG_PREFIX commit failed (hooks may have blocked it)" >&2
fi

exit 0
