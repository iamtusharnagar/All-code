# OpenTelemetry in Node.js

Entry point for OpenTelemetry mechanics in Node.js / JavaScript / TypeScript services.
Load a reference below based on the task; each reference is self-contained.

## References

| File | Use when |
|---|---|
| [`declarative-setup.md`](declarative-setup.md) | Configuring the SDK via declarative YAML: `OTEL_CONFIG_FILE`, `@opentelemetry/sdk-config`, `@opentelemetry/sdk-node`, ESM/CJS import order, 2.x and 3.x migration notes. |

## Sources of Truth

For YAML schema details, fetch the upstream sources listed in the `references/declarative-config/README.md`.
For Node.js-specific facts:

| Fact | Fetch |
|---|---|
| Latest `@opentelemetry/sdk-config` (named `@opentelemetry/configuration` through 0.301.x) | `npm view @opentelemetry/sdk-config version` |
| Latest `@opentelemetry/sdk-node` | `npm view @opentelemetry/sdk-node version` |
| Latest `@opentelemetry/auto-instrumentations-node` | `npm view @opentelemetry/auto-instrumentations-node version` |
| 2.x → 3.x migration (removed packages, Node.js floor) | `Fetch https://raw.githubusercontent.com/open-telemetry/opentelemetry-js/v3.1.1/doc/3.x/migration-guide.md` |
| Node.js getting-started docs | `Fetch https://opentelemetry.io/docs/languages/js/getting-started/nodejs/` |

Tag-pinned READMEs, source, CHANGELOG, and ESM docs: [declarative-setup.md](declarative-setup.md#sources-of-truth).

## Cross-References

- Schema-level facts: `references/declarative-config/README.md` (language-agnostic YAML schema sources).
- SDK version selection across languages: `references/versions/README.md`.
- Semantic conventions lookup: `references/semantic-conventions/README.md`.
