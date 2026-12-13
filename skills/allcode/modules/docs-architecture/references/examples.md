# Checked Code Examples

Every code snippet in the docs stays minimal and focused on one problem.

## Folds

Keep boilerplate (imports, fixture setup, already-taught types) inside expandable **folds** rather than deleting them so the full example compiles verbatim in CI.

## Automated Examples Check

Verify every code block against current source in CI (either extracted and type-checked/compiled in place, or transcluded from an already tested/checked region in a source file). Executing doctests adds extra confidence where practical. Explicitly tag non-code blocks (shell commands, terminal output, pseudocode) so the checker skips only those.
