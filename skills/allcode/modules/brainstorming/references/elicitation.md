# Directional Elicitation (48 Lenses)

Use directional elicitation to stress-test or deepen an existing draft (spec, design doc, architecture note, prompt, or copy) when the draft already looks finished on the surface, or when a user wants sharp alternatives without a full open brainstorm.

## CLI Helper (`pick_methods.py`)

`scripts/pick_methods.py` queries `assets/elicitation-methods.csv` across 48 methods organized by direction (`premsie`/`premise` challenge, risk, audience, inversion, compression, core-first, etc.) in pure Python stdlib:

```bash
python3 skills/allcode/modules/brainstorming/scripts/pick_methods.py directions
python3 skills/allcode/modules/brainstorming/scripts/pick_methods.py list --direction risk
python3 skills/allcode/modules/brainstorming/scripts/pick_methods.py random -n 3 --spread
python3 skills/allcode/modules/brainstorming/scripts/pick_methods.py show "Pre-mortem Analysis"
```

Pass `--file <csv>` for custom catalogs or `--customization <json|->` with optional `--project-root <dir>` when extending or tuning descriptions locally.

## Cold-Reader Dispatch & Isolation Rule

When delegating an elicitation pass to a fresh reviewer or subagent:

1. **Cold-reader brief.** Hand the reviewer *only* the artifact text plus settled constraints (`Locked` invariants or hard product boundaries). Strip out early brainstorming chat logs, author doubts, and internal rationale so the fresh eye catches hidden assumptions rather than mirroring your own framing.
2. **Respect settled constraints.** Name locked boundaries explicitly so lenses attack what is actually open to change instead of relitigating fixed facts.
3. **One sharp push at a time.** Run 1–3 high-signal methods, state the concrete insight or flaw each reveals, and confirm with the user before rewriting the draft. Stop immediately when the user says `done` or chooses to freeze the artifact.
