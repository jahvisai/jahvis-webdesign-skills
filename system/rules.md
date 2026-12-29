# rules.md: JAHVIS Web Design (general rules for any web build)

> Canonical web-design rules for every JAHVIS web project (landing pages, client
> sites, standalone mockups, the storefront). A project-local CLAUDE.md (e.g. the
> JAHVIS Sites offer) always overrides this file. Supersedes the old webdesign-CLAUDE.md.
> For a from-scratch or full-redesign build, follow the reverse-engineering pipeline
> below; the full method lives in `REVERSE-ENGINEERING-PLAYBOOK.md` beside this file.

## Pick the track first (before anything else)
Two output paradigms. Choose by deliverable, state the choice in one line, then proceed.
- Track A, Static page: single `index.html`, Tailwind via CDN, vanilla JS. Use for
  one-off mockups, a fast pitch or landing page, cloning a reference, design
  exploration, anything handed off as plain HTML with no backend.
- Track B, App: Next.js App Router + React/TSX + Tailwind v4 + shadcn + Framer Motion.
  Use for multi-page or data-backed sites, anything deployed as an app, or any work
  inside an existing Next.js repo (it inherits that repo's CLAUDE.md).
Default to Track A for a brand-new standalone page, Track B when the work lives in
or becomes an app.

## Decided stack (side-by-side Bantify test builds, 2026-11-25)
Evidence: `STACK-TEST-2026-11-25.md`. Six stacks built
the same page; the winner was the simplest. Order of work for every human-steered site:
brief, then `DESIGN.md`, then brand, then three first-screen directions, then the one-session build, then the
screenshot loop, then comments, then quality checks, then deploy (app and SaaS add Supabase and Stripe).
- Default build: a borrowed `DESIGN.md` (VoltAgent/awesome-design-md or Refero Styles) made our own (accent
  from the client's icon or logo, our font pairing, one signature element), plus `frontend-design`, plus the
  screenshot loop checked rule by rule against `DESIGN.md`. Template: `site-kit/DESIGN.template.md`.
- Also installed: Vercel `web-design-guidelines` (one skill only) and Addy Osmani's
  `frontend-ui-engineering` and `accessibility-engineering` (skills only, never his plugin hooks).
- Optional: `jah-animated-webdesign` for a 3D first screen (no longer the default); Impeccable critique in a
  throwaway copy to add one signature idea (it downloads a program and pushes a sign-in, never in a client repo);
  21st Magic MCP for components (prompts leave the machine).
- Do not use: Taste Skill, stacked design skills (the four-skill combo was the most generic page),
  Awwwards MCP, plannotator, dimensional-drawing.
- Payments: Stripe Checkout through the official `stripe/ai` skill, test mode first. Accounts and data:
  Supabase with `supabase/agent-skills`, loaded per project.

## Always do first
- Invoke the `frontend-design` skill before writing any frontend code, every session,
  no exceptions. It is the craft engine (modern layout, type, motion, anti-generic polish).
- On Track B, also pull the matching `vercel:` skill for the piece you touch:
  `vercel:shadcn` (components, registry, theming), `vercel:nextjs` (App Router, server
  components), `vercel:react-best-practices` (React 19 quality).
- Check `brand_assets/` before designing (see Brand assets).
- Write the brief before any code (added 2026-11-23). Five lines, one sentence each: who the
  page is for, what they get, the one thing a visitor should do, the one accent color (used
  only on buttons and links), the one moment they should remember. Save it as `brief.md` in
  the project. A human-steered build asks the owner; the site-worker fills it from the lead's
  data and never interviews. The screenshot loop compares against the brief as well as the
  reference.
- A new standalone site folder starts with the starter rules file:
  copy `system/site-kit/CLAUDE.website.md` into it as `CLAUDE.md`.

## Reference images and clone-from-reference
- If a reference image or URL is provided: match layout, spacing, typography, and color
  exactly. Swap in placeholder content (images via https://placehold.co/, generic copy).
  Do not improve or add to the design.
- To clone a live site: capture a full-page screenshot plus the relevant CSS (firecrawl
  or DevTools), feed both, rebuild, then run the screenshot loop until it matches.
- If no single reference: do NOT design from a blank page. Run the reverse-engineering
  pipeline below to ground every choice in real, best-in-class sites.

## Reverse-engineering pipeline (from-scratch or full-redesign builds)
The proven method. Full detail + the archetype table are in `REVERSE-ENGINEERING-PLAYBOOK.md`.
Five stages, verify between each:
1. **Research.** Split the site into content *archetypes* (hero/link-in-bio, portfolio,
   storefront, learn/docs, course-landing, interactive-tool, or the business vertical).
   For EACH archetype, fan out one subagent (Workflow tool) that finds 5 real, live,
   best-in-class sites and returns structured analysis: hero, section order, palette hex,
   type, components, copy voice, motion. WebSearch/WebFetch to find + read; Firecrawl
   `-f markdown,branding,links --screenshot` to scrape (the `branding` format gives exact
   colors/fonts); screenshot the best.
2. **Diagnose.** Synthesize the universal skeleton, each archetype's DISTINCT pattern (so
   nothing reads alike), how to diverge from named competitors/siblings, and per-section
   component ideas.
3. **Compose (3 layers).** Layer 1: lift section order + hierarchy from the real exemplars.
   Layer 2: hand-adapt 21st.dev/Framer component ideas into Radix-free, themeable primitives.
   Layer 3: assemble as small config-driven sections fed by a data file (content separate
   from layout). Motion carries ONE signature scroll moment.
4. **Build.** Parallelize independent sections with subagents (each writes only its own
   files, no shared-file edits, so no conflicts). Every button/link must actually work.
5. **Verify.** typecheck + build green; screenshot-QA every page desktop + mobile; click
   every button; then produce a reverse-engineering PDF documenting references, tools,
   decisions, and the compose method. Deploy only on approval, then confirm live 200s.

## Screenshot QA loop (mandatory, at least 2 rounds)
- Serve on localhost first, never screenshot a file:// URL. Track A: `npx serve .` or
  `python3 -m http.server`. Track B: `npm run dev`.
- Screenshot with Playwright: the `jah-animated-webdesign` skill's `shoot.mjs` (phone, tablet,
  desktop), the offer engine's `qa.mjs` (1440 and 390), or the Playwright MCP. Navigate to the
  localhost URL, take a full-page screenshot, read it back, compare. (Corrected 2026-11-23:
  this line used to name the `chrome-devtools-mcp` as preferred. It is not set up on the
  MacBook, and it sends usage data and page addresses to Google unless two opt-out flags are
  set, so it is not the default.) For speed, run `npx lighthouse <url>` or paste the live
  address into pagespeed.web.dev.
- Pair with `jah-accessibility` for a WCAG pass before you call it done (replaces
  the retired `ecc:accessibility`; the old `design:accessibility-review` name never
  existed on either Mac).
- Compare specifically: "heading is 32px but reference shows ~24px", "card gap is 16px
  should be 24px". Check spacing/padding, font size/weight/line-height, exact hex colors,
  alignment, radius, shadows, image sizing.
- Iterate at least 2 rounds. Stop only when no visible differences remain or the user says so.

## Components (do not hand-build what already exists well)
- 21st.dev (https://21st.dev): 285+ hero components plus backgrounds, CTAs, features,
  footers, pricing, testimonials, navs (17+ categories), React + Tailwind, copy-paste with
  a built-in prompt. Use the official Magic MCP (https://21st.dev/mcp) to generate or insert
  components inline, or copy-paste from the site. Free tier is limited (about 2/day).
- shadcn registry (Track B): add components with `npx shadcn@latest add <name-or-url>`. Use
  the official shadcn MCP (https://ui.shadcn.com/docs/mcp) to search registries and run
  installs. Notable third-party registries that work with `npx shadcn add`: @aceternity,
  @magicui, @originui, and @7ovr (Base-UI-native).
- Compatibility caution: shadcn core and most third-party registries are Radix-based. If a
  project is on Base UI (e.g. shadcn `base-nova`), Radix interactive primitives need adapting
  or a Base-UI-native source (@7ovr). Pure-visual components (heroes, gradients, marketing
  sections) are framework-agnostic and drop in cleanly.
- Treat 21st.dev/registries as INSPIRATION for bespoke sites: hand-adapt into config-driven,
  Radix-free sections rather than shipping raw registry deps (keeps generated/tenant output clean).

## Imagery (photoreal, on-brand, no stock)
- Generate imagery with nano-banana-pro (Gemini 3 Pro Image) via a small script:
  `node scripts/gen-image.mjs "<prompt>" <out.jpg> <aspect>` (needs a `GEMINI_API_KEY`). Portable copy lives at `system/site-kit/gen-image.mjs`. Returns JPEG; prompts
  read "photorealistic, editorial, cinematic, no text, no logos".
- Use real screenshots (Playwright / chrome-devtools) for portfolio/project cards and template
  previews, framed in a faux browser chrome when they represent "a website".

## Brand assets
- Always check `brand_assets/` first (logo, colors, type, style guide). If assets exist, use
  them, do not use placeholders where real assets exist. If a palette is defined, use those
  exact values, do not invent brand colors.

## Anti-generic guardrails
- Colors: never use the default Tailwind palette (indigo-500, blue-600, etc.). Pick a custom
  brand color and derive from it.
- Shadows: never use a flat `shadow-md`. Use layered, color-tinted shadows with low opacity.
- Typography: never use the same font for headings and body. Pair a display/serif with a clean
  sans. Tight tracking (-0.03em) on large headings, generous line-height (1.7) on body.
- Gradients: layer multiple radial gradients. Add grain/texture via an SVG noise filter for depth.
- Animations: only animate `transform` and `opacity`. Never `transition-all`. Spring-style easing.
- Interactive states: every clickable element needs hover, focus-visible, and active states.
- Images: add a gradient overlay (bg-gradient-to-t from-black/60) and a color treatment layer
  with mix-blend-multiply.
- Spacing: intentional, consistent spacing tokens, not random Tailwind steps.
- Depth: surfaces have a layering system (base, elevated, floating), not all on one z-plane.

## Deploy
- Push to GitHub, connect Vercel, auto-deploy on commit, add the custom domain in Vercel.
  Claude Code can scaffold `.gitignore` and the Vercel link. Keep secrets in `.env.local`
  (gitignored) plus the Vercel env dashboard, never in the repo.

## Hard rules
- No em-dashes, ever (comma, period, colon, parentheses, or rewrite).
- Do not add sections, features, or content not in the reference; do not "improve" a
  reference design, match it.
- Do not stop after one screenshot pass.
- Do not use `transition-all`. Animate only `transform` and `opacity`.
- Do not use default Tailwind blue/indigo as the primary color.
- New skills, tools, or commands you create are named `jah-*`.

## Generated tenant mockups (the site-worker engine), decided 2026-09-02

These four decisions came out of the Nate Herk teardown
and one failed barbershop mockup. They bind the site-worker's design system
(`skills/jah-animated-mockup/SKILL.md`) and any session that
hand-builds a mockup for a lead.

1. **Every mockup opens with a sub-second opening and hero entrance animation.** Five hero
   elements (`data-in="1".."5"`) arrive 110ms apart with 22px of travel on an ease-out
   curve, the last landing by 820ms; static under `prefers-reduced-motion`; no preloader,
   curtain or logo intro. Measured from the AIS site's 0.875s entrance and capped at 1.0s.
2. **Every tenant site gets its OWN palette, computed, never chosen.** `ops/site-worker/
   palette.mjs` derives six colour roles and two fonts from the industry family, the business
   name (seeded) and the real photos' dominant hue, and injects them as data. The brass and
   gold band (hue 25 to 50 at saturation over 0.3) is forbidden for everything but
   restaurants. Never JAHVIS blue, never our admin app's ink and gold, never a house base.
3. **Headlines split by word, never by character.** Word spans are `inline-block` with
   `white-space: nowrap`, and the space is a real text node between them.
4. **A mockup is verified by rendering it before anyone sees it.** `qa.mjs` renders at 1440
   and 390, checks headline integrity, the entrance, token equality, photo relevance,
   duplicates, slop tells, rating integrity, overflow, touch targets, section proportion and
   layout monotony, and writes a contact sheet plus `qa-report.json` that the QC judge reads
   by path before it looks at the screenshots.

The refuse list that the checks enforce: section counters, scroll cues, `transition: all`,
custom cursors, `mix-blend-mode: difference`, an eyebrow above more than one heading in
three, identical card grids, three equal columns, glass blur as decoration, gradient text,
neon glows, em dashes, filler verbs, fake dashboards, invented statistics.

The reverse-engineering pipeline above is for from-scratch sites a human is steering. The
site-worker cannot interview anyone or research five competitors per lead, so it runs on the
numeric floor in that skill instead. The floor's numbers come from scroll-craft
(`references/taste.md` in the public repo https://github.com/nateherkai/scroll-craft; the local vendored copy was removed 2026-11-06, clone it on demand).

## Craft and offer rules promoted from lessons (2026-11-19)

The site-worker code is private.

**Brand and plans**
- No palette, token or type-system work until a brand asset (guide, logo art, locked bible) or an explicit visual
  sign-off exists. If brand truth is missing, stop, show the client a visual A/B (two mockups or token boards), get a
  pick, then build. Every design plan names the brand asset, with its file path, that the tokens come from.
- A client's color words ("my electric blue") mean the brand asset's value, never the last shipped look. If no asset
  pins it, ask with two or three swatches on candidate canvases before token work.
- Every design plan has a BANNED section that copies sibling and competitor signatures (hexes, component patterns,
  type stacks) verbatim from the newest divergence research. Diff proposed tokens against it before building: a match
  is a stop.
- Read this file before the first build, even for a same-day demo.

**Generators and motion**
- A design system for a generator never holds a single concrete palette. Give one block per family, or compute the
  tokens in code and inject them as data. Guard by hue band, not by Delta-E. When adopting a downloaded skill's
  palette, ask what its default exists for.
- An entrance transition needs a painted "before" state: add the triggering class after first paint (last thing in
  `<body>`, inside two nested `requestAnimationFrame` calls), with a `<noscript>` and `@media (scripting:none)`
  fallback. Prove it: computed opacity differs at 50ms and 1000ms, and every element is on screen.
- Never lazy-load an element whose reveal depends on it. Resize phone photos to about 900px (`sips` needs the sandbox
  off) and add a timed safety net that forces the reveal class.


