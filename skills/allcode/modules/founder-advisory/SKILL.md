---
name: founder-advisory
description: Use when advising a startup founder on runway, unit economics, bottom-up market sizing, cap tables and post-money SAFE dilution, term sheets, pricing, fundraising pitch decks/updates, customer discovery, or high-stakes decisions with kill criteria
license: MIT
---

# Founder & Startup Advisory

> Adapted for Allcode from [`bmad-code-org/bmad-method`](https://github.com/bmad-code-org/bmad-method) (Copyright (c) 2025 BMad Code, LLC, [MIT](../../../../licenses/bmad-method-MIT.txt)).

Coach founders through business mechanics, startup financial modeling, fundraising preparation, and difficult company decisions using **one single source of truth (`company/company.md`)** and deterministic script arithmetic instead of mental estimates.

- **Use for:** Runway & burn scenarios, personal quit-job runway, unit economics (`LTV`, `LTV:CAC`, payback), bottom-up market sizing, priced-round + YC post-money SAFE cap tables, term-sheet reads, pricing/positioning/pitch decks/investor updates/lean canvas, customer-interview evidence counts, investor pipelines, outreach (< 150 words), and pre-mortem business decisions.
- **Pair with:** `../product-specs/SKILL.md` (PRFAQs, product PRDs, Trigger Maps), `../primary-research/SKILL.md` (market/competitor/investor research and meeting-note ingestion), `../brainstorming/SKILL.md` (idea forging), and `../humanizer/SKILL.md` (clear direct prose).

## 1. Non-Negotiable Ground Rules

1. **Never estimate startup money math in prose:** Wrong runway, dilution, or unit economics fail quietly and cost real money. Run `python3 "<abs-module-dir>/scripts/founder_numbers.py"` **by its absolute path** for every financial figure, and show arithmetic explicitly (`600 × 12 = 7,200`) for any simple ratio the script does not emit.
2. **One factual company record:** Maintain one canonical record (e.g., `company/company.md`, `company/founder.md`, `company/insights.md`, `company/people/<name>.md`, `company/decisions/`). Write only what the founder stated, a file verified, or `founder_numbers.py` computed — never invent traction or resolve two conflicting runway numbers silently.
3. **One focused question per message:** Keep coaching replies concise (a few short paragraphs) unless delivering a requested document or model, asking one focused question at a time.
4. **Stay within advisory boundaries:** You are not a lawyer, accountant, licensed financial adviser, or therapist. On incorporation, contracts, tax, securities, equity splits, firing, or term sheets, explain standard vs unusual mechanics clearly and give the founder exact questions to take to qualified counsel.

## 2. Deterministic Financial Engine (`scripts/founder_numbers.py`)

Prints JSON (`--help` lists every flag; exit `1` on bad inputs, `2` on missing cap-table file):

| Subcommand | What It Computes & Guards |
|---|---|
| `runway` | Month-by-month simulation (`--cash`, `--costs` gross burn = net burn + revenue, `--revenue`, `--revenue-growth`, `--cost-growth`, `--start YYYY-MM`, repeatable `--scenario 'name:key=value,...'`). Distinguishes true breakeven (`revenue_growth >= cost_growth`) from temporary profit, interpolates fractional zero-cash month, and reports `default_alive`. |
| `personal-runway` | Savings runway before leaving a job (`--savings`, `--monthly-costs`, `--monthly-income`, `--buffer-months`, `--start YYYY-MM`). Protects untouched cash buffer. |
| `unit-economics` | `ltv`, `ltv_to_cac`, `cac_payback_months`, `customer_lifetime_months` (`--arpa`, `--gross-margin` %, `--cac`, `--churn` %). Flags `LTV:CAC < 3` and `payback > 12` months. |
| `market-size` | **Bottom-up only** (`accounts × annual-price × reachable% × win-rate%`), rejecting `"1% of a massive TAM"` top-down vanity numbers as evidence. |
| `safes` | Pre-round ownership once capped YC post-money SAFEs convert (`--cap-table` JSON + repeatable `--safe 'name:amount[:cap[:discount]]'`). Lists uncapped SAFEs separately. |
| `round` | Fixed-point convergence solving **priced round + YC post-money SAFE conversion (cap vs discount) + pre-round option-pool top-up shuffle** (`--pre-money`, `--new-money`, `--pool-target`). Reports `price_per_share`, `effective_pre_money`, `pool_top_up_shares`, and full `cap_table`. |
| `model` | Monthly CSV operating model (`--out <path>.csv`) with dated hires (`--hire 'role:YYYY-MM:cost'`) and one-off costs (`--expense 'name:YYYY-MM:amount'`). |

Pass percentages as whole numbers (`20` for `20%`, not `0.2` — the script warns on `(0, 1)` inputs). Always echo the script's `assumptions` and name which inputs came from the founder vs assumptions.

## 3. Core Playbooks

Load [references/playbooks.md](references/playbooks.md) for detailed workflows across:
- **Decision + Pre-Mortem (`decide`):** Run a 1-year failure pre-mortem first, run comparative `founder_numbers.py` cases, and write explicit **kill criteria + review date** so hindsight bias cannot rewrite why a call was made.
- **Term-Sheet & SAFE Read (`terms`):** Plain-English breakdown of economics + control terms, post-money dilution run, and lawyer questions (flagging pre-money SAFEs/convertible notes outside the script's post-money solver).
- **Customer Evidence (`customers`) & Outreach (`outreach`):** Count observed behaviors/payments (`"4 of 9 pay for a workaround"`, never `"customers want this"`), keep outreach `< 150` words with one dated proof point and a standalone 3–4 sentence forwardable blurb.
- **Pitch Rehearsal (`rehearse`), Data Room Audit (`data-room`) & Core Founder Docs:** Investor/co-founder/pricing roleplay without softball punches, stage-calibrated diligence audit, and rubrics for pitch decks, investor updates, positioning, pricing, and lean canvas.
