# Format Playbooks (Beyond Standard Launch Films)

> Adapted for Allcode from [`Leonxlnx/cinetic`](https://github.com/Leonxlnx/cinetic) (MIT License).

Choose the format before drafting beats or timing locks. Format governs length, structure, concept fit, and ending behavior, while visual style, palette, and typography voice come from the brief, brand tokens (`DESIGN.md`), or selected `styles.json` entry.

| Format | Typical Length | Strong Starting Structure | Ending Behavior |
|---|---|---|---|
| **Launch film** | 22–32 s (up to 45–60 s when story needs multiple proofs) | Hook in action -> central promise -> connected proof -> consequence -> mark | Lockup <= 2.5 s; claim + lockup <= 20% of runtime (clean hold ~1–1.5 s) |
| **Feature film** | 16–22 s | Visible before/after difference -> action -> second use of the result | Same as launch film |
| **Feature update** | 8–20 s | Product + version by 2 s -> 2–4 chained updates -> result at full scale | Small mark + CTA/version, or product left working |
| **Seamless loop** | 4–12 s | Single repeating cycle or tiled panels whose periods divide total length | None — frame `N` equals frame `0` |
| **Logo sting** | 3–5 s (7 s max) | Primitive (0–0.8 s) -> construction -> hold (0.5–1.5 s) -> optional exit | The mark is the film; at most one hard cut |
| **Vertical teaser** | 8–15 s (`1080x1920`) | Frame-0 moving hook -> 2–4 stacked beats -> withheld tease -> date/CTA | Hold name + date/CTA for reading time (no forced loop needed) |
| **Explainer / visual article** | 25–38 s (visual article) or 45–90 s (narrated) | Question/premise -> moving evidence -> comparison/mechanism -> return/proof | 3–4 s end card with CTA |
| **Brand film** | 25–50 s | 3–6 belief lines over designed ground or verified brand stills | Quiet 3–4 s end card, subtle drift or calm settle |
| **Series opener** | 5–20 s | Single camera, title built from recurring subject matter | Still title card for clean episode cut-out |

---

## Loop (Landing-Page Hero / Ambient Embed)

- **Exact periodicity:** Render frames `0` through `N - 1` where frame `N` matches frame `0`. Every periodic curve uses a period that divides `N` (`sin(2 * pi * f / N)` or integer multiples). Sample procedural noise on a circle (`noise(x, y, cos(2*pi*f/N)*r, sin(2*pi*f/N)*r)`).
- **Panel relays:** In multi-panel loops, pick cell periods that divide the master length (for example 3 s and 4 s inside a 12 s loop). Hand off visual direction across cells so the eye travels naturally.
- **Constant motion across the seam:** Keep rotating or scrolling elements at constant velocity through frame `N - 1 -> 0` rather than easing in/out at the loop boundary. Ease local events *inside* each cycle.
- **Checks:** Inspect frames `N - 1`, `0`, and `1` side by side. Avoid hard ground cuts or flashes that read as glitches on repeat. Deliver muted H.264 MP4 + WebM plus a poster frame.

## Logo Sting

- Keep the mark as the subject from frame `0`, using 4–6 stages (primitive -> build/geometry -> lock -> brief settle/exit) and at most one hard cut.
- Pair with a single dry hit and decay tail, or clean silence. Add directional exposure blur on fast travel frames and keep only one logo in frame.

## Vertical Teaser (`9:16` / `1080x1920`)

- Recompose on the vertical axis instead of cropping a landscape film. Keep focal UI and copy clear of the **top 12%** and **bottom 20%** platform UI zones.
- Write 2–3 word lines and include captions when spoken narration exists, since viewers frequently watch muted.
- When runtime is tight under 15 s, cut word count (noun + verb) rather than cutting reading holds (`words / 3 + 0.5 s`).

## Feature Update

- Skip the long problem setup — returning users already know the product. Name the product and version within the first 2 seconds.
- Chain 2–4 real UI changes where each result feeds the next action, and include at least one full-frame close-up showing the biggest change at legible phone scale.

## Explainer & Visual Article

- Pose one clear question and make the evidence move. Change composition whenever the argument changes (comparison -> transformation -> callback to the opening image).
- Narrated pacing runs around 130–150 words/minute: premise cuts can move faster (1–1.5 s beats), while interactive demonstrations need breathing room (3–4 s beats). Keep every zoom anchored to a recognizable landmark shared by wide and close frames.

## Brand Film & Series Opener

- **Brand film:** Fewer, longer shots (1.5–3 s beats). Let belief statements and crafted visual worlds lead; show product UI at most once.
- **Series opener:** Omit dated claims and release slogans so every episode reuses the opener cleanly. Land the music phrase on a downbeat and end on a still frame the episode can cut from directly.
