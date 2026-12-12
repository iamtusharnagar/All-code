#!/usr/bin/env python3
"""Structural and literal preservation validator for compressed markdown files.

Adapted from JuliusBrussee/caveman (`skills/caveman-compress/scripts/validate.py`)
under Apache-2.0.
"""

import re
from collections import Counter
from pathlib import Path

URL_REGEX = re.compile(r"https?://[^\s)`]+")  # a backtick is never part of a URL
FENCE_OPEN_REGEX = re.compile(r"^(\s{0,3})(`{3,}|~{3,})(.*)$")

# A line that is nothing but a fence marker plus an optional info string, at ANY
# indentation. Used ONLY to scrub leaked markers before inline-code pairing.
FENCE_MARKER_LINE_REGEX = re.compile(r"^\s*(?:`{3,}|~{3,})[^`~]*$")

MAX_REPORTED_SPAN = 60
HEADING_REGEX = re.compile(r"^(#{1,6})\s+(.*)", re.MULTILINE)
BULLET_REGEX = re.compile(r"^\s*[-*+]\s+", re.MULTILINE)
# Any list item, ordered or not. Four spaces inside a list item is the item's
# content indentation, never an indented code block.
LIST_ITEM_REGEX = re.compile(r"^\s*(?:[-*+]|\d+[.)])\s")

PATH_REGEX = re.compile(r"(?:\./|\.\./|/|[A-Za-z]:\\)[\w\-/\\\.]+|[\w\-\.]+[/\\][\w\-/\\\.]+")

# Numeric values (integers, decimals, versions, thousands-separated figures,
# unit suffixes like 60s/5ms/2x, and optional unary minus) without counting digits
# embedded inside identifiers like a11y, i18n, utf8, or sha256.
NUMBER_REGEX = re.compile(
    r"(?<![A-Za-z_\d])((?:(?:(?<!\S)|(?<=[(\[{=:,;<>|*`$]))-)?\d+(?:[.,]\d+)*)[A-Za-z]*(?!\w)"
)
VERSION_PREFIX_REGEX = re.compile(r"\bv(?=\d)", re.IGNORECASE)
ORDERED_MARKER_REGEX = re.compile(r"^(\s*)\d+([.)])(\s)", re.MULTILINE)

WORD_NUMBERS = {
    "zero": "0", "one": "1", "two": "2", "three": "3", "four": "4", "five": "5",
    "six": "6", "seven": "7", "eight": "8", "nine": "9", "ten": "10",
    "eleven": "11", "twelve": "12", "thirteen": "13", "fourteen": "14",
    "fifteen": "15", "sixteen": "16", "seventeen": "17", "eighteen": "18",
    "nineteen": "19", "twenty": "20", "thirty": "30", "forty": "40",
    "fifty": "50", "sixty": "60", "seventy": "70", "eighty": "80",
    "ninety": "90", "hundred": "100", "thousand": "1000", "million": "1000000",
    "first": "1", "second": "2", "third": "3", "fourth": "4", "fifth": "5",
    "sixth": "6", "seventh": "7", "eighth": "8", "ninth": "9", "tenth": "10",
}
WORD_NUMBER_REGEX = re.compile(r"\b(" + "|".join(WORD_NUMBERS) + r")\b", re.IGNORECASE)
TENS_WORDS = {
    "twenty": 20, "thirty": 30, "forty": 40, "fifty": 50,
    "sixty": 60, "seventy": 70, "eighty": 80, "ninety": 90,
}
ONES_WORDS = {
    "one": 1, "two": 2, "three": 3, "four": 4, "five": 5,
    "six": 6, "seven": 7, "eight": 8, "nine": 9,
    "first": 1, "second": 2, "third": 3, "fourth": 4, "fifth": 5,
    "sixth": 6, "seventh": 7, "eighth": 8, "ninth": 9,
}
COMPOUND_WORD_NUMBER_REGEX = re.compile(
    r"\b(" + "|".join(TENS_WORDS) + r")[\s-]+(" + "|".join(ONES_WORDS) + r")\b",
    re.IGNORECASE,
)
THOUSANDS_SEPARATOR_REGEX = re.compile(r"(?<=\d),(?=\d{3}(?!\d))")

# Only unambiguous paths (leading ./ ../ / or drive letter, or dotted filename
# in last component) trigger a hard error if lost; prose pairs like pros/cons
# stay warnings.
DEFINITE_PATH_REGEX = re.compile(r"^(?:\./|\.\./|/|[A-Za-z]:\\)|[^/\\]*\.[A-Za-z0-9]{1,8}$")


class ValidationResult:
    def __init__(self):
        self.is_valid = True
        self.errors = []
        self.warnings = []

    def add_error(self, msg):
        self.is_valid = False
        self.errors.append(msg)

    def add_warning(self, msg):
        self.warnings.append(msg)


def read_file(path: Path) -> str:
    return path.read_text(encoding="utf-8")


# ---------- Extractors ----------


def extract_headings(text):
    return [(level, title.strip()) for level, title in HEADING_REGEX.findall(text)]


def extract_code_blocks(text):
    """Extract fenced and 4-space-indented code blocks ordered by document position."""
    blocks = []
    lines = text.split("\n")
    i = 0
    n = len(lines)
    while i < n:
        m = FENCE_OPEN_REGEX.match(lines[i])
        if not m:
            i += 1
            continue
        start = i
        fence_char = m.group(2)[0]
        fence_len = len(m.group(2))
        open_line = lines[i]
        block_lines = [open_line]
        i += 1
        closed = False
        while i < n:
            close_m = FENCE_OPEN_REGEX.match(lines[i])
            if (
                close_m
                and close_m.group(2)[0] == fence_char
                and len(close_m.group(2)) >= fence_len
                and close_m.group(3).strip() == ""
            ):
                block_lines.append(lines[i])
                closed = True
                i += 1
                break
            block_lines.append(lines[i])
            i += 1
        if closed:
            blocks.append((start, "\n".join(block_lines)))
    ordered = sorted(blocks + extract_indented_code_blocks(text), key=lambda pair: pair[0])
    return [block_text for _, block_text in ordered]


def extract_indented_code_blocks(text):
    """Extract CommonMark 4-space-indented code blocks outside fenced blocks and lists."""
    blocks = []
    lines = text.split("\n")
    fenced = set()
    for block in extract_fenced_spans(lines):
        fenced.update(block)
    in_list = False
    previous_blank = True
    i = 0
    n = len(lines)
    while i < n:
        line = lines[i]
        stripped = line.strip()
        if i in fenced:
            in_list, previous_blank = in_list, False
            i += 1
            continue
        if not stripped:
            previous_blank = True
            i += 1
            continue
        indent = len(line) - len(line.lstrip(" \t"))
        if LIST_ITEM_REGEX.match(line):
            in_list = True
        elif indent == 0:
            in_list = False
        if not in_list and previous_blank and indent >= 4:
            start = i
            run = []
            while i < n and i not in fenced:
                current = lines[i]
                if not current.strip():
                    lookahead = i + 1
                    while lookahead < n and not lines[lookahead].strip():
                        lookahead += 1
                    if (
                        lookahead < n
                        and lookahead not in fenced
                        and len(lines[lookahead]) - len(lines[lookahead].lstrip(" \t")) >= 4
                    ):
                        run.extend(lines[i:lookahead])
                        i = lookahead
                        continue
                    break
                if len(current) - len(current.lstrip(" \t")) < 4:
                    break
                run.append(current)
                i += 1
            if run:
                blocks.append((start, "\n".join(run)))
            previous_blank = False
            continue
        previous_blank = False
        i += 1
    return blocks


def extract_fenced_spans(lines):
    """Line-index ranges covered by fenced blocks."""
    spans = []
    i = 0
    n = len(lines)
    while i < n:
        m = FENCE_OPEN_REGEX.match(lines[i])
        if not m:
            i += 1
            continue
        fence_char = m.group(2)[0]
        fence_len = len(m.group(2))
        start = i
        i += 1
        while i < n:
            close_m = FENCE_OPEN_REGEX.match(lines[i])
            if (
                close_m
                and close_m.group(2)[0] == fence_char
                and len(close_m.group(2)) >= fence_len
                and close_m.group(3).strip() == ""
            ):
                i += 1
                break
            i += 1
        spans.append(range(start, i))
    return spans


TRAILING_PUNCTUATION = ".,;:!?"


def extract_urls(text):
    return {url.rstrip(TRAILING_PUNCTUATION) for url in URL_REGEX.findall(text)}


def extract_paths(text):
    return {path.rstrip(TRAILING_PUNCTUATION) for path in PATH_REGEX.findall(text)}


def count_bullets(text):
    return len(BULLET_REGEX.findall(text))


def extract_numbers(text):
    """Extract numeric values with thousands separators normalized away."""
    scrubbed = VERSION_PREFIX_REGEX.sub(" ", ORDERED_MARKER_REGEX.sub(r"\1\2\3", text))
    return {
        THOUSANDS_SEPARATOR_REGEX.sub("", match)
        for match in NUMBER_REGEX.findall(scrubbed)
    }


def spelled_numbers(text):
    """Digits for spelled-out number words in the original text."""
    nums = {WORD_NUMBERS[match.group(1).lower()] for match in WORD_NUMBER_REGEX.finditer(text)}
    for match in COMPOUND_WORD_NUMBER_REGEX.finditer(text):
        nums.add(str(TENS_WORDS[match.group(1).lower()] + ONES_WORDS[match.group(2).lower()]))
    return nums


def extract_inline_codes(text):
    """Backtick-delimited inline spans, with fenced/indented code blocks stripped first."""
    text_without_fences = text
    for block in extract_code_blocks(text):
        text_without_fences = text_without_fences.replace(block, "", 1)
    text_without_fences = "\n".join(
        "" if FENCE_MARKER_LINE_REGEX.match(line) else line
        for line in text_without_fences.split("\n")
    )
    return [
        m.group(2)
        for m in re.finditer(r"(?<!\x60)(\x60+)(?!\x60)(.+?)(?<!\x60)\1(?!\x60)", text_without_fences, re.DOTALL)
    ]


# ---------- Validators ----------


def validate_headings(orig, comp, result):
    h1 = extract_headings(orig)
    h2 = extract_headings(comp)

    if len(h1) != len(h2):
        result.add_error(f"Heading count mismatch: {len(h1)} vs {len(h2)}")
        return

    t1 = [text for _, text in h1]
    t2 = [text for _, text in h2]
    if t1 != t2:
        lost = [t for t in t1 if t not in t2]
        added = [t for t in t2 if t not in t1]
        result.add_error(f"Heading text/order changed: lost={lost}, added={added}")
    elif h1 != h2:
        result.add_warning("Heading levels changed")


def validate_code_blocks(orig, comp, result):
    c1 = extract_code_blocks(orig)
    c2 = extract_code_blocks(comp)

    if c1 != c2:
        result.add_error("Code blocks not preserved exactly")


def validate_urls(orig, comp, result):
    u1 = extract_urls(orig)
    u2 = extract_urls(comp)

    if u1 != u2:
        result.add_error(f"URL mismatch: lost={u1 - u2}, added={u2 - u1}")


def validate_paths(orig, comp, result):
    p1 = extract_paths(orig)
    p2 = extract_paths(comp)
    lost = p1 - p2
    added = p2 - p1

    definite = {p for p in lost if DEFINITE_PATH_REGEX.search(p)}
    if definite:
        result.add_error(f"File paths lost: {sorted(definite)}")
    if (lost - definite) or added:
        result.add_warning(f"Path mismatch: lost={sorted(lost)}, added={sorted(added)}")


def validate_bullets(orig, comp, result):
    b1 = count_bullets(orig)
    b2 = count_bullets(comp)

    if b1 == 0:
        return

    diff = abs(b1 - b2) / b1
    if diff > 0.15:
        result.add_warning(f"Bullet count changed too much: {b1} -> {b2}")


def validate_numbers(orig, comp, result):
    """Flag numeric values in compressed text that were not in the original."""
    allowed = extract_numbers(orig) | spelled_numbers(orig)
    invented = sorted(extract_numbers(comp) - allowed)
    if invented:
        result.add_error(
            f"Numeric values not in the original: {', '.join(invented)} "
            "(dates, versions and numbers must be preserved exactly)"
        )


def validate_inline_codes(orig, comp, result):
    def _render_spans(spans):
        out = []
        for span in sorted(spans):
            flat = span.replace("\n", "\\n")
            if len(flat) > MAX_REPORTED_SPAN:
                flat = flat[:MAX_REPORTED_SPAN] + "…"
            out.append(repr(flat))
        return "{" + ", ".join(out) + "}"

    c1 = Counter(extract_inline_codes(orig))
    c2 = Counter(extract_inline_codes(comp))

    if c1 != c2:
        lost = set(c1.keys()) - set(c2.keys())
        added = set(c2.keys()) - set(c1.keys())
        for code, count in c1.items():
            if code in c2 and c2[code] < count:
                lost.add(f"{code} (lost {count - c2[code]} of {count} occurrences)")
        if lost:
            result.add_error(f"Inline code lost: {_render_spans(lost)}")
        if added:
            result.add_warning(f"Inline code added: {_render_spans(added)}")


# ---------- Main ----------


def validate(original_path: Path, compressed_path: Path) -> ValidationResult:
    result = ValidationResult()

    orig = read_file(original_path)
    comp = read_file(compressed_path)

    validate_headings(orig, comp, result)
    validate_code_blocks(orig, comp, result)
    validate_urls(orig, comp, result)
    validate_paths(orig, comp, result)
    validate_bullets(orig, comp, result)
    validate_inline_codes(orig, comp, result)
    validate_numbers(orig, comp, result)

    return result


# ---------- CLI ----------

if __name__ == "__main__":
    import argparse
    import sys

    parser = argparse.ArgumentParser(
        description="Validate structural and literal preservation between original and compressed markdown."
    )
    parser.add_argument("original", type=Path)
    parser.add_argument("compressed", type=Path)
    parser.add_argument("--check", action="store_true", help="Exit 1 when validation fails")
    args = parser.parse_args()

    orig = args.original.resolve()
    comp = args.compressed.resolve()

    res = validate(orig, comp)

    print(f"\nValid: {res.is_valid}")

    if res.errors:
        print("\nErrors:")
        for e in res.errors:
            print(f"  - {e}")

    if res.warnings:
        print("\nWarnings:")
        for w in res.warnings:
            print(f"  - {w}")

    if args.check and not res.is_valid:
        sys.exit(1)
