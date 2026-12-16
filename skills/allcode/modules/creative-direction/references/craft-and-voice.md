# Creative Voice, Quote-or-Cut & Rehearsal Playbooks

## 1. Evidence-Backed Voice Bible

Build a voice guide strictly from **3 to 5 real pieces or cleaned transcripts** (`exemplars/YYYY-MM-DD-<slug>.md` with medium, audience, date, and source context in frontmatter) — never from adjectives like *"punchy, warm, authoritative"* without verbatim quotes:

- **Dimensions to extract (one verbatim quote per rule):** sentence rhythm & length alternation, cold openings, connective transitions, recurring syntactic moves, jargon handling (assumed vs unpacked inline), and hedging/filler habits.
- **Measured WPM:** When spoken recordings/transcripts have known duration, compute `total_words / duration_minutes` and record `measured_wpm: <int>`.
- **Machine-readable cadence block:** Include one fenced `cadence` block anywhere in the voice bible so cleanup passes preserve voice:
  ```cadence
  keep: so, here's the thing, look, now, basically
  cut: kind of, sort of, honestly, you know, at the end of the day
  ```
  On conflict, `keep:` overrides `cut:` and manual trims; blocking regex rules in `blacklist.md` still apply unless explicitly pruned.

## 2. Quote-or-Cut Weave (Two-Gate Flow)

1. **Gate 1 (Outline first):** Propose 3 distinct hook candidates framed as **Target — Transformation — Stakes** quoting braindump phrases, map a beat-by-beat outline citing exact braindump lines (marking gaps `[GAP]` with the question to fill them), lint the outline with `creative_lint.py lint`, and confirm approval before drafting prose.
2. **Draft beat by beat:** Lift verbatim phrasing from the braindump, smoothing lightly for grammar while respecting `keep:`/`cut:` cadence tokens.
3. **Tag `[INVENTED]` bridges & write hook last:** Mark every connective sentence not grounded in source notes with `[INVENTED]`. Draft the opening hook **last** so it promises only what the finished body proves.
4. **Enforce `< 25%` `[INVENTED]` ceiling:** Run `creative_lint.py metrics --check-invented`. If it exits `1`, return to gathering real stories/examples rather than padding synthetic bridges. Leave surviving `[INVENTED]` tags visible for creator review.

## 3. Craft Checklist (Post-Lint Pass)

1. Open on concrete stakes or a scene, never throat-clearing.
2. Cash every abstraction within one sentence using a real number, named case, or observable scene.
3. Open a real question early and close that loop explicitly before finishing (held across `>= 200` words on talks).
4. Announce list counts up front (`"three constraints"`, `"two shifts"`).
5. Plant closing callbacks echoing concrete details introduced early.
6. Unpack insider jargon inline (`"X just means Y"`).
7. Prefer natural connective glue (`So`, `And`, `But`, `Now`) over formal essay transitions (`However,`, `Therefore,`) in spoken scripts.
8. Alternate dense stretches with `3–6` word punch lines; eliminate `5+` consecutive `20+` word sentences.
9. Ground metaphors in lived reality the audience touches weekly — strip `journey`, `landscape`, `symphony`, and fake-casual props (`"Tuesday coffee"`).

## 4. Spoken Rehearsal & Skeptical Q&A

1. Check `creative_lint.py lint --surface spoken` (no blocking em/en-dashes or AI clichés) and `creative_lint.py metrics --wpm <measured_wpm>`.
2. Compare estimated runtime (`runtime_mmss`) against target slot, flag tongue-twisting consonant clusters or nested parens, and verify pattern resets across long stretches.
3. Roleplay skeptical audience/panel Q&A matching the real room — never softballs — then step out with what landed, which line triggered skepticism, and one concrete rewrite to drill.

## 5. Three-Second Slide & Deck Critique

Score every frame against four rules before editing:
1. **3-second grasp:** Viewer sees the single takeaway in 3 seconds without reading dense prose (`<= ~8` words per visual element).
2. **Assertion headlines:** Title states the claim (*"Churn halved after dropping step 3"*), never a generic topic label (*"Onboarding Results"*).
3. **Earn every frame:** Frame informs, proves, or transitions — cut decorative filler.
4. **Static-card ban:** Replace multi-bullet text slides with hero stats, split comparisons, staged diagrams, timelines, or concrete visual metaphors.

## 6. Story, Character & World Canon

Keep project canon separated under explicit piece/world headings in `canon.md` so projects never bleed together, record killed angles explicitly so future sessions stop reviving them, and treat unconfirmed lore or plot fixes as options until chosen.
