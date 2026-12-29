# JAHVIS webdesign skills: review copy

These are the skills, rules and tools JAHVIS AI uses to build websites with Claude Code. This copy is for review.
Start with [DIFFERENCES.md](DIFFERENCES.md): it says what each piece is for, how they differ and where they disagree.

## What is in this repo

| Folder or file | What it holds |
|---|---|
| [DIFFERENCES.md](DIFFERENCES.md) | Every skill side by side, plus the conflicts we already know about |
| [HOW-THE-SITE-BUILDER-WORKS.md](HOW-THE-SITE-BUILDER-WORKS.md) | The automatic builder that makes demo sites for local businesses |
| [OUTSIDE-TOOLS.md](OUTSIDE-TOOLS.md) | Skills, plugins and services made by other people, with links |
| [skills/](skills/) | Our own skills |
| [system/rules.md](system/rules.md) | The main webdesign rules |
| [system/REVERSE-ENGINEERING-PLAYBOOK.md](system/REVERSE-ENGINEERING-PLAYBOOK.md) | How we study real sites before a from-scratch build |
| [system/STACK-TEST-2026-11-25.md](system/STACK-TEST-2026-11-25.md) | Six tool sets built the same page. This is how they scored |
| [system/site-kit/](system/site-kit/) | Starter files for a new site folder |

## What is not in this repo

- The code of our live site builder app. We describe it here instead.
- Client names, client files, lead data and keys.
- Skills made by other people. We link to them.
- `animated-website`, `/build-page`, `jah-form` and `jah-motion-graphics`. [DIFFERENCES.md](DIFFERENCES.md) describes them and says why
  they are left out.

We took out private file paths and names, so a few files read a little differently from the ones we run.
Some skills mention other JAHVIS commands, such as `/jah-goal`. Many of those are in
[jahvis-skills](https://github.com/jahvisai/jahvis-skills).

## Run a skill

Copy the folders inside `skills/` into `~/.claude/skills/`. Keep them side by side, because `jah-website-design` and
`jah-animated-webdesign` call `jah-browser` and `jah-copy-check`. You need Node, Python 3 and Claude Code.
The `jah-browser` folder here holds only the screenshot command, so do not copy it over a full `jah-browser` install.

## Send feedback

Open an issue or a pull request. Name the file and the line.

## Use

Shared for review. All rights reserved for now: please ask before you reuse or republish it.
