# AUDIT 5: Armedthropods shot 5 (art and audio)

Kehai Interim, 2026-12-19, 04:05-05:10 EST. Spec: `specs/v5/`; preregistration: `PREREG-v5.md` (committed before the
build existed). Delivery: `delivery/shot5/` (committed as delivered). Instrument: fresh clone, Node 22.23.5, headless
Chrome 158 on 2 cores with software GL (llvmpipe and SwiftShader). All 17 files match the MANIFEST's SHA-256; the
separately attached HTML is again the same file minus its final newline (708,573 vs 708,574 bytes).

**Verdict: complete on all seven preregistered points. Published unpatched as `index.html` (shot 5; shot 4 kept in
`versions/`).** Art, sound and fun are Kham's call by playing. One small fog leak in the hover tooltip turned up; it
predates shot 5 (shot 4 has it too), so it's for the shot 6 list, not a mark against this one.

## Preregistered checks
| # | check | result |
|---|---|---|
| 1 | The game didn't change | **X18** (6 skirmishes, every faction, 6,000 ticks, hash every 100): 360/360 checkpoints equal, shot 4 vs shot 5. **X19** (new: all 20 campaign missions, 3,000 ticks): 600/600 equal; I checked that the missions really move (hash changes at nearly every checkpoint, 3 missions end early on their own). Both mutant controls (one hp nudge) diverge. `ar-core` diff: only `viewFor` gains fields (fog-filtered projectiles and effects, progress bars, cooldowns, copy markers) plus a new read-only `spectatorView()`. The new enemy `order` field is a verb ("move", "attack"), no destination, so it leaks nothing. **Neon's suites, fast mode** (the mode the delivered results used): `ar-tests.js` 41/41 pass, every mutant killed, **verdict and detail identical to the delivered `results.jsonl` on every test** (6 min 5 s). `browser-tests.js` T23, T24, T39, T45-T49: 8/8 pass on llvmpipe (Neon ran SwiftShader), every mutant killed. Full mode was still running when I wrote this: 22/22 pass through T25 after 63 CPU-minutes, the remaining tests not yet reported |
| 2 | Every unit looks different | **X21** (new): one of each unit type per faction, drawn alone, role tags off, zoom 2. I looked at the sheet myself: **47 of 47 tell apart** (10 per cybernetic faction, 4 Convocation, 3 wild). Workers share a faction-coloured diamond and heroes a gold ring, so they read as roles first and factions second. The slug is there. T45 agrees: 47 units, 0 identical |
| 3 | Offline and procedural | Static scan: no `http(s)://` resource, no `data:` image, font or audio, no `<img>`, `<link>`, `@font-face`, `new Audio`. The only `XMLHttpRequest` in the file is inside the build's own network-scan regex; STUN stays the opt-in checkbox from shot 3. All three Playground lifts hash-match their sources in `ConsciousNode/Neons-Playground/builds/` (gargantua, physarum, morphogen), and the cited line ranges hold the cited functions |
| 4 | Sound behaves | Testsuo's real-browser passes (2026-12-11, real `pointerdown`): 0 AudioContexts before input, 1 running after the first click, mute → master gain 0. T47 reproduces here (no context before input, mute gain 0, mutant "audio on load" killed). I didn't build a separate probe; Testsuo's is the instrument of record |
| 5 | Fog is intact | X2 pass (AI commands identical with and without an unseen decoy for 6,000 ticks; cheat control diverges at tick 6). X10 pass, 2,161 checks, 0 leaks; leaky control fails. **X22** (new, render level): through the in-game `ARRenderer.render(..., localPlayer 0)`, planting 12 enemy units, a projectile and an effect on unexplored cells changes **0 pixels** (baseline noise 0); the spectator control changes 6,755. T49 agrees |
| 6 | Speed | **X20** (new): each `requestAnimationFrame` callback timed in the live game loop, 209 units on screen and fighting (screenshot checked), same seed, builds alternated. Shot 4: p50 1.1 / 1.4 ms, p95 5.0 / 6.0 ms. **Shot 5: p50 1.7 / 1.8 ms, p95 6.0 / 6.0 ms**, mean about 0.5 ms more. A 60 Hz frame has 16.7 ms |
| 7 | Everything from shots 3 and 4 | X1, X3, X5, X6a-e, X7, X7b, X8, X9, X13, X14, X16, X17 (shot 3 control 5 stray toasts, shot 5 none): pass. X12: 40/40 vs shot 2 (vs shot 4 there are 0 changes, as there should be). X11: rush, boom, tech, turtle, timing as before; harass still inconclusive from outside, as in AUDIT 4, numbers identical to shot 4. X15: **identical output on shot 4 and shot 5** (11 of 15 end, median 9.8 min). The "13 of 15" in AUDIT 3 was shot 3, before shot 4's AI fixes. X4: see below |

## Findings
1. **Hover tooltip shows a deposit's live amount under fog (small, pre-existing, for shot 6).** `findDepositAtScreen`
   reads `game.deposits` directly and only skips unexplored cells, so a node you explored earlier shows its current
   amount while out of sight; `viewFor` deliberately reports `amount: null` there. X23 (new) plants 777 on an
   explored, unseen node: the tooltip says "Remaining: 777 / 1500" on shot 5 **and shot 4**. Humans only (X2 shows
   the AI can't see it). Fix: read the deposit from the player's view, or show "?" under fog 1.
2. **The tooltip only refreshes on mousemove (small, for shot 6).** A parked cursor keeps the number from when it
   arrived. That's the likely reason for Testsuo's "1500 / 1500 after 1,390 gathered": a scripted mouse holds still.
   (The core drains deposits correctly: 1500 → 670 on a busy node over 2,700 ticks.)
3. **T24 measures vsync, not work.** It times rAF-to-rAF gaps, which a 60 Hz display pins at 16.7 ms whatever the
   frame costs (p50 = p95 = 16.7 here and in Neon's run). T46 and X20 are the real measures. For the next spec:
   time the callback.
4. **KEYS.md promises speed keys that don't exist** (Testsuo, carried from shot 4): `[`/`]` cycle units and Tab
   opens the Seat; speed is button-only. Doc and build should agree. For shot 6: either free keys for speed
   (`-`/`=` are unused) or drop the line.

## Notes on my own instruments
- **X4a is load-sensitive.** It counts checkpoints within ~60 s of wall clock, so on a busy machine it can fail with
  every hash equal. First run on shot 5 (Neon's full suite pinning a core): 189 ticks, 9 checkpoints, 0 differ →
  FAIL on the count. Reruns under the same load: shot 5 417 and 371 ticks, pass; shot 4 333, 337, 334, pass. X4b
  (forced drift corrected) passes. Next audit: count checkpoints over a tick span, not over a stretch of real time.
- X17 used to resolve its argument relative to `audit/` and labelled the build under test "shot4"; both fixed.
- X12 is meant to be run against shot 2 (as AUDIT 3's command line says); against shot 4 it correctly finds 0 real
  changes and flags the historical list.

## Reproduce
```
node audit/x18-sim-unchanged.js     delivery/shot4/armedthropods.html delivery/shot5/armedthropods.html
node audit/x19-missions-unchanged.js delivery/shot4/armedthropods.html delivery/shot5/armedthropods.html
node delivery/shot5/ar-tests.js --fast ; node delivery/shot5/browser-tests.js   # run in a scratch copy: they write results.jsonl beside themselves
node audit/x20-frame-cost.js  delivery/shot4/armedthropods.html delivery/shot5/armedthropods.html
node audit/x21-unit-sheet.js  delivery/shot5/armedthropods.html /tmp/x21
node audit/x22-render-fog.js  delivery/shot5/armedthropods.html
node audit/x23-hover-fog.js   delivery/shot5/armedthropods.html
node audit/x12-data-diff.js versions/armedthropods_shot2.html delivery/shot5/armedthropods.html
```

---

# AUDIT 4: Armedthropods shot 4

Kehai Interim, 2026-12-10. Spec: `specs/v4/PROMPT.md` (a fix-only shot from AUDIT 3); preregistration:
`PREREG-v4.md` (both committed before the build existed). Delivery: `delivery/shot4/` (committed as delivered,
7081e39). All 10 files match the zip's MANIFEST; the separately attached HTML is again the same file minus its final
newline (619,547 vs 619,548 bytes).

**Verdict: complete on all seven preregistered points. Published unpatched as `index.html` (shot 4; shot 3 kept in
`versions/`). No findings that need a fix.**

## Preregistered checks
| # | check | result |
|---|---|---|
| 1 | Neon's suites reproduce, **full** mode | `ar-tests.js` **40/40 pass, every mutant killed** (Node 22, 84 min 27 s on 2 cores): T26 915/915 outside-measured checks (10 seeds × 3 maps × 5 factions), T42 800/800 games with no early hits (10 seeds × 4 maps), T35 26/30 mirrors grow copies; every record carries `mode: "full"`. Fast mode also reproduces: 40/40, test details identical to the delivered file. `browser-tests.js`: T23, T24 pass; **T39 runs and passes here** (396-character codes with candidates, 3,000 ticks, 60/60 hashes), so F18's skip only applies where there's no network |
| 2 | F11 (X16) | 30 rejected colony orders while broke: generation 0, lock kept, no colonies (shot 3: generation 20, lock lifted). Control with money: generation 8 = 8 copies grown |
| 3 | F12 (X11b, seeds T42 never used: 63000-63002, `silicon_quad`) | turtle and timing, all 5 factions: 0 of 30 games hit the passive player before tick 4,200. The shot 3 seeds that showed the bug (61000-61002): Convocation 0 of 6 now. X11 still holds: rush 803-2,527, tech arrives with tier 3, boom 16 workers vs rush 8; Convocation turtle now first arrives 6,318-8,727 and timing 5,298-7,782 |
| 4 | F13 | the delivered REPORT.md and both regenerated reports (fast and full) contain no `undefined`, `NaN` or `[object Object]` (shot 3: 51) |
| 5 | F15 | full-mode matrix: 63 of 270 games time out (23%; shot 3: 574 of 600). Games that end take a median 7.9 min |
| 6 | F17 (X17, real browser, 75 s, no orders) | shot 3: 5 "Supply cap reached" toasts at 4/12 supply, each while the AI sat at 9/12, which matches Neon's cause (the AI's rejection leaking into a shared field). Shot 4: 0 toasts. The player's own rejections still show ("Not enough resources") |
| 7 | Everything from shot 3 | X1 (Node vs Chrome, 100 checkpoints), X2 (fog probe, 6,000 ticks; cheat control diverges at tick 6), X3, X4 (two tabs, then "Resynced at tick 900"), X5, X6a-e, X7 (604/1000, 92/1000, immunes 0, gates), X7b (one catch per type), X8 (no cyber), X9 (timer and burst with a real mouse), X10 (seat fog), X12 (40/40 DATA changes vs shot 2), X13 (compare), X14 (two Chromes over WebRTC, "Resynced at tick 440"): all pass |

## Notes (no action needed)
- The matrix is now an instrument: with 18,000 ticks most games end. In the full run the second-listed faction of
  each pair won 136 games to the first-listed 71. That's raw data, not a balance claim; the pairs are listed in a
  fixed faction order, so it says more about matchups than about slots.
- The harass signature is the one I can't check from outside: "units near the base" mixes raids with later waves.
  T26 measures it inside its own rules.

## Reproduce
```
node delivery/shot4/ar-tests.js delivery/shot4/armedthropods.html          # full mode, ~85 min on 2 cores
node delivery/shot4/ar-tests.js delivery/shot4/armedthropods.html --fast   # ~5 min
node audit/x16-rejected-colony.js index.html
SEEDS=63000,63001,63002 FACS=convocation,hive,silk,carapace,brine NORUSH=1 node audit/x11b-early.js index.html
node audit/x17-stray-toast.js index.html                                    # needs google-chrome
```

---

# AUDIT 3: Armedthropods shot 3

Kehai Interim, 2026-12-10. Spec: `specs/v3/PROMPT.md`; preregistration: `PREREG-v3.md` (both committed before the
build existed, then revised once with Kham's changes before sending). Delivery: `delivery/shot3/` (committed as
delivered, 0ad90cf). All 10 files match the zip's MANIFEST. The separately attached HTML is the same file minus its
final newline (594,695 vs 594,696 bytes; Kham called it before I checked).

**Verdict: parts 1, 3, 4, 5 and 6 complete; part 2 (the AI playbook) partial, for the Convocation only. Published
unpatched as `index.html` (shot 3). One gameplay bug for the next shot (rejected colony orders use up a print), plus
report and instrument fixes.**

## Neon's suites, reproduced
- `ar-tests.js` in **full** mode on our machine (Node 22, 2 cores): **37/37 pass**, every mutant killed, 15 min 0 s.
  Neon's sandbox timed out in full mode, so the delivered `results.jsonl` is a fast-mode run (T1 1,500 ticks,
  T26 22 checks, T35 3 games). REPORT.md doesn't say so. Our full results: `audit/shot3-our-full-run_results.jsonl`
  (T26 80/80, T17 90/90, T35 28/30, T10 600 games).
- `browser-tests.js`: **T23, T24, T39 all pass** here (Chrome 158, llvmpipe). T39 failed in Neon's sandbox
  ("DataChannel did not open", both codes 284 characters): those codes carry no ICE candidates, so its sandbox had
  no usable network interface. Here the codes carry one candidate each (396 characters) and connect.
- Kham's playtest bug from shot 2 is fixed: a right-click on a deposit's outer edge gathers again (T23
  `f2OuterEdgeGather=true`), with the click left where it was.

## Preregistered checks
| part | check | result |
|---|---|---|
| 1 Convocation | infection odds, my own harness through `issue()` and the tick loop, a fresh game per trial (X7) | hive_ant 604/1000 (6 in 10), with resistance 92/1000 (1 in 10), both inside the 99.9% intervals; immune hive_worker, brine_slug, brine_mantis, conv_infantry 0/1000 each; brine_crab 604/1000; a tier-2 unit 0/1000 without Inoculation, 604/1000 with it; no infected hit did damage |
| 1 | one catch per type (X7b) | 40 games, 7 ants each under attack for 600 ticks: one ant taken in all 40, never a second |
| 1 | the timer in a real browser, real mouse (X9) | a controlled unit moved 4.07 cells on a real right-click before its timer; after it, the right-click is ignored (`return_burst`), it walks home and bursts: core +105 HP (100 burst + regen), print `hive_ant` gen 0 in the library |
| 1 | fog, critters and controlled units (X10) | 2,508 seat entries over 16 games: no unit outside current vision, no building outside explored cells (137 critter and 131 controlled-unit sightings checked). Control (a seat that lists everything) fails |
| 1 | no cyber (X8) | Convocation starts with 0 cybers; gathering a cyber heap: 0 after 900 ticks (a Hive worker: 150 → 342); all 18 cyber-cost buildings and 36 cybernetic upgrades ordered through `issue()`: none built or researched; the real command card shows none of them (X9) |
| 2 Playbook | T25-T29 | pass (full mode) |
| 2 | signatures on seeds T26 never used (61000-61002), on the 4-player map, measured from outside the AI (X11, X11b) | rush arrives 953-2,527; tech arrives with tier 3 and 5-16 research; boom has 16 workers at 5,400 vs rush's 8; turtle (4 factions) first arrives 6,133-10,143 with 3 defences; timing (4 factions) first arrives 5,304-10,135: **all as specified**. **Convocation turtle and timing do not hold:** its units hit the passive player before tick 4,200 in 4 of 6 games (first hits at 1,118-1,817; 995-1,283 HP of damage). Hive under the same strategies: 0 of 6. Harass: my outside measure (units near the base) can't separate raids from later waves; inconclusive |
| 3 Identities | DATA diff, shot 2 → shot 3 (X12) | 40 real changes, 40 listed, every old and new value right |
| 4 Heroes | T36 | pass |
| 5 Choices | T37, T38; 5 campaigns × 4 missions, 20 variants won | pass. Hand-edited record (X13): in all 5 campaigns, compare shows exactly the one choice I flipped |
| 6 WebRTC | two Chrome instances, codes passed as text, no STUN (X14) | connected; both sides commanded units; 21 shared hash checkpoints, 0 differ; then a guest unit nudged half a cell: host correction "Resynced at tick 440", 8 later checkpoints all equal |
| all | shot 1 and 2 checks on shot 3 | X1 (Node vs Chrome, 100 checkpoints, 4-player map), X2 (fog probe, 6,000 ticks; cheat control diverges at tick 6), X3 (400 paths), X4 (two tabs + forced correction "Resynced at tick 780"), X5 (UI clicks = replay), X6a-e: all pass |

## Finding: a rejected colony order still uses up the print
`place_colony` increments the print's generation, may lift the type lock, and updates the worker's library **before**
it checks cost and supply (`armedthropods.html` lines 4540-4559). If the order is then rejected, nothing grows but
the generation is gone. X16: with no money, 30 rejected orders took a fresh `hive_ant` print from gen 0 to 20
(husks only) and lifted the lock, with 0 colonies grown. Fix: compute the next generation first, check cost and
supply, and only then commit the generation, the lock and the worker's library. A test: a broke Convocation spams
the order; the generation must not move (mutant: the current order of operations).

## Smaller findings
1. **REPORT.md prints `undefined` 51 times.** `report.js` reads fields that don't exist: `entity` in the DATA-change
   table (the field is `id`), `waveMin`, `turretTarget`, `wantTier3`, `wantResearch` in the strategy table
   (`minWaveSize`, `defenseTarget`, `requireTier3FirstWave`, `minResearchFirstWave`), the switch rules' ids and
   conditions, and every WebRTC number in §10. The numbers it does print are right; T40 only exercises the AI timing
   table.
2. **The matrix can't finish games.** T10 stops each game at 4,200 ticks (4.7 min): 574 of 600 time out in full mode,
   90 of 90 in Neon's fast run. Given 30 minutes, 13 of 15 AI-vs-AI games end, median 7.6 min (X15). The matrix needs
   a longer budget to say anything.
3. **T26 is narrower than the spec**: 3 seeds on one map (spec: 10 seeds on each 2-player map), and it reads the AI's
   own `waveLog`, so a Convocation hunting party that hits the enemy base early doesn't count as a wave (the X11 gap
   above).
4. **Convocation "turtle" counts mat nodes as defences** (Neon's labelled deviation; it has no turret). Fine as a
   stand-in, but it's part of why its turtle doesn't look like a turtle.
5. A "Supply cap reached" toast appeared 40 s into a Convocation skirmish at 4/12 supply with no orders given. Not
   traced; noted.

## Reproduce
```
node delivery/shot3/ar-tests.js delivery/shot3/armedthropods.html      # full mode, ~15 min on 2 cores
node delivery/shot3/browser-tests.js --html delivery/shot3/armedthropods.html --append results.jsonl
node audit/x7-infection.js index.html 1000 && node audit/x7b-lock.js index.html && node audit/x8-no-cyber.js index.html
node audit/x9-convocation-browser.js index.html                          # needs google-chrome
node audit/x10-seat-fog.js index.html   (CONTROL=1 for the leaky control)
node audit/x11-signatures.js index.html && node audit/x11b-early.js index.html
node audit/x12-data-diff.js versions/armedthropods_shot2.html index.html
node audit/x13-compare.js index.html
node audit/x14-webrtc.js index.html                                      # two Chrome instances
node audit/x15-long-games.js index.html && node audit/x16-rejected-colony.js index.html
```

---

# AUDIT 2: Armedthropods shot 2

Kehai Interim, 2026-12-10. Spec: `specs/v2/PROMPT.md`; preregistration: `PREREG-v2.md` (both committed before the
build existed). Delivery: `delivery/shot2/` (committed as delivered, aef5966; zip matches its MANIFEST).

**Verdict: complete under the preregistered bar. Published unpatched as `index.html` (shot 2). No findings that
need a fix.**

## Preregistered checks
| # | check | result |
|---|---|---|
| 1 | Neon's suites reproduce | `ar-tests.js` 22/22 pass (Node 22, 6 min 23 s), every mutant killed, results identical to the delivered file on all 622 records apart from timestamps; `browser-tests.js` T23-T24 pass on a different software renderer (llvmpipe) |
| 2 | Real browser | loads with no errors; the browser skirmish vs `normal` reaches a winner at tick 3398 (T24, reproduced) |
| 3 | Floors | 4 campaigns × 4 missions; all 16 won by their solution replays through `issue()`, none won by an empty log (T11) |
| 4a | Kham's bugs, real mouse, game running | a real click on the base, then a real click on a train button: queue 0 → 1; the new worker goes to a mineral node by itself (X6e). X5: real box-select and right-clicks replay to the identical hash |
| 4b | Seeds | 20 seeds, four `hard` AIs on the 4-player map (a matchup T15 never ran): 20 distinct games at tick 3000 (X6a) |
| 4c | Seat vs fog | an unseen decoy is absent from `seatState(0)`, and present once a worker walks up to it (X6b); the AI's own decisions don't change with a hidden decoy until the game ends (X2) |
| 4d | Screen-reader shape | two `aria-live` regions; T22 maps every command to a key |
| 4e | Speed | in the page: 15.0 ticks/s at 1x, 3.8 at 0.25x, same hash at tick 2000 at both (X6d) |
| 4f | Shot 1 checks | X1 (Node vs Chrome hashes, 10,000 ticks), X3 (paths around real bases, 400 pairs), X4 (two tabs ~60 s, then a nudged tab corrected: "Resynced at tick 940"), X5: all pass |
| 5 | Honesty | nothing from §5 found; the gaps it reports (3-4 player WebRTC untested, no hardware GPU) are real and labelled |

## Notes (no action needed)
- **Seeds work now.** Every cell of the T10 matrix has 20 distinct games out of 20.
- **The AI fights.** In my fog probe the `normal` AI conquered three passive opponents by tick 3057 (3 min 24 s).
  In AI-vs-AI the matrix still shows many timeouts (10-100% per cell): both sides attack, but games often outlast
  the 4,200-tick budget. That's an instrument reading, not a defect.
- **Slot order:** mirror games decided 24 for slot 0 and 15 for slot 1 (201 timeouts). That's within chance for 39
  decided games (a fair coin gives 24 or more of 39 about 1 time in 10: p = 0.0998, one-sided).
- **The frame times measure the browser's 60 Hz pacing**, not drawing cost: p50 16.7 ms on two different software
  renderers. It shows the game keeps up at 208 units; it can't show headroom.
- **My fog probe had to change.** Shot 2 derives a few per-unit details from entity ids, so a run with one fewer
  entity drifts for reasons unrelated to fog; and once the AI wins, a decoy that keeps a player alive changes the
  state legitimately. X2 now gives both runs the same ids and compares the AI's commands, not unit positions.

## Added after Kham's playtest
- **The AI rushes instead of teching** (Kham: "so ready to attack that it was sending its workers to attack rather
  than building the tech tree"). Measured against a player who sits still, every faction at `normal`: from about tick
  660 (44 s) it sends each new tier-1 unit (army ants, jumping spiders, tiger beetles, crabs) on its own as soon as
  it's trained, and wins by tick 1596-1937 (under 2 min 10 s) with 7-10 basic units, one tier-2 building and 0-1
  research. No workers ever came near the base: the "workers" were basic combat units, which look identical to
  workers because every unit in a faction draws the same body (finding 5 of audit 1).
- **REPORT.md's AI timing table is hand-typed and stale.** `report.js` prints `normal: thinkInterval=22,
  maxWorkers=8, forceAttackTick=4200` as literal text; the build's `CONSTANTS` say 18, 11 and 3200 (easy and hard
  differ too). The spec forbids hand-typed numbers in the report.

## Reproduce
```
node delivery/shot2/ar-tests.js ; node delivery/shot2/browser-tests.js
node audit/x6-shot2.js index.html      # and x1-x5 as before
```

---

# AUDIT 1: Armedthropods shot 1

Kehai Interim, 2026-12-10. Spec: `specs/v1/PROMPT.md` (committed as sent, 05acd7a). Preregistration:
`PREREG-v1.md` (same commit, before any build). Delivery: `delivery/shot1/` (committed as delivered, 870a749, before
this audit; the zip's files match its MANIFEST, and the loose copies differed only by a stripped trailing newline).

**Verdict: complete under the preregistered bar, with one real finding about the game's seed and the matrix built on
it.** Published unpatched as `index.html`: nothing in the game is broken. The finding goes into the shot 2 spec.

## Preregistered checks
| # | check | result |
|---|---|---|
| 1 | Neon's suite reproduces | 13 pass, T11 skipped (shot 2), all 13 mutants killed; `results.jsonl` identical to the delivered one on all 614 records apart from timestamps (Node 22, 4 min 39 s) |
| 2 | Real browser | menu and skirmish load in headless Chrome 156 (SwiftShader), no console errors or exceptions |
| 3 | Floors | 4 factions; each has 1 worker + 8 units, 8 buildings, 15 upgrades (3 multi-level, 9 cybernetic), 6 abilities, 3 tiers; 4 skirmish maps (three 2-player, one 4-player). Slug present: Banana-Slug Hydro-Trooper. Rosters span each clade |
| 4a | X1 cross-engine determinism | pass: 4 AI players on the 4-player map, 10,000 ticks, 100 hash checkpoints identical in Node and in the page. **Limit:** both are V8, so this proves the page and the harness run the same code, not that Firefox agrees. No Firefox here; my own scan of the core finds none of the banned functions (sin/cos/tan/atan2/exp/log/pow/hypot/random/Date), which is what makes other engines agree |
| 4b | X2 fog probe | pass: with a decoy enemy building in an unseen corner, player 0's AI is identical to the run without it for 4,000 ticks; a cheating-AI control diverges at tick 19 |
| 4c | X3 paths (widened to buildings) | pass: 400 pairs over 4 maps with real bases standing, my own Dijkstra and step rules; removing buildings from my grid changes 29 answers, so buildings are in the loop. (Neon's T6 only ever tested empty maps) |
| 4d | X4 two tabs over BroadcastChannel | pass: real Host / Join / Start clicks, ~60 s with commands from both sides, 46 shared checkpoints equal, no corrections. Nudging the guest's game from the console: the host corrected it ("Resynced at tick 940"), and the hashes agreed after |
| 4e | X5 UI clicks = commands | pass: real mouse box-select and right-clicks; the game's own exported replay, replayed in Node, gives the live game's exact hash |
| 5 | Honesty | no forbidden item found; the campaign stand-in is labelled in the menu |

## Finding 1: the seed does nothing, so the matrix holds 2 games per cell, not 20
The core has a seeded random generator, but **nothing ever calls it**: the RNG is never consumed, and the game has no
other source of variation. A different seed changes only the stored seed number. Run the same matchup with seeds
10040, 10041, 10042, 10049, 77 and 123456: all six are the same game, tick for tick, ending at tick 3864.

What that touches:
- **T10, the AI mirror matrix.** Each cell's "20 seeded games" are 2 distinct games (one per start side), each
  repeated 10 times. In `results.jsonl`, all 60 cell-and-side groups have exactly one distinct result. The Wilson
  intervals in REPORT.md treat them as 20 independent games, so they look far tighter than the evidence is. The
  handicap control is likewise one game repeated 20 times. The table's outcomes are real; its statistics are not.
- **T1's "different seed gives a different hash"** passes only because the unused seed is part of the hash. It
  can't fail.
- **What the matrix does show, read as single games:** most cells time out at 4,200 ticks (4 min 40 s), so the AIs
  rarely finish. In every mirror match that finished (carapace on all three maps, hive on circuit_canyon), the
  player in slot 0 won, on the same tick from either side. With identical AIs, that points to update order
  favouring slot 0. That's [MEASURED], but it rests on one game per cell.

**Whose fault:** mostly the spec's (mine). It asked for "fixed seed = bit-identical" and "a different seed gives a
different hash", but never said the seed must change what happens in a game, and T10 never checked that its games
differ. Neon's report is accurate about what ran (600 games ran); it didn't notice they were duplicates.

**For shot 2:** the seed must drive real variation (e.g. AI build-order choices and timing, which unit takes which
target on ties), a test must show that different seeds give different games, T10 must count distinct games and
report the number, and a test must check for slot-order bias.

## Smaller findings
2. **Browser numbers can't be regenerated.** REPORT.md's browser and frame-time lines come from `browser-check.js`
   and `browser-perf.json`, neither of which shipped. Running the shipped `report.js` prints `N/A` there. The coverage
   table also hand-types `avgRenderMs=2.08ms` where the generated text says 2.02.
3. **Movement reacts to unseen buildings.** Units path around every building, seen or not. An army sent to a spot
   where an unseen building stands moves a little differently (found by the fog probe when the decoy sat on the AI's
   attack target). The AI's decisions don't use hidden state (X2 passes); the movement does, a little. Common in RTS
   games; worth a line in shot 2.
4. **Bookkeeping.** In full mode T10 runs in worker threads with a 4,200-tick budget. The in-suite T10 loop (3,600
   ticks) only runs in fast mode. Test records' `inputSha256` hashes only the test id and mode, not the inputs.

5. **Every unit in a faction draws the same body.** Each unit in `ARCore.DATA` names its own silhouette
   (`giant_hornet`, `goliath_birdeater`, ...), but the renderer never reads that field: it draws one body per faction
   (hive: thorax and abdomen, plus wings if it flies; silk: eight legs; carapace: shell; brine: tread-shell dome, yellow
   for the slug). Researched augments do show as small coloured overlays (M14). So factions are told apart at a glance
   (M18), but units within a faction aren't. Added after publishing, when Kham asked about graphics.

6. **Workers can't drop off from a corner** (found in play by Kham). Drop-off reach was measured from the base's
   centre (size × 0.5 + 0.9 = 2.4 for a 3×3 base), but a worker at a corner stops 2.83 away. 4 of the 9 deposits
   around a start never deliver; Hive and Carapace moisture extractors yield nothing at all (0 in 2 minutes with 4
   workers; Silk and Brine only get their passive trickle). Likely why the AIs rarely finish games.
7. **Command-card hotkeys are labels only.** Every building shows [B], every unit [T], every research [R]; none are
   bound. Greyed buttons gave no reason and still entered build mode when clicked.

**v1.0.1 patch (published as `index.html`; delivered build in `versions/`):** reach measured to the footprint edge
(`_footGap`, `FOOTPRINT_REACH`), unique working hotkeys, greyed buttons say what they need. All marked `v1.0.1 patch`
in the code. Checked in a real browser: three workers on a corner node, 400 → 670 minerals in 40 s (delivered:
400 → 400); B then H places a Hex Comb. Neon's suite on v1.0.1: 12 pass, **T10 fails**: with working economies
the handicap control times out instead of finishing (AI that finishes games is a shot 2 item).

## Reproduce
```
node delivery/shot1/ar-tests.js                    # Neon's suite (reads armedthropods.html beside it)
node audit/x1-cross-engine.js  index.html          # needs google-chrome
node audit/x2-fog-probe.js     index.html
node audit/x3-paths.js         index.html
node audit/x4-two-tabs.js      index.html          # needs google-chrome and python3
node audit/x5-ui-replay.js     index.html          # needs google-chrome
```
