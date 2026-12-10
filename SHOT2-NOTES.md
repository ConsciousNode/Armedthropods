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
  - a worker whose deposit runs out picks the nearest deposit of any kind, so it can switch resources silently.
