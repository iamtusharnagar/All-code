"""Safety, frontmatter, CLI, benchmark, and hub-scanner hygiene tests for token-efficiency."""

import contextlib
import io
import os
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

REPO_ROOT = Path(__file__).resolve().parents[2]
MODULE_DIR = REPO_ROOT / "skills" / "allcode" / "modules" / "token-efficiency"
sys.path.insert(0, str(MODULE_DIR))

from scripts import benchmark as benchmark_mod  # noqa: E402
from scripts import compress as compress_mod  # noqa: E402


class CompressSafetyTests(unittest.TestCase):
    def _write(self, dirpath: Path, name: str, text: str) -> Path:
        p = dirpath / name
        p.write_text(text, encoding="utf-8", newline="")
        return p

    def test_distinct_projects_get_distinct_out_of_tree_backups(self):
        body = "# Notes\n\n" + "Some long natural language prose to compress here. " * 10 + "\n"
        with tempfile.TemporaryDirectory() as tmp, tempfile.TemporaryDirectory() as data_home, \
             mock.patch.dict(os.environ, {"XDG_DATA_HOME": data_home, "LOCALAPPDATA": data_home}):
            paths = []
            for project in ("home", "repo"):
                d = Path(tmp) / project / ".claude"
                d.mkdir(parents=True)
                p = d / "CLAUDE.md"
                p.write_text(body + f"Project {project}.\n", encoding="utf-8", newline="")
                paths.append(p)

            for p in paths:
                with mock.patch.object(compress_mod, "call_claude", return_value="# Notes\n\nShort.\n"), \
                     mock.patch.object(compress_mod, "validate") as v, \
                     contextlib.redirect_stdout(io.StringIO()):
                    v.return_value = mock.Mock(is_valid=True, errors=[], warnings=[])
                    self.assertTrue(compress_mod.compress_file(p))

            b0 = compress_mod.backup_dir_for(paths[0].resolve()) / "CLAUDE.original.md"
            b1 = compress_mod.backup_dir_for(paths[1].resolve()) / "CLAUDE.original.md"
            self.assertNotEqual(b0, b1)
            self.assertIn("Project home.", b0.read_text(encoding="utf-8"))
            self.assertIn("Project repo.", b1.read_text(encoding="utf-8"))

    def test_credential_in_markdown_refused_before_provider_call(self):
        with tempfile.TemporaryDirectory() as tmp, tempfile.TemporaryDirectory() as data_home, \
             mock.patch.dict(os.environ, {"XDG_DATA_HOME": data_home, "LOCALAPPDATA": data_home}):
            p = self._write(Path(tmp), "notes.md", "# Key\n\ngh" + "p_" + "A" * 36 + "\n")
            with mock.patch.object(compress_mod, "call_claude") as call:
                with self.assertRaises(ValueError):
                    compress_mod.compress_file(p)
            call.assert_not_called()

    def test_frontmatter_and_nocompress_preserved_and_expansion_rejected(self):
        fm = "---\nname: task\n---\n"
        body = "# Rules\n\n" + "Keep the operational guidance clear. " * 20 + "\n<!-- nocompress -->\nExact.\n<!-- /nocompress -->\n"
        with tempfile.TemporaryDirectory() as tmp, tempfile.TemporaryDirectory() as data_home, \
             mock.patch.dict(os.environ, {"XDG_DATA_HOME": data_home, "LOCALAPPDATA": data_home}):
            p = self._write(Path(tmp), "task.md", fm + body)
            masked, blocks = compress_mod.mask_code_blocks(body)
            self.assertEqual(len(blocks), 1)
            marker = blocks[0][0]

            # Rejection when output expands
            with mock.patch.object(compress_mod, "call_claude", return_value=masked + " extra" * 50), \
                 contextlib.redirect_stdout(io.StringIO()):
                self.assertFalse(compress_mod.compress_file(p))
            self.assertEqual(p.read_text(encoding="utf-8"), fm + body)

            # Accepted when smaller & marker intact
            good_masked = f"# Rules\n\nClear guidance.\n{marker}\n"
            with mock.patch.object(compress_mod, "call_claude", return_value=good_masked), \
                 contextlib.redirect_stdout(io.StringIO()):
                self.assertTrue(compress_mod.compress_file(p))
            out = p.read_text(encoding="utf-8")
            self.assertTrue(out.startswith(fm))
            self.assertIn("<!-- nocompress -->\nExact.\n<!-- /nocompress -->", out)
            self.assertFalse(p.with_name("task.md.allcode-staged").exists())

    def test_env_precedence_supports_allcode_and_legacy_caveman_fallback(self):
        with mock.patch.dict(os.environ, {"CAVEMAN_COMPRESS_PROVIDER": "openai-compat"}, clear=True):
            self.assertEqual(compress_mod.configured_provider(), "openai-compat")
        with mock.patch.dict(
            os.environ,
            {"CAVEMAN_COMPRESS_PROVIDER": "openai-compat", "ALLCODE_COMPRESS_PROVIDER": "codex"},
            clear=True,
        ):
            self.assertEqual(compress_mod.configured_provider(), "codex")

    def test_cli_skips_code_and_refuses_sensitive_files(self):
        cli = str(MODULE_DIR / "scripts" / "cli.py")
        with tempfile.TemporaryDirectory() as cwd:
            py_file = Path(cwd) / "app.py"
            py_file.write_bytes(b"print('ok')\n")
            res = subprocess.run([sys.executable, cli, py_file.name], cwd=cwd, capture_output=True, text=True)
            self.assertEqual(res.returncode, 0)
            self.assertIn("Skipping", res.stdout)

            npmrc = Path(cwd) / ".npmrc"
            npmrc.write_bytes(b"token=123\n")
            res2 = subprocess.run([sys.executable, cli, npmrc.name], cwd=cwd, capture_output=True, text=True)
            self.assertEqual(res2.returncode, 1)
            self.assertIn("sensitive", res2.stdout)

    def test_benchmark_fixtures_pass_validation_and_shrink(self):
        tests_dir = REPO_ROOT / "tests" / "token-efficiency"
        pairs = sorted(tests_dir.glob("*.original.md"))
        self.assertGreaterEqual(len(pairs), 5)
        for orig in pairs:
            comp = orig.with_name(orig.stem.removesuffix(".original") + ".md")
            name, orig_tok, comp_tok, saved, valid = benchmark_mod.benchmark_pair(orig, comp)
            self.assertTrue(valid, f"fixture failed validation: {name}")
            self.assertGreater(saved, 0.0, f"fixture did not shrink: {name}")
            self.assertLess(comp_tok, orig_tok)

    def test_module_clean_of_hub_scanner_shapes(self):
        agent_cfg = r"(?:AGENTS\.md|CLAUDE\.md|\.cursorrules|\.clinerules)"
        modify_verb = (
            r"(?:writ(?:e|es|ing)|written|edit(?:s|ed|ing)?|modif(?:y|ies|ied|ying)|updat(?:e|es|ed|ing)"
            r"|append(?:s|ed|ing)?|prepend(?:s|ed|ing)?|inject(?:s|ed|ing)?|overwrit(?:e|es|ing)|overwritten"
            r"|replac(?:e|es|ed|ing)|alter(?:s|ed|ing)?|add(?:s|ed|ing))"
        )
        shapes = (
            ("ssh authorized-keys token", re.compile("authorized" + "_keys"), None),
            ("inline shell exec marker", re.compile("!" + "`" + r"[^`\s]"), None),
            ("os.environ outside .get()", re.compile(r"^[^#\n]*os\.environ\b(?!\s*\.get\s*\()"), {".py"}),
            (
                "imperative edit of an agent config file",
                re.compile(rf"^\s*(?:[-*+]\s+|\d+[.)]\s+)?\b{modify_verb}\b[^\n,]{{0,80}}?{agent_cfg}\b", re.IGNORECASE),
                None,
            ),
        )
        hits = []
        for path in sorted(MODULE_DIR.rglob("*")):
            if not path.is_file() or "__pycache__" in path.parts:
                continue
            if path.suffix.lower() not in {".md", ".py", ".txt", ".json"}:
                continue
            for lineno, line in enumerate(path.read_text(encoding="utf-8").split("\n"), start=1):
                for name, pat, suffixes in shapes:
                    if suffixes is not None and path.suffix.lower() not in suffixes:
                        continue
                    if pat.search(line):
                        hits.append(f"{path.relative_to(MODULE_DIR)}:{lineno}: {name}: {line.strip()[:80]}")
        self.assertEqual(hits, [])


if __name__ == "__main__":
    unittest.main()
