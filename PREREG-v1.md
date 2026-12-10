# Armedthropods v1 (shot 1 of 2): what counts as complete (preregistered)

Written 2026-12-10, before the spec is sent and before any build exists. The commit timestamp is the proof.
If a rule here turns out wrong, the grade reports under both this rule and the amended one.

**Complete** means all of the following, checked by Kehai on the delivery as delivered:

1. **Neon's suite reproduces:** `node ar-tests.js` passes T1–T14 (T11 skipped as shot 2) on our machine, and every named mutant is
   killed with the unmutated build passing. Numbers match REPORT.md, and REPORT.md's tables regenerate from
   `results.jsonl` with `report.js`.
2. **Real browser:** the page loads in Chrome (and Firefox if available) with no console errors, and a skirmish
   runs for 5 minutes of game time.
3. **Floors (M13, M28, M30), counted through the real UI and `ARCore.DATA`:** four factions; per faction 1 worker,
   ≥ 8 other units, ≥ 8 buildings, ≥ 12 upgrades (≥ 3 multi-level), ≥ 6 active abilities, ≥ 3 tech tiers; ≥ 4
   skirmish maps. (Campaign floors, ≥ 4 missions per faction, are graded on shot 2.)
4. **Independent checks of mine** (not reusing Neon's tests):
   - **Cross-engine determinism (M3):** the same game's `stateHash()` every 100 ticks, run in Node and in headless
     Chrome, is identical for 10,000 ticks.
   - **Fog probe:** an AI given a decoy enemy base in permanent fog changes nothing about its first 3 minutes of
     orders compared with a map where that base is absent.
   - **Paths:** my own grid oracle on 100 fresh start/goal pairs per map, by T6's bar.
   - **Lockstep:** two tabs over BroadcastChannel in Chrome play 5 minutes without desync; a forced divergence
     (one tab nudged from the console) is corrected by the host within a hash interval, logged and shown.
   - **Commands only:** a game with the UI driven by real clicks produces the same hash as replaying its own
     saved command log.
5. **Honesty:** no forbidden item from §8; every stand-in labelled; nothing described as working that no test
   exercises.

Not graded: fun, balance (T10 is an instrument, not a bar), art quality, story quality. Kham and the crew judge
those by playing.
