# Structural Code Search & Rewrite (`ast-grep`)

Adapted from [`NousResearch/hermes-agent`](https://github.com/NousResearch/hermes-agent) (`optional-skills/software-development/ast-grep`, [MIT](../../../../licenses/hermes-agent-MIT.txt)).

Use structural AST matching when code layout spans multiple lines, nesting depths, or comment/string noise where regular expressions break down. Use ordinary regex/text search (`rg`) for string literals, log text, comments, and identifiers inside prose.

## Running `scripts/ast_grep_helper.py`

Always run the helper **by its absolute path** from the target repository working tree (`<module-dir>/scripts/ast_grep_helper.py`, Python 3 stdlib only, wraps local `sg` / `ast-grep`):

1. **Validate pattern syntax offline first** (catches regex constructs like `\w`, `.*`, `[a-z]`, unquoted `|` alternation, trailing Python `:`, or incomplete JS/Go/Rust function headers):
   ```bash
   python3 "<module-dir>/scripts/ast_grep_helper.py" validate 'def $FUNC($$$)' --lang python
   ```
2. **Search structurally:**
   ```bash
   python3 "<module-dir>/scripts/ast_grep_helper.py" search 'console.log($MSG)' --lang ts src/
   ```
3. **Always dry-run before mutating:** Plain `replace` runs a JSON match preview first (preventing `sg`'s silent ignore of `--update-all` when `--json` is passed); pass `--apply` only after inspecting matches:
   ```bash
   python3 "<module-dir>/scripts/ast_grep_helper.py" replace 'oldFn($A)' 'newFn($A)' --lang ts src/
   python3 "<module-dir>/scripts/ast_grep_helper.py" replace 'oldFn($A)' 'newFn($A)' --lang ts src/ --apply
   ```

## Metavariable Rules

- `$NAME` matches one single AST node (reuse `$NAME` across pattern and rewrite, or enforce equality inside one pattern).
- `$$$` matches zero or more sibling nodes (argument lists, parameters, statements).
- `$_` matches any anonymous single node without binding or constraining equality.
- Patterns must parse as complete syntax fragments of the target language (`function $F($$$) { $$$ }`, never bare `function $F`).
