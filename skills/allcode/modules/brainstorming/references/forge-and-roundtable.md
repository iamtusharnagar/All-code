# Idea Forging & Unforced Roundtable

Use these two modes when an idea needs honest pressure-testing before writing code or specs, or when competing expert angles should collide openly before picking a direction.

## Idea Forging (`attack this`, `defend this`, `reframe`, `steelman`)

Hold tight conversational turns focused on breaking or sharpening a concept rather than rushing toward an artifact. Keep a compact visible ledger as positions move:

- **Locked:** claims or constraints that survived testing
- **Rejected:** variants cut along with the concrete reason
- **Weak points:** open flaws still under pressure
- **Open:** unanswered questions blocking the verdict

### Rules of the Spar

- **Zero flattery or softening.** Do not praise the idea, pad feedback, or cave just because the user sounds confident. State the failure mode plainly.
- **Split overloaded terms early.** Whenever one word carries two different meanings (for example "workspace" meaning both tenant billing boundary and local git checkout), separate them and ask which one is on trial before continuing.
- **Test concrete cases, not labels.** Replace general claims ("it scales cleanly") with one specific breakdown scenario ("10k concurrent webhooks hit one SQLite lock").
- **Honor explicit exit signals.** Conclude cleanly with one clear verdict instead of dragging into endless hypotheticals:
  - `HARDENED` — core premise held under attack; pass locked constraints into design or `../product-specs/SKILL.md`.
  - `KILLED` — fatal flaw stands; capture why in one short note so nobody rebuilds it by accident.
  - `CLARIFIED` — narrow audience, trigger, or problem statement now sharp enough for exploration.

## Unforced-Disagreement Roundtable

When a choice cuts across disciplines (architecture, UX, operations, pricing, security), simulate a focused roundtable instead of blended compromise advice:

1. Pick **2–3 distinct viewpoints** that naturally pull against each other on *this* decision (for example: Speed-to-ship vs. Data-integrity vs. First-time UX). Do not spawn a generic chorus of 6 agreeing voices.
2. Give each viewpoint an independent turn grounded in real file paths, constraints, or user journeys. Ban polite transition fluff ("Building on that great point...").
3. Surface real contradictions first. Only synthesize a trade-off proposal once the genuine conflict between viewpoints is clear on the table.
