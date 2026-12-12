# Behavioral Coding Examples

Concrete before/after examples for `modules/lean-coding/SKILL.md` (adapted from `multica-ai/andrej-karpathy-skills`). Each pair contrasts common LLM coding pitfalls with disciplined execution.

---

## 1. Surface Assumptions & Ambiguities

### Hidden Assumptions — "Add a feature to export user data"

- **Don't guess silently:** Writing `export_users(format='json')` that dumps `User.query.all()` to `users.json` or hardcodes `['id', 'email', 'name']` in `users.csv` guesses scope, privacy boundaries, delivery path, and schema.
- **Do surface assumptions & propose the simplest path:**
  ```text
  Before implementing, I need to clarify:
  1. Scope: Export all users or a filtered subset? (privacy implications)
  2. Delivery: Browser download, background job with notification, or paginated API response?
  3. Fields: Which user fields should be included/omitted?
  4. Volume: Typical user count? (determines streaming vs. single payload)

  Simplest approach: Add an API endpoint returning paginated JSON for explicit fields.
  ```

### Multiple Interpretations — "Make the search faster"

- **Don't pick silently:** Adding `@lru_cache`, database indexes, and `async` rewrite without knowing which bottleneck hurts users wastes effort on the wrong problem.
- **Do present interpretations with tradeoffs:**
  1. **Query latency** (< 100ms vs. 500ms): DB indexes + frequent-query caching.
  2. **Concurrency / throughput**: async I/O + connection pooling.
  3. **Perceived UI speed**: streaming / progressive partial results.

---

## 2. Simplicity First

### Over-Abstraction — "Add a function to calculate discount"

- **Avoid premature Strategy/Config hierarchies:**
  ```python
  # Overengineered: DiscountStrategy(ABC), PercentageDiscount, FixedDiscount,
  # DiscountConfig, DiscountCalculator for a single calculation.
  ```
- **Prefer the simplest working form (refactor only when multiple strategies are actually needed):**
  ```python
  def calculate_discount(amount: float, percent: float) -> float:
      """Calculate discount amount. percent should be 0-100."""
      return amount * (percent / 100)
  ```

### Speculative Features — "Save user preferences to database"

- **Avoid unrequested machinery:** A `PreferenceManager` with speculative in-memory caching, merge flags, and notification hooks nobody asked for adds 40+ lines of untested surface area.
- **Write just what was asked** (preserving trust-boundary validation if the input comes from an untrusted caller):
  ```python
  def save_preferences(db, user_id: int, preferences: dict):
      """Save user preferences to database."""
      db.execute(
          "UPDATE users SET preferences = ? WHERE id = ?",
          (json.dumps(preferences), user_id),
      )
  ```

---

## 3. Surgical Changes

### Drive-By Refactoring — "Fix the bug where empty/whitespace emails crash or pass"

- **Don't expand scope:** Rewriting username validation (`len(username) < 3`, `.isalnum()`), adding unrelated docstrings, and tightening `@`/`.` rules beyond the ask mixes unrequested behavior changes into a bugfix.
- **Do change only what the fix requires:**
  ```diff
    def validate_user(user_data):
        # Check email format
  -     if not user_data.get('email'):
  +     email = user_data.get('email') or ''
  +     if not email.strip():
            raise ValueError("Email required")

        # Basic email validation
  -     if '@' not in user_data['email']:
  +     if '@' not in email:
            raise ValueError("Invalid email")

        # Check username
        if not user_data.get('username'):
            raise ValueError("Username required")

        return True
  ```

### Style Drift — "Add logging to the upload function"

- **Don't reformat untouched code:** Switching single quotes `'...'` to `"..."`, adding unrequested type annotations, rewriting existing `if/else` returns, or altering spacing creates noisy diffs.
- **Do match the surrounding file's style** (single quotes, existing return idioms, spacing) while adding only the requested logging and its needed imports.

---

## 4. Goal-Driven Execution

### Vague Tasks → Verifiable Plans

| Imperative Request | Verifiable Goal |
|---|---|
| "Fix the auth system" | Clarify exact symptom → write reproducing test (RED) → implement fix (GREEN) → run edge cases + full auth suite |
| "Add rate limiting to API" | Break into verifiable increments: (1) in-memory limit on one endpoint → verify 10 pass, 11th returns 429; (2) shared middleware → verify routes + existing tests; (3) store/config only if requested |
| "Sorting breaks on duplicate scores" | Write failing test asserting deterministic tie-break order first → fix `sorted(scores, key=lambda x: (-x['score'], x['name']))` → verify test passes consistently |

```python
def test_sort_with_duplicate_scores():
    scores = [
        {'name': 'Bob', 'score': 100},
        {'name': 'Alice', 'score': 100},
        {'name': 'Charlie', 'score': 90},
    ]
    result = sort_scores(scores)
    assert [row['name'] for row in result] == ['Alice', 'Bob', 'Charlie']
```

---

## Quick Anti-Pattern Checklist

| Principle | Anti-Pattern | Fix |
|---|---|---|
| Think Before Coding | Silently guesses scope, fields, format, or bottleneck | State assumptions explicitly; surface interpretations with tradeoffs |
| Simplicity First | Strategy ABC or manager class for one function | Direct function; extract abstractions only when a second concrete case arrives |
| Surgical Changes | Flips quotes, adds unrequested types, deletes unrelated dead code | Touch only lines tied to the request; clean up only self-created orphans |
| Goal-Driven Execution | "I'll review and improve the code" | Name reproducing test / exact command verification before editing |
