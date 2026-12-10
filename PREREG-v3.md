# Armedthropods shot 3: what counts as complete (preregistered)

Written 2026-12-10, before the spec is sent and before any build exists. If a rule turns out wrong, the grade
reports under both this rule and the amended one. Shot 3 is built in priority order (spec, top), so a partial
delivery is graded part by part: each part below is **complete**, **partial** or **not built**.

**Every part** needs, on the delivery as delivered: Neon's suites reproduce on our machine (`ar-tests.js` T1-T38 and
T40, `browser-tests.js` T23-T24 and T39), every named mutant killed with the unmutated build passing; REPORT.md
regenerates from `results.jsonl` and `CONSTANTS`; Chrome loads it with no console errors; nothing from §9 Forbidden.

1. **Fixes and the Convocation (§1, §3).** T30-T35 pass. My own checks:
   - **Infection odds:** my own harness, not Neon's, through `issue()` and the tick loop: 1,000 staged hits per
     category, rates inside the 99.9% binomial intervals for 6 in 10 and 1 in 10; immune and gated never; a second
     unit of a locked type is never infected until its print reaches half its husk threshold.
   - **The timer in a real browser:** a controlled unit can be ordered with real mouse clicks before the timer and
     not after; it walks home and the core's health rises by the stated amount.
   - **Fog:** my fog probe extended to critters and controlled units: nothing unseen appears in `seatState`.
   - **No cyber:** I try every cyber route from the UI and the console as the Convocation; all refused.
   - Kham plays a skirmish as and against the Convocation.
2. **The playbook (§2).** T25-T29 pass. My own check: strategy signatures (T26's rules) on 10 seeds T26 didn't use,
   on the 4-player map, by my own measuring script.
3. **Identities (§4).** Every `DATA` change listed old → new in REPORT.md and matching a diff of the two builds.
4. **Heroes (§5).** T36 passes.
5. **Choices and compare (§6).** T37-T38 pass; 5 campaigns with at least 4 missions each; every reachable variant won
   by its replay. My own check: I export a record, edit one choice by hand, re-import, and compare mode shows exactly
   that divergence.
6. **WebRTC (§7).** T39 passes. My own check: my CDP driver connects two pages with pasted codes and runs the shot 2
   X4 drift-and-correct check over WebRTC.

Also re-run X1-X6 (cross-engine hashes, fog probe, paths, two tabs with a forced correction, UI clicks = replay, the
shot 2 checks); all must still pass.

Not graded: fun, balance, story quality, art. Kham (and the crew) judge those by playing.
