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
detect_volatile_prefix = _MOD.detect_volatile_prefix
net_mutation_gain = _MOD.net_mutation_gain
break_even_reads = _MOD.break_even_reads
split_counterfactual_tokens = _MOD.split_counterfactual_tokens
sanitize_spawn_env = _MOD.sanitize_spawn_env
fit_delivery_budget = _MOD.fit_delivery_budget
qualify_tool_error = _MOD.qualify_tool_error
estimate_tokens = _MOD.estimate_tokens
never_worse = _MOD.never_worse
reduced_cap = _MOD.reduced_cap
filter_cli_output = _MOD.filter_cli_output
CAP_ERRORS = _MOD.CAP_ERRORS
CAP_WARNINGS = _MOD.CAP_WARNINGS
CAP_LIST = _MOD.CAP_LIST
CAP_INVENTORY = _MOD.CAP_INVENTORY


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


def test_detect_volatile_prefix_classifies_tokens_and_redacts_samples():
    uuid_tok = "123e4567-e89b-12d3-a456-426614174000"
    md5_tok = "d41d8cd98f00b204e9800998ecf8427e"
    iso_tok = "2026-12-16T21:18:03Z"
    jwt_tok = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1c2VyMSJ9.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c"
    text = f"Date:{iso_tok}. Req={uuid_tok}, hash={md5_tok} auth=({jwt_tok})"

    res = detect_volatile_prefix(text)
    assert res["counts"] == {"iso8601": 1, "uuid": 1, "hex_hash": 1, "jwt": 1}
    assert res["alignmentScore"] == 60.0
    assert len(res["prefixHash"]) == 16
    for finding in res["findings"]:
        # Full sensitive values (> 16 chars) must be truncated in diagnostic output.
        assert len(finding["sample"]) <= 16
    assert all(tok not in str(res["findings"]) for tok in (uuid_tok, md5_tok, jwt_tok))


def test_detect_volatile_prefix_avoids_false_positives():
    res = detect_volatile_prefix(
        "Static instructions v2.11.0: use 0x1234567890abcdef and short 12345678 tokens cleanly."
    )
    assert res["counts"] == {}
    assert res["findings"] == []
    assert res["alignmentScore"] == 100.0


def test_net_mutation_gain_and_break_even_reads_match_anchors():
    # Anchors from Headroom #856: Anthropic 5m w=1.25, r=0.1
    assert break_even_reads(2_000, 50_000) == pytest.approx(287.5)
    assert break_even_reads(50_000, 10_000) == pytest.approx(2.3)
    assert break_even_reads(0, 50_000) == 0.0

    # Warm prefix mutation (2K saved ahead of 50K cached suffix, only 10 reads left) loses money.
    warm_loss = net_mutation_gain(2_000, 50_000, expected_reads=10, p_alive=1.0)
    assert warm_loss < 0.0

    # Confirmed-cold prefix (p_alive=0) saves money on the same payload.
    cold_win = net_mutation_gain(2_000, 50_000, expected_reads=10, p_alive=0.0)
    assert cold_win > 0.0


def test_net_mutation_gain_rejects_invalid_inputs():
    with pytest.raises(ValueError):
        net_mutation_gain(100, 100, expected_reads=1, p_alive=1.5)
    with pytest.raises(ValueError):
        net_mutation_gain(True, 100, expected_reads=1, p_alive=0.5)
    with pytest.raises(ValueError):
        break_even_reads(100, 100, read_multiplier=0.0)


def test_split_counterfactual_tokens_by_region_and_inferred_write():
    mix = {"read": 900, "write_5m": 100, "write_1h": 0, "uncached": 0, "inferred_write": False}
    prefix_split = split_counterfactual_tokens(200, mix, "prefix")
    assert prefix_split == {"read": 200.0, "write_5m": 0.0, "write_1h": 0.0, "uncached": 0.0}

    live_split = split_counterfactual_tokens(200, mix, "live_zone")
    assert live_split == {"read": 0.0, "write_5m": 200.0, "write_1h": 0.0, "uncached": 0.0}

    history_split = split_counterfactual_tokens(200, mix, "history")
    assert history_split["read"] == pytest.approx(180.0)
    assert history_split["write_5m"] == pytest.approx(20.0)

    # OpenAI inferred write drops synthetic write buckets so uncached absorbs them without write premium.
    openai_mix = {"read": 800, "write_5m": 200, "write_1h": 0, "uncached": 200, "inferred_write": True}
    openai_live = split_counterfactual_tokens(200, openai_mix, "live_zone")
    assert openai_live == {"read": 0.0, "write_5m": 0.0, "write_1h": 0.0, "uncached": 200.0}

    with pytest.raises(ValueError):
        split_counterfactual_tokens(100, mix, "unknown_region")


def test_cli_check_prefix_and_mutation_math():
    import json
    import subprocess
    import sys

    script = str(
        Path(__file__).resolve().parents[2]
        / "skills"
        / "allcode"
        / "modules"
        / "agent-systems"
        / "scripts"
        / "agent_guards.py"
    )
    prefix_proc = subprocess.run(
        [sys.executable, script, "check-prefix", "--text", "id=123e4567-e89b-12d3-a456-426614174000"],
        capture_output=True,
        text=True,
        check=True,
    )
    prefix_out = json.loads(prefix_proc.stdout)
    assert prefix_out["counts"] == {"uuid": 1}

    mut_payload = json.dumps({
        "deltaT": 2000,
        "suffixTokens": 50000,
        "expectedReads": 10,
        "pAlive": 1.0,
        "counterfactual": {
            "tokens": 200,
            "region": "live_zone",
            "mix": {"read": 800, "write_5m": 200, "uncached": 0},
        },
    })
    mut_proc = subprocess.run(
        [sys.executable, script, "mutation-math", "--json", mut_payload],
        capture_output=True,
        text=True,
        check=True,
    )
    mut_out = json.loads(mut_proc.stdout)
    assert mut_out["shouldMutate"] is False
    assert mut_out["breakEvenReads"] == pytest.approx(287.5)
    assert mut_out["tokenSplit"] == {"read": 0.0, "write_5m": 200.0, "write_1h": 0.0, "uncached": 0.0}


def test_sanitize_spawn_env_strips_leaked_host_vars_and_keeps_proxies():
    env = {
        "PATH": "/usr/bin",
        "CLAUDE_CODE_EFFORT_LEVEL": "max",
        "CLAUDE_CODE_SESSION": "sess-1",
        "ANTHROPIC_API_KEY": "leaked-key",
        "ANTHROPIC_BASE_URL": "https://leaked.example",
        "ANTHROPIC_DEFAULT_SONNET_MODEL": "leaked-alias",
        "HTTPS_PROXY": "http://proxy.internal:8443",
        "NODE_EXTRA_CA_CERTS": "/etc/ssl/corp.pem",
    }
    cleaned = sanitize_spawn_env(env)
    assert "CLAUDE_CODE_EFFORT_LEVEL" not in cleaned
    assert "CLAUDE_CODE_SESSION" not in cleaned
    assert "ANTHROPIC_API_KEY" not in cleaned
    assert "ANTHROPIC_BASE_URL" not in cleaned
    assert "ANTHROPIC_DEFAULT_SONNET_MODEL" not in cleaned
    assert cleaned["HTTPS_PROXY"] == "http://proxy.internal:8443"
    assert cleaned["NODE_EXTRA_CA_CERTS"] == "/etc/ssl/corp.pem"


def test_fit_delivery_budget_sheds_lowest_value_layers_with_binary_refinement():
    items = [{"title": f"Obs {i}", "detail": "D" * 80} for i in range(10)]
    fitted = fit_delivery_budget(
        items,
        limit=120,
        full_detail_count=3,
        summary_text="S" * 100,
        prior_text="P" * 100,
    )
    assert fitted["overBudget"] is False
    assert len(fitted["text"]) <= 120
    assert fitted["config"]["fullDetailCount"] == 0
    assert fitted["config"]["includeSummary"] is False
    assert fitted["config"]["includePrior"] is False
    assert fitted["itemCount"] >= 8


def test_qualify_tool_error_strips_pi_arguments_and_maps_hints():
    raw = (
        'Validation failed for tool "write":\n'
        "  - path: must have required property 'path'\n"
        "  - mode: must be string\n"
        "Received arguments:\n"
        '{"secret": "never-store-this"}\n'
    )
    qualified = qualify_tool_error(raw)
    assert qualified["is_error"] is True
    assert "never-store-this" not in qualified["error"]
    assert qualified["validationIssues"] == [
        {"path": "path", "message": "must have required property 'path'", "hint": "Missing required key"},
        {"path": "mode", "message": "must be string", "hint": "Expected string"},
    ]


def test_estimate_tokens_uses_utf8_bytes():
    assert estimate_tokens("") == 0
    assert estimate_tokens("abcd") == 1
    assert estimate_tokens("abcde") == 2
    # "日本語" is 9 UTF-8 bytes -> ceil(9/4) == 3
    assert estimate_tokens("日本語") == 3
    with pytest.raises(ValueError):
        estimate_tokens(123)


def test_never_worse_guards_against_expansion_and_ties():
    assert never_worse("a" * 400, "ok") == "ok"
    assert never_worse("{}", '{\n  "pretty": true\n}') == "{}"
    assert never_worse("abcd", "wxyz") == "wxyz"
    assert never_worse("abcd", "abcde") == "abcd"
    assert never_worse("", "0 matches") == ""
    assert never_worse("data", "") == ""


def test_reduced_cap_invariants_and_validation():
    assert (CAP_ERRORS, CAP_WARNINGS, CAP_LIST, CAP_INVENTORY) == (20, 10, 20, 50)
    assert reduced_cap(CAP_WARNINGS, 5) == 5
    assert reduced_cap(CAP_LIST, 5) == 15
    assert reduced_cap(4, 5) == 4
    assert reduced_cap(0, 5) == 0
    for cap in range(0, 33):
        for by in (0, 1, 5, 10, 32, 10**9):
            result = reduced_cap(cap, by)
            assert result <= cap
            if cap == 0:
                assert result == 0
            else:
                assert result >= 1
            if by < cap:
                assert result == cap - by
    for bad_cap, bad_by in ((-1, 0), (10, -1), (True, 1), (10, False)):
        with pytest.raises(ValueError):
            reduced_cap(bad_cap, bad_by)


def test_filter_cli_output_8_stages_and_savings_floor():
    raw = "\n".join(
        [
            "\x1b[32mUsing package-a 1.0.0\x1b[0m",
            *[f"Using dep-{i} 1.{i}.0" for i in range(20)],
            "WARN: deprecated flag --old with very long trailing detail " + ("x" * 60),
            "Done installing packages",
            "",
        ]
    )
    spec = {
        "strip_ansi": True,
        "replace": [{"pattern": r"^WARN:\s*", "replacement": "warning: "}],
        "strip_lines_matching": [r"^Using\s+", r"^\s*$"],
        "truncate_lines_at": 40,
        "max_lines": 10,
        "on_empty": "install: ok",
    }
    filtered = filter_cli_output(raw, spec)
    assert "\x1b[" not in filtered
    assert "Using dep-0" not in filtered
    assert "warning: deprecated flag --old with v..." in filtered
    assert "Done installing packages" in filtered
    savings_pct = 100.0 * (estimate_tokens(raw) - estimate_tokens(filtered)) / estimate_tokens(raw)
    assert savings_pct >= 20.0


def test_filter_cli_output_match_output_unless_crlf_and_bounds():
    # `unless` prevents swallowing an error line when a success marker also appears.
    error_run = "Build finished\r\nERROR: failed to link target\r\n"
    spec = {
        "match_output": [{"pattern": "Build finished", "unless": "ERROR:", "message": "build: ok"}],
        "replace": [{"pattern": r"target$", "replacement": "binary"}],
    }
    out = filter_cli_output(error_run, spec, apply_never_worse=False)
    assert "ERROR: failed to link binary" in out

    clean_run = "Build finished cleanly in 12.3 seconds\nAll 42 checks passed\n"
    assert filter_cli_output(clean_run, spec) == "build: ok"

    # Empty raw with on_empty respects never_worse by default, overrides only when opted out.
    assert filter_cli_output("", {"on_empty": "ok"}) == ""
    assert filter_cli_output("", {"on_empty": "ok"}, apply_never_worse=False) == "ok"

    # Head/tail omission markers.
    lines_text = "\n".join(f"item-{i:02d}-long-payload" for i in range(10))
    tailed = filter_cli_output(lines_text, {"tail_lines": 2})
    assert tailed.splitlines()[0] == "... (8 earlier lines omitted)"
    assert tailed.splitlines()[-1] == "item-09-long-payload"

    headed = filter_cli_output(lines_text, {"head_lines": 2})
    assert headed.splitlines()[0] == "item-00-long-payload"
    assert headed.splitlines()[-1] == "... (8 more lines omitted)"

    # Mutually exclusive rules fail explicitly.
    with pytest.raises(ValueError):
        filter_cli_output("x", {"strip_lines_matching": ["a"], "keep_lines_matching": ["b"]})
    with pytest.raises(ValueError):
        filter_cli_output("x", {"head_lines": 1, "tail_lines": 1})


def test_cli_never_worse_reduced_cap_and_filter_output():
    import json
    import subprocess
    import sys

    script = str(
        Path(__file__).resolve().parents[2]
        / "skills"
        / "allcode"
        / "modules"
        / "agent-systems"
        / "scripts"
        / "agent_guards.py"
    )
    nw_proc = subprocess.run(
        [sys.executable, script, "never-worse", "--json", json.dumps({"raw": "{}", "filtered": "{   }"})],
        capture_output=True,
        text=True,
        check=True,
    )
    nw_out = json.loads(nw_proc.stdout)
    assert nw_out["output"] == "{}"
    assert nw_out["keptFiltered"] is False

    cap_proc = subprocess.run(
        [sys.executable, script, "reduced-cap", "--cap", "10", "--by", "4"],
        capture_output=True,
        text=True,
        check=True,
    )
    assert json.loads(cap_proc.stdout) == {"cap": 10, "by": 4, "result": 6}

    flt_payload = json.dumps({
        "text": "Using a\nUsing b\nUsing c\nUsing d\nUsing e\nUsing f\nok\n",
        "spec": {"strip_lines_matching": [r"^Using\s+"], "on_empty": "ok"},
    })
    flt_proc = subprocess.run(
        [sys.executable, script, "filter-output", "--json", flt_payload],
        capture_output=True,
        text=True,
        check=True,
    )
    flt_out = json.loads(flt_proc.stdout)
    assert flt_out["output"] == "ok"
    assert flt_out["savingsPctEst"] >= 50.0
