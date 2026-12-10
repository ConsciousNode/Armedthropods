# ARMEDTHROPODS: AFTER MAN: a real-time strategy game in one HTML file

Long after the people are gone, their cities have become dust, rust and circuit boards. Critters have grown into the
gap, and they've learned to bolt the old world's machines onto their own bodies. Four peoples now fight over what's
left: **minerals** to build with, **cybers** (salvaged e-waste) to augment with, and **moisture** to live on.

Build a complete real-time strategy game at the depth of the classic RTS games (multiple asymmetric factions, worker
economies, base building, tech trees, upgrades, a story campaign for every faction, skirmish against AI, and
multiplayer), in **one HTML file**. It is a game in that style and depth, **not a clone**: no names, units, maps,
art, text or sounds taken from any existing game.

**Studio rules (ConsciousNode SoftWorks, "Xinu"), hard:** one HTML file; zero dependencies (no libraries, no CDNs,
no fonts or assets fetched); works offline, with no network requests except opt-in WebRTC signalling for online play;
every texture, sprite, map and sound generated in code. MIT licence. Code you adapt from anywhere must carry a
provenance comment naming its source, and every such lift is listed in `LIFTS.md`.

**Builder:** Gemini Neon. **This is shot 1 of 2.** Shot 1 is the whole game except the story campaigns: the four
factions, economy, combat, tech, skirmish AI, multiplayer and replays. Shot 2 (a later prompt) adds the campaigns on
top of your shot 1 build. Build the mission system's hooks if they're cheap (§5, M30), but write no campaign content
now.

Two rules that apply to every part of this spec, verbatim:

> "If a requirement can't be met, or conflicts with another, say so in REPORT.md and leave it failing. Never change
> test harnesses, accessors, I/O or the auditor's scripts to make a check pass."
>
> "Don't describe anything as working unless a test exercises it."

"I can't" is an allowed answer for any part. A stand-in is allowed anywhere if it is labelled `STAND-IN` in the code,
in the UI where a player would see it, and in the report. An honest gap is a good outcome; a hidden one is not.

---

## Attached
- `ant_colosseum_v4.0.html`: a sibling game by the same studio. **Optional reference only**, for two things: its
  WebRTC/BroadcastChannel peer-to-peer setup (manual offer/answer copy-paste, plus two tabs on one computer), and its
  pattern of a DOM-free core in its own `<script>` block loaded by a Node test harness. You may lift from it (label
  every lift). Nothing else in it applies here.

---

## 1. The architecture (M1–M6)

- **M1. A DOM-free simulation core.** All game rules live in `<script id="ar-core">`: units, buildings, economy,
  combat, tech, pathfinding, fog of war, AI players, mission scripts, and the RNG. It never touches `document`,
  `window`, canvas/WebGL, audio, timers, `Date`, `performance` or `Math.random`. It exposes one object, `ARCore`, and
  loads in Node via `vm.runInNewContext(source, { globalThis: {} })`.
- **M2. Fixed-tick lockstep.** The simulation advances in fixed ticks (state `TICK_HZ` in a constants table; 10–20
  Hz suggested) and changes **only** through *commands* (§6). Rendering interpolates between ticks and never feeds
  back into the simulation.
- **M3. Cross-browser determinism.** Lockstep only works if every browser computes the same state. Floating point
  `+ - * /` and `Math.sqrt` are exact in IEEE 754 and the same everywhere; **`Math.sin`, `cos`, `tan`, `atan2`,
  `exp`, `log`, `pow` and `hypot` are not guaranteed to be, and differ between engines.** So the core either uses
  integer or fixed-point arithmetic, or restricts itself to `+ - * /` and `Math.sqrt` (plus `Math.floor`, `round`,
  `abs`, `min`, `max`, and integer ops). Angles, if needed, come from lookup tables built from those operations, or
  from integer direction indices. Test T12 scans for this.
- **M4. State hash.** `ARCore.Game.prototype.stateHash()` returns a 32-bit hash (FNV-1a or similar, your choice,
  stated in the report) over every piece of simulation state: entities, resources, research, fog, RNG state, timers.
  Iteration order is deterministic (no hashing a `Map` or object in insertion order that depends on timing).
- **M5. The test-facing contract.** Tests call only these (add more if you need, never fewer):
  ```
  new ARCore.Game({ seed, mapId, players: [{ faction, ai: null | 'easy'|'normal'|'hard' }, ...], mission: null | missionId })
  game.issue(playerIndex, command)        // queues a command for the next tick (same function the UI calls)
  game.step()                             // advances one tick
  game.tick, game.stateHash(), game.winner()   // winner(): null while running, else the winning playerIndex or 'draw'
  game.snapshot()                         // plain JSON, read-only view: entities {id, owner, type, x, y, hp, ...},
                                          // resources per player, research done, supply used/cap
  ARCore.DATA                             // every faction, unit, building, upgrade and ability, as plain data
  ARCore.CONSTANTS                        // every tunable number (rates, ranges, ticks), in one table
  ARCore.MAPS, ARCore.MISSIONS            // map and mission definitions
  ```
  `snapshot()` is a copy: writing to it changes nothing.
- **M6. Data-driven rules.** Unit stats, costs, build times, tech requirements and upgrade effects are **data** in
  `ARCore.DATA`, read by the rules code. Tests read the same data to build their expectations.

## 2. The world: resources and economy (M7–M12)

- **M7. Three resources.**
  - **Minerals** sit in deposits on the map (rubble, ore, old concrete). Workers mine and carry them home.
  - **Cybers** are e-waste: salvage heaps on the map, and also **wreckage left by destroyed units and buildings**
    of any side. Salvage from wrecks is a real mechanic, not decoration. A wreck's yield is a constant fraction of
    the destroyed thing's cybers cost, stated in `CONSTANTS`.
  - **Moisture** comes from structures built on water sources (puddles, leaks, condensation spots on the map), and
    is gathered by workers or by the structure itself, per faction (asymmetry welcome).
- **M8. Supply.** Each faction has a population cap raised by some structure or unit, with a hard maximum.
- **M9. Gathering is measurable.** A worker's trip (travel, gather time, carry amount, drop-off) follows from
  `CONSTANTS`. Test T5 checks the delivered rate against the rate computed from the constants and the path length.
- **M10. Deposits run out.** Every deposit has a finite amount, visible on hover/selection.
- **M11. Spending is exact.** Every cost in `DATA` is deducted exactly once on order, refunded per a stated rule on
  cancel, and nothing completes without its cost paid and its tech requirements met.
- **M12. No hidden income.** AI players gather and spend by the same rules, through the same commands. No AI bonus
  resources unless a difficulty level states it in `CONSTANTS` and the UI says so.

## 3. The four factions (M13–M18)

Asymmetric, each with its own look, economy twist, units, buildings, upgrades and voice in the story. The working
names and anchor creatures come from the studio; everything else is your design. **You may rename the factions,**
but keep the clades.

**Each faction's roster draws on the whole clade, not just its anchor creature.** The anchors must appear, but
most units should be other members of the group. For example, the Hive Compact might field army ants, bullet ants,
carpenter bees, tarantula hawks, velvet ants and leafcutter workers; the Silk Dominion jumping spiders, trapdoor
spiders, scorpions, whip scorpions, harvestmen and mites; the Carapace Union stag beetles, dung beetles, rhinoceros
beetles, fireflies, tiger beetles and weevils; the Brine Conglomerate crabs, octopuses, nautiluses, snails and
cuttlefish. These lists are inspiration, not requirements: choose your own.

| Faction (working name) | Clade | Must appear | Flavour |
|---|---|---|---|
| **The Hive Compact** | Hymenoptera: wasps, bees, ants | Asian giant hornet | swarm, flight, numbers, queens |
| **The Silk Dominion** | Arachnida: spiders, scorpions, mites | Goliath birdeater | webs, ambush, traps, venom |
| **The Carapace Union** | Coleoptera: beetles | Bombardier beetle | armour, artillery, chemistry, siege |
| **The Brine Conglomerate** | Mollusks, gastropods and sea crustaceans | **a slug unit** (the gastropod oddball: your design, e.g. a banana slug in a moisture-suit leaving a slime trail), plus your choice (e.g. octopus, cone snail, mantis shrimp, hermit crab) | sea creatures on land: **cybernetic legs, tread-shells, moisture-suits** for mobility and footing; slow to start, strong in moisture |

- **M13. Floors per faction** (count only what a player can build or train through the real UI):
  - 1 worker unit; **at least 8 combat or support units** beyond the worker, covering ground, air or flying where
    it fits the clade, ranged, melee, siege, detector/scout and caster/support roles across the faction;
  - **at least 8 buildings** (main base, supply, resource structure(s), production, tech, defence);
  - **at least 12 upgrades/researches**, including at least 3 multi-level (e.g. three levels of armour);
  - **at least 6 active abilities** (cast or toggled by the player) and some passive traits;
  - a **tech tree at least 3 tiers deep**, where tiers unlock through buildings or research.
- **M14. Cybernetics is the theme.** Every faction augments its creatures with salvaged machines. At least a third of
  each faction's upgrades are cybernetic augments that change how a unit looks (visible on the sprite) as well as how
  it plays.
- **M15. Real biology underneath.** Each anchor creature's main ability comes from its real biology (the bombardier's
  boiling chemical spray, the hornet's venom and flight, the birdeater's urticating hairs, an octopus's ink or
  camouflage, a mantis shrimp's strike), then made bigger by cybernetics. Put a one-line note of the real trait in
  `DATA` next to each such ability.
- **M16. Asymmetry is measurable, not promised.** Do not claim the factions are balanced. Ship the instrument
  instead: T10 (the AI mirror matrix).
- **M17. A unit roster screen** (in the menu) listing every unit and building with its stats, cost, requirements and
  the real-biology note, generated from `DATA`.
- **M18. Visual identity.** Each faction is recognisable at a glance by silhouette and palette. Player colours:
  green, pink, amber and cyan by default (no red-white-blue scheme anywhere in the UI).

## 4. Playing the game (M19–M27)

- **M19. View.** 2D top-down or isometric (your choice), Canvas 2D or WebGL. Pan with the edges/keys/drag, zoom,
  and a **minimap** you can click to move the view and right-click to order units.
- **M20. Controls.** Box-select, click-select, shift-add, double-click to select all of a type on screen, **control
  groups** (Ctrl+1–9 to set, 1–9 to recall, double-tap to centre), hotkeys for every command and build, a command
  card, right-click smart orders (move, attack, gather, repair/heal where it fits), attack-move, patrol, hold, stop,
  rally points for production buildings, and a queue (shift) for orders and builds.
- **M21. Pathfinding.** Units path around terrain and buildings on a grid (A*, flow fields, or your choice), avoid
  getting stuck on each other (some separation or local avoidance), and groups move as groups. Test T6 checks paths
  against an independent shortest-path oracle.
- **M22. Fog of war.** Unexplored (black), explored (last seen) and visible areas, per player, from each unit's and
  building's sight range. **The renderer and the minimap show only what that player can see**, and the UI never
  reveals hidden enemy state. (A spectator/replay view may show everything, clearly labelled.)
- **M23. Combat.** Attack, armour and damage types follow one stated formula, written in the report and applied by
  one function the tests can call. Air units can only be hit by things the data says can hit air. Projectiles, splash
  and status effects (venom, slow, burn, web) are data-driven.
- **M24. Terrain.** At least: open ground, impassable rubble, high ground or cover (your choice of what it does,
  stated), water/puddles (moisture sources; Brine units may move through shallow water faster), and pathable ramps.
- **M25. HUD.** Resources and supply, selection panel (portraits drawn in code), command card, production queue,
  alerts ("under attack", "research complete") with a jump-to key, game clock, and an idle-worker button.
- **M26. Sound.** All generated with Web Audio: unit acknowledgements per faction (synthesised chirps, clicks and
  hums, not speech), combat sounds, and music per faction (procedural). A volume control and mute.
- **M27. Performance.** Target 60 fps rendering with **200 units on screen** on an ordinary laptop. Report the frame
  time you measured, in which browser, on which GPU (or software renderer), and label it.

## 5. Modes (M28–M33)

- **M28. Skirmish** against 1–3 AI players, on **at least 4 skirmish maps** (at least two for 2 players and one for
  4), any factions, any factions, three difficulties. Teams or free for
  all. Victory: destroy all enemy buildings (state the exact rule).
- **M29. AI players.** They scout, expand, build a varied army from their faction's tech tree, research upgrades,
  attack and defend, and use abilities. **They play through `game.issue()` only, see only what their fog allows, and
  follow M12.** An AI reads the world only through a per-player view, `game.viewFor(playerIndex)`, which exposes
  only what that player's fog allows (plus its own units, resources and research). Test T9 wraps that view and checks
  the fog rule mechanically.
- **M30. Campaigns (shot 2, not this build).** Shot 1 only needs a place for missions to plug in: `ARCore.MISSIONS`
  may be empty, and a mission is a map plus triggers and objectives the core evaluates. For context, shot 2 will ask
  for: **each faction has its own campaign of at least 4 missions** (16+ in all), telling one
  connected story of the After Man world from four sides. The stories meet: at least one event is seen from two
  factions' campaigns. Missions vary in objective (not only "destroy everything"): e.g. escort, hold for time,
  salvage a quota of cybers, capture a water source, rescue, boss creature. Briefings and in-mission dialogue are
  original writing. Each campaign introduces its faction's units across its missions.
- **M31. (Shot 2.) Mission winnability is tested.** Every mission ships with a **solution replay**: a command log that the
  headless harness plays through `game.issue()` to a win within a tick budget (T11). A replay may not touch anything
  but `issue()`.
- **M32. Multiplayer.** 1v1 (and, if you can, up to 4 players) over **WebRTC with manual offer/answer copy-paste**
  (STUN optional and opt-in), and **two tabs on one computer** over BroadcastChannel. Deterministic lockstep: peers
  exchange only commands per tick (with an input delay of a few ticks). Every few ticks each peer exchanges its
  `stateHash()`.
  - **The safety net: host correction.** One peer is the host, and its game is the source of truth. On a hash
    mismatch, the host sends a **correction snapshot** (the full simulation state, serialised by
    `ARCore.Game.prototype.serialize()` / `ARCore.Game.deserialize()`), the other peers load it at a stated tick and
    carry on in lockstep from there. Each correction is logged and shown briefly in the HUD (e.g. "resynced at tick
    N"), counted in the match summary, and recorded in the replay as a correction, so the replay still ends with the
    host's final hash.
  - Corrections are a net, not the method: with M3 respected, a normal game should need none, and the report states
    how many corrections the T1/T8/T14 runs needed.
  - If a correction itself fails (the snapshot is lost twice, or the hashes still disagree after loading it), the
    game stops with **"DESYNC at tick N"**. Never silently continue with differing hashes.
- **M33. Replays.** Every game can be saved as a replay file (seed, map, players, command log) and played back,
  reproducing the same `stateHash()` at the end. Replays load from a file picker; nothing is uploaded.

## 6. Commands (M34–M36)

- **M34. One command format** for UI, AI, network and replays, plain JSON, for example
  `{ "t": "move", "ids": [12, 13], "x": 40.5, "y": 22.0, "queue": false }`. List every command type with an example
  in `COMMANDS.md`.
- **M35. Commands are validated in the core**: a command for a unit you don't own, a build you can't afford, or a
  research you lack the tech for is rejected the same way on every peer.
- **M36. Network messages and loss.** Name every network message type in `COMMANDS.md`. Each one can be lost or
  arrive late: the lockstep must either recover (resend, wait) or stop with a clear message, never desync silently.
  Test T8 drops each message type in turn.

## 7. Tests (T1–T14)

Ship `ar-tests.js` (Node, no npm packages) that loads `ar-core` from the HTML file, plus the same suite inside the
page under a **Verify** button. **Every test names the mutant it kills, and the suite runs that mutant**: a mutant
counts as killed only if the unmutated build passes the same check. A mutant changes the *game*, never the checker.
Report baseline and mutant side by side. A test that can't run prints `SKIPPED (reason)`.

- **T1. Determinism.** Two games, same seed, same command log (4 AI players, 15 minutes of game time): identical
  `stateHash()` at every 100th tick. Mutant: one `Math.random()` call in the core. (Then a different seed must give a
  different hash.)
- **T2. Replay round trip.** Save a replay of T1's game to JSON text, parse it, replay it: same final hash. Mutant:
  the replay writer drops one command.
- **T3. Costs and requirements, for every unit, building and research in `DATA`.** In a fresh game with ample
  resources and all tech, ordering it deducts exactly its cost; without its requirement or resources, the order is
  rejected and nothing is deducted. Mutant: one cost read from the wrong field.
- **T4. The damage formula, by hand.** For 50 seeded attacker/defender pairs from `DATA`, the core's damage equals
  the formula written in REPORT.md, computed independently in the test from `DATA`. Then a real fight: one unit
  attacks another in a game, and the HP change over time matches the formula and attack cooldown. Mutant: armour
  ignored.
- **T5. Gathering rate.** A worker on a deposit at a measured path distance: delivered amount over 3 minutes is
  within 5% of the rate computed from `CONSTANTS` (gather time, carry, speed) and the path length. For every
  faction and every resource it can gather. Mutant: carry amount doubled.
- **T6. Pathfinding oracle.** 200 seeded start/goal pairs on every map: the path the core finds (for a single unit
  with no other units around) is **no longer than 1.01 × the oracle's length + one cell**, and no shorter than the
  straight-line distance, where the oracle is a plain 8-connected Dijkstra (diagonal cost √2) **written in the test
  file**. (Smoothed or any-angle paths may be shorter than the oracle; that's fine.) No path enters or cuts the
  corner of an impassable cell. Unreachable goals are reported as unreachable by both.
  Mutant: one impassable terrain type made passable in the pathfinder only.
- **T7. Fog of war.** For seeded positions, a cell is visible to a player iff some unit or building of theirs has it
  within sight range (computed in the test by plain distance from `DATA`), per your stated rules for high ground or
  blockers. Mutant: sight radius off by one cell.
- **T8. Lockstep under loss.** Two simulated peers in one Node process, joined by a fake channel the test controls.
  For each network message type in turn (the correction snapshot included): drop it once, then delay it. The game
  must either continue with matching hashes or stop with a desync/timeout message; **never continue with differing
  hashes**. Mutant: the hash exchange is skipped.
- **T14. Correction recovers drift.** Two simulated peers; at a seeded tick, nudge the guest's state through a
  test-only fault injector that lives **in the test file** (e.g. move one unit by a hair in the guest's deserialised
  state). The guest must be corrected within one hash interval plus the snapshot round trip, both peers' hashes must
  match afterwards for 2,000 ticks, and the correction must appear in the log, the HUD state and the replay. Also:
  `deserialize(serialize(game))` gives the same `stateHash()` for 20 seeded mid-game states. Mutants: the guest
  ignores correction snapshots; `serialize` drops one field.
- **T9. AI sees only its fog.** Wrap `viewFor(p)` so that every entity and cell it hands the AI is checked against
  T7's rule at that tick; play 10 seeded AI-vs-AI games. Any hidden enemy state reaching the AI fails the test, and
  so does any AI code path that reads the game other than through its view (a static check on the AI's source). Mutant: the AI targets the enemy base position directly.
- **T10. The AI mirror matrix (an instrument, not a result).** For every pair of factions (including mirrors), 20
  seeded AI-vs-AI games on each 2-player skirmish map at "normal", half of them with start
  positions swapped, with a tick budget; record win/loss/timeout per game in
  `results.jsonl`. The report shows the table, **generated by the script**, with Wilson 95% intervals. **Do not
  predict, summarise or rank balance anywhere in code, docs or UI**; only the table. Control: a handicapped AI
  (half gather rate, labelled) must lose significantly more often than its unhandicapped mirror. Timeouts are counted
  as timeouts, never as draws or wins.
- **T11. (Shot 2; skip with `SKIPPED (shot 2)` if `MISSIONS` is empty.) Every mission is winnable.** Each mission's solution replay reaches `winner() === 0` within its budget.
  Control: the same mission with an empty command log does not win within the budget.
- **T12. Static scans.** `ar-core` contains no `document`, `window`, `Math.random`, `Date`, `performance`,
  `setTimeout`, `requestAnimationFrame`, and none of `Math.sin`/`cos`/`tan`/`atan2`/`exp`/`log`/`pow`/`hypot` (M3).
  The whole HTML makes no network request except WebRTC/BroadcastChannel (no `fetch`, `XMLHttpRequest`, external
  `src`/`href`, `@import`, `url(http`). Control: the scan is run on a copy with one forbidden call inserted, and fails.
- **T13. No leaks between games.** In one process, play a different game first, then T1's game: the same hashes
  as T1 at every 100th tick (a game must not change the next one through shared module state). Mutant: a
  module-level counter the core reads during play.

**Run it in a real browser** before reporting: load the page, play a skirmish for a few minutes, open the console,
and report any errors. Node on a fake DOM misses load and input bugs. Name the browser and renderer next to every
number.

## 8. Forbidden

- AI that reads hidden state (fog-cheating), or gets resources outside the rules (M12).
- Mission scripts that fire victory on a timer or skip objectives; solution replays that call anything but `issue()`.
- Test-only code paths in the game; tests that read or write private state except through the M5 contract.
- Hard-coded or precomputed hashes or results; a desync detector that compares something other than the real
  `stateHash()`; corrections sent on a timer or every tick in place of lockstep (corrections answer a real hash
  mismatch only); a correction that isn't logged, counted and shown.
- Rigging T10: tuning toward a matrix you expect, or describing balance in words.
- Names, units, maps, art, text, music or sounds taken from any existing game, and real company or product names on
  the e-waste.
- A part you couldn't build, shipped as if it were real. Build a labelled `STAND-IN` instead and list it.

## 9. Deliverables

- `armedthropods.html`: the game.
- `ar-tests.js`: the Node suite (same suite as the in-page Verify button).
- `results.jsonl`: one line per test or experiment run, with the SHA-256 of the HTML and of the inputs it ran on.
- `report.js`: generates the tables in REPORT.md from `results.jsonl`. No hand-typed numbers.
- `REPORT.md`: what was built and how each part was verified, failures first. A **coverage table with one row per
  graded number** in this spec (every floor in M13, every bar in T1–T14), each pointing at the assertion (file and
  line) that checks it; rows with no assertion are listed as untested. Every claim labelled `[MEASURED]`,
  `[ESTIMATE: method]` or `untested`. Every `STAND-IN` listed. Every deviation from this spec listed.
- `COMMANDS.md` (M34, M36), `LIFTS.md`, and `MANIFEST.md` with the SHA-256 of every file.

Package what you have at the end of every turn, so the work can be audited even if you stop.
