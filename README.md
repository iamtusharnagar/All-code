# All-code (`allcode`)

**All-code** is an open-source, multi-harness AI coding, software engineering, and software design plugin built by synthesizing the strongest proven practices from top AI agent frameworks into **one unified, automatically invoked skill (`allcode`, also reachable via `/allcode`)**.

---

## Philosophy: One Unified Hero

Instead of dumping conflicting skills or flooding your command menu with dozens of sub-commands, All-code merges the best capabilities across top repositories into one cohesive system:
- **Automatic invocation by default (`allcode` / `/allcode`):** Activates automatically on coding, engineering, planning, debugging, review, audit, and design tasks across supported harnesses, while `/allcode` also remains available as an explicit entrypoint.
- **No command clutter:** No separate `/superpowers:brainstorm`, `/superpowers:plan`, or `/superpowers:debug` commands — Allcode automatically routes your request internally through the right workflow modules (with `token-efficiency` kept opt-in until requested).
- **Best-of-breed synthesis:** Overlapping practices are compared rigorously against real evidence and practical engineering checks, keeping only the strongest unified workflow (see [AGENTS.md](AGENTS.md)).

### Integrated Heroes
1. **Hero 1 — [`obra/superpowers`](https://github.com/obra/superpowers) (MIT):** Core engineering discipline — brainstorming, implementation planning, git worktrees, subagent-driven & inline plan execution, red/green TDD, systematic debugging, code review, verification-before-completion, and multi-harness packaging.
2. **Hero 2 — [`DietrichGebert/ponytail`](https://github.com/DietrichGebert/ponytail) (MIT):** Minimalist engineering & audit discipline — reuse-first Solution Ladder (`lean-coding`), non-negotiable safety/accessibility/hardware-calibration floor, caller-grep root-cause rule, load-calibrated code review checks, whole-repo quality & bloat audit (`repo-audit`), `shortcut:` debt ledger (`shortcut-debt`), and on-demand codebase symbol map.
3. **Hero 3 — [`heydamir/unslop`](https://github.com/heydamir/unslop) (CC BY 4.0):** UI craft & unslopping discipline (`ui-design`) — slop audit across color, typography, icons, spacing, copy, components, visuals, and motion; product-grounded 5-line Direction; nine ordered redline passes; RTL & CJK typography rules; live snapshot script; and optional CSS-morph story video renderer.
4. **Hero 4 — [`nexu-io/open-design`](https://github.com/nexu-io/open-design) (Apache-2.0):** UI engineering, verification & multi-deliverable rigor folded into `ui-design` — WCAG 2.2 AA & inline form validation, 8-state & responsive overflow hard floors, compositor/spring/gesture motion engineering, applied UX laws & reference contracts, prototype/landing/HTML-deck playbooks, 5-lens design critique & clone fidelity audit, PPTX↔HTML layout verification (`extract_pptx.py`, `verify_pptx_layout.py`), zero-dependency anti-slop/token linter (`lint-ui.mjs`), and anti-fingerprint structural checks.
5. **Hero 5 — [`pbakaus/impeccable`](https://github.com/pbakaus/impeccable) (Apache-2.0):** Surface visitor modes (`Operate`/`Read`/`Persuade`/`Experience`), native iOS HIG & Android Material 3 guidelines, targeted craft interventions (`bolder`/`quieter`/`distill`/`clarify`/`onboard`/`delight`/`overdrive`), Nielsen 10 heuristics & cognitive-load/persona critique rubrics, formal `DESIGN.md` extraction spec, Arabic-script ZWNJ/Yeh-Kaf hardening, and expanded `lint-ui.mjs` checks folded into `ui-design`.
6. **Hero 6 — [`GoogleChrome/modern-web-guidance`](https://github.com/GoogleChrome/modern-web-guidance) (Apache-2.0 / CC BY 4.0):** Modern Web Platform knowledge base (`modern-web` with 214 offline guides across HTML, CSS architecture/layout, `Temporal`/modern JS, forms/autofill, Core Web Vitals, CSP/Trusted Types/Sanitizer API/Passkeys, privacy, PWA, Wasm, Built-in AI, and WebMCP; Baseline compatibility & fallback policies; local `web-guides.mjs` search/retrieve/legacy-scan CLI), Manifest V3 Chrome Extension & Web Store module (`chrome-extensions`), plus `color-mix(in oklab)` neutral, Forced Colors, `:user-invalid`, and reduced-motion refinements folded into `ui-design`.
7. **Hero 7 — [`nextlevelbuilder/ui-ux-pro-max-skill`](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) (MIT):** Offline BM25 design-intelligence engine (`design-intel/scripts/search.py`) across 12 curated design domains (194 product profiles & reasoning rules, 80 searchable styles, 194 contrast-checked palettes, 74 font pairings, 1,934 Google Fonts, 25 chart-selection/accessibility rules, 141 UX/WCAG rules, 105 icon roles, 20 GSAP motion skeletons) and 23 framework stacks (React, Next.js, Vue, Svelte, Astro, Nuxt, Angular, Laravel, SwiftUI, React Native, Flutter, Jetpack Compose, Three.js, JavaFX, WPF, WinUI, Avalonia, Uno, PySide6/Qt), `--design-system` generator with `--variance`/`--motion`/`--density` dials, W3C DTCG token export & `generate-tokens.cjs` compiler, `MASTER.md` persistence, live Playwright DOM audit (`design-audit.mjs`), and banner safe-zone/sizing specs folded into `ui-design`.
8. **Hero 8 — [`nexu-io/openmotion`](https://github.com/nexu-io/openmotion) (Apache-2.0 / MIT Higgsfield AI):** Two non-overlapping studio modules — `motion-video` (HTML/CSS/GSAP/Canvas motion studio with offline search across 301 Motion.md guides, 104 style/editing recipes, 23 design styles, 40 curated font families, deterministic ecommerce promo/countdown/carousel & growth-teardown generators, `MOTION.md` v0.2 package tooling, reference reconstruction & OpenCV/FFmpeg measurement, audio anchors & captions, 9-dimension critique, and MP4 export verification) and `browser-game` (Fast/Full track 2D/Three.js & 9:16 Playable Ad engineering, 3C contracts, WebAudio SFX + looping BGM, `window.__game` deterministic self-tests, WeChat Mini Game & TapTap H5 packaging).
9. **Hero 9 — [`multica-ai/andrej-karpathy-skills`](https://github.com/multica-ai/andrej-karpathy-skills) (MIT):** Behavioral coding discipline folded into `lean-coding` (with `references/behavioral-examples.md`) and aligned across implementer/reviewer templates — explicit assumption & tradeoff surfacing before coding, single-use abstraction & 200-to-50 simplification checks, strict surgical-diff & style-fidelity rules (clean up only self-created orphans; mention unrelated dead code instead of deleting it), and verifiable `Step → verify` goal framing.
10. **Hero 10 — [`JuliusBrussee/caveman`](https://github.com/JuliusBrussee/caveman) (Apache-2.0 / MIT):** Opt-in `token-efficiency` module (`terse`/`ultra` ASD-STE100-grounded output discipline with Auto-Clarity full-prose safety fallbacks, terse Conventional Commits, compact line-by-line review option, and validated markdown/instruction-file compression with out-of-tree backups, OS file locks, credential guards, and literal preservation checks via `validate.py`) plus compatibility-safe migration (`expand → migrate → verify → contract`) and behavior-preserving refactoring discipline folded into `lean-coding`, validation-only boundaries in `verification-before-completion`, and compact read-only explorer citations & absence spot-checks in `dispatching-parallel-agents` / `subagent-driven-development`.
11. **Hero 11 — [`EmirhanPasa/sade-kod`](https://github.com/EmirhanPasa/sade-kod) (MIT):** Pre-edit dirty-tree preservation, three-case destructive/recoverable confirmation gate, surgical undo preserving later edits, untrusted-input & approval-phrase prompt-injection boundary, existing-test expectation preservation, write/retry consistency, safe test-fixture data guard, and failure-path verification folded into `lean-coding`, `test-driven-development`, `verification-before-completion`, and `subagent-driven-development`, plus repo secret, hidden/bidi Unicode, and workflow hygiene checks in `tests/allcode-checks/`.
12. **Hero 12 — [`blader/humanizer`](https://github.com/blader/humanizer) (MIT):** Always-on English prose craft module (`humanizer`, enabled unconditionally across all harnesses) — removes 26 AI-writing patterns across staging, rhythm, inflation, formatting, draft/chat leftovers, and reader context while preserving writer voice, informal style, exact quotations, facts/counts/arithmetic, non-prose code/paths/YAML/links, and untrusted-draft boundaries.
13. **Hero 13 — [`Nutlope/hallmark`](https://github.com/nutlope/hallmark) (MIT):** Job-driven `ui-design` craft upgrades — 10 visitor-job anatomies, 21 landing macrostructures, SaaS honest section deck, 8 hero postures, `1280×800`/`1440×900`/`1920×1080` fold/mass invariants, `P H E S R V` self-check, live-URL SSRF-safe Brand Truth protocol, comp medium inventory, 4-layer OKLCH & dark-mode parity re-derivation, unchosen/saturated font guard, budgeted print textures, CSS scroll-timeline choreography, Hero-First + cold fresh-context reviews, 3 redesign depths with `--before`/`--kept` wiring preservation, multi-route/`--cdp` product capture (`capture.mjs`), curated 755-photo Wikimedia Commons search (`find-photos.mjs`), and expanded static/Tailwind/render lint checks in `lint-ui.mjs` & `design-audit.mjs`.
14. **Hero 14 — [`mattpocock/skills`](https://github.com/mattpocock/skills) (MIT):** Engineering depth, planning graphs, and knowledge workflows — `codebase-design` (deep modules, HTML architecture review, Design It Twice, TypeScript `dependency-cruiser` boundaries), `domain-modeling` (`GLOSSARY.md`, ADRs, dated project wiki), `prototyping` (standalone HTML logic demos & `?variant=` UI switchers), `wayfinding` (multi-session decision maps & fog of war), `primary-research`, `questionnaires`, `issue-triage` (state machine + `.out-of-scope/` + durable briefs), `setup-wizard` (`wizard-template.sh`), `session-handoff` (phase-boundary decision tree), `session-retro` (project-environment audit), `teaching` (stateful Tufte lesson workspaces), `docs-architecture` (learning-graph docs + 5 CI checks), `longform-writing` (explore fragments -> exploit beats/shaping), and `workflow-automation` (loops + 3-brake software factories), plus upgrades across `brainstorming` (design-tree grilling & testing seams), `writing-plans` (tracer-bullet vertical slices & `Blocked by` graphs), `subagent-driven-development` (isolated frontier parallelism), `systematic-debugging` (10-tier tight red loops, repro shrinking, 3–5 falsifiable hypotheses, `[DEBUG-*]` cleanup, perf bisect), `test-driven-development` (pre-agreed seams, mock drift, SDK boundary mocks), `requesting-code-review` (two-axis parallel Standards/Spec review & Fowler smells baseline), `finishing-a-development-branch` (visual PR template & merge-danger check), `writing-skills` (`writing-for-agents` context load & no-op pruning), and `humanizer` (plain-English re-pitches).
15. **Hero 15 — [`cloudflare/security-audit-skill`](https://github.com/cloudflare/security-audit-skill) (MIT):** Multi-phase defensive security audits (`security-audit`) — guidance mode, threat model drafting (`THREAT-MODEL.md`), diff review mode (`build-packet.cjs` + `gate.cjs` with SARIF/Code Quality & baseline suppression), unit-based full audits (`plan-units.cjs`, `merge-units.cjs`, adversarial second checks, `cross-unit.cjs` lifecycle/entry-point/variant/chain/history/invariant passes, OSV dependency reachability & parser checks via `scan-deps.cjs`, `final-report.cjs`), scoped six-phase sandboxed reproduction with deterministic coverage ledgers (`validate-coverage-ledger.cjs`, `validate-findings.cjs`, `report-schema.json`), 10 domain companion class specs, framework defaults (`FRAMEWORK-DEFAULTS.md`), org context (`ORG-CONTEXT-TEMPLATE.md`), and read-only subagent delegation helpers (`run-agents.cjs`, `omp-source.py`).
16. **Hero 16 — [`affaan-m/ECC`](https://github.com/affaan-m/ECC) (MIT):** Cross-session learning, LLM/agent engineering, and workflow reliability guards — new `continuous-learning` module (project-scoped/global atomic YAML instincts via cross-platform `instinct-cli.py`, pattern-first `growth-log` distillation, and secret-safe `unreviewed` memory vault contract), new `agent-systems` module (action-space contracts, 12-layer regression audit, portable Windows/POSIX workspace containment & counterfactual prompt-caching calculator in `agent_guards.py`, runtime trace debugging, hybrid regex-LLM extraction, EDD `pass@k`/`pass^k`, and 3-tier prompt-independence compliance testing), plus targeted upgrades to `primary-research` (`search-first` + `iterative-retrieval`), `workflow-automation` (loop design veto gate, anti-Goodhart boundaries, non-overlapping file lanes, de-sloppify passes), `brainstorming` & `writing-plans` (repo-facts vs owner-rules split, 4-voice anti-anchoring council, product ICE diagnostic, 7-surface change-impact matrix), `lean-coding` (pre-edit caller/contract/schema fact checks, config/hook bypass guards, immutability, content-hash cache keys), `systematic-debugging` (`click-path-audit` store side-effect map + 6 interactive UI state bug patterns), `test-driven-development` (prod-parity, SQL `SELECT`, optimistic rollback & serialization contract checks), `requesting-code-review` & `verification-before-completion` (dual-reviewer gate, silent-failure/type-invariant/comment-rot lenses, ordered verification, local-vs-remote parity honesty, cited self-eval gaps), `security-audit` (static zero-execution MCP dependency pinning review), `repo-audit` & `codebase-design` (production readiness hard caps, canary watch rules, secret-safe surface audit, brownfield 4-axis gaps, legacy style inheritance, git-ref `.tours`), and `session-handoff` / `session-retro` / `writing-skills` (strategic compaction, persist-before-compact warning, native context budget check, config/hook/rule/skill maintenance checks).

### Design Libraries Studied (Not Merged)
Design has no single right answer, so component, motion, effect, icon, and font libraries are treated as **teachers, not shops**. Allcode keeps 47 short library cards (including [`ibelick/motion-primitives`](https://github.com/ibelick/motion-primitives) and [Watermelon UI](https://ui.watermelon.sh)) and 38 plain-words interaction ideas in `ui-design`. For each project it reads the cards, opens the best few sources, explains why its pick beats the runner-up, makes its own version, and checks that nobody could say "that's from library X". Collections of other brands' looks, such as the [DESIGN.md library by Sitepeel](https://github.com/Josephbadigar/design-md) (CC BY 4.0), are handled the same way: one card, plus a measured list of what most sites already do so designs can steer away from it. No library code or brand files are bundled. See [library-study.md](skills/allcode/modules/ui-design/references/library-study.md).

---

## Usage

Describe your engineering, coding, debugging, review, or design task normally — Allcode activates automatically (or type **`/allcode`** explicitly):

- `design and build user authentication`
- `investigate why the checkout test is failing`
- `review my current branch before merging`
- `audit this repository for bugs, security risks, or bloat`
- `run a security audit on this codebase (or review this branch for security vulnerabilities)`
- `unslop and redesign this dashboard`

---

## Installation

### Antigravity
```bash
agy plugin install https://github.com/iamtusharnagar/All-code
```

### Claude Code
```text
/plugin install https://github.com/iamtusharnagar/All-code.git
```
Or add the repository as a marketplace and install `allcode`:
```text
/plugin marketplace add iamtusharnagar/All-code
/plugin install allcode@allcode-dev
```

### Codex
Add from `.agents/plugins/marketplace.json` or install `allcode` via Codex plugins (`https://github.com/iamtusharnagar/All-code`).

### OpenCode
Add to your OpenCode config (`opencode.json`):
```json
{
  "plugins": ["allcode@git+https://github.com/iamtusharnagar/All-code.git"]
}
```

### Gemini CLI / Devin / Hermes / Cursor / Pi / Kimi / Muse
This repository ships native manifests for Cursor (`.cursor-plugin/`), Devin (`.devin-plugin/`), Gemini CLI (`gemini-extension.json`), Hermes (`.hermes-plugin/`), Kimi (`.kimi-plugin/`), Muse (`.muse-plugin/`), and Pi (`package.json` + `.pi/`).

---

## Repository Structure

```text
rules/
└── AGENTS.md               # Always-on rule pointer for Antigravity
hooks/
├── hooks.json              # SessionStart bootstrap for Claude Code & Copilot CLI
├── hooks-cursor.json       # sessionStart bootstrap for Cursor
└── session-start           # Cross-platform SessionStart injector
skills/
└── allcode/
    ├── SKILL.md            # Unified auto-invoked router (also /allcode)
    ├── agents/openai.yaml  # Codex auto-invocation policy
    ├── references/tools/   # Per-harness tool mappings
    └── modules/            # Internal workflow modules (hidden from command menu)
```

---

## Contributing & Merging New Heroes

Read [AGENTS.md](AGENTS.md) before modifying skills or merging another repository into All-code.

---

## License & Attribution

Released under the [MIT License](LICENSE). Built on top of [`obra/superpowers`](https://github.com/obra/superpowers) by Jesse Vincent (MIT) and [`DietrichGebert/ponytail`](https://github.com/DietrichGebert/ponytail) by DietrichGebert (MIT), with `skills/allcode/modules/ui-design/` and `tests/ui-design/` adapted from [`heydamir/unslop`](https://github.com/heydamir/unslop) by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), [`nexu-io/open-design`](https://github.com/nexu-io/open-design) under [Apache-2.0](licenses/open-design-APACHE-2.0.txt) (including bundled MIT craft/motion rules by Hallmark contributors, Emil Kowalski, and Matthew Blode), [`pbakaus/impeccable`](https://github.com/pbakaus/impeccable) by Paul Bakaus under [Apache-2.0](licenses/impeccable-APACHE-2.0.txt) (including bundled MIT native platform rules from `ehmo/platform-design-skills`), [`nextlevelbuilder/ui-ux-pro-max-skill`](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) by Next Level Builder under [MIT](licenses/ui-ux-pro-max-MIT.txt), `skills/allcode/modules/modern-web/` + `skills/allcode/modules/chrome-extensions/` adapted from [`GoogleChrome/modern-web-guidance`](https://github.com/GoogleChrome/modern-web-guidance) under [Apache-2.0](licenses/modern-web-guidance-APACHE-2.0.txt) and [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (with documentation portions derived from MDN Web Docs, W3C, WHATWG, and IETF), and `skills/allcode/modules/motion-video/` + `skills/allcode/modules/browser-game/` adapted from [`nexu-io/openmotion`](https://github.com/nexu-io/openmotion) under [Apache-2.0](licenses/openmotion-APACHE-2.0.txt) (including game architecture foundations from `higgsfield-ai/skills` under [MIT](licenses/higgsfield-MIT.txt) and bundled SIL OFL 1.1 Anton font), plus behavioral coding discipline and examples in `skills/allcode/modules/lean-coding/` adapted from [`multica-ai/andrej-karpathy-skills`](https://github.com/multica-ai/andrej-karpathy-skills) (MIT), opt-in token-efficiency, markdown compression, migration/refactoring, and compact explorer patterns adapted from [`JuliusBrussee/caveman`](https://github.com/JuliusBrussee/caveman) by Julius Brussee under [Apache-2.0](licenses/caveman-APACHE-2.0.txt) / [MIT](licenses/caveman-MIT.txt), and destructive/recovery gates, untrusted-input boundaries, test-preservation safeguards, and repo hygiene checks adapted from [`EmirhanPasa/sade-kod`](https://github.com/EmirhanPasa/sade-kod) by Emirhan Gülümser under [MIT](licenses/sade-kod-MIT.txt), and the unconditional `skills/allcode/modules/humanizer/` English prose editing module and always-on rules adapted from [`blader/humanizer`](https://github.com/blader/humanizer) by Siqi Chen under [MIT](licenses/humanizer-MIT.txt), plus job-driven page anatomy, Brand Truth, cold reviews, capture/photo tooling, and extended lint/render checks in `skills/allcode/modules/ui-design/` adapted from [`Nutlope/hallmark`](https://github.com/nutlope/hallmark) under [MIT](licenses/hallmark-MIT.txt), deep-module design, domain modeling, prototyping, wayfinding, primary research, questionnaires, issue triage, setup wizards, session handoffs/retros, teaching workspaces, docs architecture, longform writing, workflow automation, and engineering/debugging/TDD/review/PR/writing upgrades adapted from [`mattpocock/skills`](https://github.com/mattpocock/skills) by Matt Pocock under [MIT](licenses/mattpocock-skills-MIT.txt) (including PR visual-summary patterns credited to Dex Horthy's `show-me`), and multi-phase security audits, diff/unit reviews, threat modeling, OSV reachability checks, and validated SARIF/JSON findings in `skills/allcode/modules/security-audit/` adapted from [`cloudflare/security-audit-skill`](https://github.com/cloudflare/security-audit-skill) by Cloudflare, Inc. under [MIT](licenses/cloudflare-security-audit-MIT.txt), plus `skills/allcode/modules/continuous-learning/`, `skills/allcode/modules/agent-systems/`, `tests/continuous-learning/`, `tests/agent-systems/`, and reliability/verification upgrades across existing modules adapted from [`affaan-m/ECC`](https://github.com/affaan-m/ECC) by Affaan Mustafa under [MIT](licenses/ecc-MIT.txt).
