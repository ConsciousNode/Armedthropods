# Code Provenance & Lifts (`LIFTS.md`)

All game rules, faction designs, unit/building/upgrade/ability data, maps, pathfinding, fog of war, AI, procedural rendering, procedural Web Audio synthesis, and the T1–T14 test suite in **ARMEDTHROPODS: AFTER MAN** were written originally for this build.

In accordance with ConsciousNode SoftWorks studio rules, every code pattern adapted from the attached reference file is listed below and marked with a provenance comment in the source:

1. **WebRTC Manual Offer/Answer & BroadcastChannel P2P Transport Pattern**
   - **Source:** `ant_colosseum_v4.0.html` (ConsciousNode SoftWorks, lines 3654–3734)
   - **Used in:** `armedthropods.html` (`<script id="ar-app">`, `ARApp.net`: `startBroadcast`, `_createPC`, `_waitIce`, `_bindDC`, `createOffer`, `acceptOfferAndAnswer`, `acceptAnswer`, `send`)
   - **Adaptation:** Preserved the offline-first opt-in STUN toggle, Base64 SDP offer/answer copy-paste flow, ICE gathering wait helper, and same-computer `BroadcastChannel` transport; replaced game-specific message handling with `ARCore.LockstepSession` deterministic lockstep and host correction messages.

2. **DOM-Free `<script id="ar-core">` + Node `vm.runInNewContext` Harness Pattern**
   - **Source:** `ant_colosseum_v4.0.html` (ConsciousNode SoftWorks, `<script id="ac-core">` / `<script id="ac-tests">` layout)
   - **Used in:** `armedthropods.html` (`<script id="ar-core">` exposing `globalThis.ARCore`, `<script id="ar-tests">` exposing `globalThis.ARTestSuite`) and `ar-tests.js` (`extractCoreSource` / `loadCoreFromSource`).
   - **Adaptation:** Pattern only; all simulation, data, pathfinding, fog, AI, lockstep, and test code is original.
