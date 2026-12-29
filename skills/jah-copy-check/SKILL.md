---
name: jah-copy-check
description: "Write and check any copy before it ships (Skool lessons, scripts, guides, client emails, cold email, forms, websites, decks, Slack, UX text, chat replies). Applies the copy rule (fewest words, 5th-grade words, active voice, clear keyword, no vague words) and runs a cheap two-layer check: a free word-rule pass plus a Haiku judge. Use for 'check this copy', 'is this clear', 'make this plain', 'tighten this', 'copy check', or before any skill sends or publishes text."
---

# jah-copy-check

What it does: it checks a piece of writing against the copy rule and lists every line to fix.
The rule: `skills/jah-copy-check/copywriting.md` (read it before you write).

## When to run it

Run it on every piece of copy before it ships: a lesson, script, guide, email, cold email, form, page,
deck, Slack post or UX text. Skills that write copy call it as their last step before send or publish.
Chat replies to the owner follow the same rule; check a long reply when in doubt.

## How to write (the short form of the rule)

1. Lead with the point or the ask. Name the topic in plain words in the first line.
2. Use the fewest words. Cut any word that does not change the meaning.
3. Use 5th-grade words and short sentences (most under 15 words).
4. Use active voice: the doer comes first ("I sent the file", not "The file was sent").
5. Name the exact thing, number, date and person. No "things", "some", "soon", "improvements".
6. Answer the reader's next question before they ask it: what to do, by when, where, how much.

## How to check

Run the checker. It reads a file or stdin, and its exit code is the verdict.

```bash
python3 ~/.claude/skills/jah-copy-check/copy_check.py draft.md --type email
```

- `--type`: lesson, email, chat, web, ux, script, social or doc. Each type has its own grade and sentence cap.
- `--judge haiku` (default): runs `claude -p --model haiku` on the Max plan. `--judge free` uses `jah-free` ($0 local model). `--judge off` runs the word rules only (free, offline, instant).
- Exit 0 means it ships. Exit 1 means fix the FAIL lines. Exit 2 means nothing was checked or the judge did not run: that is not a pass.

Inside a Claude session you may run the judge as a Haiku subagent instead of `claude -p`: give it
`judge-prompt.md` plus the copy with line numbers, then run the checker with `--judge off` for the word rules.

## Fix loop

1. Fix every FAIL line with the suggested fix or a better one.
2. Run the checker again. Stop at exit 0, or after 2 rounds, then list any line you kept on purpose and why.
3. WARN lines (filler words) are cut when cutting keeps the meaning.

## What not to flag

Quoted text, names, code, URLs, legal text a client gave us word for word, and approved client copy
(a client's approved wording wins over this rule). Brand voice for JAH's own content (I and you, one CTA)
lives in `your own brand voice file` and stacks on top of this rule.

## Where the rules came from

Our own rule plus the best of the tested public skills, merged (all MIT, scanned with jah-skill-guard,
tier 1 or 2): the AI-tell patterns of blader/humanizer, the active-voice and specificity rules of
hardikpandya/stop-slop, the numeric limits of content-designer/ux-writing, and the edit sweeps and
cold-email caps of coreyhaines31/marketingskills.
