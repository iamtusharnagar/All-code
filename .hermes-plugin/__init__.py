import os
import re
from pathlib import Path

BOOTSTRAP_MARKER = "allcode bootstrap for hermes"


def _skills_dir() -> str:
    """Locate the skills/ tree for either supported install layout."""
    here = os.path.dirname(os.path.realpath(__file__))
    candidates = (
        os.path.realpath(os.path.join(here, "..", "skills")),
        os.path.realpath(os.path.join(here, "skills")),
    )
    for cand in candidates:
        if os.path.isfile(os.path.join(cand, "allcode", "SKILL.md")):
            return cand
    raise RuntimeError(
        "allcode plugin: cannot find the skills/ tree "
        f"(looked at {candidates}). Reinstall with "
        "`hermes plugins install iamtusharnagar/All-code`."
    )


def _strip_frontmatter(content: str) -> str:
    match = re.match(r"^---\r?\n[\s\S]*?\r?\n---\r?\n([\s\S]*)$", content)
    return (match.group(1) if match else content).strip()


def _frontmatter_value(content: str, key: str) -> str:
    """Return a flat ``key: value`` scalar from a SKILL.md frontmatter block."""
    match = re.match(r"^---\r?\n([\s\S]*?)\r?\n---\r?\n", content)
    if not match:
        return ""
    for line in match.group(1).splitlines():
        name, sep, value = line.partition(":")
        if sep and name.strip() == key:
            return value.strip().strip("\"'")
    return ""


def _build_bootstrap(skills_dir: str) -> str:
    with open(
        os.path.join(skills_dir, "allcode", "SKILL.md"),
        encoding="utf-8",
    ) as f:
        body = _strip_frontmatter(f.read())

    tools_path = os.path.join(
        skills_dir, "allcode", "references", "tools", "hermes-tools.md"
    )
    with open(tools_path, encoding="utf-8") as f:
        tool_mapping = f.read().strip()

    return (
        f"<EXTREMELY_IMPORTANT>\n"
        f"{BOOTSTRAP_MARKER}\n\n"
        f"You have Allcode active.\n\n"
        f"The allcode router skill is included below and is already loaded for "
        f"this Hermes session. Follow it automatically whenever tasks match "
        f"(or when the user invokes /allcode). Always apply "
        f"modules/humanizer/SKILL.md unconditionally to all English prose "
        f"(preserving quotes, code, paths, commands, YAML, and link targets), "
        f"and keep modules/token-efficiency/ opt-in unless explicitly requested.\n\n"
        f"{body}\n\n"
        f"## Loading Allcode Modules on Hermes\n\n"
        f"Read routed module files directly from `{skills_dir}/allcode/modules/<module-name>/SKILL.md`.\n\n"
        f"{tool_mapping}\n"
        f"</EXTREMELY_IMPORTANT>"
    )


def register(ctx):
    """Register the allcode skill and automatic pre_llm_call bootstrap with Hermes."""
    skills_dir = _skills_dir()
    bootstrap = _build_bootstrap(skills_dir)

    for name in sorted(os.listdir(skills_dir)):
        skill_md = os.path.join(skills_dir, name, "SKILL.md")
        if os.path.isfile(skill_md):
            with open(skill_md, encoding="utf-8") as f:
                description = _frontmatter_value(f.read(), "description")
            ctx.register_skill(name, Path(skill_md), description=description)

    def pre_llm_call(
        session_id=None,
        user_message=None,
        conversation_history=None,
        is_first_turn=None,
        model=None,
        platform=None,
        **kwargs,
    ):
        if is_first_turn and platform != "subagent":
            return {"context": bootstrap}
        return None

    ctx.register_hook("pre_llm_call", pre_llm_call)
