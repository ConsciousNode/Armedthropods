# ARMEDTHROPODS: AFTER MAN, shot 2: campaigns, a living AI, and a game anyone can play

You built shot 1, and it is good. Building, control groups, rally points, movement and combat all work in a real
player's hands, and your 13 tests reproduce record for record. This shot builds on **your own shot 1 game**
(attached as `armedthropods_v1.0.1.html`: your build plus a small audit patch, every change marked `v1.0.1 patch`
in the code). Keep everything that works. The shot 1 spec (attached) is still in force except where this one
changes it.

**Studio rules, unchanged:** one HTML file; zero dependencies; offline (WebRTC/BroadcastChannel only for play);
everything generated in code; MIT; every lift labelled in the code and in `LIFTS.md`.

**Builder:** Gemini Neon. Shot 2 of 2 for mechanics and campaigns. **No art pass in this shot**: keep the current
sprites. Art and audio get their own shot later.

Two rules that apply everywhere, verbatim:

> "If a requirement can't be met, or conflicts with another, say so in REPORT.md and leave it failing. Never change
> test harnesses, accessors, I/O or the auditor's scripts to make a check pass."
>
> "Don't describe anything as working unless a test exercises it."

"I can't" is an allowed answer for any part. A labelled `STAND-IN` is allowed anywhere; a hidden one is not.

---

## Attached
- `armedthropods_v1.0.1.html`: the game to build on.
- `ar-tests.js`, `report.js`: your shot 1 suite and report generator. Extend them; keep T1-T14 meaning what they mean.
- `PROMPT_shot1.md`: the shot 1 spec.
- `AUDIT.md`: the audit of shot 1. Findings 1-7 are the "why" behind most of §1 below.
- `SHOT2-NOTES.md`: notes from playtesting, including the designer's own words. Read it.

---

## 1. Fix what playing it found (F1-F8)

Each of these was found by a person playing, or by the audit. Each gets a test that would have caught it.

- **F1. Commands you can click while the game runs.** The command card is rebuilt after every tick
  (`cmdGrid.innerHTML = ''` in `updateHUD()`), so a button is replaced between mouse-down and mouse-up and clicks
  never land unless paused. Rebuild the card only when the selection or what it offers changes; update costs,
  progress and greyed state in place.
- **F2. Gathering you can't miss.** Right-click counts as gather anywhere on a deposit's **drawn shape** (hit-test
  what is drawn, not a radius from the centre). With workers selected, hovering a deposit highlights it and shows a
  gather cursor. An accepted order gets a visible acknowledgement on the deposit; a click that falls through to a
  plain move, or a rejected command of any kind, shows a short message saying why.
- **F3. Workers that know their job.** Newly trained workers go to the nearest mineral deposit by default (a
  production building's rally point overrides it). A worker whose deposit runs out takes the nearest deposit **of
  the same resource**, or goes idle and raises an "idle worker" alert; it never switches resource silently.
- **F4. One moisture rule per faction,** stated in the building's and the water source's tooltip and in the roster
  screen. Choose and state, per faction, whether workers gather water sources directly, work an extractor, or the
  extractor runs on its own. No faction may have two unexplained routes.
- **F5. Keep v1.0.1's fixes.** Drop-off reach to a building's footprint (`_footGap`), unique working hotkeys,
  greyed buttons that say what they need and do nothing when clicked.
- **F6. The seed must change the game.** Shot 1's RNG is never called, so every seed plays the same game. Use the
  seeded RNG (and only it) for real variation: AI build-order and timing choices, which target a unit takes when
  several are equal, and anything else you judge right. State every place it is used in REPORT.md.
- **F7. No player-slot advantage from update order.** In shot 1 every decided mirror match went to slot 0, at the
  same tick from either side, which points at sequential resolution. Resolve each tick so that slot order cannot
  decide an outcome (e.g. compute all attacks, then apply all damage; or alternate a seeded order each tick). State
  the rule.
- **F8. An AI that fights.** A human who never attacked saw the AI never attack, and most AI-vs-AI games timed out.
  At `normal`, the AI must send a real attack at an enemy base within **8 game-minutes** on every 2-player map, as
  every faction, against a passive opponent. `easy` may be slower and `hard` faster; state each difficulty's
  timing in `CONSTANTS`. The AI still sees only its fog (T9) and plays only through `issue()`.

## 2. New features (N1-N4)

- **N1. Game speed.** A speed setting from 0.25x to 1x (more if you like), in skirmish and in multiplayer, where
  the host's choice is sent in `start` and both peers run at it. Speed changes wall-clock pacing only, never the
  simulation: tick N is identical at every speed. Replays record and offer speed.
- **N2. The seat: an accessible text view of your own game.** One panel, toggled from the HUD and the keyboard, that
  shows **one player's own view** as real DOM text a screen reader can read:
  - resources and supply; your units and buildings, grouped, with health, orders and positions in words (a coarse
    named grid such as "C4", plus distance and direction from your base); what you can currently see of enemies and
    deposits; what is building, training and researching; what you can afford now;
  - alerts ("under attack at C4", "research complete", "idle worker") in an ARIA live region, so they are read out;
  - the same content as data for programs: `ARCore.Game.prototype.seatState(playerIndex)` returns it as plain JSON,
    built only from `viewFor(playerIndex)`. The panel renders that JSON.
  This serves blind and low-vision players and AI players alike. **The seat must never contain anything that
  player's fog hides.**
- **N3. Play everything from the keyboard.** Every command, build, train, research, ability, group and camera action
  is reachable without a mouse, including choosing a target or a build site (e.g. a cell cursor moved with the arrow
  keys, or picking a target from the seat's numbered list). A short keyboard reference in the menu.
- **N4. 3-4 player lockstep, if you can.** Shot 1 is 1v1 over the network. Make 3-4 players work over BroadcastChannel
  (tabs on one computer) and, if you can, WebRTC, with host correction as in shot 1. If you can't, say so and leave it
  `untested`; nothing else in this shot depends on it.

## 3. The campaigns (C1-C4)

This is shot 1's M30/M31, now in force.
- **C1. Four campaigns, one per faction, each at least 4 missions** (16 or more), telling one connected story of the
  After Man world from four sides. The stories meet: at least one event is seen in two factions' campaigns.
  Briefings and in-mission dialogue are original writing. Each campaign introduces its faction's units over its
  missions, and the anchor creatures (and the slug) each get a moment.
- **C2. Varied objectives,** not only "destroy everything": e.g. escort, hold for a time, salvage a quota of cybers,
  capture a water source, rescue, a boss creature. Missions are data in `ARCore.MISSIONS` plus triggers the core
  evaluates; dialogue and objectives appear in the seat (N2) too.
- **C3. Every mission is winnable (T11).** Each ships a **solution replay**: a command log the headless harness
  plays through `issue()` alone to a win within a tick budget. Control: an empty log does not win.
- **C4. `STORY.md`**: the four campaigns' outlines, so the writing can be read without playing.

## 4. Tests (T1-T14 kept, T10-T11 reworked, T15-T24 new)

Same rules as shot 1: every test names the mutant it kills and the suite runs it; a mutant counts as killed only if
the unmutated build passes the same check; a mutant changes the game, never the checker; baseline and mutant are
reported side by side. A test that can't run prints `SKIPPED (reason)`.

- **T1-T9, T12-T14:** unchanged, still pass. **T1's "different seed gives a different hash" changes:** compare
  `snapshot()` entities (not the hash, which includes the seed) at tick 3000; they must differ.
- **T10 reworked (still an instrument):** every game record includes its final hash. `report.js` counts **distinct
  games** (by final hash) per cell and computes intervals over distinct games only, showing both counts. Also
  report the timeout rate per cell. Control: the handicapped AI (half gather) against its mirror, over 20 seeds that
  must produce at least 10 distinct games; the handicapped side must lose significantly more often. Do not predict,
  summarise or rank balance anywhere; only the table.
- **T11:** now required (C3), over every mission.
- **T15. Seeds vary games.** 20 seeds of one AI-vs-AI matchup on each 2-player map: at least 15 distinct snapshots
  at tick 3000. Mutant: the AI ignores the RNG.
- **T16. Slot order doesn't decide.** Two identical units of one type, one per player, attacking each other from
  the same tick with equal health: both take their damage on the same tick (and both die if lethal), in either
  slot order. Same for two workers of different players taking the last load of one deposit on the same tick: the
  rule you state in REPORT.md decides it, never slot order. T10 also reports mirror-match wins by slot (an
  instrument, no verdict). Mutant: sequential damage in slot order.
- **T17. The AI attacks.** For every faction on every 2-player map at `normal`, against a passive opponent: an enemy
  combat unit is within 6 cells of the opponent's main building before 8 game-minutes (7,200 ticks at 15 Hz).
  Mutant: the attack wave never launches.
- **T18. Drop-off from everywhere.** For every faction, every start position and every deposit within 14 cells of
  it (minerals, cybers, water sources per F4) and each faction's moisture route: one worker gathers for 2 minutes
  and delivers at least 3 loads. Mutant: shot 1's centre-reach formula.
- **T19. Workers keep their resource (F3).** A worker on a deposit that runs out takes the nearest deposit of the
  same type, or goes idle with an alert, in every faction. Mutant: nearest deposit of any type.
- **T20. Speed changes pacing only (N1).** The same command log at 0.25x and 1x gives identical hashes at every
  100th tick. Mutant: speed scales unit speed in the core.
- **T21. The seat respects fog (N2).** Over 10 seeded AI-vs-AI games, sampled every 300 ticks: `seatState(p)`
  contains no entity, deposit amount or building that T7's rule says player p can't see, and contains every
  visible one. Mutant: the seat lists all enemy buildings.
- **T22. Keyboard reach (N3).** For every command-card action in every faction (from `DATA`), the test finds a key
  sequence in the documented keymap that performs it, and performs it in a running game. Mutant: one build hotkey
  unbound.
- **T23. Real clicks in a real browser (F1, F2).** Ship `browser-tests.js`: it launches headless Chrome over the
  DevTools protocol (Node 22's built-in `WebSocket`; no npm packages), starts a skirmish, and with **real mouse
  events while the game is running**: clicks a train button and checks the queue grew; right-clicks the outer edge
  of a deposit's drawn shape and checks the order is gather; hovers a deposit and checks the highlight. Mutants:
  the card rebuilt every tick; a centre-radius deposit hit-test.
- **T24. Browser numbers regenerate.** `browser-tests.js` also writes the frame-time measurements and the console
  error count that REPORT.md quotes, to `results.jsonl`. No number in REPORT.md is typed by hand.

Run it in a real browser before reporting, and play a skirmish to the end against `normal`. Name the browser and
renderer next to every browser number.

## 5. Forbidden

Everything in shot 1's §8, plus:
- a seat (N2) built from anything but `viewFor`, or that reveals what fog hides;
- AI attack timing (F8) met by teleporting, spawning, or reading the opponent's base position from hidden state
  (the AI may know the map's start locations, which are public);
- making T15 pass by adding noise that never changes play (e.g. hashing more seed bits);
- a solution replay that calls anything but `issue()`;
- an art pass (keep shot 1's drawing; per-unit sprites come later).

## 6. Deliverables

- `armedthropods.html`; `ar-tests.js`; `browser-tests.js`; `results.jsonl`; `report.js`; `REPORT.md`;
  `COMMANDS.md`; `LIFTS.md`; `STORY.md`; `KEYS.md` (the keymap); `MANIFEST.md` with the SHA-256 of every file.
- `REPORT.md`: failures first; every fix F1-F8 with the test that covers it; the coverage table (one row per graded
  number in this spec, pointing at its assertion); every claim labelled `[MEASURED]`, `[ESTIMATE: method]` or
  `untested`; every `STAND-IN` and deviation listed; where the RNG is used (F6) and the tick-resolution rule (F7).

Package what you have at the end of every turn, so the work can be audited even if you stop.
