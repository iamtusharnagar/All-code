"""Tests for Allcode primary-research citation ledger (`citations.py`)."""

import importlib.util
import json
from pathlib import Path
import pytest

_SCRIPT = (
    Path(__file__).resolve().parents[2]
    / "skills"
    / "allcode"
    / "modules"
    / "primary-research"
    / "scripts"
    / "citations.py"
)


def _load_mod():
    spec = importlib.util.spec_from_file_location("citations", str(_SCRIPT))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_add_dedup_and_stable_ids(tmp_path):
    mod = _load_mod()
    ledger = tmp_path / "ledger.json"

    first = mod.add_sources(
        ledger,
        ["https://docs.example.com/guide/#intro", "https://api.example.com/v1?x=1"],
        title="Guide",
    )
    assert [e["id"] for e in first] == [1, 2]
    assert first[0]["url"] == "https://docs.example.com/guide"

    # Re-adding trailing slash or different fragment resolves to same id=1
    again = mod.add_sources(ledger, ["https://docs.example.com/guide/"])
    assert again[0]["id"] == 1


def test_ingest_collects_unique_urls_from_nested_json(tmp_path):
    mod = _load_mod()
    payload = {
        "results": [
            {"url": "https://a.example/page/", "title": "Page A"},
            {"nested": [{"link": "https://b.example/doc?q=1", "name": "Doc B"}]},
            {"source_url": "https://a.example/page#dup", "title": "Dup"},
        ]
    }
    pairs = mod.urls_from_json(payload)
    assert pairs == [
        ("https://a.example/page/", "Page A"),
        ("https://b.example/doc?q=1", "Doc B"),
    ]


def test_quote_ignores_markdown_noise_and_rejects_paraphrase(tmp_path):
    mod = _load_mod()
    ledger = tmp_path / "ledger.json"
    mod.add_sources(ledger, ["https://spec.example/rfc"])
    evidence = "Servers **MUST** reject _[legacy tokens](https://spec.example/old)_ immediately."

    entry = mod.attach_quote(
        ledger, 1, "MUST reject legacy tokens immediately.", evidence
    )
    assert len(entry["quotes"]) == 1

    with pytest.raises(SystemExit):
        mod.attach_quote(ledger, 1, "MUST drop old auth headers right away", evidence)


def test_render_replace_and_verify_draft(tmp_path):
    mod = _load_mod()
    ledger = tmp_path / "ledger.json"
    mod.add_sources(ledger, ["https://one.example/spec"], title="Spec One")
    mod.attach_quote(
        ledger, 1, "default timeout is 30 seconds", "The default timeout is 30 seconds on start."
    )

    draft = tmp_path / "report.md"
    draft.write_text(
        "The service sets a 30-second startup limit [1]. Internal helpers stay simple [unverified].\n",
        encoding="utf-8",
    )

    assert mod.main(["--ledger", str(ledger), "render", "--replace-in", str(draft)]) == 0
    rendered = draft.read_text(encoding="utf-8")
    assert "## Sources" in rendered
    assert "[1] https://one.example/spec — Spec One" in rendered

    sources = mod.load_ledger(ledger)["sources"]
    code, errors, _warnings = mod.verify_draft(
        draft, sources, strict=True, min_coverage=0.9, require_evidence=True
    )
    assert code == 0
    assert errors == []

    bad_draft = tmp_path / "bad.md"
    bad_draft.write_text("Claim citing missing source [99].\n", encoding="utf-8")
    code_bad, errors_bad, _ = mod.verify_draft(bad_draft, sources)
    assert code_bad == 1
    assert any("[99]" in e for e in errors_bad)
