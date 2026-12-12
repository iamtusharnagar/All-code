"""Tests for token-efficiency validate.py preservation checks."""

import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
MODULE_DIR = REPO_ROOT / "skills" / "allcode" / "modules" / "token-efficiency"
sys.path.insert(0, str(MODULE_DIR))

from scripts.validate import (  # noqa: E402
    ValidationResult,
    extract_code_blocks,
    extract_inline_codes,
    extract_numbers,
    extract_paths,
    extract_urls,
    spelled_numbers,
    validate,
    validate_inline_codes,
)


class ValidateTests(unittest.TestCase):
    def _validate_pair(self, orig: str, comp: str) -> ValidationResult:
        with tempfile.TemporaryDirectory() as tmp:
            o = Path(tmp) / "orig.md"
            c = Path(tmp) / "comp.md"
            o.write_text(orig, encoding="utf-8")
            c.write_text(comp, encoding="utf-8")
            return validate(o, c)

    def test_urls_paths_and_trailing_punctuation(self):
        self.assertEqual(extract_urls("see `https://x.io/a`."), {"https://x.io/a"})
        self.assertEqual(extract_paths("Read docs/runbook.md. Run ./run.sh!"), {"docs/runbook.md", "./run.sh"})
        res = self._validate_pair(
            "# T\n\nSee https://docs.example.com/v2 and docs/runbook.md for info.\n",
            "# T\n\nSee https://docs.example.com/v2, docs/runbook.md.\n",
        )
        self.assertTrue(res.is_valid, res.errors)

    def test_indented_fences_and_inline_spans(self):
        nested = "# T\n\n* Example:\n    ```markdown\n    x = 1\n    ```\n* Use `alpha` and `beta`.\n"
        self.assertEqual(extract_inline_codes(nested), ["alpha", "beta"])
        res = ValidationResult()
        validate_inline_codes(nested, nested, res)
        self.assertTrue(res.is_valid, res.errors)

        doc = "Write:\n\n    ```\n\nThen `alpha`.\n\n```js\nreal = 1\n```\n"
        self.assertEqual(extract_code_blocks(doc), ["    ```", "```js\nreal = 1\n```"])
        self.assertEqual(extract_inline_codes(doc), ["alpha"])

    def test_numbers_units_versions_and_spelled_numbers(self):
        self.assertEqual(extract_numbers("operate at -20 °C and offset=-0.5"), {"-20", "-0.5"})
        self.assertEqual(extract_numbers("Max wait: 60s, ship v4.0.1"), {"60", "4.0.1"})
        self.assertEqual(extract_numbers("Radix for a11y, utf8, sha256"), set())
        self.assertEqual(extract_numbers("1. first step\n2. retry 3 times\n"), {"3"})
        self.assertTrue({"25", "42", "21"} <= spelled_numbers("twenty-five, forty two, twenty-first"))

        bad = self._validate_pair(
            "# Retry\n\nRetry at most 3 attempts.\n",
            "# Retry\n\nRetry max 5 attempts.\n",
        )
        self.assertFalse(bad.is_valid)
        self.assertTrue(any("5" in e for e in bad.errors))

        good = self._validate_pair(
            "# Retry\n\nWait three seconds and retry at most 3 attempts.\n",
            "# Retry\n\nWait 3s; retry max 3 attempts.\n",
        )
        self.assertTrue(good.is_valid, good.errors)

    def test_heading_rename_rejected(self):
        bad = self._validate_pair("# Configuration Options\n\nText.\n", "# Config\n\nText.\n")
        self.assertFalse(bad.is_valid)

    def test_cli_check_flag_exit_codes(self):
        with tempfile.TemporaryDirectory() as tmp:
            o = Path(tmp) / "orig.md"
            c_ok = Path(tmp) / "ok.md"
            c_bad = Path(tmp) / "bad.md"
            o.write_text("# H\n\nKeep 3 retries.\n", encoding="utf-8")
            c_ok.write_text("# H\n\n3 retries.\n", encoding="utf-8")
            c_bad.write_text("# H\n\n5 retries.\n", encoding="utf-8")

            cli = str(MODULE_DIR / "scripts" / "validate.py")
            ok_run = subprocess.run([sys.executable, cli, str(o), str(c_ok), "--check"], capture_output=True)
            bad_run = subprocess.run([sys.executable, cli, str(o), str(c_bad), "--check"], capture_output=True)
            self.assertEqual(ok_run.returncode, 0)
            self.assertEqual(bad_run.returncode, 1)


if __name__ == "__main__":
    unittest.main()
