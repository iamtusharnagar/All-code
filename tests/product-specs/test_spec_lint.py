import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[2] / "skills/allcode/modules/product-specs/scripts/spec_lint.py"


def run_lint(*args: str, cwd: Path | None = None) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [sys.executable, str(SCRIPT), *args],
        encoding="utf-8",
        capture_output=True,
        check=False,
        cwd=cwd,
    )


class SpecLintTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)

    def tearDown(self):
        self.tmp.cleanup()

    def write_md(self, rel: str, text: str) -> Path:
        p = self.root / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(text, encoding="utf-8")
        return p

    def test_valid_ears_and_ste100_spec_passes_clean(self):
        spec = self.write_md(
            "epic-checkout.md",
            """---
type: epic
title: "Checkout flow"
refined: true
---

# Checkout flow

## Description

This epic enables shoppers to submit orders and track payment results.

## Invariants

- INV-1 — **Atomic capture:** The payment service shall capture payment once per order.
- INV-2 — **Missing stock:** IF inventory lacks requested units, THEN the checkout service shall reject submission.

## Requirements

- REQ-01 — **Cart pricing:** WHEN a shopper updates quantities, the pricing service shall calculate the subtotal.
- REQ-02 — **Pending guard:** WHILE payment authorization runs, the checkout form shall disable duplicate clicks.
- REQ-03 — **Coupon support:** WHERE discount codes are enabled, the pricing service shall validate the submitted code.
- REQ-04 (OKR-1) — **Combined check:** WHILE a cart holds items, WHEN checkout finishes, the telemetry service shall emit `checkout_done`.
- **E01-REQ-05 — Prefixed epic ID:** WHEN a shopper requests a receipt, the mailer service shall send the invoice PDF.

## References

- doc — docs/fast-robust-notes.md, seamlessly ignored in References
""",
        )
        res = run_lint("--fail-on-findings", str(spec))
        self.assertEqual(res.returncode, 0, res.stdout + res.stderr)
        data = json.loads(res.stdout)
        self.assertEqual(data["files_checked"], 1)
        self.assertEqual(data["summary"]["total"], 0)

    def test_flags_missing_ears_patterns_and_multiple_shall(self):
        spec = self.write_md(
            "bad-ears.md",
            """---
type: story
title: "Bad EARS"
---

## Requirements

- REQ-01: Shoppers can add items to the cart.
- REQ-02: IF the token expires, the auth service rejects the request.
- REQ-03: IF the token expires, the auth service shall return HTTP 401.
- REQ-04: WHEN checkout runs, the order service shall save the order and shall email the receipt.
""",
        )
        res = run_lint("--fail-on-findings", str(spec))
        self.assertEqual(res.returncode, 1)
        data = json.loads(res.stdout)
        rules_by_line = {(f["line"], f["rule"]) for f in data["findings"]}
        self.assertIn((8, "ears-missing-pattern"), rules_by_line)
        self.assertIn((9, "ears-missing-pattern"), rules_by_line)
        self.assertIn((10, "ears-missing-pattern"), rules_by_line)
        self.assertIn((11, "ears-multiple-shall"), rules_by_line)

    def test_flags_vague_qualifiers_passive_shall_and_oversized_clauses(self):
        spec = self.write_md(
            "bad-ste.md",
            """---
type: epic
title: "Bad STE"
---

## Description

This service runs seamlessly and handles errors gracefully for a user-friendly experience, etc.

## Requirements

- REQ-01: The order record shall be updated when payment finishes.
- REQ-02: The checkout flow shall stay fast and robust under load.
- REQ-03: WHEN a user clicks pay, the browser shall send the cart payload and wait for confirmation from billing before showing a long detailed confirmation banner with timestamps and order numbers.
- REQ-04: WHILE checkout submission runs, the submit button shall be disabled.
""",
        )
        res = run_lint(str(spec))
        self.assertEqual(res.returncode, 0)
        data = json.loads(res.stdout)
        rules_by_line = {(f["line"], f["rule"]) for f in data["findings"]}
        self.assertIn((8, "ste-vague-qualifier"), rules_by_line)
        self.assertIn((12, "ste-passive-shall"), rules_by_line)
        self.assertIn((13, "ste-vague-qualifier"), rules_by_line)
        self.assertIn((14, "ste-sentence-length"), rules_by_line)
        self.assertNotIn((15, "ste-passive-shall"), rules_by_line)

        strict_len = json.loads(run_lint("--max-words", "8", str(spec)).stdout)
        self.assertTrue(any(f["line"] == 12 and f["rule"] == "ste-sentence-length" for f in strict_len["findings"]))

    def test_excludes_frontmatter_comments_fences_backticks_and_closed_tickets(self):
        ignored_regions = self.write_md(
            "regions.md",
            """---
type: story
title: "Seamlessly fast robust frontmatter"
status: draft
---

<!-- seamlessly robust passive shall be updated inside comment
- REQ-99: Not an EARS clause inside comment
-->

## Description

Use `spec_lint.py` to catch `seamlessly` and `shall be updated` without triggering on inline code.

```markdown
- REQ-98: Missing shall inside code fence, seamlessly fast!
```

## Requirements

- REQ-01: WHEN `spec_lint.py` checks `Requirements`, `spec_lint.py` shall ignore `shall` inside backticks.
""",
        )
        done_ticket = self.write_md(
            "tickets/story-done.md",
            """---
id: 1
type: story
status: done
---

## Requirements

This legacy done story runs seamlessly without EARS and shall be updated freely.
""",
        )
        dropped_ticket = self.write_md(
            "tickets/story-dropped.md",
            """---
id: 2
type: story
status: dropped
---

## Requirements

Dropped legacy text with zero EARS clauses.
""",
        )
        self.write_md("tickets/.memlog.md", "- (note) seamlessly old\n")
        self.write_md("tickets/story-done-plan.md", "---\nticket: 1\nstatus: done\n---\nrobust plan\n")

        res = run_lint("--fail-on-findings", str(self.root))
        self.assertEqual(res.returncode, 0, res.stdout + res.stderr)
        data = json.loads(res.stdout)
        self.assertEqual(data["files_checked"], 1)
        self.assertEqual(
            sorted(data["files_skipped"]),
            sorted([done_ticket.as_posix(), dropped_ticket.as_posix()]),
        )
        self.assertEqual(data["summary"]["total"], 0)
        self.assertTrue(ignored_regions.exists())

    def test_tables_links_comments_narrative_skip_and_bug_ac(self):
        bold_and_complex = self.write_md(
            "bold-complex.md",
            """---
type: epic
title: "Bold and complex"
---

<!-- example comment with fence:
```
-->

## Description

See [checkout flow](docs/fast-checkout.md) with fail-fast guardrails.

## Invariants

- **INV-1 — Tenant isolation:** IF a request lacks a tenant, the gateway shall reject it.

## Requirements

- **REQ-01: Cart pricing:** WHEN checkout runs, the pricing service shall compute tax.
- REQ-02 — **Complex guard:** WHILE active, IF a token is expired, the auth service shall return 401.
- REQ-03 — **Valid complex:** WHILE active, IF a token is expired, THEN the auth service shall return 401.
- REQ-04: WHEN `spec_lint.py` scans `context:` metadata, `spec_lint.py` shall preserve `status: ok`.
""",
        )
        srs = self.write_md(
            "srs-table.md",
            """---
template: srs
title: "SRS"
---

## Functional requirements

| ID | Requirement | Source | Verification |
| --- | --- | --- | --- |
| SRS-01 | Data shall be updated fast and seamlessly. | BR-1 | Test |
| SRS-02 | The service validates records quickly. | BR-2 | Test |
| SRS-03 | WHEN a save runs, the ledger service shall record the checksum. | BR-3 | Test |
""",
        )
        prfaq = self.write_md(
            "prfaq-launch/prfaq-launch.md",
            """---
template: prfaq
title: "Launch PRFAQ"
---

# Press Release

Customers get a fast, user-friendly experience that launches seamlessly.
""",
        )
        bug_doc = self.write_md(
            "bug-bad.md",
            """---
id: 1
type: bug
title: "Bug AC EARS"
---

## Acceptance Criteria

- BUG-01: WHEN billing runs, billing shall round cents to two decimals.
- BUG-02: Regression test fails before the fix and passes after.
""",
        )

        bold_res = json.loads(run_lint(str(bold_and_complex)).stdout)
        bold_rules = {(f["line"], f["rule"]) for f in bold_res["findings"]}
        self.assertIn((16, "ears-missing-pattern"), bold_rules)
        self.assertIn((21, "ears-missing-pattern"), bold_rules)
        self.assertFalse(any(f["line"] == 12 and f["rule"] == "ste-vague-qualifier" for f in bold_res["findings"]))
        self.assertFalse(any(f["line"] == 22 for f in bold_res["findings"]))

        srs_res = json.loads(run_lint(str(srs)).stdout)
        srs_rules = {(f["line"], f["rule"]) for f in srs_res["findings"]}
        self.assertIn((10, "ste-passive-shall"), srs_rules)
        self.assertIn((10, "ste-vague-qualifier"), srs_rules)
        self.assertIn((11, "ears-missing-pattern"), srs_rules)
        self.assertFalse(any(f["line"] == 12 for f in srs_res["findings"]))

        dir_res = json.loads(run_lint(str(prfaq.parent)).stdout)
        self.assertEqual(dir_res["files_checked"], 0)
        self.assertEqual(dir_res["files_skipped"], [prfaq.as_posix()])

        bug_res = json.loads(run_lint(str(bug_doc)).stdout)
        bug_rules = {(f["line"], f["rule"]) for f in bug_res["findings"]}
        self.assertIn((10, "ears-missing-pattern"), bug_rules)
        self.assertFalse(any(f["line"] == 9 for f in bug_res["findings"]))

    def test_sibling_plan_fallback_and_malformed_frontmatter_errors(self):
        renamed = self.write_md(
            "epic-a/tickets/story-renamed-slug.md",
            """---
id: 4
type: story
title: "Renamed closed story"
---

## Requirements

- Legacy text without EARS modal verb.
""",
        )
        self.write_md("epic-a/tickets/story-4-plan.md", "---\nticket: 4\nstatus: done\n---\n")
        renamed_res = json.loads(run_lint("--fail-on-findings", str(renamed)).stdout)
        self.assertEqual(renamed_res["files_checked"], 0)
        self.assertEqual(renamed_res["files_skipped"], [renamed.as_posix()])

        unterminated = self.write_md("bad-fm.md", "---\ntitle: Unterminated\n\n## Description\nHello\n")
        bad_res = run_lint(str(unterminated))
        self.assertEqual(bad_res.returncode, 1)

        broken_story = self.write_md(
            "epic-b/tickets/story-broken-plan.md",
            '---\nid: 7\ntype: story\ntitle: "Broken plan"\n---\n\n## Requirements\n\n- REQ-01: App shall log errors.\n',
        )
        self.write_md("epic-b/tickets/story-broken-plan-plan.md", "---\nticket: [unclosed\nstatus: done\n---\n")
        broken_res = run_lint(str(broken_story))
        self.assertEqual(broken_res.returncode, 1)
        self.assertIn("story-broken-plan-plan.md", json.loads(broken_res.stderr)["error"])


if __name__ == "__main__":
    unittest.main()
