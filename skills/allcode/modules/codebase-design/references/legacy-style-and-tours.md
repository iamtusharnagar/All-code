# Legacy Style Inheritance & Code Tours

Adapted from `affaan-m/ECC` (`inherit-legacy-style` and `code-tour`) under the MIT License.

## 1. Inheriting Legacy Style Without Churn (`inherit-legacy-style`)

When joining an established repository that lacks a style guide:

- Scale extraction to repo size: **light** (`< 25` files, brief bullet list), **standard** (`25`–`300` files, naming/error/test conventions), or **deep** (`> 300` files, architectural patterns per layer).
- **Evidence threshold:** Record a rule inside `.ai-style-rules.md` only when observed consistently (e.g., `>= 3` files or dominant pattern); never turn one author's quirk or rare exception into a mandatory style rule.
- Match existing formatting and error idioms strictly on touched lines rather than reformatting unrelated legacy modules.

## 2. Onboarding Code Tours (`code-tour`)

When creating interactive `.tours/*.tour` walkthroughs to explain complex flows:

- Pin every tour to an explicit immutable git `ref` (commit SHA or tag) or reliable symbol/pattern anchor rather than volatile raw line numbers alone.
- Keep step descriptions concise (`2`–`4` sentences) answering *why this step matters*, linking across real call boundaries rather than restating syntax.
- Verify every referenced file and line exists at the stated ref before saving.
