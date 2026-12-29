---
name: jah-website-design
description: "Design and build a website or landing page that does not look AI-made: brief, borrowed DESIGN.md, three directions, one-session build, phone and desktop screenshot loop, then a design critique and one signature idea. Merges the best tested rules from Taste, Impeccable, Emil and Stageshow with conflicts settled. Use for 'build my website', 'landing page', 'make this page look better', 'design review this page'."
origin: JAHVIS.ai, 2026-11-30. Built from the 2026-11-25 six-stack Bantify test (borrowed DESIGN.md plus frontend-design scored 23 of 25; Taste and the four-skill combo scored 14).
---

# jah-website-design

**Copy check (required before anything ships):** write to `skills/jah-copy-check/copywriting.md`, then run `python3 ~/.claude/skills/jah-copy-check/copy_check.py <draft> --type web` and fix every FAIL line until it exits 0 (max 2 rounds). Exit 2 is not a pass. Skill: `jah-copy-check`.


One skill so you do not need four that disagree. It is plain text: nothing to download, nothing runs on its own,
no sign-in. It works on top of Anthropic's `frontend-design` skill and uses `jah-screenshot` (in `jah-browser`) for screenshots.

## Which rule wins

When two rules disagree, the higher one wins:

1. `brief.md` (who it is for, the one action, the accent, the moment to remember)
2. `DESIGN.md` (this site's written design system)
3. Files in `brand-assets/` (real logo, colors, fonts; app screenshots only as `references/demo.md` allows)
4. This skill and its `references/`
5. Any other design skill

## The method (do these in order)

1. **Brief.** Read `brief.md`. Missing? Ask these five questions, one message: who is it for, what do they get, the one
   thing a visitor should do, one accent color, one moment to remember. Save the answers as `brief.md`.
2. **Gather.** Read `brand-assets/` (search its subfolders too: a brand kit may keep guidelines and logos deeper) and `references/` in the project (sites the person likes, screenshots,
   components). Note from each reference only layout, spacing, type and pacing. Never copy words, images or logos.
3. **Find components (always, before building).** Our rule: look at https://21st.dev first. List each
   component the page needs (hero, stepper, banner, card, form, button row). Check `references/library/README.md`
   first. Then browse 21st.dev for each one (Heroes, Steppers, Alerts, Banners, Cards, Forms, Buttons) and pick the
   best. Restyle it to the `DESIGN.md` tokens. A plain HTML/CSS site remixes it in vanilla CSS and JS: no React, no
   shadcn install. Add every pick to the library (how: the README there) and save a screenshot to
   `references/library/assets/<slug>.png`.
4. **Design system.** If `DESIGN.md` is missing, pick a fitting borrowed system (VoltAgent/awesome-design-md,
   Refero Styles, or the reference site the person likes most), then make it ours: change the accent to the brief's,
   change the font pairing, add one signature element. Fill `templates/DESIGN.template.md`. Show it before building.
5. **Three directions.** Describe three first-screen directions in a few lines each (layout, type, the signature
   element). Pick by the brief, or ask the person when they asked to choose. Never build all three in full.
6. **Build in one session.** Use `frontend-design` first, then build the whole page from `DESIGN.md`. Follow
   `references/design-rules.md`, `references/motion.md` and, for any product demo, `references/demo.md`.
7. **Screenshot loop.** Do not write a screenshot script. Run, with the Bash sandbox off:
   `node <this skill>/../jah-browser/scripts/jah-screenshot.mjs <project folder, page.html or dev server URL> --out shots/`
   It serves the page, shoots 1440, 390 and 320 px wide, makes one labelled sheet and lists side scroll, broken
   images, missing fonts and console errors (more options: `jah-browser/references/jah-screenshot.md`). Fix what it
   lists, look at the sheet and the full-size shots, then check each numbered rule in `DESIGN.md` and the checks at the end of `references/critique.md`. Fix and
   repeat. At least two rounds, at most four.
8. **Critique and signature pass.** Run `references/critique.md`: score, list the three biggest fixes, then propose
   one distinctive idea that fits the brief. Apply the fixes. Apply the idea only if the person agrees or asked for it.
9. **Report.** Say what you checked, what you changed, and what you could not check.

## Optional add-ons (only when installed and asked for)

- `jah-animated-webdesign`: a 3D particle first screen. Use its template, then keep every rule here for the rest.
- 21st.dev Magic MCP: pulls a component straight in. React sites only. Browsing 21st.dev is not optional (step 3).
- Codex image tool: the icon or an image the brief needs. Never stock photos.

## Never

- Run another skill's installer, binary, hook or "doctor" command, or tell the person to sign in to a design tool.
- Force every section to one screen tall. It made 8,100 px pages with empty gaps in our test.
- Invent reviews, logos, numbers or customer quotes. Leave the section out and say so.
- Put the site on GitHub or Vercel before the person says so.
