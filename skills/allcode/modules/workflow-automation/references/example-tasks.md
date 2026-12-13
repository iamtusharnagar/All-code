# Software Factory Task Patterns

Most autonomous engineering pipelines start from one or two tasks and chain carefully behind throttles and brakes:

- **Explore task:** Triggered on ticket creation/label -> reproduces claim, classifies (`easy call`, `needs human`, `not a bug`), writes findings on the ticket without pushing -> triggers Implementer only for easy calls.
- **Implementer task:** Triggered on `ready` label -> builds ticket until automated checks pass and opens a draft PR -> triggers Automated Review.
- **Automated review task:** Triggered on new PR -> checks diff cold against standards and originating ticket -> triggers Rework on failure or waits for Human Review on pass.
- **Rework task:** Triggered on failed automated review -> fixes only cited findings -> re-triggers Automated Review up to a strict cap before escalating to `needs human`.
- **Decompose task:** Triggered on spec label -> splits spec into dependency-edged tickets -> triggers Implementer frontier runs.
- **Ratchet migration task:** Daily clock -> fixes one file from a lint/typecheck exception list until stricter check passes and opens a small PR -> stops once exception list empties.
- **Monitor / feedback intake:** Error monitors or feedback forms file deduped tickets (commenting on open matches and reopening if a merged fix regresses).
- **Self-healing run-fix task:** Triggered on orchestrator failure -> files logs and attempts fix PR **without triggering downstream fix chains**, always requiring human review.
- **Throttled architecture & retro tasks:** Scheduled or 1-in-N sampled runs proposing refactoring tickets or environment/instruction PRs.
