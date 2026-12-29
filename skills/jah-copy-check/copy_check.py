#!/usr/bin/env python3
"""jah-copy-check: check copy against the JAHVIS copy rule before it ships.

Rule file: skills/jah-copy-check/copywriting.md

Two layers:
  1. Rules layer (free, offline, no model): passive voice, vague and hype words,
     long words with a short swap, long sentences, reading grade, em-dashes,
     fluff openers. Every hit names the rule id from copywriting.md.
  2. Judge layer (cheap model, on by default): a Haiku pass that reads every
     sentence and flags what a word list cannot see: a vague sentence, a hidden
     doer, a missing topic keyword, a reader question left open.
     Engines: `claude -p --model haiku` on the Max plan (default), or `jah-free`
     ($0 local model) with --judge free. --judge off skips it.

Usage:
  copy_check.py FILE [--type lesson|email|chat|web|ux|script|social|doc] [--judge haiku|free|off] [--json]
  cat draft.md | copy_check.py - --type email

Exit code: 0 = ships, 1 = has FAIL findings, 2 = usage or engine error.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
JUDGE_PROMPT = HERE / "judge-prompt.md"
LONG_DASH = chr(8212)

# ---------------------------------------------------------------- word lists
# R4 vague words: the reader cannot picture what this means. FAIL.
VAGUE = [
    "things", "stuff", "various", "a number of", "solutions", "solution",
    "aspects", "factors", "elements", "processes", "certain", "relevant",
    "appropriate", "as needed", "as appropriate", "and so on", "and more", "etc",
    "and the like", "and stuff", "at some point", "in the near future", "a while",
    "some time", "going forward", "moving forward", "best practices",
    "key areas", "improvements", "optimizations", "enhancements", "issues",
    "items", "capabilities", "some changes", "some updates", "a few tweaks",
]
# R5 hype and AI-tell words: sound like a robot or an ad. FAIL.
HYPE = [
    "delve", "leverage", "leveraging", "utilize", "utilizing", "seamless",
    "seamlessly", "robust", "comprehensive", "cutting-edge", "cutting edge",
    "game-changer", "game changer", "game-changing", "revolutionary",
    "revolutionize", "unlock", "unlocks", "unleash", "empower", "empowers",
    "elevate", "elevates", "synergy", "holistic", "innovative", "best-in-class",
    "world-class", "next-level", "state-of-the-art", "transformative",
    "tapestry", "landscape", "realm", "journey", "embark", "supercharge",
    "skyrocket", "mind-blowing", "insane", "crucial", "pivotal", "paramount",
    "furthermore", "moreover", "additionally", "in today's", "ever-evolving",
    "fast-paced", "dive into", "deep dive", "it's worth noting",
    "it is worth noting", "it is important to note", "it's important to note",
    "harness", "foster", "streamline", "streamlines", "optimize", "optimizes",
    "enhance", "enhances", "facilitate", "facilitates", "meticulous", "testament",
]
# R6 hedges and filler: cut them. WARN.
FILLER = [
    "very", "really", "basically", "actually", "just", "simply", "quite",
    "kind of", "sort of", "perhaps", "maybe", "might want to", "you may want to",
    "feel free to", "in terms of", "a lot of", "lots of", "pretty much",
    "literally", "totally", "definitely", "honestly",
]
# R3 long word -> short swap. FAIL (the swap is always shorter and plainer).
SWAPS = {
    "in order to": "to", "due to the fact that": "because",
    "at this point in time": "now", "at this time": "now",
    "prior to": "before", "subsequent to": "after", "subsequently": "then",
    "approximately": "about", "assist": "help", "assistance": "help",
    "commence": "start", "terminate": "end", "purchase": "buy",
    "regarding": "about", "in regards to": "about", "with regard to": "about",
    "additional": "more", "demonstrate": "show", "obtain": "get",
    "require": "need", "requires": "needs", "sufficient": "enough",
    "individuals": "people", "functionality": "feature", "implement": "build",
    "implementation": "build", "methodology": "method", "utilization": "use",
    "endeavor": "try", "inquire": "ask", "indicate": "show",
    "initiate": "start", "modify": "change", "numerous": "many",
    "participate": "join", "provide": "give", "provides": "gives",
    "remainder": "rest", "therefore": "so", "in the event that": "if",
    "for the purpose of": "to", "has the ability to": "can",
    "is able to": "can", "are able to": "can", "a majority of": "most",
    "on a daily basis": "daily", "make a decision": "decide",
    "take into consideration": "consider", "in addition": "also",
    "ensure": "make sure", "comprehend": "understand", "accomplish": "do",
    "consequently": "so", "nevertheless": "still", "optimal": "best",
}
# R8 fluff openers and closers. FAIL.
FLUFF = [
    "i hope this email finds you well", "i hope this finds you well",
    "i hope you're doing well", "i hope you are doing well",
    "great question", "thanks for reaching out", "thank you for reaching out",
    "i wanted to reach out", "just wanted to", "just checking in",
    "just following up", "i'm writing to", "i am writing to",
    "please don't hesitate", "please do not hesitate",
    "let me know if you have any questions", "feel free to reach out",
    "i'd be happy to", "i would be happy to", "in conclusion", "to summarize",
    "in summary", "as an ai", "happy to help",
]
# Common irregular past participles for the passive check (R2).
IRREG = (
    "begun bitten blown broken brought built bought caught chosen dealt done "
    "drawn driven eaten fallen fought found forgotten forgiven frozen given grown "
    "hung heard hidden held hurt kept known laid led lent lost made meant met "
    "paid ridden rung shaken shot shown sung sunk sold sent spoken spent "
    "stolen struck sworn swept taken taught torn told thought thrown understood "
    "woken worn won written"
).split()
# Words ending in -ed that are usually adjectives after "be" (cut false hits).
ADJ_ED = set(
    "interested excited tired bored worried scared pleased surprised married based "
    "located supposed used allowed needed concerned involved prepared qualified "
    "experienced advanced detailed limited talented skilled crowded focused motivated "
    "confused annoyed amazed embarrassed stressed relaxed satisfied disappointed "
    "related dedicated sophisticated complicated automated outdated red bed shed "
    "need seed feed speed weed".split()
)
BE = r"(?:am|is|are|was|were|be|been|being|get|gets|got|gotten|getting)"
PASSIVE_RE = re.compile(
    rf"\b{BE}\s+(?:(?:not|never|already|also|being|then|now|all|fully|\w+ly)\s+){{0,2}}"
    rf"((?:\w+ed)|(?:{'|'.join(IRREG)}))\b(?:\s+by\b)?",
    re.IGNORECASE,
)

# Grade targets per copy type (Flesch-Kincaid). Text over the target FAILS R1.
GRADE = {"lesson": 6, "email": 6, "chat": 7, "web": 6, "ux": 5, "script": 5,
         "social": 5, "doc": 8}
MAX_WORDS = {"lesson": 20, "email": 20, "chat": 22, "web": 18, "ux": 12, "script": 15,
             "social": 15, "doc": 25}


# ---------------------------------------------------------------- text prep
def strip_markup(text: str) -> list[tuple[int, str]]:
    """Return (line_no, prose) pairs, dropping code, front matter, tables, urls."""
    out, in_code, in_front = [], False, False
    for i, raw in enumerate(text.splitlines(), 1):
        line = raw.rstrip()
        if i == 1 and line.strip() == "---":
            in_front = True
            continue
        if in_front:
            if line.strip() == "---":
                in_front = False
            continue
        if line.lstrip().startswith("```"):
            in_code = not in_code
            continue
        if in_code or line.lstrip().startswith("|") or line.lstrip().startswith("<!--"):
            continue
        line = re.sub(r"`[^`]*`", "", line)
        line = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", line)
        line = re.sub(r"https?://\S+", "", line)
        line = re.sub(r"^\s*(#+|[-*+]|\d+\.|>)\s*", "", line)
        line = line.replace("**", "").replace("__", "")
        if line.strip():
            out.append((i, line.strip()))
    return out


def sentences(lines: list[tuple[int, str]]) -> list[tuple[int, str]]:
    out = []
    for ln, line in lines:
        for s in re.split(r"(?<=[.!?])\s+(?=[A-Z0-9\"'(])", line):
            s = s.strip()
            if re.search(r"[A-Za-z]", s):
                out.append((ln, s))
    return out


def syllables(word: str) -> int:
    w = word.lower().strip("'")
    if len(w) <= 3:
        return 1
    w = re.sub(r"(?:[^laeiouy]es|ed|[^laeiouy]e)$", "", w)
    w = re.sub(r"^y", "", w)
    return max(1, len(re.findall(r"[aeiouy]{1,2}", w)))


def fk_grade(sents: list[str]) -> float:
    words = [w for s in sents for w in re.findall(r"[A-Za-z']+", s)]
    if not words or not sents:
        return 0.0
    syl = sum(syllables(w) for w in words)
    return 0.39 * len(words) / len(sents) + 11.8 * syl / len(words) - 15.59


def phrase_hits(sent: str, phrases) -> list[str]:
    low = sent.lower().replace("’", "'")
    hits = []
    for p in phrases:
        pat = r"(?<![\w-])" + re.escape(p) + r"(?![\w-])"
        if re.search(pat, low):
            hits.append(p)
    return hits


# ---------------------------------------------------------------- rules layer
def rules_layer(text: str, kind: str):
    lines = strip_markup(text)
    sents = sentences(lines)
    f: list[dict] = []

    def add(rule, level, ln, sent, why, fix=""):
        f.append({"rule": rule, "level": level, "line": ln, "text": sent[:160],
                  "why": why, "fix": fix, "layer": "rules"})

    for ln, s in sents:
        if LONG_DASH in s or " -- " in s:
            add("R9", "FAIL", ln, s, "em-dash", "use a comma, period, colon or parentheses")
        m = PASSIVE_RE.search(s)
        if m and m.group(1).lower() not in ADJ_ED:
            add("R2", "FAIL", ln, s, f"passive voice: '{m.group(0).strip()}'",
                "name who does it, put them first")
        for h in phrase_hits(s, VAGUE):
            add("R4", "FAIL", ln, s, f"vague word: '{h}'", "name the exact thing, number or date")
        for h in phrase_hits(s, HYPE):
            add("R5", "FAIL", ln, s, f"hype or AI-tell word: '{h}'", "say the plain fact")
        for h in phrase_hits(s, SWAPS):
            add("R3", "FAIL", ln, s, f"long word: '{h}'", f"use '{SWAPS[h]}'")
        for h in phrase_hits(s, FLUFF):
            add("R8", "FAIL", ln, s, f"fluff opener or closer: '{h}'", "cut it, start with the point")
        for h in phrase_hits(s, FILLER):
            add("R6", "WARN", ln, s, f"filler: '{h}'", "cut it")
        n = len(re.findall(r"[A-Za-z0-9']+", s))
        if n > MAX_WORDS[kind]:
            add("R1", "FAIL", ln, s, f"{n} words in one sentence (cap {MAX_WORDS[kind]})",
                "split it in two")
    grade = fk_grade([s for _, s in sents])
    if grade > GRADE[kind]:
        add("R1", "FAIL", 0, f"whole text grade {grade:.1f}",
            f"reading grade {grade:.1f} is over the {kind} target {GRADE[kind]}",
            "shorter sentences, shorter words")
    return f, grade, len(sents)


# ---------------------------------------------------------------- judge layer
def clean_env() -> dict:
    return {k: v for k, v in os.environ.items()
            if not (k.startswith("ANTHROPIC") or k.startswith("CLAUDE"))}


def judge_layer(text: str, kind: str, engine: str) -> list[dict]:
    prompt = JUDGE_PROMPT.read_text().replace("{{TYPE}}", kind)
    numbered = "\n".join(f"{i}: {l}" for i, l in enumerate(text.splitlines(), 1))
    full = f"{prompt}\n\n<copy>\n{numbered}\n</copy>\n"
    if engine == "haiku":
        exe = shutil.which("claude")
        if not exe:
            raise RuntimeError("claude CLI not found")
        r = subprocess.run(
            [exe, "-p", "--model", "haiku", "--output-format", "text",
             "--disallowedTools", "Bash,Edit,Write,Read,WebFetch,WebSearch,Agent"],
            input=full, capture_output=True, text=True, timeout=240, env=clean_env(),
        )
        out = r.stdout
        if r.returncode != 0:
            raise RuntimeError(f"claude -p exit {r.returncode}: {(r.stderr.strip() or out)[:300]}")
    elif engine == "free":
        exe = shutil.which("jah-free")
        if not exe:
            raise RuntimeError("jah-free not found")
        r = subprocess.run([exe, "-t", "heavy", full], capture_output=True, text=True, timeout=600)
        out = r.stdout
        if r.returncode != 0:
            raise RuntimeError(f"jah-free exit {r.returncode}: {r.stderr.strip()[:300]}")
    else:
        return []
    items = None
    dec = json.JSONDecoder()
    for m in re.finditer(r"\[", out):  # first parseable JSON list of objects wins
        try:
            cand, _ = dec.raw_decode(out[m.start():])
        except ValueError:
            continue
        if isinstance(cand, list) and all(isinstance(x, dict) for x in cand):
            items = cand
            break
    if items is None:
        raise RuntimeError(f"judge returned no JSON list: {out[:300]}")
    res = []
    for it in items:
        res.append({"rule": str(it.get("rule", "J")), "level": "FAIL",
                    "line": int(it.get("line", 0) or 0), "text": str(it.get("text", ""))[:160],
                    "why": str(it.get("why", "")), "fix": str(it.get("fix", "")),
                    "layer": "judge"})
    return res


# ---------------------------------------------------------------- main
def main() -> int:
    ap = argparse.ArgumentParser(description="Check copy against copywriting.md")
    ap.add_argument("file", help="file path, or - for stdin")
    ap.add_argument("--type", default="doc", choices=sorted(GRADE))
    ap.add_argument("--judge", default="haiku", choices=["haiku", "free", "off"])
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args()
    text = sys.stdin.read() if a.file == "-" else Path(a.file).read_text()
    if not text.strip():
        print("ERROR: empty input, nothing checked (a check of 0 items is not a pass)", file=sys.stderr)
        return 2
    findings, grade, nsent = rules_layer(text, a.type)
    judge_err = None
    if a.judge != "off":
        try:
            findings += judge_layer(text, a.type, a.judge)
        except Exception as e:  # engine down: say so, never a silent pass
            judge_err = str(e)
    fails = [x for x in findings if x["level"] == "FAIL"]
    if a.json:
        print(json.dumps({"type": a.type, "sentences": nsent, "grade": round(grade, 1),
                          "judge": a.judge, "judge_error": judge_err,
                          "fails": len(fails), "findings": findings}, indent=1))
    else:
        print(f"jah-copy-check: {nsent} sentences, grade {grade:.1f} (target {GRADE[a.type]}), "
              f"type {a.type}, judge {a.judge}")
        for x in sorted(findings, key=lambda x: (x["line"], x["rule"])):
            print(f"  {x['level']} {x['rule']} L{x['line']} [{x['layer']}] {x['why']} -> {x['fix']}")
            print(f"       \"{x['text']}\"")
        if judge_err:
            print(f"  JUDGE NOT RUN: {judge_err}")
        print(f"RESULT: {'FAIL' if fails else 'PASS'} ({len(fails)} fail, "
              f"{len(findings) - len(fails)} warn)")
    if nsent == 0 or judge_err:
        return 2
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
