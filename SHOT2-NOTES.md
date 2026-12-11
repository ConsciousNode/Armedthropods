# Shot 2 notes (collecting before the spec is written)

Running list of what shot 2 should fix or add, from the shot 1 audit and from playing it.

## From the audit (AUDIT.md)
- The seed must change what happens (AI choices and timing, tie-breaks), with a test that different seeds play
  different games; T10 counts distinct games.
- Check for slot-0 bias (every finished mirror match went to slot 0).
- AI that finishes games: most AI-vs-AI games timed out at 4,200 ticks.
- 3-4 player lockstep (shot 1 is 1v1 only).
- Ship whatever produces the browser numbers, so the report regenerates.
- Per-unit silhouettes are declared but never drawn (art pass, maybe later).

## From playing it
- **Harvesting isn't intuitive** (Kham, 2026-12-10). What the code does today, as likely causes:
  - workers start idle; nothing tells you to send them;
  - a right-click only counts as "gather" within 1.5 cells of the deposit's centre, and the deposits are small
    icons; a near miss silently becomes a plain move, and the workers just walk there and stand;
  - no hover highlight or cursor change over a deposit (only a text tip at the bottom), and no feedback when an
    order falls through or is rejected;
  - moisture has two routes: workers can gather a water source directly, and also from the faction's extractor
    building, which for two factions works passively. Nothing in the game explains which to do;
  - **Confirmed by play:** right-clicking the deposit made the workers walk up and stand there (the near-miss
    case). Trying patrol on it didn't gather either. Patrol itself works great.
  - a worker whose deposit runs out picks the nearest deposit of any kind, so it can switch resources silently.

- **What shot 2 should require for gathering:** right-click anywhere on a deposit's drawn footprint (hit-test the
  sprite, not a radius from the centre); a highlight and gather cursor on hover with workers selected; a visible
  ack (flash on the deposit, worker voice) and a message when an order falls through; new workers rally to
  minerals by default; one clear moisture rule per faction, shown in the tooltip; workers stay on their resource
  type when a deposit runs out. A test drives real clicks on the deposit's edge and checks the order is gather.

- **Fixed in v1.0.1, keep fixed:** corner drop-off (and moisture extractors), hotkeys, greyed-button reasons. Shot 2
  should test them: workers deliver from every deposit around every start; every card key is unique and works.
- **T10 control now times out** on v1.0.1: the AI needs to be able to finish games inside the budget.
- **Command-card buttons can't be clicked while the game runs** (Kham, play on the laptop). Cause: `updateHUD()`
  runs after every game tick (15 times a second) and rebuilds the card with `cmdGrid.innerHTML = ''`, so the button
  under the mouse is replaced between mouse-down and mouse-up and the click never lands. Works when paused, and the
  v1.0.1 hotkeys work. Shot 2: rebuild the card only when the selection or what it offers changes, update costs and
  greyed state in place, and test with a real mouse click on a running game (my X5 harness can drive it).
- **Playtest, v1.0.1 with hotkeys (Kham, 2026-12-10):** building everything he tried, control groups, rally, move
  and unit behaviour all worked. **The enemy AI never attacked** during a long game. Matches the AI-vs-AI timeouts:
  shot 2's AI must reach and attack an enemy base within a stated time, tested against a passive human player.
- **Idea (Kham): Kham vs Kehai.** Two tabs on Kham's computer over BroadcastChannel; Kham plays one, Kehai drives the
  other through the browser tools, issuing commands with `queueLocalCommand` and reading only `viewFor(her player)`
  (no peeking past fog). Kehai's moves cost a tool round trip each (seconds), so shot 2 should add a game-speed
  setting both peers agree on (e.g. 0.25x-1x) and a "seat" panel that shows a player's own view as text.
  **The seat is an accessibility feature** (Kham, 2026-12-10): built for screen readers (real text, an ARIA live
  region for alerts like "under attack", every command reachable from the keyboard), so blind and low-vision players
  can play, and so can AI players: AI accessibility is accessibility too (Kham). One honest view, for everyone.

## Shot 2 playtest (Kham, 2026-12-10)
- The computer attacked. Building felt intuitive. He built a dew collector because the game told him he needed one
  (the greyed-button reasons doing their job).
- **AI strategies: keep the rush, add the rest** (Kham, 2026-12-10: "a rush is a totally valid strategy... fold it
  into a library of possible tactics"). A strategy library the AI picks from by seed, faction and difficulty, and
  switches between on what its scouts see: e.g. *rush* (today's AI), *boom* (economy first, big late army), *tech*
  (tier 3 and upgrades before attacking), *turtle* (towers, then a counter-push), *harass* (small fast raids on
  workers), *timing push* (one big wave at a planned moment). Tests: across seeds every strategy shows up; each one's
  signature is measurable (rush attacks before 1 min; tech reaches tier 3 before its first wave; boom out-workers the
  others); the seat names the AI's strategy only after the game, never during. Old note follows:
- **AI tuning for the next shot** (Kham): the AI rushes. It trickles each new tier-1 unit at you one at a time from
  ~44 s and never techs (one tier-2 building, 0-1 research by the time it wins at ~2 min vs a passive player). Next
  shot: build-up phases (economy, then tech to tier 2-3 and research, then waves), waves that gather before moving,
  a mixed army, and a test that the AI reaches tier 3 and researches before its second wave at `normal`.
- Per-unit sprites (art shot) would have shown these were ants and jumping spiders, not workers.
- `report.js` must print the AI constants from `CONSTANTS`, not typed text.

## Faction identities (Kham, 2026-12-10)
- **One faction specializes in the rush** (Kham: like the swarm/undead factions in classic RTS), **with heavy,
  expensive late-tech units** so it stays balanced late. Natural fit: **the Hive Compact** (swarm, numbers, queens):
  cheap fast tier-1 units and quick production, individually weak; late game a few costly heavies (e.g. a Hornet
  Matriarch, a siege-class bullet ant or tarantula hawk) so it isn't only a rush.
- Possible identities for the rest, to give each a home strategy: **Carapace** slow, armoured, siege and tech;
  **Silk** ambush, traps, defence into counter-push; **Brine** slow start, economy boom, strongest late.
- The AI strategy library leans toward each faction's home strategy but can play any (so a Hive tech game happens
  sometimes). The T10 matrix is the instrument for whether this lands, never a balance claim.

## Hero units and choice-driven campaigns (Kham, 2026-12-10)
- **Hero units** (Kham loves the mechanic): one named hero per faction in campaigns (maybe skirmish too), with a
  signature ability; losing it can fail a mission or cost something carried forward.
- **Choices that matter** (from Kham's favourite part of The Old Republic): mission branches where the harder/meaner
  or kinder option changes the next mission's map, allies or starting forces, with surprising results, not just a
  morality meter. Solo-first: no campaign step may require another player.
- **Campaign compare mode** (Kham, 2026-12-10, from playing SWTOR across from his brother): two players play the
  same campaign seed separately, then load each other's campaign record to see where their branches diverged
  (who lived, which missions they got, what it cost). Opt-in, offline (export/import a small record), never co-op.

## Serverless multiplayer across machines (Kham, 2026-12-10)
- Idea: WebRTC data channel with copy-paste signalling ("long code" exchange: host copies an offer code, guest pastes
  it and copies back an answer code). No game server; lockstep only sends commands, so bandwidth is tiny.
- Same LAN: works fully offline (no STUN needed). Across the internet: needs a STUN server to find public addresses
  (free public ones exist, but it's a third party and breaks "offline"), and some home routers (symmetric NAT) also
  need a TURN relay. So: LAN mode in core, internet mode opt-in and labelled as contacting a STUN server.
- Codes are ~1-3 KB of SDP; compress (e.g. strip to essentials + base64) to keep them pasteable.
- Test: two headless browsers on one machine connect via pasted codes, play N ticks, hashes match (like X4).

## Fifth faction: the Cordyceps Convocation (Kham, 2026-12-10)
Kham's idea, as he gave it:
- A faction that is **exclusively mind control**. No cybernetics at all; only water and minerals.
- Only basic units of its own: a **worker** and a **simple infantry** (average damage, high armour).
- Everything else comes from **controlling other factions' units with spores**.
- It can't build cyber anything, but it can grow **mycelial copies** of fighting units it has controlled (not workers).
- No production buildings: workers drop **spore colonies** (e.g. "x spore colony") and the unit **fruits** out later,
  a bit like Zerg larvae, except the colony is the unit-to-be. Its only buildings are the base and its supply
  mechanic (its pylons / supply depots / farms).
- **Base upgrades unlock inoculation of advanced (higher-tier) enemy units.**

Open design questions (for Kham, not decided):
- How it bootstraps early, and how a Convocation mirror match works if there's nothing to infect. One option:
  neutral wild critters on the map that can be infected.
- Whether infecting a unit type permanently "learns" it for mycelial copies (a spore library), and whether fungal
  copies differ from the originals (no cyber parts).
- What its supply building is (e.g. mycelial mat nodes) and whether colonies must sit on the mat.
- Counterplay so being mind-controlled feels fair: infection that is slow and visible, a cleanse or antifungal
  research for the other factions, and maybe a faction that resists it (Carapace armour?).
- A death mechanic from the real fungus: infected units that die burst and spread spores.

### Convocation, round 2 (Kham's answers, 2026-12-10)
- **Wild critters** on the map: yes. (A nod to the old trick of mind-controlling a flyer and letting it roam as a spy.)
- Its own worker and spore-spawned basic fighter are always available; anything beyond that has to be caught.
- **Fungal resistance** is a researchable trait for other factions. Some units are immune by default: workers, certain
  special units, "the slug", maybe most of the Brine Conglomerate (no known marine cordyceps). Infection is a chance,
  never guaranteed: 6 in 10 without resistance, 1 in 10 with it.
- **Control is permanent but timed out:** after a while the controlled unit leaves player control, walks home to the
  fungal base and releases a spore cloud. That heals the base by a set % and the unit is lost, but its **spore print**
  stays in the spore library.
- **Library logistics:** workers must return to the home base or a **mycelial node** (the supply structure, which
  spreads a mycelial network between itself and the home base by radius or area fill) to update the available library.
- Controlled units and copies get **biological weapons and abilities only** (claws, bites, base movement speed); no cyber.
- **Mycelial copies** are weaker but cheaper and faster to grow, and **degrade copy after copy (the "xerox effect")**
  unless a fresh print is gathered, down to **chitinous husks** that do almost no damage but soak a lot.

Kehai's notes for the spec (not decided):
- Pin down what the copy generation counts: e.g. each print carries a generation number, each copy grown from it
  adds one, and a fresh print of the same type resets it.
- Cap the base heal from returning units (per minute, or diminishing), so mass conversion can't make the base unkillable.
- Possible alternative to a single 6/10 roll: a visible spore load built up by repeated exposure (resistance slows it,
  a cleanse resets it). Kham's call; either is deterministic with the seeded RNG.
- Raiding target for opponents: workers carrying fresh prints home.

### Convocation, round 3 (Kham's decisions, 2026-12-10). Starting values, all to be tuned from play
- **Copy generations:** each print has a counter; each copy grown from it adds +1 and each +1 degrades the copy.
  Husk at generation 20 for basic units, 10 for advanced. A fresh print resets it.
- **Base healing:** no % heals. The base regenerates 0.05%/s on its own. A returning unit's burst heals 100 HP (basic)
  or 150 HP (advanced), capped at 1000 HP per minute.
- **Healing spores affect Convocation units only:** a burst never infects or affects attackers standing in it.
- **Infection stays a chance roll** (6/10, or 1/10 with resistance). Kham: the late-game strength of a well-built
  cyber army against the Convocation balances the feeling of unfairness.
- **Chitinous husks** cost 0.5 supply each and fruit two at a time from one fruiting body.
- All numbers above go in CONSTANTS, labelled as starting values; tuning comes from the T10 matrix and play, never
  from claims in the report.

### Convocation, round 4 (Kham, 2026-12-10, before shot 3 was sent)
- Infection is not on a killing blow: only Convocation workers and basic infantry can infect, so an elite takes
  planning. One catch per type at a time: a type can't be infected again until its print is at least 50% degraded.
- Immune Brine set (all but the Fiddler Walker and Giant Isopod): agreed. Controlled units use no supply: agreed.
  Convocation home strategy harass ("hunt and convert"): agreed.
- Control lasts 120 s; husks have 300 HP. Other starting values as proposed.

## For the next shot, from AUDIT 3 (2026-12-10)
- **Bug:** a rejected `place_colony` (no money, no supply, bad cell) still increments the print's generation, can lift
  the type lock and updates the worker's library. Commit those only after every check passes. Test: a broke
  Convocation spams the order; the generation must not move.
- **Convocation turtle and timing** hit the enemy early (4 of 6 games, first hits at ticks 1,118-1,817): its hunting
  parties reach the enemy base and fight. Keep hunts away from the enemy base under those strategies, or count them as
  waves; measure signatures from outside the AI, not from `waveLog`.
- **report.js** prints `undefined` 51 times (wrong field names: `entity` → `id`, `waveMin` → `minWaveSize`, and so on;
  switch-rule ids and conditions; every WebRTC number). Make T40 cover every table, not just AI timings.
- **T10's 4,200-tick budget** ends 574 of 600 games as timeouts; AI-vs-AI games end at a median 7.6 min given 30.
  Raise the budget so the matrix measures something.
- **T26** to the spec: 10 seeds on each 2-player map. Label fast-mode results as fast in REPORT.md.

## Shot 4 (2026-12-10): all AUDIT 3 fixes landed and verified (AUDIT 4). Mechanics are in good shape for the art
and audio pass whenever Kham wants it.
