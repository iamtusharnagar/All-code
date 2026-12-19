# Factory Slot Selection & Research Questions

Buy generic services (`All on GitHub/GitLab`, `Dedicated tracker + Actions/MicroVMs`, or `Self-hosted`) and build only the tasks encoding your workflow. Always verify current limits, preview status, and pricing against vendor primary docs (`../primary-research/SKILL.md`).

| Service Slot | Key Primary-Source Questions |
|---|---|
| **Ticket tracker** | Which events fire webhooks fast? How do labels/states route runs? Can agents use a separate bot identity and read full comment threads? How are external forms/APIs deduped? |
| **Git host** | Which PR/review/check events emit signed webhooks? Can a bot app identity push and trigger downstream workflows (watch out: built-in `GITHUB_TOKEN` suppresses chained workflow triggers)? What rate limits and plan gates protect branches? |
| **Orchestrator & Runner** | How are runs triggered and deduplicated (concurrency groups/locks)? Are runners truly disposable per run? What are max runtimes, concurrency caps, active-CPU vs wall-clock billing, and network/secret isolation? |
| **Observability** | Does the runner/CI UI already suffice (`None`), or do cross-run trace trees, token cost rollups, and long retention require OTel export (`CLAUDE_CODE_ENABLE_TELEMETRY`, Codex `[otel]`, or proxy) to a tracing/APM backend? See `../../opentelemetry/SKILL.md` for OTLP and Collector setup. |
