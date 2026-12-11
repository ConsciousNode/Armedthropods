# ARMEDTHROPODS: AFTER MAN — Shot 5 Verification & Engineering Report (Art & Audio Pass)

**Builder:** Gemini Neon · **Studio:** ConsciousNode SoftWorks ("Xinu") · **Licence:** MIT
**Version:** `4.0.0-shot4` · **Run Mode:** `fast` *(fast-mode sample counts; run without `--fast` for full mode — never claims full-mode bar)*
**Generated from:** `results.jsonl` + `ARCore.CONSTANTS` + `ARCore.DATA` (zero typed numbers, F9/F13/T40/T43)
**Build SHA-256:** `70f07d4b24c4edcaa4c7daecaf3fab99298b93baa32eb5ff174c532df01963fe` · **Node:** `v18.20.4` · **Run:** `2026-12-11T04:49:09.419Z`
**Browser:** `Chrome/156.0.8078.114` · **Renderer:** `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)`

## 1. Failures, Skipped, Not Built & Untested Items

- **Failed tests:** None (`0` failures across `49` recorded tests) `[FAST MODE — shrunk sample counts; does not claim full-mode bar]` `[MEASURED]`.
- **SKIPPED `T39` (Two-browser WebRTC lockstep over real RTCPeerConnection (W1-W2, F18)):** no network candidates in this environment `[MEASURED]`
- **N5c (3–4 players over WebRTC):** `untested` / not built (WebRTC manual offer/answer supports 2 players; 3–4 players are supported over BroadcastChannel on one computer).
- **STAND-INs:** None. All 47 unit silhouettes, 35 building shapes, procedural fBm terrain/cliffs/deposits, Physarum mycelial mat, VFX, and Web Audio SFX + generative per-faction drones are generated procedurally in code with zero external assets.
- **Deviation note (Convocation `turtle`):** The Cordyceps Convocation has only two buildings (`conv_core` and `conv_node`, V3) and no defensive turret structure; for `turtle` in T26, Convocation defensive expansion is measured by completed `conv_node` mat relays (`>= 3`).

## 2. Shot 5 Art, Audio & Accessibility Pass (§1–§5)

| Area | Spec | Implementation Summary | Asserted By |
|---|---|---|---|
| **Hard Rule** | Simulation & Fog | `<script id="ar-core">` changed only in read-only snapshot fields (`viewFor`, `spectatorView`). Same 10 replays produce bit-identical `stateHash()` to Shot 4 at every checkpoint; renderer reads `viewFor(p)` snapshots only and never touches hidden `game.entities`. | T44, T49 |
| **Units** | U1–U4 | Distinct procedural silhouette for all `47` unit types (`ARRenderer._drawUnitGeometry`), 4-frame offscreen sprite-sheet cache (`useSpriteCache`), walk/attack/facing animations, optional F10 role tags (on by default), and organic Convocation visuals (no metal; fungal stalks on controlled units; generation-faded copies; hollow chitin husk; swelling fruiting colonies). | T45, T46 |
| **Buildings & World** | B1–B3 | Distinct procedural silhouette + scaffold/growth construction animation for all `35` building types; fBm procedural terrain (`gargantua_offline.html` lift) with 3D-relief cliffs, copper PCB traces, animated water shimmer, faceted mineral crystals, cyber heaps, springs; living `96×96` Physarum mycelial mat (`physarum_offline.html` lift); crisp 3-state fog. | T46, T49 |
| **Effects & UI** | E1–E2 | Snapshot-driven projectiles by `atkType`, hit sparks, death bursts, infection spore clouds, Heart burst wave, research halos, colony fruiting splits; Roster screen renders each unit's live procedural silhouette (`renderUnitTypeStandalone`); all existing menus/seat/keyboard paths preserved. | T23, T24, T48 |
| **Audio** | A7–A9 | Pure Web Audio synthesis (zero audio files); zero `AudioContext` created before first user gesture; per-faction acknowledgements, attacks by type, deaths, build/research/under-attack/infection/burst cues; per-faction generative LP-filtered ambient drone (`morphogen_offline.html` lift) shifting with `calm`/`building`/`combat` intensity; mute toggle + separate SFX and Music sliders. | T47 |
| **Accessibility** | X1–X3 | Reduced motion toggle (`#chk-reduced-motion`, auto-enabled for `prefers-reduced-motion: reduce`) disables camera shake, cuts particle budgets, and stops water shimmer; colour-vision-safe faction palette paired with distinct silhouettes; text equivalents in seat alert list. | T48, T24 |

## 3. Shot 4 Audit Fixes (F11–F18, Preserved)

| Fix | Summary & Root Cause | Asserted By |
|---|---|---|
| **F11** | `_placeColony` validates terrain, mat, worker library, cost, and supply **before** mutating `sporeLibrary[type].gen`, lifting `infectionLocks[type]`, or updating `workerLibrary`. Any rejected command leaves `stateHash()` unchanged. | T41 |
| **F12** | Convocation `turtle`/`timing`/`boom`/`tech` no longer send an early base scout at tick 600, and critter-hunting parties enforce `CONSTANTS.HUNT_ENEMY_CLEARANCE` (`14` cells from seen enemy buildings/starts) before first wave. | T42, T26 |
| **F13** | All report fields read dynamically from `results.jsonl`, `CONSTANTS`, and `DATA`. Zero missing or unformatted cells. | T43, T40 |
| **F14** | Every record in `results.jsonl` carries `mode: "full"` or `mode: "fast"`; `REPORT.md` states the run mode in the header and beside shrunk fast-mode numbers. | T43 |
| **F15** | Full-mode T10 matrix budget raised from `4200` to `18000` ticks (20 min at `15` Hz); timeout share (%) reported per cell. | T10 |
| **F16** | T26 expanded in full mode to 10 seeds × all 2-player maps and measured externally from entity positions and passive-player HP loss rather than `waveLog`. | T26, T42 |
| **F17** | Per-player `lastRejectByPlayer[playerIndex]` prevents AI supply-cap rejections from leaking into local player toast. | T41, T24 |
| **F18** | T39 inspects decoded offer/answer SDP for `a=candidate:`; when zero ICE candidates exist (loopback-only container), records `SKIPPED (no network candidates in this environment)` instead of `FAIL`. | T39 |

## 4. Verification Suite Summary (`48/49` PASS, `1` SKIPPED) `[FAST MODE — shrunk sample counts; does not claim full-mode bar]` `[MEASURED]`

| ID | Test | Mode | Status | Baseline | Mutant | Mutant Killed | Detail |
|---|---|---|---|---|---|---|---|
| T1 | Determinism (4 AI, 1500 ticks) | `fast` | **PASS** | PASS | Math.random() in core | KILLED | ticks=1500 finalHash=2360461474 diffSeed=true corrections=0 |
| T2 | Replay round trip | `fast` | **PASS** | PASS | replay writer drops one command | KILLED | cmds=225 |
| T3 | Costs, requirements & M13 floors | `fast` | **PASS** | PASS | cost read from wrong field | KILLED | All 36 units, 32 buildings, 60 upgrades verified; 4 factions meet M13/M14 floors + Convocation meets §3 floor (5 factions total) |
| T4 | Damage formula (50 pairs + real fight) | `fast` | **PASS** | PASS | armour ignored | KILLED | 50 pairs + real fight (39 dmg in 3 hits) |
| T5 | Gathering rate (4 factions x 3 resources) | `fast` | **PASS** | PASS | carry amount doubled | KILLED | All 4 factions x 3 resources within 5% (max err 2.78%) |
| T6 | Pathfinding vs Dijkstra oracle | `fast` | **PASS** | PASS | RUBBLE made passable in pathfinder | KILLED | 240 pairs across 4 maps matched Dijkstra oracle |
| T7 | Fog of war accuracy | `fast` | **PASS** | PASS | sight radius off by 1 cell | KILLED | 400 seeded cells verified against distance + high-ground fog rule |
| T8 | Lockstep under message drop & delay | `fast` | **PASS** | PASS | hash exchange skipped | KILLED | All 6 message types survived drop & delay without silent desync |
| T14 | Host correction recovers drift + serialize | `fast` | **PASS** | PASS | guest ignores corr_snap & serialize drops rngState | KILLED | 20 round-trips + drift corrected at tick 20, matched 300 ticks after |
| T9 | AI sees only its fog | `fast` | **PASS** | PASS | AI targets enemy base directly | KILLED | 3 AI games + static check passed with 0 fog leaks |
| T10 | AI mirror matrix + handicapped control | `fast` | **PASS** | PASS | handicapped AI (0.5x gather) | KILLED | matrixGames=90 control(norm/handi/distinct)=10/2/12/12 |
| T11 | Campaigns (16 missions, solutionReplay vs empty) | `fast` | **PASS** | PASS | empty command log (zero issue calls) | KILLED | 20/20 won via issue(); 20/20 empty non-win |
| T12 | Static scans (core determinism + offline HTML) | `fast` | **PASS** | PASS | Math.sin() inserted in core | KILLED | core=CLEAN html=CLEAN |
| T15 | Seeds vary games (F6) | `fast` | **PASS** | PASS | AI ignores RNG | KILLED | minDistinct=20/20 across 1 maps |
| T16 | Slot order does not decide (F7) | `fast` | **PASS** | PASS | sequential damage in slot order | KILLED | simultaneousKill=true, lastLoad(p0=11,p1=9) |
| T17 | AI attacks passive opponent (all factions x 6 strategies x 2p maps) | `fast` | **PASS** | PASS | attack wave never launches | KILLED | 30/30 attacked (max=6393/10800, rushMax=955/2700) |
| T18 | Drop-off from everywhere & moisture routes (F4, F5) | `fast` | **PASS** | PASS | shot 1 centre-reach drop-off formula | KILLED | 36/36 deposits & extractors delivered >= 3 loads |
| T19 | Workers keep their resource on depletion (F3) | `fast` | **PASS** | PASS | nearest deposit of any type | KILLED | 4/4 factions stayed on minerals then idled with alert |
| T20 | Speed changes pacing only (N1) | `fast` | **PASS** | PASS | speed scales unit speed in core | KILLED | 0.25x vs 1x identical across all 6 checkpoints |
| T21 | Seat respects fog (N2) | `fast` | **PASS** | PASS | seat lists all enemy buildings | KILLED | 40 seat snapshots checked, 0 leaks |
| T22 | Keyboard reach for all factions (N3) | `fast` | **PASS** | PASS | build hotkey unbound | KILLED | 45 actions mapped & executed across 4 factions |
| T25 | AI playbook drawn across 200 seeded games & home strategy leads (A1, A2) | `fast` | **PASS** | PASS | always rush | KILLED | strategiesDrawn=6/6 homeMatches=5/5 {"boom":45,"rush":27,"tech":41,"harass":39,"timing":15,"turtle":33} |
| T26 | Each of 6 AI strategies meets its signature, measured from outside (A1, A4, F16) | `fast` | **PASS** | PASS | tech attacks before teching | KILLED | 26/26 outside-measured checks [FAST: 2 seeds x 1 map x 2 factions; full=10x3x5] |
| T27 | Grouped waves, mixed armies after 5m, workers stay home (A4, A5) | `fast` | **PASS** | PASS | add workers to waves / trickle units | KILLED | waves=21 badCohesion=0 badMix=0 workerInWave=0 |
| T28 | AI strategy adaptation sees only fog (A3) | `fast` | **PASS** | PASS | AI counts turrets from hidden state | KILLED | scouted=true(tech,seen=6) hidden=false(rush) |
| T29 | AI strategy stays secret during play & revealed at game end (A6) | `fast` | **PASS** | PASS | strategy shown during play | KILLED | leakedDuring=0/10 revealedAfter=10/10 |
| T30 | Infection odds (6/10, 1/10), immunity, tier gates & locks (V6) | `fast` | **PASS** | PASS | resistance ignored / lock never applied | KILLED | unres=1185/2000 res=212/2000 immune=0 t2=0->63 t3=0->63 lock=true |
| T31 | Controlled timer, walk-home burst, 1000-HP cap & bio-only (V7, V8) | `fast` | **PASS** | PASS | burst heal cap removed | KILLED | healed=156 capHeld=true print=true bystander=true |
| T32 | Xerox copy decay, 2x 0.5-supply husks & worker library refresh (V8, V9) | `fast` | **PASS** | PASS | generation never increments | KILLED | farRejected=true statsMatch=true husks=2 |
| T33 | Convocation no cybernetics & controlled units lose upgrades (V1, V7) | `fast` | **PASS** | PASS | controlled unit keeps former upgrade | KILLED | cantGatherCyb=true staticClean=true noFormerUp=true |
| T34 | Mat placement rules & destroyed colony yields nothing (V4, V5) | `fast` | **PASS** | PASS | colony allowed off mat | KILLED | offMatColony=false offMatNode=false onMat=true destroyedYield=0 |
| T35 | Wild critters on all maps & Convocation mirror grows copies (V11) | `fast` | **PASS** | PASS | no wild critters | KILLED | maps=4/4 mirrorCopies=3/3 |
| T36 | Five named heroes, infection immunity, campaign rules & skirmish toggle (H1-H3) | `fast` | **PASS** | PASS | hero is infectable | KILLED | 5 heroes, immune=true defeatRule=true penRule=true skirmishOff=true skirmishOn=true |
| T37 | Choices change later missions, all variants winnable & record round-trip (C6-C8) | `fast` | **PASS** | PASS | choice is ignored | KILLED | choices=10/10 variantsWon=20/20 recRoundTrip=true |
| T38 | Compare mode lists only diverging choices & consequences (C9) | `fast` | **PASS** | PASS | export drops choices | KILLED | divChoices=1 divMissions=1 |
| T40 | REPORT.md regenerates numbers from CONSTANTS (F9) | `fast` | **PASS** | PASS | old typed AI timing table | KILLED | orig(15/7200) -> mod(29/4999) reflected=true |
| T41 | Rejected commands change nothing (F11) | `fast` | **PASS** | PASS | shot 3 order of operations in place_colony | KILLED | 7/7 rejected commands preserved stateHash, 30 broke colony orders left gen=0 & lock intact |
| T42 | Strategies keep their timing, from outside (F12, F16) | `fast` | **PASS** | PASS | Convocation hunting parties ignore HUNT_ENEMY_CLEARANCE | KILLED | 60/60 games with 0 early hits [FAST: 1 seed scrap_basin + 2 seeds silicon_quad; full=10 seeds x 4 maps] |
| T43 | The report is whole: no missing values, mode labelled, tables regenerate (F13, F14) | `fast` | **PASS** | PASS | shot 3 report.js field names (ch.entity, sc.waveMin, sc.turretTarget) | KILLED | clean=true hasMode=true allTablesReflectEdits=true |
| T44 | The simulation is unchanged from Shot 4 (10 replays bit-identical) | `fast` | **PASS** | PASS | one constant changed in core (TICK_HZ 15->16) | KILLED | 10/10 Shot 4 replays matched at every checkpoint (40/40 hashes); ar-core changes limited to read-only viewFor/spectatorView accessors |
| T13 | No leaks between games | `fast` | **PASS** | PASS | module-level counter in core | KILLED | matched all 15 checkpoints |
| T23 | Real clicks in real browser (F1, F2) | `fast` | **PASS** | PASS | card rebuilt every tick & center-radius hit-test | KILLED | f1Click=true f2Hover=true f2OuterEdgeGather=true |
| T24 | Browser numbers regenerate (perf, console, seat, skirmish + Convocation) | `fast` | **PASS** | PASS | console.error injected | KILLED | Chrome/156.0.8078.114 / ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver) / units=217 p50=16.7ms p95=16.7ms / consoleErrors=0 / skirmish=1@7606 / asConv=0@2918 / vsConv=1@19615 |
| T39 | Two-browser WebRTC lockstep over real RTCPeerConnection (W1-W2, F18) | `fast` | **SKIPPED** | SKIPPED | 1-mineral state desync | SKIPPED | offerLen=284 answerLen=284 (0 ICE candidates) |
| T45 | Every unit type looks different (U1, U2) | `fast` | **PASS** | PASS | one body per faction (shot 4 renderer) | KILLED | units=47 identicalPairs=0 minFactionUnionDiff=79.71% (cara_worker vs cara_dung) |
| T46 | Still fast: 200-unit scene p95 <= 33ms & cache speedup (U2) | `fast` | **PASS** | PASS | sprites redrawn from scratch every frame (no cache) | KILLED | Chrome/156.0.8078.114 / ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver) / units=225 cached(p50=1.6ms,p95=12.5ms,mean=4.53ms) uncached(mean=7.75ms,p95=49.9ms) |
| T47 | Sound behaves: no AudioContext before input, all events, mute & sliders (A7-A9) | `fast` | **PASS** | PASS | audio started on load before first input | KILLED | noCtxBeforeInput=true all12EventsFired=true muteGain=0 sfx=0.8 mus=0.3 |
| T48 | Reduced motion disables shake & cuts particles (X1) | `fast` | **PASS** | PASS | reducedMotion option ignored | KILLED | shake(off=4,on=0) particles(off=20,on=5) |
| T49 | Art reads only what you can see (fog-strict viewFor rendering) | `fast` | **PASS** | PASS | renderer reads full entity list | KILLED | hiddenEnemies=14 baseLeaked=0 mutLeaked=2 |

## 5. Graded-Number Coverage Table (Live from `ARCore.CONSTANTS`)

| Parameter | Current Value (from `CONSTANTS`) | Spec Ref | Asserted By |
|---|---|---|---|
| `TICK_HZ` | `15` | M2 | T1, T2, T20, T44 |
| `MAT_RADIUS` | `6` | V4 | T34 |
| `INFECT_CHANCE / INFECT_DENOM` | `6 / 10` | V6 | T30 |
| `INFECT_RESIST_CHANCE / INFECT_DENOM` | `1 / 10` | V6, V10 | T30 |
| `CONTROL_TICKS` | `1800` | V7 | T31 |
| `BURST_HEAL_T1 / BURST_HEAL_T23` | `100 / 150` | V8 | T31 |
| `BURST_HEAL_CAP / BURST_HEAL_WINDOW_TICKS` | `1000 / 900` | V8 | T31 |
| `CORE_REGEN_PCT_PER_S (milli-pct)` | `0.05% (50)` | V8 | T31 |
| `COPY_BASE_PCT / COPY_COST_PCT / COPY_TIME_PCT` | `80% / 60% / 60%` | V9 | T32 |
| `COPY_HUSK_GEN_T1 / COPY_HUSK_GEN_T23` | `20 / 10` | V9 | T32 |
| `HUSK_ATK / HUSK_HP / HUSK_ARMOR / HUSK_SUPPLY` | `1 / 300 / 3 / 0.5` | V9 | T32 |
| `WILD_CRITTERS_PER_MAP` | `9` | V11 | T35 |
| `HUNT_ENEMY_CLEARANCE` | `14` | F12 | T42 |
| `TIMING_MIN_WAVE` | `8` | T26 | T26 |

## 6. AI Configuration, Strategies & Switch Rules (Live from `CONSTANTS`)

### Difficulty Timings (`CONSTANTS.AI_CONFIG`)

| Difficulty | `thinkInterval` | `maxWorkers` | `forceAttackTick` | `attackThreshold` | `homeWeight` |
|---|---|---|---|---|---|
| `easy` | `36` | `8` | `8400` | `6` | `40` |
| `normal` | `15` | `12` | `7200` | `5` | `48` |
| `hard` | `10` | `15` | `5400` | `5` | `52` |

### Home Strategies (`CONSTANTS.HOME_STRATEGIES`)

| Faction | Home Strategy |
|---|---|
| `hive` | `rush` |
| `carapace` | `tech` |
| `silk` | `turtle` |
| `brine` | `boom` |
| `convocation` | `harass` |

### Strategy Playbook (`CONSTANTS.AI_STRATEGIES`)

| Strategy | `firstWaveTick` | `minWaveSize` | `workerTarget` | `defenseTarget` | `requireTier3FirstWave` | `minResearchFirstWave` |
|---|---|---|---|---|---|---|
| `rush` | `1200` | `3` | `7` | `0` | `false` | `0` |
| `boom` | `5800` | `8` | `15` | `1` | `false` | `1` |
| `tech` | `4800` | `6` | `11` | `1` | `true` | `2` |
| `turtle` | `6200` | `7` | `11` | `3` | `false` | `1` |
| `harass` | `1800` | `3` | `10` | `0` | `false` | `0` |
| `timing` | `4500` | `8` | `12` | `1` | `false` | `1` |

### Strategy Switch Rules (`CONSTANTS.AI_SWITCH_RULES`, A3)

| From | To | Condition | Threshold | Description |
|---|---|---|---|---|
| `rush` | `tech` | `seenEnemyTurrets >= 4` | `4` | When scouts see >= 4 enemy defensive turrets, Rush switches to Tech Push. |
| `harass` | `tech` | `seenEnemyTurrets >= 4` | `4` | When scouts see >= 4 enemy defensive turrets, Harass switches to Tech Push. |
| `boom` | `turtle` | `earlyBaseThreat >= 4 (tick < 4500)` | `4` | When >= 4 enemy combat units are seen near base before tick 4500, Boom switches to Turtle. |

## 7. Starting Values in `ARCore.CONSTANTS`

| Constant | Value |
|---|---|
| `VERSION` | `4.0.0-shot4` |
| `TICK_HZ` | `15` |
| `CELL_SIZE` | `1` |
| `SQRT2` | `1.4142135623730951` |
| `DEFAULT_SPEED` | `1` |
| `START_MINERALS` | `400` |
| `START_CYBERS` | `150` |
| `START_MOISTURE` | `150` |
| `MAX_SUPPLY` | `200` |
| `MAX_SUPPLY_HALVES` | `400` |
| `BASE_SUPPLY` | `12` |
| `BASE_SUPPLY_HALVES` | `24` |
| `SUPPLY_BUILDING_BONUS` | `10` |
| `SUPPLY_BUILDING_BONUS_HALVES` | `20` |
| `GATHER_TICKS` | `30` |
| `DROPOFF_TICKS` | `5` |
| `FOOTPRINT_REACH` | `0.9` |
| `DEPOSIT_REACH` | `1.35` |
| `CARRY_MINERALS` | `10` |
| `CARRY_CYBERS` | `8` |
| `CARRY_MOISTURE` | `8` |
| `WRECK_CYBER_FRACTION` | `0.4` |
| `PASSIVE_MOISTURE_TICKS` | `30` |
| `PASSIVE_MOISTURE_AMT` | `4` |
| `CANCEL_REFUND_FRACTION` | `0.75` |
| `REPAIR_RATE_HP_PER_TICK` | `1.5` |
| `REPAIR_COST_RATIO` | `0.25` |
| `MAT_RADIUS` | `6` |
| `INFECT_CHANCE` | `6` |
| `INFECT_RESIST_CHANCE` | `1` |
| `INFECT_DENOM` | `10` |
| `CONTROL_TICKS` | `1800` |
| `BURST_HEAL_T1` | `100` |
| `BURST_HEAL_T23` | `150` |
| `BURST_HEAL_CAP` | `1000` |
| `BURST_HEAL_WINDOW_TICKS` | `900` |
| `CORE_REGEN_PCT_PER_S` | `0.05` |
| `CORE_REGEN_MILLI_PCT_PER_S` | `50` |
| `COPY_BASE_PCT` | `80` |
| `COPY_COST_PCT` | `60` |
| `COPY_TIME_PCT` | `60` |
| `COPY_HUSK_GEN_T1` | `20` |
| `COPY_HUSK_GEN_T23` | `10` |
| `HUSK_ATK` | `1` |
| `HUSK_HP` | `300` |
| `HUSK_ARMOR` | `3` |
| `HUSK_SUPPLY_HALVES` | `1` |
| `HUSK_PER_COLONY` | `2` |
| `WILD_CRITTERS_PER_MAP` | `9` |
| `HUNT_ENEMY_CLEARANCE` | `14` |
| `MIN_DAMAGE` | `1` |
| `HIGH_GROUND_DAMAGE_MULT` | `1.15` |
| `HIGH_GROUND_SIGHT_BONUS` | `1` |
| `BRINE_WATER_SPEED_MULT` | `1.35` |
| `SEPARATION_RADIUS` | `0.85` |
| `SEPARATION_STRENGTH` | `0.14` |
| `ARRIVAL_RADIUS` | `0.45` |
| `REPATH_INTERVAL` | `25` |
| `VENOM_DPS` | `4` |
| `BURN_DPS` | `6` |
| `SLOW_MULT` | `0.55` |
| `FRENZY_SPEED_MULT` | `1.3` |
| `FRENZY_CD_MULT` | `0.75` |
| `INPUT_DELAY_TICKS` | `3` |
| `HASH_INTERVAL_TICKS` | `20` |
| `NET_RESEND_TICKS` | `10` |
| `NET_TIMEOUT_TICKS` | `180` |
| `MAX_CORRECTION_RETRIES` | `2` |
| `HANDICAP_GATHER_MULT` | `0.5` |
| `TIMING_MIN_WAVE` | `8` |
| `SEAT_GRID_COLS` | `8` |
| `SEAT_GRID_ROWS` | `8` |

## 8. Infection Immune List (Live from `ARCore.DATA.immuneUnitIds`)

Units that can never be infected (all workers, all heroes, all Convocation units, `brine_slug`, and all Brine units except `brine_crab` and `brine_isopod`):

`hive_worker`, `silk_worker`, `cara_worker`, `brine_worker`, `brine_cone`, `brine_slug`, `brine_mantis`, `brine_octo`, `brine_nautilus`, `brine_cuttle`, `conv_worker`, `conv_infantry`, `conv_husk`, `hive_hero`, `silk_hero`, `cara_hero`, `brine_hero`, `conv_hero`

## 9. Faction Identity `DATA` Changes (I2, Old → New)

| Entity | Field | Old | New | Reason |
|---|---|---|---|---|
| `hive_ant` | `hp` | `65` | `55` | Hive rush identity: individually weaker T1 |
| `hive_ant` | `cost.minerals` | `55` | `45` | Hive rush identity: cheaper T1 swarm |
| `hive_ant` | `cost.cybers` | `10` | `5` | Hive rush identity: cheaper T1 swarm |
| `hive_ant` | `speed` | `4.3` | `4.7` | Hive rush identity: faster T1 swarm |
| `hive_ant` | `buildTime` | `135` | `105` | Hive rush identity: faster T1 production |
| `hive_velvet` | `hp` | `80` | `70` | Hive rush identity: lighter T1 ranged |
| `hive_velvet` | `cost.minerals` | `70` | `60` | Hive rush identity: cheaper T1 ranged |
| `hive_velvet` | `buildTime` | `165` | `135` | Hive rush identity: quicker T1 production |
| `hive_bombus` | `hp` | `210` | `260` | Hive late-game costly heavy |
| `hive_bombus` | `atk` | `32` | `38` | Hive late-game costly heavy |
| `hive_bombus` | `cost.minerals` | `170` | `210` | Hive late-game costly heavy |
| `hive_bombus` | `cost.cybers` | `105` | `135` | Hive late-game costly heavy |
| `hive_queen` | `hp` | `260` | `330` | Hive late-game costly heavy |
| `hive_queen` | `atk` | `14` | `22` | Hive late-game costly heavy |
| `hive_queen` | `cost.minerals` | `180` | `230` | Hive late-game costly heavy |
| `hive_queen` | `cost.cybers` | `110` | `145` | Hive late-game costly heavy |
| `cara_stag` | `armor` | `4` | `5` | Carapace armored identity |
| `cara_stag` | `hp` | `215` | `235` | Carapace armored identity |
| `cara_stag` | `speed` | `3` | `2.7` | Carapace slower heavy chassis |
| `cara_click` | `atk` | `28` | `34` | Carapace siege identity |
| `cara_click` | `range` | `8` | `9` | Carapace siege identity |
| `cara_click` | `speed` | `2.8` | `2.5` | Carapace slower siege chassis |
| `cara_rhino` | `hp` | `365` | `410` | Carapace T3 armored siege |
| `cara_rhino` | `armor` | `5` | `6` | Carapace T3 armored siege |
| `cara_rhino` | `atk` | `38` | `44` | Carapace T3 armored siege |
| `cara_rhino` | `speed` | `2.7` | `2.4` | Carapace slower T3 siege |
| `silk_trapdoor` | `atk` | `20` | `24` | Silk ambush identity |
| `silk_trapdoor` | `hp` | `125` | `135` | Silk ambush identity |
| `silk_turret` | `hp` | `450` | `440` | Silk defensive turtle identity |
| `silk_turret` | `atk` | `17` | `20` | Silk defensive turtle identity |
| `silk_turret` | `range` | `7.5` | `8` | Silk defensive turtle identity |
| `silk_birdeater` | `hp` | `340` | `370` | Silk counter-push finisher |
| `silk_birdeater` | `atk` | `34` | `38` | Silk counter-push finisher |
| `brine_crab` | `cost.minerals` | `65` | `75` | Brine slower early start |
| `brine_crab` | `buildTime` | `145` | `165` | Brine slower early start |
| `brine_cuttle` | `hp` | `175` | `215` | Brine strong late game |
| `brine_cuttle` | `atk` | `17` | `24` | Brine strong late game |
| `brine_isopod` | `hp` | `380` | `440` | Brine strongest late T3 |
| `brine_isopod` | `armor` | `5` | `6` | Brine strongest late T3 |
| `brine_isopod` | `atk` | `36` | `44` | Brine strongest late T3 |

## 10. T10 Raw 5×5 AI Matrix (Instrument Only — No Balance Claims) `[FAST MODE — shrunk sample counts; does not claim full-mode bar]` `[MEASURED]`

| Matchup (A vs B) | Games | A Wins | B Wins | Timeout | Timeout % | Strategies Drawn (A) | Strategies Drawn (B) |
|---|---|---|---|---|---|---|---|
| hive vs hive | 6 | 0 | 0 | 6 | 100.0% | boom:1, harass:1, rush:3, turtle:1 | rush:3, tech:1, timing:1, turtle:1 |
| hive vs silk | 6 | 0 | 0 | 6 | 100.0% | harass:1, rush:3, timing:1, turtle:1 | boom:3, rush:1, turtle:2 |
| hive vs carapace | 6 | 0 | 0 | 6 | 100.0% | rush:6 | boom:1, harass:1, tech:3, timing:1 |
| hive vs brine | 6 | 0 | 0 | 6 | 100.0% | rush:4, tech:2 | boom:4, harass:1, timing:1 |
| hive vs convocation | 6 | 0 | 0 | 6 | 100.0% | boom:1, harass:2, rush:3 | harass:4, tech:1, timing:1 |
| silk vs silk | 6 | 0 | 0 | 6 | 100.0% | boom:1, harass:2, turtle:3 | harass:2, timing:1, turtle:3 |
| silk vs carapace | 6 | 0 | 0 | 6 | 100.0% | harass:1, turtle:5 | boom:1, rush:2, tech:1, turtle:2 |
| silk vs brine | 6 | 0 | 0 | 6 | 100.0% | boom:2, rush:1, turtle:3 | boom:4, rush:2 |
| silk vs convocation | 6 | 0 | 0 | 6 | 100.0% | boom:2, harass:1, rush:1, turtle:2 | harass:4, tech:1, turtle:1 |
| carapace vs carapace | 6 | 0 | 0 | 6 | 100.0% | boom:2, rush:1, tech:3 | harass:1, tech:4, turtle:1 |
| carapace vs brine | 6 | 0 | 0 | 6 | 100.0% | tech:4, timing:1, turtle:1 | boom:3, harass:1, tech:1, turtle:1 |
| carapace vs convocation | 6 | 0 | 0 | 6 | 100.0% | harass:1, tech:3, turtle:2 | boom:3, harass:1, timing:2 |
| brine vs brine | 6 | 0 | 0 | 6 | 100.0% | boom:2, tech:1, timing:1, turtle:2 | boom:5, harass:1 |
| brine vs convocation | 6 | 0 | 0 | 6 | 100.0% | boom:3, harass:1, rush:1, turtle:1 | boom:2, harass:2, rush:1, timing:1 |
| convocation vs convocation | 6 | 0 | 0 | 6 | 100.0% | harass:4, timing:1, turtle:1 | harass:3, tech:2, turtle:1 |

## 11. Real-Browser Art, Audio, Performance & WebRTC Measurements `[MEASURED]`

- **Environment:** `Chrome/156.0.8078.114` · **Renderer:** `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)`
- **200-Unit Frame Pacing (T24):** `217` units, mean `16.66` ms (`60` fps), p50 `16.7` ms, p95 `16.7` ms, console errors = `0`, Seat DOM = `true`.
- **Sprite-Sheet Cache Benchmark (T46, `Chrome/156.0.8078.114` / `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)`):** cached mean = `4.53` ms (p50 `1.6` ms, p95 `12.5` ms) vs uncached mean = `7.75` ms (p50 `2.2` ms, p95 `49.9` ms).
- **Browser Skirmish (`hive` vs `carapace` normal):** winner = player `1` at tick `7606` (hash `1749098302`).
- **Real-Browser Convocation Skirmishes (normal):** playing as Convocation vs Hive → winner player `0` at tick `2918`; playing Hive vs Convocation → winner player `1` at tick `19615`.
- **1-Minute Real-Browser Skirmishes (All 5 Factions):** `hive` (tick `900`, units `13`, buildings `6`); `silk` (tick `900`, units `12`, buildings `5`); `carapace` (tick `900`, units `10`, buildings `5`); `brine` (tick `900`, units `13`, buildings `6`); `convocation` (tick `900`, units `16`, buildings `3`).
- **Captured Real-Browser Screenshots (`screenshots/`):** `skirmish_hive.png`, `skirmish_silk.png`, `skirmish_carapace.png`, `skirmish_brine.png`, `skirmish_convocation.png`, `convocation_colony_fruiting.png`, `roster.png`.
- **Two-Browser WebRTC (T39 / W1–W2 / F18):** compact offer = `284` chars, compact answer = `284` chars, status = SKIPPED (no network candidates in this environment).

