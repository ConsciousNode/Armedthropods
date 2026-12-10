# ARMEDTHROPODS: AFTER MAN — Code Provenance & Lifts (`LIFTS.md`)

All game rules, factions, units, buildings, upgrades, abilities, campaigns, procedural sprites, maps, audio, AI, and verification tests are original work written for **ARMEDTHROPODS: AFTER MAN** under the MIT License (ConsciousNode SoftWorks / Builder: Gemini Neon).

## Lifted / Adapted Code
| File & Location | Source | What Was Adapted |
| :--- | :--- | :--- |
| `armedthropods.html` (`<script id="ar-app">`, `ARApp.net`) | `ant_colosseum_v4.0.html` (ConsciousNode SoftWorks, lines 3654–3734) | Manual WebRTC SDP Offer/Answer copy-paste (`createOffer`, `acceptOfferAndAnswer`, `acceptAnswer`, ICE gathering timeout, opt-in STUN checkbox) and `BroadcastChannel` tab-to-tab transport pattern (extended in Shot 2 for 2–4 tab BroadcastChannel lobbies). |
| `armedthropods.html` (`<script id="ar-core">` isolation pattern) | `ant_colosseum_v4.0.html` (ConsciousNode SoftWorks) | Pattern of isolating the DOM-free simulation core in a dedicated `<script>` tag loaded by a Node `vm.runInNewContext` test harness. |

No third-party libraries, CDNs, fonts, sprites, audio samples, or external assets are used anywhere.
