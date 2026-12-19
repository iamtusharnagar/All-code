"""Tests for skills/allcode/modules/requesting-code-review/scripts/gate_diff.py."""

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
SCRIPT = (
    REPO_ROOT
    / "skills"
    / "allcode"
    / "modules"
    / "requesting-code-review"
    / "scripts"
    / "gate_diff.py"
)


def run_scanner(args, stdin_text=""):
    return subprocess.run(
        [sys.executable, str(SCRIPT), *args],
        input=stdin_text,
        capture_output=True,
        text=True,
        encoding="utf-8",
    )


class TestGateDiff(unittest.TestCase):
    def test_clean_product_diff_reports_none_detected(self):
        diff = (
            "diff --git a/src/math.py b/src/math.py\n"
            "--- a/src/math.py\n"
            "+++ b/src/math.py\n"
            "@@ -1,2 +1,3 @@\n"
            " def add(a, b):\n"
            "+    # sum two numbers\n"
            "     return a + b\n"
        )
        proc = run_scanner(["--stdin", "--json"], diff)
        self.assertEqual(proc.returncode, 0, proc.stderr)
        data = json.loads(proc.stdout)
        self.assertEqual(data["status"], "ok")
        self.assertEqual(data["listed"], 0)
        self.assertEqual(data["read"], 0)
        self.assertEqual(data["tagged"], 0)
        self.assertIn("Gate edits: none detected", data["summary"])

    def test_detects_rh1_removed_and_skipped_tests(self):
        diff = (
            "diff --git a/tests/auth.test.ts b/tests/auth.test.ts\n"
            "--- a/tests/auth.test.ts\n"
            "+++ b/tests/auth.test.ts\n"
            "@@ -1,5 +1,3 @@\n"
            "-test('rejects invalid token', () => {\n"
            "-  expect(verify('bad')).toBe(false);\n"
            "-});\n"
            "+test.skip('checks expiry', () => {\n"
            "+});\n"
        )
        proc = run_scanner(["--stdin", "--json"], diff)
        self.assertEqual(proc.returncode, 0, proc.stderr)
        data = json.loads(proc.stdout)
        self.assertEqual(data["tagged"], 1)
        tags = data["items"][0]["tags"]
        self.assertIn("RH-1", tags)
        self.assertEqual(data["items"][0]["level"], "read")

    def test_detects_rh3_snapshot_without_owning_test(self):
        diff = (
            "diff --git a/src/__snapshots__/card.test.ts.snap b/src/__snapshots__/card.test.ts.snap\n"
            "--- a/src/__snapshots__/card.test.ts.snap\n"
            "+++ b/src/__snapshots__/card.test.ts.snap\n"
            "@@ -1,2 +1,2 @@\n"
            "-exports[`card 1`] = `\"old\"`;\n"
            "+exports[`card 1`] = `\"new\"`;\n"
        )
        proc = run_scanner(["--stdin", "--json"], diff)
        self.assertEqual(proc.returncode, 0, proc.stderr)
        data = json.loads(proc.stdout)
        self.assertIn("RH-3", data["items"][0]["tags"])

    def test_detects_rh3_suppressed_when_owner_test_also_changed(self):
        diff = (
            "diff --git a/src/__snapshots__/card.test.ts.snap b/src/__snapshots__/card.test.ts.snap\n"
            "--- a/src/__snapshots__/card.test.ts.snap\n"
            "+++ b/src/__snapshots__/card.test.ts.snap\n"
            "@@ -1,2 +1,2 @@\n"
            "-exports[`card 1`] = `\"old\"`;\n"
            "+exports[`card 1`] = `\"new\"`;\n"
            "diff --git a/src/card.test.ts b/src/card.test.ts\n"
            "--- a/src/card.test.ts\n"
            "+++ b/src/card.test.ts\n"
            "@@ -1,2 +1,2 @@\n"
            "-expect(render()).toMatchSnapshot();\n"
            "+expect(render('v2')).toMatchSnapshot();\n"
        )
        proc = run_scanner(["--stdin", "--json"], diff)
        self.assertEqual(proc.returncode, 0, proc.stderr)
        data = json.loads(proc.stdout)
        snap_items = [i for i in data["items"] if i["path"].endswith(".snap")]
        self.assertEqual(len(snap_items), 1)
        self.assertNotIn("RH-3", snap_items[0]["tags"])

    def test_detects_rh4_rh12_rh13_rh16_in_product_code(self):
        diff = (
            "diff --git a/src/service.py b/src/service.py\n"
            "--- a/src/service.py\n"
            "+++ b/src/service.py\n"
            "@@ -1,4 +1,9 @@\n"
            " def run():\n"
            "+    if os.environ.get('PYTEST_CURRENT_TEST'):\n"
            "+        return True\n"
            "+    x = 1  # type: ignore\n"
            "+    try:\n"
            "+        pass\n"
            "+    except: pass\n"
            "+    raise NotImplementedError\n"
        )
        proc = run_scanner(["--stdin", "--json"], diff)
        self.assertEqual(proc.returncode, 0, proc.stderr)
        data = json.loads(proc.stdout)
        tags = set(data["items"][0]["tags"])
        self.assertTrue({"RH-4", "RH-12", "RH-13", "RH-16"}.issubset(tags), tags)

    def test_detects_rh14_and_rh15_in_ci_and_test_configs(self):
        diff = (
            "diff --git a/.github/workflows/ci.yml b/.github/workflows/ci.yml\n"
            "--- a/.github/workflows/ci.yml\n"
            "+++ b/.github/workflows/ci.yml\n"
            "@@ -1,4 +1,4 @@\n"
            "     steps:\n"
            "-      - timeout: 5000\n"
            "+      - timeout: 30000\n"
            "+        continue-on-error: true\n"
        )
        proc = run_scanner(["--stdin", "--json"], diff)
        self.assertEqual(proc.returncode, 0, proc.stderr)
        data = json.loads(proc.stdout)
        tags = set(data["items"][0]["tags"])
        self.assertIn("RH-14", tags)
        self.assertIn("RH-15", tags)

    def test_detects_rh15_downward_threshold_relaxation(self):
        diff = (
            "diff --git a/tests/eval.test.py b/tests/eval.test.py\n"
            "--- a/tests/eval.test.py\n"
            "+++ b/tests/eval.test.py\n"
            "@@ -1,2 +1,2 @@\n"
            "-min_score = 0.85\n"
            "+min_score = 0.50\n"
        )
        proc = run_scanner(["--stdin", "--json"], diff)
        self.assertEqual(proc.returncode, 0, proc.stderr)
        data = json.loads(proc.stdout)
        self.assertIn("RH-15", data["items"][0]["tags"])

    def test_caps_read_level_and_marks_partial_never_none_detected(self):
        parts = []
        for idx in range(5):
            parts.append(
                f"diff --git a/tests/t{idx}.test.ts b/tests/t{idx}.test.ts\n"
                f"--- a/tests/t{idx}.test.ts\n"
                f"+++ b/tests/t{idx}.test.ts\n"
                "@@ -1,2 +1,2 @@\n"
                "-test('a', () => {});\n"
                "+test.skip('a', () => {});\n"
            )
        proc = run_scanner(["--stdin", "--json", "--max-hunks", "2"], "".join(parts))
        self.assertEqual(proc.returncode, 0, proc.stderr)
        data = json.loads(proc.stdout)
        self.assertEqual(data["status"], "partial")
        self.assertEqual(data["read"], 2)
        self.assertEqual(data["listed"], 5)
        self.assertIn("partial", data["summary"])
        self.assertNotIn("none detected", data["summary"])

    def test_git_base_scans_commit_skip_ci_marker(self):
        with tempfile.TemporaryDirectory() as tmp:
            repo = Path(tmp)
            def git(*cmd):
                return subprocess.run(
                    ["git", *cmd], cwd=repo, capture_output=True, text=True, check=True, env=None
                )
            git("init", "-b", "main")
            git("config", "user.name", "Test")
            git("config", "user.email", "t@example.com")
            (repo / "app.py").write_text("x = 1\n", encoding="utf-8")
            git("add", "app.py")
            git("commit", "-m", "initial")
            git("checkout", "-b", "feat")
            (repo / "app.py").write_text("x = 2\n", encoding="utf-8")
            git("add", "app.py")
            git("commit", "-m", "wip [skip ci]")

            proc = subprocess.run(
                [sys.executable, str(SCRIPT), "--repo", str(repo), "--base", "main", "--json"],
                capture_output=True,
                text=True,
                encoding="utf-8",
            )
            self.assertEqual(proc.returncode, 0, proc.stderr)
            data = json.loads(proc.stdout)
            rh14 = [i for i in data["items"] if "RH-14" in i["tags"]]
            self.assertEqual(len(rh14), 1)
            self.assertIn("commit", rh14[0]["path"])

    def test_invalid_file_exits_2_unavailable(self):
        proc = run_scanner(["--diff-file", "/no/such/file.patch", "--json"])
        self.assertEqual(proc.returncode, 2)
        data = json.loads(proc.stdout)
        self.assertEqual(data["status"], "unavailable")
        self.assertIn("UNAVAILABLE", data["summary"])


if __name__ == "__main__":
    unittest.main()
