---
name: creative-direction
description: Use when building an evidence-backed voice bible from exemplars, weaving talks/essays/stories strictly from braindumps (quote-or-cut), running spoken cadence/WPM/burstiness/anti-slop checks, rehearsing talks with Q&A, or critiquing narrative slides and worlds
license: MIT
---

# Creative Direction, Voice Bible & Spoken Craft

> Adapted for Allcode from [`bmad-code-org/bmad-method`](https://github.com/bmad-code-org/bmad-method) (Copyright (c) 2025 BMad Code, LLC, [MIT](../../../../licenses/bmad-method-MIT.txt)).

Coach talks, keynote scripts, voice-grounded essays, narratives, worlds, and slide critiques without flattening the creator's authentic cadence or inventing facts they never supplied.

- **Use for:** Evidence-backed **Voice Bibles** (`exemplars/` + `keep:`/`cut:` cadence + `measured_wpm`), **Quote-or-Cut** drafting from braindumps (`<= 25%` `[INVENTED]` limit + hook written last), spoken-surface teleprompter/burstiness lint (`scripts/creative_lint.py`), adversarial **Spoken Rehearsal & Q&A**, **3-second slide/deck critique**, and creative story/character/world frameworks.
- **Pair with:** `../humanizer/SKILL.md` (always-on English prose cleanup), `../longform-writing/SKILL.md` (raw-fragment -> beat/paragraph article drafting), `../motion-video/SKILL.md` (HTML/GSAP/Canvas video rendering), and `../brainstorming/SKILL.md` (divergent ideation & idea forging).

## 1. Non-Negotiable Authorship & Craft Rules

1. **Protect authorship strictly:** Every personal event, result, quote, figure, or feeling in a draft traces directly to what the creator shared in braindumps, exemplars, or conversation. Anything you propose stays an option in chat or an explicit `[GAP]` until they claim it — never attribute invented stories to them.
2. **React to the spark first:** Before organizing files or menus, name the sharpest image, phrase, or tension the creator just offered, and ask at most 1–2 focused questions per turn. When they ask to *"just write it"*, ask up to three essential fact questions in one batch, then draft cleanly around `[GAP]` markers.
3. **Never guess a voice from flattering adjectives:** Build a Voice Bible strictly from 3–5 real writing or spoken exemplars with verbatim quotes and a fenced `cadence` block (`keep:` vs `cut:` tokens + `measured_wpm`).
4. **Quote-or-Cut & Hook Written Last:** When weaving from a braindump, lock a beat outline + three Target-Transformation-Stakes hooks first, tag every non-braindump bridge sentence inline with `[INVENTED]`, stop to gather more source material if `creative_lint.py metrics --check-invented` exceeds `25%`, and write the opening hook **last** once the body proves every claim.

## 2. Deterministic Lint & Spoken Metrics (`scripts/creative_lint.py`)

Run `python3 "<abs-module-dir>/scripts/creative_lint.py"` **by its absolute path** before presenting spoken scripts, talk drafts, or woven essays:

- **Blacklist lint:**
  `python3 "<abs-module-dir>/scripts/creative_lint.py" lint "<draft-path>" --blacklist "<blacklist-path>" --surface spoken|written`
  (Starter rules at `assets/blacklist-starter.md`: catches AI clichés across `--surface all` and blocks em-dashes `—` / en-dashes `–` on `--surface spoken` where teleprompters and speech rhythm trip, while leaving `spoken` punctuation advisory on `written` copy.)
- **Pacing, WPM & `[INVENTED]` budget:**
  `python3 "<abs-module-dir>/scripts/creative_lint.py" metrics "<draft-path>" --wpm <measured_wpm|150> [--check-invented --max-invented-pct 25] [--section "Spoken draft" --section "Hook written last"]`
  Reports word count, `runtime_mmss`, short punch count (`1–6` words), burstiness runs (`> 4` consecutive sentences exceeding `20` words), and `[INVENTED]` sentence percentage (exiting `1` when over threshold).

## 3. Core Creative Playbooks

Load [references/craft-and-voice.md](references/craft-and-voice.md) for step-by-step protocols covering:
- **Voice Bible Spec** (`exemplars/`, `measured_wpm`, fenced `cadence` block where `keep:` overrides `cut:`)
- **Quote-or-Cut Weave & 12-Point Craft Checklist**
- **Spoken Rehearsal & Skeptical Q&A** (real runtime vs slot, `>= 200`-word open loop, unpronounceable cluster checks, tough audience pushback)
- **3-Second Visual & Slide Critique** (assertion headlines, static multi-bullet card ban, `< 8` words per visual element)
- **Story, Character & World Canon Frameworks** (canon headings per project, killed angles honored)
