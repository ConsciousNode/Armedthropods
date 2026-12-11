# Armedthropods shot 5 (art and audio): what counts as complete (preregistered)

Written 2026-12-10, before the spec is sent and before any build exists. Kham asked me to go ahead with the art and
audio pass. Art quality isn't graded here: Kham and the crew judge that by looking and listening. What's graded is
that the pass is honest and didn't break anything.

**Complete** means, on the delivery as delivered:
1. **The game didn't change.** My own replays recorded on shot 4 (several factions, the Convocation, a campaign
   mission) give identical `stateHash()` at every checkpoint on shot 5, and the `ar-core` diff is only listed
   read-only accessors. Neon's suites reproduce here (T1-T49), every mutant killed with the baseline passing.
2. **Every unit looks different.** My own check in a real browser: each unit type rendered alone; no two identical;
   I look at the sheet myself and can tell every unit in each faction apart without tags.
3. **Still offline and procedural.** A static scan finds no image, font or audio file, no `data:` URL of pre-made
   art, no network request; every Playground lift in `LIFTS.md` hash-matches its source.
4. **Sound behaves**, checked in a real browser: no `AudioContext` before the first input; mute gives silence.
5. **Fog is intact.** My fog probes (X2, X10) pass, and a render-level check shows no enemy drawn outside vision.
6. **Speed:** my own 200-unit measurement in headless Chrome, p95 stated next to shot 4's on the same machine.
7. Everything from shots 3 and 4 still holds (X1-X17).

Partial = some of these. Fun, beauty and sound design are Kham's call by playing.
