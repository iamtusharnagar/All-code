# Sound Execution, Audio-Visual Anchors & Editable Captions

Use this guide when implementing soundtracks, voiceover narration, SFX hits, audio cuts across scenes, or editable subtitle tracks. Skip for purely silent visual drafts.

## 1. Cross-Scene Continuity & Mix Hygiene

- **Continuous music bed across cuts:** By default, play one music track continuously across scene boundaries (trim head/tail with clean fade-in/fade-out) rather than restarting the track or hard-fading every cut.
- **Intentional splices:** When structural pauses, energy drops, or duration compression require cutting music mid-song, cut on genuine musical phrases/bar boundaries, preserve decay tails (`release`), and verify the join at normal playback speed.
- **Separate mix responsibilities:** Music sets atmosphere/drive; SFX punctuate selective key visual actions (never slap a generic whoosh on every single entrance); voiceover owns intelligibility above the bed (duck music smoothly around narration).
- **Locked-picture audio edits:** When revising audio against locked visuals, never quietly shift visual scene keyframes just to hit a beat — edit audio offset, fade, or trim instead and preserve visual timestamps.

### Measured Dry-SFX & Level Defaults (Clean Product Films)

For restrained launch, update, and UI-demo films (unless the brief calls for trailer, synth, or playful foley), keep effects **few, short, dry, and quiet**:
- **Decay & rate:** Short unpitched transients dying within `60–180 ms` (any cloth swish under `400 ms`), averaging roughly `<= 1` audible effect per second (leave routine glides, hovers, and repeated steps silent). Avoid ringing bells, chimes, glass pings, coins, trailer booms, or footsteps on UI clicks unless the brief asks for them.
- **Transient placement & breath gaps:** Align the sound's actual attack (not file start) to the contact frame. Before a major reveal, drop the music bed for `6–18` frames (`2–8` frames before smaller cuts) and let the bed's return carry the hit rather than stacking loud whooshes. Use at most one register/energy shift inside a cut for the story turn.
- **Ending & loudness targets:** For clean product launches, let the ending ride on music alone (no final click/chime over the lockup or URL, `0.5–1 s` tail fade/silence). Start web mixes around **-15 to -14 LUFS integrated** (quiet mixes **-19 to -22 LUFS**) and **<= -1 dBTP true peak**. Place UI ticks/clicks **+3 to +9 dB** over the bed and at least **6 dB** below the loudest moment (music under voiceover: **8–12 dB** lower). Remember linear gain: `db(-6) ≈ 0.5`, `db(-12) ≈ 0.25`, `db(-20) = 0.1`.
- **Sync grid (absolute seconds/beats, never rounded accumulation):** Round every cue from a float grid (`framesPerBeat = (60 / bpm) * fps`; at 30 fps: 90 BPM = 20 f, 120 BPM = 15 f, 150 BPM = 12 f; double at 60 fps). Use `scripts/sound.py` with `references/catalog.json` to browse CC0/CC-BY audition candidates and record credits (always recheck current recording terms before shipping), `scripts/rhythm.py` to locate timing landmarks, and `scripts/listen.py` + `assets/listen.html` to audition alternatives at matched loudness.

## 2. Audio-Visual Sync Anchors

Wait until key visual motion phases exist in rough render before locking final sound cues, then build an explicit sync table tying actual perception events to verified media timestamps:

| Sound Event & Source | Track / Composition Offset | Visible Visual Phase & Verification Evidence | Purpose / Notes |
|---|---|---|---|
| e.g., Bass transient / SFX hit | e.g., `clipOffset +2.42s` | Headline settles into hold (`frame 73`) | Punctuates reveal settle |

- Inspect actual decoded audio waveforms and onset offsets (`ffprobe` / `ffmpeg -af silencedetect`) rather than relying strictly on filenames or assumed BPM grid spacing.
- Watch out for prominent existing accents in a music track just before or after your target beat — duck or re-align instead of stacking a conflicting SFX over an early transient.
- Never hide poor pacing behind louder audio; match perceived loudness (`LUFS`) when comparing mix revisions.

## 3. Speech, Timing Extraction & Editable Captions

Only generate bottom caption tracks when requested by the user, synced to spoken narration without duplicate on-screen display typography carrying the identical lines, or replicating a captioned reference. Avoid overlapping double-stacked captions on kinetic typography films.

Never guess word/sentence timestamps over an entire monolithic unsplit audio file:
1. **When timed speech metadata or per-sentence clips exist:** Use exact sentence/word timings verified with `ffprobe` duration and `ffmpeg -af silencedetect` onset/offset bounds (watch out for mixed bilingual English/CJK tokens collapsing word starts).
2. **When no speech timestamp tool is available for a single long recording:** Either generate voiceover in clean per-sentence/per-beat segments and measure each segment's true speech window with `silencedetect`, or request an explicit transcript/SRT/VTT before timing cues — never fabricate word timestamps from frame visuals alone.
3. **Keep captions editable & unobstructed:** Store cues as a real structured subtitle track / VTT/SRT / toggleable HTML caption overlay (check presets: clean minimal bar, pill card, outlined high-contrast, cinema serif, bottom/center safe zones), keeping text strictly clear of focal product UI, headlines, and final end-card CTAs.
4. **Source-clock vs output-clock rule (presenter edits):** If source clip `[12s..18s]` maps to output `[0s..6s]`, remap speech timestamps through the exact per-clip edit transform and recompute captions cleanly after every trim.
