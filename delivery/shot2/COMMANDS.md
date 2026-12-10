# ARMEDTHROPODS: AFTER MAN — Command & Lockstep Protocol (`COMMANDS.md`)

All state mutations in `ARCore.Game` flow strictly through `game.issue(playerIndex, cmd)`.

## 1. Player Commands (`game.issue(playerIndex, cmd)`)
| `t` | Fields | Effect |
| :--- | :--- | :--- |
| `move` | `ids`, `x`, `y`, `queue?` | Move units to `(x, y)` using deterministic 8-connected A*. |
| `attack_move` | `ids`, `x`, `y`, `queue?` | Move toward `(x, y)`, engaging enemies encountered in sight. |
| `attack` | `ids`, `targetId`, `queue?` | Focus-fire specific target entity. |
| `patrol` | `ids`, `x`, `y`, `queue?` | Patrol back and forth between current position and `(x, y)`. |
| `hold` | `ids` | Hold ground and fire only at targets in weapon range. |
| `stop` | `ids` | Clear orders and go idle. |
| `gather` | `ids`, `depositId?`, `buildingId?`, `queue?` | Harvest minerals/cybers from `depositId` or moisture from completed worker-harvested extractor `buildingId` (enforcing F4 moisture rule; sets `game.lastRejectReason` if invalid). |
| `build` | `workerId`, `buildingType`, `x`, `y`, `queue?` | Deduct cost and send worker to construct building at `(x, y)` (`water_source` required for moisture extractors). |
| `repair` | `ids`, `targetId` | Send workers to finish/repair friendly building. |
| `train` | `buildingId`, `unitType` | Queue unit production at completed building. |
| `research` | `buildingId`, `upgradeId` | Queue upgrade/cybernetic augment research at completed tech building. |
| `cancel` | `buildingId`, `queueType?` | Cancel incomplete building or last train/research item (75% refund). |
| `rally` | `buildingId`, `x`, `y` | Set explicit custom rally point (`hasCustomRally = true`, overriding F3 default mineral auto-gather). |
| `ability` | `ids`, `abilityId`, `x?`, `y?`, `targetId?` | Trigger unit active/toggle ability. |

## 2. Lockstep Network Messages (`ARCore.LockstepSession` & `ARApp.net`, N1, N4)
- `hello`: `{ t: 'hello', role: 'guest', peerId, faction }` — Guest joins host lobby (2–4 tabs on BroadcastChannel or 2p WebRTC).
- `welcome`: `{ t: 'welcome', peerId, slot, hostFaction, totalPlayers }` — Host assigns player slot `1..3`.
- `start`: `{ t: 'start', seed, mapId, speed, players, slotMap }` — Host starts match; all peers run at `speed` (pacing only, N1).
- `cmd`: `{ t: 'cmd', tick, player, cmds }` — Scheduled command batch for `tick = currentTick + inputDelay`.
- `cmd_req`: `{ t: 'cmd_req', tick, player }` — Retransmit request when a peer's tick batch is missing.
- `hash`: `{ t: 'hash', tick, player, hash }` — Periodic 32-bit FNV-1a `stateHash()` check every `HASH_INTERVAL_TICKS` (20 ticks).
- `corr_req` / `corr_snap` / `corr_ack` / `desync` — Host-authoritative snapshot resync on hash mismatch; halts with explicit `DESYNC` banner if recovery fails.

## 3. Fog-Strict Read-Only Views
- `game.viewFor(playerIndex)` — Fog-filtered snapshot used by AI (`runAITick`) and Tactical Seat (`seatState`).
- `game.seatState(playerIndex)` — Accessible text-ready tactical summary built strictly from `viewFor(playerIndex)` (coarse `A1`–`H8` grid, distance/direction from base, grouped units/buildings, visible enemies/deposits, affordable actions, alerts, mission objectives/dialogue).
