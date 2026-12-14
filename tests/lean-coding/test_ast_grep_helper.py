"""Tests for Allcode lean-coding AST helper (`ast_grep_helper.py`)."""

import importlib.util
from pathlib import Path
import pytest

_SCRIPT = (
    Path(__file__).resolve().parents[2]
    / "skills"
    / "allcode"
    / "modules"
    / "lean-coding"
    / "scripts"
    / "ast_grep_helper.py"
)


def _load_mod():
    spec = importlib.util.spec_from_file_location("ast_grep_helper", str(_SCRIPT))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_validate_catches_regex_antipatterns_and_lang_syntax():
    mod = _load_mod()
    hints_ws = mod.validate_pattern(r"const \w+ = .*", "ts")
    assert len(hints_ws) >= 2

    hints_py = mod.validate_pattern("def process($X):", "python")
    assert any("trailing ':'" in h for h in hints_py)

    hints_alt = mod.validate_pattern("foo | bar", "js")
    assert any("alternation" in h for h in hints_alt)

    # Logical OR (||) and clean patterns must not trigger alternation hints
    assert mod.validate_pattern("flags || OTHER_FLAG", "js") == []
    assert mod.validate_pattern("def process($$$)", "python") == []


def test_validate_cli_exit_codes():
    mod = _load_mod()
    assert mod.main(["validate", "console.log($MSG)", "--lang", "ts"]) == 0
    assert mod.main(["validate", r"\w+", "--lang", "ts"]) == 2


def test_parse_compact_json_salvages_truncated_lines():
    mod = _load_mod()
    partial = (
        '[{"file":"a.ts","range":{"start":{"line":1,"column":0}},"text":"x"}]\n'
    )
    assert len(mod.parse_compact_json(partial)) == 1

    truncated = (
        '{"file":"a.ts","range":{"start":{"line":1,"column":0}},"text":"x"},\n'
        '{"file":"b.ts", broken'
    )
    salvaged = mod.parse_compact_json(truncated)
    assert len(salvaged) == 1
    assert salvaged[0]["file"] == "a.ts"


def test_zero_stale_installer_or_omo_references():
    raw = _SCRIPT.read_text(encoding="utf-8")
    assert "omo_" not in raw
    assert "install.ps1" not in raw
