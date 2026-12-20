---
name: codebase-design
description: Use when designing or improving module interfaces, deepening shallow modules, deciding seam or adapter placement, exploring alternative module designs, or enforcing TypeScript package boundaries
license: MIT
---

# Codebase Design & Deep Modules

> Adapted for Allcode from [`mattpocock/skills`](https://github.com/mattpocock/skills) (`codebase-design`, `improve-codebase-architecture`, and `setup-ts-deep-modules`, [MIT](../../../../licenses/mattpocock-skills-MIT.txt)).

Design **deep modules**: substantial behavior behind a small interface, placed at a clean seam, testable through that interface. Aim for leverage for callers, locality for maintainers, and testability through public boundaries.

## Vocabulary (Use Consistently)

- **Module:** Any unit with an interface and an implementation (function, class, package, or vertical slice). Avoid drifting to "component", "service", or "unit".
- **Interface:** Everything a caller must know to use the module safely: signatures, invariants, ordering rules, error modes, required config, and performance behavior.
- **Implementation:** The internal code inside a module. Say **adapter** when referring to the concrete slot-filler at a seam, and **implementation** otherwise.
- **Depth:** Leverage at the interface — behavior exercised per unit of interface a caller or test must learn. **Deep** = small interface, rich behavior. **Shallow** = interface nearly as complex as implementation (pass-through wrappers).
- **Seam:** A place where behavior can vary without editing callers; the location where a module's interface sits. Say **seam** or **interface** rather than "boundary" (reserved for DDD bounded contexts).
- **Adapter:** A concrete implementation satisfying an interface at a seam.
- **Leverage:** Capability gained per unit of interface learned (one module pays back across many call sites and tests).
- **Locality:** Concentration of change, bugs, knowledge, and verification in one module rather than scattering across callers.

## Core Design Principles

- **Depth belongs to the interface:** A deep module may compose small internal helpers behind an **internal seam**; keep internal seams private instead of leaking them into the public interface just for tests.
- **The deletion test:** Imagine deleting the module. If complexity disappears, it was a shallow pass-through wrapper; if complexity explodes across callers, the module earns its keep.
- **The interface is the test surface:** Callers and tests cross the same external seam. Needing to reach past the interface to test signals the module shape is wrong.
- **One adapter = hypothetical seam; two = real seam:** Do not introduce a port/adapter abstraction unless at least two implementations genuinely vary (for example production + test fake, or two transports).
- **Accept dependencies & return results:** Inject external dependencies instead of constructing them inside business logic, and prefer returning computed values over mutating arguments in place.
- **Keep heuristics outside correctness rules:** When code uses a speed, search, ordering, or scheduling heuristic (caches, index guesses, planners, or model suggestions), keep it outside core invariants. Pass each guess through one narrow validator gate before using it, and fall back to a simple, slower known-good path when validation fails (never silently accepting bad output or hiding broken invariants).

## Dependency Categories & Deepening Strategy

Classify a candidate module's dependencies before merging shallow wrappers:

| Category | Test & Seam Strategy |
|---|---|
| **1. In-process** (pure logic, in-memory state, no I/O) | Always deepenable. Merge shallow helpers and test directly through the new interface. No adapter needed. |
| **2. Local-substitutable** (Postgres via PGLite, in-memory FS) | Deepenable when a local stand-in exists. Keep the seam internal and run tests against the stand-in. |
| **3. Remote but owned** (your own microservices/APIs) | Define a **port** at the seam: business logic stays inside one deep module; HTTP/RPC adapter runs in production and an in-memory adapter runs in tests. |
| **4. True external** (Stripe, Twilio, third-party SaaS) | Inject a narrow port/SDK adapter at the external seam; mock only that external port in tests. |

**Replace, don't layer tests:** Once tests exercise the deepened module's public interface, delete obsolete unit tests on collapsed shallow helpers. Tests should assert observable behavior and survive internal refactors.

## Workflows (Load on Demand)

- **Survey a codebase for deepening candidates & render an HTML before/after report:** Read [references/deepening-survey.md](references/deepening-survey.md) and [references/html-report.md](references/html-report.md).
- **Explore 3+ radically different interface designs in parallel ("Design It Twice"):** Read [references/design-it-twice.md](references/design-it-twice.md).
- **Enforce TypeScript deep-module package entry points with `dependency-cruiser`:** Read [references/ts-deep-modules.md](references/ts-deep-modules.md) (uses [scripts/dependency-cruiser.config.cjs](scripts/dependency-cruiser.config.cjs)).
- **Inherit legacy style without churn or author `.tours/*.tour` code walkthroughs:** Read [references/legacy-style-and-tours.md](references/legacy-style-and-tours.md).
- **Design public APIs, consistent error envelopes, Hyrum's Law / One-Version rules, or atomic idempotency keys:** Read [references/api-idempotency-and-contracts.md](references/api-idempotency-and-contracts.md).
