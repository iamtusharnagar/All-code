# Visual PR Body Template

Adapted from `mattpocock/skills` (`pr`, MIT) and Dex Horthy's `show-me` (`humanlayer/skills`).

Use this shape when opening a pull/merge request if the repository does not provide its own `.github/pull_request_template.md` (use `GLOSSARY.md` domain terms when present, skip preambles, keep prose brief):

```markdown
## Summary

<Smallest visual that makes the change clear: pseudocode, call tree, UI component tree, shallow file tree, Mermaid diagram, targeted diff, or full code block>

## Evidence

- **Before:** <screenshot, error output, or failing test run>
- **After:** <screenshot or passing test run>

## Merge Danger

**Door:** <one-way | two-way>
<Optional one-line note on reversibility>

**Blast Radius:** <narrow | module | cross-cutting | global>
<Optional potential ramifications: schema, migrations, layout shift, downstream consumers>
```

## Choosing the Summary Visual

Pick the single smallest view (rarely more than two) that communicates the change directly:
- **Logic or algorithm:** Short indented pseudocode.
- **Runtime control flow:** Compact call tree (`submitForm` -> `createSession` -> ...).
- **UI structure:** Component tree showing key state hooks and module boundaries.
- **Broad refactor / file moves:** Shallow annotated file tree (`src/commands/`, `src/sessions/`).
- **Component/service interaction:** Mermaid `sequenceDiagram` or `flowchart`.
- **Targeted structural delta:** Inline `diff` matching the existing tree, call stack, or control flow.
