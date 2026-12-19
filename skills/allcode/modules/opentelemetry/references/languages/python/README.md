# OpenTelemetry in Python

Entry point for OpenTelemetry mechanics in Python services. Load a reference below based on
the task; each reference is self-contained.

## References

| File | Use when |
|---|---|
| [`declarative-setup.md`](declarative-setup.md) | Configuring the SDK via declarative YAML (`opentelemetry-configuration` / `opentelemetry.configuration`): `load_config_file`, `configure_sdk`, `file_format`, env substitution, `OTEL_CONFIG_FILE` and programmatic activation. |
| [`api.md`](api.md) | Import paths, global API access, tracer/meter/logger usage, attributes, propagation, the Python logging bridge (`LoggingHandler`). |
| [`instrumentation-libraries.md`](instrumentation-libraries.md) | Zero-code (`opentelemetry-distro`, `opentelemetry-bootstrap`, `opentelemetry-instrument`), the contrib catalog, and manual instrumentation following semconv. |
| [`performance.md`](performance.md) | Tuning sampling, batch span processor, periodic metric reader, views, asyncio context, exporters, graceful shutdown. |
| [`breaking-changes.md`](breaking-changes.md) | Auditing existing code for deprecated/renamed APIs and semconv changes across recent SDK/contrib releases. |

## Sources of Truth

For YAML schema details, fetch the upstream sources listed in the `references/declarative-config/README.md`.
For Python-specific facts:

| Fact | Fetch |
|---|---|
| Latest `opentelemetry-sdk` / `opentelemetry-api` | `Fetch https://pypi.org/pypi/opentelemetry-sdk/json` (`.info.version`) |
| Latest `opentelemetry-configuration` | `Fetch https://pypi.org/pypi/opentelemetry-configuration/json` |
| Latest `opentelemetry-distro` | `Fetch https://pypi.org/pypi/opentelemetry-distro/json` |
| Latest `opentelemetry-instrumentation-<pkg>` (contrib) | `Fetch https://pypi.org/pypi/opentelemetry-instrumentation-<pkg>/json` |
| Latest OTLP exporter | `Fetch https://pypi.org/pypi/opentelemetry-exporter-otlp/json` |
| Declarative config support (released 1.45.2 overview) | `Fetch https://raw.githubusercontent.com/open-telemetry/opentelemetry-python/v1.45.2/opentelemetry-configuration/README.rst` |
| Declarative config vendored schema (released 1.45.2) | `Fetch https://raw.githubusercontent.com/open-telemetry/opentelemetry-python/v1.45.2/opentelemetry-configuration/src/opentelemetry/configuration/schema.json` |
| SDK CHANGELOG through 1.45.2 | `Fetch https://raw.githubusercontent.com/open-telemetry/opentelemetry-python/v1.45.2/CHANGELOG.md` |
| Contrib CHANGELOG through 0.66b2 | `Fetch https://raw.githubusercontent.com/open-telemetry/opentelemetry-python-contrib/v0.66b2/CHANGELOG.md` |
| Python getting-started docs | `Fetch https://opentelemetry.io/docs/languages/python/getting-started/` |

## Cross-References

- Schema-level facts: `references/declarative-config/README.md` (language-agnostic YAML schema sources).
- SDK version selection across languages: `references/versions/README.md`.
- Semantic conventions lookup: `references/semantic-conventions/README.md`.
