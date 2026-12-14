# Hermes Agent Tool Mapping

Skills speak in actions ("dispatch a subagent", "create a todo", "read a file"). On Hermes Agent these resolve to the tools below.

## Tools

| Action skills request | Hermes tool |
|---|---|
| Read a file | `read_file` |
| Create a new file | `write_file` |
| Edit a file (targeted patch) | `patch` |
| Run a shell command | `terminal` (or `execute_code` for batched sandboxed tool scripts) |
| Manage long-running processes | `process_manage` (background / PTY sessions) |
| Search file contents | `search_files` |
| Search prior sessions | `session_search` (FTS5 history lookup) |
| Find files by name | `terminal` with `find` (or `search_files`) |
| Fetch a URL / read a webpage | `web_extract(urls=[...])` |
| Search the web | `web_search(query=...)` |
| Dispatch a subagent | `delegate_task(goal=..., context=..., toolsets=[...], role="leaf")` |
| Task tracking | `todo` tool |
| Invoke / curate a skill | `skill_view("skill-name")` / `skill_manage` |

## Instructions file

When a skill mentions "your instructions file," on Hermes Agent this is **`AGENTS.md`** in the project directory, or **`SOUL.md`** globally at `~/.hermes/SOUL.md`.

## Invoking Allcode modules

Hermes Agent has a `skills` toolset with `skill_view` and `skills_list` tools.
Allcode activates automatically when tasks match (and can also be invoked via `/allcode` or `skill_view("allcode")`).
To read an internal Allcode module directly, read its file:

```
read_file(path="~/.hermes/plugins/allcode/skills/allcode/modules/<module-name>/SKILL.md")
```

## Subagent dispatch

Use `delegate_task` to spawn isolated subagents for parallel or sequential workstreams:

```
delegate_task(goal="...", context="...", toolsets=[...], role="leaf")
```

If `delegate_task` is unavailable, do the work inline rather than inventing tool calls.

## Task tracking

Use the `todo` tool for task tracking within a session. For multi-agent task boards, use `hermes kanban` CLI if available. Treat older `TodoWrite` references as the task-tracking action.
