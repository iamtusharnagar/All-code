# Job-Driven Page Anatomy, Macrostructures & Fold Geometry

Build every landing page or showcase around what a visitor came to do and what real material the project actually supplies, rather than stamping a generic hero + 3 cards + metrics + newsletter signup box.

---

## 1. Ten Visitor Jobs (Build From the Job)

Identify the page's single primary job before picking sections. Put the job's action word in navigation (`Book`, `Tickets`, `Shop`, `Listen`, `Start free`) and end the page on the job's natural close — never an email signup form by default.

| Job | Where Action Lives | Native Category Sections | Natural Close |
|---|---|---|---|
| **subscribe** (newsletter, waitlist, podcast) | In hero (and often *is* the hero); podcast adds latest episode + player | Sample issue set as it arrives, who writes it, dated archive Index; reader count only if given | Second subscribe field below archive, or archive itself (the one job where email close is native) |
| **book** (restaurant, class, clinic, studio) | Booking picker (`party`, `date`, `time`) or next free slots in nav + hero, repeated beside menu/classes | Room/food photograph, Switcher menu (lunch/dinner) or Schedule timetable, how to find it, hours & address | Hours, address, and booking again |
| **visit** (shop, gallery, venue, place) | Today's hours & address in nav or hero; tickets/donate only if present | What is on now as lead photo, dated upcoming rows, Rail/Grid of shelves, getting there | Visit details & address, or mailing list for next openings |
| **attend** (event, festival, race, conference) | Tickets in nav from fold 1; date & place in headline | Lineup/speakers Index set large, Schedule by day, ticket tiers with prices, venue & travel, FAQ | Tickets again, FAQ, or mailing list for next edition |
| **buy** (physical product, small shop) | Product with price & options (`Offer`) often as hero; buy action after proof or sticky price bar | Range as tiles or Rail with prices, close-up product in use, making process, delivery & guarantee facts | Offer again, new arrivals, or guarantee (footer email only) |
| **try** (app, game, desktop tool) | Platform download/store buttons right under headline | Real product captures (`capture.mjs`), named moments (Pinned or Switcher, not icon tiles), before/after, platforms | Download beside one last screen (games stay short: 5–6 blocks) |
| **sign up** (software, API, dev tool) | `Start free` (or install command) in nav + hero with 1-line terms | Product at work (captured or coded slot), named workflow moments, code/integration sample, pricing Switcher, FAQ | Hero action in a compact Band, or code sample (never a newsletter) |
| **hire** (studio, freelancer, architect) | Plain contact (`email`, `phone`, `"Talk to us"`) in nav and after work; no form required | Index/list of projects (`name`, `client`, `year`, `place`) with visuals, one opened case, services list, studio location | Contact details per office |
| **join** (club, community, membership) | Join or `"Your first visit"` in hero | Session preview shown, Schedule of times/places, membership rows with prices, first-visit guide | First visit, membership options, or signup field |
| **listen** (band, film, podcast, publication) | Current release/issue with listen/watch/order buttons side by side | Release cover + track/contents Index, tour/screening rows with ticket links, earlier catalogue Rail, live photo/video | Dates, catalogue, or mailing list (artist pages can be 3 blocks) |

**Missing factual details:** When a job needs content the prompt did not supply (venue, date, price), never invent facts. Mark at most two essential missing blanks per page with `<span class="fill" data-fill="venue">Venue to be announced</span>` (muted dashed outline, never disguised as a link), or build a clearly labeled sample (`example.com`, round placeholder values) and list every missing slot/endpoint in the final handoff.

---

## 2. Twenty-One Landing Macrostructures

Pick a whole-page structural shape rather than repeating `Hero -> 3 cards -> CTA -> 4-column footer`.

| Macrostructure | Structural Core & Divider | Best Reach |
|---|---|---|
| **01 · Bento Grid** | Mixed-span grid (`1x1`, `2x1`, `1x2`, `2x2`) inside or right below hero; `--gap-columns` is the divider; tight image crops | Many entry points, feature overviews, modular SaaS |
| **02 · Long Document** | Single `60–65ch` column, continuous prose (`line-height >= 1.65`), bold inline heads, verb links inside text, negative-space dividers | Memos, founder notes, philosophical products, case stories |
| **03 · Marquee Hero** | Poster-scale display (`clamp(4rem, 10vw, 9rem)`) fills fold 1 (`<= 1` sentence + 1 action at foot); thick rule or paper flip below fold | Portfolios, declarative indie products, "who we are" launches |
| **04 · Stat-Led** | Hero led by a real user-given figure (`tabular-nums`) paired with a plain headline explaining it; hairline-divided figures & charts (`<= 1` Y-axis) | Data-backed B2B, impact/climate reports, fintech proof |
| **05 · Workbench** | Guided product tour using real captures (`<figure>` + factual `<figcaption>` + inline annotation), optional sticky action bar after third capture | SaaS, dev tools, editor extensions, real working software |
| **06 · Conversational FAQ** | Bold user questions + direct first-person answers (open rows or `<details>` disclosures) with anchor jumps | Products overcoming trust/migration objections, clear pricing/terms |
| **07 · Manifesto** | Polemical display statements telling the reader what to believe before what to buy; high-contrast rules or bands | Campaigns, advocacy, opinionated tools |
| **08 · Photographic** | One huge photograph dominates each fold; small factual captions (`<figcaption>`) instead of large marketing headlines | Hospitality, food, physical craft, lookbooks, fashion |
| **09 · Quote-Led** | Real, attributed user-supplied quote opens the hero (`>` pull quote + source name/role) above product details | Editorial services, trusted advisory, publication launches |
| **10 · Specimen** | Large serif display, asymmetric spans, hairline rules, typographic CTA; strictly for publishing, type, or writing subjects | Foundries, journals, presses, literary tools |
| **11 · Catalogue** | Uniform SKU/palette/item index grid (`minmax(0, 1fr)`) with clean attributes and filtering; zero hero marketing fluff | E-commerce ranges, inventory, design-token/material shops |
| **12 · Letter** | First-person opening salutation, calm reading column, dated signature sign-off at foot | Founder announcements, launches, personal advisories |
| **13 · Index-First** | Scannable structured link/row index from pixel 0; navigation itself is the page design | Directories, open-source ecosystems, archives, references |
| **14 · Narrative Workflow** | Real `<ol>` / numbered phases (`1 -> 2 -> 3`) walking sequentially through how a customer uses the thing over time | Onboarding flows, process services, clinical/booking journeys |
| **15 · Split Studio** | Diptych rows down the page: copy/specs on one fixed side, proof/visuals on the other, varying row weights | Design studios, architecture, craft workshops |
| **16 · Feature Stack** | Sticky left heading/summary pane paired with scrolling right visual captures (`position: static` under `60rem`) | Multi-workflow software suites, hardware showcases |
| **17 · Type Specimen** | Live interactive scale/weight/OpenType specimen demonstrating a custom typeface (`Type` *is* the imagery) | Type foundries, bespoke design systems |
| **18 · Portfolio Grid** | Filterable project grid (`"View case study"` per card, no hero filler); projects in type if images are pending | Agencies, studios, architectural/photography portfolios |
| **19 · Map / Diagram** | Single large spatial SVG/Canvas diagram (`<= 5` animated nodes, labeled legend) organizing the entire system | Architecture overviews, floor plans, transit/network tools |
| **20 · Ecosystem Index** | Multiple discovery rails (`Featured`, `Latest`, `By category`) each headed by a real `<h2>` with a verb edge link | Marketplaces, community hubs, template/plugin directories |
| **21 · Component Playground** | Live preview + code block pairs with framework switcher tabs (horizontally scrollable under `60rem`) and inline `Copy` -> `Copied` buttons | UI kits, SDK/CLI docs, developer libraries |

### Domain-to-Trio Quick Picks
When the prompt leaves structure open, choose the option most distinct from recent builds:
- **Platform / infra / SaaS launch:** Bento Grid · Workbench · Stat-Led
- **Docs / CLI / SDK / API:** Workbench · Long Document · Component Playground
- **Shop / commerce / merch:** Catalogue · Photographic · Bento Grid
- **Studio / agency / portfolio:** Portfolio Grid · Split Studio · Index-First
- **Restaurant / cafe / menu:** Photographic · Long Document · Catalogue
- **Fintech / payments / trading:** Stat-Led · Workbench · Long Document
- **Conference / event / music:** Marquee Hero · Manifesto · Photographic
- **Newsletter / personal memo:** Long Document · Letter · Index-First

---

## 3. SaaS Honest Section Deck ("Every Deal Deviates Twice")

When building a B2B/SaaS marketing page (`Bento Grid`, `Stat-Led`, `Workbench`, or `Marquee Hero`), compose from honest cards rather than invented hype:

- **Base cards (always safe):**
  1. *Spec sheet* (real limits, formats, versions, regions in `Table` or `Rows`)
  2. *Worked example* (product doing one real job on real input/output in `Showcase` or `Split`)
  3. *Changelog* (recent dated releases proving active maintenance in `Rows`)
  4. *Comparison anatomy* (workflow vs. status quo row-by-row in `Table`, no invented scores)
  5. *Pricing table* (transparent tiers + monthly/annual toggle; avoid `"Contact sales"` on every tier)
  6. *FAQ* (direct objection answers)
  7. *CTA strip* (`Band` with one verb action)
  8. *Footer* (brand close)
- **Material-gated cards (omit unless user supplied real assets/data):**
  - *Hero visual* (real capture or coded `data-slot` product preview; never styled-div fake dashboards)
  - *Logo row* (user's own authorized customer marks only; never `"Trusted by"` placeholders)
  - *Three features* (fold into *Worked example* or *Spec sheet* if lacking distinct captures/metrics)
  - *Testimonials* (verbatim user quotes with real attribution only)
- **Deviate twice every build:** (1) Drop at least one base card (often the generic CTA strip if the hero/pricing already carries the action), AND (2) promote a second base card into fold 1 (e.g., *Spec sheet* or *Worked example* as hero centerpiece) OR meaningfully reorder adjacent beats (e.g., *Pricing* before *Worked example* when price transparency is the pitch). Keep at least 5 cards total.

---

## 4. Hero Postures, 17 Section Compositions & Fold Geometry

### Eight Hero Postures (Vary Beyond Text+Image Splits)
1. **Settled:** Centered vertically inside fold (`100dvh - nav`); text on 6 cols, visual on 6 cols.
2. **Stage:** Text on 5 cols, dominant visual on 7 cols at `60–75%` viewport height (may bleed outer edge).
3. **Banner:** `50–60%` viewport height so section 1 peeks above the fold (ideal for docs, references, utilities).
4. **Ledge:** Tall calm field above with headline anchored near the base.
5. **Corridor:** Single narrow centered column (`<= 44ch`) with oversized display headline.
6. **Poster:** `92–100dvh` full-bleed photograph or canvas with text placed over its calmest region (`>= 4.5:1` scrim).
7. **Counter:** The working action *is* the visual (subscribe field + latest issue, booking slots, buy box, download + capture).
8. **Index:** Content leads immediately at top of fold (lineup, menu, project index) under a compact heading.

### Fold, Density & Section Mass Floors
- **Three viewport checks:**
  - `1280×800`: Hero headline (`<= 7` words / `<= 50` chars), 1-sentence lede (`<= 12` words), primary action, and visual focal point all fit without scrolling.
  - `1440×900`: Hero fills its screen cleanly (`space-below / space-above ~ 1.0–1.5×`, no `> 160px` dead band between lowest content and fold).
  - `1920×1080`: Container capped (`~1360–1520px`) and centered so outer gutters grow rather than stretching grids or widening text measure.
- **Screen word budget:** Aim for `<= 80` visible words per `900px` viewport window (`<= 450` words across a landing page, excluding legal/photo credits).
- **Section mass & rhythm:** Compose `6–9` sections total (`5` minimum on thin prompts), mixing section gaps (`120px`, `144px`, `176px` desktop steps, stepping down at `60rem` and `40rem`). Every section below the hero must span `>= 10/12` columns in its widest row and carry real visual mass (visual `>= 360px` tall, `3–4` item grid, `>= 3` row list/table, interactive control, or display statement) — a bare `h2` + one paragraph is a head block, never a finished section. Keep landing `h2` heads visually scaled (`~40–52px` at `1440px`).
- **17 Section Compositions (never repeat neighbors):** `Split`, `Showcase`, `Grid`, `Bento`, `Rows`, `Table`, `Figures`, `Steps` (real `<ol>` only), `Statement` (max 1/page), `Band` (paper/ink flip), `Form`, `Rail` (horizontal touch/keyboard scroll-snap), `Pinned` (`position: sticky` column beside scrolling steps, unpinned `< 60rem`), `Switcher` (accessible `tablist` states, first tab visible without JS), `Index` (`6–20` scannable rows), `Schedule` (time vs. day/place), `Offer` (photo + options + price + buy action).

---

## 5. Six-Axis Structural Fingerprint (Anti-Repetition Rotation)

Track and vary the structural fingerprint across pages and consecutive builds (`<= 3` shared axes with recent builds):

| Axis | Options |
|---|---|
| **1. Heading placement** | Left-margin · Hanging · Centred display · Bottom-aligned · Overlapping · Sticky/pinned · Numbered `<ol>` · Inline with prose |
| **2. Body composition** | Single column · Two-column asymmetric · Multi-column hyphenated · Marginalia sidenotes · Three equal reference cols · Full-bleed with measure reset · Asymmetric `2-1-3` spans |
| **3. Divider language** | Hairline rule (`0.5–1px`, varied weight/placement) · Ornament (fleuron/mark) · Negative space · Paper-change band · Double rule |
| **4. Button voice** | Solid primary · Outlined · Unstyled verb link · Oversized solid · Typographic weight-only · Form-as-CTA |
| **5. Image treatment** | Full-bleed · Tightly cropped to grid · Inline with text · Margin-aligned · None (type-led) |
| **6. Reveal pattern** | One-shot fade-up stagger · Horizontal sweep · Clip-path text unmask · Number-tick (real figures only) · Terminal typewriter · None (instant) |

---

Part of Allcode `ui-design`. Job anatomies, 21 macrostructures, SaaS honest section deck, hero postures, fold/mass floors, and 6-axis structural fingerprint adapted from [`Nutlope/hallmark`](https://github.com/nutlope/hallmark) ([MIT](../../../../licenses/hallmark-MIT.txt)).
