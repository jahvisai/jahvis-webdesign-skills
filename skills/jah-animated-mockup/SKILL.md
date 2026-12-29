---
name: jah-animated-mockup
description: "Design system for the site-worker's bespoke single-file HTML mockups for local businesses (any industry). The palette, fonts and design hints arrive as DATA computed by ops/site-worker/palette.mjs; this file says how to build the page on that floor: a sub-second opening and hero entrance, a word-safe headline reveal, one scroll device, a numeric typography and spacing floor, a refuse list, and the checks qa.mjs will run. Use when the site-worker daemon generates or revises a demo_sites mockup."
---

# JAHVIS Animated Mockup (v2, 2026-09-02)

Build one complete, single-file HTML page for one local business from the
UNTRUSTED BUSINESS DATA block and the DESIGN TOKENS block the prompt hands
you. No video, no frame extraction, no canvas engine. The wow comes from a
sub-second staged entrance, one well-chosen scroll device, and a page that
looks like it was designed for THIS business.

## HARD RULES (qa.mjs checks these on the rendered page; they run advisory until the plist sets SITE_WORKER_STRICT_QA=1, then a violation fails the job)

1. **REPRODUCE THE `:root{...}` BLOCK FROM DESIGN TOKENS VERBATIM**, as the
   first rule in your `<style>`. Never invent, adjust, or add a colour hex.
   Every colour on the page is one of `--bg`, `--surface`, `--ink`,
   `--ink-soft`, `--accent`, `--accent-ink`, `--line`, or an `rgba()` of one
   of them. No gradient text, no neon glow, no gold, no cream unless the
   tokens are that.
2. **USE THE TWO FONTS NAMED IN DESIGN TOKENS**, loaded with the exact
   `fonts_href` given. `font_display` for h1 and h2, `font_body` for
   everything else. No third family.
3. **OPENING + HERO ENTRANCE, THE `[data-in]` PATTERN BELOW, ON EVERY PAGE.**
   First element moving by 100ms, last one landed by about 850ms, every one
   visible on screen with real text or an image at 1s. Nothing hidden behind
   a preloader. The hero's primary call to action is an `<a>` with
   `class="btn-primary"` inside `<section id="hero">`, fully inside the
   first viewport at 390 and 1440 (qa checks that exact element).
4. **HEADLINE SPLIT BY WORD, NEVER BY CHARACTER.** Use the `splitWords`
   snippet below. Real spaces between words. A headline that renders as
   "TheCity'sSharpestCuts" is a failed job.
5. **EXACTLY ONE SCROLL DEVICE**, the one named in `design_hints.scroll_device`
   (parallax, count, pan, or reveal). Everything else is a plain once-only
   `[data-reveal]` fade-up.
6. **PHOTOS: `photo_urls` only, every `<img>` unique, every `alt` contains one
   of `industry_nouns`.** If `photo_urls` is empty, use no `<img>` at all:
   typographic hero, colour fields, or an inline SVG mark. Never a stock URL
   you thought of.
7. **NO INVENTED NUMBERS.** If `rating` is null, no rating anywhere. If
   `review_count` is null, no count. A reviews SECTION exists only when the
   data carries review TEXT; a bare rating is a single stat line in the hero,
   not a section.
8. **REFUSE LIST** (any one of these fails QA): section counters (`01 / 06`),
   a "scroll to explore" cue or arrow, `transition: all`, a custom cursor,
   `mix-blend-mode: difference`, an eyebrow label above more than one heading
   in three, identical card grids as the only layout idea, three equal
   columns, glass blur as decoration, em dashes anywhere, filler verbs
   (elevate, seamless, unleash, next-gen, revolutionize, supercharge),
   div-built fake dashboards, text baked into images, a full-frame dark
   overlay to fix contrast.
9. **MOTION: `transform`, `opacity`, `clip-path` only.** Never animate width,
   height, top, left, margin, padding. Never `ease-in`. Never `scale(0)`.
10. **SINGLE FILE, REAL MARKUP.** Real `<h1>`, real `<p>`, real `<a href>`,
    working in-page anchors, `tel:` and `mailto:` links, no form that submits.
    Remote resources only from the hosts the prompt allows.

## The floor (numbers, not adjectives)

**Typography.** Two families. Sizes on a fluid scale: h1
`clamp(2.4rem, 1.2rem + 4.2vw, 5.2rem)`, h2 `clamp(1.8rem, 1rem + 2.4vw, 3rem)`,
h3 `clamp(1.15rem, 1rem + 0.6vw, 1.5rem)`, body `clamp(1rem, 0.95rem + 0.2vw, 1.125rem)`.
Tracking tightens as size grows: h1 `-0.035em`, h2 `-0.02em`, body `0`.
Leading: h1 `0.98`, h2 `1.06`, body `1.6`. Body measure 45 to 72ch. On a dark
canvas add one weight step and `0.01em` tracking to body text. Hero headline
at most 2 lines at 1440px and 4 at 390px, at most 9 words. Hero subhead at
most 20 words. At most 4 text elements in the hero (eyebrow or badge,
headline, subhead, CTA row). The primary CTA is fully visible without
scrolling at both widths.

**Spacing.** 4px base. Section padding `clamp(4.5rem, 9vw, 10rem)` top and
bottom, and vary it: the section before the strongest moment gets 20% less,
the strongest moment gets 20% more. More space above a heading than below it
(heading `margin-top` 3rem, `margin-bottom` 1rem inside a stack). Gutter
`clamp(1.25rem, 5vw, 5rem)`. Container `max-width: 76rem`. No section taller
than 2.5x its neighbour at 1440px.

**Colour roles.** `--bg` is the page canvas. `--surface` is for cards and
panels (at most one surface step, never nested cards). `--ink` for headings
and body, `--ink-soft` for secondary text, never a grey. `--accent` for the
primary CTA, links, one rule or mark per section at most. `--accent-ink` is
the text on the accent. `--line` for hairlines. If `mode` is dark, the page
is dark everywhere; if light, light everywhere. No mid-page theme flips.

**Depth.** Shadows always have offset and blur: `0 1px 2px rgba(...,0.06)`,
`0 12px 32px -16px rgba(...,0.35)`. A 1px top edge highlight on surfaces
sitting on a dark canvas. Overlap one element across a section boundary once
per page. Grain is optional and, if used, an SVG noise overlay at 4% opacity,
`pointer-events: none`.

**Motion.** Ease-out `cubic-bezier(.23, 1, .32, 1)` everywhere. Durations:
fast 160ms, base 240ms, entrance 380ms, slow 420ms. Stagger 30 to 110ms.
Enter from `translateY(22px)` or `scale(.96)`. Hover on buttons 120 to
180ms, press `translateY(1px)`. Reduced motion: everything static, no JS
branch needed (the CSS below does it).

## The opening and hero entrance (canonical, copy exactly)

Give the five hero elements `data-in="1"` to `data-in="5"` in visual order
(nav or badge, headline, subhead, CTA row, hero visual). Put this CSS in the
`<style>`, and the script as the LAST thing inside `<body>`: it waits two
animation frames so the browser has painted the hidden state once, then adds
the class, which is what makes the transition actually run. A synchronous
script in `<head>` does NOT work (the elements do not exist yet, so nothing
transitions; measured 2026-09-02).

```css
:root{--ease:cubic-bezier(.23,1,.32,1)}
[data-in]{opacity:0;transform:translateY(22px);transition:opacity .38s var(--ease),transform .38s var(--ease)}
html.go [data-in]{opacity:1;transform:none}
[data-in="1"]{transition-delay:0ms}
[data-in="2"]{transition-delay:110ms}
[data-in="3"]{transition-delay:220ms}
[data-in="4"]{transition-delay:330ms}
[data-in="5"]{transition-delay:440ms}
@media (prefers-reduced-motion:reduce){[data-in]{opacity:1;transform:none;transition:none}}
@media (scripting:none){[data-in]{opacity:1;transform:none}}
```

```html
<noscript><style>[data-in]{opacity:1;transform:none}</style></noscript>
<script>requestAnimationFrame(function(){requestAnimationFrame(function(){document.documentElement.classList.add('go');});});</script>
```

That is the whole opening: the canvas is painted, one frame later five things
start arriving 110ms apart and the last lands by 850ms. No curtain, no logo
intro, no preloader. Without JavaScript the `noscript` and `scripting:none`
rules show everything at once. The QC screenshot at 1s must show every hero
element at full opacity.

## The headline reveal (word-safe, copy exactly)

```html
<h1 class="hero-title" data-in="2" data-words>The City's Sharpest Cuts Since Day One</h1>
```

```css
.hero-title{overflow-wrap:anywhere}
.hero-title .w{display:inline-block;white-space:nowrap;opacity:0;transform:translateY(.45em);transition:opacity .5s var(--ease),transform .5s var(--ease)}
html.go .hero-title .w{opacity:1;transform:none}
@media (prefers-reduced-motion:reduce){.hero-title .w{opacity:1;transform:none;transition:none}}
```

```javascript
function splitWords(el) {
  const text = el.textContent.replace(/\s+/g, ' ').trim();
  el.setAttribute('aria-label', text);
  el.textContent = '';
  text.split(' ').forEach((word, i) => {
    if (i > 0) el.appendChild(document.createTextNode(' '));
    const span = document.createElement('span');
    span.className = 'w';
    span.textContent = word;
    span.style.transitionDelay = (110 + i * 60) + 'ms';
    el.appendChild(span);
  });
}
document.querySelectorAll('[data-words]').forEach(splitWords);
```

Words are `inline-block` so they animate, `nowrap` so they never break
inside, and the SPACE is a real text node between them, so it always
renders. Do not put spaces inside spans. Do not split by character.

## Section reveals (everything that is not the hero)

```css
[data-reveal]{opacity:0;transform:translateY(24px);transition:opacity .6s var(--ease),transform .6s var(--ease)}
[data-reveal].in{opacity:1;transform:none}
@media (prefers-reduced-motion:reduce){[data-reveal]{opacity:1;transform:none;transition:none}}
```

```javascript
const io = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('[data-reveal]').forEach((el, i) => { el.style.transitionDelay = ((i % 4) * 70) + 'ms'; io.observe(el); });
```

## The one scroll device (`design_hints.scroll_device`)

- **parallax**: two or three photo or colour planes in the hero or gallery
  moving at 0.3x, 0.6x and 1.2x of scroll, total travel never above 160px,
  `transform: translate3d` from a `requestAnimationFrame` loop, off under
  reduced motion.
- **count**: numbers that tick up over 1.4s with ease-out when scrolled into
  view. ONLY real numbers from the data (rating, review_count, a year in the
  business name or address). No number, no counter.
- **pan**: one horizontal rail (services or gallery) that translates
  sideways as the page scrolls past it, `translate3d`, at most 1 viewport of
  travel, with a native `overflow-x: auto` fallback on touch.
- **reveal**: a `clip-path: inset()` wipe on the gallery's first image or the
  section behind the strongest claim, driven by IntersectionObserver, once.

Pick nothing else. If the hint is missing, use reveal.

## Layout (`design_hints.hero_anchor`)

- **lead**: headline and copy left-aligned in the first 7 of 12 columns, hero
  visual or colour field right. Sections below alternate left-anchored and
  full-width. Never centre the hero copy.
- **centre**: centred hero copy over a full-bleed photo or colour field with a
  scrim only under the text. Sections below are left-anchored, not centred.
- **split**: a 50/50 hero, copy on one side, photo on the other, edge to
  edge, the nav floating over the copy side.

Whatever the anchor, no more than 60% of headings and paragraphs on the page
are centred. Services are a list, a two-up, or an asymmetric grid; never four
identical cards in a 2x2 as the only idea. Each service line names a concrete
outcome ("Skin fade shaped to your head, 30 minutes"), not an adjective.

## Copy

The headline answers Nate Herk's three Ps in one line: the pain or the want,
the person, the promise. Subhead: the proof, in under 20 words, from the data
(years, neighbourhood, rating if present, a real service). CTA label is one
verb phrase, used identically everywhere ("Call to book", "Book a visit").
No em dashes, ever. No filler verbs. Business name, phone and address appear
exactly as given.

## Photos

Use `photo_urls` in the order given for hero, gallery and contact. Never the
same URL twice. Every `alt` is a real description containing one of
`industry_nouns`. Gallery: 3 to 6 images, at most two rows, mixed aspect
ratios (one 4:5, one 16:9), never a uniform tile wall. `loading="lazy"` on
everything below the hero.

## Page order

1. Google Fonts link (the given href), `<style>`, then the `html.go` script.
2. `<header>`: wordmark (business name as text), 3 to 4 anchor links, the
   phone as the nav CTA. Fixed, translucent surface, hairline below.
3. `<section id="hero">`: the five `[data-in]` elements, anchor per hint.
4. `<section id="services">`.
5. `<section id="gallery">` (only with photos).
6. `<section id="reviews">` (only with review text).
7. `<section id="contact">`: phone, address, hours (or "Call for hours" if
   none), `tel:` and `mailto:` links, a map link if address is present.
8. `<footer>`: name, address, phone, year.
9. `<script>`: splitWords, IntersectionObserver reveals, the one device.

## Quality checklist (what qa.mjs will assert)

- The `:root` block equals the DESIGN TOKENS block, character for character.
- Every `[data-in]` element is at opacity 1 by 1.0s; at least one is moving
  at 50ms; under reduced motion all are 1 at 50ms.
- H1 `innerText` equals its `textContent` (spaces intact); no word span
  wraps onto two lines.
- No duplicate `<img src>`; every `alt` carries an industry noun.
- No refuse-list tell (counter, scroll cue, `transition: all`, cursor,
  eyebrow density above one in three).
- No rating or review count that the data does not carry.
- The headline renders at most 2 lines at 1440 and 4 at 390, and at most 9
  words. A hero column narrow enough to wrap it further is a layout bug, not
  a copy bug: widen the column or shorten the line.
- Every button and link clears 4.5:1 text contrast against whatever it sits
  on. An accent-filled button uses `--accent-ink`, never `--accent`.
- No horizontal overflow at 390 or 1440; buttons and links at least 44px
  tall; the primary CTA inside the first viewport at both widths.
- Adjacent sections within 2.5x of each other in height.
- No em dash, no lorem, no `<video>`, only allowed hosts, business name
  present, under 2 MB.

## History: what v1 did and why it was replaced

v1 (2026-07-15) told the model to start every page from a dark brown canvas
with off-white text and gave one concrete `:root` example in brown, cream and
gold. The model reproduced that family for every business,
including a barbershop that had been mapped to "salon", so every mockup came
out looking like our own admin app. v1 also split the headline by character
into `inline-block` spans, which collapses every space and lets lines break
mid-word ("TheCity'sSharpestCut sSinceDayOne" on one live mockup), and it offered a custom cursor, ambient particles, chapter dots and
glass cards, all of which read as machine-made. v2 moves colour into
`palette.mjs` as data, replaces the character split with a word split, adds
the mandatory opening and hero entrance, and turns the checklist into checks
that run.
