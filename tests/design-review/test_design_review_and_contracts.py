"""Contracts and regression checks for Allcode's design-review and codebase-contracts modules."""

import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[2]
DESIGN_REVIEW = ROOT / "skills/allcode/modules/design-review"
CODEBASE_CONTRACTS = ROOT / "skills/allcode/modules/codebase-contracts"


def _norm(path: Path) -> str:
    return " ".join(path.read_text(encoding="utf-8").split())


def test_design_review_pipeline_and_adjudication_contracts() -> None:
    skill = _norm(DESIGN_REVIEW / "SKILL.md")
    lenses = _norm(DESIGN_REVIEW / "references/reviewer-lenses.md")
    standards = _norm(DESIGN_REVIEW / "references/standards.md")
    drift = _norm(DESIGN_REVIEW / "references/drift-audit.md")
    formats = _norm(DESIGN_REVIEW / "references/formats.md")
    fallback = _norm(DESIGN_REVIEW / "references/same-context-check.md")

    # Five stages & convergence rules
    for term in (
        "Initial Strategic Review",
        "Comprehension Test",
        "Critic Review",
        "Intermediate Zoom Out",
        "Implementation Readiness",
        "not run",
        "Two consecutive clean rounds",
        "Same-context review, not independent.",
    ):
        assert term in skill or term in fallback, f"Missing pipeline term: {term}"

    # Adjudication buckets & strict rules
    for bucket in ("PROPOSE FIX", "CONTEST", "ESCALATE", "DECLINE"):
        assert bucket in skill, f"Missing adjudication bucket: {bucket}"
    assert "Never contest a comprehension gap" in skill

    # TRIZ 10 patterns & no-false-compromise guard
    for pattern in (
        "Segmentation",
        "Extraction / Taking Out",
        "Preliminary Action",
        "Beforehand Cushioning",
        "Inversion",
        "Dynamics",
        "Blessing in Disguise",
        "Intermediary",
        "Self-Service",
        "Cheap Dispensables",
        "No false compromise detected",
    ):
        assert pattern in lenses, f"Missing TRIZ element: {pattern}"

    # Style calibration & structured-spec guard
    for action in ("DROP", "CALIBRATE", "RELOCATE", "KEEP"):
        assert f"`{action}`" in lenses or f"- {action}:" in lenses, f"Missing Style action: {action}"
    for token in ("SHALL", "MUST", "Requirement:", "Scenario:", "GIVEN", "WHEN", "THEN"):
        assert token in lenses, f"Missing OpenSpec syntax guard token: {token}"

    # Standards & Zero-Decision / File Boundary rule
    for std in (
        "Zoom Out Standard",
        "Feature Specification Standard",
        "Implementation Readiness Standard",
        "Heilmeier Catechism Standard",
        "Re-Implementation Standard",
        "Target Scope & File Boundary",
        "Zero-Decision Rule",
    ):
        assert std in standards, f"Missing standard element: {std}"

    # Drift audit classifications & format rules
    for item in (
        "Missing implementation",
        "Intentional deviation",
        "Unexplained deviation",
        "in-flight",
        "Code change",
        "Design correction",
        "Accept deviation",
    ):
        assert item in drift, f"Missing drift classification/action: {item}"
    assert "(ActiveScopeFiles, ReadOnlyContextFiles, RelativeRoot)" in formats


def test_codebase_contracts_scout_and_safety_contracts() -> None:
    skill = _norm(CODEBASE_CONTRACTS / "SKILL.md")
    templates = _norm(CODEBASE_CONTRACTS / "references/templates.md")
    schema = json.loads((CODEBASE_CONTRACTS / "references/worker-return.schema.json").read_text(encoding="utf-8"))

    for clause in (
        "files_read",
        "path:start-end",
        "15",
        "1,500",
        "(Documentation incomplete: scout failed: <uncovered path:start-end>)",
        "Never Execute Repository Code",
        "record verification commands without running them",
        "never a subdirectory `path`" if "never a subdirectory `path`" in skill else "never a component subdirectory `path`",
    ):
        assert clause in skill, f"Missing codebase-contracts clause: {clause}"

    assert "ALLCODE_CONTRACT_START" in templates
    assert "ALLCODE_CONTRACT_END" in templates
    assert "EGM_BLUEPRINT_START" in templates

    props = schema["properties"]
    assert "subtree_index" in props and "incomplete" in props
    assert set(props["incomplete"]["items"]["required"]) == {"path", "ranges", "reason"}


def test_new_modules_stay_harness_neutral_and_links_resolve() -> None:
    proprietary = ("invoke_subagent", "write_to_file", "replace_file_content", "CLAUDE_PLUGIN_ROOT", "spawn_agent")
    for mod in (DESIGN_REVIEW, CODEBASE_CONTRACTS):
        for md in mod.rglob("*.md"):
            text = md.read_text(encoding="utf-8")
            for term in proprietary:
                assert term not in text, f"Harness-specific symbol {term!r} leaked into {md.relative_to(ROOT)}"
            for _, target in re.findall(r"\[([^\]]+)\]\(([^)]+)\)", text):
                if target.startswith(("http://", "https://", "#")):
                    continue
                rel_file = target.split("#", 1)[0]
                if not rel_file or "${" in rel_file:
                    continue
                resolved = (md.parent / rel_file).resolve()
                assert resolved.exists(), f"Broken relative link {target!r} in {md.relative_to(ROOT)}"
