#!/bin/bash
# Debounced auto-verify for Claude Code PostToolUse (Edit|Write|MultiEdit).
# Runs a project typecheck at most once per 20s and feeds any errors back to
# the agent (exit 2), so it self-corrects without a permission prompt.
# Silent on success. cwd is the worktree/project root when Claude runs it.
stamp="${PWD}/.tsc-verify.stamp"
now=$(date +%s)
last=$(cat "$stamp" 2>/dev/null || echo 0)
if [ $(( now - last )) -lt 20 ]; then exit 0; fi
echo "$now" > "$stamp"
[ -f tsconfig.json ] || exit 0
out=$(npx tsc --noEmit 2>&1 | grep -vE "\.next/types" | head -30)
if [ -n "$out" ]; then
  echo "AUTO-VERIFY: tsc reported issues (fix before continuing):"
  echo "$out"
  exit 2
fi
exit 0
