# Decision: the web design stack, picked by side-by-side Bantify test builds

Date: 2026-11-25.

## What happens to your websites from now on

1. **Where it starts.** A new site starts from one starter folder: a rules file, a brief, a `brand_assets/`
   folder and a `DESIGN.md` (the written design system: colors, fonts, spacing, components).
2. **Each step.** Brief, then pick a reference design system and make it yours, then logo and brand, then
   build the whole front page in one session, then screenshots and fixes, then comments and edits, then
   quality checks, then live on Vercel. App and SaaS sites add a database, accounts and Stripe at the end.
3. **Where it ends.** A live site on its own domain, checked on phone and desktop.
4. **What could stop it.** No brief (the AI guesses), no real screenshots of the product, or skipping the
   screenshot loop.
5. **What changed today.** The default build method is now "borrowed and adapted DESIGN.md plus the official
   frontend-design skill plus the screenshot loop". Our animated kit becomes an optional add-on for a
   "wow" first screen, not the default.

## The test

Six stacks built the same Bantify landing page from the same brief, the same copy and the same icon. Same
model (Sonnet), one HTML file each, at most two fix rounds, same screenshot check. Every build passed the
automatic check (no errors, no sideways scroll on a phone, reduced motion honored). So the scores below are
about quality, not bugs.

Scores are 1 to 5. Judged by Claude (Opus) from the screenshots.

| Stack | First screen clear | Looks professional | Original | Whole page | Student cost and risk | Total |
|---|---|---|---|---|---|---|
| s6 Borrowed DESIGN.md plus frontend-design | 5 | 5 | 3 | 5 | 5 (no install, MIT text files) | **23** |
| s1 Baseline frontend-design only | 4 | 4 | 3 | 4 | 5 | 20 |
| s4 Impeccable | 4 | 4 | 5 | 4 | 2 (downloads a 21 MB program to the home folder, pushes a sign-in) | 19 |
| s2 Our animated kit | 3 | 4 | 4 | 3 | 4 | 18 (unfair: the kit ships a finished Bantify example, so it was copied, not built) |
| s5 Combo: Taste, Impeccable, Emil, Stageshow | 3 | 4 | 2 | 4 | 1 (four skills, they disagree, the same sign-in push) | 14 |
| s3 Taste Skill | 3 | 3 | 3 | 2 (8,100 px page, big empty gaps, its own gate failed twice) | 3 | 14 |

What the screenshots showed:

- **s6 won** because the product demo (a TextEdit window with the sentence landing) sits in the first screen,
  and every section after it follows one set of written rules. It reads like a real shipped Mac app site.
  Weak point: it looks close to Raycast, the brand it borrowed from. The fix is in the method: borrow the
  rules, then change the accent, the type pairing and one signature element.
- **Impeccable** made the most original page (a court reporter's paper tape that matches dictation). Best as a
  second pass to add a signature idea, not as the base. It downloaded a 21 MB program outside the project
  and twice told the agent to tell the user to sign in or run its doctor command.
- **More skills made it worse.** The four-skill combo was the most generic page. The skills conflicted, and the
  agent spent its effort settling them.
- **Taste Skill** followed its own "one section per screen" rule into a page that is mostly empty space on a
  desktop, and its kit scripts do not work in a plain file.

Limits: one run per stack, a Sonnet model, single-file pages. A different brief could reorder the middle.
The top result and the bottom two are clear enough to act on.

## The decided stack, step by step

| Step | Default (use this) | Optional add-on | Do not use |
|---|---|---|---|
| Set up the folder | Starter folder: `system/site-kit/CLAUDE.website.md`, `BRIEF.md`, `brand_assets/`, `DESIGN.md` | | |
| Install once | Claude Code; Anthropic `frontend-design`; Vercel `web-design-guidelines` skill only; Addy Osmani `frontend-ui-engineering` and `accessibility-engineering` skills only; Playwright for screenshots | Codex for images and a second opinion | Awwwards MCP (scrapes, heavy), plannotator (hooks, phones home), dimensional-drawing (install hook) |
| Brief | Three first-screen answers, one memorable moment, one accent, the one action | | |
| Design system | Pick one `DESIGN.md` from VoltAgent/awesome-design-md or Refero Styles that fits the product, then make it yours (accent, fonts, one signature element) | open-design's library of systems, read only | Copying a real brand's logo, images or words |
| Logo, icon, brand | Codex image tool for the icon (estate rule), colors and fonts set in `DESIGN.md` | brand-identity-skill or logo-design-skill (both TRY, untested here) | |
| Directions | Ask for three first-screen directions side by side, pick one (Claude Design canvas does this well) | oil-ui | |
| Build the front end | One session: frontend-design plus `DESIGN.md` plus the brief | Our `jah-animated-webdesign` kit for a 3D first screen; 21st Magic MCP for ready components (free key, prompts leave your machine); Stageshow ideas for product demos | Installing Taste, Impeccable and Emil all together |
| Screenshot loop | Phone and desktop screenshots, two fix rounds, rule-by-rule check against `DESIGN.md` | | |
| Signature pass | | Impeccable critique in a throwaway copy, to add one distinctive idea | |
| Feedback and edits | Claude Design comments for design changes; Vercel toolbar comments on the live preview (our Vercel MCP reads them); Codex in-app browser comments | | |
| Quality checks | Speed, phone, accessibility and search basics (`web-design-guidelines` and the checks in `rules.md`) | modern-web-guidance pinned, telemetry off | |
| Deploy | GitHub, Vercel, own domain | | |
| Database and accounts (app and SaaS) | Supabase with `supabase/agent-skills`, loaded per project | | |
| Payments (app and SaaS) | Stripe Checkout with the official `stripe/ai` skill, test mode first | | |

## Changes to earlier verdicts (2026-11-23)

- Impeccable, Taste and Emil: still not installed for students. Now backed by a test, not only by reading.
- `stripe/ai`: the 2026-11-25 intake said DECLINE as "off topic". Overruled: it is the default for the payments step.
- New ADOPT: Vercel `web-design-guidelines`, Addy Osmani's two UI skills (skills only, not the plugin).
- New default: the borrowed DESIGN.md method (Mariah's guide, awesome-design-md). It replaces "our kit first".

