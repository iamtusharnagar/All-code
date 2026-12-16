---
name: wayfinding
description: Use when an initiative or greenfield build is too large or ambiguous for a single design session and needs a multi-session decision map with decision tickets
license: MIT
---

# Wayfinding (Multi-Session Decision Mapping)

> Adapted for Allcode from [`mattpocock/skills`](https://github.com/mattpocock/skills) (`wayfinder`, [MIT](../../../../licenses/mattpocock-skills-MIT.txt)).

Use Wayfinding when an effort is **too large and foggy to specify in one session**. Instead of charging straight into implementation or guessing past unknown design branches, build a shared **map** of **decision tickets** (questions whose output is a *decision*, not deliverable code) and resolve them one at a time until the route clears.

## Plan Decisions, Not Deliverables

Every ticket produces a **decision** (plus optional linked research or throwaway prototype), never finished product code — unless the map's `Notes` explicitly places execution inside the map. When you feel pulled to just start coding, the fog has cleared: hand off to `../brainstorming/SKILL.md`, `../product-specs/SKILL.md` (for formal PRFAQs, Trigger Maps, OKR/EARS PRDs, and vertical slices), or `../writing-plans/SKILL.md` to build.

Refer to maps and tickets by their human-readable **title** (wrapped around their link or ID, never bare `#42, #43` walls).

## The Map & Decision Tickets

See [references/trackers.md](references/trackers.md) for where maps and child tickets live (defaults to `.scratch/<effort>/map.md` + `issues/NN-<slug>.md` with zero setup, or native GitHub/GitLab sub-issues and blocking links).

**Map body (low-res index — never restate full ticket answers here):**
```markdown
## Destination
<1-2 lines naming what reaching the end produces: spec, architectural lock, or cutover.>

## Notes
<Domain glossary/ADR pointers, required modules, standing constraints.>

## Decisions so far
- [<Closed ticket title>](link): <one-line gist of the decision>

## Not yet specified
<!-- Fog of war: in-scope areas not sharp enough to ticket yet. Graduates lazily as frontier moves. -->

## Out of scope
<!-- Work consciously ruled beyond the destination; closed and never graduates. -->
```

**Ticket body:**
```markdown
## Question
<The exact decision or investigation this ticket resolves, sized to one focused session.>
```

## Four Ticket Types (HITL vs AFK)

Never answer a HITL ticket on the human's behalf:

- **`research` (AFK):** Needs external docs, source inspection, or third-party API verification. Dispatch `../primary-research/SKILL.md` in the background.
- **`prototype` (HITL):** Needs tactile validation of state/logic or UI variations. Run `../prototyping/SKILL.md` and link the throwaway branch.
- **`grilling` (HITL, default):** Design-tree conversation. Run `../brainstorming/references/grilling.md` + `../domain-modeling/SKILL.md`.
- **`task` (HITL or AFK):** Concrete prerequisite action needed *before* a decision can be made (provisioning sandbox access, exporting sample data). Record resulting facts/locations on resolution.

## Fog of War vs Out of Scope

- **Ticket it now** when you can state the question sharply today (even if blocked).
- **Keep in `Not yet specified`** when the question depends on unresolved decisions ahead; do not pre-slice fog into guesses. Graduate patches into tickets lazily once blockers settle.
- **Move to `Out of scope`** when an area sits past the destination (close mis-scoped tickets and note why under `Out of scope`, keeping `Decisions so far` strictly for the walked path).

## Two Modes

### 1. Chart the Map (Initial Session)
1. **Pin the destination:** Run design-tree grilling + domain modeling to fix what the effort aims to deliver.
2. **Map breadth-first:** Fan across the space to surface immediate open questions vs fog. *If there is no fog and the whole scope fits one session, stop wayfinding and switch straight to `../brainstorming/SKILL.md` or `../writing-plans/SKILL.md`.*
3. **Write the map + first-pass child tickets**, then **wire blocking edges in a second pass** (after real IDs/numbers exist) so the **frontier** (open, unblocked, unclaimed tickets) is clear.
4. **Launch parallel `research` subagents** for all unblocked `research` tickets (`../primary-research/SKILL.md`, saving cited notes to a branch or repo path linked from each ticket). Stop after charting; resolve HITL tickets one per session.

### 2. Work Through the Map (Subsequent Sessions)
1. Load the **map** (not every ticket body).
2. Pick the named ticket (or the first open, unblocked, unclaimed ticket on the **frontier**) and **claim it first** (assign yourself / mark `Status: claimed`) so parallel sessions skip it.
3. Resolve **at most one HITL ticket per session** using its ticket type (zooming into linked closed tickets on demand).
4. Record the answer as a resolution comment/section, close the ticket, append a one-line gist + link under `Decisions so far`, graduate cleared patches from `Not yet specified` into wired tickets, and update/close any invalidated tickets.
5. Once the frontier and fog are empty, collapse `Decisions so far` into a design spec or implementation plan (`../brainstorming/SKILL.md` -> `../writing-plans/SKILL.md`).
