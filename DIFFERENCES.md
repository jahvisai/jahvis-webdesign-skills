# What each webdesign skill is for, and how they differ

## Pick by the job

| The job | Use this | What you get |
|---|---|---|
| A normal website or landing page | `jah-website-design` | A page built from a brief and a written design system |
| A page with a 3D, animated first screen | `jah-animated-webdesign` | One HTML file built on one of three finished templates |
| A page that plays a video as you scroll | `animated-website` (not in this repo) | One HTML file driven by video frames |
| Demo sites for local businesses, made automatically | `taha-animated-mockup` | A four-page site in one HTML file |
| The same job, when the main one fails to load | `jah-animated-mockup` | A one-page site in one HTML file |
| Let a paid client edit their finished site | `jah-client-dashboard` | The same site with edit markers added |
| Copy how an app works | `jah-clone` | A feature list, a plan and a build. Never the brand, words or code |
| A quick page from an offer | `/build-page` (not in this repo) | One HTML file. This is an older command |
| A landing page for one Meta ad | [`jah-ads-landing-page`](https://github.com/jahvisai/jahvis-skills/tree/main/plugins/jah-ads-landing-page) | A page from one of eleven templates, with lead saving |

## The five page builders side by side

| | jah-website-design | jah-animated-webdesign | taha-animated-mockup | jah-animated-mockup | /build-page |
|---|---|---|---|---|---|
| Who runs it | A person | A person | The site builder | The site builder, as backup | A person |
| Where the design comes from | A borrowed `DESIGN.md`, changed to fit the brand | Three fixed templates: signal, counsel, folio | The same three templates, in a newer version | Colors and fonts worked out by code | Built-in default colors |
| Motion | One entrance and at most one later moment | 3D dots that follow the scroll | 3D dots that follow the scroll | A short entrance and one scroll effect | None set |
| Research | Sites the person likes, 21st.dev | Up to 8 web calls | Up to 8 web calls, with a source for each fact | None. Uses the lead's data only | Asks the person |
| Checks | Screenshots, then a scored critique | One command: screenshots, copy and layout | Automatic page checks | Automatic page checks | None |

`jah-animated-webdesign` started as a copy of `taha-animated-mockup` on 2026-11-19. We changed it for products and apps.
The two have drifted since. For example, the builder's `signal` template now shows the trade's own icon in dots.
The copy here still shows a planet. The newer kit files are in our private repo, so only its `SKILL.md` is here.

## The checking skills

| Skill | What it checks |
|---|---|
| `jah-browser` (screenshot command only) | Takes desktop and phone pictures. Lists side scroll, broken images, missing fonts and errors |
| `jah-accessibility` | Contrast, keyboard use, alt text, headings, forms and motion (WCAG 2.2 AA) |
| `jah-copy-check` | Unclear, passive or hyped words |
| [`jah-landing-page-audit`](https://github.com/jahvisai/jahvis-skills/tree/main/plugins/jah-landing-page-audit) | Scores a live page out of 100 and tests its lead form |
| [`jah-funnel-tracking-qa`](https://github.com/jahvisai/jahvis-skills/tree/main/plugins/jah-funnel-tracking-qa) | Checks that a lead is saved and that Meta counts it once |
| [`jah-element-grab`](https://github.com/jahvisai/jahvis-skills/tree/main/plugins/jah-element-grab) | Not a check. Copies one page element's code and picture so another session can use it |

## Used on websites, but not in this repo

- `animated-website`: turns a video into picture frames and plays them as the visitor scrolls. We have no record of
  where it first came from, so we do not republish it.
- `/build-page`: asks seven questions about an offer, then writes one HTML landing page. We have no record of where it first
  came from either.
- `jah-form`: builds client forms. Each form saves the full answers before it says "saved". Its files describe our private
  systems.
- `jah-motion-graphics`: mostly for video. One part covers animation in React sites.

## Our process for a site a person steers

1. Write a five-line brief: who it is for, what they get, the one action, one accent color, one moment to remember.
2. Pick a `DESIGN.md` to borrow. Change the accent, the fonts and one signature element.
3. Add the brand files. Describe three first screens and pick one.
4. Build the whole page in one session with Anthropic's `frontend-design` skill.
5. Take desktop and phone screenshots, fix, and repeat at least twice.
6. Check access, words and speed. Then put it on Vercel.

We chose this after a test on 2026-11-25. Six tool sets built the same page. The borrowed `DESIGN.md` method scored 23 out
of 25. Our animated kit scored 18. Stacking four design skills scored 14. It was one run each, and Claude did the scoring.
We wrote `jah-website-design` after that test, so we have not scored the skill itself.

## Problems we already know about

1. **Two rule sets disagree on looks.** `system/rules.md` asks for layered gradients and a dark overlay on photos.
   `skills/jah-website-design/references/design-rules.md` bans overlays on photos.
2. **`/build-page` breaks our own rules.** Its default accent is `#6366f1`, the Tailwind indigo that `system/rules.md`
   bans. It also has no screenshot step.
3. **The builder does not use the test winner.** It uses the animated kit by default, and that kit scored 18 to the winner's 23.
   The test page was a Mac app, not a local business, so we do not know which wins for local businesses.
4. **Accessibility rules do not match.** `jah-accessibility` allows 24-pixel tap targets. Other files ask for 44. It also
   uses `chrome-devtools-mcp`, which `system/rules.md` says not to use by default.
5. **Names do not match.** Some files say `brand_assets/`, others say `brand-assets/`. `system/rules.md` still names
   `shoot.mjs`, which `finish.mjs` replaced.
6. **The rules list tools as installed that we did not find.** On 2026-12-29 we looked for `web-design-guidelines`,
   `frontend-ui-engineering` and `accessibility-engineering` on one of our Macs. None was in its skill folders.
7. **Skills overlap.** `jah-website-design`, `jah-animated-webdesign` and `/build-page` can all answer "build me a landing
   page".

## What we would like reviewed

1. Which skills should we merge or cut?
2. Should the site builder move to the `DESIGN.md` method?
3. Which rule should win in each conflict above?
4. What is missing? We know search setup (SEO) and a speed pass mark are thin.
