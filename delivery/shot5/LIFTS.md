# ARMEDTHROPODS: AFTER MAN — Code Lifts & Provenance (`LIFTS.md`)

All game rules, AI, rendering, audio, compact SDP encoding, campaign records, and verification tools in `armedthropods.html` are written from scratch in zero-dependency JavaScript/HTML/CSS under the MIT license, with the following explicitly labelled lifts from ConsciousNode SoftWorks ("Xinu") sibling projects and Neon's Playground (all MIT-licensed; nothing lifted from `solaris.html`):

1. **`ant_colosseum_v4.0.html` (ConsciousNode SoftWorks / "Xinu")**
   - **DOM-free `<script id="ar-core">` isolation pattern:** Adapted for `ARCore` so Node's `vm.runInNewContext(source, { globalThis: {} })` loads the simulation core cleanly with zero DOM/timer/network globals. Labelled in `armedthropods.html` at the top of `<script id="ar-core">`.
   - **Offline-first BroadcastChannel + manual WebRTC SDP copy-paste transport pattern:** Adapted for `ARNet` (with Shot 3's compact pure-JS SDP codec `encodeCompactSDP`/`decodeCompactSDP` and opt-in STUN checkbox). Labelled in `armedthropods.html` in the networking module.

2. **`playground/gargantua_offline.html` (Neon's Playground, MIT)**
   - **SHA-256:** `cfe4ae5eb9ed60595af2e46e01489e2b847c4c2b953bb92afa5aa95344dbdde4`
   - **Lines:** `355–382` (`hash21`, `noise2`, `fbm`)
   - **Adaptation:** Ported from GLSL fragment shader to pure JS in `ARRenderer._hash21`, `ARRenderer._noise2`, and `ARRenderer._fbm` to generate procedural multi-octave fBm terrain ground tiles, dust/rust grit, high-ground 3D relief shading, and organic noise variation (Shot 5, B2). Labelled inline in `ARRenderer`.

3. **`playground/physarum_offline.html` (Neon's Playground, MIT)**
   - **SHA-256:** `b1e67e677f8df4d7ede8347d3029f15fb0f421ec5f9a67a90ef53077f4161d4a`
   - **Lines:** `558–625` (`stepSim` 3-sensor chemotaxis agent steer + 3×3 diffusion/decay trail grid)
   - **Adaptation:** Scaled to a lightweight `96×96` offscreen simulation buffer in `ARRenderer._initMatSim`, `ARRenderer._stepMatSim`, and `ARRenderer._renderMatCanvas`, seeded directly from visible Convocation mycelial mat cells so the mat pulses as a living vein network on the battlefield without touching `ARCore` simulation state (Shot 5, B3). Labelled inline in `ARRenderer`.

4. **`playground/morphogen_offline.html` (Neon's Playground, MIT)**
   - **SHA-256:** `3fedbc757a32e3f168d03ebdee1a26c5a09fe9b61cfe83b1bf58e404927f9f0f`
   - **Lines:** `588–614` (`toggleAudio` multi-oscillator low-pass filtered ambient drone pad)
   - **Adaptation:** Adapted in `ARAudio._startDrone` and `ARAudio.setIntensity` to synthesize a quiet, per-faction generative ambient score (distinct oscillator waveforms, intervals, and filter cutoff shifts across `calm`, `building`, and `combat` states) gated strictly behind first user input (Shot 5, A8). Labelled inline in `ARAudio`.

No external libraries, CDNs, fonts, images, sounds, or third-party code are used anywhere in the bundle.
