# COUNSEL template guide 

A dark, calm, people-first editorial page over ONE fixed particle world. Each section names the
formation the world takes while that section fills the screen (`data-form`), and the world morphs
between them with the scroll. Pills for buttons, soft glass panels, one brand glow.
Reference: `example.html` in this folder (a dental practice). Copy its structure.

## Tokens (your `:root` block, hex values only)

```css
:root{--bg:#05080c;--bg-2:#0a1016;--ink:#eef2f5;--ink-2:#b7c2cb;--ink-3:#7d8a95;
      --brand:#XXXXXX;--display:'...',system-ui,sans-serif;--text:'...',system-ui,sans-serif}
```

- Keep `--bg`, `--bg-2`, `--ink`, `--ink-2`, `--ink-3` (you may shift `--bg` a few points toward the
  brand hue: navy `#05070e`, green `#040a08`, plum `#08060c`).
- `--brand`: the business's brand colour from research, else the suggested palette `accent`. It must
  glow on near-black: a clear mid-to-bright tone (teal, blue, emerald, violet, coral, amber). Too dark:
  lighten it. Grey/black/white brand: use a calm industry colour (dental/medical teal `#14a0a8`,
  legal/finance blue `#3d8bff`, wellness green `#3fbf8f`, beauty rose `#e86a8a`, real estate gold `#d9a440`).
- `--brand-ink` is computed by the kit. Do not set it.

## Font pairings (`variation_seed % 3`, or closest to their brand)

| # | display | text | Google Fonts `family=` params |
|---|---|---|---|
| 0 | Sora | Manrope | `Sora:wght@400;500;600;700&family=Manrope:wght@400;500;600;700` |
| 1 | Outfit | Plus Jakarta Sans | `Outfit:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700` |
| 2 | Space Grotesk | Inter | `Space+Grotesk:wght@400;500;600;700&family=Inter:wght@400;500;600;700` |

## Home: section order (each top-level section carries `data-form`)

1. `section.hero#hero` `data-form="photo"` when `photo_urls` has a real photo of people, the team, the
   storefront or the work (give it `data-src="<that url>"`); otherwise `data-form="name"`.
2. `section.sec.statement` `data-form="nebula" data-dim="0.45"`: one strong sentence about how they work,
   with the key phrase in `<em>`.
3. `section.scene.is-right` `data-form="text:<real number>"`: the rating, years in business, number of
   services, or a year founded, with `.num` and a `.lede` that explains it. Only a REAL number. No real
   number: use `data-form="globe"` with a section about where they are and who they serve.
4. `section.sec` `data-form="helix"` (or `wave`, `columns`, `cube`) `data-dim="0.35"`: services as
   `.panels` > `.panel` (3 to 6, real names, one concrete outcome each).
5. `section.scene` `data-form="globe"` (or `ring`, `orbit`): place, people or approach. If the hero used
   `name`, this one can be `photo` with a second photo.
6. Reviews `section.sec` `data-form="nebula" data-dim="0.3"` with `.quotes` (2+ real reviews only), or a
   `.photos` strip (3+ photos), or a `.tl` timeline of a visit.
7. `section.scene.is-center` `data-form="monogram"` (or `name`): the closing call to action.

Put `data-jv-reveal` on sections 2 to 7.

## Inner pages

Start with `section.page-hero` with a `data-form` (`helix`, `orbit`, `globe`, `ring`, `wave`) and the
h1. Then 2 to 4 sections from: `.rows` > `.row` (service detail), `.faq`, `.panels`, `.tl` (steps or
history from research), `.photos`, `.quotes`, `.contact` (`.panel`s with phone, address + map link,
hours table, booking link), a closing `.scene.is-center`. Every section on every page needs a
`data-form`; text-heavy ones use `nebula` or `wave` with `data-dim` 0.25 to 0.35.

## Formations (`data-form`)

| value | use |
|---|---|
| `photo` | halftone of `data-src` (or the first photo). Faces and storefronts read best. Crisp. |
| `name` | the `short_name` in dots, two lines when long. Crisp. |
| `monogram` | the initials. Crisp. |
| `text:XYZ` | a short real number or word, max 6 characters: `text:4.9`, `text:1998`, `text:24/7`. Crisp. |
| `nebula` | soft cloud. Use behind dense text. |
| `globe` `ring` `orbit` `helix` `wave` `galaxy` `bars` `network` `cube` `columns` `sphere` `ground` | 3D forms that drift slowly |

Placement: `.scene` puts the formation on the right (copy on the left); `.scene.is-right` puts copy on
the right and the formation on the left; `.is-center` and `.sec` centre it behind (dim it with
`data-dim`). Override with `data-place="left|right|center"`. On phones the formation sits at the top of
the screen behind the text, dimmed; the kit handles that.

## Components

- Header: `header.hd[data-header]` > `.wrap` > `.brandmark` (`.mk` initials) + `nav.nav` (pill group) +
  `.btn.btn--brand` (phone) + `button.burger[data-menu]`; then `nav.menu` with `.menu-foot`.
- `<div class="grain" aria-hidden="true"></div>` right after `<body>`.
- Type: `.h1 .h2 .h3 .lede .eyebrow .glow .num .ink2 .ink3`. Eyebrows: at most one per section.
- Buttons: `.btn.btn--brand` (filled pill with glow), `.btn` (outline). Hero primary also `btn-primary`.
- `.chips` > `.chip` (`<i></i>` dot + `<b>4.9</b> on Google`) for real proof points under the hero.
- `.panels` > `.panel` (`.ic` short label, `.h3`, `p`); `.panel.wide` spans two.
- `.photos` > `figure` (`img` + optional `figcaption`), exactly 3 figures.
- `.quotes` > `figure.quote` (`.stars`, `blockquote`, `cite`).
- `.rows` > `.row` (`h3` + `p`); `.tl` > `li` (`b` + `p`); `.faq details`; `.contact` > `.panel`.
- Footer: `footer.foot` > `.foot-grid` + `.foot-base`.

## Don'ts

- Never two neighbouring sections with the same crisp formation (`name` then `name`).
- Never `data-reveal` on a `.scene` or `.hero` (the copy already sits over the world; reveal inner
  elements instead).
- No light backgrounds, no hard borders, no square buttons, no second accent colour.
