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
