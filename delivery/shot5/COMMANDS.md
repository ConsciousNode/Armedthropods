# ARMEDTHROPODS: AFTER MAN — Commands, State API & Formats (`COMMANDS.md`)

All state changes in `ARCore` flow through deterministic commands submitted via `game.issue(playerIndex, cmd)`.

## Core Commands
- `{ t: 'move', ids: [id...], x, y, queue?: bool }`
- `{ t: 'attack_move', ids: [id...], x, y, queue?: bool }`
- `{ t: 'attack', ids: [id...], targetId, queue?: bool }`
- `{ t: 'stop', ids: [id...] }`
- `{ t: 'hold', ids: [id...] }`
- `{ t: 'gather', ids: [id...], depositId?: id, buildingId?: id, queue?: bool }` — Convocation workers reject `cyber_heap` / `wreck` deposits (V1).
- `{ t: 'build', workerId, buildingType, x, y }` — Convocation `conv_node` must touch existing mycelial mat (V4).
- `{ t: 'place_colony', workerId, unitType, x, y }` *(Shot 3, V5/V8/V9)* — Convocation worker plants a growing `conv_colony` on the mycelial mat for `conv_infantry` or a print present in `worker.workerLibrary`. Rejects off-mat placement or unrefreshed worker libraries.
- `{ t: 'train', buildingId, unitType }`
- `{ t: 'research', buildingId, upgradeId }` — Includes `*_fungal_res` in all four cybernetic labs (V6) and `conv_inoc_1` / `conv_inoc_2` at the Mycelial Heart.
- `{ t: 'rally', buildingId, x, y }`
- `{ t: 'ability', ids: [id...], abilityId, x, y }` — Controlled and copied Convocation units reject non-biological abilities (`!ab.biological`, V7/V8).

## Game Options (`new ARCore.Game(cfg)`)
- `seed`, `mapId`, `players: [{ faction, ai, team, forcedStrategy? }]`
- `heroes: bool` *(Shot 3, H3)* — Optional skirmish hero toggle (default `false`).
- `mission: string` — Launches one of the 20 campaign missions (`hive_m1..4`, `silk_m1..4`, `cara_m1..4`, `brine_m1..4`, `conv_m1..4`).
- `choices: { [choiceId]: optionId }` *(Shot 3, C5)* — Applies campaign decision branches to Missions 3 & 4.

## Shot 3 Core Exports (`ARCore`)
- `chooseAIStrategy(faction, difficulty, randInt, forcedStrategy)` — Weighted seeded draw across `rush`, `boom`, `tech`, `turtle`, `harass`, `timing`.
- `calcCopyStat(baseStat, gen, H)` — Deterministic integer Xerox decay floor formula.
- `encodeCompactSDP(type, sdp)` / `decodeCompactSDP(code)` — Pure-JS compact WebRTC offer/answer text encoding (W1).
- `createCampaignRecord(...)`, `exportCampaignRecord(rec)`, `importCampaignRecord(str)`, `compareRecords(recA, recB)` — Portable campaign record export/import and side-by-side Compare Mode (C7–C9).
- `game.seatState(playerIndex)` — Returns fog-safe player state, Convocation mat/library/locks/copies status, and `aiStrategies` (`null` during play, array of `{ player, faction, strategy, initialStrategy, switched }` only once `game.winner() !== null`, A6).
