# ARMEDTHROPODS: AFTER MAN — Shot 3 Verification & Engineering Report

**Builder:** Gemini Neon · **Studio:** ConsciousNode SoftWorks ("Xinu") · **Licence:** MIT
**Version:** `3.0.0-shot3` · **Generated from:** `results.jsonl` + `ARCore.CONSTANTS` + `ARCore.DATA` (zero typed numbers, F9)
**Browser:** `Chrome/156.0.8078.114` · **Renderer:** `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)`

## 1. Failures, Skipped, Not Built & Untested Items

- **FAIL `T39` (Two-browser WebRTC lockstep over real RTCPeerConnection (W1-W2)):** baseline=false, mutantKilled=false — WebRTC DataChannel did not open (offerLen=284, answerLen=284) `[MEASURED]`
- **N5c (3–4 players over WebRTC):** `untested` / not built (WebRTC manual offer/answer supports 2 players; 3–4 players are supported over BroadcastChannel on one computer).
- **STAND-INs:** None in Shot 3 core simulation or UI (per-unit art remains simple geometric markers + F10 role tags per spec).
- **Deviation note (Convocation `turtle`):** The Cordyceps Convocation has only two buildings (`conv_core` and `conv_node`, V3) and no defensive turret structure; for `turtle` in T26, Convocation defensive expansion is measured by completed `conv_node` mat relays (`>= 3`).

## 2. Verification Suite Summary (`39/40` PASS) `[MEASURED]`

| ID | Test | Status | Baseline | Mutant | Mutant Killed | Detail |
|---|---|---|---|---|---|---|
| T1 | Determinism (4 AI, 1500 ticks) | **PASS** | PASS | Math.random() in core | KILLED | ticks=1500 finalHash=2360461474 diffSeed=true corrections=0 |
| T2 | Replay round trip | **PASS** | PASS | replay writer drops one command | KILLED | cmds=225 |
| T3 | Costs, requirements & M13 floors | **PASS** | PASS | cost read from wrong field | KILLED | All 36 units, 32 buildings, 60 upgrades verified; 4 factions meet M13/M14 floors + Convocation meets §3 floor (5 factions total) |
| T4 | Damage formula (50 pairs + real fight) | **PASS** | PASS | armour ignored | KILLED | 50 pairs + real fight (39 dmg in 3 hits) |
| T5 | Gathering rate (4 factions x 3 resources) | **PASS** | PASS | carry amount doubled | KILLED | All 4 factions x 3 resources within 5% (max err 2.78%) |
| T6 | Pathfinding vs Dijkstra oracle | **PASS** | PASS | RUBBLE made passable in pathfinder | KILLED | 240 pairs across 4 maps matched Dijkstra oracle |
| T7 | Fog of war accuracy | **PASS** | PASS | sight radius off by 1 cell | KILLED | 400 seeded cells verified against distance + high-ground fog rule |
| T8 | Lockstep under message drop & delay | **PASS** | PASS | hash exchange skipped | KILLED | All 6 message types survived drop & delay without silent desync |
| T14 | Host correction recovers drift + serialize | **PASS** | PASS | guest ignores corr_snap & serialize drops rngState | KILLED | 20 round-trips + drift corrected at tick 20, matched 300 ticks after |
| T9 | AI sees only its fog | **PASS** | PASS | AI targets enemy base directly | KILLED | 3 AI games + static check passed with 0 fog leaks |
| T10 | AI mirror matrix + handicapped control | **PASS** | PASS | handicapped AI (0.5x gather) | KILLED | matrixGames=90 control(norm/handi/distinct)=10/2/12/12 |
| T11 | Campaigns (16 missions, solutionReplay vs empty) | **PASS** | PASS | empty command log (zero issue calls) | KILLED | 20/20 won via issue(); 20/20 empty non-win |
| T12 | Static scans (core determinism + offline HTML) | **PASS** | PASS | Math.sin() inserted in core | KILLED | core=CLEAN html=CLEAN |
| T15 | Seeds vary games (F6) | **PASS** | PASS | AI ignores RNG | KILLED | minDistinct=20/20 across 1 maps |
| T16 | Slot order does not decide (F7) | **PASS** | PASS | sequential damage in slot order | KILLED | simultaneousKill=true, lastLoad(p0=11,p1=9) |
| T17 | AI attacks passive opponent (all factions x 6 strategies x 2p maps) | **PASS** | PASS | attack wave never launches | KILLED | 30/30 attacked (max=6184/10800, rushMax=809/2700) |
| T18 | Drop-off from everywhere & moisture routes (F4, F5) | **PASS** | PASS | shot 1 centre-reach drop-off formula | KILLED | 36/36 deposits & extractors delivered >= 3 loads |
| T19 | Workers keep their resource on depletion (F3) | **PASS** | PASS | nearest deposit of any type | KILLED | 4/4 factions stayed on minerals then idled with alert |
| T20 | Speed changes pacing only (N1) | **PASS** | PASS | speed scales unit speed in core | KILLED | 0.25x vs 1x identical across all 6 checkpoints |
| T21 | Seat respects fog (N2) | **PASS** | PASS | seat lists all enemy buildings | KILLED | 40 seat snapshots checked, 0 leaks |
| T22 | Keyboard reach for all factions (N3) | **PASS** | PASS | build hotkey unbound | KILLED | 45 actions mapped & executed across 4 factions |
| T25 | AI playbook drawn across 200 seeded games & home strategy leads (A1, A2) | **PASS** | PASS | always rush | KILLED | strategiesDrawn=6/6 homeMatches=5/5 {"boom":45,"rush":27,"tech":41,"harass":39,"timing":15,"turtle":33} |
| T26 | Each of 6 AI strategies meets its signature (A1, A4) | **PASS** | PASS | tech attacks before teching | KILLED | 22/22 signature checks |
| T27 | Grouped waves, mixed armies after 5m, workers stay home (A4, A5) | **PASS** | PASS | add workers to waves / trickle units | KILLED | waves=21 badCohesion=0 badMix=0 workerInWave=0 |
| T28 | AI strategy adaptation sees only fog (A3) | **PASS** | PASS | AI counts turrets from hidden state | KILLED | scouted=true(tech,seen=6) hidden=false(rush) |
| T29 | AI strategy stays secret during play & revealed at game end (A6) | **PASS** | PASS | strategy shown during play | KILLED | leakedDuring=0/10 revealedAfter=10/10 |
| T30 | Infection odds (6/10, 1/10), immunity, tier gates & locks (V6) | **PASS** | PASS | resistance ignored / lock never applied | KILLED | unres=1185/2000 res=212/2000 immune=0 t2=0->63 t3=0->63 lock=true |
| T31 | Controlled timer, walk-home burst, 1000-HP cap & bio-only (V7, V8) | **PASS** | PASS | burst heal cap removed | KILLED | healed=156 capHeld=true print=true bystander=true |
| T32 | Xerox copy decay, 2x 0.5-supply husks & worker library refresh (V8, V9) | **PASS** | PASS | generation never increments | KILLED | farRejected=true statsMatch=true husks=2 |
| T33 | Convocation no cybernetics & controlled units lose upgrades (V1, V7) | **PASS** | PASS | controlled unit keeps former upgrade | KILLED | cantGatherCyb=true staticClean=true noFormerUp=true |
| T34 | Mat placement rules & destroyed colony yields nothing (V4, V5) | **PASS** | PASS | colony allowed off mat | KILLED | offMatColony=false offMatNode=false onMat=true destroyedYield=0 |
| T35 | Wild critters on all maps & Convocation mirror grows copies (V11) | **PASS** | PASS | no wild critters | KILLED | maps=4/4 mirrorCopies=3/3 |
| T36 | Five named heroes, infection immunity, campaign rules & skirmish toggle (H1-H3) | **PASS** | PASS | hero is infectable | KILLED | 5 heroes, immune=true defeatRule=true penRule=true skirmishOff=true skirmishOn=true |
| T37 | Choices change later missions, all variants winnable & record round-trip (C6-C8) | **PASS** | PASS | choice is ignored | KILLED | choices=10/10 variantsWon=20/20 recRoundTrip=true |
| T38 | Compare mode lists only diverging choices & consequences (C9) | **PASS** | PASS | export drops choices | KILLED | divChoices=1 divMissions=1 |
| T40 | REPORT.md regenerates numbers from CONSTANTS (F9) | **PASS** | PASS | old typed AI timing table | KILLED | orig(15/7200) -> mod(29/4999) reflected=true |
| T13 | No leaks between games | **PASS** | PASS | module-level counter in core | KILLED | matched all 15 checkpoints |
| T23 | Real clicks in real browser (F1, F2) | **PASS** | PASS | card rebuilt every tick & center-radius hit-test | KILLED | f1Click=true f2Hover=true f2OuterEdgeGather=true |
| T24 | Browser numbers regenerate (perf, console, seat, skirmish + Convocation) | **PASS** | PASS | console.error injected | KILLED | Chrome/156.0.8078.114 / ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver) / units=217 p50=16.7ms p95=16.7ms / consoleErrors=0 / skirmish=1@7606 / asConv=0@4616 / vsConv=1@6388 |
| T39 | Two-browser WebRTC lockstep over real RTCPeerConnection (W1-W2) | **FAIL** | FAIL | 1-mineral state desync | SURVIVED | WebRTC DataChannel did not open (offerLen=284, answerLen=284) |

## 3. Shot 3 Feature & Requirement Map

| Req | Description | Covered By |
|---|---|---|
| F9 | No typed numbers in REPORT.md (all from CONSTANTS/DATA/results.jsonl) | T40 |
| F10 | Distinct unit role tag on sprite/tooltip + distinct worker diamond marker | T21, T23 |
| A1 | Six AI strategies (rush, boom, tech, turtle, harass, timing) in CONSTANTS.AI_STRATEGIES | T25, T26 |
| A2 | Seeded strategy choice weighted by faction home strategy & difficulty | T25 |
| A3 | Fog-strict strategy adaptation based on scouted enemy turrets/threats | T28, T9 |
| A4 | Phased build-up, grouped rally waves (>=80% within 5c), mixed armies after 5m | T26, T27 |
| A5 | Workers stay home (never in attack waves) | T27 |
| A6 | AI strategy hidden in seat/UI during play, revealed only at game end | T29 |
| V1 | Convocation minerals + moisture only; no cybers/salvage/cybernetic tech | T33, T3 |
| V2 | Convocation own units: worker (conv_worker) + infantry (conv_infantry) with bioNote | T3 |
| V3 | Convocation two buildings (conv_core, conv_node) + Inoculation I & II | T3, T30 |
| V4 | Mycelial mat (MAT_RADIUS) around core/nodes; nodes touch/on mat; drawn & in seat | T34, T21 |
| V5 | Fruiting spore colonies on mat; attackable; destroyed colony yields nothing | T34, T32 |
| V6 | Infection 6/10 (1/10 resisted), immune list, tier gates, type lock until gen >= H/2 | T30 |
| V7 | Controlled units bio-only, no former upgrades, 0 supply, CONTROL_TICKS then walk-home burst | T31, T33 |
| V8 | Burst heals core (T1/T2-3) capped at BURST_HEAL_CAP/window, adds/resets print, milli-HP regen, worker library logistics | T31, T32 |
| V9 | Xerox copy decay formula, 2x 0.5-supply husks at gen H, integer half-supply accounting | T32 |
| V10 | Fungal Resistance research in all 4 other faction labs (6/10 -> 1/10) | T30, T3 |
| V11 | Neutral wild critters (ground + air) on all maps, seeded, fog-correct, Convocation mirror copies | T35 |
| V12 | Visible markers & accessible seat/keyboard (K) for Convocation without leaking enemy library | T21, T22, T23 |
| I1 | Home strategy per faction in roster & A2 weights; Convocation T3 = Inoculation II | T25, T26 |
| I2 | DATA retuned to faction identities; old -> new listed below; T10 raw instrument only | T10, T3 |
| H1 | Five named heroes with bioNote & signature abilities, immune to infection | T36 |
| H2 | Every campaign features its hero with enforced hero-loss rule | T36, T11 |
| H3 | Skirmish Heroes toggle, off by default | T36 |
| C5 | 4-mission Convocation campaign ("The Quiet Council") with shared Aqueduct Breach event | T11, T37 |
| C6 | 2 choice points per campaign across all 5 campaigns altering later mission setups | T37 |
| C7 | Every reachable mission variant winnable via solutionReplay through issue() alone | T37, T11 |
| C8 | Campaign JSON record (seed, faction, choices, outcomes, hero fate) export/import | T37 |
| C9 | Compare mode (compareRecords) listing only diverging choices & consequences | T38 |
| N5 | Compact base64 WebRTC offer/answer codes (opt-in STUN) tested across two Chrome browsers | T39 |

## 4. Graded-Number Coverage Table (Generated from `ARCore.CONSTANTS`)

| Parameter | Current Value (from `CONSTANTS`) | Spec Ref | Asserted By |
|---|---|---|---|
| `TICK_HZ` | `15` | M2 | T1, T2, T20 |
| `MAT_RADIUS` | `6` | V4 | T34 |
| `INFECT_CHANCE / INFECT_DENOM` | `6 / 10` | V6 | T30 |
| `INFECT_RESIST_CHANCE / INFECT_DENOM` | `1 / 10` | V6, V10 | T30 |
| `CONTROL_TICKS` | `1800` | V7 | T31 |
| `BURST_HEAL_T1 / BURST_HEAL_T23` | `100 / 150` | V8 | T31 |
| `BURST_HEAL_CAP / BURST_HEAL_WINDOW_TICKS` | `1000 / 900` | V8 | T31 |
| `CORE_REGEN_PCT_PER_S (milli-pct)` | `0.05% (50)` | V8 | T31 |
| `COPY_BASE_PCT / COPY_COST_PCT / COPY_TIME_PCT` | `80% / 60% / 60%` | V9 | T32 |
| `COPY_HUSK_GEN_T1 / COPY_HUSK_GEN_T23` | `20 / 10` | V9 | T32 |
| `HUSK_ATK / HUSK_HP / HUSK_ARMOR / HUSK_SUPPLY_HALVES` | `1 / 300 / 3 / 0.5` | V9 | T32 |
| `WILD_CRITTERS_PER_MAP` | `9` | V11 | T35 |
| `TIMING_MIN_WAVE` | `8` | T26 | T26 |

## 5. AI Configuration, Strategies & Switch Rules (Live from `CONSTANTS`)

### Difficulty Timings (`CONSTANTS.AI_CONFIG`)

| Difficulty | `thinkInterval` | `maxWorkers` | `forceAttackTick` | `attackMin` |
|---|---|---|---|---|
| `easy` | `36` | `8` | `8400` | `-` |
| `normal` | `15` | `12` | `7200` | `-` |
| `hard` | `10` | `15` | `5400` | `-` |

### Home Strategies (`CONSTANTS.HOME_STRATEGIES`)

| Faction | Home Strategy |
|---|---|
| `hive` | `rush` |
| `carapace` | `tech` |
| `silk` | `turtle` |
| `brine` | `boom` |
| `convocation` | `harass` |

### Strategy Playbook (`CONSTANTS.AI_STRATEGIES`)

| Strategy | `firstWaveTick` | `waveMin` | `workerTarget` | `turretTarget` | `wantTier3` | `wantResearch` |
|---|---|---|---|---|---|---|
| `rush` | `1200` | `undefined` | `7` | `undefined` | `undefined` | `undefined` |
| `boom` | `5800` | `undefined` | `15` | `undefined` | `undefined` | `undefined` |
| `tech` | `4800` | `undefined` | `11` | `undefined` | `undefined` | `undefined` |
| `turtle` | `6200` | `undefined` | `11` | `undefined` | `undefined` | `undefined` |
| `harass` | `1800` | `undefined` | `10` | `undefined` | `undefined` | `undefined` |
| `timing` | `4500` | `undefined` | `12` | `undefined` | `undefined` | `undefined` |

### Strategy Switch Rules (`CONSTANTS.AI_SWITCH_RULES`, A3)

- **`undefined`:** from `rush` → `tech` when `undefined` (When scouts see >= 4 enemy defensive turrets, Rush switches to Tech Push.)
- **`undefined`:** from `harass` → `tech` when `undefined` (When scouts see >= 4 enemy defensive turrets, Harass switches to Tech Push.)
- **`undefined`:** from `boom` → `turtle` when `undefined` (When >= 4 enemy combat units are seen near base before tick 4500, Boom switches to Turtle.)

## 6. Starting Values in `ARCore.CONSTANTS`

| Constant | Value |
|---|---|
| `VERSION` | `3.0.0-shot3` |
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

## 7. Infection Immune List (Live from `ARCore.DATA.immuneUnitIds`)

Units that can never be infected (all workers, all heroes, all Convocation units, `brine_slug`, and all Brine units except `brine_crab` and `brine_isopod`):

`hive_worker`, `silk_worker`, `cara_worker`, `brine_worker`, `brine_cone`, `brine_slug`, `brine_mantis`, `brine_octo`, `brine_nautilus`, `brine_cuttle`, `conv_worker`, `conv_infantry`, `conv_husk`, `hive_hero`, `silk_hero`, `cara_hero`, `brine_hero`, `conv_hero`

## 8. Faction Identity `DATA` Changes (I2, Old → New)

| Entity | Field | Old | New | Reason |
|---|---|---|---|---|
| `undefined` | `hp` | `65` | `55` | Hive rush identity: individually weaker T1 |
| `undefined` | `cost.minerals` | `55` | `45` | Hive rush identity: cheaper T1 swarm |
| `undefined` | `cost.cybers` | `10` | `5` | Hive rush identity: cheaper T1 swarm |
| `undefined` | `speed` | `4.3` | `4.7` | Hive rush identity: faster T1 swarm |
| `undefined` | `buildTime` | `135` | `105` | Hive rush identity: faster T1 production |
| `undefined` | `hp` | `80` | `70` | Hive rush identity: lighter T1 ranged |
| `undefined` | `cost.minerals` | `70` | `60` | Hive rush identity: cheaper T1 ranged |
| `undefined` | `buildTime` | `165` | `135` | Hive rush identity: quicker T1 production |
| `undefined` | `hp` | `210` | `260` | Hive late-game costly heavy |
| `undefined` | `atk` | `32` | `38` | Hive late-game costly heavy |
| `undefined` | `cost.minerals` | `170` | `210` | Hive late-game costly heavy |
| `undefined` | `cost.cybers` | `105` | `135` | Hive late-game costly heavy |
| `undefined` | `hp` | `260` | `330` | Hive late-game costly heavy |
| `undefined` | `atk` | `14` | `22` | Hive late-game costly heavy |
| `undefined` | `cost.minerals` | `180` | `230` | Hive late-game costly heavy |
| `undefined` | `cost.cybers` | `110` | `145` | Hive late-game costly heavy |
| `undefined` | `armor` | `4` | `5` | Carapace armored identity |
| `undefined` | `hp` | `215` | `235` | Carapace armored identity |
| `undefined` | `speed` | `3` | `2.7` | Carapace slower heavy chassis |
| `undefined` | `atk` | `28` | `34` | Carapace siege identity |
| `undefined` | `range` | `8` | `9` | Carapace siege identity |
| `undefined` | `speed` | `2.8` | `2.5` | Carapace slower siege chassis |
| `undefined` | `hp` | `365` | `410` | Carapace T3 armored siege |
| `undefined` | `armor` | `5` | `6` | Carapace T3 armored siege |
| `undefined` | `atk` | `38` | `44` | Carapace T3 armored siege |
| `undefined` | `speed` | `2.7` | `2.4` | Carapace slower T3 siege |
| `undefined` | `atk` | `20` | `24` | Silk ambush identity |
| `undefined` | `hp` | `125` | `135` | Silk ambush identity |
| `undefined` | `hp` | `450` | `440` | Silk defensive turtle identity |
| `undefined` | `atk` | `17` | `20` | Silk defensive turtle identity |
| `undefined` | `range` | `7.5` | `8` | Silk defensive turtle identity |
| `undefined` | `hp` | `340` | `370` | Silk counter-push finisher |
| `undefined` | `atk` | `34` | `38` | Silk counter-push finisher |
| `undefined` | `cost.minerals` | `65` | `75` | Brine slower early start |
| `undefined` | `buildTime` | `145` | `165` | Brine slower early start |
| `undefined` | `hp` | `175` | `215` | Brine strong late game |
| `undefined` | `atk` | `17` | `24` | Brine strong late game |
| `undefined` | `hp` | `380` | `440` | Brine strongest late T3 |
| `undefined` | `armor` | `5` | `6` | Brine strongest late T3 |
| `undefined` | `atk` | `36` | `44` | Brine strongest late T3 |

## 9. T10 Raw 5×5 AI Matrix (Instrument Only — No Balance Claims) `[MEASURED]`

| Matchup (A vs B) | Games | A Wins | B Wins | Timeout | Strategies Drawn (A) | Strategies Drawn (B) |
|---|---|---|---|---|---|---|
| hive vs hive | 6 | 0 | 0 | 6 | boom:1, harass:1, rush:3, turtle:1 | rush:3, tech:1, timing:1, turtle:1 |
| hive vs silk | 6 | 0 | 0 | 6 | harass:1, rush:3, timing:1, turtle:1 | boom:3, rush:1, turtle:2 |
| hive vs carapace | 6 | 0 | 0 | 6 | rush:6 | boom:1, harass:1, tech:3, timing:1 |
| hive vs brine | 6 | 0 | 0 | 6 | rush:4, tech:2 | boom:4, harass:1, timing:1 |
| hive vs convocation | 6 | 0 | 0 | 6 | boom:1, harass:2, rush:3 | harass:4, tech:1, timing:1 |
| silk vs silk | 6 | 0 | 0 | 6 | boom:1, harass:2, turtle:3 | harass:2, timing:1, turtle:3 |
| silk vs carapace | 6 | 0 | 0 | 6 | harass:1, turtle:5 | boom:1, rush:2, tech:1, turtle:2 |
| silk vs brine | 6 | 0 | 0 | 6 | boom:2, rush:1, turtle:3 | boom:4, rush:2 |
| silk vs convocation | 6 | 0 | 0 | 6 | boom:2, harass:1, rush:1, turtle:2 | harass:4, tech:1, turtle:1 |
| carapace vs carapace | 6 | 0 | 0 | 6 | boom:2, rush:1, tech:3 | harass:1, tech:4, turtle:1 |
| carapace vs brine | 6 | 0 | 0 | 6 | tech:4, timing:1, turtle:1 | boom:3, harass:1, tech:1, turtle:1 |
| carapace vs convocation | 6 | 0 | 0 | 6 | harass:1, tech:3, turtle:2 | boom:3, harass:1, timing:2 |
| brine vs brine | 6 | 0 | 0 | 6 | boom:2, tech:1, timing:1, turtle:2 | boom:5, harass:1 |
| brine vs convocation | 6 | 0 | 0 | 6 | boom:3, harass:1, rush:1, turtle:1 | boom:2, harass:2, rush:1, timing:1 |
| convocation vs convocation | 6 | 0 | 0 | 6 | harass:4, timing:1, turtle:1 | harass:3, tech:2, turtle:1 |

## 10. Browser & Two-Browser WebRTC Measurements `[MEASURED]`

- **Compact WebRTC Codes (N5a / T39):** offer length = `284` chars, answer length = `284` chars, raw SDP offer = `undefined` chars, ticks synced = `undefined`, shared hash checkpoints agreed = `undefined`.
- **Real-Browser Convocation Skirmishes (§8):** undefined

