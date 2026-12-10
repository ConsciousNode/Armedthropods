# ARMEDTHROPODS: AFTER MAN, shot 3: the Cordyceps Convocation, an AI with a playbook, heroes and choices

Shot 2 is good. Kham played it: the AI attacked, building felt intuitive, and he built a dew collector because the
game told him he needed one. Every one of your 24 tests reproduced, and the audit found nothing to fix. This shot
builds on **your own shot 2 game, as you delivered it** (attached as `armedthropods_shot2.html`). Keep everything
that works. The shot 1 and shot 2 specs are still in force except where this one changes them.

**Studio rules, unchanged:** one HTML file; zero dependencies; offline (BroadcastChannel and WebRTC only for play;
the STUN checkbox stays opt-in and labelled); everything generated in code; MIT; every lift labelled in the code and
in `LIFTS.md`.

**Builder:** Gemini Neon. Shot 3, for mechanics. **Still no art pass:** keep the current drawing. Where a new rule
must be visible to play (a controlled unit, a copy, a husk, a growing colony, the mycelial mat), a plain shape, an
outline or a short text label is enough; per-unit art comes in its own shot later.

Two rules that apply everywhere, verbatim:

> "If a requirement can't be met, or conflicts with another, say so in REPORT.md and leave it failing. Never change
> test harnesses, accessors, I/O or the auditor's scripts to make a check pass."
>
> "Don't describe anything as working unless a test exercises it."

"I can't" is an allowed answer for any part. A labelled `STAND-IN` is allowed anywhere; a hidden one is not.

**This shot is big. Build it in this order and package what you have at the end of every turn,** so the work can be
audited wherever you stop: (1) §1 fixes and §3 the Convocation with wild critters and fungal resistance; (2) §2 the AI
playbook; (3) §4 faction identities; (4) §5 heroes; (5) §6 choices, the Convocation campaign and compare mode;
(6) §7 two-browser WebRTC. Anything you don't reach is listed in REPORT.md as `not built`.

---

## Attached
- `armedthropods_shot2.html`: the game to build on (your shot 2, unchanged).
- `ar-tests.js`, `browser-tests.js`, `report.js`: your shot 2 suites and report generator. Extend them; keep T1-T24
  meaning what they mean unless §8 changes them.
- `PROMPT_shot2.md`: the shot 2 spec.
- `AUDIT.md`: the audits of shots 1 and 2. The shot 2 audit's notes are the "why" behind §1 and §2.
- `DESIGN-NOTES.md`: the designer's notes since shot 2, in his own words. **Read it.** Where it and this spec
  differ, this spec wins; where this spec is silent, the notes are the intent.

---

## 1. Fixes (F9-F10)

- **F9. No typed numbers in the report.** `report.js` prints the AI timing table as literal text
  (`normal: thinkInterval=22, maxWorkers=8, forceAttackTick=4200`), and it differs from `CONSTANTS.AI_CONFIG`
  (18, 11, 3200). Every number in REPORT.md comes from `results.jsonl` or from `CONSTANTS` read at report time.
- **F10. A unit's role is visible.** Every unit in a faction draws the same body, so Kham read combat units as
  workers. Without an art pass: give each unit type a distinct letter or short tag on its sprite and in its tooltip,
  and give workers a visibly different marker. Shapes stay simple.

## 2. The AI playbook (A1-A6)

Shot 2's AI rushes: from about tick 660 it sends each new tier-1 unit at the enemy on its own and never techs.
Kham: "a rush is a totally valid strategy... fold it into a library of possible tactics." Keep the rush; add the rest.

- **A1. Six strategies:** `rush`, `boom` (economy first, big late army), `tech` (tier 3 and research before
  attacking), `turtle` (defences first, then a counter-push), `harass` (small fast raids on workers), `timing` (one
  big wave at a planned moment). Each is data in `CONSTANTS.AI_STRATEGIES`: its phases, thresholds and weights.
- **A2. Choosing.** At game start the AI picks a strategy with the seeded RNG, weighted by its faction's home
  strategy (§4) and its difficulty. Any faction can draw any strategy.
- **A3. Adapting.** The AI may switch strategy on what **its own scouts have seen** (e.g. many enemy turrets seen:
  rush gives way to tech or boom). State every switch rule in REPORT.md. The AI still sees only its fog (T9) and plays
  only through `issue()`.
- **A4. Build-up and waves.** Except for `rush` and `harass` raids, the AI builds up in phases (economy, then tech,
  then army) and attacks in **waves**: units gather at a rally point and leave together. After the first 2
  game-minutes no combat unit is sent alone, except harass raids. After 5 game-minutes, waves are a mix of at least two
  unit types.
- **A5. Workers stay home.** Workers are never part of an attack wave. (They may defend their own base.)
- **A6. Strategy stays secret until the game ends.** The AI's strategy appears in the seat (and the end screen)
  only after the game is over, never during.

Difficulty changes think rate, thresholds and timing, never what the AI can see or how much it gathers per trip.

## 3. The Cordyceps Convocation (V1-V12): a fifth faction

Kham's design. Read his own words in `DESIGN-NOTES.md` (the Convocation sections, rounds 1-3). Every number below
is a **starting value**: put it in `CONSTANTS`, label it as one, and never claim it's balanced.

**Who they are.** The one faction that refused the machine. No cybernetics at all: Ophiocordyceps and its kin, a
fungus that holds council in the bodies of others. Clade: fungi; anchor: *Ophiocordyceps unilateralis*. Their own
roster is tiny on purpose; everything else they **catch**.

- **V1. Resources.** Minerals and moisture only. They can't gather cybers, salvage wrecks, build anything that costs
  cybers, or research anything marked `cybernetic`. Choose and state their moisture rule (F4 still applies).
- **V2. Their own units:** a **worker**, and a **simple infantry** (average damage, high armour). Both always
  available. Name them, with a `bioNote`, like every other unit.
- **V3. Buildings: only two.** The **core** (their base) and the **mycelial node** (their supply building). No
  production buildings. Core upgrades: **Inoculation I** unlocks infecting tier-2 units, **Inoculation II** tier-3
  (tier 1 is always infectable).
- **V4. The mycelial mat.** Cells within `MAT_RADIUS` (starting 6) of the core or of any node are mat. A node may
  only be placed on or touching existing mat, so the network always connects back to the core. The mat is drawn
  (a tint is enough) and shown in the seat.
- **V5. Fruiting bodies, not barracks.** A worker places a **spore colony** on the mat (like placing a building):
  it pays the cost, the colony grows for the build time, and the unit **fruits out** of it. The colony is a visible,
  attackable entity with low health; destroy it and nothing emerges. A colony can grow: the infantry; a **mycelial
  copy** of any print in the library (V8); or a pair of **chitinous husks** (V9). Never a worker: workers come from
  the core.
- **V6. Infection.** Only Convocation **workers and infantry** carry spores. Each time one of their attacks hits a
  unit (units only, never buildings), roll the seeded RNG; on success the target is **not damaged by that hit** and
  changes owner to the Convocation, keeping its current health. Chance `INFECT_CHANCE` = 6 in 10; 1 in 10 if its
  owner has researched **Fungal Resistance**. Copies and controlled units don't carry spores. Store chances as
  integers (out of 10), never floats.
  - **Immune** (never infected): all workers; all heroes (§5); all Convocation units; the **Banana-Slug
    Hydro-Trooper**; and every Brine Conglomerate unit except the **Fiddler Walker** and the **Giant Isopod
    Dreadnought** (the two that live on land: crabs and isopods do).
  - **Tier gate:** a tier-2 or tier-3 unit is only infectable once the Convocation has Inoculation I or II.
  - **One catch per type at a time:** once a unit of a type is infected, that type is **locked** (no roll is made
    against it) until that type's print exists in the library **and** has degraded to at least half its husk
    threshold (generation ≥ H / 2, V9). So you can't catch a whole squad, and an elite has to be planned for. If the
    controlled unit dies before bursting, the lock lifts. The seat and the UI show which types are locked.
  - Resolve infections with the hit, in a seeded order that never depends on slot order (F7 still applies).
- **V7. Controlled units.** A controlled unit is the Convocation's to command, with **biological weapons and
  abilities only**: it loses all its former owner's upgrades and every ability not marked `biological` (add that flag
  to every ability), moves at its type's base speed, and attacks with its type's **bio attack** (claws, bites, a
  natural spit: add a `bio` attack profile to every non-worker unit in `DATA`, chosen honestly per creature).
  Controlled units don't count against Convocation supply.
  After `CONTROL_TICKS` (starting 1,800: 120 s) it **leaves player control**: `issue()` commands for it are rejected
  with a stated reason; it walks home to the Convocation core and **bursts** on arrival. If it dies on the way, it
  is simply lost.
- **V8. The burst and the spore library.** A burst at the core:
  - heals the core by 100 HP (tier-1 unit) or 150 HP (tier 2-3), with a cap of 1,000 HP healed by bursts per
    rolling 900 ticks (60 s);
  - adds the unit type's **spore print** to the library, or, if that print is already there, **resets its
    generation to 0** (a fresh print);
  - affects **Convocation units only**: no damage, infection or effect on anyone else standing in it.
  The core also regenerates `CORE_REGEN_PCT_PER_S` (starting 0.05% of max HP per second); accumulate it in integer
  milli-HP so it stays deterministic.
  **Library logistics:** each worker carries its own copy of the library, refreshed only when it touches the core or
  a node. A worker can only place colonies for prints in its own copy.
- **V9. Copies decay (the xerox effect).** Each print has a generation counter. Every colony that grows a copy of it
  adds +1 and the copy is made at that generation. A copy at generation g has its type's base health and bio attack
  multiplied by `COPY_BASE_PCT` (starting 80) × (H − g) / H percent (integer, rounded down), where H = 20 for tier-1
  types and 10 for tier 2-3; copies use their type's supply;
  copies cost `COPY_COST_PCT` (60) of the type's mineral and moisture cost (never cybers) and grow in `COPY_TIME_PCT`
  (60) of its build time. Once g would reach H, that print's colony grows **two chitinous husks** instead: next to no
  damage (`HUSK_ATK` 1), a lot of health (`HUSK_HP` 300, `HUSK_ARMOR` 3), **0.5 supply each**. The
  generation stays at H, so that print keeps growing husks until a fresh print resets it. Count supply in half-units
  internally so it stays integer.
- **V10. Fungal Resistance.** A research in every other faction's lab (state cost and tier). It changes the
  infection chance against that player's units from 6 to 1 in 10; it never blocks infection outright.
- **V11. Wild critters.** Every map gets neutral wild critters that wander near seeded home spots (positions and
  wander paths from the seeded RNG): a few kinds, at least one ground and one **flying** kind. They have no
  cybernetics, fight back when attacked, and are seen through fog like any unit. Any faction can kill them; the
  Convocation can infect them (tier 1). They are how a Convocation starts its library, and how a Convocation mirror
  match grows beyond infantry. A controlled flyer makes a fine spy.
- **V12. Visible and accessible.** Controlled units, copies (with their generation), husks, colonies (with growth
  progress), the mat and the library all show on screen (simple markers) and in the seat as text, built only from
  `viewFor` (an enemy's library is never visible; an enemy's controlled units look like Convocation units). Every
  Convocation action, including placing a colony and choosing which print it grows, works from the keyboard (N3).

The Convocation is exempt from the shot 1 roster floors (M13): its floor is worker + infantry + husk, core + node +
colony, Inoculation I-II, and at least 3 other upgrades of its own (none cybernetic) and 2 biological abilities.

## 4. Faction identities (I1-I2)

- **I1. A home strategy per faction,** stated in the roster screen and used by A2's weights:
  - **Hive Compact: rush.** Cheapest, fastest tier-1 units and quick production, individually weak; late game a few
    costly **heavies** (retune the existing tier-3s or add one, e.g. a Hornet Matriarch) so it isn't only a rush.
  - **Carapace Union:** slow, armoured, siege and tech.
  - **Silk Dominion:** ambush, traps, defence into counter-push.
  - **Brine Conglomerate:** slow start, economy boom, strongest late.
  - **Cordyceps Convocation: harass,** read as hunt and convert: critter hunts and raids for fresh prints. For the
    Convocation, "tier 3" means Inoculation II and "research" means its core upgrades, everywhere in §2 and §8.
- **I2. Retune `DATA` to fit,** and list every changed number in REPORT.md (old → new). The T10 matrix is the only
  instrument for whether it lands. Don't predict, summarise or rank balance anywhere.

## 5. Heroes (H1-H3)

- **H1. One named hero per faction** (five), with an original name, a `bioNote`, and a signature ability. Heroes are
  immune to infection.
- **H2. Campaigns:** each campaign features its faction's hero. Each mission states what losing the hero costs
  (mission failure, or a consequence carried into the next mission).
- **H3. Skirmish:** a "Heroes" option, off by default; when on, each player starts with their hero.

## 6. Choices that matter, a fifth campaign, and compare mode (C5-C9)

- **C5. A Convocation campaign** of at least 4 missions, joining the After Man story: at least one event it shares
  with another faction's campaign. Original writing.
- **C6. Choices.** Every campaign (all five) has at least **2 choice points**: a briefing decision or an in-mission
  act (spare or kill a target, save the allies or the cargo). Each choice changes at least one later mission's
  **map, allies, objectives or starting forces**, so the consequence is felt in play, sometimes in a surprising
  way. Not a morality meter. Solo-first: no campaign step needs another player.
- **C7. Every path is winnable.** Every reachable mission variant ships a solution replay through `issue()` alone;
  an empty log never wins (T11 extends to every variant).
- **C8. The campaign record.** A campaign is played from a seed (it varies the AI's choices) and produces a small
  JSON record: seed, faction, every choice made, each mission's outcome and key stats, the hero's fate. Export and
  import it as text (copy-paste or a file the player saves; offline).
- **C9. Compare mode.** Load two records of the **same campaign and seed** and show where they diverged: each
  choice side by side, then what followed from it (who lived, which missions each player got, what it cost). This
  is Kham's memory of playing a story game across the room from his brother, made into a feature. Opt-in, offline,
  never co-op.

Update `STORY.md` with the fifth campaign and every branch.

## 7. Two computers, no server (N5)

Shot 2 already has 2-player WebRTC with copy-paste offer and answer codes. Make it **tested**, and make the codes
easy to paste:
- **N5a.** Compact codes: keep only what the connection needs, then base64. Record the code lengths in
  `results.jsonl`.
- **N5b.** No STUN unless the player ticks the opt-in box (as now). Over a reliable, ordered data channel (as now).
- **N5c.** 3-4 players over WebRTC if you can; if not, say so and leave it `untested`.

## 8. Tests (T1-T24 kept, T3/T10/T15/T17 extended, T25-T40 new)

Same rules as before: every test names the mutant it kills and the suite runs it; a mutant counts as killed only if
the unmutated build passes the same check; a mutant changes the game, never the checker; baseline and mutant are
reported side by side. A test that can't run prints `SKIPPED (reason)`.

- **T1-T24 still pass.** T3 checks the Convocation against its own floor (§3). T10 becomes a 5×5 matrix (Convocation
  included), and also reports, per cell, the strategies drawn. T15 includes the Convocation. T21 and T22 cover every
  §3 and §5 element.
- **T17 reworked:** for every faction, every strategy, every 2-player map at `normal`, against a passive opponent:
  an enemy combat unit is within 6 cells of the opponent's main building before 12 game-minutes (10,800 ticks); for
  `rush`, before 3 game-minutes (2,700 ticks). Mutant: the attack wave never launches.
- **T25. The playbook is used (A1, A2).** 40 seeds per faction at `normal`: every strategy is drawn at least once
  across the 200 games, and each faction's most-drawn strategy is its home strategy. Mutant: always `rush`.
- **T26. Each strategy has its signature (A1, A4).** Per faction, per strategy, forced by a test hook that only sets
  the starting strategy, 10 seeds against a passive opponent on each 2-player map:
  - `rush`: first wave of at least 3 combat units launched before tick 2,700;
  - `boom`: workers at tick 5,400 at least 1.3× the median of `rush` games for the same faction, map and seeds;
  - `tech`: owns a tier-3 building and has completed at least 2 research before its first wave;
  - `turtle`: at least 3 defensive buildings before its first wave, and no wave before tick 6,000;
  - `harass`: at least 60% of its attack orders before tick 5,400 target enemy workers, in groups of at most 6;
  - `timing`: no wave before its planned tick (from the seeded RNG, within a range in `CONSTANTS`), then a wave of
    at least `TIMING_MIN_WAVE` units within 300 ticks after it;
  - `boom`, `tech`, `turtle` and `timing`: tier 3 reached and at least 1 research done before the second wave.
  Mutant: `tech` attacks before teching.
- **T27. Waves, mixed armies, workers home (A4, A5).** In 20 AI-vs-AI games per faction: after tick 1,800 every
  launched wave (harass raids excepted) has at least 80% of its units within 5 cells of the wave's centre when it
  leaves the rally point; after tick 4,500 every wave has at least two unit types (a Convocation wave may be
  infantry only while its library is empty); no worker is ever in a wave.
  Mutants: trickle each unit as it's trained; add workers to waves.
- **T28. Adapting sees only fog (A3).** A scripted opponent builds 6 turrets. If the AI's scouts have seen them, a
  `rush` AI switches by its stated rule; in a control run with the same turrets placed where it has not scouted, it
  doesn't. Mutant: the AI counts turrets from hidden state.
- **T29. Strategy stays secret (A6).** Over 10 games, `seatState(p)` and the page never name an AI's strategy before
  the game ends, and do name it after. Mutant: strategy shown during play.
- **T30. Infection odds and locks (V6).** A test harness stages hits by Convocation workers and infantry (each on a
  fresh, unlocked type, so the lock never interferes): 2,000 against unresisted infectable targets, 2,000 against
  resisted ones, and 200 against each immune category (workers, heroes,
  Convocation, the slug, each immune Brine type), plus tier-gated targets with and without Inoculation. Rates must
  fall inside the 99.9% binomial interval for 6 in 10 and 1 in 10; immune and gated targets are never infected;
  an infected hit does no damage. **Locks:** after one infection of a type, no further roll against that type until
  its print reaches generation H / 2; the lock lifts if the controlled unit dies before bursting. Mutants: resistance
  ignored; lock never applied.
- **T31. Control, the timer and the burst (V7, V8).** A controlled unit obeys `issue()` until `CONTROL_TICKS`, then
  rejects commands with a reason, walks home and bursts: the core heals by exactly the rule, the 1,000-per-60-s cap
  holds over a burst storm, enemy units standing in the burst are unchanged, the print appears (or its generation
  resets to 0). A controlled unit killed on the way adds no print. Controlled units have no former upgrades and no
  non-biological abilities. Mutants: cap removed; burst damages or infects attackers.
- **T32. The xerox effect (V8, V9).** Grow copies from one print in sequence: each copy's stats match the V9
  formula; the colony grows two husks once generation H is reached (20 for tier 1, 10 for tier 2-3); husks cost 0.5
  supply each and supply sums stay exact; a fresh print resets to 0. A worker that hasn't touched the core or a node
  since the burst can't place that print. Mutant: generation never increments.
- **T33. No cybernetics (V1, V7).** The Convocation can't gather cybers, salvage, build anything costing cybers, or
  research anything `cybernetic`, through `issue()` or the UI; a static check of `DATA` agrees. Mutant: a controlled
  unit keeps a former upgrade.
- **T34. Mat and colonies (V4, V5).** Colonies only on mat; nodes only on or touching mat; destroying a colony
  before it fruits yields nothing. Mutant: colony allowed off the mat.
- **T35. Wild critters (V11).** On every map: critters present, positions differ across seeds, neutral, fog-correct
  in `viewFor` and the seat; a Convocation mirror on each 2-player map grows at least one copy before tick 9,000 in at
  least 8 of 10 seeds. Mutant: no critters (the mirror can't grow copies).
- **T36. Heroes (H1-H3).** Five heroes, immune to infection; each mission's stated hero-loss rule is enforced; the
  skirmish option works and is off by default. Mutant: a hero is infectable.
- **T37. Choices and paths (C6, C7, C8).** Every campaign has at least 2 choice points; each choice changes a later
  mission's setup (the test diffs the mission setups for the two options); every reachable variant is won by its
  solution replay and not by an empty log; export → import of a record is identical. Mutant: a choice is ignored.
- **T38. Compare mode (C9).** Two records of the same seed with different choices: the compare view (as data,
  `compareRecords(a, b)`, rendered by the page) lists exactly the diverging choices and their consequences, and
  nothing that matches. Mutant: export drops the choices.
- **T39. Two browsers over WebRTC (N5).** `browser-tests.js` launches two headless Chrome instances (DevTools
  protocol, Node 22's built-in `WebSocket`, no npm packages), connects them by passing the offer and answer codes
  between the pages as text (no STUN; if Chrome hides local addresses behind mDNS names, the test launcher may pass
  `--disable-features=WebRtcHideLocalIpsWithMdns`, a test-environment flag, never a game change), plays 3,000 ticks with commands from both sides, and checks every shared hash
  checkpoint agrees. Mutant: the guest drops one command type (the desync must be caught).
- **T40. The report regenerates from constants (F9).** Change a value in `CONSTANTS.AI_CONFIG` in a copy of the
  build, regenerate: REPORT.md's table changes to match. Mutant: the old typed table.

Run it in a real browser before reporting, and play a skirmish to the end as and against the Convocation at
`normal`. Name the browser and renderer next to every browser number.

## 9. Forbidden

Everything in shot 1's §8 and shot 2's §5, plus:
- any AI behaviour, infection outcome or campaign result that depends on whether a test is running (the T26 hook
  may only set the starting strategy);
- infection rolls from anything but the seeded RNG, or floats in infection, regen, copy or supply arithmetic;
- moving controlled units home by teleport, or bursts that touch non-Convocation units;
- meeting a strategy signature (T26) by scripting the passive opponent differently per strategy;
- the seat or the page revealing an AI's strategy, an enemy's library, or anything fog hides;
- STUN or any network request unless the player ticks the box;
- a typed number in REPORT.md;
- an art pass (simple markers only).

## 10. Deliverables

- `armedthropods.html`; `ar-tests.js`; `browser-tests.js`; `results.jsonl`; `report.js`; `REPORT.md`;
  `COMMANDS.md`; `LIFTS.md`; `STORY.md`; `KEYS.md`; `MANIFEST.md` with the SHA-256 of every file.
- `REPORT.md`: failures and `not built` items first; every fix, rule and feature (F9-F10, A1-A6, V1-V12, I1-I2,
  H1-H3, C5-C9, N5) with the test that covers it; the coverage table (one row per graded number in this spec,
  pointing at its assertion); every starting value in `CONSTANTS`, listed; every `DATA` change, old → new; the
  strategy switch rules; the immune list; every claim labelled `[MEASURED]`, `[ESTIMATE: method]` or `untested`;
  every `STAND-IN` and deviation listed.

Package what you have at the end of every turn.
