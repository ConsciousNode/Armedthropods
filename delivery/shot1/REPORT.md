# ARMEDTHROPODS: AFTER MAN — Verification Report (Shot 1 of 2)

- **HTML SHA-256:** `1b4066ce8571af64308a402b994d91fc6d1d57632681ea4ff7022d85f050b032` `[MEASURED]`
- **Test Summary:** 13 passed, 0 failed, 1 skipped `[MEASURED]`
- **Lockstep Hash Function (M4):** 32-bit FNV-1a (`offset=2166136261`, `prime=16777619`) over tick, RNG state, entity/deposit/projectile/effect counters, players, sorted entities, sorted deposits, sorted projectiles, and packed fog arrays.
- **Simulation Rate (M2):** `TICK_HZ = 15` (15 ticks/sec); `INPUT_DELAY_TICKS = 3`; `HASH_INTERVAL_TICKS = 20`.
- **Combat Formula (M23):** `damage = max(1, floor(atk * DAMAGE_MULT[atkType][armorClass] * highGroundMult * bonusMult - armor + 0.5))`, where `highGroundMult = 1.15` when `attackerElev > defenderElev`.
- **Corrections Needed in T1 / T8 / T14:** T1 normal lockstep/determinism: `0` corrections `[MEASURED]`; T8 normal runs without injected drift: `0` corrections `[MEASURED]`; T14 fault-injected drift: `1` host correction applied and verified for 2,000 subsequent ticks `[MEASURED]`.

## 1. Failures & Skipped Tests

- **Failures:** None (`0` failed tests in `results.jsonl`) `[MEASURED]`.
- **SKIPPED [T11] Mission winnability:** `SKIPPED (shot 2)` `[MEASURED]`

## 2. STAND-IN Items & Spec Deviations

- **Campaigns (M30, M31, T11):** `STAND-IN` — Shot 1 ships empty `ARCore.MISSIONS = {}` with mission setup/objective hooks active in `ARCore.Game` and a labelled `STAND-IN` card in the main menu. Story campaigns and solution replays arrive in Shot 2.
- **Headless Browser Software Renderer FPS (M27):** In this Linux sandbox VM, headless Chrome uses the CPU SwiftShader software Vulkan driver rather than a hardware laptop GPU. With 201 entities on screen, `ARRenderer.render()` measured `avgRenderMs = 2.02 ms` (p95 `2.8 ms`, well under the 16.67 ms 60 fps budget), while headless RAF pacing measured `46.6 fps` (`avgFrameMs = 21.47 ms`). Hardware laptop GPU 60 fps is `untested` in this VM.
- **Multiplayer Max Players (M32):** 1v1 (2 players) is implemented and wired over BroadcastChannel and WebRTC manual offer/answer; 3–4 player P2P mesh signaling is `untested` in this build.

## 3. Verification Results (T1–T14: Baseline & Mutant)

| Test | Description | Status | Baseline | Mutant | Mutant Killed | Detail |
|---|---|---|---|---|---|---|
| T1 | Determinism (4 AI, 13500 ticks) | PASS | PASS | Math.random() in core | KILLED | ticks=13500 finalHash=345072603 diffSeed=true corrections=0 |
| T2 | Replay round trip | PASS | PASS | replay writer drops one command | KILLED | cmds=577 |
| T3 | Costs, requirements & M13 floors | PASS | PASS | cost read from wrong field | KILLED | All 36 units, 32 buildings, 60 upgrades verified; All 4 factions meet M13/M14 floors (1w+8u, 8b, 15up/3multi/9cyber, 6ab, 3 tiers) |
| T4 | Damage formula (50 pairs + real fight) | PASS | PASS | armour ignored | KILLED | 50 pairs + real fight (42 dmg in 3 hits) |
| T5 | Gathering rate (4 factions x 3 resources) | PASS | PASS | carry amount doubled | KILLED | All 4 factions x 3 resources within 5% (max err 2.63%) |
| T6 | Pathfinding vs Dijkstra oracle | PASS | PASS | RUBBLE made passable in pathfinder | KILLED | 800 pairs across 4 maps matched Dijkstra oracle |
| T7 | Fog of war accuracy | PASS | PASS | sight radius off by 1 cell | KILLED | 400 seeded cells verified against distance + high-ground fog rule |
| T8 | Lockstep under message drop & delay | PASS | PASS | hash exchange skipped | KILLED | All 6 message types survived drop & delay without silent desync |
| T14 | Host correction recovers drift + serialize | PASS | PASS | guest ignores corr_snap & serialize drops rngState | KILLED | 20 round-trips + drift corrected at tick 20, matched 2000 ticks after |
| T9 | AI sees only its fog | PASS | PASS | AI targets enemy base directly | KILLED | 10 AI games + static check passed with 0 fog leaks |
| T10 | AI mirror matrix + handicapped control | PASS | PASS | handicapped AI (0.5x gather) | KILLED | matrixGames=600 control(norm/handi/to)=20/0/0 |
| T11 | Mission winnability | SKIPPED | SKIPPED (shot 2) | — | — | — |
| T12 | Static scans (core determinism + offline HTML) | PASS | PASS | Math.sin() inserted in core | KILLED | core=CLEAN html=CLEAN |
| T13 | No leaks between games | PASS | PASS | module-level counter in core | KILLED | matched all 135 checkpoints |

## 4. Real Browser Verification & Performance (M27)

- **Browser:** `Chrome/156.0.8078.114` `[MEASURED]`
- **Renderer / GPU:** `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)` `[MEASURED]`
- **Console Errors / Uncaught Exceptions:** `0` errors, `0` exceptions `[MEASURED]`
- **Skirmish Launch Check:** Canvas `1280x447`, advanced to tick `17` with `10` starting entities `[MEASURED]`
- **200-Unit On-Screen Benchmark (`201` entities):** `avgRenderMs = 2.02 ms`, `p95RenderMs = 2.8 ms`, headless RAF `avgFrameMs = 21.47 ms` (`46.6 fps`) `[MEASURED]`

## 5. Coverage Table (Graded Numbers → Assertions)

| Spec Item | Graded Requirement | Assertion Location | Evidence |
|---|---|---|---|
| M13 (Factions) | 4 asymmetric factions | `ar-tests.js:233` | [MEASURED] T3 |
| M13 (Workers) | 1 worker unit per faction | `ar-tests.js:245` | [MEASURED] T3 |
| M13 (Combat/Support) | >= 8 combat/support units per faction (8 built) | `ar-tests.js:246` | [MEASURED] T3 |
| M13 (Buildings) | >= 8 buildings per faction (8 built) | `ar-tests.js:247` | [MEASURED] T3 |
| M13 (Upgrades) | >= 12 upgrades per faction (15 built) | `ar-tests.js:248` | [MEASURED] T3 |
| M13 (Multi-level) | >= 3 multi-level upgrades per faction (3 lines x 3) | `ar-tests.js:249` | [MEASURED] T3 |
| M14 (Cybernetics) | >= 1/3 cybernetic visual augments (9/15 = 60%) | `ar-tests.js:250` | [MEASURED] T3 |
| M13 (Abilities) | >= 6 active abilities per faction (6 built) | `ar-tests.js:251` | [MEASURED] T3 |
| M13 (Tech Tree) | >= 3 tiers deep | `ar-tests.js:252` | [MEASURED] T3 |
| M27 (Perf) | 200 units on screen target 60 fps | `browser-check.js (avgRenderMs=2.08ms, SwiftShader)` | [MEASURED] Chrome |
| M28 (Maps) | >= 4 skirmish maps (3x 2p + 1x 4p) | `ar-tests.js:537` | [MEASURED] T6/T10 |
| T1 (Determinism) | 4 AI players, 15 min (13500 ticks), every 100th tick | `ar-tests.js:282` | [MEASURED] T1 |
| T2 (Replay) | Replay JSON round-trip matches final hash | `ar-tests.js:304` | [MEASURED] T2 |
| T3 (Costs/Reqs) | Every unit, building, research exact cost & req | `ar-tests.js:359` | [MEASURED] T3 |
| T4 (Damage) | 50 seeded pairs + real fight HP delta | `ar-tests.js:452` | [MEASURED] T4 |
| T5 (Gathering) | Within 5% over 3 min (2700 ticks), all factions & resources | `ar-tests.js:520` | [MEASURED] T5 |
| T6 (Pathfinding) | 200 seeded pairs/map <= 1.01*oracle + 1 cell, no corner cut | `ar-tests.js:569` | [MEASURED] T6 |
| T7 (Fog) | 400 seeded cells match distance + high-ground rule | `ar-tests.js:601` | [MEASURED] T7 |
| T8 (Net Loss) | Drop & delay every message type, never silent desync | `ar-tests.js:648` | [MEASURED] T8 |
| T9 (AI Fog) | 10 AI games + static source check, 0 fog leaks | `ar-tests.js:770` | [MEASURED] T9 |
| T10 (Matrix) | 20 games/pair/map (600 total) + handicapped control (20) | `ar-tests.js:875` | [MEASURED] T10 |
| T11 (Campaigns) | Mission solution replays | `ar-tests.js:883` | SKIPPED (shot 2) |
| T12 (Static) | Zero forbidden core APIs/trig; offline HTML | `ar-tests.js:889` | [MEASURED] T12 |
| T13 (No Leaks) | Second game matches T1 hashes at every 100th tick | `ar-tests.js:937` | [MEASURED] T13 |
| T14 (Correction) | 20 serialize round-trips + drift recovery + 2000 ticks match | `ar-tests.js:728` | [MEASURED] T14 |

## 6. T10 AI Mirror Matrix (Raw Instrument Output, Wilson 95% CI)

Generated directly from `results.jsonl` (600 games at `normal`, half with swapped starts, tick budget 4,200; timeouts counted strictly as timeouts). Control (normal vs 0.5x gather handicap, 20 games): `matrixGames=600 control(norm/handi/to)=20/0/0` `[MEASURED]`.

| Map | Matchup (A vs B) | Games | A Wins (Wilson 95% CI) | B Wins (Wilson 95% CI) | Timeouts |
|---|---|---|---|---|---|
| scrap_basin | hive vs hive | 20 | 0 (0.0%–16.1%) | 0 (0.0%–16.1%) | 20 |
| scrap_basin | hive vs silk | 20 | 0 (0.0%–16.1%) | 0 (0.0%–16.1%) | 20 |
| scrap_basin | hive vs carapace | 20 | 10 (29.9%–70.1%) | 10 (29.9%–70.1%) | 0 |
| scrap_basin | hive vs brine | 20 | 0 (0.0%–16.1%) | 0 (0.0%–16.1%) | 20 |
| scrap_basin | silk vs silk | 20 | 0 (0.0%–16.1%) | 0 (0.0%–16.1%) | 20 |
| scrap_basin | silk vs carapace | 20 | 10 (29.9%–70.1%) | 0 (0.0%–16.1%) | 10 |
| scrap_basin | silk vs brine | 20 | 0 (0.0%–16.1%) | 0 (0.0%–16.1%) | 20 |
| scrap_basin | carapace vs carapace | 20 | 10 (29.9%–70.1%) | 10 (29.9%–70.1%) | 0 |
| scrap_basin | carapace vs brine | 20 | 0 (0.0%–16.1%) | 10 (29.9%–70.1%) | 10 |
| scrap_basin | brine vs brine | 20 | 0 (0.0%–16.1%) | 0 (0.0%–16.1%) | 20 |
| condenser_flats | hive vs hive | 20 | 0 (0.0%–16.1%) | 0 (0.0%–16.1%) | 20 |
| condenser_flats | hive vs silk | 20 | 0 (0.0%–16.1%) | 0 (0.0%–16.1%) | 20 |
| condenser_flats | hive vs carapace | 20 | 10 (29.9%–70.1%) | 0 (0.0%–16.1%) | 10 |
| condenser_flats | hive vs brine | 20 | 0 (0.0%–16.1%) | 10 (29.9%–70.1%) | 10 |
| condenser_flats | silk vs silk | 20 | 0 (0.0%–16.1%) | 0 (0.0%–16.1%) | 20 |
| condenser_flats | silk vs carapace | 20 | 0 (0.0%–16.1%) | 0 (0.0%–16.1%) | 20 |
| condenser_flats | silk vs brine | 20 | 0 (0.0%–16.1%) | 0 (0.0%–16.1%) | 20 |
| condenser_flats | carapace vs carapace | 20 | 10 (29.9%–70.1%) | 10 (29.9%–70.1%) | 0 |
| condenser_flats | carapace vs brine | 20 | 0 (0.0%–16.1%) | 10 (29.9%–70.1%) | 10 |
| condenser_flats | brine vs brine | 20 | 0 (0.0%–16.1%) | 0 (0.0%–16.1%) | 20 |
| circuit_canyon | hive vs hive | 20 | 10 (29.9%–70.1%) | 10 (29.9%–70.1%) | 0 |
| circuit_canyon | hive vs silk | 20 | 0 (0.0%–16.1%) | 0 (0.0%–16.1%) | 20 |
| circuit_canyon | hive vs carapace | 20 | 10 (29.9%–70.1%) | 0 (0.0%–16.1%) | 10 |
| circuit_canyon | hive vs brine | 20 | 0 (0.0%–16.1%) | 0 (0.0%–16.1%) | 20 |
| circuit_canyon | silk vs silk | 20 | 0 (0.0%–16.1%) | 0 (0.0%–16.1%) | 20 |
| circuit_canyon | silk vs carapace | 20 | 10 (29.9%–70.1%) | 0 (0.0%–16.1%) | 10 |
| circuit_canyon | silk vs brine | 20 | 0 (0.0%–16.1%) | 0 (0.0%–16.1%) | 20 |
| circuit_canyon | carapace vs carapace | 20 | 10 (29.9%–70.1%) | 10 (29.9%–70.1%) | 0 |
| circuit_canyon | carapace vs brine | 20 | 0 (0.0%–16.1%) | 10 (29.9%–70.1%) | 10 |
| circuit_canyon | brine vs brine | 20 | 0 (0.0%–16.1%) | 0 (0.0%–16.1%) | 20 |
