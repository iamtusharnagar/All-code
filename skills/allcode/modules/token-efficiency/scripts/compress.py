#!/usr/bin/env python3
"""Allcode Markdown Compression Orchestrator.

Adapted from JuliusBrussee/caveman (`skills/caveman-compress/scripts/compress.py`)
under Apache-2.0, rebranded for Allcode (`ALLCODE_COMPRESS_*` with legacy
`CAVEMAN_COMPRESS_*` env and backup-collision fallback).
"""

import contextlib
import errno
import hashlib
import json
import os
from os import environ
import re
import shutil
import stat
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import List, Optional, Tuple

_IS_WINDOWS = os.name == "nt" or sys.platform == "win32"
_O_NOFOLLOW = getattr(os, "O_NOFOLLOW", 0)

if _IS_WINDOWS:
    import msvcrt
else:
    import fcntl

for _stream in (sys.stdout, sys.stderr):
    try:
        _stream.reconfigure(errors="replace")
    except Exception:
        pass

FENCE_LINE_REGEX = re.compile(r"^\s{0,3}(`{3,}|~{3,})")

FRONTMATTER_REGEX = re.compile(
    r"\A(---\r?\n.*?\r?\n---\r?\n)(.*)", re.DOTALL
)


def split_frontmatter(text: str):
    """Split YAML frontmatter from body. Returns (frontmatter, body)."""
    m = FRONTMATTER_REGEX.match(text)
    if m:
        return m.group(1), m.group(2)
    return "", text


SENSITIVE_BASENAME_REGEX = re.compile(
    r"(?ix)^("
    r"\.env(\..+)?"
    r"|\.netrc"
    r"|\.(npmrc|pypirc|pgpass|s3cfg|boto)"
    r"|credentials(\..+)?"
    r"|secrets?(\..+)?"
    r"|passwords?(\..+)?"
    r"|id_(rsa|dsa|ecdsa|ed25519)(\.pub)?"
    r"|authorized_key[s]"
    r"|known_hosts"
    r"|.*\.(pem|key|p12|pfx|crt|cer|jks|keystore|asc|gpg)"
    r")$"
)

SENSITIVE_PATH_COMPONENTS = frozenset({
    ".ssh", ".aws", ".gnupg", ".kube", ".docker",
    "credential", "credentials", "secret", "secrets",
})

SENSITIVE_NAME_TOKENS = (
    "secret", "credential", "password", "passwd",
    "apikey", "accesskey", "token", "privatekey",
)

CREDENTIAL_PATTERNS = (
    ("private key block", re.compile(r"-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----")),
    ("AWS access key", re.compile(r"\b(?:AKIA|ASIA)[0-9A-Z]{16}\b")),
    ("GitHub token", re.compile(r"\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{60,})")),
    ("GitLab token", re.compile(r"\bglpat-[A-Za-z0-9_-]{20,}")),
    ("Anthropic API key", re.compile(r"\bsk-ant-[A-Za-z0-9_-]{32,}")),
    ("OpenAI API key", re.compile(r"\bsk-(?:proj-|svcacct-|admin-)?[A-Za-z0-9_-]{40,}")),
    ("Slack token", re.compile(r"\bxox[abposr]-[A-Za-z0-9-]{10,}")),
    ("Google API key", re.compile(r"\bAIza[0-9A-Za-z_-]{35}\b")),
    ("Stripe live key", re.compile(r"\b[rs]k_live_[0-9A-Za-z]{24,}")),
    ("npm token", re.compile(r"\bnpm_[A-Za-z0-9]{36}\b")),
)


def find_credential(text: str) -> Optional[Tuple[str, int]]:
    """Return (kind, 1-based line number) of first credential-shaped string, else None."""
    for lineno, line in enumerate(text.split("\n"), start=1):
        for kind, pattern in CREDENTIAL_PATTERNS:
            if pattern.search(line):
                return kind, lineno
    return None


def _state_base_dir(kind: str, app_name: str = "allcode-compress") -> Path:
    """Platform-aware base dir for backups and locks outside the source tree."""
    if _IS_WINDOWS:
        local_appdata = os.environ.get("LOCALAPPDATA")
        base = Path(local_appdata) if local_appdata else Path.home() / "AppData" / "Local"
    else:
        xdg = os.environ.get("XDG_DATA_HOME")
        base = Path(xdg) if xdg else Path.home() / ".local" / "share"
    return base / app_name / kind


def backup_dir_for(filepath: Path) -> Path:
    """Out-of-tree backup dir keyed on the file's resolved parent path."""
    parent = Path(filepath).resolve().parent
    digest = hashlib.sha256(str(parent).encode("utf-8")).hexdigest()[:12]
    return _state_base_dir("backups") / f"{parent.name or 'root'}-{digest}"


def legacy_backup_dir_for(filepath: Path) -> Path:
    """Legacy parent-name-only backup dir (read-only collision guard)."""
    return _state_base_dir("backups") / Path(filepath).resolve().parent.name


def _legacy_caveman_backup_paths(filepath: Path) -> Tuple[Path, Path]:
    """Pre-Allcode caveman-compress backup paths (read-only collision guard)."""
    resolved = Path(filepath).resolve()
    parent = resolved.parent
    digest = hashlib.sha256(str(parent).encode("utf-8")).hexdigest()[:12]
    filename = resolved.stem + ".original.md"
    hashed = _state_base_dir("backups", "caveman-compress") / f"{parent.name or 'root'}-{digest}" / filename
    unhashed = _state_base_dir("backups", "caveman-compress") / parent.name / filename
    return hashed, unhashed


LOCK_WAIT_SECONDS = 900
LOCK_POLL_INTERVAL = 1.0


class LockTimeoutError(TimeoutError):
    """Raised when another process holds the compress lock past LOCK_WAIT_SECONDS."""


def lock_path_for(filepath: Path) -> Path:
    """Cross-session lock path derived from backup_dir_for."""
    resolved = filepath.resolve()
    backup_path = backup_dir_for(resolved) / (resolved.stem + ".original.md")
    digest = hashlib.sha256(str(backup_path).encode("utf-8")).hexdigest()[:16]
    return _state_base_dir("locks") / f"{digest}.lock"


def _try_lock_nonblocking(fd: int) -> None:
    if _IS_WINDOWS:
        try:
            msvcrt.locking(fd, msvcrt.LK_NBLCK, 1)
        except OSError as e:
            if e.errno != errno.EACCES:
                raise
            raise BlockingIOError(str(e)) from e
    else:
        fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)


def _unlock(fd: int) -> None:
    try:
        if _IS_WINDOWS:
            msvcrt.locking(fd, msvcrt.LK_UNLCK, 1)
        else:
            fcntl.flock(fd, fcntl.LOCK_UN)
    except OSError:
        pass


@contextlib.contextmanager
def file_lock(filepath: Path):
    """Cross-session exclusive OS lock on filepath's resolved identity."""
    lock_path = lock_path_for(filepath)
    lock_dir = lock_path.parent
    if lock_dir.is_symlink():
        raise OSError(f"Refusing to use lock directory through a symlink: {lock_dir}")
    lock_dir.mkdir(parents=True, exist_ok=True)
    if not _IS_WINDOWS:
        with contextlib.suppress(OSError):
            os.chmod(lock_dir, 0o700)
    if lock_path.is_symlink():
        raise OSError(f"Refusing to open lock file through a symlink: {lock_path}")
    fd = os.open(lock_path, os.O_CREAT | os.O_RDWR | _O_NOFOLLOW, 0o600)
    try:
        if os.fstat(fd).st_size == 0:
            os.write(fd, b"\0")
        os.lseek(fd, 0, 0)
        deadline = time.monotonic() + LOCK_WAIT_SECONDS
        printed_waiting = False
        while True:
            try:
                _try_lock_nonblocking(fd)
                break
            except BlockingIOError:
                if time.monotonic() >= deadline:
                    raise LockTimeoutError(
                        f"Another allcode-compress run appears to be compressing {filepath} "
                        f"(lock: {lock_path}). Giving up after {LOCK_WAIT_SECONDS}s — retry once "
                        "it finishes."
                    ) from None
                if not printed_waiting:
                    print(f"Waiting for another compression run to finish with {filepath}...", flush=True)
                    printed_waiting = True
                time.sleep(LOCK_POLL_INTERVAL)
            except OSError as e:
                if e.errno in (errno.EOPNOTSUPP, errno.ENOSYS):
                    print(f"⚠️ {lock_dir}'s filesystem doesn't support file locking — proceeding without cross-session coordination.", flush=True)
                    break
                raise
        try:
            yield
        finally:
            _unlock(fd)
    finally:
        os.close(fd)


def is_sensitive_path(filepath: Path) -> bool:
    """Heuristic denylist for files that must never be shipped to an external provider."""
    name = filepath.name
    if SENSITIVE_BASENAME_REGEX.match(name):
        return True
    normalized_parts = {
        re.sub(r"[_\-\s.]", "", part.lower()) for part in filepath.parts
    }
    if normalized_parts & SENSITIVE_PATH_COMPONENTS:
        return True
    return any(
        token in part
        for part in normalized_parts
        for token in SENSITIVE_NAME_TOKENS
    )


def strip_llm_wrapper(text: str) -> str:
    """Strip an outer ```markdown ... ``` fence when it wraps the entire output."""
    lines = text.split("\n")
    first, last = 0, len(lines) - 1
    while first < len(lines) and not lines[first].strip():
        first += 1
    while last > first and not lines[last].strip():
        last -= 1
    if first >= last:
        return text
    opener = FENCE_LINE_REGEX.match(lines[first])
    closer = FENCE_LINE_REGEX.match(lines[last])
    if not opener or not closer:
        return text
    marker = opener.group(1)
    if closer.group(1)[0] != marker[0] or len(closer.group(1)) < len(marker):
        return text
    if lines[last].strip() != closer.group(1):
        return text
    for line in lines[first + 1:last]:
        inner = FENCE_LINE_REGEX.match(line)
        if inner and inner.group(1)[0] == marker[0] and len(inner.group(1)) >= len(marker):
            return text
    return "\n".join(lines[first + 1:last])


def write_text_atomic(path: Path, text: str, newline: str = "\n") -> None:
    """Write text to path atomically as UTF-8, preserving original line endings."""
    if newline != "\n":
        text = text.replace("\r\n", "\n").replace("\n", newline)
    write_bytes_atomic(path, text.encode("utf-8"))


def write_bytes_atomic(path: Path, data: bytes) -> None:
    """Write bytes to path atomically, preserving permission bits."""
    fd, tmp_name = tempfile.mkstemp(
        dir=str(path.parent), prefix=path.name + ".", suffix=".tmp"
    )
    tmp_path = Path(tmp_name)
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
        if path.exists():
            os.chmod(tmp_path, stat.S_IMODE(path.stat().st_mode))
        os.replace(tmp_path, path)
    except Exception:
        try:
            tmp_path.unlink()
        except OSError:
            pass
        raise


def read_source(filepath: Path) -> tuple[str, str, bytes]:
    """Read a source file strictly as UTF-8, returning (text, line_terminator, raw_bytes)."""
    raw = filepath.read_bytes()
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError as e:
        raise ValueError(
            f"Refusing to compress {filepath}: not valid UTF-8 "
            f"(byte 0x{raw[e.start]:02x} at offset {e.start}). "
            "Compression rewrites the file in place, and any byte this tool "
            "cannot decode would be destroyed by the round trip. "
            "Convert the file to UTF-8 first."
        ) from None
    crlf = text.count("\r\n")
    newline = "\r\n" if crlf * 2 > text.count("\n") else "\n"
    return text.replace("\r\n", "\n").replace("\r", "\n"), newline, raw


def first_nonblank_line(text: str) -> str:
    """Return the first non-blank line, stripped."""
    for line in text.splitlines():
        if line.strip():
            return line.strip()
    return ""


def _write_target(filepath: Path, text: str | bytes, backup_path: Path, newline: str = "\n") -> None:
    try:
        if isinstance(text, bytes):
            write_bytes_atomic(filepath, text)
        else:
            write_text_atomic(filepath, text, newline)
    except Exception:
        print(f"❌ Write to {filepath} failed. Original preserved at backup: {backup_path}")
        raise


from .detect import should_compress
from .validate import validate

MAX_RETRIES = 2
MAX_FILE_SIZE_BYTES = 500_000
MAX_FILE_SIZE_LABEL = "500KB"

ENV_ANTHROPIC_API_KEY = "ANTHROPIC_API_KEY"
ENV_COMPRESS_PROVIDER = "ALLCODE_COMPRESS_PROVIDER"
LEGACY_ENV_COMPRESS_PROVIDER = "CAVEMAN_COMPRESS_PROVIDER"
ENV_COMPRESS_MODEL = "ALLCODE_COMPRESS_MODEL"
LEGACY_ENV_COMPRESS_MODEL = "CAVEMAN_COMPRESS_MODEL"
ENV_FALLBACK_MODEL = "ALLCODE_MODEL"
LEGACY_ENV_FALLBACK_MODEL = "CAVEMAN_MODEL"
ENV_COMPRESS_ENDPOINT = "ALLCODE_COMPRESS_ENDPOINT"
LEGACY_ENV_COMPRESS_ENDPOINT = "CAVEMAN_COMPRESS_ENDPOINT"
ENV_COMPRESS_API_KEY = "ALLCODE_COMPRESS_API_KEY"
LEGACY_ENV_COMPRESS_API_KEY = "CAVEMAN_COMPRESS_API_KEY"
ENV_MAX_OUTPUT_TOKENS = "ALLCODE_MAX_OUTPUT_TOKENS"
LEGACY_ENV_MAX_OUTPUT_TOKENS = "CAVEMAN_MAX_OUTPUT_TOKENS"

PROVIDER_CLAUDE = "claude"
PROVIDER_ANTHROPIC = "anthropic"
PROVIDER_OPENCODE = "opencode"
PROVIDER_CODEX = "codex"
PROVIDER_OPENAI_COMPAT = "openai-compat"
SUPPORTED_PROVIDERS = frozenset({
    PROVIDER_CLAUDE,
    PROVIDER_ANTHROPIC,
    PROVIDER_OPENCODE,
    PROVIDER_CODEX,
    PROVIDER_OPENAI_COMPAT,
})
DEFAULT_OPENAI_COMPAT_ENDPOINT = "http://localhost:11434/v1"

DEFAULT_CLAUDE_MODEL = "claude-sonnet-4-6"
CLAUDE_CLI = "claude"
CLAUDE_PRINT_ARG = "--print"
CLAUDE_SETTING_SOURCES_ARG = "--setting-sources"
CLAUDE_STRICT_MCP_ARG = "--strict-mcp-config"
OPENCODE_CLI = "opencode"
CODEX_CLI = "codex"
CODEX_DISABLED_FEATURES = (
    "shell_tool", "hooks", "plugins", "apps", "view_image", "multi_agent",
    "code_mode", "code_mode_host", "skill_search", "skill_mcp_dependency_install",
    "goals", "memories", "browser_use", "computer_use", "artifact",
    "workspace_dependencies",
)
OPENCODE_RUN_ARG = "run"
OPENCODE_STANDALONE_ARG = "--standalone"
OPENCODE_FILE_ARG = "--file"
OPENCODE_AGENT_ARG = "--agent"
OPENCODE_AGENT = "allcode-compress"
MODEL_ARG = "--model"
OPENCODE_PROMPT_PREFIX = ".allcode-compress-prompt-"
OPENCODE_PROMPT_SUFFIX = ".md"
OPENCODE_PROMPT_MESSAGE = "Follow the attached prompt exactly. Return only the final answer."
OPENCODE_PERMISSION_DENY = {"*": "deny"}

MAX_OUTPUT_TOKENS = 64000


def _env_first(*names: str) -> Optional[str]:
    for name in names:
        val = os.environ.get(name)
        if val is not None and val.strip():
            return val
    return None


def resolve_max_output_tokens() -> int:
    raw = (_env_first(ENV_MAX_OUTPUT_TOKENS, LEGACY_ENV_MAX_OUTPUT_TOKENS) or "").strip()
    if not raw:
        return MAX_OUTPUT_TOKENS
    try:
        value = int(raw)
    except ValueError:
        raise RuntimeError(
            f"{ENV_MAX_OUTPUT_TOKENS} must be a positive integer, got {raw!r}."
        ) from None
    if value < 1:
        raise RuntimeError(
            f"{ENV_MAX_OUTPUT_TOKENS} must be a positive integer, got {raw!r}."
        )
    return value


def _is_smaller_than_body(candidate_body: str, body: str) -> bool:
    """True when candidate_body actually compresses body."""
    candidate_len = len(candidate_body.strip())
    body_len = len(body.strip())
    if candidate_len >= body_len:
        print(
            "❌ Compression aborted: output is not smaller than input "
            f"({candidate_len} >= {body_len} chars)."
        )
        return False
    return True


CLAUDE_CALL_TIMEOUT_SECONDS = LOCK_WAIT_SECONDS // (MAX_RETRIES + 1)


# ---------- LLM Calls ----------


class AnthropicSdkUnavailable(RuntimeError):
    """Raised when the explicitly selected Anthropic SDK is unavailable."""


def configured_provider() -> str:
    provider = (
        _env_first(ENV_COMPRESS_PROVIDER, LEGACY_ENV_COMPRESS_PROVIDER) or PROVIDER_CLAUDE
    ).strip().lower()
    if provider not in SUPPORTED_PROVIDERS:
        supported = ", ".join(sorted(SUPPORTED_PROVIDERS))
        raise ValueError(
            f"Unsupported compress provider: {provider}. "
            f"Supported providers: {supported}"
        )
    return provider


def configured_model(default_model: Optional[str] = None) -> Optional[str]:
    model = (
        _env_first(
            ENV_COMPRESS_MODEL,
            LEGACY_ENV_COMPRESS_MODEL,
            ENV_FALLBACK_MODEL,
            LEGACY_ENV_FALLBACK_MODEL,
        )
        or default_model
    )
    if model is None:
        return None
    return model.strip() or None


def run_cli(
    binary_name: str,
    args: List[str],
    stdin_prompt: Optional[str] = None,
    extra_env: Optional[dict] = None,
) -> str:
    binary = shutil.which(binary_name) or binary_name
    command = [binary, *args]
    run_kwargs = {
        "text": True,
        "capture_output": True,
        "check": True,
        "encoding": "utf-8",
        "errors": "replace",
        "timeout": CLAUDE_CALL_TIMEOUT_SECONDS,
    }
    if stdin_prompt is not None:
        run_kwargs["input"] = stdin_prompt
    if extra_env:
        run_kwargs["env"] = {**environ, **extra_env}
    try:
        result = subprocess.run(command, **run_kwargs)
        return strip_llm_wrapper(result.stdout.strip())
    except FileNotFoundError as error:
        raise RuntimeError(f"{binary_name} CLI not found on PATH") from error
    except subprocess.CalledProcessError as error:
        stderr = error.stderr.strip() if error.stderr else "no stderr"
        raise RuntimeError(f"{binary_name} call failed:\n{stderr}") from error
    except subprocess.TimeoutExpired as error:
        raise RuntimeError(
            f"{binary_name} CLI call timed out after "
            f"{CLAUDE_CALL_TIMEOUT_SECONDS}s "
            "(stalled network, or an auth prompt with no TTY to answer it)"
        ) from error


def call_anthropic_sdk(prompt: str) -> str:
    api_key = os.environ.get(ENV_ANTHROPIC_API_KEY)
    if not api_key:
        raise RuntimeError(
            f"{ENV_ANTHROPIC_API_KEY} is required for provider "
            f"'{PROVIDER_ANTHROPIC}'"
        )
    try:
        import anthropic
    except ImportError as error:
        raise AnthropicSdkUnavailable(
            f"anthropic package is required for provider '{PROVIDER_ANTHROPIC}'"
        ) from error

    max_output_tokens = resolve_max_output_tokens()
    client = anthropic.Anthropic(
        api_key=api_key,
        timeout=CLAUDE_CALL_TIMEOUT_SECONDS,
    )
    with client.messages.stream(
        model=configured_model(DEFAULT_CLAUDE_MODEL),
        max_tokens=max_output_tokens,
        messages=[{"role": "user", "content": prompt}],
    ) as stream:
        message = stream.get_final_message()
    if message.stop_reason == "max_tokens":
        raise RuntimeError(
            f"Claude output hit the {max_output_tokens}-token cap, so the result is incomplete. "
            "Split the file into smaller parts and compress each one."
        )
    text = next(
        (
            block.text
            for block in message.content
            if getattr(block, "type", None) == "text"
        ),
        "",
    )
    return strip_llm_wrapper(text.strip())


def call_claude_cli(prompt: str) -> str:
    args = []
    model = configured_model()
    if model:
        args.extend([MODEL_ARG, model])
    args.extend([
        CLAUDE_PRINT_ARG,
        CLAUDE_SETTING_SOURCES_ARG,
        "",
        CLAUDE_STRICT_MCP_ARG,
    ])
    return run_cli(CLAUDE_CLI, args, prompt)


def call_codex_cli(prompt: str) -> str:
    """Use Codex's saved login and final-message file in an isolated temp dir."""
    binary = shutil.which(CODEX_CLI)
    if binary is None:
        raise RuntimeError("codex CLI not found on PATH. Install Codex CLI, then run `codex login`.")
    with tempfile.TemporaryDirectory(prefix="allcode-compress-codex-") as tmp:
        workdir = Path(tmp).resolve()
        output_path = workdir / "response.md"
        args = [
            binary, "exec", "--ignore-user-config", "--strict-config", "--ephemeral",
            "--skip-git-repo-check",
            "--output-last-message", str(output_path),
            "-c", 'approval_policy="never"',
            "-c", 'default_permissions="allcode-compress"',
            "-c", 'permissions.allcode-compress.filesystem={":root"="deny"}',
            "-c", "permissions.allcode-compress.network.enabled=false",
            "-c", "project_doc_max_bytes=0",
            "-c", 'web_search="disabled"',
        ]
        for feature in CODEX_DISABLED_FEATURES:
            args.extend(["--disable", feature])
        model = configured_model()
        if model:
            args.extend([MODEL_ARG, model])
        args.append("-")
        try:
            subprocess.run(
                args, input=prompt, text=True, capture_output=True, check=True,
                encoding="utf-8", errors="replace", timeout=CLAUDE_CALL_TIMEOUT_SECONDS,
                cwd=str(workdir),
            )
        except FileNotFoundError:
            raise RuntimeError(
                "codex CLI not found on PATH. Install Codex CLI, then run `codex login`."
            ) from None
        except subprocess.CalledProcessError as error:
            raise RuntimeError(
                f"codex exec failed (exit code {error.returncode}). Run `codex login` "
                "if unauthenticated; check your model and access, and use Codex CLI 0.166.0 or newer. "
                "Compression requires isolated configuration and permission-profile support."
            ) from None
        except subprocess.TimeoutExpired:
            raise RuntimeError(
                f"codex CLI call timed out after {CLAUDE_CALL_TIMEOUT_SECONDS}s. "
                "Check your connection and `codex login` session, then retry."
            ) from None
        try:
            response = output_path.read_text(encoding="utf-8")
        except (OSError, UnicodeError):
            raise RuntimeError(
                "codex exec did not write a readable final response. Check your Codex CLI version and retry."
            ) from None
        response = strip_llm_wrapper(response.strip())
        if not response.strip():
            raise RuntimeError("codex exec returned an empty final response. Check your Codex session and retry.")
        return response


def call_opencode_cli(prompt: str) -> str:
    args = [OPENCODE_RUN_ARG]
    model = configured_model()
    if model:
        args.extend([MODEL_ARG, model])
    args.extend([OPENCODE_AGENT_ARG, OPENCODE_AGENT])
    args.append(OPENCODE_STANDALONE_ARG)
    try:
        config = json.loads(os.environ.get("OPENCODE_CONFIG_CONTENT") or "{}")
    except ValueError:
        config = None
    if not isinstance(config, dict):
        raise RuntimeError(
            "OPENCODE_CONFIG_CONTENT must be a strict JSON object (no comments or "
            "trailing commas) so compress can add its tool-deny rule; fix or unset it."
        )
    agents = config.get("agent") or {}
    if not isinstance(agents, dict):
        raise RuntimeError(
            'OPENCODE_CONFIG_CONTENT "agent" must be a JSON object so compress '
            "can add its tool-deny agent; fix or unset it."
        )
    config["permission"] = OPENCODE_PERMISSION_DENY
    config["agent"] = {
        **agents,
        OPENCODE_AGENT: {"permission": OPENCODE_PERMISSION_DENY},
    }
    extra_env = {"OPENCODE_CONFIG_CONTENT": json.dumps(config)}

    prompt_path = None
    try:
        with tempfile.NamedTemporaryFile(
            "w",
            encoding="utf-8",
            prefix=OPENCODE_PROMPT_PREFIX,
            suffix=OPENCODE_PROMPT_SUFFIX,
            delete=False,
        ) as prompt_file:
            prompt_path = Path(prompt_file.name)
            prompt_file.write(prompt)
        args.extend(
            [OPENCODE_FILE_ARG, str(prompt_path), OPENCODE_PROMPT_MESSAGE]
        )
        return run_cli(OPENCODE_CLI, args, extra_env=extra_env)
    finally:
        if prompt_path is not None:
            try:
                prompt_path.unlink(missing_ok=True)
            except OSError:
                print(
                    f"warning: could not delete temporary opencode prompt {prompt_path}",
                    file=sys.stderr,
                )


def call_openai_compat(prompt: str) -> str:
    """POST to any OpenAI-compatible /chat/completions endpoint via stdlib urllib."""
    model = configured_model()
    if not model:
        raise RuntimeError(
            f"{ENV_COMPRESS_MODEL} is required for provider '{PROVIDER_OPENAI_COMPAT}'"
        )
    base = (
        _env_first(ENV_COMPRESS_ENDPOINT, LEGACY_ENV_COMPRESS_ENDPOINT)
        or DEFAULT_OPENAI_COMPAT_ENDPOINT
    ).rstrip("/")
    body = {"model": model, "messages": [{"role": "user", "content": prompt}], "stream": False}
    request = urllib.request.Request(
        f"{base}/chat/completions",
        data=json.dumps(body).encode("utf-8"),
        headers={"Content-Type": "application/json"},
    )
    api_key = _env_first(ENV_COMPRESS_API_KEY, LEGACY_ENV_COMPRESS_API_KEY)
    if api_key:
        request.add_unredirected_header("Authorization", f"Bearer {api_key}")
    try:
        with urllib.request.urlopen(request, timeout=CLAUDE_CALL_TIMEOUT_SECONDS) as response:
            raw = response.read()
    except urllib.error.HTTPError as error:
        detail = error.read().decode("utf-8", "replace")[:500]
        raise RuntimeError(
            f"{PROVIDER_OPENAI_COMPAT} call failed: HTTP {error.code}: {detail}"
        ) from error
    except OSError as error:
        reason = getattr(error, "reason", error)
        raise RuntimeError(f"{PROVIDER_OPENAI_COMPAT} call to {base} failed: {reason}") from error
    try:
        choice = json.loads(raw)["choices"][0]
        content = choice["message"].get("content")
    except (ValueError, KeyError, IndexError, TypeError, AttributeError):
        detail = raw.decode("utf-8", "replace")[:500]
        raise RuntimeError(
            f"{PROVIDER_OPENAI_COMPAT} call to {base} returned an unexpected response: {detail}"
        ) from None
    if choice.get("finish_reason") == "length":
        raise RuntimeError(
            f"{PROVIDER_OPENAI_COMPAT} output hit the server's token cap, so the result is "
            "incomplete. Split the file into smaller parts and compress each one."
        )
    return strip_llm_wrapper((content or "").strip())


def call_claude(prompt: str) -> str:
    """Send a prompt to the configured compression provider."""
    provider = configured_provider()
    if provider == PROVIDER_CODEX:
        return call_codex_cli(prompt)
    if provider == PROVIDER_OPENCODE:
        return call_opencode_cli(prompt)
    if provider == PROVIDER_OPENAI_COMPAT:
        return call_openai_compat(prompt)
    if provider == PROVIDER_ANTHROPIC:
        return call_anthropic_sdk(prompt)
    if os.environ.get(ENV_ANTHROPIC_API_KEY):
        try:
            return call_anthropic_sdk(prompt)
        except AnthropicSdkUnavailable:
            pass
    return call_claude_cli(prompt)


def build_compress_prompt(original: str) -> str:
    return f"""
Compress this markdown into terse, low-token format.

STRICT RULES:
- Do NOT modify anything inside ``` code blocks
- Do NOT modify anything inside a 4-space-indented code block either — those are code too, and they are validated
- Do NOT modify anything inside inline backticks
- Do NOT add new ``` fences around content that is not already fenced, even if it looks like code or JSON
- Do NOT create, remove, reword or promote headings; keep existing # headings exactly
- Do NOT convert XML-like tags (e.g. <example>, <section>) into headings or other markdown; leave them as plain text
- Preserve ALL URLs exactly
- Preserve ALL headings exactly
- Preserve file paths, commands, negations (not/never/no/only/except), numbers, and units
- Return ONLY the compressed markdown body, with no preface, commentary, or YAML frontmatter — do NOT wrap the entire output in a ```markdown fence or any other fence. Inner code blocks from the original stay as-is; do not add a new outer fence around the whole file.
- Output ends where the input ends: no appended summary, notes, "untouched" section, or trailing commentary, and no new --- or *** break to introduce one
- Keep the verb that carries each instruction: "Do X", "Run Y", "Never Z" stay orders. A fragment is fine, a verbless noun phrase is not

Only compress natural language prose. Never restructure, add formatting, or improve organization.

TEXT:
{original}
"""


def build_fix_prompt(original: str, compressed: str, errors: List[str]) -> str:
    errors_str = "\n".join(f"- {e}" for e in errors)
    return f"""You are fixing a compressed markdown file. Specific validation errors were found.

CRITICAL RULES:
- DO NOT recompress or rephrase the file
- ONLY fix the listed errors — leave everything else exactly as-is
- The ORIGINAL is provided as reference only (to restore missing content)
- Preserve terse style in all untouched sections

ERRORS TO FIX:
{errors_str}

HOW TO FIX:
- Missing URL: find it in ORIGINAL, restore it exactly where it belongs in COMPRESSED
- Code block mismatch: find the exact code block in ORIGINAL, restore it in COMPRESSED
- Heading mismatch: restore the exact heading text from ORIGINAL into COMPRESSED
- Do not touch any section not mentioned in the errors

ORIGINAL (reference only):
{original}

COMPRESSED (fix this):
{compressed}

Return ONLY the fixed compressed markdown body. No preface, commentary, YAML frontmatter, or explanation.
"""


CODE_MARKER_PREFIX = "@@ALLCODE_PRESERVED_CODE_"
FENCE_OPEN_RE = re.compile(r"^[ ]{0,3}(`{3,}|~{3,})(?:[^\r\n]*)$")
NOCOMPRESS_OPEN_RE = re.compile(r"^[ ]{0,3}<!--\s*nocompress\s*-->\s*$", re.IGNORECASE)
NOCOMPRESS_CLOSE_RE = re.compile(r"^[ ]{0,3}<!--\s*/nocompress\s*-->\s*$", re.IGNORECASE)
HTML_COMMENT_OPEN_RE = re.compile(r"^[ ]{0,3}<!--")


def mask_code_blocks(text: str) -> Tuple[str, List[Tuple[str, str]]]:
    """Replace fenced/indented code, <!-- nocompress --> regions, and HTML comments with opaque markers."""
    if CODE_MARKER_PREFIX in text:
        raise ValueError("Input contains reserved Allcode code-preservation marker")
    lines = text.splitlines(keepends=True)
    out: List[str] = []
    blocks: List[Tuple[str, str]] = []
    i = 0
    while i < len(lines):
        line_without_newline = lines[i].rstrip("\r\n")
        nocompress = NOCOMPRESS_OPEN_RE.match(line_without_newline)
        fence = not nocompress and FENCE_OPEN_RE.match(line_without_newline)
        indented = bool(line_without_newline) and (
            line_without_newline.startswith("    ") or line_without_newline.startswith("\t")
        )
        comment = (
            not nocompress and not fence and not indented
            and HTML_COMMENT_OPEN_RE.match(line_without_newline)
        )
        if not nocompress and not fence and not indented and not comment:
            out.append(lines[i])
            i += 1
            continue

        start = i
        if comment:
            after_open = line_without_newline[line_without_newline.index("<!--") + 4:]
            i += 1
            if "-->" not in after_open:
                while i < len(lines) and "-->" not in lines[i]:
                    i += 1
                i = min(i + 1, len(lines))
        elif nocompress:
            i += 1
            while i < len(lines) and not NOCOMPRESS_CLOSE_RE.match(lines[i].rstrip("\r\n")):
                i += 1
            if i == len(lines):
                raise ValueError(f"unclosed <!-- nocompress --> region starting at line {start + 1}")
            i += 1
        elif fence:
            fence_run = fence.group(1)
            close_re = re.compile(
                rf"^[ ]{{0,3}}{re.escape(fence_run[0])}{{{len(fence_run)},}}[ \t]*$"
            )
            i += 1
            while i < len(lines):
                if close_re.match(lines[i].rstrip("\r\n")):
                    i += 1
                    break
                i += 1
        else:
            i += 1
            while i < len(lines):
                candidate = lines[i].rstrip("\r\n")
                if not candidate or candidate.startswith("    ") or candidate.startswith("\t"):
                    i += 1
                    continue
                break

        block = "".join(lines[start:i])
        marker = f"{CODE_MARKER_PREFIX}{len(blocks)}_{hashlib.sha256(block.encode('utf-8')).hexdigest()[:16]}@@"
        blocks.append((marker, block))
        newline = "\r\n" if block.endswith("\r\n") else "\n" if block.endswith("\n") else ""
        out.append(marker + newline)
    return "".join(out), blocks


def restore_code_blocks(text: str, blocks: List[Tuple[str, str]]) -> str:
    """Restore markers exactly; fail closed if provider removed, copied, or altered one."""
    restored = text
    for marker, block in blocks:
        if restored.count(marker) != 1:
            raise ValueError(
                f"Provider changed preserved code marker {marker}; refusing to write"
            )
        if marker + "\r\n" in restored:
            restored = restored.replace(marker + "\r\n", block, 1)
        elif marker + "\n" in restored:
            restored = restored.replace(marker + "\n", block, 1)
        else:
            restored = restored.replace(marker, block, 1)
    if CODE_MARKER_PREFIX in restored:
        raise ValueError("Provider returned an unknown Allcode code-preservation marker")
    return restored


def _frontmatter_block_count(masked_body: str) -> int:
    """Count mapping-shaped delimiter blocks outside preserved code."""
    lines = masked_body.splitlines()
    delimiters = [i for i, line in enumerate(lines) if line == "---"]
    count = 0
    for start, end in zip(delimiters, delimiters[1:]):
        content = [line for line in lines[start + 1:end] if line.strip()]
        key_value = re.compile(r"^[A-Za-z_][A-Za-z0-9_.-]*:(\s.*)?$")
        if content and key_value.match(content[0]) and all(
            key_value.match(line) or line[0].isspace() or line.startswith("- ")
            for line in content[1:]
        ):
            count += 1
    return count


_THEMATIC_BREAK_RE = re.compile(r"^(?:-{3,}|\*{3,}|_{3,})$")


def _thematic_break_count(masked_body: str) -> int:
    return sum(
        1 for line in masked_body.splitlines()
        if _THEMATIC_BREAK_RE.match(line.strip())
    )


def _body_candidate_error(original_masked: str, candidate_masked: str) -> str:
    anchor = first_nonblank_line(original_masked)
    if anchor.startswith(("#", CODE_MARKER_PREFIX)) and first_nonblank_line(candidate_masked) != anchor:
        return "output does not start with the original body's first line (possible preamble leak)"
    if _frontmatter_block_count(candidate_masked) > _frontmatter_block_count(original_masked):
        return "output added YAML frontmatter to the markdown body"
    if _thematic_break_count(candidate_masked) > _thematic_break_count(original_masked):
        return (
            "output added a thematic break the original did not have "
            "(possible appended commentary or notes section)"
        )
    return ""


# ---------- Core Logic ----------


def compress_file(filepath: Path) -> bool:
    filepath = filepath.resolve()

    if not filepath.exists():
        raise FileNotFoundError(f"File not found: {filepath}")
    if filepath.stat().st_size > MAX_FILE_SIZE_BYTES:
        raise ValueError(
            f"File too large to compress safely (max {MAX_FILE_SIZE_LABEL}): "
            f"{filepath}"
        )

    if is_sensitive_path(filepath):
        raise ValueError(
            f"Refusing to compress {filepath}: filename looks sensitive "
            "(credentials, keys, secrets, or known private paths). "
            "Compression sends file contents to the configured LLM provider. "
            "Rename the file if this is a false positive."
        )

    with file_lock(filepath):
        backup_path = backup_dir_for(filepath) / (filepath.stem + ".original.md")
        had_backup = backup_path.exists()
        run = {"live_write_started": False}
        try:
            return _compress_file_locked(filepath, run)
        except BaseException:
            filepath.with_name(filepath.name + ".allcode-staged").unlink(missing_ok=True)
            if not had_backup and not run["live_write_started"]:
                backup_path.unlink(missing_ok=True)
            raise


def _compress_file_locked(filepath: Path, run: dict) -> bool:
    print(f"Processing: {filepath}")

    if not should_compress(filepath):
        print("Skipping (not natural language)")
        return False

    original_text, newline, original_raw = read_source(filepath)
    backup_dir = backup_dir_for(filepath)
    backup_path = backup_dir / (filepath.stem + ".original.md")

    if not original_text.strip():
        print("❌ Refusing to compress: file is empty or whitespace-only.")
        return False

    credential = find_credential(original_text)
    if credential is not None:
        kind, lineno = credential
        raise ValueError(
            f"Refusing to compress {filepath}: line {lineno} looks like a {kind}. "
            "Compression sends the file's text to the configured LLM provider. "
            "Move the secret out of this file (an env var or secret manager), then rerun."
        )

    if backup_path.exists():
        print(f"⚠️ Backup already exists: {backup_path}")
        print(f"   It holds the uncompressed original of an earlier run on {filepath.name}.")
        print("Aborting to prevent data loss.")
        print(f"   To restore it:     cp '{backup_path}' '{filepath}'")
        print(f"   To start over:     mv '{backup_path}' '{backup_path}.kept'")
        print("   Do not just delete it — rerunning would then store the ALREADY")
        print("   COMPRESSED text as the new original, losing the uncompressed version.")
        return False

    legacy_backup = legacy_backup_dir_for(filepath) / (filepath.stem + ".original.md")
    if legacy_backup.exists():
        print(f"⚠️ A backup from an older install exists: {legacy_backup}")
        print("   Older versions keyed backups on the parent directory's name only,")
        print(f"   so that file is the original of SOME {filepath.parent.name}/{filepath.name}")
        print("   on this machine — possibly this one, possibly another project's.")
        print("Aborting to prevent data loss.")
        print("   Check its contents, then move it out of the way to proceed:")
        print(f"     mv '{legacy_backup}' '{legacy_backup}.kept'")
        print("   Backups written from now on are keyed on the file's full path and")
        print(f"   will land in {backup_path.parent}")
        return False

    legacy_cm_hashed, legacy_cm_unhashed = _legacy_caveman_backup_paths(filepath)
    if legacy_cm_hashed.exists():
        print(f"⚠️ Backup already exists (legacy caveman-compress slot): {legacy_cm_hashed}")
        print("Aborting to prevent overwriting an already-compressed file.")
        print(f"   To restore it:     cp '{legacy_cm_hashed}' '{filepath}'")
        print(f"   To start over:     mv '{legacy_cm_hashed}' '{legacy_cm_hashed}.kept'")
        return False
    if legacy_cm_unhashed.exists():
        print(f"⚠️ A backup from an older caveman-compress exists: {legacy_cm_unhashed}")
        print("   Check its contents, then move it out of the way to proceed:")
        print(f"     mv '{legacy_cm_unhashed}' '{legacy_cm_unhashed}.kept'")
        return False

    frontmatter, body = split_frontmatter(original_text)
    if frontmatter:
        print(f"Detected YAML frontmatter ({len(frontmatter)} chars) — preserving verbatim")

    if not body.strip():
        print("❌ Refusing to compress: body is empty after frontmatter removal.")
        return False

    provider = configured_provider()
    print(f"Compressing with {provider}...")
    masked_body, code_blocks = mask_code_blocks(body)
    masked_compressed = call_claude(build_compress_prompt(masked_body))
    if masked_compressed is None or not masked_compressed.strip():
        print(f"❌ Compression aborted: {provider} returned an empty response.")
        print("   Original file is untouched (no backup created).")
        return False
    body_error = _body_candidate_error(masked_body, masked_compressed)
    if body_error:
        print(f"❌ Compression aborted: {body_error}.")
        print("   Original file is untouched (no backup created).")
        return False
    try:
        compressed_body = restore_code_blocks(masked_compressed, code_blocks)
    except ValueError as error:
        print(f"❌ Compression aborted: {error}")
        print("   Original file is untouched (no backup created).")
        return False

    if compressed_body is None or not compressed_body.strip():
        print(f"❌ Compression aborted: {provider} returned an empty response.")
        print("   Original file is untouched (no backup created).")
        return False

    if compressed_body.strip() == body.strip():
        print("❌ Compression aborted: output is identical to input.")
        print(f"   Likely causes: {provider} refused, returned the prompt verbatim, or the file is")
        print("   already compressed. Original file is untouched (no backup created).")
        return False

    if not _is_smaller_than_body(compressed_body, body):
        print("   Original file is untouched (no backup created).")
        return False

    compressed = frontmatter + compressed_body

    backup_dir.mkdir(parents=True, exist_ok=True)
    write_bytes_atomic(backup_path, original_raw)
    if backup_path.read_bytes() != original_raw:
        print(f"❌ Backup write verification failed: {backup_path}")
        print("   In-memory original differs from on-disk backup. Aborting before touching the input file.")
        try:
            backup_path.unlink()
        except OSError:
            pass
        return False

    staging_path = filepath.with_name(filepath.name + ".allcode-staged")
    for attempt in range(MAX_RETRIES):
        print(f"\nValidation attempt {attempt + 1}")

        _write_target(staging_path, compressed, backup_path, newline)
        result = validate(backup_path, staging_path)

        if result.is_valid:
            print("Validation passed")
            for warning in result.warnings:
                print(f"   ⚠️ {warning}")
            run["live_write_started"] = True
            _write_target(filepath, compressed, backup_path, newline)
            staging_path.unlink(missing_ok=True)
            return True

        print("❌ Validation failed:")
        for err in result.errors:
            print(f"   - {err}")

        if attempt == MAX_RETRIES - 1:
            staging_path.unlink(missing_ok=True)
            backup_path.unlink(missing_ok=True)
            print("Failed after retries: original left untouched")
            return False

        print(f"Fixing with {provider}...")
        fixed = call_claude(
            build_fix_prompt(body, compressed_body, result.errors)
        )

        if fixed is None or not fixed.strip():
            print(f"❌ Fix attempt aborted: {provider} returned an empty response.")
            print("   Skipping this attempt.")
            continue

        try:
            masked_fixed, _ = mask_code_blocks(fixed)
        except ValueError as error:
            print(f"❌ Fix attempt aborted: {error}")
            continue
        body_error = _body_candidate_error(masked_body, masked_fixed)
        if body_error:
            print(f"❌ Fix attempt aborted: {body_error}.")
            print("   Skipping this attempt.")
            continue
        fixed_body = fixed
        if not _is_smaller_than_body(fixed_body, body):
            print("   Skipping this attempt.")
            continue

        if any(block.rstrip("\n") not in fixed_body for _, block in code_blocks):
            print("❌ Fix attempt aborted: output changed a preserved code or <!-- nocompress --> block.")
            print("   Skipping this attempt.")
            continue

        compressed_body = fixed_body
        compressed = frontmatter + compressed_body

    return False
