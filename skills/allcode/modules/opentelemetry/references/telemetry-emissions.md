# Telemetry Emissions Lookup

Allcode intentionally skips bundling the 800+ generated per-version emission markdown snapshots from upstream `ollygarden/opentelemetry-agent-skills` to avoid storing stale, bulky LLM-generated inventory dumps in the plugin tree.

Use these primary and indexed sources when checking what spans, metrics, logs, or attributes a specific Collector component or SDK instrumentation emits at a given version:

1. **OpenTelemetry Ecosystem Explorer (preferred for Java agent):**
   - Index: `https://explorer.opentelemetry.io/agent/javaagent/index.md`
   - Version map: `https://explorer.opentelemetry.io/agent/javaagent/versions.md` and `https://explorer.opentelemetry.io/data/javaagent/versions/<version>-index.json`
   - Individual record: `https://explorer.opentelemetry.io/data/javaagent/instrumentations/<id>/<id>-<hash>.json`
   - Explorer applies upstream metadata corrections that raw registry YAML lacks.
2. **Upstream component or instrumentation source at the exact release tag:**
   - Collector core/contrib: `metadata.yaml` and source under `receiver/<name>/`, `processor/<name>/`, `exporter/<name>/`, `connector/<name>/`, or `extension/<name>/` at the target `vX.Y.Z` tag.
   - SDK contrib packages: check the package's `README`, `CHANGELOG`, and instrumentation source at its exact release tag.
3. **Upstream version-pinned emission archive (LLM-analyzed — verify before critical use):**
   - `https://github.com/ollygarden/opentelemetry-agent-skills/tree/main/skills/otel-telemetry-emissions`
   - Organized as `<repo basename>/<path in repo>/v<version>.md`, with `scope_name`, `commit_sha`, and signal tables.
   - **Accuracy warning:** Rows in that archive come from automated LLM analysis of upstream source, and `last_verified: null` means the historical verification date was not substantiated. Confirm any load-bearing metric name, attribute, or breaking change against the tagged upstream source or docs.

## Lookup Rules

- Match the target version exactly when a snapshot exists.
- If no exact match exists, pick the nearest lower version only as a hint and state plainly that the exact version is unverified.
- If the component or version is not covered at all, say so rather than guessing emissions from semantic conventions.
