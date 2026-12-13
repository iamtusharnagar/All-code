---
name: questionnaires
description: Use when blocked on decisions or facts someone else holds and needing a structured async or meeting discovery questionnaire
license: MIT
---

# Stakeholder Questionnaires

> Adapted for Allcode from [`mattpocock/skills`](https://github.com/mattpocock/skills) (`to-questionnaire`, [MIT](../../../../licenses/mattpocock-skills-MIT.txt)).

Turn knowledge gaps held by another person (a client, stakeholder, vendor, or teammate) into a crisp Markdown discovery questionnaire ready for async reply or a live meeting.

**Grill the send, not the subject:** Interview the user *only* about who receives the questionnaire and what decisions or facts must come back — never grill them on answers they already said they lack.

## Process

1. **Who is it going to?** Ask in one round for the recipient's role, technical depth, and relationship to the user so tone and context match.
2. **What do you need back?** Ask in one round for the specific decisions or facts needed so the user can move forward unblocked.
3. **Write `to-questionnaire-<slug>.md`:** Save in the current workspace (or user-specified path) and report the file path. Order questions **most-important-first** (async often gets one pass), group under `##` themes when >5 questions, keep each question strictly one idea (never compound), include a `>` answer stub under each, and add an italic `_Why this matters:_` line wherever a question could be misread.

## Document Template

```markdown
# <Questionnaire Title>

**Purpose:** Why this exists and what decision rides on it.

**From:** <sender> | **To:** <recipient> | **How your answers will be used:** <downstream plan/spec>

## Context
One short paragraph orienting someone who wasn't in the room.

## How to Answer
Deadline and rough time needed. Partial answers and "I don't know" are welcome — flag uncertainty instead of skipping.

## <Theme Heading>

### <Single-idea question?>
_Why this matters: <what choice changes based on the answer>._

>

## Anything Else?
Anything we didn't ask that we should know?
```
