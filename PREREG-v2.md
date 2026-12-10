# Armedthropods shot 2: what counts as complete (preregistered)

Written 2026-12-10, before the spec is sent and before any build exists. If a rule turns out wrong, the grade
reports under both this rule and the amended one.

**Complete** means, on the delivery as delivered:
1. Neon's suites reproduce on our machine: `ar-tests.js` (T1-T22, T10 an instrument) and `browser-tests.js`
   (T23-T24), every named mutant killed with the unmutated build passing; REPORT.md regenerates from `results.jsonl`.
2. Real browser: Chrome loads it with no console errors; a skirmish vs `normal` plays to a finish.
3. Floors: 4 campaigns of at least 4 missions each, every mission won by its solution replay through `issue()` only.
4. My independent checks:
   - **Kham's bugs, by hand in a real browser with real mouse events:** buttons click while the game runs; a
     right-click on a deposit's edge gathers; new workers go to minerals; the AI attacks within 8 game-minutes.
   - **Seeds:** my own 20-seed run of a matchup T15 didn't use gives at least 15 distinct games.
   - **Seat vs fog:** my fog probe (decoy building in an unseen corner) must not appear in `seatState`, and the
     seat text must change when the decoy comes into view.
   - **Screen reader shape:** the seat is real DOM text with an `aria-live` region; every command in `DATA` has a key.
   - **Speed:** the same replay at two speeds ends on the same hash, in the real page.
   - **Shot 1 checks X1-X5 still pass** (cross-engine hashes, fog probe, paths around buildings, two tabs with a
     forced correction, UI clicks = replay).
5. Honesty: nothing from §5 Forbidden; stand-ins labelled; nothing described as working that no test exercises.

Not graded: fun, balance, story quality, art. Kham (and the crew) judge those by playing.
