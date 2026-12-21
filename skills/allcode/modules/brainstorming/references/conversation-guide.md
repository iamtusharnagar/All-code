# Brainstorming Conversation Guide

Part of [SKILL.md](../SKILL.md). Supporting guidance for questioning, recon, and throwaway spikes.

## How It Gets Made

Every project rests on choices about medium, tools, materials, and resources: the platform, programming language, and libraries for an app; the medium for a piece of art. Read from how they talk which of those choices they want to make. Someone who raises the how or asks about trade-offs wants the options with your pick. Someone who talks about outcomes is handing you the how: make those calls and state each in a line. When there's existing work, build on what it already uses. Any choice you make goes in the design as your call, never as something they agreed to.

## Ground to Cover

This is territory, not a script. Never read these out as questions:

- what kind of thing this is, and what makes it special
- why now, and what success looks like to them
- goals, non-goals, and anti-goals (what would make this a failure even if it technically works)
- prior art: what they've seen elsewhere, loved or hated
- current state: what exists now, what they've tried
- the details they care about

## Make Every Question Specific

Make every question specific to their project and what they've told you. Ask Socratically, the way a sharp colleague would: build each question on their last answer or on something you found, so it helps them think through a consequence or a case they may have missed ("Voting closes before the meeting, and two members joined this month. Does someone who joins mid-round get a vote?"). When the reason isn't already plain, say what you're hoping to learn or what the answer would change. A proposal they can correct, plus your reason for it, often beats a question.

## Do Recon

Once you have a bit of grounding and looking further would help, go look: deeper into their codebase or project, their own files and data, or the web (`../primary-research/SKILL.md` for background primary-source checks). Say what you looked for and what you found.

## Spike to Feel Things Out

Agentic work is waterfall, but very, very fast. A quick throwaway build is often the cheapest way to learn what they want or whether something works. Offer one via `../prototyping/SKILL.md` (single-file HTML logic demo or `?variant=` UI switcher) when it would help. When they just want to spike, get out of the way. Spikes get no tests or minimal ones, aren't bulletproof, and skip the plan, implementation, and review process. Bring what the spike taught you back into the conversation (preserving the prototype on a throwaway branch off main).
