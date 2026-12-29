# Website rules for this project

Read this file before you write or change any page in this folder.

## Before you write code

1. Read `brief.md`. It says who the page is for, what they get, the one thing a visitor should do, the one accent color and the one moment to remember. If it is missing, ask me those five questions first.
2. Look in `brand-assets/` and all its subfolders (a brand kit often has them). Use the real logo, colors, fonts and photos you find there. Never invent a brand color when one is given. If `brand-assets/DESIGN.md` exists, its colors and fonts win. App screenshots are different: use them only as the "App screenshots ready" line in `brief.md` allows (the skill's `references/demo.md`).
3. Read `DESIGN.md` (at the top of this folder, or in `brand-assets/`). It is the design system: colors, fonts, spacing, components and numbered rules. Follow it exactly. If it is missing, stop and offer to make one: borrow a fitting system from VoltAgent/awesome-design-md, then change the accent, the fonts and one signature element so it is ours.
4. Use the `jah-website-design` skill and the `frontend-design` skill before writing any page code.
5. After each build round, take a phone (390 px) and a desktop (1440 px) screenshot and check them against the numbered rules in `DESIGN.md`, one by one. Fix, then check again. Two rounds at least.
6. If I gave you a reference site or screenshot, match its layout, spacing and type. Do not copy its words, images or logo.

## How the page must look

- One accent color. Use it only on buttons and links.
- Never use the default Tailwind colors (indigo-500, blue-600 and so on). Build the palette from my accent color.
- Two fonts at most: one for headings, one for body text. Never the same font for both.
- The top of the page answers three questions without scrolling: who is this for, what do they get, what do they do next.
- One main button per screen. It says what happens when you click it.
- No made-up reviews, customer quotes, logos or numbers. If you need proof and I gave none, leave the section out and tell me.
- No stock photos. Use my real images, or ask me before generating one.
- Every button and link has a hover state, a keyboard focus state and a pressed state.

## Motion

- One moving thing per screen. Text is readable the moment it appears.
- Animate only `transform` and `opacity`. Never `transition-all`.
- Respect the reduced-motion setting: when it is on, show the page with no animation.

## Check your own work (every time, before you say "done")

1. Run the site on localhost. Never check a `file://` address.
2. Take a screenshot at desktop width (1440) and at phone width (390).
3. Compare each screenshot with the brief and the reference. Name what is off in exact terms, for example "the headline wraps to four lines on the phone".
4. Fix it and take the screenshots again. Do at least two rounds.
5. Run `npm run lint` and `npm run build` and fix every error.
6. Tell me what you checked and what you could not check.

## Speed

- Images are compressed and sized for where they show. The first image a visitor sees loads first; the rest load as they scroll.
- The main content must show within 2.5 seconds on a phone, and the page must not jump while it loads.

## Safety

- Keys and passwords go in `.env.local`, never in code and never in chat. `.env.local` is in `.gitignore`.
- Do not put the site on GitHub or Vercel until I say so.
- Do not delete files you did not create without asking.

## Words

- Short, plain sentences. No filler such as "unlock", "seamless", "elevate" or "revolutionize".
- No em-dashes.
