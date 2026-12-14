"""Tests for Allcode agent-systems helpers (workspace_path + compare_cache_cost)."""

import importlib.util
from pathlib import Path
import pytest

_SPEC = importlib.util.spec_from_file_location(
    "agent_guards",
    str(Path(__file__).resolve().parents[2] / "skills" / "allcode" / "modules" / "agent-systems" / "scripts" / "agent_guards.py"),
)
_MOD = importlib.util.module_from_spec(_SPEC)
_SPEC.loader.exec_module(_MOD)

workspace_path = _MOD.workspace_path
compare_cache_cost = _MOD.compare_cache_cost


def test_valid_nested_workspace_path(tmp_path):
    target = workspace_path(tmp_path, "src/agents/runner.py")
    assert target == tmp_path.resolve() / "src" / "agents" / "runner.py"


@pytest.mark.parametrize(
    "bad",
    [
        "",
        "   ",
        "/etc/passwd",
        "C:\\Windows\\System32\\cmd.exe",
        "../sibling/secret.txt",
        "a/../../outside.txt",
        "CON",
        "nul.txt",
        "COM1",
        "LPT2.log",
        "trailing.",
        "trailing ",
        "report.txt:ads",
        "foo\x00bar",
        r"\??\C:\Windows\System32",
        r"\\.\NUL",
        r"\\?\UNC\attacker\share",
    ],
)
def test_workspace_path_rejects_unsafe_paths(tmp_path, bad):
    with pytest.raises(ValueError):
        workspace_path(tmp_path, bad)


def test_workspace_path_blocks_sibling_prefix(tmp_path):
    ws = tmp_path / "app"
    sibling = tmp_path / "application"
    ws.mkdir()
    sibling.mkdir()
    with pytest.raises(ValueError):
        workspace_path(ws, "../application/data.txt")


def test_compare_cache_cost_break_even_and_savings():
    # Matches documented 10-call example: 20k ordinary, 10k write, 90k read, 20k output
    usage = {"uncached": 20_000, "written": 10_000, "read": 90_000, "output": 20_000, "storageTokenHours": 0}
    rates = {"input": 3.0, "write": 3.75, "read": 0.30, "output": 15.0, "storage": 0.0}
    res = compare_cache_cost(usage, rates)
    assert res["baseline"] == pytest.approx(0.66)
    assert res["actual"] == pytest.approx(0.4245)
    assert res["savings"] == pytest.approx(0.2355)


def test_compare_cache_cost_storage_and_one_off_penalty():
    usage = {"uncached": 0, "written": 10_000, "read": 0, "output": 0, "storageTokenHours": 20_000}
    rates = {"input": 3.0, "write": 3.75, "read": 0.30, "output": 15.0, "storage": 1.0}
    res = compare_cache_cost(usage, rates)
    # Write premium (0.0375 - 0.0300) + storage (0.0200) -> net negative savings (-0.0275)
    assert res["actual"] > res["baseline"]
    assert res["savings"] == pytest.approx(-0.0275)


def test_compare_cache_cost_rejects_invalid_numbers():
    with pytest.raises(ValueError):
        compare_cache_cost(
            {"uncached": -1, "written": 0, "read": 0, "output": 0, "storageTokenHours": 0},
            {"input": 1, "write": 1, "read": 1, "output": 1, "storage": 0},
        )
    with pytest.raises(ValueError):
        compare_cache_cost(
            {"uncached": 0, "written": 0, "read": 0, "output": 0, "storageTokenHours": float("nan")},
            {"input": 1, "write": 1, "read": 1, "output": 1, "storage": 0},
        )
