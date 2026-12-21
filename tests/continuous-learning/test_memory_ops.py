"""Tests for Allcode continuous-learning memory_ops.py."""

from datetime import date
import importlib.util
import json
from pathlib import Path
import subprocess
import sys

import pytest

_SCRIPT = (
    Path(__file__).resolve().parents[2]
    / "skills"
    / "allcode"
    / "modules"
    / "continuous-learning"
    / "scripts"
    / "memory_ops.py"
)
_SPEC = importlib.util.spec_from_file_location("memory_ops", str(_SCRIPT))
_MOD = importlib.util.module_from_spec(_SPEC)
_SPEC.loader.exec_module(_MOD)

strip_balanced_memory_tags = _MOD.strip_balanced_memory_tags
strip_tags = _MOD.strip_tags
strip_memory_tags = _MOD.strip_memory_tags
redact_secrets = _MOD.redact_secrets
redact_json = _MOD.redact_json
append_reinforcement = _MOD.append_reinforcement
actr_rank = _MOD.actr_rank
exact_title_match = _MOD.exact_title_match
classify_near_duplicate = _MOD.classify_near_duplicate
reciprocal_rank_fusion = _MOD.reciprocal_rank_fusion


def test_strip_balanced_tags_nested_and_attributes():
    payload = (
        'keep <private note="</private>">secret <system-reminder>inner</system-reminder></private>'
        " and explain how <private> works"
    )
    res = strip_balanced_memory_tags(payload)
    assert res["text"] == "keep  and explain how <private> works"
    assert res["counts"]["private"] == 1
    assert res["counts"]["system-reminder"] == 1


def test_strip_tags_handles_unclosed_tags_linearly():
    evil = "<private>" * 5000 + "safe text"
    res = strip_balanced_memory_tags(evil)
    assert res["total"] == 0
    assert res["text"] == evil


def test_redact_secrets_built_in_generic_and_oversize():
    fake_gh = "ghp" + "_" + "a" * 36
    fake_sk = "sk-" + "a" * 32
    fake_aws = "AK" + "IA" + "0" * 16
    text = f"token={fake_gh} key={fake_sk} aws={fake_aws} https://u:pass123@example.com/db"
    res = redact_secrets(text)
    assert fake_gh not in res["redacted"]
    assert fake_sk not in res["redacted"]
    assert fake_aws not in res["redacted"]
    assert "pass123" not in res["redacted"]
    assert "<redacted type='github_pat'/>" in res["redacted"]
    assert "<redacted type='openai_key'/>" in res["redacted"]
    assert "<redacted type='aws_access_key'/>" in res["redacted"]
    assert "<redacted type='url_credentials'/>" in res["redacted"]
    # Running again must not re-redact markers.
    assert redact_secrets(res["redacted"])["counts"] == {}

    gen = redact_secrets('Authorization: Bearer supersecretvalue99 DB_PASSWORD="myPassword99"', generic=True)
    assert "supersecretvalue99" not in gen["redacted"]
    assert "myPassword99" not in gen["redacted"]
    assert gen["counts"]["bearer_token"] == 1
    assert gen["counts"]["generic_password"] == 1

    over = redact_secrets("x" * 100, max_chars=50)
    assert over["oversize"] is True
    assert over["redacted"] == "<redacted type='oversize'/>"


def test_redact_json_pairs_keys_and_cookies():
    payload = {
        "headers": {"Cookie": "sessionid=secretcookievalue", "Authorization": "Bearer abcdefgh1234"},
        "config": {"dbPassword": "verySecretPass99"},
    }
    cleaned = redact_json(payload, generic=True)
    assert cleaned["headers"]["Cookie"] == "<redacted type='cookie_header'/>"
    assert cleaned["headers"]["Authorization"] == "Bearer <redacted type='bearer_token'/>"
    assert cleaned["config"]["dbPassword"] == "<redacted type='generic_password'/>"
    # Original input is not mutated.
    assert payload["config"]["dbPassword"] == "verySecretPass99"


def test_redact_secrets_passphrase_and_word_boundary_pass_pwd():
    res = redact_secrets(
        'MYSQL_PWD=mySecret99 DB_PASS=otherPass99 passphrase=longSecretPass bypass=trueValue compass:northPoint passport:validCode',
        generic=True,
    )
    assert "mySecret99" not in res["redacted"]
    assert "otherPass99" not in res["redacted"]
    assert "longSecretPass" not in res["redacted"]
    assert "bypass=trueValue" in res["redacted"]
    assert "compass:northPoint" in res["redacted"]
    assert "passport:validCode" in res["redacted"]
    assert res["counts"]["generic_password"] == 3

    cleaned = redact_json({"db_pass": "verySecretPass99", "backup_passphrase": "anotherSecret99", "bypass": "trueValue"}, generic=True)
    assert cleaned["db_pass"] == "<redacted type='generic_password'/>"
    assert cleaned["backup_passphrase"] == "<redacted type='generic_password'/>"
    assert cleaned["bypass"] == "trueValue"


def test_actr_rank_preserves_recency_head_and_promotes_reinforced_older_notes():
    today = date(2026, 12, 16)
    day_ms = 86_400_000
    today_ms = int(date(2026, 12, 16).strftime("%s")) * 1000 if hasattr(date, "strftime") and sys.platform != "win32" else 1_797_379_200_000
    # Use fixed epoch ms corresponding to 2026-12-16 UTC midnight
    from datetime import datetime, timezone
    ref_ms = int(datetime(2026, 12, 16, tzinfo=timezone.utc).timestamp() * 1000)

    pool = [
        {"id": 1, "created_at_epoch": ref_ms - 1 * day_ms, "reinforcement_dates": []},
        {"id": 2, "created_at_epoch": ref_ms - 2 * day_ms, "reinforcement_dates": []},
        {"id": 3, "created_at_epoch": ref_ms - 3 * day_ms, "reinforcement_dates": []},
        {"id": 4, "created_at_epoch": ref_ms - 4 * day_ms, "reinforcement_dates": []},
        {"id": 5, "created_at_epoch": ref_ms - 60 * day_ms, "reinforcement_dates": ["2026-12-15", "2026-12-14", "2026-12-13"]},
    ]
    ranked = actr_rank(pool, count=4, alpha=1.0, today=today)
    ids = [r["id"] for r in ranked]
    assert ids[0] == 1  # recency head stays intact
    assert 5 in ids     # reinforced older note climbs past unreinforced #4
    assert ids == [1, 2, 3, 5]


def test_append_reinforcement_idempotent_and_bounded():
    d = date(2026, 12, 16)
    hist = ["2026-12-01", "2026-12-16"]
    assert append_reinforcement(hist, today=d) == hist
    long_hist = [f"2026-12-{i:02d}" for i in range(1, 11)]
    next_hist = append_reinforcement(long_hist, today=date(2026, 12, 20), max_history=10)
    assert len(next_hist) == 10
    assert next_hist[-1] == "2026-12-20"
    assert next_hist[0] == "2026-12-02"


def test_near_duplicate_exact_vs_idf_veto():
    assert exact_title_match("Fix `src/auth.ts` token check!", "fix src/auth.ts token check")
    assert not exact_title_match("C++ parser crash", "C# parser crash")
    assert not exact_title_match("...", "!!!")

    freqs = {"fix": 500, "build": 400, "pipeline": 300, "rdlp-api": 1, "rdlp-plugin": 1}
    vetoed = classify_near_duplicate(
        "fix build pipeline for rdlp-api",
        "fix build pipeline for rdlp-plugin",
        doc_freqs=freqs,
        total_docs=1000,
    )
    assert vetoed["tier"] == "none"
    assert vetoed["vetoed"] is True

    cand = classify_near_duplicate(
        "fix auth token expiry bug",
        "fix auth token expiry check",
        doc_freqs={"fix": 500, "auth": 200, "token": 200, "expiry": 150, "bug": 300, "check": 300},
        total_docs=1000,
        cosine_threshold=0.75,
        idf_veto_df=2,
    )
    assert cand["tier"] == "candidate"
    assert cand["vetoed"] is False


def test_reciprocal_rank_fusion_combines_keyword_and_semantic():
    kw = [{"id": 10, "created_at_epoch": 100}, {"id": 20, "created_at_epoch": 200}, {"id": 20, "created_at_epoch": 200}]
    vec = [{"id": 30, "created_at_epoch": 300}, {"id": 20, "created_at_epoch": 200}]
    fused = reciprocal_rank_fusion([kw, vec], k=60)
    assert [r["id"] for r in fused] == [20, 30, 10]


def test_cli_strip_tags_and_dedup():
    proc = subprocess.run(
        [sys.executable, str(_SCRIPT), "strip-tags", "--text", "ok <private>hidden</private>"],
        capture_output=True,
        text=True,
        check=True,
    )
    assert json.loads(proc.stdout)["stripped"] == "ok"

    dedup_proc = subprocess.run(
        [
            sys.executable,
            str(_SCRIPT),
            "dedup",
            "--json",
            json.dumps({"a": "Fix foo.ts cache", "b": "fix `foo.ts` cache!"}),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    assert json.loads(dedup_proc.stdout)["tier"] == "exact"
