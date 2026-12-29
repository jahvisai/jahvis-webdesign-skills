---
name: jah-accessibility
description: WCAG 2.2 AA pass for client websites. Use before calling any webdesign build or edit done, to check contrast, keyboard, focus, alt text, headings, forms, and motion.
---

# Accessibility pass (WCAG 2.2 AA)

Run this checklist on every page before marking a client build or edit done. It
targets what actually breaks client sites, not the full WCAG spec.

## Checklist

1. **Contrast.** Body text at least 4.5:1 against its background; large text
   (24px+, or 19px+ bold) and UI components at least 3:1. Check every text color
   and button state (hover, disabled) against its actual background, not just the
   default state.
2. **Keyboard.** Tab through the whole page. Every interactive element (link,
   button, form field, custom dropdown) must be reachable and operable with
   keyboard alone, in a logical order. No keyboard trap: a modal must be
   escapable via Escape or a visible close button.
3. **Focus.** Every focusable element shows a visible focus indicator (never
   `outline: none` without a replacement). Focus order follows visual/reading
   order. A modal or menu that opens moves focus into it and returns focus to the
   trigger on close.
4. **Alt text.** Every meaningful image has descriptive alt text (no "image of"
   or "picture of" prefix). Decorative images use `alt=""` or `aria-hidden="true"`.
   Icon-only buttons have an accessible label (`aria-label` or visually-hidden text).
5. **Headings.** One `h1` per page. Heading levels do not skip (no `h2` straight
   to `h4`). Headings describe the section that follows, not used for visual size.
6. **Forms.** Every input has a associated `<label>` (or `aria-label`). Errors
   are announced as text near the field, not color alone. Required fields are
   marked in text, not just an asterisk with no legend.
7. **Motion.** Any auto-playing animation, carousel, or parallax respects
   `prefers-reduced-motion` and has a way to pause it. No flashing content more
   than three times per second.
8. **Semantic structure.** Real `<button>` for actions, real `<a href>` for
   navigation, never a `<div onclick>` standing in for either. Landmarks
   (`header`, `nav`, `main`, `footer`) present once each per page.
9. **Target size.** Interactive elements at least 24x24 CSS pixels, or with
   enough spacing that mis-taps are unlikely on mobile.
10. **Zoom/reflow.** Page usable at 400% browser zoom without horizontal scroll
    or lost functionality.

## How to run it

- Serve the page locally (never screenshot a `file://` URL).
- Use `chrome-devtools-mcp` to navigate, take a full-page screenshot, and run its
  Lighthouse accessibility audit for an automated first pass.
- Manually walk the keyboard and contrast checks above; Lighthouse misses focus
  order, keyboard traps, and alt text quality.
- Fix everything CRITICAL/HIGH before calling the build done; log anything
  cosmetic-only as a follow-up, do not block delivery on it.

## Anti-patterns to flag on sight

- `<div>` or `<span>` standing in for a button or link.
- Color as the only signal for state or error.
- A modal that traps keyboard focus outside it, or does not trap it inside.
- Alt text that repeats "image of" or is empty on a meaningful image.
