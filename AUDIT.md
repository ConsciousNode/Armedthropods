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
