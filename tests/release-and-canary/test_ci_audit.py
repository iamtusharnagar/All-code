"""Tests for skills/allcode/modules/release-and-canary/scripts/ci_audit.py."""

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
    / "release-and-canary"
    / "scripts"
    / "ci_audit.py"
)


def run_audit(args):
    return subprocess.run(
        [sys.executable, str(SCRIPT), *args],
        capture_output=True,
        text=True,
        encoding="utf-8",
    )


class TestCiAudit(unittest.TestCase):
    def _write_wf(self, root: Path, name: str, content: str):
        wf_dir = root / ".github" / "workflows"
        wf_dir.mkdir(parents=True, exist_ok=True)
        (wf_dir / name).write_text(content, encoding="utf-8")

    def test_clean_workflow_passes_exit_0(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self._write_wf(
                root,
                "ci.yml",
                """name: CI
on:
  pull_request:
concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true
jobs:
  lint:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          cache: npm
      - run: npm ci
      - run: npm run lint
""",
            )
            proc = run_audit(["--root", str(root), "--json"])
            self.assertEqual(proc.returncode, 0, proc.stderr + proc.stdout)
            data = json.loads(proc.stdout)
            self.assertEqual(data["findings"], [])
            self.assertIn("CI_AUDIT: pass", data["summary"])

    def test_flags_missing_concurrency_timeout_fetch_depth_pinning_and_sleep(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self._write_wf(
                root,
                "slow.yml",
                """name: Slow
on: [pull_request]
jobs:
  test:
    runs-on: ubuntu-latest-32-cores
    steps:
      - uses: actions/checkout@main
        with:
          fetch-depth: 0
      - run: sleep 30
      - run: npm ci
  lint:
    needs: test
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - uses: actions/checkout@v4
      - run: npm run lint
""",
            )
            proc = run_audit(["--root", str(root), "--json", "--fail-on", "high"])
            self.assertEqual(proc.returncode, 1, proc.stdout)
            data = json.loads(proc.stdout)
            ids = {f["id"] for f in data["findings"]}
            self.assertTrue(
                {"CI-01", "CI-04", "CI-06", "CI-10", "CI-11", "CI-12", "CI-14", "CI-PIN"}.issubset(ids),
                f"missing expected IDs; got {ids}",
            )
            self.assertIn("CI_AUDIT: fail", data["summary"])

    def test_missing_workflows_dir_reports_zero_files_pass(self):
        with tempfile.TemporaryDirectory() as tmp:
            proc = run_audit(["--root", tmp, "--json"])
            self.assertEqual(proc.returncode, 0, proc.stderr)
            data = json.loads(proc.stdout)
            self.assertEqual(data["workflows_scanned"], 0)
            self.assertIn("offline_only", data["caveats"])

    def test_fail_on_none_exits_zero_with_findings(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self._write_wf(
                root,
                "bare.yml",
                """name: Bare
on: pull_request
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - run: echo ok
""",
            )
            proc = run_audit(["--root", str(root), "--json", "--fail-on", "none"])
            self.assertEqual(proc.returncode, 0, proc.stderr)
            data = json.loads(proc.stdout)
            self.assertTrue(len(data["findings"]) >= 1)

    def test_nonexistent_root_exits_2(self):
        proc = run_audit(["--root", "/no/such/repo-dir", "--json"])
        self.assertEqual(proc.returncode, 2)
        data = json.loads(proc.stdout)
        self.assertEqual(data["status"], "error")

    def test_ignores_unpinned_local_and_docker_uses(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self._write_wf(
                root,
                "local.yml",
                """name: Local
on: pull_request
concurrency:
  group: local-${{ github.ref }}
  cancel-in-progress: true
jobs:
  check:
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - uses: ./local-action
      - uses: docker://alpine:3.20
      - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683
""",
            )
            proc = run_audit(["--root", str(root), "--json"])
            self.assertEqual(proc.returncode, 0, proc.stdout)
            data = json.loads(proc.stdout)
            self.assertEqual(data["findings"], [])


if __name__ == "__main__":
    unittest.main()
