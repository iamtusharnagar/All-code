---
name: token-efficiency
description: Use ONLY when explicitly requested — switches replies to terse/ultra mode, writes compact Conventional Commits or one-line code reviews, or safely compresses instruction/markdown files (CLAUDE.md, AGENTS.md, notes) with out-of-tree backups and structural validation.
---

# Token Efficiency & Terse Output

Compress prose, commits, reviews, or markdown instruction files while keeping every technical fact, safety boundary, and exact literal intact.

**Opt-in only:** Never enable terse output unrequested, and never force fake broken grammar or caricature. If the user says `normal mode` or `stop terse`, revert immediately to normal prose in one line. By default (and on all persisted human-facing artifacts outside Section 2/3/4 opt-in workflows), follow `../humanizer/SKILL.md`; even when terse chat mode is active, keep `humanizer`'s accuracy, quote protection, zero chatbot residue, and zero hype rules.

**Honesty floor:** Output style only shortens generated replies — it does not shrink input context, tool payloads, or per-request billing, and on short Q&A the instruction overhead can outweigh output savings. Never invent unmeasured token or dollar savings claims. For cutting *input context, tool outputs, logs, or JSON payloads inside an LLM application or agent harness*, use `../agent-systems/SKILL.md` (`references/context-compression.md`); for *filtering local CLI/shell command outputs or building command-rewriting hooks*, see `../agent-systems/references/cli-proxy-and-hooks.md`.

---

## 1. Terse Reply Mode (`terse` / `ultra`)

Use when the user explicitly asks for brief, terse, low-token, or caveman-style answers (`be brief`, `terse mode`, `save tokens`, `caveman mode`, `ultra`).

### Intensity Levels

- **`terse` (default):** Answer first using `[thing] [action] [reason]. [next step].` Drop greetings, hedging (`just`, `really`, `basically`, `actually`, `simply`), closing recaps, and optional articles (`a`, `an`, `the`) when a sentence still reads clearly in one pass.
- **`ultra`:** Maximum compression — short fragments, one word when one word is enough, each fact stated once, no restating or summary after lists.

### Clarity Floor (Binding on Both Levels)

1. **ASD-STE100 ceiling:** Max 20 words per sentence, active voice, imperative for instructions, one term per thing, pronouns only with an obvious referent. When brevity conflicts with clarity, **clarity wins**.
2. **Negations, numbers, units:** NEVER drop `not`, `never`, `no`, `only`, or `except`. Keep all numbers, limits, dates, and units exact.
3. **No invented shorthand:** Standard acronyms (`DB`, `API`, `HTTP`) are fine; NEVER invent abbreviations (`cfg`, `impl`, `fn`, `req`, `resp`) or ambiguous arrows (`→`).
4. **Payload verbatim:** Code blocks, inline code, commands, paths, API names, and exact quoted errors (shortest decisive line) stay byte-for-byte unchanged. Existing code comments you were not asked to change stay untouched. When showing code edits in chat, show changed lines plus 1–2 lines of context unless the user asks for the full file.
5. **Tool runs (bounded status):** Zero chatter between routine calls. Emit at most one short line before a multi-step run, one per phase change, and one result line at the end.
6. **User's language:** Compress style, not language. Keep the user's requested or dominant language and preserve grammatical particles/case markers.
7. **No caricature:** No mode prefixes (`"Terse:"`), no fake grammar (`"me think"`), and never send both a normal copy and a compressed copy. If terse phrasing is no shorter than plain prose, use plain prose.

### Auto-Clarity Escape Hatches (Mandatory Full Prose)

Drop back to clear, complete sentences immediately for:

1. **Security warnings** (vulnerabilities, credential exposure, trust-boundary risks).
2. **Irreversible or destructive actions** (confirm first in full sentences before acting).
3. **Ordered multi-step procedures** where fragments could scramble step order.
4. **Confused user** or repeated questions.
5. **Questions or options presented to the user** (so they answer right the first time).
6. **Persisted human-facing artifacts** (code comments, PR descriptions, docs, issues, tickets, emails — unless explicitly writing terse commits/reviews or running Section 4 compression).

Resume terse mode only after the clear prose block finishes.

---

## 2. Terse Conventional Commits

Use when asked to draft a commit message (`commit message`, `terse commit`):

- **Subject:** `<type>(<scope>): <imperative summary>` (`feat`, `fix`, `refactor`, `perf`, `docs`, `test`, `chore`, `build`, `ci`, `style`, `revert`). Target ≤50 chars (hard cap 72), imperative mood (`add`, `fix`, `remove`), no trailing period.
- **Body (why, not what):** Omit completely when the subject is self-explanatory. Add body only for non-obvious *why*, `BREAKING CHANGE:`, migration notes, or issue links (`Closes #N`, `Refs #N`), wrapped at 72 chars with `-` bullets.
- **Auto-Clarity:** Always include a body for breaking changes, security fixes, data migrations, and reverts.
- **Omit:** `"This commit does X"`, `"I/we"`, restating filenames already in `<scope>`, emoji (unless repo convention uses them), and unrequested AI-attribution trailers (unless user rules require one).
- **Boundary:** Output the commit message in a code block ready to paste; do not stage, commit, or amend unless the user explicitly asked to commit.

---

## 3. Compact Line-by-Line Review (Opt-In)

By default, full reviews follow `modules/requesting-code-review/SKILL.md`. Use this compact format **only** when the user explicitly requests one-line or compact PR/diff comments:

- **Format:** `<file>:L<line>: <severity>: <problem>. <fix>.`
- **Severities:** `bug` (broken/security/data loss), `risk` (race, missing guard, swallowed error, perf cliff), `nit` (naming/style — only if requested), `q` (genuine intent question).
- **Keep:** Exact file/line numbers, backticked symbols, concrete fix, and brief *why* if non-obvious.
- **Drop:** Per-comment praise, hedging (`"maybe"`, `"I think"`), and restating what the diff line already shows.
- **Auto-Clarity:** Switch to full paragraphs for CVE-class security findings, architectural disagreements, or onboarding explanations.

---

## 4. Validated Instruction & Markdown Compression

Use when the user asks to shrink bloated natural-language files (`CLAUDE.md`, `AGENTS.md`, project notes, todos) to reduce repeated input tokens. **Never** run on source code, configs, dotfiles (`.env`, `.gitignore`, etc.), or files containing secrets.

### Safety Invariants

- **Explicit filepath required:** Never invent inline prose compression from pasted chat text; ask for a file path (or confirm saving first).
- **Hard refusals:** `scripts/detect.py` skips code/config/generated (`generated by` / `@generated`) files and `*.original.md` backups; `scripts/compress.py` refuses sensitive filenames (`.env`, `.netrc`, `credentials`, `secrets`, keys), files containing credential patterns, non-UTF-8 files, and files `> 500 KB`.
- **Out-of-tree backup & lock:** Originals are backed up byte-for-byte with SHA-256 parent-path keying under `%LOCALAPPDATA%\allcode-compress\backups\` (Windows) or `$XDG_DATA_HOME/allcode-compress/backups/` (POSIX) using OS file locking so auto-loaders never re-ingest `.original.md` and reruns never overwrite compressed text over the original.
- **Preservation & validation:** YAML frontmatter, fenced and 4-space-indented code blocks, HTML comments, `<!-- nocompress --> ... <!-- /nocompress -->` blocks, exact headings/order, URLs, definite file paths, inline backtick spans, and numeric values/units must pass `scripts/validate.py`, and compressed body length must strictly shrink.

### Execution Paths

- **Path A — CLI / Configured Provider (warn user first that file contents go to that provider):**
  Run from the target project's working tree **by its absolute path** using `<module-dir>/scripts/`:
  ```bash
  python "<module-dir>/scripts/cli.py" <filepath>
  ```
  Supports `ALLCODE_COMPRESS_PROVIDER` (`claude` | `anthropic` | `codex` | `opencode` | `openai-compat`, plus `CAVEMAN_COMPRESS_PROVIDER` fallback). Retries up to 2 targeted validation fixes; leaves the original untouched if validation fails.
- **Path B — In-Session Compression + Local Deterministic Validation (no extra CLI/auth):**
  1. Check eligibility and sensitive-content guards (`detect.py` / `compress.py` helpers `is_sensitive_path`, `find_credential`).
  2. Write a byte-for-byte out-of-tree backup first (refuse if a backup already exists so originals cannot be lost).
  3. Compress natural-language prose only, leaving frontmatter, `<!-- nocompress -->` sections, code blocks, inline code, URLs, paths, headings, and numbers untouched.
  4. Verify strictly smaller size and run `python "<module-dir>/scripts/validate.py" <backup_path> <compressed_path> --check` **by its absolute path** before reporting completion.
