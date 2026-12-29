# SIGNAL template guide 

Dark ground, the business's brand colour as THE colour, one vivid signal accent, wide display type,
square corners. Every 3D object is made of glowing dots and lives in a `[data-gl]` placeholder.
Reference: `example.html` in this folder (an auto repair shop). Copy its structure.

## Tokens (your `:root` block, hex values only)

```css
:root{--ground:#06070b;--ground-2:#0d0f16;--ink:#eeece6;--mute:#9a98a6;
      --brand:#XXXXXX;--signal:#XXXXXX;--display:'...',system-ui,sans-serif;--text:'...',system-ui,sans-serif}
```

- `--ground`, `--ground-2`, `--ink`, `--mute`: keep the values above (you may tint `--ground` toward the
  brand hue very slightly, e.g. `#07060b` for purple brands, never lighter than `#0d0f16`).
- `--brand`: the business's own brand colour from research (logo, site, signage). No research: the
  `accent` from the suggested palette tokens. It must be a saturated mid tone (not near black, not
  pastel). Too dark: lighten until it reads as a colour on black. Grey or beige brand: use a strong
  colour from their photos or industry instead.
- `--signal`: one vivid accent that contrasts with the brand. Pick by brand hue:
  red/orange brand -> `#ffd23f` (yellow) or `#3df5ff` (cyan); blue/indigo -> `#d4ff3f` (lime);
  green -> `#ffe14d` or `#ff6b3d`; purple/pink -> `#d4ff3f` or `#4dffd2`; yellow brand -> `#3d7bff`;
  teal/cyan -> `#ff5c7a`. Signal is used only on ground or brand, never as body text.
- `--brand-ink` and `--signal-ink` (text on those fills) are computed by the kit. Do not set them.

## Font pairings (pick with `variation_seed % 3`, or the one closest to their brand)

| # | display (`--display`) | text (`--text`) | Google Fonts `family=` params |
|---|---|---|---|
| 0 | Unbounded | Instrument Sans | `Unbounded:wght@500;700;800&family=Instrument+Sans:wght@400;500;600;700` |
| 1 | Syne | Manrope | `Syne:wght@600;700;800&family=Manrope:wght@400;500;600;700` |
| 2 | Archivo (wide) | Inter Tight | `Archivo:wdth,wght@112..125,600..800&family=Inter+Tight:wght@400;500;600;700` |

Wide display faces run long. If the hero headline takes 4 lines on desktop, add
`.hero .h1{font-size:clamp(2.1rem,1rem + 3.6vw,4.6rem)}` to your style.

For pairing 2 add `.h1,.h2,.big,.brandmark,.hero-word,.ft-word,.band,.svc-row h3,.mf-line p{font-stretch:125%}` to your style.

## Home: section order

1. `section.hero#hero` with `[data-gl="planet"]` and the giant outlined `.hero-word[data-fit]`
2. `.band[data-marquee]`: the real service names
3. `section.manifesto` (pinned): exactly 3 `.mf-line`s, a short story of how they work, then the
   business name forms in dots. Lines are about the customer ("You call. We pick up.") from real facts.
4. `section.sec` with `.svc` rows + `[data-gl="services"]`: 3 to 6 real services, each row `data-shape`
5. `section.sec.glass` with `.cards`: photos when `photo_urls` has 3+, else typographic `.tile` cards
   with real facts (a real service + one-word headline). Skip the section if you have neither.
6. `section.sec` with `.proc` (the orrery + `.step`s): how a visit, job or booking goes, 3 to 4 steps.
   Only steps that are true for any business of this kind, or that research confirms.
7. Reviews `section.sec` with `.revs` (only with 2+ real reviews), or `.stats` with real numbers
   (rating, review count, years open from research), or skip.
8. `section.launch` with `[data-gl="warp"]`: the closing call to action.

Put `data-jv-reveal` on sections 3 to 8. Never put `data-reveal` on a section that contains
`.manifesto` or `.proc` (a transform on the parent breaks the pinning).

## Inner pages

Each starts with `section.page-hero` holding the h1 and a `[data-gl="shape"]` with a `data-shape`.
Then 2 to 4 of: `.split` (heading + `.blist` or text or a photo `.ph`), `.faq` (`details/summary`,
only questions you can answer from data or research), `.stats`, `.revs`, `.contact-grid` with `.cbox`es
and a `.hours` table, a `.launch` CTA. Contact page: phone, address (map link), hours, booking link.

## 3D placeholders (`data-gl`)

| value | where | notes |
|---|---|---|
| `planet` | `.planet` in the hero | dot planet + signal ring, drag to spin. Keep `<div class="planet-fallback"></div>` inside |
| `manifesto` | `.mf-gl` inside `.mf-pin` | dust -> ground -> galaxy -> the business `short_name` in dots |
| `services` | `.svc-gl` next to `.svc-list` | morphs to the `data-shape` of the hovered row |
| `orrery` | `.proc-gl` | one orbit per step |
| `warp` | `.launch-gl` | star tunnel, speeds up on button hover |
| `shape` | `.page-gl` | dust settles into `data-shape` |

`data-shape` values: `planet sphere globe ring torus galaxy helix bars cube network wave ground orbit
columns dust` or `text:WORD` (a short word, max 8 letters, sampled in the display font).
Suggested mapping: repair/mechanical -> `cube`, `torus`; heating/cooling/air -> `wave`, `helix`;
electrical/tech -> `network`, `columns`; growth/fitness -> `bars`, `helix`; local/area -> `globe`;
design/build -> `cube`, `ground`; anything round (wheels, plates, tyres) -> `torus`, `ring`.

## Components (classes to use)

- Header: `header.hd[data-header]` > `.wrap` > `.brandmark` (`.mk` with the initial, or an `<img>` of a
  logo from `photo_urls` only if one is clearly a logo) + `nav.nav` + `.btn.btn--brand` (phone) +
  `button.burger[data-menu]`. Then `nav.menu` with the same links and a `.menu-foot`.
- Buttons: `<a class="btn btn--brand"><span>Label</span><span class="key">arrow svg</span></a>`;
  `.btn--signal`, `.btn--line`. Wrap groups in `.btns`. Hero primary also gets `btn-primary`.
- Labels: `<p class="label"><span class="chip">01</span> Plain words</p>` above a section's content.
- Type: `.h1`, `.h2`, `.h3`, `.big`, `.lede`, `.mute`, `.signal`, `.hl` (highlight one phrase per page max).
- `.trust` line under the hero buttons: real rating/reviews, opening days, years from research. One `<span>` per
  whole fact (days and hours together), since the kit puts a gap between spans.
- Cards: `.cards` > `.card` (`.ph > img` + `.cap`, or `.tile`); add `.wide` to one card for rhythm.
- Footer: `footer.ft` > `.ft-grid` (4 columns) + `.ft-word[data-fit]` (short name) + `.ft-base`.

## Don'ts

- No light sections, no gradients on text, no rounded corners (except the chat bubble), no extra
  colours beyond the tokens, no second accent.
- No more than one `.hl` per page. No marquee other than the `.band`.
- Do not move `[data-gl]` placeholders out of their containers or give them backgrounds.
