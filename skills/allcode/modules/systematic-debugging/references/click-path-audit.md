# Interactive UI & State Flow Debugging (`click-path-audit`)

Adapted from `affaan-m/ECC` (`click-path-audit`) under the MIT License.

Use this audit when static reading finds no obvious syntax or unit error, after a shared-state refactor, or whenever interactive flows (undo/redo, wizards, optimistic mutations, filters) drift out of sync across clicks.

## Step 1: Map Store Side Effects (`sets` / `resets`)

For every UI action or store dispatch along the user's click path, trace two columns in a small table:

| Action / Event | State `sets` | State `resets` / Invalidates | Async / Side Effects |
|---|---|---|---|
| e.g. `selectFilter(x)` | `filter = x` | `page`? `selection`? | Refetch list `abortController` |

Bugs hide wherever `resets` is incomplete, fires out of order, or forgets an in-flight async request.

## Step 2: Check Six Interactive State Bug Patterns

1. **Sequential Undo / Redo Corruption:** Multi-step actions push partial mutations or miss inverse snapshots, leaving state half-reverted.
2. **Async Out-of-Order Race:** Fast clicks fire overlapping requests where an earlier slow response overwrites a newer user choice (missing `AbortController` or request sequence check).
3. **Stale Closure:** Event handler or effect timer captures an old prop/state value rather than reading current state or refs.
4. **Missing Edge Transition:** UI transitions from `loading -> error` or `empty -> populated`, omitting cleanup paths (`editing` left open when item deleted).
5. **Conditional Dead Path:** Early `return` skips downstream `reset` / focus restoration / modal close callbacks.
6. **Effect Interference Loop:** Two reactive effects modify coupled state keys (`A` resets `B`, `B` re-triggers `A`), causing flicker or overwritten edits.
