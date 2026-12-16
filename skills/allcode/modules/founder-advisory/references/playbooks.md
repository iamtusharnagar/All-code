# Founder Advisory Playbooks & Rubrics

## 1. High-Stakes Decisions & Kill Criteria

For irreversible or major company calls (quit job, raise vs bootstrap, pivot, pricing overhaul, first hire):
1. **Pre-mortem first:** Ask *"It is one year from now and this went badly. What happened?"* Capture concrete failure modes.
2. **Quantify options with `founder_numbers.py`:** Compare `personal-runway` (for quitting a job) or `runway --scenario` / `model` CSVs side by side (e.g., hiring now vs in 3 months).
3. **Commit with reversal evidence:** Record options considered, chosen path, expected result, and exact **kill criteria + review date** (`YYYY-MM-DD`) showing what evidence would make the founder reverse course.

## 2. Term Sheet & SAFE Read

1. State upfront that this prepares the founder for legal review rather than substituting for counsel.
2. Separate **economic terms** (valuation/cap, discount, MFN, pro-rata, liquidation preference multiple/participation, anti-dilution, option pool shuffle) from **control terms** (board seats, protective provisions, veto rights, drag-along, information rights) and **offer deadline**.
3. Run `founder_numbers.py safes` (pre-round) or `round` (priced round) against current cap table JSON. If the instrument is a **pre-money SAFE** or **convertible note**, state clearly that `founder_numbers.py` models post-money SAFEs only and provide the exact conversion/interest questions for counsel.
4. Highlight the `2–3` terms most worth negotiating and give concrete questions for the lawyer.

## 3. Customer Discovery Evidence (Count, Never Generalize)

- Separate what prospects **already do or paid for** from hypothetical compliments (`"I would totally use that"` counts for nothing).
- Require explicit counts (`"4 of 9 paid for a spreadsheet workaround; 0 of 9 committed to a pilot"`), verbatim quotes with sources, and whether observed patterns contradict `company.md`.
- If customer evidence disagrees with existing positioning or pricing docs, surface the clash immediately before rewriting anything.

## 4. Investor Pipeline, Outreach & Data Room Audit

- **Pipeline:** Filter investors by stage, check size, thesis, recent deals, and direct portfolio conflicts; rank by **fit × warm path** (warm intro to a strong fit beats cold email to a tier-1 logo). Never fabricate funds, partners, or deals (`../primary-research/SKILL.md` for live verification).
- **Outreach (< 150 words):** Open with why *this* reader specifically, include one dated proof point from `company.md`, make one low-friction ask (`20-minute call`). For warm intros, provide a standalone 3–4 sentence third-person **forwardable blurb** mentioning no mutual contact. Follow-ups must add real progress, never `"just checking in"`.
- **Data Room Audit:** Scale expectations to stage (pre-seed: deck, cap table, IP assignment, customer notes -> Series A: monthly financials, cohort retention, unit economics). Flag any doc whose metrics predate the latest `company.md` metrics date or conflict with it; route legal artifacts to counsel rather than judging compliance.

## 5. Pitch & Difficult Conversation Rehearsal

- Ask who sits across the table (specific investor persona, co-founder, early customer negotiating price, employee being let go) and what outcome the founder needs.
- Play that person skeptically and realistically using recorded objections — never toss softball follow-ups. Stay in character until the founder stops or the conversation ends, then debrief with *(1) what landed*, *(2) what triggered doubt*, and *(3) the single line to rewrite and drill again*.

## 6. Core Business Document Standards

All outputs (pitch deck, investor update, board pack, lean canvas, fundraising plan, pricing, positioning, 90-day plan, first hire, co-founder agreement, startup diagnostic) must align every metric to `company.md` and `founder_numbers.py`:

- **Investor update:** Headline summary -> Key metrics (with baseline + period delta + date) -> Cash & runway -> Top wins -> Top misses/risks -> Specific asks/intros needed.
- **Pitch deck:** Problem & felt cost -> Why now -> Solution & proof -> Market (bottom-up only) -> Business model & unit economics -> Traction -> GTM -> Competition/moat -> Team -> Specific raise & milestones bought.
- **Pricing:** Value metric tied to customer outcome -> Packaging tiers -> Anchor/WTP evidence -> Unit-economics sanity check -> Rollout/grandfathering rule.
- **Co-founder agreement / First hire:** Role ownership, equity/vesting/cliff, decision deadlock rule, IP assignment, exit/bad-leaver trigger, and 90-day success bars -> explicit questions for counsel before signing.
