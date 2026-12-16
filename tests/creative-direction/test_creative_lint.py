from __future__ import annotations

import contextlib
import importlib.util
import io
import json
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SCRIPT_PATH = ROOT / "skills/allcode/modules/creative-direction/scripts/creative_lint.py"
STARTER_BLACKLIST = ROOT / "skills/allcode/modules/creative-direction/assets/blacklist-starter.md"

_SPEC = importlib.util.spec_from_file_location("creative_lint", SCRIPT_PATH)
assert _SPEC is not None and _SPEC.loader is not None
creative_lint = importlib.util.module_from_spec(_SPEC)
sys.modules["creative_lint"] = creative_lint
_SPEC.loader.exec_module(creative_lint)


def invoke(*argv: str) -> tuple[int, dict | None, str]:
    stdout_buf = io.StringIO()
    stderr_buf = io.StringIO()
    code = 0
    with contextlib.redirect_stdout(stdout_buf), contextlib.redirect_stderr(stderr_buf):
        try:
            code = creative_lint.main(list(argv))
        except SystemExit as exc:
            code = int(exc.code) if isinstance(exc.code, int) else 1
    out = stdout_buf.getvalue().strip()
    payload = json.loads(out) if out else None
    return code, payload, stderr_buf.getvalue()


class CreativeLintTests(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.tmp = Path(self._tmp.name)
        self.blacklist = self.tmp / "blacklist.md"
        self.blacklist.write_text(
            "# Test Blacklist\n\n"
            "```regex\n"
            "# scope: all\n"
            "\\bdelve\\b\n"
            "\\bgame.?changer\\b\n"
            "```\n\n"
            "```regex\n"
            "# scope: spoken\n"
            "—\n"
            "```\n\n"
            "```regex\n"
            "# scope: written\n"
            "\\bclick below\\b\n"
            "```\n",
            encoding="utf-8",
        )

    def tearDown(self) -> None:
        self._tmp.cleanup()

    def write(self, name: str, content: str) -> Path:
        path = self.tmp / name
        path.write_text(content, encoding="utf-8")
        return path

    def test_lint_clean_draft_and_spoken_vs_written_surfaces(self) -> None:
        clean = self.write("clean.md", "---\ntitle: Test\n---\nThis script uses plain direct speech.\n")
        code, data, err = invoke("lint", str(clean), "--blacklist", str(self.blacklist))
        self.assertEqual(code, 0, err)
        assert data is not None
        self.assertTrue(data["ok"])
        self.assertEqual(data["blocking_count"], 0)

        spoken = self.write(
            "spoken.md",
            "---\ntitle: Talk — ignored\n---\nLine four is fine.\nWe should delve — right now.\n",
        )
        code, data, _ = invoke("lint", str(spoken), "--blacklist", str(self.blacklist), "--surface", "spoken")
        self.assertEqual(code, 1)
        assert data is not None
        self.assertEqual({hit["match"] for hit in data["blocking"]}, {"delve", "—"})
        self.assertTrue(all(hit["line"] == 5 for hit in data["blocking"]))

        written = self.write("essay.md", "A written essay can use an em dash — intentionally.\n")
        code, data, _ = invoke("lint", str(written), "--blacklist", str(self.blacklist), "--surface", "written")
        self.assertEqual(code, 0)
        assert data is not None
        self.assertEqual(data["blocking_count"], 0)
        self.assertEqual(data["advisory_count"], 1)

    def test_lint_skips_fences_comments_and_starter_blacklist_works(self) -> None:
        fences = self.write(
            "fences.md",
            "<!-- comment opening a fake fence\n```text\n-->\nWe should delve here.\n"
            "```\nignored inside three-backtick fence\n````\nStill fine.\n",
        )
        code, data, err = invoke("lint", str(fences), "--blacklist", str(self.blacklist))
        self.assertEqual(code, 1, err)
        assert data is not None
        self.assertEqual(data["blocking"][0]["line"], 4)

        starter_draft = self.write("curly.md", "Let’s dive in because it’s worth noting — right now.\n")
        code, data, err = invoke("lint", str(starter_draft), "--blacklist", str(STARTER_BLACKLIST), "--surface", "spoken")
        self.assertEqual(code, 1, err)
        assert data is not None
        self.assertGreaterEqual(data["blocking_count"], 3)

    def test_lint_errors_exit_two_on_bad_inputs(self) -> None:
        draft = self.write("ok.md", "Hello world.\n")
        bad_blacklist = self.write("bad.md", "```regex\n[unclosed\n```\n")
        empty_blacklist = self.write("empty.md", "No blocks here.\n")

        self.assertEqual(invoke("lint", str(self.tmp / "nope.md"), "--blacklist", str(self.blacklist))[0], 2)
        self.assertEqual(invoke("lint", str(draft), "--blacklist", str(self.tmp / "missing.md"))[0], 2)
        self.assertEqual(invoke("lint", str(draft), "--blacklist", str(bad_blacklist))[0], 2)
        self.assertEqual(invoke("lint", str(draft), "--blacklist", str(empty_blacklist))[0], 2)

    def test_metrics_runtime_burstiness_sections_and_invented_threshold(self) -> None:
        words_90 = ("word " * 8 + "end. ") * 10
        talk = self.write("talk.md", f"---\ntitle: Demo\n---\n# Section\n\n{words_90}\nStop now.\n")
        code, data, err = invoke("metrics", str(talk), "--wpm", "180")
        self.assertEqual(code, 0, err)
        assert data is not None
        self.assertEqual(data["word_count"], 92)
        self.assertEqual(data["runtime_mmss"], "00:31")
        self.assertEqual(data["short_punch_count"], 1)

        long_sentence = " ".join(["word"] * 22) + "."
        five_long = self.write("five.md", "Punch.\n" + " ".join([long_sentence] * 5) + "\n")
        _, data_five, _ = invoke("metrics", str(five_long))
        assert data_five is not None
        self.assertEqual(data_five["burstiness_runs"], [{"start_sentence": 2, "end_sentence": 6, "length": 5}])

        boundary = self.write("quarter.md", "One real line. Two real line. Three real line. Bridge line. [INVENTED]\n")
        self.assertEqual(invoke("metrics", str(boundary), "--check-invented")[0], 0)

        over = self.write("too-much.md", "One. Two. [INVENTED] Three.\n")
        code_over, data_over, _ = invoke("metrics", str(over), "--check-invented", "--max-invented-pct", "33.3")
        self.assertEqual(code_over, 1)
        assert data_over is not None
        self.assertEqual(data_over["invented_pct"], 33.3)

        script = self.write(
            "talk-script.md",
            "---\ntitle: Demo Talk\n---\n\n"
            "## Slot and audience\n\nTwenty minute keynote.\n\n"
            "## Spoken draft\n\nHere is the first spoken sentence. Here is the second.\n\n"
            "## Hook written last\n\nWatch this fail.\n",
        )
        code_sec, data_sec, err_sec = invoke(
            "metrics", str(script), "--section", "Hook written last", "--section", "Spoken draft"
        )
        self.assertEqual(code_sec, 0, err_sec)
        assert data_sec is not None
        self.assertEqual(data_sec["word_count"], 13)
        self.assertEqual(data_sec["sentence_count"], 3)


if __name__ == "__main__":
    unittest.main()
