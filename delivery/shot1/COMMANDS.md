# ARMEDTHROPODS: AFTER MAN — Commands & Network Protocol (`COMMANDS.md`)

All gameplay actions—whether issued by human UI, skirmish AI (`runAITick`), lockstep multiplayer peers, or replays—use one plain-JSON command format passed to `game.issue(playerIndex, command)` (M34). Every command is validated inside `<script id="ar-core">` (M35): invalid ownership, insufficient resources, missing tech prerequisites, or illegal placement are rejected identically on every peer.

## 1. Gameplay Command Types (M34)

| Command `t` | Description | Example JSON |
|---|---|---|
| `move` | Move units to `(x, y)` | `{ "t": "move", "ids": [2, 3], "x": 24.5, "y": 18.0, "queue": false }` |
| `attack_move` | Move to `(x, y)` engaging enemies along the way | `{ "t": "attack_move", "ids": [12, 13], "x": 40.5, "y": 22.0, "queue": false }` |
| `attack` | Focus-fire specific target entity `targetId` | `{ "t": "attack", "ids": [12, 13], "targetId": 47, "queue": false }` |
| `patrol` | Patrol back and forth between current position and `(x, y)` | `{ "t": "patrol", "ids": [14], "x": 31.5, "y": 31.5, "queue": false }` |
| `hold` | Hold position; attack enemies in weapon range only | `{ "t": "hold", "ids": [12, 13] }` |
| `stop` | Cancel current order and return to idle | `{ "t": "stop", "ids": [12, 13] }` |
| `gather` | Order worker(s) to harvest from a deposit (`mineral_node`, `cyber_heap`, `wreck`, `water_source`) or moisture extractor building | `{ "t": "gather", "ids": [2], "depositId": 4, "queue": false }` |
| `build` | Order a worker to construct a faction building at tile `(x, y)` | `{ "t": "build", "workerId": 2, "buildingType": "hive_barracks", "x": 14, "y": 12, "queue": false }` |
| `repair` | Order worker(s) to construct or repair a friendly building | `{ "t": "repair", "ids": [2], "targetId": 9 }` |
| `train` | Queue a unit at a completed production building | `{ "t": "train", "buildingId": 1, "unitType": "hive_worker" }` |
| `research` | Queue an upgrade or cybernetic augment at a completed tech building | `{ "t": "research", "buildingId": 11, "upgradeId": "hive_wpn_1" }` |
| `ability` | Cast or toggle a unit active ability at optional `(x, y)` | `{ "t": "ability", "ids": [21], "abilityId": "hornet_venom_dive", "x": 35.0, "y": 29.0 }` |
| `rally` | Set a production building's rally point | `{ "t": "rally", "buildingId": 9, "x": 19.5, "y": 17.5 }` |
| `cancel` | Cancel an incomplete building or the last queued training/research item (75% refund) | `{ "t": "cancel", "buildingId": 9, "queueType": "train" }` |

## 2. Lockstep Network Message Types & Loss Handling (M32, M36)

Multiplayer runs deterministic lockstep (`ARCore.LockstepSession`) with `INPUT_DELAY_TICKS = 3`, `HASH_INTERVAL_TICKS = 20`, `NET_RESEND_TICKS = 10`, `NET_TIMEOUT_TICKS = 180`, and `MAX_CORRECTION_RETRIES = 2`.

| Message `t` | Payload Example | Direction | Loss / Delay Recovery Behavior |
|---|---|---|---|
| `hello` | `{ "t": "hello", "role": "guest", "faction": "carapace" }` | Peer ↔ Peer | Lobby handshake; user may reconnect or resend before match starts. |
| `start` | `{ "t": "start", "seed": 1337, "mapId": "scrap_basin", "players": [...] }` | Host → Guest | Starts match with shared seed/map; if lost, guest stays in lobby until host restarts. |
| `cmd` | `{ "t": "cmd", "tick": 14, "player": 0, "cmds": [...] }` | Peer ↔ Peer | Peers wait for all players' `cmd` before stepping `tick`. Every `NET_RESEND_TICKS` (10) missed steps, the waiting peer sends `cmd_req`. After `NET_TIMEOUT_TICKS` (180), stops cleanly with `TIMEOUT`. |
| `cmd_req` | `{ "t": "cmd_req", "tick": 14, "player": 0 }` | Waiting Peer → Sender | Sender re-emits `cmd` from its `sentCmds` buffer. If `cmd_req` itself is lost, waiting peer retries every 10 steps until recovered or `TIMEOUT`. |
| `hash` | `{ "t": "hash", "tick": 20, "hash": 2258541208 }` | Peer ↔ Peer | Sent every `HASH_INTERVAL_TICKS` (20). If lost, the next hash interval (40) still detects any drift. On mismatch, host sends `corr_snap` and guest sends `corr_req`. |
| `corr_req` | `{ "t": "corr_req", "tick": 20 }` | Guest → Host | Requests a host correction snapshot. Retried up to `MAX_CORRECTION_RETRIES` (2); if exhausted, stops with `DESYNC at tick N`. |
| `corr_snap` | `{ "t": "corr_snap", "tick": 20, "hash": 2258541208, "state": "{...}" }` | Host → Guest | Guest deserializes `state`, verifies `stateHash() === hash`, logs correction in `game.corrections`, HUD (`Resynced at tick N`), and replay, then replies `corr_ack`. If lost twice or hash still disagrees, stops with `DESYNC at tick N`. |
| `corr_ack` | `{ "t": "corr_ack", "tick": 20, "hash": 2258541208, "ok": true }` | Guest → Host | Host logs correction and resumes lockstep. If `ok: false` or lost past retry limit, stops with `DESYNC at tick N`. |
| `desync` | `{ "t": "desync", "tick": 20, "reason": "DESYNC at tick 20" }` | Peer ↔ Peer | Immediately halts both peers with a clear desync banner so peers never continue with differing hashes. |
