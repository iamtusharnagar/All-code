# Signs of slop

Go through every group and note each sign you find with where it lives. Each line pairs the sign with its fix.

## Surfaces and color

- Purple to blue, violet to pink, or blue-to-cyan "trust gradients" on backgrounds, headings, cards, buttons or the active nav item → one neutral surface, accent only where it means something
- Unchosen Tailwind indigo/violet accents (`#6366f1`, `#4f46e5`, `indigo-*`, `violet-*`) or raw hex values hardcoded outside root design tokens → pick a domain-grounded palette, define tokens once at `:root`
- Surface-flip ink-on-ink (an inverted dark section, toast, or CTA fill inheriting light-mode dark ink or vice versa) → pair every surface flip with its matching contrast foreground (`--accent-ink`, `>= 4.5:1`)
- Gradient text in headings, numbers or the logo → solid primary text color
- Colored glows, like `shadow-[0_0_20px_rgba(139,92,246,0.5)]`, `drop-shadow` on emoji or glowing pills → remove, depth from surface steps and hairlines
- Radial color washes, decorative spotlight halos, or blurred blobs behind content → remove and ground the surface directly
- Repeating-gradient stripes or two-axis grid-line CSS backgrounds without an actual canvas, map, or blueprint → plain or authentic material surface
- Neutral gray text placed on saturated colored surfaces (washed-out contrast) → tint secondary ink from the surface hue or high-contrast foreground
- Neon or high contrast colored borders → hairline at 6 to 10% opacity
- Many near identical tints of the same hue for text, like five lavenders → three text roles from one neutral ramp
- Every element highlighted, so nothing stands out → one accent used once or twice per screen
- Glass cards with a white inner highlight and a colored shadow → plain raised surface with a hairline; commit to border OR diffuse shadow across a card row instead of pairing both by habit

## Type

- Headings at weight 800 or 900 → 400 to 500 and size for hierarchy
- One italic word inside an otherwise roman heading (`<em>` / `<i>` mid-headline) or a single word highlighted in accent color → set the whole heading in one voice or use a deliberate line break
- Mono used as costume on labels, table heads, or captions when the system is not monospace and the text is not code or figures → body face a step smaller, sentence case, untracked
- Uppercase labels with wide tracking, like `NAVIGATION` or `PAID THIS MONTH` → sentence case at normal or slightly open tracking
- Too many sizes and weights on one screen → a few sizes from the scale (`<= 3` weights total across display and body)
- Numbers in mixed formats, like `$48,210` next to `$124,860.40`, or `07` → one format, tabular figures
- Negative letter spacing on small text, or crushed display tracking (`< -0.07em` reading / `< -0.09em` display) → zero or slightly positive on body; optical display tracking only
- Undersized functional UI text (`< 11px` in nav, buttons, labels, footers, micro-labels) → keep functional text `>= 11px` (legal fine print `>= 10px`) and body copy `14–16px`
- Oversized italic serif hero headlines (`Fraunces`/`Playfair`/`Newsreader` italic) used by autopilot, or justified narrow columns without `hyphens: auto` → intentional roman/sans voice or genuine editorial context; left/start align body copy
- Italic used for emphasis → color or weight instead

## Icons

- Emoji as nav icons, label decoration or status, like 🏠 📥 🚀 💰 ⚠️ 📈 🔥 😬 → one line icon set or nothing
- Emoji inside pills and counts, like `18 👤` → plain number
- Icons in many sizes and colors → one size, one stroke, text role color
- Icons nudged off the column → same icon box width in every row
- A sparkle ✨ for anything AI → remove or use a plain icon only where it explains something

## Spacing

- Arbitrary values, like `mt-[13px]`, `ml-[7px]`, `h-[31px]` → steps on the 4px scale
- Rows in one list with different heights or gaps → one height, one gap
- Groups that sit closer to their neighbours than to their own items → smaller gaps inside groups, bigger between them
- Uneven padding inside sibling cards → one padding
- Big empty gaps above a section and cramped space below it → balanced rhythm

## Copy

- Greeting headlines, like `Welcome back, Damir! 👋` → the page or period as the title
- Exclamation marks and `!!` → plain statement
- Changes without a reference, like `+12%!!` or `3 less!!` → `+12% vs last month`, `3 fewer vs last month`
- Wordy placeholders, like `Search anything...` → `Search`
- Hype words, like supercharge, seamless, unlock, magic, revolutionize, streamline, empower, world-class, enterprise-grade, cutting-edge, next-generation → what the thing actually does
- Aphoristic AI cadence (`"X. No Y."` / `"Not a tool. A platform."` repeated across sections), `"X theater"` cliché framing, filler openers (`"Built for the modern team"`, `"In today's landscape"`), or em-dash saturation → plain, direct statements
- Middle-dot meta strings (`A · B · C`), arrows glued to link/button text (`Learn more →`), or stock secondary CTAs (`Learn more`, `Get started`, `Book a demo`) → line breaks, hairlines, and specific verb actions
- Repeating the same price/count across four sections or summarizing a section with a closing moral → say each fact once where it works
- Fake send (forms printing `"Sent!"` or `"Reserved!"` with `data-endpoint=""` / no request) → validate honestly and state `"Nothing was sent: this form is not connected yet"`
- Trailing periods on labels and buttons → none
- Fake looking data, like `$123,456` or `[X]`, `Jane Doe`, `Acme`, `Nexus`, or repeated identical boilerplate text across multiple slots inside one card → plausible domain data (`example.com`) or bounded missing-fact slots (`data-fill`); say each fact once where it belongs

## Components

- Glowing pills for counts, plans, shortcuts or status → quiet mono text or a keycap
- `PRO`, `New ✨`, `Beta 🚀` badges everywhere → remove or one quiet text badge
- Every element a full pill, from search to buttons to cards → radius by size, nested radius math
- Charts with rainbow bars, glowing bars, pill shaped bars or uppercase day labels → one or two series, muted grid and mono labels, one highlight color
- Every chart or stack in several shades of the accent, so nothing leads → neutral steps with the accent only on the one thing that matters
- Sparklines, tallies or mini bars added to every stat card → the number, its label and its change
- Left-accent stripe cards (`border-left: 3–4px` paired with rounded corners `> 4px`) → distinct card anatomy, hairline border, or typographic spacing
- Icon tiles (`rounded-square` badge containers) stacked above every card heading → place icons inline beside headings or omit decorative containers
- Eyebrow pill or tag stacked above every heading/card title (`01 / ...`, `FEATURES`, `TRUSTED BY`) → open directly with the heading (`axes.md` Rule 6: 12 eyebrow-free openings)
- Card inside a card (nested bordered boxes) → flatten to one containment layer
- `100vh` hero heights (clipped by mobile browser bars) or CSS-only `position: absolute; top: 0` radio tabs that yank scroll → `100dvh`/`100svh` and in-flow `1px` radios or `preventScroll`
- Stock newsletter-signup close on non-recurring products (SaaS/restaurant/shop) → end on the job's real action (`page-anatomy.md`)
- Dead band (`> 160px` void inside fold) or thin single-line section with empty half → scale centerpiece, widen body to 10 cols, or merge sections
- Empty colored `data-slot` washes or wireframe grids of blank portrait slots → fill slots with captures/photos or set unpictured lists in type
- Counting devices (`>= 24` repeated ticks/dots/bars standing for a raw count) → set the figure in `tabular-nums` type
- Positioned dropdowns/tooltips clipped inside `overflow: hidden` ancestors, or cards sitting flush against a horizontal scroller edge → portal/Popover API/`position: fixed` escape; symmetric scroller inset
- Equal cards side by side, each with the same chart or layout → one main chart, compact stats, varied widths
- Logo as a gradient tile with a sparkle and a gradient wordmark → product name as text plus a simple flat mark
- Logo mark as a glossy orb, a gradient ball or a glowing dot → a flat glyph in one solid color, or the wordmark alone

## Landing pages and heroes

- A pill badge above the headline, like `✨ Introducing X 2.0` → remove, or a quiet text link if it is real news
- A headline that could fit any product, like `Supercharge your workflow with AI` → say what the product does for whom
- Gradient or shimmer on the headline → solid text
- Floating blobs, orbs, grids and glowing lines behind the hero → plain background or one real product visual
- Everything stacked and centered, headline, text, buttons and a picture below → an asymmetric split or text over a large product view, see the Layout pass
- Three or more buttons, or chips and avatars stacked under the buttons → one primary and at most one secondary action
- `Trusted by 10,000+ teams`, `Loved by 10,000+`, rows of avatar dots or five stars without a source → ask if it is real, then make it quiet and specific or remove it
- Cookie-cutter SaaS template fingerprint (`Brand + 4 links + 2 CTAs` header, centered badge+`h1`+2 CTAs hero, 3 equal cards, glowing-border `Popular` pricing tier, 4-column footer) → compose domain-authentic chrome and asymmetric section rhythm ([axes.md](axes.md))
- Parallax and elements floating on scroll → static layout, motion only with a purpose
- Feature cards with an emoji, a bold title and a vague line each → fewer features, concrete copy, line icons or none

## Visuals

- Glossy 3D blobs, orbs, liquid chrome shapes or a purple nebula as the hero visual → the product itself or one concrete metaphor for what it does
- Stock robots, glowing brains, circuit lines or holograms for anything AI → remove, or show what the AI actually produces
- Text, fake buttons or a fake logo baked into an image → real text in the page, a clean image without text
- Fake SVG-redrawn UI/browser chrome pretending to be the live app, or large inline `<svg>` scenes built from piles of primitive `<rect>`/`<circle>` clip art → render real interactive HTML/CSS components or genuine raster assets
- Multi-vertex `clip-path` polygons approximating organic contours, or rasters buried at near-zero opacity under opaque gradient washes → derive an alpha matte or let produced materials show cleanly
- Broken/empty `<img>` tags (`src=""` or `#`) or images that do not blend into the page → verified local/resolved assets matched to page ground with soft mask
- Hero or LCP visual with `loading="lazy"` or distorted aspect ratio → load LCP eagerly with `fetchpriority="high"` and honor intrinsic proportions
- A visual on every section → one visual where it helps, usually only the hero

## Motion

- `animate-pulse`, `animate-ping`, decorative blinking cursors, or continuous auto-scrolling marquees on static content → static unless live/editable
- Content hidden at rest (`opacity: 0` / `visibility: hidden` gated on JS scroll reveals) → keep content visible by default and progressively enhance entrances
- `transition-all` and `hover:scale` on cards and buttons → color or surface step on hover, keep outer hit area stationary while animating child layer, tiny press scale down
- Bouncy springs and overshoot on simple UI → one ease-out curve
- Everything flying in on load from different directions → one short fade and rise with a small stagger
- Parallax, floating loops and elements that move on scroll → static layout
- Animating width, height, top or left → transform and opacity

## Right to left

The fixes are explained in [rtl.md](rtl.md).

- Arabic or Hebrew text aligned left, or a page without `dir="rtl"` and `lang` → set both on the root and align to the start
- The sidebar, logo and back arrow still on the left of an Arabic screen → mirror the layout with logical properties
- `ml-*`, `mr-*`, `left-*` and `text-left` in an RTL screen → `ms-*`, `me-*`, `start-*` and `text-start`
- Next and back arrows or chevrons pointing the left to right way → mirror directional icons only, keep media controls and objects as they are
- Progress bars filling from the left → fill from the right
- Letter spacing or `tracking-*` on Arabic, often from uppercase label styles → 0
- Fake italic or fake bold on Arabic, or a Latin font falling back to a system Arabic font → a family drawn for Arabic with real weights
- Cairo or Tajawal on everything with nobody choosing it → a family picked for the character
- Western and Arabic-Indic digits mixed on one screen, like `٣` next to `3` → one digit system
- Latin words or numbers pushing punctuation to the wrong side, or a sign jumping to the end, like `12%+` → `<bdi>` or `unicode-bidi: isolate`, `<bdi dir="ltr">` for signed numbers
- Tight Latin line height clipping dots and vowel marks → 1.6 to 1.8 for body, 1.3 to 1.4 for headings
- Latin punctuation in Arabic, like `,` and `?` → `،` and `؟`
- Arabic hype and greetings, like `تجربة ثورية!` or `أهلاً بعودتك! 👋` → what the product does, the page name as the title
- Gradient text, glow or animation on Quranic or other quoted text → plain text in a reading face, exact from a verified source

## Template look

These are not slop, but they are what a cleaned up screen falls back to when nobody made a decision. Watch for them after the passes.

- Pure grey #161616 page, Inter, white text and the old brand color on one button, on a product whose world is warm or bright → a ramp tinted toward the world and an accent from it
- A headline that would fit another product if you swapped the name → say what this product does, with its own nouns
- A hero visual that is an empty box or a generic picture → a product preview in code or an image from the world
- Every product getting the same layout, type and palette → let the direction choose

---

Part of Allcode `ui-design`: base audit adapted from unslop by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0 (keep this credit in copies and adaptations); engineering, anti-fingerprint, and detector slop signals adapted from [nexu-io/open-design](https://github.com/nexu-io/open-design), [pbakaus/impeccable](https://github.com/pbakaus/impeccable) (Apache-2.0), and [Nutlope/hallmark](https://github.com/nutlope/hallmark) (MIT).
