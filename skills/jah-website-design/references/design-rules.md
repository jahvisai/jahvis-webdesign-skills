# Design rules: type, color, layout, copy

Merged from Taste, Impeccable and our site-kit. `DESIGN.md` overrides any number here.

## Type
- Two fonts at most: one display, one body. Never the same for both. Self-host real fonts; never a system font for headings.
- Mono only for real code, keys or numbers in a table. Never as decoration.
- Desktop/phone sizes: h1 72/40, h2 48/30, h3 28/22, body 17/16, small 14, labels 13. Nothing under 13 px.
- Display tracking -0.02em to -0.03em, never past -0.04em. Display at most 6rem.
- Headline weight 500 to 600 by default; 400 suits calm product or place pages. Avoid 800 and up.
- Body lines 60 to 75 characters. Headings use `text-wrap: balance`. h1 at most three lines on a phone.
- Labels in sentence case, not tracked capitals. Italic only for quotes. A number never wraps away from its unit.
- Light text on dark: a little more line height and one weight step up.

## Color
- The page is 90 to 95% neutral. The accent goes on buttons, links and the focus ring only, under 3% of a screen.
- Ink is a warm near-black, never #000. Never default Tailwind colors; build the palette from the brief's accent.
- No violet or lavender unless the brand is that color. No gradient text. No gradient or scrim over photos.
- Choose light or dark from where the page is used (a dashboard at night, a menu in sun), once for the whole page.
- Body text at 7:1 contrast where you can, never under 4.5:1. Muted text is for labels, not paragraphs.
- On a colored surface, tint secondary text from that hue instead of grey.
- Elevation is a border or a shadow, not both. A shadow has an offset and blur; no glows, no hard offset shadows.
- No one-sided colored stripe on a rounded card.

## Layout
- Spacing steps: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128. Heading to content 48 px. Cards 24 px apart.
- Equal left and right edges. Left-align text blocks longer than two lines.
- First screen answers: who is this for, what do they get, what do they do next. One main button per screen.
- Sections are as tall as their content needs. Check fill: a section that is mostly empty space gets tightened.
- Group by closeness before adding boxes. Cards only when items are truly separate things. Never cards inside cards.
- No row of identical icon-title-text cards as the main idea. No "big number" hero unless the number is real and is the point.
- Header: solid with a hairline border. No floating pill, no blur, nothing else sticky.
- Questions and answers: show answers open, or one accordion with all items visible by title.
- No carousels, no tilt cards, no custom cursor, no neon glow.
- Squint test: blur the screenshot and the reading order still shows.
- Tap targets at least 44 px. Nothing wider than the screen at 320 px.

## Copy
- h1: what it is and who it is for, in 2 to 8 plain words. The characteristic hook goes in the demo or the sub-line.
- One hard fact on the first screen (a price, a number, a time) when the brief gives one.
- Sub-line 15 to 30 words. Buttons are a verb plus an object ("Start free trial"), never "Learn more".
- No filler: unlock, seamless, elevate, revolutionize, supercharge, game-changer. No "The result?" reveals,
  no two-fragment headings, no em-dashes.
- Error and empty states say what happened and what to do next.
