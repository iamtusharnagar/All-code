# Post-Build E2E & Integration Coverage

Use this five-phase flow after feature implementation or integration changes when end-to-end (browser, CLI, or API) confidence is needed beyond unit tests.

## Five Phases

1. **Enumerate & confirm scenarios first.** Derive concrete user and API journeys from `<frozen-after-approval>` requirements, the **I/O & Edge-Case Matrix**, and error paths (happy path, auth/permission boundary, validation failure, empty/retry state). Confirm scope with the user or ticket before generating a large suite.
2. **Learn the project harness & verify a clean baseline.** Inspect existing test runners, helpers, auth fixtures, test databases, and CI scripts. Run one existing E2E or integration test untouched to verify environment health before adding files. If the runner itself is broken, fix or report the baseline first.
3. **Write isolated, condition-based tests.**
   - Give every test its own unique test data/state (factory/seed/cleanup) so parallel or repeated runs never collide.
   - Wait on explicit UI text, network responses, or DOM/process state transitions—never use blind `sleep()` delays.
   - Match project selector/API idioms (accessible roles/labels over brittle CSS paths; real test endpoints over mocked HTTP).
4. **Prove zero flakiness without retries.** Run every new test **at least twice in a row** (`retries: 0` or retry flags disabled locally) before counting it as passing. A test that only passes on retry hides a race.
5. **Never hide product bugs to make a test pass.** If an E2E test exposes a failure in application code, stop editing the test suite, report the concrete failure (or fix product code separately through systematic debugging + TDD), and re-verify cleanly.

For exploratory persona-based testing across iOS Simulators, Android emulators, and mobile web viewports (complementary to, never replacing, deterministic E2E suites), see [../../mobile-qa/SKILL.md](../../mobile-qa/SKILL.md).
