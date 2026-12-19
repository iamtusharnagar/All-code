# Built-in Mutators, Directives & Survivor Triage

Reference for StrykerJS's AST mutators, suppression directives, ignore plugins, and mutant triage, verified from `@stryker-mutator/instrumenter` and `@stryker-mutator/core`.

## 1. Built-in Mutators (18 Operators)

Use these exact mutator names in `mutator.excludedMutations` and `// Stryker disable` directives:

| Mutator | AST Mutations | Built-in Exclusions / Notes |
|---|---|---|
| `ArithmeticOperator` | `+` ↔ `-`, `*` ↔ `/`, `%` -> `*` | Skips binary expressions when left-right operand or right operand is a `StringLiteral` or `TemplateLiteral` |
| `ArrayDeclaration` | Non-empty `[...]` -> `[]`; `[]` -> `["Stryker was here"]`; `Array(x)`/`new Array(x)` -> empty args; empty `Array()` -> `Array([])` | Targets array literals and `Array` constructor/call expressions |
| `ArrowFunction` | Expression-bodied `x => expr` -> `() => undefined` | Skips block-bodied arrows (handled by `BlockStatement`) and arrows already returning `undefined` |
| `AssignmentOperator` | `+=` ↔ `-=`, `*=` ↔ `/=`, `%=` -> `*=`, `<<=` ↔ `>>=`, `&=` ↔ `\|=`, `^=` -> `&=`, `>>>=` -> `>>=`, `&&=` ↔ `\|\|=`, `??=` -> `&&=` | Skips string right-hand sides except `&&=`, `\|\|=`, and `??=` |
| `BitwiseOperator` | `&` ↔ `\|`, `^` -> `&`, `<<` ↔ `>>`, `>>>` -> `>>` | Targets binary bitwise expressions |
| `BlockStatement` | Non-empty `{ ... }` -> `{}` | Skips already-empty blocks and constructors calling `super(...)` alongside TypeScript parameter properties or initialized class fields |
| `BooleanLiteral` | `true` ↔ `false`; `!x` -> `x` | Handles both boolean literals and prefix logical negation |
| `ConditionalExpression` | Loop test -> `false`; `if` test -> `true` and `false`; boolean expression -> `true`/`false`; `for (;;)` -> `for (; false; )`; non-fallthrough `switch` `case` consequent -> `[]` | Avoids duplicate `(true \|\| y)` inside `\|\|` and `(false && y)` inside `&&` |
| `CallExpression` | Expression-context call -> `void 0`; statement call or `throw new ...` -> `;` | Skips `super(...)` calls; filtered when nested mutants collide (`filter` keeps single-mutant sites) |
| `EqualityOperator` | `<` -> `<=` / `>=`, `<=` -> `<` / `>`, `>` -> `>=` / `<=`, `>=` -> `>` / `<`, `==` ↔ `!=`, `===` ↔ `!==` | Prime detector for off-by-one boundary tests |
| `LogicalOperator` | `&&` ↔ `\|\|`, `??` -> `&&` | Targets logical and nullish-coalescing expressions |
| `MethodExpression` | Removes `.charAt()`, `.filter()`, `.reverse()`, `.slice()`, `.sort()`, `.substr()`, `.substring()`, `.trim()`; swaps `endsWith`↔`startsWith`, `every`↔`some`, `toLocaleLowerCase`↔`toLocaleUpperCase`, `toLowerCase`↔`toUpperCase`, `trimEnd`↔`trimStart`, `min`↔`max`, and `Date` setters (`setDate`->`setTime`, `setFullYear`↔`setMonth`, `setHours`↔`setMinutes`, `setSeconds`↔`setMilliseconds`, plus UTC variants) | Targets member/optional-member calls matching built-in method names |
| `ObjectLiteral` | Non-empty `{ k: v }` -> `{}` | Skips already-empty `{}` |
| `OptionalChaining` | `a?.b` -> `a.b`, `a?.[i]` -> `a[i]`, `a?.()` -> `a()` | Only mutates nodes where `optional` is `true` |
| `Regex` | `weapon-regex` level-1 pattern mutations on `/.../` literals and `new RegExp("...")` | Catches missing anchors, unanchored character classes, or overly permissive quantifiers |
| `StringLiteral` | Non-empty string/template literal -> `""` / `` ``; empty literal -> `"Stryker was here!"` | Skips import/export paths, JSX attributes, expression-statement directives (`"use strict"`), TS literal types, object/class keys, `require()`, `Symbol()`, and dynamic `import()` |
| `UnaryOperator` | Prefix `+x` ↔ `-x`, `~x` -> `x` | Leaves `!x` to `BooleanLiteral` |
| `UpdateOperator` | `++` ↔ `--` | Targets prefix and postfix `UpdateExpression` nodes |

Note: StrykerJS skips TypeScript type nodes, `import` declarations, and decorators during AST traversal (`babel-transformer.ts`), and injects mutants via mutation switching (`expressionMutantPlacer` / `statementMutantPlacer` / `switchCaseMutantPlacer`) with coverage counters.

## 2. Suppressing Mutants Safely

Stryker supports three suppression mechanisms, from broadest to narrowest:

1. **Per-line / block comment directives (preferred when suppressing a single equivalent mutant):**
   ```ts
   // Stryker disable next-line EqualityOperator: <= returns same value when a === b
   return a < b ? b : a;
   ```
   Syntax verified from `DirectiveBookkeeper`:
   `// Stryker [disable|restore] [next-line] <mutatorList|all>[: custom reason]`
   - Always pass exact mutator names (`EqualityOperator,ObjectLiteral`) rather than `all` unless ignoring an entire block (such as Vitest `if (import.meta.vitest)` in-source test blocks).
   - Always include `: <reason>` — Stryker records it as `statusReason` in reports, and `stryker_tools.mjs gate` audits unreasoned `Ignored` mutants.
   - An unrecognized mutator name triggers a logger warning (`Unused 'Stryker disable ...' directive`).
2. **Global `mutator.excludedMutations`:** Useful only when a project intentionally never tests a whole class of mutants (for example `["StringLiteral"]` in log-heavy CLI copy), though line-level comments or ignorers keep protection higher elsewhere.
3. **Custom or built-in `ignorers` plugins:**
   - Built-in `"angular"` ignores configuration objects inside Angular signal APIs (`input`, `model`, `output`, `contentChild`, `contentChildren`, `viewChild`, `viewChildren`) that the Angular compiler requires to be statically analyzable.
   - Custom ignorer plugins implement `shouldIgnore(path: babel.NodePath): string | undefined` via `@stryker-mutator/api/plugin` (`PluginKind.Ignore`) and return a non-empty reason string to skip a repeating pattern (such as `console.debug(...)` calls).

## 3. Triage Decision Protocol for Survivors

Before suppressing any `Survived` or `NoCoverage` mutant, walk this order:

1. **Check `NoCoverage` first:**
   - Is the mutated code unreachable or obsolete (dead fallback branch, unused export)? Delete it instead of writing tests for dead code.
   - Otherwise write a small unit test reaching that branch.
2. **Check `Survived` for missing assertions or side effects:**
   - *`EqualityOperator` (`<` -> `<=`)*: add an exact boundary test where `left === right`.
   - *`OptionalChaining` (`a?.b` -> `a.b`)*: add a test passing `null`/`undefined` for `a`.
   - *`LogicalOperator` (`??` -> `&&` or `&&` -> `||`)*: add tests covering falsy non-null values (`0`, `""`, `false`) vs `null`/`undefined`, and half-true combinations.
   - *`CallExpression` (voided call or removed `throw`)*: assert the side effect (mock call, state write, or thrown error class/message), not just that the outer function returned without throwing.
   - *`MethodExpression` (removed `.sort()`, `.trim()`, `.reverse()`, `.filter()`)*: pass unsorted, untrimmed, or mixed-item inputs where removing the method visibly changes the result.
   - *`BlockStatement` (emptied `if` / `catch` / helper body)*: test that the side effect, validation error, or fallback path actually executes.
3. **Verify genuine equivalent mutants:**
   - Example: `function max(a, b) { return a < b ? b : a; }`. Mutating `<` to `<=` returns `b` instead of `a` when `a === b`, which is identical behavior — no test can distinguish them.
   - First check if refactoring eliminates the equivalent mutant cleanly; if not, keep the code clear and annotate that single line with `// Stryker disable next-line EqualityOperator: <why equivalent>`.
4. **Check runner or filter blind spots before blaming tests:**
   - If a whole file shows 0% score or unexpected survivors on Jest/Vitest, verify `vitest.related` / `jest.enableFindRelatedTests` and Windows `tempDirName` (see [runners-checkers-and-ci.md](runners-checkers-and-ci.md)).
