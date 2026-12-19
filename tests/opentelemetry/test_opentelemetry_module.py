#!/usr/bin/env python3
"""Structural and behavioral tests for skills/allcode/modules/opentelemetry/."""

import os
import re
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
MOD_ROOT = REPO_ROOT / "skills" / "allcode" / "modules" / "opentelemetry"
SCRIPTS_DIR = MOD_ROOT / "scripts"


def find_bash() -> str:
    candidates = [
        r"C:\Program Files\Git\bin\bash.exe",
        shutil.which("bash"),
    ]
    for c in candidates:
        if c and Path(c).is_file():
            return str(c)
    raise unittest.SkipTest("bash not found")


class TestOpenTelemetryModule(unittest.TestCase):
    def test_skill_md_exists_and_under_size_limit(self) -> None:
        skill_md = MOD_ROOT / "SKILL.md"
        self.assertTrue(skill_md.is_file())
        size = skill_md.stat().st_size
        self.assertLess(size, 20000, f"SKILL.md is {size} bytes (limit < 20000)")
        text = skill_md.read_text(encoding="utf-8")
        self.assertRegex(text, r"^---\r?\nname:\s*opentelemetry\r?\n")

    def test_no_dev_files_or_evals_or_emissions_dump(self) -> None:
        for p in MOD_ROOT.rglob("*"):
            rel = p.relative_to(MOD_ROOT).as_posix()
            self.assertNotIn("/evals/", f"/{rel}/", f"evals artifact found: {rel}")
            self.assertNotEqual(p.name, "CREATION-LOG.md", f"dev log found: {rel}")
            self.assertFalse(
                p.name.startswith("test-") and p.name.endswith(".md"),
                f"dev test doc found: {rel}",
            )
            self.assertFalse(
                rel.startswith("references/otel-telemetry-emissions/"),
                f"raw emission dump should not be bundled: {rel}",
            )

    def test_all_internal_markdown_links_resolve(self) -> None:
        broken = []
        for md in sorted(MOD_ROOT.rglob("*.md")):
            text = md.read_text(encoding="utf-8")
            # Strip fenced code blocks and inline code spans before scanning links
            stripped = re.sub(r"```.*?```", "", text, flags=re.DOTALL)
            stripped = re.sub(r"`[^`\n]+`", "", stripped)
            for m in re.finditer(r"\[[^\]]*\]\(([^)#\s]+)(?:#[^)\s]*)?\)", stripped):
                target = m.group(1)
                if target.startswith(("http://", "https://", "mailto:")):
                    continue
                resolved = (md.parent / target).resolve()
                if not resolved.exists():
                    broken.append((md.relative_to(MOD_ROOT).as_posix(), target))
        self.assertEqual(broken, [], f"Broken internal links: {broken}")

    def test_no_harness_locked_webfetch_or_subpage_frontmatter(self) -> None:
        webfetch_hits = []
        fm_hits = []
        for md in sorted(MOD_ROOT.rglob("*.md")):
            text = md.read_text(encoding="utf-8")
            rel = md.relative_to(MOD_ROOT).as_posix()
            if "WebFetch" in text:
                webfetch_hits.append(rel)
            if rel != "SKILL.md" and re.match(r"^---\r?\n.*?^name:", text, re.DOTALL | re.MULTILINE):
                fm_hits.append(rel)
        self.assertEqual(webfetch_hits, [], f"WebFetch found in: {webfetch_hits}")
        self.assertEqual(fm_hits, [], f"Sub-page frontmatter found in: {fm_hits}")

    def test_scripts_bash_syntax_and_help(self) -> None:
        bash = find_bash()
        scripts = [
            SCRIPTS_DIR / "query-otel-semantic-conventions.sh",
            SCRIPTS_DIR / "scan-span-events.sh",
            SCRIPTS_DIR / "inspect-resolved.sh",
        ]
        for script in scripts:
            self.assertTrue(script.is_file(), f"Missing script: {script}")
            res = subprocess.run([bash, "-n", str(script)], capture_output=True, text=True)
            self.assertEqual(res.returncode, 0, f"bash -n failed for {script.name}: {res.stderr}")

        help_res = subprocess.run(
            [bash, str(SCRIPTS_DIR / "query-otel-semantic-conventions.sh"), "--help"],
            capture_output=True,
            text=True,
        )
        self.assertEqual(help_res.returncode, 0)
        self.assertIn("Usage:", help_res.stderr)

        scan_help = subprocess.run(
            [bash, str(SCRIPTS_DIR / "scan-span-events.sh"), "--help"],
            capture_output=True,
            text=True,
        )
        self.assertEqual(scan_help.returncode, 0)
        self.assertIn("Usage:", scan_help.stderr)

        weaver_no_args = subprocess.run(
            [bash, str(SCRIPTS_DIR / "inspect-resolved.sh")],
            capture_output=True,
            text=True,
        )
        self.assertEqual(weaver_no_args.returncode, 2)

    def test_scan_span_events_detects_patterns(self) -> None:
        bash = find_bash()
        with tempfile.TemporaryDirectory() as tmp:
            tdir = Path(tmp)
            (tdir / "app.go").write_text(
                'package main\nfunc f() { span.AddEvent("hi"); span.RecordError(err) }\n',
                encoding="utf-8",
            )
            (tdir / "svc.cs").write_text(
                'activity?.AddEvent(new ActivityEvent("evt")); activity?.AddException(ex);\n',
                encoding="utf-8",
            )
            res = subprocess.run(
                [bash, str(SCRIPTS_DIR / "scan-span-events.sh"), str(tdir)],
                capture_output=True,
                text=True,
            )
            self.assertEqual(res.returncode, 0, res.stderr)
            self.assertIn("RecordException / AddException", res.stdout)
            self.assertIn("AddEvent (general events)", res.stdout)
            self.assertIn("Activity span events (.NET)", res.stdout)
            self.assertIn("references/span-events-to-logs/decision-tree.md", res.stdout)

    def test_query_semconv_works_against_local_git_fixture(self) -> None:
        bash = find_bash()
        with tempfile.TemporaryDirectory() as tmp:
            repo = Path(tmp) / "semconv"
            model_dir = repo / "model" / "http"
            model_dir.mkdir(parents=True)
            (model_dir / "registry.yaml").write_text(
                "file_format: definition/2\n"
                "attributes:\n"
                "  - key: http.request.method\n"
                "    stability: stable\n"
                "    brief: HTTP request method.\n",
                encoding="utf-8",
            )
            env = {**os.environ, "GIT_AUTHOR_NAME": "t", "GIT_AUTHOR_EMAIL": "t@e", "GIT_COMMITTER_NAME": "t", "GIT_COMMITTER_EMAIL": "t@e"}
            subprocess.run(["git", "init", "-q", str(repo)], check=True, env=env)
            subprocess.run(["git", "-C", str(repo), "add", "."], check=True, env=env)
            subprocess.run(["git", "-C", str(repo), "commit", "-q", "-m", "init"], check=True, env=env)
            subprocess.run(["git", "-C", str(repo), "tag", "v1.45.0"], check=True, env=env)

            res = subprocess.run(
                [bash, str(SCRIPTS_DIR / "query-otel-semantic-conventions.sh"), "http", "http.request.method"],
                capture_output=True,
                text=True,
                env={**env, "OTEL_SEMCONV_REPO": str(repo), "OTEL_SEMCONV_TAG": "v1.45.0"},
            )
            self.assertEqual(res.returncode, 0, res.stderr)
            self.assertIn("http.request.method", res.stdout)
            self.assertIn("semantic-conventions/blob/v1.45.0/model/http/registry.yaml#L3", res.stdout)


if __name__ == "__main__":
    unittest.main()
