# All-code (`allcode`)

**All-code** is an open-source, multi-harness AI coding, software engineering, and software design plugin built by synthesizing the strongest proven practices from top AI agent frameworks into **one conflict-free command: `/allcode`**.

---

## Philosophy: One Unified Hero

Instead of dumping conflicting skills or flooding your command menu with dozens of sub-commands, All-code merges the best capabilities across top repositories into one cohesive system:
- **Single manual entrypoint (`/allcode`):** Stays completely out of your way during normal conversation and only activates when you explicitly type `/allcode`.
- **No command clutter:** No separate `/superpowers:brainstorm`, `/superpowers:plan`, or `/superpowers:debug` commands — `/allcode` automatically routes your request internally through the right workflow modules.
- **Best-of-breed synthesis:** Overlapping practices are compared head-to-head (empirical proof + first-principles logic), keeping only the strongest unified workflow (see [AGENTS.md](AGENTS.md)).

### Integrated Heroes
1. **Hero 1 — [`obra/superpowers`](https://github.com/obra/superpowers) (MIT):** Core engineering discipline — brainstorming, implementation planning, git worktrees, subagent-driven & inline plan execution, red/green TDD, systematic debugging, code review, verification-before-completion, and multi-harness packaging.

---

## Usage

Type **`/allcode`** followed by what you want to build, fix, plan, or review:

- `/allcode design and build user authentication`
- `/allcode investigate why the checkout test is failing`
- `/allcode review my current branch before merging`

---

## Installation

### Antigravity
```bash
agy plugin install https://github.com/iamtusharnagar/All-code
```

### Claude Code
```text
/plugin install https://github.com/iamtusharnagar/All-code.git
```
Or add the repository as a marketplace and install `allcode`:
```text
/plugin marketplace add iamtusharnagar/All-code
/plugin install allcode@allcode-dev
```

### Codex
Add from `.agents/plugins/marketplace.json` or install `allcode` via Codex plugins (`https://github.com/iamtusharnagar/All-code`).

### OpenCode
Add to your OpenCode config (`opencode.json`):
```json
{
  "plugins": ["allcode@git+https://github.com/iamtusharnagar/All-code.git"]
}
```

### Gemini CLI / Devin / Hermes / Cursor / Pi / Kimi / Muse
This repository ships native manifests for Cursor (`.cursor-plugin/`), Devin (`.devin-plugin/`), Gemini CLI (`gemini-extension.json`), Hermes (`.hermes-plugin/`), Kimi (`.kimi-plugin/`), Muse (`.muse-plugin/`), and Pi (`package.json` + `.pi/`).

---

## Repository Structure

```text
skills/
└── allcode/
    ├── SKILL.md            # Single manual /allcode router
    ├── agents/openai.yaml  # Codex manual-invocation policy
    ├── references/tools/   # Per-harness tool mappings
    └── modules/            # Internal workflow modules (hidden from command menu)
```

---

## Contributing & Merging New Heroes

Read [AGENTS.md](AGENTS.md) before modifying skills or merging another repository into All-code.

---

## License & Attribution

Released under the [MIT License](LICENSE). Built on top of [`obra/superpowers`](https://github.com/obra/superpowers) by Jesse Vincent (MIT).
