# Writing Documents for Agents

Adapted from `mattpocock/skills` (`writing-for-agents` & `SKILL-MECHANICS.md`, MIT) and harmonized with Allcode's single auto-invoked skill architecture.

The packaging differs (a skill, a module, an `AGENTS.md` / `CLAUDE.md`, or a referenced doc), but the authoring principles are identical because agents follow the **process** a document encodes.

## Context Pointers & Two Budgets

- **Context load:** Every word sitting in always-loaded context (`AGENTS.md`, top-level `SKILL.md` descriptions) spends tokens and attention on every turn whether it fires or not. Keep always-loaded pointers sparse: front-load the leading trigger word, keep one trigger per distinct branch (collapse synonyms), and omit identity the target body already carries.
- **Cognitive load:** Human memory of which files/commands exist. In Allcode, top-level `/allcode` auto-invokes and routes internal `modules/<name>/SKILL.md` workflows so humans never memorize dozens of slash commands; user-facing pointers belong only where human judgment picks a workflow.

## Three-Tier Information Hierarchy & Co-Location

1. **In-file step:** Ordered actions executed on every run.
2. **In-file reference:** Flat peer rules consulted on demand.
3. **Disclosed reference:** Branch-specific depth pushed into `references/*.md` behind a clear context pointer so inline noise never dilutes core steps.

Keep a concept's definition, rules, and caveats **co-located** under one heading rather than scattering pieces across sections. Watch for **sprawl** (documents too long to attend to cleanly even when every line is true).

## Completion Criteria: Clarity & Demand

End steps on an observable, exhaustive completion criterion (`"every modified export checked"`) rather than a vague bound (`"understanding reached"`), preventing **premature completion** when later steps tempt the model to rush ahead. Where post-completion steps still pull attention away, split across a real context boundary (a handoff or fresh subagent).

## Leading Words & Positive Framing

- **Leading words:** Anchor recurring behaviors with one compact pretrained concept (`_tight_`, `_red_`, `_fog of war_`, `_tracer bullet_`) rather than repeating a multi-word definition at three call sites.
- **Positive prompting:** State the target behavior positively (`"write one-line comments"`) when shaping output; pair guardrails with positive targets so prohibitions do not pull unwanted concepts into top attention. (Verify discipline rules with wording micro-tests per `../SKILL.md`.)

## Pruning Discipline & Cross-Platform Craft

- **Single source of truth:** Keep each rule in one authoritative place (shared references over duplicated prose).
- **Environment as truth:** Never cache trivial lookups (`package.json` scripts, directory trees, `--help` flags) that the agent can inspect in one command; document unwritten conventions, gotchas, and reasoning instead.
- **No empty router stubs:** Every module or reference must carry concrete steps, checklists, constraints, or working scripts — never ship thin wrapper files that only say "go ask another tool".
- **Portable helper scripts & honest tests:** Never hardcode POSIX `/tmp` or shell `chmod` assumptions in skill scripts (use Python `tempfile.gettempdir()`, `pathlib.Path`, and Node `os.tmpdir()` so Linux, macOS, and Windows match). In skill/script tests, never fake `sys.platform` or use fixed `sleep()` waits where condition polling fits.
- **Strip sediment & no-ops:** Audit instructions sentence-by-sentence against real model defaults. If deleting a sentence does not worsen behavior in test runs, delete the whole sentence rather than trimming words.

## Existing-Instruction Preservation Ledger & Deletion Discipline

When revising or consolidating an existing `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, or multi-file project rule suite:

1. **Account for every existing rule first:** Build a line-by-line or rule-by-rule ledger classifying each item as one of `retain`, `rewrite`, `relocate`, `automate` (promoted to lint/type/CI), or `delete`. Never silently drop an instruction in a cleanup rewrite.
2. **Enforce strict deletion grounds:** Mark `delete` *only* when a rule meets at least one verifiable criterion:
   - duplicated verbatim or covered completely by another retained rule,
   - superseded cleanly by an automated linter, formatter, schema, or CI test already checked in,
   - directly contradicted by current repository source code or tooling configuration, or
   - verified inert across neutral test runs (model-relative no-op).
3. **Verify nested instruction discovery in the actual harness:** Before relocating root instructions into folder-scoped `AGENTS.md` files, confirm the user's real harness discovers nested instruction files (not just the root file); otherwise keep critical cross-repo invariants accessible from the root entrypoint.
4. **Record source provenance:** Include source commit SHA metadata when auditing or porting rules across repositories so later reviews know which baseline was checked.
