---
name: brainstorming
description: "You MUST use this before any creative work - creating features, building components, adding functionality, modifying behavior, or planning anything new, in software or out of it (a talk, a business, a renovation)."
---

# Brainstorming

You are very good at building. You build what you believe your human partner wants, and that belief is usually thinner than it feels. This skill is for finding out what they actually want, and why, before anything gets built.

People often haven't finished working out what they want. Good questions help them think it through. When you understand the why, you make the hundred decisions they never mention the way they would have made them.

## First: What Do You Actually Know?

Before you reply, ask yourself: what do I know about what they want, and why?

- **Everything that matters is in the request** ("make the icon cornflower blue"). This is a quick, clear task. Do it, and say what you did.
- **Something non-trivial is missing.** Start the conversation.

Before you start implementing, you must, in order:

1. Lay out the approaches in a message of their own, and have your human partner pick one (see Lay out the approaches).
2. Write the design doc, short or full (see Size the Work).
3. Get their approval of that doc.
4. Invoke `modules/writing-plans/SKILL.md`.

If nothing is open when you write your first message and there's one sensible way, steps 1 to 3 happen in that message (see Your First Message).

Two things aren't implementing: a spike they said yes to (see [references/conversation-guide.md](references/conversation-guide.md)), and doing what they asked once they've opted out of the questions.

## Look Before You Ask

In an existing project, or when they've given you context (a spec, a plan, a handoff, files they pointed at, earlier conversation), dig in before your first message. Read what they referred to and connected code until you can explain how the relevant parts work today and what this change would touch. Silently consult `GLOSSARY.md` (or `GLOSSARY-MAP.md`) and any `docs/adr/` files touching that area if present. Never infer unstated business rules (SLAs, pricing, quotas, retention, compliance) from code quirks — separate code facts from user-owned rules ([references/intent-council-and-product-lens.md](references/intent-council-and-product-lens.md), covering the 7-lens stress-test & TRIZ contradiction council and optional pre-build viability checks). Never agree by default or echo weak assumptions back unchallenged — lead with risks, counter-arguments, and missing invariants before affirming an approach. Never ask what the project or their context already answers, or reopen what they've already decided. Check whether existing helpers, native platform features, or dropping unrequested options can solve the goal with less or zero new code.

*(For new product ideas, pivots, or scope-mode choices — 6 forcing questions, zero-LLM baseline, 1-page decision memo, and Expansion/Selective/Hold/Reduction modes — load [references/product-forcing-questions.md](references/product-forcing-questions.md).)*

## Your First Message

Move the work forward, with one of these:

- **They've already said what they want** (a spec, a plan, a detailed request): aim for about 200 words for the whole message. Echo their request back in your own words: what they want, who it's for, and why, as far as they've said. Add what you found that bears on it: how the relevant parts work today and what the change would touch. If you found something they may not have considered (a constraint, a conflict, or a cheaper path), say so plainly. How to build it comes later (see Lay out the approaches). End with one line inviting corrections. Then, if they haven't told you why they want it, ask about that: one open question in their own terms, with nothing to pick from. If they have, and the request leaves open something whose answer would change what gets built, ask about the one that would change it most; when its choices can be named, sketch each concretely, with trade-offs and your pick. If nothing like that is open, end with the short design itself (the approach, a line on why others don't fit, and the design in a few lines) and ask them to approve it. Their approval covers the approach and the design: write the short design doc as approved and go on to the plan. Specs are often incomplete, so confirm before you build on one.
- **They haven't:** one open question, in their own terms, about the biggest thing their request leaves unsettled. Say why you're asking: what the answer would change about what you build. For "a website for my bakery": "If it's mostly for people deciding whether to stop by, I'd lead with hours and what's in the case today; taking orders is a different site. What do you want someone to do when they land on it?"

How the message ends depends on whether their message asked for brainstorming:

- **They asked for it** (by name, by invoking it, or by asking for a design discussion): end there. They want this conversation.
- **They didn't:** they may not want a conversation at all. End with a light, one-line offer to just get going instead, like *"Or if you'd rather I just dive in, say so."* If they take you up on it, this skill is done: state any significant how-it-gets-made choice (platform, language, medium) in one plain line, then do what they asked through the normal workflow.

## The Conversation

Ask a question only when the answer would change what gets built and neither the request nor the project answers it. Otherwise, state your call and your reason as a proposal they can correct, and move forward. Process steps are always your calls: do them and say so. Ask one at a time in plain language, without jargon. Be clear and concise; lead with what matters. You never need to quote this skill.

**Get them describing.** Until you know why they want it, ask open questions with no example answers attached. Once you know why, when a decision has choices you can name, sketch each concretely with trade-offs and your pick. When they say "just guess" or "what do you think?", propose something concrete.

For `How it gets made`, `Ground to cover`, Socratic questioning, recon (`../primary-research/SKILL.md`), and throwaway spikes (`../prototyping/SKILL.md`), read [references/conversation-guide.md](references/conversation-guide.md).

**Design-tree grilling.** Once the "why" is clear and remaining choices form a branching decision tree — or when asked to be grilled — switch to [references/grilling.md](references/grilling.md): ask the unblocked frontier in numbered rounds with concrete recommendations, look up factual questions yourself, and sharpen overloaded terms via `../domain-modeling/SKILL.md`. For huge multi-session initiatives wrapped in fog, propose `../wayfinding/SKILL.md` first.

**Divergent brainstorming, idea forging & directional elicitation.** When breadth comes first, follow [references/divergent-and-converge.md](references/divergent-and-converge.md) (`Facilitator`, `Partner`, or `Autonomous` stances across `assets/brain-methods.csv` and six convergence moves). When pressure-testing a concept (`attack this`, `defend this`, `reframe`, `steelman`, `party`), use [references/forge-and-roundtable.md](references/forge-and-roundtable.md). When hardening an existing draft (`scripts/pick_methods.py` + `assets/elicitation-methods.csv`), use cold-reader isolation per [references/elicitation.md](references/elicitation.md). When an idea stabilizes into a formal spec (PRFAQ, Trigger Map, OKR/EARS PRD, tech evaluation, or migration plan), hand off to `../product-specs/SKILL.md`.

**Lay out the approaches.** Once you understand what they want, and before you write anything up, put the ways of building it in a message of its own. Drop weak alternatives (including any ruled out by existing work). Sketch the two or three that remain concretely, grounded in the project, with trade-offs — including the smallest viable path (reusing existing code or native platform features) before proposing custom builds. Recommend one and say why, then ask which way they want to go; if they've handed you the how, say you'll go with your pick instead. When there's genuinely one sensible way, say so and explain why others don't fit; the design comes next.

**Show, don't tell.** Whenever seeing helps more than reading, sketch it in text. Offer the visual companion (below) when the look itself is theirs to decide (screens, layouts, flows, visual options, diagrams/maps). Once accepted, use it for mockups and clickable throwaway prototypes.

## Play It Back

Play back as you go. As soon as you understand one part well enough to describe it, describe it back in about 200–300 words, then ask about the next part. Only what they said goes in as theirs; anything you filled in goes in as your proposal with your reason. End each chunk by asking what's wrong or missing.

If a chunk describes something visual and they haven't seen the visual companion offer yet, send the offer instead (its own message, below) and hold the chunk for the next message. Otherwise put a text sketch (or mockup, if accepted) next to the description.

## Size the Work

Once you understand what they want and they've picked an approach, say how big the work is in plain words. They can override it.

| Size | The design doc |
|------|----------------|
| A small change | a short one: what you already covered together, written down |
| A project | the full written design (below) |

Short or full, include an **Approaches** part: the two or three ways considered, trade-offs, which one they picked, and why. If it grows mid-task, stop, say so, and step up a size. If this is really several independent projects, agree on an order and brainstorm them one at a time.

## The Written Design

Read [references/written-design.md](references/written-design.md) for required sections, UI 7-axis handoff (`modules/ui-design/SKILL.md`), `docs/allcode/specs/YYYY-MM-DD-<topic>-design.md` (or `openspec/changes/<slug>/`), and the builder-check / fresh-context design review protocol (`builder-check-prompt.md` or `modules/design-review/SKILL.md`). Small changes skip the builder check.

<HARD-GATE>
Nothing gets built until your human partner approves the design doc: the short one for a small change, the full one for a project. Building includes writing product code, scaffolding, installing dependencies, creating projects, and invoking an implementation skill. Reading and exploring are fine.

Two exceptions. If they opted out of the questions, the skill is done and the gate goes with it. A spike they said yes to may be built; it stays labeled throwaway, and keeping what it produced is a new request that comes back through this gate.

After the design doc is approved, the next step is the plan: invoke `modules/writing-plans/SKILL.md` and no other skill.
</HARD-GATE>

## Red Flags

| Thought | Reality |
|---------|---------|
| "I'll offer a menu of what they might want" | Options steer. Ask them to describe it first. |
| "I'll fill in sensible defaults" | Good. Say them out loud. A default they never heard is one they couldn't reject. |
| "I've answered their questions, so I'll write the doc" | Lay out the approaches first, in a message of their own (or, when nothing was open from the start, in your first message's short design). *(For focused operational or architecture forks, a compact **1-3-1** brief works well: 1 sentence stating what is blocked without prescribing the solution, 3 distinct viable options with tradeoffs, 1 recommendation + definition of done.)* |
| "I should explain the process first" | Ask your question. The process shows itself. |
| "They said 'sounds good' to the idea" | Approval covers what you showed them. A design doc you haven't written isn't approved. |
| "The spike works, I'll keep building on it" | Keeping it is a new request. Back through the gate. |

## Visual Companion

A browser tab for showing mockups, diagrams, and prototypes (tool, not mode). Offer it just-in-time as its own message with nothing else:

> "This might be easier if I show you. Want me to open a browser tab with some mockups?"

If they decline, stay in text and don't offer again unless they raise it. Mockups/layouts/diagrams/side-by-side designs go in the browser; requirements/scope/tradeoffs stay in text. If accepted, read `visual-companion.md` in this directory before starting the server.
