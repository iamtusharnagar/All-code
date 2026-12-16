# Raw Source Ingestion (Transcripts, Threads & Voice Memos)

Use this workflow when converting messy human source dumps (meeting transcripts, Slack/Discord threads, customer calls, support tickets, or voice memos) into clean, trustworthy notes.

## Six Ingestion Rules

1. **Leave the raw file untouched.** Never edit or overwrite the original transcript/log; write distilled output to a separate curated note that links back to the raw file.
2. **Resolve relative dates explicitly.** Turn `"yesterday"`, `"next Thursday"`, or `"end of sprint"` into calendar `YYYY-MM-DD` dates using the source timestamp/timezone metadata (or state the unresolved reference date explicitly).
3. **Track reversals chronologically.** Threads and meetings change direction mid-stream. Trace `Initial pitch -> Pushback -> Reversal -> Settled decision` instead of flattening an early message into a binding decision.
4. **Cite speakers and locations; keep real disagreements visible.** Attach speaker + line/message timestamp to every requirement or constraint, and preserve unresolved disagreements instead of inventing consensus.
5. **Isolate guesswork in `## Unclear in the source`.** Collect ambiguous pronouns, clipped audio, unattributed numbers, and implied actions into a dedicated `## Unclear in the source` section for follow-up.
6. **Verify cold against the raw text.** Before publishing or feeding into `../../product-specs/SKILL.md`, re-check every extracted decision, metric, and quote directly against the raw source with fresh eyes—deleting or downgrading anything the raw text does not literally say.
