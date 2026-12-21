# Writing the Design Doc & Running the Builder Check

Part of [SKILL.md](../SKILL.md). Read this once your human partner has picked an approach and you are ready to write the design doc.

## Required Contents

Write a plain document a talented builder in the domain could plan from without going back to your human partner. Cover:

- intent and the why
- goals, non-goals, anti-goals
- constraints (and Critical User Journeys in `Given / When / Then` plus Non-Functional Requirements when critical)
- approaches (the two or three ways considered, what each trades off, which one they picked, and why — state concrete technical or scope trade-offs for every rejected option, and never attribute a rejection to a maintainer without linking their issue, discussion, or PR)
- the parts of the how they decided, as they decided them (include only decision-rich snippets from any prototype — state machine, schema, type shape — never full throwaway demos)
- testing seams (propose the highest, fewest public seams to test at — ideally one — plus prior test art, and confirm expectations)
- what's left to the builder

For UI/frontend screens, carry the product direction into `modules/ui-design/SKILL.md` (picking genuinely distant 7-axis combinations from `modules/ui-design/references/axes.md` when presenting visual options) before styling or implementing UI.

For a small change, the short design covers the same points in a line or two each and goes straight to your human partner, without the builder check.

## Where It Goes

In a software repo, save and commit to `docs/allcode/specs/YYYY-MM-DD-<topic>-design.md` (or `openspec/changes/<slug>/` when the repo uses OpenSpec — see `modules/design-review/references/formats.md`). Otherwise, pick a sensible place and say where. Your human partner's preferences override both.

## Builder Check / Full Fresh-Context Design Review (For a Project)

For compact specs, dispatch a fresh subagent with `builder-check-prompt.md` in the brainstorming directory (`../builder-check-prompt.md`). For multi-subsystem or high-risk specs, run the multi-stage fresh-context pipeline in `modules/design-review/SKILL.md`.

When you tell your human partner you're writing it up, say a reviewer will read it first and you may come back once with a few questions. Don't hand over the document until the check is back. Sort what the reviewer/builder asks into three piles:

- **Answered already** by the conversation or the project: put the answer in the document.
- **Minor:** a sensible builder could settle it without changing what gets built. Settle it yourself and mark it in the document as your call.
- **Theirs:** only your human partner can answer it, and the answer changes what gets built.

Bring the "theirs" pile in one message, most important first. Update the document with their answers, then hand it over with a short list of the calls you made so they can check those while reading. That's the only round of questions the check produces. Without a subagent tool, read the document as that builder yourself.
