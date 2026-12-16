"""Deterministic unit and CLI tests for Allcode primary-research `web_reach.py`."""

from __future__ import annotations

import importlib.util
import json
import ssl
import sys
import urllib.error
import urllib.request
from pathlib import Path
from unittest.mock import Mock

import pytest

_ROOT = Path(__file__).resolve().parents[2]
_WEB_REACH_PATH = (
    _ROOT
    / "skills"
    / "allcode"
    / "modules"
    / "primary-research"
    / "scripts"
    / "web_reach.py"
)
_CITATIONS_PATH = (
    _ROOT
    / "skills"
    / "allcode"
    / "modules"
    / "primary-research"
    / "scripts"
    / "citations.py"
)


def _load(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, str(path))
    mod = importlib.util.module_from_spec(spec)
    assert spec is not None and spec.loader is not None
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod


wr = _load("web_reach", _WEB_REACH_PATH)
cit = _load("citations", _CITATIONS_PATH)


@pytest.mark.parametrize(
    "bad_url",
    [
        "",
        "   ",
        "file:///etc/passwd",
        "ftp://example.com/resource",
        "http://localhost:8080/admin",
        "https://127.0.0.1/secret",
        "http://[::1]:9222/json",
        "http://[::ffff:127.0.0.1]/",
        "http://169.254.169.254/latest/meta-data/",
        "http://10.0.0.1/",
        "http://192.168.1.5/",
        "https://metadata.google.internal/",
        "https://service.internal/api",
        "https://printer.local/",
        "https://intranet/path",
        "https://user:pass@example.com/",
        "https://example.com\\path",
        "https://example%2ecom/path",
        "https://example.com:65536/path",
        "https://example.com:notaport/path",
        "https://127.1/admin",
        "https://2130706433/admin",
        "https://0x7f000001/admin",
        "https://0177.0.0.1/admin",
        "https://0xA9FEA9FE/latest/meta-data/",
    ],
)
def test_normalize_public_http_url_rejects_unsafe_and_legacy_ipv4(bad_url):
    with pytest.raises(ValueError):
        wr.normalize_public_http_url(bad_url)


def test_normalize_public_http_url_accepts_public_targets():
    assert wr.normalize_public_http_url("example.com/docs?q=1") == "https://example.com/docs?q=1"
    assert wr.normalize_public_http_url("https://8.8.8.8/dns") == "https://8.8.8.8/dns"


@pytest.mark.parametrize(
    ("channel_cls", "good", "bad"),
    [
        (
            wr.TwitterChannel,
            "https://mobile.twitter.com/user/status/1",
            "https://x.com.evil.test/user/status/1",
        ),
        (
            wr.TwitterChannel,
            "https://x.com/user/status/1",
            "https://x.com@evil.test/user/status/1",
        ),
        (
            wr.XiaoHongShuChannel,
            "https://xhslink.com/a/1",
            "https://xiaohongshu.com.evil.test/explore/1",
        ),
        (
            wr.BilibiliChannel,
            "https://b23.tv/abc",
            "https://b23.tv@evil.test/abc",
        ),
        (
            wr.GitHubChannel,
            "https://api.github.com/repos/a/b",
            "https://user:pass@github.com/a/b",
        ),
        (
            wr.LinkedInChannel,
            "https://cn.linkedin.com/jobs/view/123",
            "https://linkedin.com:notaport/jobs/view/123",
        ),
    ],
)
def test_channel_host_matching_rejects_lookalikes_and_userinfo(channel_cls, good, bad):
    ch = channel_cls()
    assert ch.can_handle(good)
    assert not ch.can_handle(bad)


def test_redirect_handler_blocks_internal_redirect_and_strips_cross_origin_auth():
    handler = wr._PublicRedirectHandler()
    req = urllib.request.Request(
        "https://public.example/start",
        headers={"Authorization": "Bearer secret", "Cookie": "sid=abc"},
    )
    with pytest.raises(wr.ReachError) as exc:
        handler.redirect_request(req, None, 302, "Found", {}, "http://127.0.0.1/admin")
    assert exc.value.code == wr.BAD_INPUT

    redirected = handler.redirect_request(
        req, None, 302, "Found", {}, "https://cdn.other.example/file"
    )
    assert redirected is not None
    assert not redirected.has_header("Authorization")
    assert not redirected.has_header("Cookie")


def test_scrub_url_credentials_redacts_userinfo_bare_creds_and_query_tokens():
    raw = (
        "proxy http://user:pass@proxy.example:8080 failed; "
        "bare alice:pw@proxy.test; "
        "https://api.example/path?access_token=tok1&page=2#secret=tok2"
    )
    out = wr.scrub_url_credentials(raw)
    for leaked in ("user:pass", "alice:pw", "tok1", "tok2"):
        assert leaked not in out
    assert "http://***@proxy.example:8080" in out
    assert "***@proxy.test" in out
    assert "access_token=***" in out
    assert "secret=***" in out
    assert "page=2" in out


def test_antibot_and_readability_distinction():
    cf_block = b"Title: Just a moment...\nWarning: This page is requiring CAPTCHA.\n"
    assert wr._is_antibot_page(cf_block)
    assert not wr._is_antibot_page(b"Title: Normal Docs\n\nSome content mentioning captcha policy.")

    good_post = {
        "title": "Data Engineer",
        "text": "Build SQL pipelines. Python required.\n[Sign in to apply](https://www.linkedin.com/login)",
    }
    assert wr.is_readable_page(good_post)
    assert not wr.is_readable_page({"title": "Sign in | LinkedIn", "text": "Long body " * 20})
    assert not wr.is_readable_page({"title": "LinkedIn", "text": "Please sign in to continue."})
    assert not wr.is_readable_page({"title": "Empty", "text": "Empty"})


def test_web_channel_exa_search_and_jina_fallback_to_exa(monkeypatch):
    exa_payload = json.dumps(
        {
            "jsonrpc": "2.0",
            "id": 1,
            "result": {
                "content": [
                    {
                        "type": "text",
                        "text": (
                            "Title: Example Spec\n"
                            "URL: https://spec.example/v1\n"
                            "Published: 2026-01-01\n"
                            "Author: Alice\n"
                            "Text:\nCanonical specification body.\n"
                        ),
                    }
                ]
            },
        }
    ).encode("utf-8")

    def fake_http(url, **kwargs):
        if url == wr._EXA_MCP:
            return exa_payload
        if url.startswith("https://r.jina.ai/"):
            return b"Title: Attention Required! | Cloudflare\nRay ID: abc123\n"
        raise AssertionError(f"unexpected URL {url}")

    monkeypatch.setattr(wr, "http_request", fake_http)

    search_out = wr.run_action(wr.WebChannel(), "search", {"query": "example spec", "limit": 2})
    assert search_out["ok"] and search_out["backend"] == "exa"
    assert search_out["items"][0]["url"] == "https://spec.example/v1"
    assert search_out["items"][0]["author"] == "Alice"

    read_out = wr.run_action(wr.WebChannel(), "read", {"target": "https://spec.example/v1"})
    assert read_out["ok"] and read_out["backend"] == "exa"
    assert [a["backend"] for a in read_out["meta"]["attempts"]] == ["jina", "exa"]


def test_exa_429_maps_to_rate_limited(monkeypatch):
    err_payload = json.dumps(
        {"jsonrpc": "2.0", "id": 1, "error": {"code": 429, "message": "Too many requests"}}
    ).encode("utf-8")
    monkeypatch.setattr(wr, "http_request", lambda *a, **k: err_payload)
    out = wr.run_action(wr.WebChannel(), "search", {"query": "test"})
    assert not out["ok"]
    assert out["error"]["code"] == wr.RATE_LIMITED


def test_github_channel_fallback_and_issue_read(monkeypatch):
    monkeypatch.setattr(
        wr,
        "_gh_get",
        Mock(side_effect=wr.ReachError(wr.NEED_SETUP, "gh is not installed")),
    )

    def fake_api(path, timeout, accept="application/vnd.github+json"):
        if path == "/repos/org/repo/issues/42":
            return json.dumps(
                {
                    "title": "Fix bug",
                    "html_url": "https://github.com/org/repo/issues/42",
                    "user": {"login": "alice"},
                    "created_at": "2026-02-01T00:00:00Z",
                    "body": "Issue body",
                    "state": "open",
                    "labels": [{"name": "bug"}],
                    "comments": 1,
                }
            ).encode("utf-8")
        if path.startswith("/repos/org/repo/issues/42/comments"):
            return json.dumps(
                [{"user": {"login": "bob"}, "body": "Confirmed fix."}]
            ).encode("utf-8")
        raise AssertionError(path)

    monkeypatch.setattr(wr, "_gh_api_get", fake_api)
    out = wr.run_action(
        wr.GitHubChannel(), "read", {"target": "https://github.com/org/repo/issues/42"}
    )
    assert out["ok"] and out["backend"] == "github-api"
    assert "@bob: Confirmed fix." in out["items"][0]["text"]


def test_v2ex_validator_and_tls_eof_curl_fallback(monkeypatch):
    with pytest.raises(ValueError):
        wr._validate_v2ex_api_url("https://v2ex.com/t/123")
    with pytest.raises(ValueError):
        wr._validate_v2ex_api_url("https://evil.example/api/topics/hot.json")

    monkeypatch.setattr(
        wr,
        "http_request",
        Mock(side_effect=ssl.SSLError("UNEXPECTED_EOF_WHILE_READING")),
    )
    monkeypatch.setattr(
        wr,
        "_v2ex_curl_json",
        lambda url, timeout: [
            {
                "id": 100,
                "title": "Topic",
                "url": "https://www.v2ex.com/t/100",
                "member": {"username": "livid"},
                "created": 1700000000,
                "content": "Hello",
            }
        ],
    )
    out = wr.run_action(wr.V2EXChannel(), "hot", {"limit": 1})
    assert out["ok"] and out["items"][0]["author"] == "livid"

    monkeypatch.setattr(
        wr,
        "http_request",
        Mock(side_effect=ssl.SSLCertVerificationError("bad cert")),
    )
    bad = wr.run_action(wr.V2EXChannel(), "hot", {"limit": 1})
    assert not bad["ok"] and bad["error"]["code"] == wr.UPSTREAM_BROKEN


def test_bilibili_b23_host_validation_and_api(monkeypatch):
    opened = []
    monkeypatch.setattr(wr._PUBLIC_OPENER, "open", lambda *a, **k: opened.append(a))
    for bad in ("file:///etc/hosts#b23.tv/x", "http://127.0.0.1/b23.tv/x", "https://b23.tv.evil.test/x"):
        with pytest.raises(wr.ReachError):
            wr._bvid(bad, 1.0)
    assert opened == []

    monkeypatch.setattr(
        wr,
        "_bili_api_get",
        lambda path, timeout: {
            "bvid": "BV1xx411c7mD",
            "title": "Demo",
            "owner": {"name": "Up"},
            "pubdate": 1700000000,
            "desc": "Desc",
        },
    )
    out = wr.run_action(wr.BilibiliChannel(), "read", {"target": "BV1xx411c7mD"})
    assert out["ok"] and out["items"][0]["url"] == "https://www.bilibili.com/video/BV1xx411c7mD"


def test_xueqiu_symbol_mapping_and_tencent_quote(monkeypatch):
    assert wr._tencent_code("600519") == "sh600519"
    assert wr._tencent_code("000001") == "sz000001"
    assert wr._tencent_code("920001") == "bj920001"
    assert wr._tencent_code("00700") == "hk00700"
    assert wr._tencent_code("AAPL") == "usAAPL"

    fields = [""] * 35
    fields[1], fields[2], fields[3], fields[4], fields[5] = "贵州茅台", "600519", "1500.00", "1490.00", "1495.00"
    fields[30], fields[31], fields[32], fields[33], fields[34] = "20260101", "10.00", "0.67", "1510.00", "1485.00"
    payload = f'v_sh600519="{"~".join(fields)}";'.encode("gbk")
    monkeypatch.setattr(wr, "http_request", lambda *a, **k: payload)
    out = wr.run_action(wr.XueqiuChannel(), "quote", {"symbol": "600519"})
    assert out["ok"] and out["items"][0]["url"] == "https://xueqiu.com/S/SH600519"


def test_youtube_vtt_to_text_and_url_validation():
    vtt = (
        "WEBVTT\nKind: captions\n\n"
        "NOTE comment block\nignored text\n\n"
        "00:00:01.000 --> 00:00:03.000\n"
        "<c>Hello</c> &amp; welcome\n\n"
        "00:00:03.000 --> 00:00:05.000\n"
        "Hello & welcome\n\n"
        "00:00:05.000 --> 00:00:07.000\n"
        "Second line\n"
    )
    assert wr.vtt_to_text(vtt) == "Hello & welcome\nSecond line"
    assert wr._yt_video_url("jNQXAC9IVRw") == "https://www.youtube.com/watch?v=jNQXAC9IVRw"
    with pytest.raises(wr.ReachError):
        wr._yt_video_url("https://youtube.com.evil.test/watch?v=jNQXAC9IVRw")


def test_windows_argv_metacharacter_guard(tmp_path):
    shim = tmp_path / "tool.cmd"
    shim.write_text("@echo off\r\n", encoding="utf-8")
    with pytest.raises(wr.ReachError) as exc:
        wr._windows_argv(str(shim), ["https://example.com/?a=1&b=2"], node=None)
    assert exc.value.code == wr.BAD_INPUT


def test_public_first_scoped_search_read_and_final_error_discipline(monkeypatch):
    monkeypatch.setattr(
        wr.WebChannel,
        "_exa_search",
        lambda self, **k: [
            wr.make_item(title="Good", url="https://www.reddit.com/r/python/comments/1/post", text="Snippet"),
            wr.make_item(title="Wrong path", url="https://www.reddit.com/user/alice", text="Profile"),
            wr.make_item(title="Evil", url="https://reddit.com.evil.test/r/python/1", text="Phish"),
        ],
    )
    out = wr.run_action(wr.RedditChannel(), "search", {"query": "asyncio", "limit": 5})
    assert out["ok"] and out["backend"] == "public-web"
    assert len(out["items"]) == 1
    assert out["items"][0]["raw"]["content_scope"] == "search_results"
    assert out["items"][0]["raw"]["completeness_verified"] is False

    # Login wall in public read must return UPSTREAM_BROKEN / INSUFFICIENT_CONTENT, NOT NEED_LOGIN
    monkeypatch.setattr(
        wr.WebChannel,
        "_jina_read",
        lambda self, **k: [wr.make_item(title="Sign in | LinkedIn", url="https://www.linkedin.com/jobs/view/123", text="Please sign in")],
    )
    monkeypatch.setattr(
        wr.WebChannel,
        "_exa_read",
        lambda self, **k: [wr.make_item(title="Sign in | LinkedIn", url="https://www.linkedin.com/jobs/view/123", text="Please sign in")],
    )
    li_out = wr.run_action(
        wr.LinkedInChannel(),
        "read",
        {"target": "https://cn.linkedin.com/jobs/view/data-engineer-123"},
    )
    assert not li_out["ok"] and li_out["error"]["code"] == wr.UPSTREAM_BROKEN
    assert any(a["result"] == "INSUFFICIENT_CONTENT" for a in li_out["meta"]["attempts"])

    # Invalid LinkedIn URL fails before any network call
    fail_http = Mock(side_effect=AssertionError("should not fetch invalid URL"))
    monkeypatch.setattr(wr.WebChannel, "_jina_read", fail_http)
    bad = wr.run_action(wr.LinkedInChannel(), "read", {"target": "https://www.linkedin.com/in/person"})
    assert not bad["ok"] and bad["error"]["code"] == wr.BAD_INPUT
    fail_http.assert_not_called()

    # Final error (RATE_LIMITED) must stop without falling back to public-web
    class FakeChannel(wr.Channel):
        name = "fake"
        actions = (
            wr.Action(
                "search",
                "s",
                (wr.Param("query", "q"),),
                (("primary", "_p"),),
                public_web=("example.com/",),
            ),
        )

        def _p(self, **kwargs):
            raise wr.ReachError(wr.RATE_LIMITED, "429")

    pub_mock = Mock(side_effect=AssertionError("rate limit fell back"))
    monkeypatch.setattr(wr, "attempt_public_web", pub_mock)
    res = wr.run_action(FakeChannel(), "search", {"query": "x"})
    assert not res["ok"] and res["error"]["code"] == wr.RATE_LIMITED
    pub_mock.assert_not_called()


def test_cli_channels_and_citations_ingest_roundtrip(tmp_path, monkeypatch, capsys):
    assert wr.main(["channels"]) == 0
    payload = json.loads(capsys.readouterr().out)
    assert payload["ok"]
    names = {c["name"] for c in payload["channels"]}
    assert {"web", "github", "v2ex", "bilibili", "xueqiu", "youtube", "reddit", "twitter", "xiaohongshu", "linkedin", "boss"}.issubset(names)

    monkeypatch.setattr(
        wr.WebChannel,
        "_jina_read",
        lambda self, **k: [
            wr.make_item(title="Example", url="https://example.com/guide", text="Body text")
        ],
    )
    assert wr.main(["read", "https://example.com/guide"]) == 0
    read_json = json.loads(capsys.readouterr().out)
    assert read_json["ok"] and read_json["channel"] == "web"

    pairs = cit.urls_from_json(read_json)
    assert pairs == [("https://example.com/guide", "Example")]
    ledger = tmp_path / "ledger.json"
    entries = cit.add_sources(ledger, [u for u, _ in pairs], title=pairs[0][1])
    assert entries[0]["id"] == 1


def test_cli_subprocess_channels_and_bad_input():
    import subprocess
    import sys

    ok_proc = subprocess.run(
        [sys.executable, str(_WEB_REACH_PATH), "channels"],
        capture_output=True,
        text=True,
        check=True,
    )
    ok_data = json.loads(ok_proc.stdout)
    assert ok_data["ok"] is True

    bad_proc = subprocess.run(
        [sys.executable, str(_WEB_REACH_PATH), "read", "http://127.0.0.1/secret"],
        capture_output=True,
        text=True,
    )
    assert bad_proc.returncode == 1
    bad_data = json.loads(bad_proc.stdout)
    assert bad_data["error"]["code"] == wr.BAD_INPUT
