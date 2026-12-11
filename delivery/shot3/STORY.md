# ARMEDTHROPODS: AFTER MAN — Story, Heroes & Choices (`STORY.md`)

Five peoples contest the rusted remains of the old world across **20 campaign missions** (4 per faction), **5 named heroes**, **10 binary campaign choices** (2 per faction, reshaping Missions 3 and 4), and a shared crossover crisis: **The Aqueduct Breach**.

## Factions & Named Heroes (H1–H2)
1. **The Hive** — *Hero:* **Marshal Krax** (`hive_hero`, *Mandible Charge*, *War Pheromone*).
   - *Choices:* **M1→M3** (`hive_c1`: *Salvage the Relay* vs *Burn the Relay*); **M2→M4** (`hive_c2`: *Spare the Drone* vs *Purge the Stragglers*).
2. **The Silk** — *Hero:* **Weaver Lyra** (`silk_hero`, *Phase Blink*, *Snare Pulse*).
   - *Choices:* **M1→M3** (`silk_c1`: *Tap the Substation* vs *Sever the Line*); **M2→M4** (`silk_c2`: *Weave the High Arch* vs *Trap the Low Tunnel*).
3. **The Carapace** — *Hero:* **Warden Torv** (`cara_hero`, *Aegis Plating*, *Siege Slam*).
   - *Choices:* **M1→M3** (`cara_c1`: *Fortify the Dam* vs *Strip the Plating*); **M2→M4** (`cara_c2`: *March with the Escort* vs *Hold the Vault*).
4. **The Brine** — *Hero:* **Tidecaller Nere** (`brine_hero`, *Tidal Surge*, *Ink Shroud*).
   - *Choices:* **M1→M3** (`brine_c1`: *Flood the Lock* vs *Drain the Basin*); **M2→M4** (`brine_c2`: *Share the Reservoir* vs *Salt the Intake*).
5. **The Cordyceps Convocation** (*Shot 3, Campaign: The Quiet Council*) — *Hero:* **Myceliar Vess** (`conv_hero`, *Spore Mend*, *Hyphal Pulse*).
   - **M1 — First Root:** Establish the Mycelial Heart, harvest moisture directly, and inoculate local scouts.
   - **M2 — Borrowed Hands:** Capture enemy tier-1 hosts, archive their prints at the Heart, and push through cybernetic sentries.
   - **M3 — The Aqueduct Breach** *(shared crossover event)*: Exploit the fractured aqueduct as rival factions clash over the spill; `conv_c1` (*Seed the Spillway* vs *Choke the Intake*) reshapes starting mat and enemy resistance.
   - **M4 — The Quiet Crown:** Unlock Inoculation II, replicate high-tier bodies, and overrun the final relay; `conv_c2` (*Preserve the Old Prints* vs *Husk Swarm*) reshapes starting library and force mix.

## Hero Loss Rules (H2)
- Missions with `heroLossRule: 'defeat'` (M1, M3, M4) end in immediate defeat if the player's hero falls.
- Missions with `heroLossRule: 'penalty_next'` (M2) allow the mission to continue if the hero falls, recording a penalty carried into the next mission.
