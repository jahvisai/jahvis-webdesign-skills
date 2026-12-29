# Component library (from 21st.dev)

Rule (the owner, 2026-12-18): when designing a website, first look at https://21st.dev for the best components and
templates. This folder keeps what we picked, so the next site starts here.

## How to choose

1. Look in this table first for the component you need.
2. Then browse 21st.dev (Heroes, Steppers, Alerts, Banners, Cards, Forms, Buttons) and compare.
3. Pick the one that fits the brief and `DESIGN.md`. Restyle it to our tokens.
4. Plain HTML/CSS site: remix it in vanilla CSS and JS. No React, no shadcn install.

## How to add an entry

1. Copy any file in `components/` to `components/<category>/<slug>.md`.
2. Fill: name, 21st.dev URL, category, good for, where used, notes (what we changed).
3. Save a screenshot as `assets/<slug>.png`.
4. Add one row to the table below.

## Index

| Name | 21st.dev URL | Category | Good for | Used in | Notes |
|---|---|---|---|---|---|
| Stepper | https://21st.dev (search "stepper", shadcn style) | steppers | "How it works" steps | a client thank-you page | [entry](components/steppers/stepper.md) |
| Rainbow banner | https://21st.dev (search "banner", fumadocs style) | banners | Notice strip that catches the eye | a client landing page | [entry](components/banners/rainbow-banner.md) |
| Dub banner | https://21st.dev/community/components/s/cta?preview=%2F%40dubinc%2Fcomponents%2Fbanner | banners | Slim announcement bar | Considered, not used | [entry](components/banners/dub-banner.md) |
| Spotlight card | https://21st.dev/community/components?preview=%2F%40jahed%2Fcomponents%2Fspotlight-card | cards | Glow border around a form or card | a client landing page forms | [entry](components/cards/spotlight-card.md) |
| Stacked banner buttons | https://21st.dev (search "banner buttons") | buttons | Row of small pill buttons | proof-document chips on a client page | [entry](components/buttons/stacked-banner-buttons.md) |

Rows with a search hint have no saved page URL (2026-12-18). Replace it with the real URL the next time you open that component.
