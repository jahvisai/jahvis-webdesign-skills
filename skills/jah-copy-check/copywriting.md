# Copywriting rule (every tool, every piece of writing)

Applies to everything we write: Skool lessons, scripts, visual guides, artifacts, client emails, cold email, forms,
websites, slide decks, marketing and sales plans, Slack, product UX text and chat replies to the owner.

The goal: the reader understands it in one read and never has to ask a question.

The check: `python3 ~/.claude/skills/jah-copy-check/copy_check.py FILE --type <type>`. Exit 0 ships. Exit 1 means fix
the FAIL lines. Exit 2 means nothing was checked, which is not a pass. Skill: `jah-copy-check`.

Added 2026-12-01 (estate upgrade, unit A). JAH's brand voice for his own content (`your own brand voice file`:
I and you, one CTA) stacks on top. A client's approved wording wins over this rule.

## The rules (each one is tested)

| Id | Rule | How it is tested |
|---|---|---|
| R1 | Short sentences and 5th-grade words. | Sentence word cap per type (below). Whole-text Flesch-Kincaid grade at or under the target. |
| R2 | Active voice. The doer comes first. | Word rules flag "is/was/were/been/get + done-word". The judge flags a hidden doer. |
| R3 | Short word over long word. | A swap list: "use" not "utilize", "help" not "assist", "to" not "in order to". |
| R4 | No vague words. Name the thing, number, date or person. | Word list ("things", "various", "solutions", "improvements", "soon"-style phrases) plus the judge (J1). |
| R5 | No hype or AI-tell words. | Word list ("leverage", "seamless", "robust", "unlock", "delve", "game-changer") plus judge J7. |
| R6 | Cut filler. | Warn on "very", "really", "just", "basically", "kind of". |
| R7 | Name the topic keyword in the title and first line. | Judge J6. |
| R8 | Start with the point. No fluff opener or closer. | Word list ("I hope this email finds you well", "Great question", "Let me know if you have any questions"). |
| R9 | No em-dashes. | Character check. |
| R10 | Leave the reader no question: what to do, by when, where, how much. | Judge J3. |
| R11 | Fewest words that a first-time reader still understands alone. Clarity beats every word limit. | Judge J5 (a sentence that can lose a third of its words). |

Caps by copy type (`--type`):

| Type | Grade target | Max words per sentence | Also |
|---|---|---|---|
| ux (buttons, errors, form labels) | 5 | 12 | Button 2 to 4 words. Error says what happened and the fix. |
| script, social | 5 | 15 | One idea per sentence. One CTA. |
| lesson, email, web | 6 | 20 (web 18) | Email under 150 words, one ask. Cold email under 100 words. |
| chat (replies to the owner) | 7 | 22 | Answer first. |
| doc (plans, reports) | 8 | 25 | Headings say literally what the section holds. |

## Before and after

R1 short words, short sentences
- Before: "Subsequent to the implementation of the new onboarding methodology, clients will be able to commence utilization of the portal."
- After: "Once the new setup is done, clients can start using the portal."

R2 active voice
- Before: "Your invoice was sent yesterday."
- After: "I sent your invoice yesterday."

R4 vague
- Before: "We made some improvements to the system."
- After: "The form now saves your answers if the page reloads."

R5 hype
- Before: "This game-changing tool will seamlessly unlock your lead flow."
- After: "This tool answers new leads in under a minute."

R7 keyword first
- Before (lesson title): "Getting Started With Your New Superpower"
- After: "How to Set Up Claude Code on a Mac"

R8 start with the point
- Before: "Hi Sam, I hope this email finds you well. I wanted to reach out about the site."
- After: "Hi Sam, can you send the logo file by Friday? I need it to finish the home page."

R10 no question left
- Before: "Please get back to me about the meeting."
- After: "Can you meet Tuesday at 2 pm ET? Reply yes or pick another time."

R11 fewest words
- Before: "It is important to note that you will need to make sure that you have your API key ready."
- After: "Have your API key ready."

## AI tells to cut (judge J7)

From the most-cited public lists (Wikipedia "Signs of AI writing", blader/humanizer, hardikpandya/stop-slop):
- "Not X, it's Y" staging. Say what it is.
- Forced lists of three. Two real items beat three padded ones.
- A quotable one-line closer that sounds deep. End on the fact or the ask.
- "Serves as", "stands as", "boasts" in place of "is" or "has".
- Inflated importance ("a pivotal moment", "plays a crucial role").
- Chatbot residue ("I hope this helps", "Certainly!", "Let me know if").

## How skills use this rule

1. Write to the rule from the first draft.
2. Run the check before anything is sent, published or handed to the owner.
3. Fix FAIL lines, run again, stop at exit 0 or after 2 rounds and name what you kept on purpose.

Cost: the word rules are free and offline. The judge is one Haiku call on the Max plan (or `--judge free` for $0 on
a local model).

## History

- 2026-12-01: created by unit A of the estate upgrade. Sources judged in
  `plans/estate-upgrade-2026-12-01/report-A.md`.
