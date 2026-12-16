"""Tests for writing-skills scripts/skill_metrics.py."""

import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "skills/allcode/modules/writing-skills/scripts"))
import skill_metrics  # noqa: E402


def test_count_tokens_deterministic_across_files(tmp_path: Path):
    f1 = tmp_path / "SKILL.md"
    f1.write_text("---\nname: demo\n---\n\n# Demo\n\nFollow steps.\n", encoding="utf-8")
    f2 = tmp_path / "notes.md"
    f2.write_text("Some short reference note.\n", encoding="utf-8")

    out = skill_metrics.cmd_count([tmp_path])
    assert out["total"]["files"] == 2
    assert out["total"]["tokens"] > 0
    assert out["total"]["bytes"] == f1.stat().st_size + f2.stat().st_size
    assert out["method"] in ("tiktoken", "fallback")


def test_prepass_detects_long_paragraphs_duplication_and_broken_links(tmp_path: Path):
    para = "\n".join(f"Prose sentence number {i} continuing without structure." for i in range(9))
    dup = (
        "Validate every external payload against the strict schema first.\n"
        "Reject unknown keys before normalization starts running here.\n"
        "Log the exact offending field name when rejecting bad data.\n"
        "Never fall back silently to empty defaults on parse errors."
    )
    (tmp_path / "SKILL.md").write_text(
        f"---\nname: sample\n---\n\n# Sample\n\n{para}\n\n{dup}\n\nSee [missing](references/missing.md).\n",
        encoding="utf-8",
    )
    refs = tmp_path / "references"
    refs.mkdir()
    (refs / "guide.md").write_text(f"# Guide\n\n{dup}\n", encoding="utf-8")

    out = skill_metrics.cmd_prepass(tmp_path)
    assert len(out["long_paragraphs"]) == 1
    assert out["long_paragraphs"][0]["file"] == "SKILL.md"
    assert len(out["repeated_passages"]) >= 1
    assert out["broken_links"] == [{"file": "SKILL.md", "line": 22, "target": "references/missing.md"}]


def test_cut_check_guards_frontmatter_links_and_protected_sections(tmp_path: Path):
    before = tmp_path / "before"
    after = tmp_path / "after"
    before.mkdir()
    after.mkdir()

    base_text = (
        "---\nname: demo\ndescription: keeps working\n---\n\n"
        "# Demo\n\n## Core Guard\n\nNever delete data silently.\n\n"
        "## Wordy Filler\n\nThis long filler explains obvious background context.\n"
        "See [ref](references/ok.md).\n"
    )
    (before / "SKILL.md").write_text(base_text, encoding="utf-8")
    (before / "references").mkdir()
    (before / "references" / "ok.md").write_text("# OK\n", encoding="utf-8")

    # Good prune: trims filler while preserving frontmatter, Core Guard, and link.
    (after / "SKILL.md").write_text(
        "---\nname: demo\ndescription: keeps working\n---\n\n"
        "# Demo\n\n## Core Guard\n\nNever delete data silently.\n\n"
        "## Wordy Filler\n\nShort note. See [ref](references/ok.md).\n",
        encoding="utf-8",
    )
    (after / "references").mkdir()
    (after / "references" / "ok.md").write_text("# OK\n", encoding="utf-8")

    clean = skill_metrics.cmd_cut_check(before, after, protect=["SKILL.md#Core Guard"])
    assert clean["missing"] == []
    assert clean["lost"] == []
    assert clean["tokens"]["delta"] < 0

    # Bad prune: mutates frontmatter and drops Core Guard.
    (after / "SKILL.md").write_text(
        "---\nname: changed\ndescription: keeps working\n---\n\n# Demo\n",
        encoding="utf-8",
    )
    dirty = skill_metrics.cmd_cut_check(before, after, protect=["SKILL.md#Core Guard"])
    assert dirty["lost"] == ["SKILL.md"]
    by_path = {entry["path"]: entry for entry in dirty["files"]}
    assert "frontmatter" in by_path["SKILL.md"]["lost"]
    assert "protected:Core Guard" in by_path["SKILL.md"]["lost"]
    assert "link:references/ok.md" in by_path["SKILL.md"]["lost"]


def test_cut_check_unknown_protect_section_errors(tmp_path: Path):
    before = tmp_path / "b"
    after = tmp_path / "a"
    before.mkdir()
    after.mkdir()
    (before / "SKILL.md").write_text("# Only Heading\n", encoding="utf-8")
    (after / "SKILL.md").write_text("# Only Heading\n", encoding="utf-8")

    with pytest.raises(ValueError, match="section not found"):
        skill_metrics.cmd_cut_check(before, after, protect=["SKILL.md#Missing"])
