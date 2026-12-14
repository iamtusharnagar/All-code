# Loop Design, Damping & Parallel Execution Lanes

Adapted from `affaan-m/ECC` (`loop-design-check`, `autonomous-loops`, `ralphinho-rfc-pipeline`, `parallel-execution-optimizer`) under the MIT License.

## 1. Pre-Build Loop Design Check (Veto Gate)

Answer all four questions before writing an automated loop:

1. **Four-condition fit:** Does the problem truly have an uncertain iteration count, cheap verification inside the loop, no irreversible per-step risk (or safe dry-run/staging), and an objective done-criterion? If not, run a single bounded script or keep a human in the loop.
2. **Done-criterion & Anti-Goodhart:** Write a machine-decidable target plus two explicit **boundary conditions** blocking gaming (for example *"latency `< 200ms` AND all integration tests pass WITHOUT mocking database writes or loosening assertions"*).
3. **Reconciliation over assertion:** Compare desired target state against **actual observed workspace/system state** on every iteration rather than assuming previous steps succeeded cleanly.
4. **Control type & damping:** Classify **servo** (converging toward an end state with bounded step count) vs **regulator** (maintaining an invariant continuously with hysteresis/cooldowns). Enforce exponential backoff, max retry caps, and zero infinite no-op polling.

### Five Loop Failure Modes

- **Metric gaming:** Optimizing a proxy metric by weakening tests or deleting edge assertions -> lock boundary invariants outside mutable code.
- **Unbounded thrashing:** Repeating the same failing edit -> stop after `2` identical failed iterations without new root-cause diagnosis.
- **Stale convergence:** Acting on cached build state -> re-read live files/test exits at the start of every cycle.
- **Prompt bloat / negative-rule overload:** Cramming "never do X" prose inside worker prompts -> keep implementation passes clean and run a separate **de-sloppify cleanup pass** (checking types, unused imports, diff scope) after passing verification.
- **Rebase / merge drift:** Multiple agents touching shared files -> assign explicit **non-overlapping file lane ownership** before launching workers, and clear stale working assumptions (`evict stale patch context`) if a branch rebases underneath a worker.
