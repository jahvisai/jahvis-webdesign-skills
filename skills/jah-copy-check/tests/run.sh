#!/usr/bin/env bash
# Done check for jah-copy-check: each real sample has one planted vague sentence
# and one planted passive sentence. Every planted line must be flagged.
# Usage: bash tests/run.sh [haiku|free|off]   (default haiku)
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
JUDGE="${1:-haiku}"
FAIL=0
# file|type|vague_line|passive_line
CASES="sample-lesson.md|lesson|11|12
sample-email.md|email|7|9
sample-chat.md|chat|2|4"
while IFS='|' read -r f t v p; do
  out="$(python3 "$HERE/../copy_check.py" "$HERE/$f" --type "$t" --judge "$JUDGE" --json)"
  rc=$?
  for pair in "vague:$v:R4,J1" "passive:$p:R2,J2"; do
    kind="${pair%%:*}"; rest="${pair#*:}"; line="${rest%%:*}"; rules="${rest#*:}"
    hit="$(printf '%s' "$out" | python3 -c "
import json,sys
d=json.load(sys.stdin); rules=set('$rules'.split(','))
h=[x for x in d['findings'] if x['line']==$line and x['rule'] in rules]
print(','.join(sorted({x['rule']+'/'+x['layer'] for x in h})))")"
    if [ -n "$hit" ]; then echo "PASS $f planted $kind (line $line) flagged by $hit"
    else echo "MISS $f planted $kind (line $line) NOT flagged"; FAIL=1; fi
  done
  echo "     $f checker exit $rc, judge_error: $(printf '%s' "$out" | python3 -c 'import json,sys;print(json.load(sys.stdin)["judge_error"])')"
done <<< "$CASES"
echo "OVERALL: $([ $FAIL -eq 0 ] && echo PASS || echo FAIL)"
exit $FAIL
