#!/usr/bin/env python3
"""Split and serialize YAML frontmatter in Markdown documents (PyYAML optional; pure stdlib fallback)."""

from __future__ import annotations

import re

try:
    import yaml as _yaml_mod
except ImportError:  # pragma: no cover - exercised when PyYAML is absent
    _yaml_mod = None

_FENCE = re.compile(r"^---[ \t]*(?:\r?\n|\Z)", re.MULTILINE)
_INT_RE = re.compile(r"^-?(?:0|[1-9][0-9]*)$")
_KEY_LINE_RE = re.compile(r"^([^\s:#][^:#]*?):(?:[ \t]+(.*)|[ \t]*)$")
_UNSAFE_PLAIN_RE = re.compile(r"(^$|^\s|\s$|[:]{1}\s|[#]|\n|\r|^[-\[\]{}&*!|>'\"%@`?,]|:$)")


def split(text: str) -> tuple[str, str]:
    """Return the YAML text and body as written, dropping any leading BOM. Both fences must start a line."""
    text = text.removeprefix("\ufeff")
    opening = _FENCE.match(text)
    if opening is None:
        raise ValueError("document has no frontmatter")
    closing = _FENCE.search(text, opening.end())
    if closing is None:
        raise ValueError("frontmatter is not terminated")
    return text[opening.end() : closing.start()], text[closing.end() :]


class Quoted(str):
    """Text that `dump` and `set_fields` write in double quotes."""


if _yaml_mod is not None:

    class _TypedLoader(_yaml_mod.SafeLoader):
        pass

    _TypedLoader.yaml_implicit_resolvers = {
        first: [(tag, rx) for tag, rx in resolvers if tag == "tag:yaml.org,2002:null"]
        for first, resolvers in _yaml_mod.SafeLoader.yaml_implicit_resolvers.items()
    }
    _TypedLoader.add_implicit_resolver("tag:yaml.org,2002:bool", re.compile(r"^(?:true|false)$"), list("tf"))
    _TypedLoader.add_implicit_resolver(
        "tag:yaml.org,2002:int", re.compile(r"^-?(?:0|[1-9][0-9]*)$"), list("-0123456789")
    )

    class _Dumper(_yaml_mod.SafeDumper):
        pass

    _Dumper.add_representer(
        Quoted, lambda dumper, value: dumper.represent_scalar("tag:yaml.org,2002:str", str(value), style='"')
    )

    class _FlowLists(_Dumper):
        pass

    _FlowLists.add_representer(
        list, lambda dumper, value: dumper.represent_sequence("tag:yaml.org,2002:seq", value, flow_style=True)
    )

    def _yaml_load(text: str, typed: bool) -> dict:
        try:
            fields = _yaml_mod.load(text, Loader=_TypedLoader if typed else _yaml_mod.BaseLoader)
        except _yaml_mod.YAMLError as exc:
            raise ValueError(str(exc)) from exc
        if fields is None:
            return {}
        if not isinstance(fields, dict):
            raise ValueError("frontmatter must be a YAML mapping")
        return fields

    def _yaml_dump(fields: dict, flow_lists: bool) -> str:
        dumper = _FlowLists if flow_lists else _Dumper
        return _yaml_mod.dump(fields, Dumper=dumper, sort_keys=False, allow_unicode=True, width=float("inf"))

else:

    def _strip_comment(raw: str) -> str:
        if not raw:
            return ""
        if raw.startswith("#"):
            return ""
        # Strip inline `# comment` only outside quotes when preceded by whitespace.
        in_single = False
        in_double = False
        i = 0
        while i < len(raw):
            ch = raw[i]
            if ch == "\\" and in_double and i + 1 < len(raw):
                i += 2
                continue
            if ch == "'" and not in_double:
                if in_single and i + 1 < len(raw) and raw[i + 1] == "'":
                    i += 2
                    continue
                in_single = not in_single
            elif ch == '"' and not in_single:
                in_double = not in_double
            elif ch == "#" and not in_single and not in_double and i > 0 and raw[i - 1].isspace():
                return raw[:i].rstrip()
            i += 1
        return raw.rstrip()

    def _parse_quoted(raw: str) -> str:
        quote = raw[0]
        if quote == '"':
            out: list[str] = []
            i = 1
            while i < len(raw):
                ch = raw[i]
                if ch == "\\":
                    if i + 1 >= len(raw):
                        raise ValueError("unterminated escape in double-quoted scalar")
                    nxt = raw[i + 1]
                    escapes = {"n": "\n", "r": "\r", "t": "\t", "\\": "\\", '"': '"', "/": "/"}
                    out.append(escapes.get(nxt, nxt))
                    i += 2
                    continue
                if ch == '"':
                    rest = raw[i + 1 :].strip()
                    if rest and not rest.startswith("#"):
                        raise ValueError(f"unexpected trailing characters after quoted string: {rest!r}")
                    return "".join(out)
                out.append(ch)
                i += 1
            raise ValueError("unterminated double-quoted string")
        out_s: list[str] = []
        i = 1
        while i < len(raw):
            ch = raw[i]
            if ch == "'":
                if i + 1 < len(raw) and raw[i + 1] == "'":
                    out_s.append("'")
                    i += 2
                    continue
                rest = raw[i + 1 :].strip()
                if rest and not rest.startswith("#"):
                    raise ValueError(f"unexpected trailing characters after quoted string: {rest!r}")
                return "".join(out_s)
            out_s.append(ch)
            i += 1
        raise ValueError("unterminated single-quoted string")

    def _parse_flow_list(raw: str, typed: bool) -> list:
        if not raw.startswith("[") or not raw.endswith("]"):
            raise ValueError(f"unterminated or malformed flow sequence: {raw!r}")
        inner = raw[1:-1].strip()
        if not inner:
            return []
        items: list[str] = []
        buf: list[str] = []
        in_single = False
        in_double = False
        depth = 0
        i = 0
        while i < len(inner):
            ch = inner[i]
            if ch == "\\" and in_double and i + 1 < len(inner):
                buf.extend((ch, inner[i + 1]))
                i += 2
                continue
            if ch == "'" and not in_double:
                in_single = not in_single
                buf.append(ch)
            elif ch == '"' and not in_single:
                in_double = not in_double
                buf.append(ch)
            elif not in_single and not in_double:
                if ch in "[{":
                    depth += 1
                    buf.append(ch)
                elif ch in "]}":
                    depth -= 1
                    if depth < 0:
                        raise ValueError(f"unbalanced brackets in flow sequence: {raw!r}")
                    buf.append(ch)
                elif ch == "," and depth == 0:
                    part = "".join(buf).strip()
                    if not part:
                        raise ValueError(f"empty item in flow sequence: {raw!r}")
                    items.append(part)
                    buf = []
                else:
                    buf.append(ch)
            else:
                buf.append(ch)
            i += 1
        if in_single or in_double or depth != 0:
            raise ValueError(f"unterminated quote or bracket in flow sequence: {raw!r}")
        tail = "".join(buf).strip()
        if tail:
            items.append(tail)
        return [_parse_value(item, typed) for item in items]

    def _parse_value(raw: str, typed: bool):
        val = _strip_comment(raw.strip())
        if not val:
            return None if typed else ""
        if val[0] in ('"', "'"):
            return _parse_quoted(val)
        if val.startswith("["):
            return _parse_flow_list(val, typed)
        if val.startswith("{"):
            if val == "{}":
                return {}
            raise ValueError(f"nested or invalid flow mapping in frontmatter: {val!r}")
        if val.startswith("]"):
            raise ValueError(f"unexpected closing bracket: {val!r}")
        if re.search(r":(?:\s|$)", val):
            raise ValueError(f"mapping values are not allowed in plain scalar: {val!r}")
        if typed:
            if val in ("null", "~"):
                return None
            if val == "true":
                return True
            if val == "false":
                return False
            if _INT_RE.match(val):
                return int(val)
        return val

    def _yaml_load(text: str, typed: bool) -> dict:
        if not text.strip():
            return {}
        lines = text.splitlines()
        out: dict = {}
        i = 0
        while i < len(lines):
            line = lines[i]
            stripped = line.strip()
            if not stripped or stripped.startswith("#"):
                i += 1
                continue
            if line[0] in " \t-":
                raise ValueError(f"unexpected indentation or sequence outside mapping key: {line!r}")
            m = _KEY_LINE_RE.match(line)
            if not m:
                raise ValueError(f"invalid frontmatter mapping entry: {line!r}")
            key = m.group(1).strip()
            if (key.startswith('"') and key.endswith('"')) or (key.startswith("'") and key.endswith("'")):
                key = _parse_quoted(key)
            rhs = (m.group(2) or "").strip()
            rhs_clean = _strip_comment(rhs)
            if rhs_clean == "":
                # Peek ahead for indented block sequence or scalar continuation.
                j = i + 1
                items: list = []
                saw_list = False
                while j < len(lines):
                    nxt = lines[j]
                    nxt_strip = nxt.strip()
                    if not nxt_strip or nxt_strip.startswith("#"):
                        j += 1
                        continue
                    if re.match(r"^[ \t]*-[ \t]*(.*)$", nxt):
                        saw_list = True
                        item_raw = re.match(r"^[ \t]*-[ \t]*(.*)$", nxt).group(1)
                        items.append(_parse_value(item_raw, typed))
                        j += 1
                        continue
                    if nxt[0] in " \t":
                        raise ValueError(f"nested mappings are unsupported under {key!r}: {nxt!r}")
                    break
                if saw_list:
                    out[key] = items
                    i = j
                    continue
                out[key] = None if typed else ""
                i += 1
                continue
            out[key] = _parse_value(rhs, typed)
            i += 1
        return out

    def _quote_double(s: str) -> str:
        escaped = (
            s.replace("\\", "\\\\")
            .replace('"', '\\"')
            .replace("\n", "\\n")
            .replace("\r", "\\r")
            .replace("\t", "\\t")
        )
        return f'"{escaped}"'

    def _format_scalar(val) -> str:
        if isinstance(val, Quoted):
            return _quote_double(str(val))
        if val is None:
            return "null"
        if isinstance(val, bool):
            return "true" if val else "false"
        if isinstance(val, int):
            return str(val)
        s = str(val)
        if _UNSAFE_PLAIN_RE.search(s) or s in ("true", "false", "null", "~") or _INT_RE.match(s):
            return _quote_double(s)
        return s

    def _yaml_dump(fields: dict, flow_lists: bool) -> str:
        lines: list[str] = []
        for k, v in fields.items():
            key_str = _format_scalar(str(k)) if _UNSAFE_PLAIN_RE.search(str(k)) else str(k)
            if isinstance(v, list):
                if flow_lists or not v:
                    rendered = ", ".join(_format_scalar(x) for x in v)
                    lines.append(f"{key_str}: [{rendered}]\n")
                else:
                    lines.append(f"{key_str}:\n")
                    for item in v:
                        lines.append(f"- {_format_scalar(item)}\n")
            elif isinstance(v, dict):
                raise ValueError("nested mappings cannot be serialized in stdlib fallback")
            else:
                lines.append(f"{key_str}: {_format_scalar(v)}\n")
        return "".join(lines)


def load(text: str, typed: bool = False) -> dict:
    """Load a YAML mapping with scalar values kept as text by default. Raise ValueError on invalid input."""
    return _yaml_load(text, typed=typed)


def dump(fields: dict, flow_lists: bool = False) -> str:
    """Return a fenced YAML block ending in a newline, each list on one line when `flow_lists`."""
    return f"---\n{_yaml_dump(fields, flow_lists=flow_lists)}---\n"


def _key(entry: str) -> str | None:
    if entry.startswith("#"):
        return None
    try:
        return next(iter(load(entry)), None)
    except ValueError:
        return None


def set_fields(text: str, fields: dict, remove: tuple[str, ...] = ()) -> str:
    """Return the YAML text with each top-level entry rewritten and `remove` dropped."""
    entries: list[str] = []
    for line in text.splitlines(keepends=True):
        if entries and (not line.strip() or line[0] in " \t-"):
            if line.strip() and len(entries) > 1 and _key(entries[-1]) is None:
                comment = entries.pop()
                entries[-1] += comment
            entries[-1] += line
        else:
            entries.append(line)
    present = {_key(entry) for entry in entries}
    order = list(fields)
    out, written = [], set()
    for entry in entries:
        key = _key(entry)
        if key in remove:
            continue
        if key not in fields:
            out.append(entry if entry.endswith("\n") else entry + "\n")
            continue
        out.append(_yaml_dump({key: fields[key]}, flow_lists=True))
        written.add(key)
        for new in order[order.index(key) + 1 :]:
            if new in present:
                break
            out.append(_yaml_dump({new: fields[new]}, flow_lists=True))
            written.add(new)
    out += [_yaml_dump({key: value}, flow_lists=True) for key, value in fields.items() if key not in written]
    result = "".join(out)
    try:
        after = load(result)
    except ValueError:
        after = None
    if after is None or any(key not in after for key in fields) or any(key in after for key in remove):
        raise ValueError("frontmatter cannot be rewritten field by field")
    return result
