---
name: workflow-automation
description: Use when designing recurring personal/team automation loops or multi-agent software factory pipelines across ticket trackers, git hosts, runners, and review brakes
license: MIT
---

# Workflow Loops & Software Factory Design

> Adapted for Allcode from [`mattpocock/skills`](https://github.com/mattpocock/skills) (`loop-me` and `software-factory`, [MIT](../../../../licenses/mattpocock-skills-MIT.txt)).

Design recurring workflows and autonomous agent pipelines cleanly without turning unbraked triggers into a slop cannon. Pair with `../brainstorming/references/grilling.md` to settle open design choices until no question remains.

## Part 1: Personal & Team Workflow Loops

A **loop** is any recurring pattern in a person's or team's work; a **workflow** is its concrete spec (stored under `workflows/*.md`, alongside `NOTES.md` for tools, channels, and terminology).

- **Mandate nothing structural:** Do not force AI, schedules, or human checkpoints when a plain deterministic script or event trigger suffices.
- **Trigger:** Prefer **events** (new issue, PR, webhook, message) over **schedules** (cron) when latency or cost matters.
- **Push checkpoints right:** Run all safe preparation autonomously before asking a human once, late, with a compact **Brief** (what changed, why, decision needed, link to full draft/asset — never dump raw output).

## Part 2: Autonomous Software Factories

A **software factory** turns tickets, PRs, and schedules into verified, human-reviewed PRs across disposable **Runners**. Use consistent terms: **Task** (reusable work type), **Trigger** (event/clock starting a run), **Run** (one isolated execution), **Runner** (disposable compute with no cross-run memory), **Ticket tracker** (human interface + queue), **Ticket source** (feedback button, monitor, error tracker), **Git host**, **Orchestrator**, and **Observability platform**.

### Three Brakes Before Accelerators

Never add automated triggers without brakes, throttling, and bounded retry loops:
1. **Automated checks:** Deterministic lint, typecheck, and test gates every run must clear.
2. **Automated review:** A separate fresh-context review run checking diff against standards and ticket.
3. **Human review:** Humans review before merge and convert recurring catches into deterministic checks.

Add one trigger at a time, start throttled (e.g., 1 in 10 issues or daily), cap retry loops, and require human sign-off on any run that modifies the factory itself.

### Five Mandatory Questions Per Task (+ Source Dedup & Loop Gate)

Before committing to any automated loop or multi-run pipeline, run the **Pre-Build Loop Design Check** (`loop-design-check`: 4-condition fit, anti-Goodhart boundary conditions, reconciliation against live state, and retry damping/de-sloppify/file-lane rules) in [references/loop-design-and-damping.md](references/loop-design-and-damping.md).

For every task (see common task patterns in [references/example-tasks.md](references/example-tasks.md)):
1. What triggers it?
2. What does it do, and which services does it read/write (assign non-overlapping file lanes for parallel runners)?
3. What does it trigger next?
4. Where does a human re-enter?
5. What stops two concurrent runs from claiming the same work?

For every **ticket source**, define how duplicate reports collapse onto existing open tickets instead of flooding the tracker. Use [references/slot-selection.md](references/slot-selection.md) when selecting platforms for each infrastructure slot (researching current vendor limits/pricing against primary docs before committing). For unattended quota-bounded or overnight multi-agent coding runs (read-only picking, usage-limit false-positive guards, timezone-aware reset parsing, worktree checkpoints, and child-tree cleanup), also read [../agent-systems/references/unattended-multi-agent-runs.md](../agent-systems/references/unattended-multi-agent-runs.md) and the autonomous self-grilling section of [../brainstorming/references/grilling.md](../brainstorming/references/grilling.md).
