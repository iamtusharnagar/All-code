#!/usr/bin/env python3
"""Offline static GitHub Actions CI auditor (CI-01..CI-14 subset + action pinning).

Pure-stdlib, read-only, zero network calls. Adapted from garrytan/gstack's
ci-audit workflow (MIT). Runtime metrics (CI-00, CI-02, CI-03, CI-07, CI-13)
require live API/billing data and are reported in caveats.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Dict, List, Optional, Tuple

SEVERITY_RANK = {"none": 99, "low": 1, "medium": 2, "high": 3}

PREMIUM_RUNNER_RE = re.compile(r"(?:-(?:32|64|96|128)-?cores?|large|xlarge|gpu)", re.IGNORECASE)
FULL_SHA_RE = re.compile(r"^[0-9a-f]{40}$", re.IGNORECASE)
SEMVER_TAG_RE = re.compile(r"^v?\d+(?:\.\d+){0,2}(?:-[0-9A-Za-z.-]+)?$")
MUTABLE_REF_RE = re.compile(r"^(?:main|master|head|dev|develop|latest)$", re.IGNORECASE)
SLEEP_RE = re.compile(r"\bsleep\s+\d+", re.IGNORECASE)
INSTALL_RE = re.compile(r"\b(?:npm\s+ci|npm\s+install|pnpm\s+install|yarn\s+install|pip\s+install|poetry\s+install|bundle\s+install|cargo\s+build)\b", re.IGNORECASE)
FAST_INSTALL_RE = re.compile(r"\b(?:bun\s+install|uv\s+(?:pip|sync))\b|RUNNER_TEMP", re.IGNORECASE)
LINT_JOB_RE = re.compile(r"(?:lint|format|fmt|typecheck|tsc|prettier|eslint|ruff)", re.IGNORECASE)
HEAVY_JOB_RE = re.compile(r"(?:build|test|e2e|integration|deploy|package)", re.IGNORECASE)


def parse_workflow(text: str) -> Dict:
    """Lightweight indentation-aware parser for GitHub Actions workflow YAML."""
    lines = text.splitlines()
    has_pr_trigger = False
    has_concurrency = False
    has_cancel = False
    jobs: Dict[str, Dict] = {}

    section = ""
    cur_job: Optional[str] = None
    in_steps = False
    cur_step: Optional[Dict] = None
    in_with = False
    in_job_outputs = False
    in_needs_list = False

    for raw in lines:
        stripped = raw.split("#", 1)[0].rstrip() if "#" in raw and "${{" not in raw else raw.rstrip()
        if not stripped.strip():
            continue
        indent = len(stripped) - len(stripped.lstrip(" "))
        content = stripped.strip()

        if indent == 0:
            cur_job = None
            cur_step = None
            in_steps = False
            in_with = False
            in_job_outputs = False
            in_needs_list = False
            if content.startswith("on:"):
                section = "on"
                if "pull_request" in content:
                    has_pr_trigger = True
            elif content.startswith("concurrency:"):
                section = "concurrency"
                has_concurrency = True
            elif content.startswith("jobs:"):
                section = "jobs"
            else:
                section = content.split(":", 1)[0]
            continue

        if section == "on" and "pull_request" in content:
            has_pr_trigger = True
            continue

        if section == "concurrency" and "cancel-in-progress:" in content:
            if "true" in content.split(":", 1)[1].lower():
                has_cancel = True
            continue

        if section != "jobs":
            continue

        if indent == 2 and content.endswith(":") and not content.startswith("-"):
            cur_job = content[:-1].strip()
            jobs[cur_job] = {
                "runs_on": "",
                "timeout_minutes": None,
                "needs": [],
                "has_outputs": False,
                "steps": [],
            }
            in_steps = False
            in_with = False
            in_job_outputs = False
            in_needs_list = False
            cur_step = None
            continue

        if cur_job is None:
            continue
        job = jobs[cur_job]

        if indent == 4:
            in_with = False
            in_job_outputs = False
            in_needs_list = False
            cur_step = None
            in_steps = False
            if content.startswith("runs-on:"):
                job["runs_on"] = content.split(":", 1)[1].strip()
            elif content.startswith("timeout-minutes:"):
                val = content.split(":", 1)[1].strip()
                try:
                    job["timeout_minutes"] = int(val)
                except ValueError:
                    job["timeout_minutes"] = -1
            elif content.startswith("outputs:"):
                in_job_outputs = True
                job["has_outputs"] = True
            elif content.startswith("needs:"):
                rhs = content.split(":", 1)[1].strip()
                if not rhs:
                    in_needs_list = True
                elif rhs.startswith("[") and rhs.endswith("]"):
                    job["needs"] = [x.strip() for x in rhs[1:-1].split(",") if x.strip()]
                else:
                    job["needs"] = [rhs]
            elif content.startswith("steps:"):
                in_steps = True
            continue

        if in_needs_list and indent >= 6 and content.startswith("- "):
            job["needs"].append(content[2:].strip())
            continue
        if in_job_outputs and indent >= 6:
            job["has_outputs"] = True
            continue

        if not in_steps:
            continue

        if indent == 6 and content.startswith("- "):
            cur_step = {"uses": "", "run": "", "with": {}}
            job["steps"].append(cur_step)
            in_with = False
            rest = content[2:].strip()
            if rest.startswith("uses:"):
                cur_step["uses"] = rest.split(":", 1)[1].strip().strip("'\"")
            elif rest.startswith("run:"):
                cur_step["run"] = rest.split(":", 1)[1].strip()
            continue

        if cur_step is None:
            continue
        if indent == 8:
            in_with = False
            if content.startswith("uses:"):
                cur_step["uses"] = content.split(":", 1)[1].strip().strip("'\"")
            elif content.startswith("run:"):
                cur_step["run"] = content.split(":", 1)[1].strip()
            elif content.startswith("with:"):
                in_with = True
        elif indent >= 10:
            if in_with and ":" in content:
                k, v = content.split(":", 1)
                cur_step["with"][k.strip()] = v.strip().strip("'\"")
            elif cur_step.get("run") in ("|", ">", "|-", ">-"):
                cur_step["run"] += " " + content

    return {
        "has_pr_trigger": has_pr_trigger,
        "has_concurrency": has_concurrency,
        "has_cancel": has_cancel,
        "jobs": jobs,
    }


def is_unpinned_action(uses: str) -> bool:
    if not uses or uses.startswith("./") or uses.startswith("docker://"):
        return False
    if "@" not in uses:
        return True
    ref = uses.rsplit("@", 1)[1].strip()
    if FULL_SHA_RE.match(ref):
        return False
    if MUTABLE_REF_RE.match(ref):
        return True
    return not SEMVER_TAG_RE.match(ref)


def audit_workflow(rel_path: str, text: str) -> List[Dict]:
    wf = parse_workflow(text)
    findings: List[Dict] = []

    if wf["has_pr_trigger"] and not (wf["has_concurrency"] and wf["has_cancel"]):
        findings.append(
            {
                "id": "CI-06",
                "severity": "medium",
                "file": rel_path,
                "job": "*",
                "message": "PR workflow lacks concurrency group with cancel-in-progress: true.",
            }
        )

    jobs = wf["jobs"]
    for job_name, job in jobs.items():
        runner = job["runs_on"]
        is_premium = bool(PREMIUM_RUNNER_RE.search(runner))
        if is_premium:
            findings.append(
                {
                    "id": "CI-01",
                    "severity": "medium",
                    "file": rel_path,
                    "job": job_name,
                    "message": f"Job uses large/premium runner '{runner}'.",
                }
            )

        timeout = job["timeout_minutes"]
        if timeout is None or timeout <= 0:
            findings.append(
                {
                    "id": "CI-11",
                    "severity": "high" if is_premium else "medium",
                    "file": rel_path,
                    "job": job_name,
                    "message": "Job is missing a positive timeout-minutes value.",
                }
            )

        if LINT_JOB_RE.search(job_name) and job["needs"]:
            heavy_deps = [d for d in job["needs"] if HEAVY_JOB_RE.search(d)]
            if heavy_deps and all(not jobs.get(d, {}).get("has_outputs") for d in heavy_deps):
                findings.append(
                    {
                        "id": "CI-12",
                        "severity": "low",
                        "file": rel_path,
                        "job": job_name,
                        "message": f"Lint/typecheck job waits on {', '.join(heavy_deps)} without outputs.",
                    }
                )

        has_cache_step = False
        for step in job["steps"]:
            uses = step["uses"]
            if "actions/cache" in uses or step["with"].get("cache"):
                has_cache_step = True
            if uses and is_unpinned_action(uses):
                findings.append(
                    {
                        "id": "CI-PIN",
                        "severity": "high",
                        "file": rel_path,
                        "job": job_name,
                        "message": f"Third-party action '{uses}' is not pinned to a release tag or commit SHA.",
                    }
                )
            if "actions/checkout" in uses and step["with"].get("fetch-depth") == "0" and wf["has_pr_trigger"]:
                findings.append(
                    {
                        "id": "CI-10",
                        "severity": "medium",
                        "file": rel_path,
                        "job": job_name,
                        "message": "PR job uses fetch-depth: 0; verify full history is required.",
                    }
                )
            run_cmd = step["run"]
            if run_cmd and SLEEP_RE.search(run_cmd) and wf["has_pr_trigger"]:
                findings.append(
                    {
                        "id": "CI-04",
                        "severity": "high" if is_premium else "medium",
                        "file": rel_path,
                        "job": job_name,
                        "message": "PR job contains a sleep command; replace with bounded readiness polling if possible.",
                    }
                )

        has_slow_install = any(
            INSTALL_RE.search(s["run"]) and not FAST_INSTALL_RE.search(s["run"])
            for s in job["steps"]
            if s["run"]
        )
        if has_slow_install and not has_cache_step:
            findings.append(
                {
                    "id": "CI-14",
                    "severity": "low",
                    "file": rel_path,
                    "job": job_name,
                    "message": "Job runs package install/build without an explicit cache step.",
                }
            )

    return findings


def main(argv: Optional[List[str]] = None) -> int:
    parser = argparse.ArgumentParser(description="Offline static GitHub Actions CI auditor.")
    parser.add_argument("--root", default=".", help="Repository root directory.")
    parser.add_argument("--fail-on", choices=("high", "medium", "low", "none"), default="high")
    parser.add_argument("--json", action="store_true", help="Emit JSON output.")
    args = parser.parse_args(argv)

    root = Path(args.root).resolve()
    if not root.is_dir():
        err = {
            "status": "error",
            "summary": f"CI_AUDIT: error — root directory not found: {args.root}",
            "findings": [],
        }
        print(json.dumps(err, indent=2) if args.json else err["summary"])
        return 2

    wf_dir = root / ".github" / "workflows"
    findings: List[Dict] = []
    scanned = 0
    if wf_dir.is_dir():
        for p in sorted(wf_dir.iterdir()):
            if p.suffix.lower() not in (".yml", ".yaml"):
                continue
            try:
                resolved = p.resolve()
                resolved.relative_to(root)
            except ValueError:
                continue
            if not resolved.is_file():
                continue
            text = resolved.read_text(encoding="utf-8", errors="replace")
            rel = resolved.relative_to(root).as_posix()
            findings.extend(audit_workflow(rel, text))
            scanned += 1

    threshold = SEVERITY_RANK[args.fail_on]
    failing = [f for f in findings if SEVERITY_RANK.get(f["severity"], 0) >= threshold]
    status = "fail" if failing else "pass"
    summary = (
        f"CI_AUDIT: {status} workflows={scanned} findings={len(findings)} "
        f"failing={len(failing)} fail_on={args.fail_on}"
    )
    payload = {
        "status": status,
        "workflows_scanned": scanned,
        "findings": findings,
        "caveats": [
            "offline_only",
            "runtime checks (CI-00, CI-02, CI-03, CI-07, CI-13) not evaluated",
        ],
        "summary": summary,
    }
    if args.json:
        print(json.dumps(payload, indent=2))
    else:
        print(summary)
        for f in findings:
            print(f"  [{f['severity']}] {f['id']} {f['file']} ({f['job']}): {f['message']}")
    return 1 if failing else 0


if __name__ == "__main__":
    raise SystemExit(main())
