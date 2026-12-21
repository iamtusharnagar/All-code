# Laws of UX, Behavioral Ergonomics & Cognitive Guardrails

Concrete, testable interface rules grounded in perceptual psychology, HCI research, and empirical replications. Use these laws during design (`ui-design`), refinement (`passes.md`), and review (`critique-and-audit.md`) to catch real interaction flaws rather than repeating textbook slogans.

## How to Apply These Laws

- **Precedence:** Explicit user requirements, safety, and WCAG 2.2 AA ([accessibility-forms.md](accessibility-forms.md)) always outrank psychological heuristics.
- **Mode calibration ([surface-modes.md](surface-modes.md)):**
  - *Operate* (apps, dashboards, forms): lean hard on Jakob's, Fitts's, Steering, Tesler's, Postel's, spatial memory, feedback loops, and error prevention.
  - *Read* (docs, articles, reports): prioritize visual hierarchy, layer-cake scanning, proximity, Prägnanz, and recognition over recall.
  - *Persuade* (landing pages, pricing): prioritize visual hierarchy, Von Restorff isolation, Peak-End clarity, honest framing, and choice clarity without deceptive nudges.
  - *Experience* (portfolios, galleries): protect figure-ground, continuity, Aesthetic-Usability craft, and task-safe transitions.
- **Platform target arbitration:** Never collapse native and web minimums into one magic number — use `44pt` on iOS, `48dp` on Android, and on web meet WCAG 2.5.8 (`24×24 CSS px` minimum or `24px` spacing circle exception, targeting `44×44px` comfort on primary touch controls).

---

## 1. Perception & Gestalt Grouping

Based on Max Wertheimer (1923) and later extensions by Stephen Palmer (1992) and Palmer & Rock (1994). Users parse visual relationships before reading a single word.

| Principle | Rule & Empirical Basis | Do | Don't |
|---|---|---|---|
| **Law of Proximity** | Elements placed close together read as one group (stronger than distant color cues). | Keep inner spacing strictly smaller than outer spacing (`label -> input` tighter than `field -> next field`; list gap `<` section gap). | Space labels evenly between the input above and below, or spread related actions across opposite corners. |
| **Law of Similarity** | Items sharing shape, color, size, or weight read as having the same role or behavior. | Give controls with the same job one consistent style, and give static labels/badges a clearly different style from buttons. | Style non-clickable pills to look like action chips, or assign five button colors to the same action tier. |
| **Law of Common Region** *(Palmer 1992)* | A shared border, background step, or container overrides proximity and similarity to form one group. | Use whitespace (proximity) first; add a surface step or hairline region only when distinct items sit close together or carry separate actions. | Wrap cards inside bordered cards inside tinted panels until borders compete with the content. |
| **Law of Uniform Connectedness** *(Palmer & Rock 1994)* | Elements joined by visible lines, connectors, arrows, or continuous fills bind more strongly than proximity or similarity alone. | Connect pipeline steps, org trees, slider tracks, and popover carets to their owner with crisp hairlines or directional stems. | Float tooltips, legends, or multi-step nodes without clear visual ties to the object they describe. |
| **Law of Prägnanz (Good Gestalt)** | People interpret complex or ambiguous visuals as the simplest, most stable form requiring the least mental effort. | Align layouts to clean grids, keep icon silhouettes simple, and separate visual layers clearly. | Mistake "minimal" for hidden labels or stripped-out cues (`mystery != minimalism`); clutter screens with noisy overlays. |
| **Figure-Ground** | The eye separates the focal subject (*figure*) from the surrounding context (*ground*) immediately. | Dim/scrim backdrops behind dialogs and drawers, maintain `>= 4.5:1` foreground contrast, and keep hero headlines over calm negative space. | Place body text over busy photography, competing gradients, or low-contrast tinted cards that blur foreground and background. |
| **Law of Continuity** | The eye follows smooth alignments, curves, baselines, and sequences rather than jumping abruptly. | Align siblings on shared edges/baselines, connect progress steps along one rail, and let a partial next card peek inside horizontal scrollers. | Scatter icons and labels off-axis or crop a carousel flush so nothing hints that more items sit off-screen. |
| **Law of Closure** | The brain completes simple missing strokes to perceive a whole shape. | Use clean minimal line icons and subtle cropped frames where the silhouette stays unmistakable at `16–24px`. | Over-abstract icons or crop functional labels/buttons so controls look broken or incomplete. |
| **Law of Common Fate** | Elements moving together in the same direction and timing read as one coupled unit. | Animate drawers, menus, accordion bodies, and dragged rows with their shadows/headers together; keep static chrome still and honor `prefers-reduced-motion`. | Scatter unrelated elements in different directions on hover or page load. |

---

## 2. Attention, Visual Hierarchy & Scanning

- **Visual Hierarchy (F-shaped vs. Layer-Cake Scanning, NN/g):** On unformatted walls of text, eye-tracking shows users fall back to **F-shaped scanning** (reading top lines, skimming left edges, missing right-side content). Clear headings, short paragraphs, and scannable bullets enable **layer-cake scanning**, where eyes jump cleanly across meaningful headings. Build three distinct visual tiers (one focal point, scannable anchors, quiet metadata) and verify with the **squint test**: blurred at a glance, the primary action, main heading, and groupings must still read in order.
- **Von Restorff Effect / Isolation Effect *(Hedwig von Restorff, 1933)*:** Among uniform items, the single distinct one draws attention and sticks in memory. Isolate **one** primary CTA, recommended pricing tier, or urgent alert per decision area using size, fill, or surface step. *Failure mode:* styling three buttons, two badges, and four banners as "highlighted" cancels the effect completely.
- **Aesthetic-Usability Effect *(Kurosu & Kashimura, 1995; Tractinsky, 1997)*:** People perceive cleaner, better-proportioned interfaces as easier to use — and tolerate minor friction longer. *Critical review trap:* visual polish can **hide real usability defects** during stakeholder demos and screenshot-only reviews. Always pair aesthetic review with keyboard traversal, empty/error states, and real task checks.
- **Banner Blindness *(Benway & Lane, 1998)*:** Users automatically tune out elements styled or positioned like ads (top full-width promo strips, flashing boxes, noisy right-rail blocks) — even when those boxes hold essential warnings or product features. Place real notices inline beside the affected task using calm, native chrome styling.
- **Selective Attention & Change Blindness:** People focusing on one control routinely miss silent mutations elsewhere on screen (a cart counter updating, a filter clearing, a validation error off-screen). Surface updates near the trigger with a brief visual change, focus move when appropriate (failed submit error summary), and `role="status"` / `aria-live` announcements for assistive technology.

---

## 3. Memory, Chunking & Cognitive Load

- **Miller's Law *(1956)* vs. Cowan's Capacity Limit *(2001)* — Reconciled:**
  - *Active ungrouped working memory:* Nelson Cowan (2001) refined George Miller's classic `7 ± 2` estimate down to roughly **4 chunks (`3–5`)** when people cannot rehearse or group items. Keep **decision points, comparison cards, and ungrouped visual clusters to `<= 4` items** (matches `critique-and-audit.md`).
  - *Chunked/formatted sequences:* Miller's **`5–9` (`7 ± 2`)** serves only as the outer range for **chunked** content or section groupings (formatted phone numbers, card digits, verification codes, grouped feature sections).
  - *Crucial misconception:* Neither limit caps **visible navigation menus or reference lists**. Visible labels rely on *recognition*, not *recall* — organize large menus clearly with headings, search, and filters instead of hiding valid destinations just to hit a magic count of 7.
- **Recognition Rather Than Recall *(Nielsen Heuristic #6)*:** Keep active filters, recent queries, chosen items, format examples, and prior-step inputs visible so users never memorize codes or hold details in their head between screens (**zero memory bridges**). Pairs directly with WCAG 3.3.7 (Redundant Entry).
- **Serial Position Effect *(Murdock, 1962 — Primacy & Recency)*:** People recall the **first** and **last** items of a list, tab bar, or flow best and forget the middle. Place key navigation destinations, primary summary facts, and top actions at the edges; put secondary or infrequent items in the center.
- **Spatial Memory:** Muscle memory builds quickly on repeat tools. Keep core navigation, help menus (WCAG 3.2.6 Consistent Help), save/cancel slots, and toolbar controls in fixed locations. Never reshuffle menu order dynamically based on recent clicks.
- **Paradox of the Active User *(Carroll & Rosson, 1987)*:** Users skip manuals and tutorials to start producing immediately, even when learning upfront would save time. Replace forced multi-step tours with clear defaults, skippable guidance, interactive sample states, and concise contextual hints inside empty states.

---

## 4. Decision, Choice & Mental Models

- **Jakob's Law *(Jakob Nielsen, 2000)*:** Users spend most of their time in *other* products, so they expect yours to follow familiar patterns for search (`/` or `Cmd/Ctrl+K`), form controls, pagination, settings, cart/checkout, and back navigation. Innovate only when a novel control removes a proven domain bottleneck; test it clearly.
- **Mental Models & Conceptual Models *(Craik, 1943; Norman, 1988)*:** Name screens, objects, and actions after how users think about their work, never after internal database tables, service names, or vendor acronyms. When the system behaves surprisingly, update the conceptual model or add clear feedforward.
- **Hick-Hyman Law *(Hick, 1952; Hyman, 1953)*:** Decision time grows logarithmically with the number and complexity of choices. Cut competing primary CTAs (`1` primary, at most `1` quiet secondary), group dense option menus under plain headings, and defer secondary settings behind progressive disclosure. *Expertise caveat:* Hick's law hits *unfamiliar, unstructured* lists hardest — experts scanning categorized, alphabetical, or familiar toolbars process options much faster than raw count predicts.
- **Choice Overload *(Iyengar & Lepper, 2000; Scheibehenne, Greifeneder & Todd, 2010 meta-analysis)*:** Across 50 studies (63 conditions), average choice overload was near zero — paralysis hits specifically when **decision criteria are unclear, users lack preference clarity, or options lack grouping and comparison cues**. When a catalog genuinely needs many choices, solve overload with clear filters, sensible defaults, honest recommendations, and side-by-side comparison rather than cutting valid options.
- **Progressive Disclosure *(Nielsen, 1995/2006)*:** Show essential controls needed by most users first; tuck rare, expert, or secondary parameters behind `<details>`, expandable rows, or secondary drawers. Never hide fees, errors, destructive consequences, or privacy choices behind extra clicks.
- **Pareto Principle (80/20 Rule) *(Pareto, 1896; Juran)*:** Roughly 80% of everyday use concentrates in 20% of actions. Give the core daily tasks one-click reach on the primary canvas; tuck low-frequency configuration into overflow or settings.
- **Weber's Law (Just Noticeable Difference):** Perceived change scales with the baseline. Tiny refinements slip in smoothly; abrupt full-interface overhauls disrupt habits and provoke backlash. On live products, preserve navigation landmarks and key workflows, ship breaking layout shifts incrementally, and give brief migration cues.

---

## 5. Interaction, Motor Control & Feedback Loops

- **Fitts's Law *(Paul Fitts, 1954)*:** Time to hit a target scales with `log2(distance / width + 1)`. Make primary actions large enough for effortless acquisition (respecting platform targets in *How to Apply*), place frequent actions close to natural rest zones (bottom thumb arc on mobile; form ends and modal footers on desktop; screen edges/corners on desktop pointer UI where the pointer stops automatically), and keep destructive buttons separated from safe confirmations.
- **Accot-Zhai Steering Law *(Accot & Zhai, 1997)*:** Guiding a pointer through a constrained corridor (cascading hover submenus, narrow sliders, horizontal scrubbers) scales linearly with `path length / width`. Widen tunnels, add diagonal safe-zone timing on nested hover menus, prefer click-to-open popovers over fragile hover flyouts, and always provide keyboard/button single-pointer alternatives (WCAG 2.5.7).
- **Norman's Interaction Mechanics *(Don Norman, 1988 / 2013)*:**
  - *Affordance & Signifier:* Affordance is what action is physically possible; the signifier is the visible cue showing *where* and *how* to act (underlined links, button borders, cursors, drag handles paired with visible Move up/down buttons). Never rely on invisible hover-only or gesture-only actions.
  - *Natural Mapping:* Arrange controls so layout and direction mirror their effect (left/right steppers, top-to-bottom priority lists, RTL mirroring per [rtl.md](rtl.md)).
  - *Constraints & Poka-Yoke (Mistake-Proofing):* Make invalid states impossible where practical (prevent return date before departure, clamp numeric bounds, keep safe defaults) rather than rejecting users only after submit.
  - *Gulfs of Execution & Evaluation:* Minimize the **Gulf of Execution** ("How do I make it do what I want?") with clear labels and **feedforward** previews before click. Minimize the **Gulf of Evaluation** ("Did it work? What state is it in now?") with clear status, inline confirmations, and plain error text.
- **Closed Feedback Loops & Response-Time Ladder *(Doherty & Thadani, 1982; Nielsen, 1993)*:**
  Every user action closes four beats: **(1) Feedforward** (clear verb label, hover cue, expected outcome) -> **(2) Immediate response** -> **(3) Progress / result confirmation** -> **(4) Reversal or recovery**.

  | Latency | Threshold | Required UI Feedback |
  |---|---|---|
  | **`< 0.1s` (100ms)** | Direct manipulation *(Nielsen 1993)* | Instant press/active state, hover change, optimistic local toggle. |
  | **`0.1s – 0.4s`** | **Doherty Threshold** *(IBM 1982)* | Snappy flow — neither user nor system waits; skip heavy spinners (prevent flash). |
  | **`0.4s – 1.0s`** | Noticeable delay | Subtle busy cue or geometry-matched skeleton placeholder (`aria-busy="true"`). |
  | **`1.0s – 10s`** | Attention limit *(Nielsen 1993)* | Clear progress indicator or skeleton + truthful status copy so users know work continues. |
  | **`> 10s`** | Attention lost | Step/percent progress, **Cancel** button, option to navigate away with async completion notice. |

- **Shneiderman's Eight Golden Rules *(cross-check)*:** Consistent terminology and patterns, shortcuts for frequent users, informative feedback, clear task closure, simple error prevention and recovery, easy undo/reversal, internal locus of control (no unrequested redirects, scroll hijacking, or autoplay), and reduced short-term memory load.

---

## 6. Flows, Momentum & Ending Well

- **Peak-End Rule *(Kahneman, Fredrickson et al., 1993)*:** People judge an experience mainly by its emotional **peak** (best or worst moment) and its **end**, rather than the average of every step. Invest care in milestones, checkout/save confirmations, empty states, onboarding payoffs, and graceful error recovery — never dump users on a blank page or abrupt redirect.
- **Goal-Gradient Effect *(Hull, 1932; Kivetz, Urminsky & Zheng, 2006)*:** Motivation accelerates as users approach a visible finish line. Show real remaining steps/counts (`Step 3 of 4`, `2 fields left`) in multi-step flows, setup checklists, and batch uploads.
- **Endowed Progress Effect *(Nunes & Drèze, 2006)*:** People persist longer when a task reads as already started (e.g., 2 of 10 stamps filled vs. 0 of 8 blank). *Honesty rule:* count **real** completed steps (`Account created`, `Email verified`) toward setup progress rather than padding with fabricated empty ticks.
- **Ovsiankina vs. Zeigarnik Effect *(Ovsiankina, 1928; Zeigarnik, 1927; Ghibellini & Meier, 2025 meta-analysis)*:** Popular UX guides claim unfinished tasks stay twice as memorable (Zeigarnik), but Ghibellini & Meier (2025, *Humanities and Social Sciences Communications*) found **no reliable overall memory advantage** (weighted recall ratio ~`0.99`). The companion **Ovsiankina effect** — the behavioral urge to *resume* an interrupted task — **is robust** (~`67%` resumption rate). Design for effortless resumption (autosaved drafts, preserved filters/scroll position, `"Resume draft"` entry point) instead of nagging `"incomplete!"` red badges.
- **Labor Illusion / Operational Transparency *(Buell & Norton, 2011)*:** People trust results more when they can see real work happening behind the scenes. During genuine multi-second waits (search across sources, report builds, exports), list real active steps (`"Checking 4 sources"`). Never insert fake artificial delays to make instant responses feel slower or "more thorough."
- **Parkinson's Law *(Parkinson, 1955)*:** Tasks expand to fill the available time and space. Keep forms short, limit optional open-ended fields, break long flows into focused steps, and state realistic completion time up front (`"Takes ~2 minutes"` only if verified).

---

## 7. Simplicity, Robustness & System Complexity

- **Tesler's Law / Law of Conservation of Complexity *(Larry Tesler, c. 1984)*:** Every product has irreducible complexity; you choose whether the **code** carries it or the **user** does. Absorb timezone conversion, tax math, formatting, retries, and sensible defaults inside software so forms stay minimal.
- **Postel's Law (Robustness Principle) + RFC 9413 Security Caveat *(Jon Postel; Thomson & Schinazi, RFC 9413, 2023)*:**
  - *Forgiving on harmless formatting quirks:* trim leading/trailing whitespace, ignore spaces/hyphens/parentheses in phone numbers and codes, accept accented names and apostrophes, keep paste enabled in every input including OTP and password fields.
  - *Strict on ambiguity and security:* RFC 9413 documents how silently accepting malformed inputs entrenches bugs, causes parser differentials, and opens injection holes. **Never silently coerce** ambiguous dates (`01/02/03`), financial amounts, permissions, auth tokens, or destructive commands — display the normalized interpretation clearly or reject with a specific fix.
- **Occam's Razor:** When two designs handle the same job and edge states equally well, choose the one with fewer controls, concepts, screens, and visual layers. Pairs with `distill` in [refinement-tactics.md](refinement-tactics.md).

---

## 8. Cognitive Biases & Ethical Guardrails (Deceptive Patterns Check)

Psychological effects cut both ways. Never ship Harry Brignull's **deceptive patterns** (*dark patterns*) that exploit user shortcuts against their own interest:

| Principle / Bias | Helpful Design (Do) | Deceptive Pattern (Never Ship) |
|---|---|---|
| **Default Effect** | Pre-select safe privacy settings, common locales, and non-destructive defaults. | Pre-check marketing consent, tracking, paid add-ons, or auto-renewals (forcing opt-out). |
| **Anchoring & Framing** | Show honest reference pricing, plain units, and clear annual-vs-monthly totals. | Fake crossed-out "was" prices, hidden drip fees, or guilt copy (*"No, I prefer paying full price"* / confirmshaming). |
| **Loss Aversion & Sunk Cost** | Warn once on real unsaved edits and offer clean data export before account deletion. | *Roach motel* flows (easy signup, buried multi-step cancellation) or manipulative loss warnings. |
| **Goal-Gradient / Endowed Progress** | Track genuine completed steps with a clear `Skip` option. | Fake initial progress percentages or endless unskippable checklists. |
| **Von Restorff Effect** | Isolate the user's primary task action clearly. | Bright `"Accept all"` beside low-contrast hidden `"Reject all"` on consent banners. |
| **Social Proof & Scarcity** | Cite current, verified, dated counts or real inventory limits. | Fabricated viewer counts, resetting countdown timers, or invented `"Only 2 left"` banners. |

---

## 9. Quick UX-Laws Ship Checklist

Run these 12 checks alongside [critique-and-audit.md](critique-and-audit.md) before marking a UI complete:

1. **Squint & layer-cake hierarchy:** Primary focal point, headings, and muted metadata read in order without competing walls of prose.
2. **Proximity beats nested boxes:** Inner spacing `<` outer spacing; cards appear only where common region earns its border.
3. **One isolated highlight (Von Restorff):** Each decision zone has one primary CTA/focal item; uniform roles look uniform (similarity).
4. **Cowan `<= 4` ungrouped clusters:** Decision points stay concise (`<= 4` visible choices where possible; grouped/searchable when larger); no artificial cap on scannable nav if recognition stays clear.
5. **Edge anchoring (Serial Position):** Key nav items and summary actions sit at the start/end of lists, not buried in the middle.
6. **Zero memory bridges (Recognition > Recall):** Prior inputs, active filters, units, and format hints stay visible; WCAG 3.3.7 respected.
7. **Target & steering ergonomics (Fitts + Accot-Zhai):** Platform-appropriate targets, separated destructive actions, no fragile hover-only nested tunnels.
8. **4-beat feedback & timing ladder:** Feedforward -> `< 100ms` press / `< 400ms` snappy response -> skeleton/progress `> 400ms` -> cancel/async `> 10s` -> undo/recovery.
9. **Postel safe, RFC 9413 strict:** Tolerates harmless formatting/paste quirks; never silently guesses ambiguous dates, money, permissions, or malformed security inputs.
10. **Resumable, honest flows (Ovsiankina + Goal-Gradient + Peak-End):** Drafts/state survive interruption; progress counts real steps; endings confirm clearly and offer next steps.
11. **Aesthetic-Usability guard:** Visual polish verified separately from real task completion, keyboard traversal, and empty/error paths.
12. **Zero deceptive patterns:** Honest defaults, symmetric consent choices, easy cancellation, and verified-only social proof/scarcity.

---

Part of Allcode `ui-design`. Primary empirical references: Wertheimer (1923), Von Restorff (1933), Hull (1932), Miller (1956), Fitts (1954), Hick (1952) & Hyman (1953), Murdock (1962), Doherty & Thadani (1982), Tesler (1984), Carroll & Rosson (1987), Norman (1988/2013), Palmer (1992), Nielsen (1993/2000), Kahneman et al. (1993), Palmer & Rock (1994), Kurosu & Kashimura (1995) & Tractinsky (1997), Accot & Zhai (1997), Benway & Lane (1998), Cowan (2001), Kivetz et al. (2006), Nunes & Drèze (2006), Scheibehenne et al. (2010), Buell & Norton (2011), Thomson & Schinazi (RFC 9413, 2023), and Ghibellini & Meier (2025). Synthesis also informed by Jon Yablonski's *Laws of UX* and Nielsen Norman Group guidelines (no external text copied).
