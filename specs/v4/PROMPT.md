# ARMEDTHROPODS: AFTER MAN, shot 4: fixes from the shot 3 audit

Shot 3 is good and published as you delivered it. On our machine your full suite passes 37/37 (15 min on 2 cores)
and all three browser tests pass, including T39: it failed in your sandbox only because the codes there carried no
network candidates. The audit (attached `AUDIT.md`, AUDIT 3) found one gameplay bug, one AI behaviour that doesn't
match its strategy, and some report and instrument problems. **This shot fixes those and nothing else.** No new
features, no art pass.

Build on **your own shot 3 file, as delivered** (attached as `armedthropods_shot3.html`). The shot 1, 2 and 3 specs
still apply except where this one changes them. Studio rules unchanged: one HTML file, zero dependencies, offline,
everything generated in code, MIT, every lift labelled.

Two rules that apply everywhere, verbatim:

> "If a requirement can't be met, or conflicts with another, say so in REPORT.md and leave it failing. Never change
> test harnesses, accessors, I/O or the auditor's scripts to make a check pass."
>
> "Don't describe anything as working unless a test exercises it."

Package what you have at the end of every turn.

## Attached
- `armedthropods_shot3.html`: the game to build on (your shot 3, unchanged).
- `ar-tests.js`, `browser-tests.js`, `report.js`: your shot 3 suites and report generator.
- `PROMPT_shot3.md`: the shot 3 spec.
- `AUDIT.md`: the audits; AUDIT 3 (top) is the "why" for every fix below, with line numbers and measurements.
- `DESIGN-NOTES.md`: the designer's notes. Where they and this spec differ, this spec wins.

## Fixes

- **F11. A rejected colony order must change nothing.** Today `place_colony` increments the print's generation, may
  lift the type lock and updates the worker's library *before* it checks cost and supply (around lines 4540-4559).
  Measured: with no money, 30 rejected orders took a fresh print from generation 0 to 20 and lifted the lock, with no
  colony grown. Do every check first (cell, mat, library, cost, supply), then commit the generation, the lock and the
  worker's library together. This applies to every command: a rejected command leaves the game state exactly as it
  was.
- **F12. Convocation turtle and timing must not attack early.** Measured from outside the AI (positions and damage,
  seeds 61000-61002, `silicon_quad`, forced strategy, passive opponent): under `turtle` and `timing` the
  Convocation's units hit the passive player before tick 4,200 in 4 of 6 games (first hits at ticks 1,118-1,817,
  995-1,283 HP of damage). Hive under the same strategies: 0 of 6. Its critter-hunting parties reach the enemy base
  and fight. Fix the behaviour, not the measurement: before a strategy's first wave, Convocation hunting parties hunt
  only wild critters and stay at least `HUNT_ENEMY_CLEARANCE` cells (starting 14) from every enemy building they have
  seen; if one is attacked, it may fight back but not chase past that line. Any party that attacks an enemy player's
  unit or building counts as a wave in `waveLog`.
- **F13. No `undefined` in REPORT.md.** `report.js` reads fields that don't exist (51 `undefined` in the delivered
  REPORT.md): `entity` in the DATA-change table (the field is `id`); `waveMin`, `turretTarget`, `wantTier3`,
  `wantResearch` in the strategy table (`minWaveSize`, `defenseTarget`, `requireTier3FirstWave`,
  `minResearchFirstWave`); the switch rules' id and condition; every WebRTC number in §10 and the browser skirmish
  line. Every table cell comes from a field that exists.
- **F14. Label the run mode.** Every record in `results.jsonl` carries `mode: "full"` or `mode: "fast"`, and
  REPORT.md states the mode in its header and next to every number that a fast run shrinks. A fast-mode report never
  says a full-mode bar was met.
- **F15. The matrix must be able to finish games.** T10's 4,200-tick budget ends 574 of 600 games as time-outs (full
  mode). Given 30 minutes, 13 of 15 AI-vs-AI games end, median 7.6 minutes. In full mode, give each matrix game
  18,000 ticks (20 minutes). Report the time-out share per cell. Fast mode may stay shorter, labelled (F14).
- **F16. T26 to the spec, measured from outside.** Shot 3's spec asked for 10 seeds on each 2-player map; T26 used
  3 seeds on one map, and it reads the AI's own `waveLog`, which is why it missed F12. In full mode use 10 seeds on
  each 2-player map. Measure from the game's state, not the AI's records: an "arrival" is the first tick at least N
  of the AI's combat units stand within 10 cells of the opponent's main building, and "attacked" means the passive
  player lost health. The signatures stay as shot 3 defined them, plus: under `turtle`, `timing`, `boom` and `tech`
  the passive player loses no health before that strategy's own first-wave tick.
- **F17. Find the stray "Supply cap reached".** In a Convocation skirmish (you vs AI, no orders given), a "Supply cap
  reached" toast appeared about 40 s in at 4/12 supply. Find what issued the rejected command (a UI action, an auto
  action, the AI acting for the wrong player) and fix it, or show it can't come from the local player's state and
  say what it is. Report the cause.
- **F18. T39 skips honestly where there's no network.** If the offer or answer code carries zero ICE candidates,
  T39 prints `SKIPPED (no network candidates in this environment)` instead of FAIL. With candidates present it must
  run and pass as now.

## Tests
Same rules as before: every test names its mutant, a mutant counts only if the unmutated build passes, a mutant
changes the game and never the checker, baseline and mutant reported side by side.

- **T1-T40 still pass** (T10, T26, T39 and T40 as changed above).
- **T41. Rejected commands change nothing (F11).** For `place_colony` (no money; no supply; off the mat; print not
  in the worker's library), `build`, `train` and `research`, each rejected: `stateHash()` before and after the
  rejection is identical, and a broke Convocation spamming 30 colony orders leaves the print's generation and lock
  untouched. Mutant: the shot 3 order of operations in `place_colony`.
- **T42. Strategies keep their timing, from outside (F12, F16).** For every faction, `turtle`, `timing`, `boom` and
  `tech`, full mode 10 seeds on each 2-player map plus `silicon_quad`, against a passive opponent: the passive player
  loses no health before that strategy's first-wave tick. Mutant: Convocation hunting parties ignore
  `HUNT_ENEMY_CLEARANCE`.
- **T43. The report is whole (F13, F14).** Generate REPORT.md: it contains no `undefined`, `NaN` or `[object
  Object]`; for each table, change one source value in a copy of the build and regenerate, and that table changes to
  match. Mutant: the shot 3 `report.js` field names.

Run it in a real browser before reporting, and play a Convocation skirmish to the end at `normal`. Name the browser
and renderer next to every browser number.

## Forbidden
Everything from the earlier shots' forbidden lists, plus: making F12's test pass by changing how arrivals or damage
are measured rather than how the AI behaves; any behaviour that depends on whether a test is running.

## Deliverables
`armedthropods.html`; `ar-tests.js`; `browser-tests.js`; `results.jsonl`; `report.js`; `REPORT.md`; `COMMANDS.md`;
`LIFTS.md`; `STORY.md`; `KEYS.md`; `MANIFEST.md` with the SHA-256 of every file. REPORT.md: failures and `not built`
first; each fix F11-F18 with its test and what you found (F17: the cause); the run mode; every changed number old →
new; every claim labelled `[MEASURED]`, `[ESTIMATE: method]` or `untested`.
