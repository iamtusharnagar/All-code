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
scan_harness_signals = _MOD.scan_harness_signals
is_sensitive_harness_path = _MOD.is_sensitive_harness_path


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


def test_is_sensitive_harness_path():
    assert is_sensitive_harness_path(".env")
    assert is_sensitive_harness_path("config/.env.production")
    assert is_sensitive_harness_path(".mcp.json")
    assert is_sensitive_harness_path(".claude/settings.json")
    assert is_sensitive_harness_path("keys/server.pem")
    assert not is_sensitive_harness_path("src/agent_loop.py")


def test_scan_harness_signals_excludes_secrets_and_detects_groups(tmp_path):
    (tmp_path / ".env").write_text("max_turns=999\nAPI_KEY=secret-value-never-scan\n", encoding="utf-8")
    (tmp_path / ".mcp.json").write_text('{"mcpServers":{"x":{"env":{"max_turns":"10"}}}}', encoding="utf-8")
    claude_dir = tmp_path / ".claude"
    claude_dir.mkdir()
    (claude_dir / "settings.json").write_text('{"max_steps": 50}', encoding="utf-8")

    src = tmp_path / "src"
    src.mkdir()
    (src / "harness.py").write_text(
        "\n".join([
            "readBefore = True",
            "max_turns = 20",
            'prompt = f"Always delegate to subagent; system_prompt={datetime.now()}"',
            "if stop_reason == 'end_turn': pass",
        ]),
        encoding="utf-8",
    )

    res = scan_harness_signals(tmp_path)
    assert res["scannedFiles"] == 1
    assert set(res["skippedSensitive"]) == {".claude/settings.json", ".env", ".mcp.json"}
    found = {(item["group"], item["signal"]) for item in res["signals"]}
    assert ("H1", "read-before-edit-gate") in found
    assert ("H2", "delegation-policy") in found
    assert ("H3", "fixed-cap-or-budget") in found
    assert ("H4", "dynamic-system-prompt") in found
    assert ("H4", "end-turn-stop-check") in found
    for item in res["signals"]:
        assert set(item.keys()) == {"file", "line", "group", "signal"}


def test_scan_harness_signals_rejects_escape(tmp_path):
    outside = tmp_path / "outside"
    outside.mkdir()
    (outside / "leak.py").write_text("max_turns = 10\n", encoding="utf-8")

    ws = tmp_path / "ws"
    ws.mkdir()
    (ws / "loop.py").write_text("messages.splice(0, 2)\n", encoding="utf-8")

    res = scan_harness_signals(ws)
    assert res["scannedFiles"] == 1
    assert any(s["group"] == "H3" and s["signal"] == "history-splice" for s in res["signals"])

    with pytest.raises(ValueError):
        scan_harness_signals(ws, "../outside")


def test_scan_harness_signals_skips_symlinks(tmp_path):
    outside = tmp_path / "outside"
    outside.mkdir()
    outside_file = outside / "leak.py"
    outside_file.write_text("max_turns = 10\n", encoding="utf-8")

    ws = tmp_path / "ws"
    ws.mkdir()
    (ws / "loop.py").write_text("messages.splice(0, 2)\n", encoding="utf-8")
    link = ws / "linked.py"
    try:
        link.symlink_to(outside_file)
    except (OSError, NotImplementedError):
        pytest.skip("symlinks unavailable in this environment")

    res = scan_harness_signals(ws)
    assert res["scannedFiles"] == 1
    assert res["skippedSymlinks"] == ["linked.py"]
    assert all(s["file"] == "loop.py" for s in res["signals"])
