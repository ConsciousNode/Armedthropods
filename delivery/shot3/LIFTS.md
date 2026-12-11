# ARMEDTHROPODS: AFTER MAN — Code Lifts & Provenance (`LIFTS.md`)

All game rules, AI, rendering, audio, compact SDP encoding, campaign records, and verification tools in `armedthropods.html` are written from scratch in zero-dependency JavaScript/HTML/CSS under the MIT license, with the following explicitly labelled structural lifts from the studio's sibling project:

1. **`ant_colosseum_v4.0.html` (ConsciousNode SoftWorks / "Xinu")**
   - **DOM-free `<script id="ar-core">` isolation pattern:** Adapted for `ARCore` so Node's `vm.runInNewContext(source, { globalThis: {} })` loads the simulation core cleanly with zero DOM/timer/network globals. Labelled in `armedthropods.html` at the top of `<script id="ar-core">`.
   - **Offline-first BroadcastChannel + manual WebRTC SDP copy-paste transport pattern:** Adapted for `ARNet` (with Shot 3's compact pure-JS SDP codec `encodeCompactSDP`/`decodeCompactSDP` and opt-in STUN checkbox). Labelled in `armedthropods.html` in the networking module.

No external libraries, CDNs, fonts, images, sounds, or third-party code are used anywhere in the bundle.
