# Issue Tracker Export (Optional)

Adapted from `mattpocock/skills` (`to-tickets` and `AGENT-BRIEF.md`, MIT).

Use this reference only when the user wants an approved plan or spec exported as discrete tracer-bullet issues instead of (or alongside) `docs/allcode/plans/YYYY-MM-DD-<feature-name>.md`.

## 1. Confirm Granularity & Edges First

Present the proposed vertical-slice breakdown as a numbered list showing **Title**, **Blocked by**, and **What it delivers** (end-to-end observable behavior), and confirm granularity and blocking edges with the user before writing tickets.

## 2. Write Durable Behavioral Tickets

When tickets may sit open while code moves, describe behavioral contracts, domain terms (`GLOSSARY.md`), key interfaces/types, and independently testable acceptance criteria — avoid brittle line numbers or speculative internal file paths. (If a throwaway prototype produced an exact state machine, schema, or type shape, inline only that decision-rich snippet.)

## 3. Publish to the Configured Tracker

Follow `../../wayfinding/references/trackers.md`:
- **Local Markdown:** Write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md` (blockers numbered first, `Blocked by: NN`, `Status: ready-for-agent`, `- [ ]` criteria).
- **GitHub / GitLab / External:** Publish blockers first so child blocking links (`gh issue create --blocked-by ...`, parent sub-issue flags, or tracker links) point to real IDs, applying `ready-for-agent` unless instructed otherwise. Do not modify or close any parent spec issue when filing sub-tickets.
