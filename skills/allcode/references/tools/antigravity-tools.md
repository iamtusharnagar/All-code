# Antigravity Tool Mapping (App and `agy` CLI)

Skills speak in actions ("dispatch a subagent", "create a todo", "read a file"). On Antigravity these resolve to the tools below. Names follow [Antigravity's tool reference](https://antigravity.google/docs/hooks/#supported-tools). Tool sets differ a little between the App, the CLI, and versions, so use what your own tool list shows.

| Action skills request | Antigravity equivalent |
|----------------------|----------------------|
| Read a file | `read_file` |
| Create or edit a file | `write_file`, `edit_file` (older builds: `write_to_file`, `replace_file_content`) |
| Run a shell command | `run_command` (`manage_task` lists, checks, or stops commands left running) |
| Search the web | `search_web` |
| Ask the user to choose | `ask_question` |
| Dispatch a subagent (`Subagent (general-purpose):` template) | `invoke_subagent` with a built-in `TypeName`: `self` for full-capability work, `research` for read-only |
| Look at a running page | `invoke_subagent` with `TypeName: "browser"` (see [Looking at pages](#looking-at-pages)) |
| Make a picture | `invoke_subagent` with `TypeName: "image-generator"`, or `generate_image` |
| Task tracking ("create a todo", "mark complete") | `update_steps` when you have it, otherwise a **task artifact** (see [Task tracking](#task-tracking)). **Not** `manage_task`, which manages background processes. |

## One model plans, another builds

In orchestrator mode a planning model writes the plan in plan mode. `exit_plan_mode` then hands it to a faster model that is told to carry it out **without re-planning**, and to hand back with `enter_plan_mode` when a step fails twice. The builder usually opens no skill files of its own, so a rule that is not a step in the plan does not happen.

**When you are planning:**

- Start the plan with a step 0 that names the module files to open, by full path.
- Write every stop as a numbered step with the evidence it needs. For UI work, copy the steps from section 3 of `modules/ui-design/references/build-gates.md`.
- Say when to hand back: "First screen fails twice: `enter_plan_mode` with the screenshots."
- Keep design judgment on the planning side. End the first plan at the First-Screen Stop, look at the screenshots yourself, and write the plan for the remaining screens after that.

**When you are building:**

- Open the files in step 0 first. If the plan has no such step, open the matching `modules/<name>/SKILL.md` anyway.
- Do the steps in order. A stop in the plan is a step, not a comment.

## After a checkpoint

Antigravity shortens long conversations into a checkpoint summary. What you read earlier is gone, and the summary rarely mentions the checks still owed. Before your next edit, open the module, the plan or design brief on disk, and the task list again, and continue from the first unticked item.

## Looking at pages

1. Run `design-audit.mjs` first. It works without Playwright when Chrome or Edge is installed, and it leaves screenshots you can open with `read_file`.
2. Use the `browser` subagent for clicking through flows, or when the script prints **NOT CHECKED**. Ask it to save screenshots at the named sizes in light and dark, then **open those screenshots yourself**.
3. Its written report is not a design review. Asked to "confirm the page renders cleanly", a small model says yes to a page with an invisible button. Ask for pictures and measurements, not approval.

## Task tracking

With `update_steps`, list every step at the start and update it as you go. Without it, maintain a **task artifact**: a markdown checklist saved with your file-writing tool (`ArtifactMetadata.ArtifactType: "task"`, plus `IsArtifact: true` on older builds) and edited as each step finishes (`- [x]`).

Keep it current either way. It is your source of truth for what remains. Once the conversation gets long, read it again before each step.
