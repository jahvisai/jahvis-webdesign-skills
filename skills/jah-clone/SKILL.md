---
name: jah-clone
description: "Clone the functionality of any SaaS or app: one scope gate, parallel reference capture, a feature-parity matrix, a /jah-goal contract, riskiest-first build with screenshot comparison, Codex inspection, /jah-wrap. Never copies brand assets, copy or code. Use for 'clone X', 'build our own X', 'replicate this app'."
argument-hint: <target name or URL>
---

# jah-clone: replicate an app's function, not its brand

A thin conductor. It composes tools the estate already has; it implements nothing itself. Fable orchestrates and plans only. Every worker below is a subagent with the model passed at the call site (Sonnet research, Opus 5.5 build, Haiku or `jah-free` for bulk text, Codex review; the tier table is `OPERATING-MANUAL.md` section 1.2). Bulk text never enters the main context: subagents write to files and return a summary of 200 words or less.

Origin: the cloneify and claudex-loop teardown, an internal teardown note. What this adds over them: it looks at the real product, and it verifies by running and viewing the result instead of trusting the builder.

## Ground rules

1. **Function and flow, never identity.** Copy what the product does and how a user moves through it. Never copy its name, logo, illustrations, photos, marketing copy, icon set, fonts under license, or source code. The clone gets its own name and our palette (brand output stays provisional until the bible says LOCKED).
2. **Respect the target's terms during capture.** Use public pages, its own docs and demo videos, and an account the owner supplies. Stop at every login wall, sign-up, MFA prompt or payment step and hand it to the owner. Never create an account on the target and never enter payment details.
3. **One gate.** Phase 0 is the only place the owner decides before effort is spent. After it, finish end to end and ask only about money, scope, promises, brand or one-way doors.
4. **Review triggers are not optional here.** A whole-app build is a multi-agent build and trips the doctrine trigger, so the plan review and the one inspection both run. Never add more passes than that.

## Phase 0: scope (the owner, about 5 minutes)

Pick a slug (`<target>-clone`). Send ONE message with these questions, each with a recommended default, and say "reply `defaults` to accept all":

1. Target and URLs (product, docs, any demo videos).
2. Platform. Default: web app.
3. The 3 to 6 defining features.
4. The hard constraint, meaning the reason to clone rather than just use the original (offline, no subscription, ours to extend, our data).
5. Explicit out-of-scope for v1.
6. Where it lives. Default: a new repo under `your products folder` via `/jah-new-project`; stack per `your own stack standards`.
7. Capture access. Default: public pages only. Alternative: the owner supplies a demo login.

Then state the line once, as the owner's to confirm: *we replicate functionality and flow, not brand assets, copy or code; capture stays inside the target's terms and stops at logins and payments.* Wait for the answer. Record answers in the scope section of the contract (Phase S).

## Phase R: reference capture (autonomous, parallel)

Background, one message, all lanes at once, wait for all of them: the next phase needs every lane. Each lane writes into `reference/` of the target repo (create it) and returns a short summary.

| Lane | Tool | Model | Writes |
|---|---|---|---|
| Demo and tutorial videos | `jah-watch-video` per video, asking for every screen, control and flow (screen recordings stay at the default fps) | Sonnet | `reference/flows/<video>.md` |
| Live product | `jah-browser` (load it first; it picks the signed-in identity): screenshot every screen and state at one fixed viewport, record the click path of each core loop. `jah-element-grab` and `brightdata-plugin:design-mirror` only for the few components that define layout, spacing and interaction | Sonnet | `reference/screens/<id>.png`, `reference/flows/live.md` |
| Docs, pricing, changelog, reviews | `firecrawl-scrape` and `firecrawl-search` | Haiku or `jah-free` | `reference/docs-digest.md` |
| Technical research | `jah-researcher`, one bounded question: how it works, the 3 to 5 landmines, existing open-source clones and what they got wrong (`gh search repos`) | Sonnet | `reference/tech-research.md` |

Merge the lanes into `reference/parity-matrix.md`, one row per feature:

| ID | Feature | Evidence | Priority | Risk | Done check | Status |
|---|---|---|---|---|---|---|
| P01 | one line | screenshot id, video timestamp or doc URL | must / should / won't | low / med / high | how it is proven (see Phase S) | open |

A feature with no evidence is `unverified`, never `must`, until a lane captures it. Add an **assumptions ledger** under the table: assumption, source, confidence. A lane that hit a login wall records it as a Phase 0 follow-up for the owner instead of working around it.

## Phase S: spec (agent, then one confirm)

Write the `/jah-goal` contract at `.planning/GOAL-<slug>.md` in the target repo (nine sections, as `/jah-goal` Step 1 defines them). The matrix is the contract, not a summary of it:

- **Section 3, Done per unit:** one row per must and should matrix row, with a check that can fail:
  - behaviour: an end-to-end browser flow (`jah-browser` or Playwright) with the exact steps and the observable result;
  - visible UI: a screenshot pair, built page beside `reference/screens/<id>.png`, judged on a checklist of the controls, states and transitions the row lists. FAIL if any listed item is missing. The comparison is function and layout, never pixels or palette, because we do not copy the look;
  - non-visible: a command and its expected output.
- **Section 7, non-goals:** the Phase 0 out-of-scope list plus every `won't` row.
- **Section 8, reserved for the owner:** money, the product name, the terms-of-service line, anything that reaches a client.
- **Section 9:** open questions with defaults, plus the assumptions ledger.

Show it once with `~/.claude/scripts/jah-show.sh --front` and ask him to approve or edit. If he does not answer, proceed as written.

## Phase P: plan (Fable or Opus)

Write `.planning/PLAN-<slug>.md`: milestones in de-risk order, each with the rows it closes, the areas it touches, and exact proof commands.

1. **M0 is a spike of the riskiest unknown** (landmine 1 from the research), proven before anything else.
2. **M1 is a walking skeleton**: the thinnest end-to-end slice of the core loop.
3. Remaining must rows by dependency, then should rows.

Record the base for the final inspection: `git rev-parse HEAD`, or `EMPTY` for a repo with no commits. Then run the cross-vendor plan review with `jah-codex-review` plan mode, `--max-rounds 3`, claims taken from the contract's top-level Done. Fable arbitrates every finding; a deadlock goes to the owner with both positions. Run `check --plan` before any build starts.

When the plan is approved, generate the paste-ready build prompt (`/jah-goal` Step 5, attaching the plan file) and run `/clear`: the contract, the plan and that prompt are the handoff, so the build does not carry the research history.

## Phase B: build loop (per milestone)

1. An Opus 5.5 `jah-executor` (Sonnet 5.5 only at 80 percent+ of the weekly meter) builds the milestone in a worktree (`jah-parallel` for file-disjoint modules; same-file work stays sequential).
2. The orchestrator re-runs the repo gate and the milestone's proof command itself and compares them to the executor's report. A builder's own pass is never the evidence (doctrine Section 3).
3. Any visible UI: screenshot the built page at the same viewport as the reference, save it as `build/screens/<id>.png`, then Read both images and judge them against the row's checklist (doctrine Section 13). The fix loop is capped at 2 per milestone; at the cap mark the row FAIL with the reason and move on.
4. Commit and push each verified milestone.

Stop and hand to the owner: a login or payment wall, a must row found infeasible (present options, since it is a scope call), anything that would copy the target's assets or copy.

## Phase X: one cross-vendor inspection

Once, after the last milestone and a green gate (per milestone only for auth or payments). Production repos get the Opus `jah-code-reviewer` first, then `jah-codex-review` inspect mode from the recorded base:

```bash
python3 ~/.claude/skills/jah-codex-review/scripts/xreview.py inspect --base <recorded-sha-or-EMPTY> --record .planning/INSPECTION-<slug>.json
```

Findings go back to the author agent; each fix gets a pinning test; a structural fix means inspecting again. Disputes go to the orchestrator.

## Phase V: verify and close

1. Run the app end to end (`/run` or `jah-browser`) and walk every Done row: PASS, FAIL or NOT RUN, never NOT RUN reported as done.
2. Identity sweep: search the repo for the target's name, logo and distinctive copy (`rg -i "<target>" src public`) and confirm every asset and string is ours.
3. Append `## Result` to the contract, then close with the funnel decision (QUEUED, BANK or DECLINE with a reason), the resource registry, and `/jah-wrap`.

## Cost and meters

Codex passes draw the flat-rate ChatGPT pool. `jah-watch-video` needs a Gemini key. Bulk text goes through `jah-free` or Haiku (orchestration Rule 1). A first run on a real target is also the test of this skill: note anything that failed in `lessons.md`.
