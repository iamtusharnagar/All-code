# Production Observability Practice (Logs, RED/USE Metrics, Alerts & Runbooks)

> Adapted for Allcode from [`addyosmani/agent-skills`](https://github.com/addyosmani/agent-skills) (`observability-and-instrumentation` & `observability-checklist.md`, Copyright (c) 2025 Addy Osmani, [MIT](../../../../../licenses/addyosmani-agent-skills-MIT.txt)).

Pair this vendor-neutral practice guide with the release-pinned OpenTelemetry setup guides in `../SKILL.md` so every production feature ships observable from day one.

## 1. Define 2–4 On-Call Questions First

Before emitting any signal, write down 2–4 concrete questions an on-call engineer will ask about the feature (e.g., *"What fraction of payments succeed on first attempt vs retry?"*). Every signal must answer one question:
- **Metrics** tell you **that** something is wrong (aggregate rate/latency).
- **Traces** tell you **where** time went across hops.
- **Logs** tell you **why** one specific request failed.

## 2. Structured Logging, Correlation IDs & `entryPoint`

- Log structured JSON objects with stable event names (`payment_failed`), never interpolated prose.
- Use levels consistently: `error` (invariant broken, action may be needed), `warn` (degraded but handled), `info` (key business event), `debug` (off in production by default).
- Attach a **correlation/request ID** at the system boundary and propagate it across every log line, span, HTTP header, and queue message.
- **Multi-entry-point attribution (`entryPoint`):** When one log sink receives runs from a scheduler, replay endpoint, webhook, and manual CLI, a correlation ID identifies *which* run fired, not *which code path* started it. Stamp `entryPoint` (avoid `source`, which ECS reserves for network fields) where the run starts and propagate it across every boundary alongside the correlation ID.
- Allowlist logged fields. Never log secrets, tokens, passwords, auth headers, full PII, or raw request bodies.

## 3. RED / USE Metrics & Cardinality Rules

- Instrument **RED** on every endpoint and external dependency (**R**ate, **E**rrors, **D**uration histogram).
- Instrument **USE** on every resource such as queues, pools, and hosts (**U**tilization, **S**aturation, **E**rrors).
- Always use **histograms** (`p50`/`p95`/`p99`), never averages (averages hide the slowest 1% of users).
- **Bound label cardinality strictly:** allow small fixed sets (`route="/api/tasks/:id"`, `status_class="5xx"` not `"503"`, `provider="stripe"`). Never use `user_id`, email, `request_id`, raw URLs, or error message text as metric labels.

## 4. Symptom-Based Alerting & 3-Line Runbooks

- **Alert on user-felt symptoms** (error rate `> 1%` for 5m, p99 latency `> 2s`, queue age `> 10m`), not causes (CPU, disk, single pod restart — keep causes on dashboards).
- Every alert must be actionable (delete self-healing noise), justified by an SLO or baseline data, and use **two severities only**: **`page`** (user-facing, act now) and **`ticket`** (degradation, act this week).
- Link every alert to a runbook under `docs/runbooks/` (minimum viable 3 lines):
  - **Means:** likely cause in one line.
  - **First check:** exact query or command to confirm.
  - **Escalate to:** owning team or rotation.
- Update runbooks as part of closing every incident where they were used.

## 5. Verify the Telemetry Itself

Instrumentation is code — prove it works before shipping:
1. Force an error in staging -> locate it in logs by correlation ID, confirming structured fields (not `[object Object]`).
2. Send bounded test traffic -> verify metric series appear with expected bounded labels.
3. Follow one request end-to-end in tracing -> verify zero broken spans across async boundaries.
4. Test-fire each new alert once -> verify destination routing and runbook link.
5. Confirm an induced failure can be diagnosed from telemetry alone without reading source code.
