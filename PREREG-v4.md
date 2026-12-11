# Armedthropods shot 4: what counts as complete (preregistered)

Written 2026-12-10, before the spec is sent and before any build exists. Kham was away and asked me to go ahead with
shot 4 from the audit; the spec is a fix shot only. If a rule turns out wrong, the grade reports under both this rule
and the amended one.

**Complete** means all of these, on the delivery as delivered:
1. Neon's suites reproduce on our machine in **full** mode: `ar-tests.js` T1-T43 and `browser-tests.js` T23, T24,
   T39 pass, every named mutant killed with the unmutated build passing; `results.jsonl` records carry `mode`.
2. **F11:** my X16 (30 rejected colony orders while broke) leaves the print at generation 0, locked, no colonies;
   the control (with money) still raises the generation.
3. **F12:** my X11b on seeds T42 never used (63000-63002), `silicon_quad`: under `turtle` and `timing`, the passive
   player loses no health before tick 4,200 for every faction, the Convocation included (shot 3: 4 of 6 Convocation
   games hit early). Rush, tech, boom signatures still hold (X11).
4. **F13:** the delivered REPORT.md contains no `undefined`, `NaN` or `[object Object]` (shot 3: 51), and the
   regenerated one matches it apart from timestamps.
5. **F15:** in our full run, matrix time-outs are under half of all games (shot 3: 574 of 600).
6. **F17:** REPORT.md names the cause of the stray toast, and I can reproduce or rule it out in a real browser.
7. Everything from shot 3 still holds: X1-X10, X12-X14 pass on the new build.

Partial = some of these; each part graded separately. Not graded: fun, balance, art.
