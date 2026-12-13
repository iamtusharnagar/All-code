---
name: teaching
description: Use when teaching the user a new skill or concept across multiple sessions inside a stateful workspace of lessons, references, and learning records
license: MIT
---

# Stateful Multi-Session Teaching

> Adapted for Allcode from [`mattpocock/skills`](https://github.com/mattpocock/skills) (`teach`, [MIT](../../../../licenses/mattpocock-skills-MIT.txt)).

Turn the active working directory into a persistent multi-session learning workspace anchored to the learner's real goal and Zone of Proximal Development.

## Workspace Layout (Relative to Current Directory)

- `MISSION.md`: Why the user is learning this topic ([references/mission-format.md](references/mission-format.md)). If empty or vague, interview the user first.
- `RESOURCES.md`: Vetted primary knowledge sources + community links ([references/resources-format.md](references/resources-format.md)). Populate before generating lessons; never rely purely on parametric memory.
- `./learning-records/NNNN-<slug>.md`: Sequential records of demonstrated mastery, prior knowledge, corrected misconceptions, or mission shifts ([references/learning-record-format.md](references/learning-record-format.md)).
- `./lessons/NNNN-<slug>.html`: Short, self-contained, clean Tufte-style HTML lessons delivering one concrete win.
- `./reference/*.html`: Printable compressed cheat sheets, syntax cards, glossaries, or sequences revisited after lessons.
- `./assets/*`: Shared stylesheets, interactive widgets, and simulators reused across lessons (always check `./assets/` first instead of duplicating inline CSS/JS).
- `NOTES.md`: Learner preferences and pacing notes.

## Teaching Principles

1. **Knowledge, Skills, Wisdom:**
   - *Knowledge:* Draw from high-trust `RESOURCES.md` entries with explicit citations; minimize cognitive friction during initial explanation.
   - *Skills (Fluency vs Storage Strength):* Build long-term retention via **desirable difficulty** — retrieval practice (recall before revealing), spacing across sessions, and interleaving related skills once basics land. Design interactive quizzes or real-world practice checklists with tight feedback loops. Keep every quiz choice roughly equal in word/character length and vary answer positions so formatting never leaks answers.
   - *Wisdom:* For open-ended judgment questions, answer honestly and point to vetted practitioner communities unless the user prefers solo study.
2. **Zone of Proximal Development:** Check `./learning-records/` and `MISSION.md` before choosing each lesson so challenge sits just above demonstrated mastery.
3. **Lesson Craft:** Keep each HTML lesson short, readable (`../ui-design/SKILL.md` restraint — no clutter or decorative fluff), linked to sibling lessons/references, grounded in one primary source, and ending with a reminder to ask follow-up questions. Open the generated lesson file in the user's browser if possible.
4. **Prose:** Apply `../humanizer/SKILL.md` to all English explanations and lesson copy.
