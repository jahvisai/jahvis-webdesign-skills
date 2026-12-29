# jah-screenshot: one screenshot command

`scripts/jah-screenshot.mjs` in this skill. Used by `jah-browser`, `jah-website-design` and
`jah-animated-webdesign`. Run it with the Bash sandbox off (the headless browser cannot start inside it).

```bash
node ~/.claude/skills/jah-browser/scripts/jah-screenshot.mjs <url | page.html | folder> [more] --out shots/
```

It serves a file or folder on localhost, shoots 1440, 390 and 320 wide, and writes `<name>-sheet.png` (all
widths side by side, labelled), one full-size picture per width and `report.json`. It prints the problems it found:
side scroll, broken images, missing fonts, console errors, failed requests, and a `#hero .btn-primary` that is off
the first screen (only a warning under 360 px wide). A file or folder target serves only that folder: a page that loads `../something` needs the
higher folder as the target, or a dev server URL.

| Option | Use it for |
|---|---|
| `--frames 8` | A page with a fixed 3D layer or scroll animation: shoots the screen at 8 scroll stops instead of one tall picture |
| `--click SELECTOR`, `--eval JS` | Open a menu, switch a tab, or jump an animation to a moment before the shot (repeatable) |
| `--widths 1440,390` | Other widths |
| `--wait 3000` | Slow pages |
| `--cdp 9304` | A page open in a shared Chrome pool (that profile's port), so its sign-in works (width only, no phone or touch emulation) |

Exit code 0 is no problems, 1 is problems listed, 2 is could not run. A clean report does not replace looking at the
sheet: it cannot see a layout that is ugly, overlapping or half loaded. Contrast, tap target size and text size are
not checked.

## With HyperFrames

`hyperframes` is a vendored skill, so it is not edited. Its own `npx hyperframes check` and
`npx hyperframes snapshot` stay the way to judge a video. This command is only for a quick picture of a composition
as a web page. A composition has one fixed frame size and its timeline starts paused, so pass that size as the
width, and seek the timeline to the moment you want (replace `main` with the `data-composition-id`, `2` with seconds):

```bash
node ~/.claude/skills/jah-browser/scripts/jah-screenshot.mjs <project folder> --widths 1920 --eval 'window.__timelines["main"].seek(2)' --out shots/
```

A font reported as missing is missing in a plain browser; the HyperFrames render may still supply it, so check with
`hyperframes snapshot` before changing the composition. Clips that the HyperFrames player shows or hides by `data-start` are not handled here: use `hyperframes snapshot`
for those.
