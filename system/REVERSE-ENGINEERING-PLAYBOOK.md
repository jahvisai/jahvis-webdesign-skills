# Reverse-Engineering Web Design Playbook

The repeatable method used to build the JAHVIS Sites template gallery. Use it to design any
site by grounding every decision in real, best-in-class references instead of guessing. It is
stack-agnostic; the examples assume Next.js + Tailwind + Framer Motion but adapt to yours.

## The 5-stage pipeline

1. **Research**, For each distinct *content archetype* on the site (see mapping below), find
   FIVE real, currently-live, genuinely well-designed sites and analyze each: hero pattern,
   section order top-to-bottom, palette (hex), typography (display + body feel), notable
   components, copy voice, motion. Fan this out with the Workflow tool / parallel subagents
   (one agent per archetype), each returning structured data. Prefer award-worthy custom sites
   (Awwwards, Godly, Land-book, agency portfolios), never Wix/Squarespace defaults.
2. **Diagnose**, Synthesize: (a) the patterns EVERY good site shares (the universal skeleton),
   (b) what makes each archetype look DIFFERENT so no two sections read alike, (c) how the site
   should diverge from named competitors/siblings, (d) concrete component ideas per section.
3. **Compose**, The 3-layer method (below): real-site skeleton + adapted components + clean
   config-driven sections.
4. **Build**, Implement section by section. Distinct palette/type/signature per major area.
   Parallelize independent sections with subagents (each writes only its own files, no shared-file
   edits, so there are no conflicts). Every button/link must work (anchors, tel:, mailto:, routes).
5. **Verify**, typecheck + build green; screenshot-QA every page desktop + mobile; click every
   button; then (only on approval) deploy and verify live 200s. No unverified "done."

## The stack (tools + what each does)

- **frontend-design skill**, invoke FIRST. Forces a distinctive, intentional identity (a real
  display+body type pairing, one signature element, a considered palette). Avoid the AI-default
  looks (cream+serif+terracotta / near-black+acid-green / broadsheet hairlines).
- **WebSearch + WebFetch**, discover the 5 exemplars per archetype and read their live content.
- **Firecrawl** (`firecrawl scrape <url> -f markdown,branding,links --screenshot`), the `branding`
  format extracts exact colors/fonts/logo; deep-scrapes JS-rendered sites.
- **21st.dev magic MCP** (`mcp__21st-dev_magic__21st_magic_component_inspiration`) + **shadcn
  registry**, component INSPIRATION only. Hand-adapt each into a Radix-free, config-driven section;
  do not drop raw registry deps into shipped output. If the MCP is not connected, browse 21st.dev /
  framer via Firecrawl/WebFetch.
- **nano-banana-pro** (`node scripts/gen-image.mjs "<prompt>" <out.jpg> <aspect>`, needs
  GEMINI_API_KEY), photoreal / branded imagery. Prompts: cinematic, editorial, "no text, no logos".
- **Playwright / chrome-devtools-mcp**, screenshot references + your own pages (scroll-trigger
  reveals before full-page grabs), and render the process PDF.
- **Workflow tool + subagents**, parallel research waves + parallel section builds; keep the main
  thread clean and verify between phases.

## The 3-layer compose method

- **Layer 1 (skeleton):** lift the SECTION ORDER and information hierarchy from the best real
  exemplars for that archetype (not their pixels).
- **Layer 2 (components):** hand-adapt 21st.dev/Framer component ideas into Radix-free, themeable
  primitives (scroll-morph hero, count-up stat, marquee, bento/spotlight cards, before/after slider,
  interactive tool UI). Framer Motion for the one signature scroll moment.
- **Layer 3 (assembly):** assemble as small, config-driven sections in your stack, fed by a data
  file so content is separate from layout. Standard vs Premium (or lean vs cinematic) = same data,
  different section set + motion.

## Design principles (from frontend-design)

Hero is a thesis: open with the most characteristic thing. Typography carries the personality: pick
a display + body pairing you would not use on every project; make the type a memorable part of the
page. Structure encodes meaning (don't use 01/02/03 unless it's a real sequence). One signature
element, everything else quiet. Match complexity to the vision. Copy is design material: plain,
active, specific over clever. Quality floor without announcing it: responsive to mobile, visible
focus, reduced-motion respected. NO EM-DASHES, ever.

## Adapting to a personal-brand / portfolio / storefront / learn / tool site

Map each site area to a content archetype and research 5 real exemplars of each:

| Site area | Archetype to research (find 5 real best-in-class each) |
|---|---|
| Hero / link-in-bio | Top creator / founder personal-brand landing pages |
| Featured projects / portfolio | Designer & developer portfolios (case-study / project-card layouts) |
| Storefront (free + paid) | Custom creator digital-product storefronts (clear free-vs-paid, pricing, CTAs) |
| Learn / free advice | Dev-tool & "learn/docs-marketing" sites (code snippets, copyable recipes, callouts) |
| Course curriculum preview | Cohort/self-paced course & curriculum landing pages (module/lesson previews) |
| Interactive tool (e.g. generator) | Interactive tool / playground / generator pages (input -> live output UX) |

Then diverge deliberately from your own siblings so the ecosystem is coherent but each site is
distinct.

## Deliverable: the process PDF

Render a branded HTML -> PDF (Playwright `page.pdf`, load via `file://` so images resolve) that
documents: the 5-stage pipeline, the tools used, the 3-layer compose method, the universal skeleton
+ overall patterns, a page per archetype (the 5 references + a live capture + the distinct pattern +
palette + your build), and the competitor divergence. This is both a spec and a teaching asset.

## Brand + hard rules

- Brand truth: the project's OWN brand source and its project-local CLAUDE.md always win on brand,
  voice, and design tokens. If a project's brand is still DRAFT, treat brand outputs as provisional and
  flag them. Never pull brand from older or archived brand folders.
- Voice is the operator's: sharp, specific over claims, "I/you" not "we", no hype filler, NEVER
  sound like an ad. NO EM-DASHES anywhere (chat, copy, commits, comments).
- New skills/tools named `jah-*`. Loom-safe: never echo secrets or private identifiers.
- Commit verified units as you go; do NOT deploy or send anything outward without explicit approval.
- This method can later be folded into `~/systems/webdesign/` via `/jah-systems-audit webdesign`.
