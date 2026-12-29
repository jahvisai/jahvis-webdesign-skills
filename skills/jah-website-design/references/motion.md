# Motion rules

Merged from Emil (how), Impeccable (numbers) and our site-kit (how much). Settled conflicts are marked.

## How much
- One authored entrance on the first screen, plus at most one "moment" further down (often the demo).
- Everything else moves only in answer to the visitor: hover, press, open, close.
- Things used many times (menus, tabs, keyboard shortcuts) get little or no animation. Never animate keyboard actions.
- Scrolling moves nothing except the one moment. Anything moving longer than 5 seconds has a pause button.
- Reduced motion on: show the finished state, no movement at all.

## How
- Animate `transform` and `opacity` only (`clip-path` and a small `filter: blur()` are allowed for the one moment).
  Never `transition-all`.
- Easing: ease-out `cubic-bezier(.23,1,.32,1)` for entrances; ease-in-out `cubic-bezier(.77,0,.175,1)` for moves
  on screen. Never ease-in on interface parts.
- Durations: 100 to 160 ms press feedback, 150 to 250 ms hover and menus, 200 to 300 ms state changes,
  up to 500 ms for a drawer or dialog, 500 to 800 ms for the one first-screen entrance.
- Exits are faster than entrances and happen all at once.
- Never start from `scale(0)`. Start at 0.95 with opacity 0. Popovers grow from their trigger; dialogs from the center.
- Press: `scale(.97)` on `:active`.

## Settled conflicts
- Stagger (Emil allows, Taste bans): stagger only things that really are a list appearing together, 60 to 100 ms
  apart, whole group under 400 ms. Never fade-and-slide every section in on scroll.
- Hover (Taste lifts the card, Impeccable moves a child): a child moves (the arrow 3 px, the photo scale 1.02);
  the card itself only changes border or shadow.
- Put hover effects behind `@media (hover:hover) and (pointer:fine)`.
