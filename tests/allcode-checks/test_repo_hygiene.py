import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import repo_hygiene  # noqa: E402


class RepoHygieneTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)

    def tearDown(self):
        self.tmp.cleanup()

    def test_clean_text_and_binary_pass(self):
        (self.root / "notes.md").write_text("# Clean\nNormal text.\n", encoding="utf-8")
        (self.root / "asset.bin").write_bytes(b"\x89PNG\r\n\x1a\n\x00\x00\x00")
        errors, scanned = repo_hygiene.check_repo(self.root)
        self.assertEqual(errors, [])
        self.assertEqual(scanned, 1)

    def test_detects_secret_patterns(self):
        fake_gh = "gh" + "p_" + ("A1b2C3d4" * 4) + "abcd"
        fake_aws = "AK" + "IA" + "IOSFODNN7EXAMPLE"
        (self.root / "leak.txt").write_text(f"token={fake_gh}\naws={fake_aws}\n", encoding="utf-8")
        errors, _ = repo_hygiene.check_repo(self.root)
        self.assertEqual(len(errors), 2)
        self.assertTrue(any("GitHub token" in e for e in errors))
        self.assertTrue(any("AWS access key" in e for e in errors))

    def test_detects_hidden_bidi_and_control_chars(self):
        (self.root / "bidi.py").write_text("x = 1  # \u202e hidden\n", encoding="utf-8")
        (self.root / "ctrl.txt").write_text("bell=\x07\n", encoding="utf-8")
        errors, _ = repo_hygiene.check_repo(self.root)
        self.assertEqual(len(errors), 2)
        self.assertTrue(any("U+202E" in e for e in errors))
        self.assertTrue(any("control characters" in e for e in errors))

    def test_workflow_hazards_and_safe_workflow(self):
        wf_dir = self.root / ".github" / "workflows"
        wf_dir.mkdir(parents=True)
        bad_wf = wf_dir / "bad.yml"
        bad_wf.write_text(
            "on: pull_request_target\njobs:\n  t:\n    steps:\n"
            "      - uses: thirdparty/action@v1\n"
            "      - run: echo ${{ github.event.pull_request.title }}\n",
            encoding="utf-8",
        )
        errors, _ = repo_hygiene.check_repo(self.root)
        self.assertEqual(len(errors), 4)

        bad_wf.write_text(
            "permissions:\n  contents: read\non: push\njobs:\n  t:\n    steps:\n"
            "      - uses: actions/checkout@v4\n"
            "      - env:\n          TITLE: ${{ github.event.head_commit.message }}\n"
            "        run: echo \"$TITLE\"\n",
            encoding="utf-8",
        )
        errors, _ = repo_hygiene.check_repo(self.root)
        self.assertEqual(errors, [])


if __name__ == "__main__":
    unittest.main()
