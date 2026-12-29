# FOLIO template guide 

The business, published as its own print magazine. Newsprint paper, ink, one spot colour (the brand),
a serif display face, square like print with pill buttons. A 3D magazine floats on the right: covers
orbit in the hero, collapse into this issue, and the issue turns to a new spread for every
`[data-spread]` section. The pages are typeset automatically from each section's label, heading,
first paragraph, pull quote and fact, so write those well: they are printed twice.
Reference: `example.html` in this folder (a bakery). Copy its structure.

## Tokens (your `:root` block, hex values only)

```css
:root{--paper:#f3f1ec;--paper-2:#e9e6df;--ink:#14171c;--ink-2:#474d57;--ink-3:#6f7580;
      --brand:#XXXXXX;--serif:'...',Georgia,serif;--sans:'...',system-ui,sans-serif}
```

- Paper can be warmed or cooled to suit the brand: warm `#f4efe6`/`#ebe3d5` (food, florals, heritage),
  neutral `#f3f1ec`/`#e9e6df`, cool `#eef1f3`/`#e2e7ea` (clean, clinical, coastal). Ink stays near-black
  (`#14171c` to `#1d1a16`).
- `--brand`: the business's spot colour from research, else the suggested palette `accent`. It must
  read on paper as a strong ink: terracotta, oxblood, forest, cobalt, teal, plum, mustard. Too light:
  darken it. `--ink-2`/`--ink-3` stay greys.

## Font pairings (`variation_seed % 3`, or closest to their brand)

| # | serif (`--serif`) | sans (`--sans`) | Google Fonts `family=` params |
|---|---|---|---|
| 0 | Fraunces | Inter Tight | `Fraunces:ital,opsz,wght@0,9..144,400..800;1,9..144,400&family=Inter+Tight:wght@400;500;600;700` |
| 1 | Playfair Display | Work Sans | `Playfair+Display:ital,wght@0,400..800;1,400&family=Work+Sans:wght@400;500;600;700` |
| 2 | Newsreader | Manrope | `Newsreader:ital,opsz,wght@0,6..72,400..800;1,6..72,400&family=Manrope:wght@400;500;600;700` |

## Home: spreads (number them 0, 1, 2, ... K)

1. `section.cover#hero` `data-spread="0" data-folio="Cover"`: kicker, the h1 (`.h1.cover__title`, may
   contain one `<em>` phrase), then `.cover__foot` with a short paragraph and the buttons. Include
   `<div class="mag-fallback" aria-hidden="true"><b>SHORT NAME</b></div>` first inside the section.
   Right after the cover, a spot-colour strap of the real service, menu or product names:
   `<div class="ticker" data-marquee aria-label="..."><div class="mq-track"><span>Name</span>...</div></div>`
   (4 to 8 short names, no prices, no invented items).
2. `section.sec` `data-spread="1"` "Editor's letter": who they are, from research, with a `.dropcap`
   paragraph inside `.body`.
3. `section.sec` `data-spread="2"` "In this issue": the services, menu or treatments as an `.toc`
   (contents list: `.pg` page number, `b` name, `.tag` frequency or category, `p` one line).
4. `section.sec` `data-spread="3"`: proof. A `.pull` quote (a verbatim line from a REAL review, with
   `<cite>`; no reviews means a real line from research or no pull quote), and `.facts` with real
   numbers (rating, reviews, years).
5. Optionally one more spread (`data-spread="4"`) for a story, the team, the space, or photos
   (`.strip` of figures, full width: add class `full` to the section).
6. The LAST numbered spread (K) is the visit section: address, opening line and a `.link` to the
   contact page. The magazine closes on its back cover here (printed from the phone, address and hours).
7. Then `section.backcover` (no `data-spread`): the dark closing CTA with `.info` (call, visit, hours).

Every `data-spread` section's content goes inside `.wrap > .col` (the left column; the magazine is on
the right). Two neighbouring sections may share a spread number (the magazine holds that spread).
Give each spread section `data-folio="Label"` (it prints in the running head and the folio counter).
Put `data-jv-reveal` on the spread sections from 1 onward and on `.backcover`.

## Inner pages (no magazine; clean editorial)

`section.page-head` (kicker, `.h1`, `.lede`), then 2 to 3 of: `section.sec` with `.toc`, `.body` with
`.dropcap`, `.pull`, `.facts`, `.letters` (2+ real reviews as "letters"), `.faq`, `.strip` (photos),
and for the contact/visit page a `section.backcover` with `.info`. Put `data-jv-reveal` on the sections.

## Components

- Masthead: `header.mast[data-header]` > `.wrap` > `.mast__top` (location, a short true line with
  class `hide-m`, the phone link) + `.mast__bar` (`a.mast__logo` short name in the serif, `nav.mast__nav`,
  `.btn.btn--ink.btn--sm`, `button.burger[data-menu]`). Then `nav.menu` with `.menu-foot`.
- `<div class="folio" aria-hidden="true"><span class="folio__n">01</span><span class="folio__t">Cover</span></div>` after the menu.
- Type: `.h1 .h2 .h3 .lede .kicker .sec__no` (`<p class="sec__no"><em>01</em><span>Label</span></p>`).
  Italic `<em>` inside an h1/h2 takes the brand colour: one phrase per heading at most.
- Buttons: `.btn` (outline pill, fills with brand on hover), `.btn.btn--ink` (filled). Hero primary
  also `btn-primary`. `.link` for inline "read more" style links.
- The kit prints the colour for you: a large outlined spread number above each `data-spread` section,
  drawn-in double rules under `.sec__no`, a spot-colour dropcap, leader dots in `.toc`, the first
  `.fact` inverted, and `.pull` as a solid spot-colour block. Do not restyle these.
- `.toc` > `li` (`span.pg`, `b`, `span.tag`, `p`); `.facts` > `.fact` (`b` number, `span` label);
  `.pull` (`blockquote` with `cite`); `.letters` > `.letter` (`.stars`, `blockquote`, `cite`);
  `.strip` > `figure` (`img` + `figcaption`); `.faq details`.
- Footer: `footer.foot` > `.foot__grid` (logo + 3 columns) + `.foot__base`.

## Don'ts

- No dark sections except `.backcover`. No gradients, no glass, no glow, no rounded cards.
- Do not put content in the right half of `data-spread` sections on desktop (the magazine lives there).
- Keep spread headings under about 10 words and first paragraphs under about 45 words: they are typeset
  onto the magazine pages too.
