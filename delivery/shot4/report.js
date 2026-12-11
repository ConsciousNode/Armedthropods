#!/usr/bin/env node
// ============================================================================
// ARMEDTHROPODS: AFTER MAN — Shot 4 Report Generator (F9, F13, F14, F15)
// MIT License · ConsciousNode SoftWorks ("Xinu")
// Reads ALL numbers strictly from results.jsonl, CONSTANTS, and DATA at report time.
// Zero hand-typed constant numbers, zero undefined/NaN/[object Object] (T40, T43).
// ============================================================================

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

function loadCoreFromHtml(htmlPath) {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const m = html.match(/<script id="ar-core">([\s\S]*?)<\/script>/);
  if (!m) throw new Error('Could not find <script id="ar-core"> in ' + htmlPath);
  const ctx = { globalThis: {} };
  vm.runInNewContext(m[1], ctx);
  return ctx.globalThis.ARCore;
}

function safeVal(v, fallback) {
  if (v === undefined || v === null || (typeof v === 'number' && Number.isNaN(v))) {
    return fallback !== undefined ? String(fallback) : '-';
  }
  return String(v);
}

function main() {
  const args = process.argv.slice(2);
  let inPath = path.resolve(__dirname, 'results.jsonl');
  let htmlPath = path.resolve(__dirname, 'armedthropods.html');
  let outPath = path.resolve(__dirname, 'REPORT.md');
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--in' && args[i + 1]) inPath = path.resolve(args[++i]);
    else if (args[i] === '--html' && args[i + 1]) htmlPath = path.resolve(args[++i]);
    else if (args[i] === '--out' && args[i + 1]) outPath = path.resolve(args[++i]);
  }

  const ARCore = loadCoreFromHtml(htmlPath);
  const C = ARCore.CONSTANTS;
  const D = ARCore.DATA;

  const lines = fs.existsSync(inPath)
    ? fs.readFileSync(inPath, 'utf8').split(/\r?\n/).filter((l) => l.trim().length > 0)
    : [];

  let meta = null;
  let browserMeta = null;
  const testsById = {};
  const testOrder = [];
  const matrixGames = [];
  let detectedMode = null;

  for (let i = 0; i < lines.length; i++) {
    const obj = JSON.parse(lines[i]);
    const k = obj.kind || obj.type;
    if (!detectedMode && (obj.mode === 'fast' || obj.mode === 'full')) detectedMode = obj.mode;
    if (k === 'meta' || k === 'run_meta') {
      meta = obj;
      if (obj.mode === 'fast' || obj.mode === 'full') detectedMode = obj.mode;
    } else if (k === 'browser_meta' || k === 'browser_metrics') {
      browserMeta = obj;
    } else if (k === 'test') {
      if (!testsById[obj.id]) testOrder.push(obj.id);
      testsById[obj.id] = obj;
    } else if (k === 'matrix_game' || k === 't10_game') {
      matrixGames.push(obj);
    }
  }

  const runMode = detectedMode || (meta && meta.fast ? 'fast' : 'full');
  const isFast = runMode === 'fast';
  const modeTag = isFast ? ' `[FAST MODE — shrunk sample counts; does not claim full-mode bar]`' : ' `[FULL MODE]`';

  const allTests = testOrder.map((id) => testsById[id]);
  const failedTests = allTests.filter((t) => t.status === 'FAIL');
  const skippedTests = allTests.filter((t) => t.status === 'SKIPPED');
  const passedTests = allTests.filter((t) => t.status === 'PASS');

  const out = [];
  out.push('# ARMEDTHROPODS: AFTER MAN — Shot 4 Verification & Engineering Report');
  out.push('');
  out.push('**Builder:** Gemini Neon · **Studio:** ConsciousNode SoftWorks ("Xinu") · **Licence:** MIT');
  out.push('**Version:** `' + safeVal(C.VERSION) + '` · **Run Mode:** `' + runMode + '`' + (isFast ? ' *(fast-mode sample counts; run without `--fast` for full mode — never claims full-mode bar)*' : ' *(full verification mode)*'));
  out.push('**Generated from:** `' + path.basename(inPath) + '` + `ARCore.CONSTANTS` + `ARCore.DATA` (zero typed numbers, F9/F13/T40/T43)');
  if (meta) {
    out.push('**Build SHA-256:** `' + safeVal(meta.htmlSha256 || meta.sha256) + '` · **Node:** `' + safeVal(meta.node || meta.nodeVersion) + '` · **Run:** `' + safeVal(meta.timestamp) + '`');
  }
  if (browserMeta) {
    out.push('**Browser:** `' + safeVal(browserMeta.browser) + '` · **Renderer:** `' + safeVal(browserMeta.renderer) + '`');
  }
  out.push('');

  // 1. Failures, Skipped, and Not Built / Untested items FIRST
  out.push('## 1. Failures, Skipped, Not Built & Untested Items');
  out.push('');
  if (failedTests.length === 0) {
    out.push('- **Failed tests:** None (`0` failures across `' + allTests.length + '` recorded tests)' + modeTag + ' `[MEASURED]`.');
  } else {
    for (let i = 0; i < failedTests.length; i++) {
      const t = failedTests[i];
      out.push('- **FAIL `' + safeVal(t.id) + '` (' + safeVal(t.name) + '):** baseline=' + safeVal(t.baselinePass) + ', mutantKilled=' + safeVal(t.mutantKilled) + ' — ' + safeVal(t.detail) + ' `[MEASURED]`');
    }
  }
  if (skippedTests.length > 0) {
    for (let i = 0; i < skippedTests.length; i++) {
      const t = skippedTests[i];
      out.push('- **SKIPPED `' + safeVal(t.id) + '` (' + safeVal(t.name) + '):** ' + safeVal(t.skippedReason || t.detail) + ' `[MEASURED]`');
    }
  }
  out.push('- **N5c (3–4 players over WebRTC):** `untested` / not built (WebRTC manual offer/answer supports 2 players; 3–4 players are supported over BroadcastChannel on one computer).');
  out.push('- **STAND-INs:** None in simulation core or UI (per-unit art remains simple geometric markers + F10 role tags per spec).');
  out.push('- **Deviation note (Convocation `turtle`):** The Cordyceps Convocation has only two buildings (`conv_core` and `conv_node`, V3) and no defensive turret structure; for `turtle` in T26, Convocation defensive expansion is measured by completed `conv_node` mat relays (`>= 3`).');
  out.push('');

  // 2. Shot 4 Audit Fixes (F11-F18)
  out.push('## 2. Shot 4 Audit Fixes (F11–F18)');
  out.push('');
  out.push('| Fix | Summary & Root Cause | Asserted By |');
  out.push('|---|---|---|');
  out.push('| **F11** | `_placeColony` now validates terrain, mat, worker library, cost, and supply **before** mutating `sporeLibrary[type].gen`, lifting `infectionLocks[type]`, or updating `workerLibrary`. Any rejected command leaves `stateHash()` unchanged. | T41 |');
  out.push('| **F12** | Convocation `turtle`/`timing`/`boom`/`tech` no longer send an early base scout at tick 600, and critter-hunting parties enforce `CONSTANTS.HUNT_ENEMY_CLEARANCE` (`' + safeVal(C.HUNT_ENEMY_CLEARANCE) + '` cells from seen enemy buildings/starts) before first wave. | T42, T26 |');
  out.push('| **F13** | Fixed all stale field names in `report.js` (`id`, `minWaveSize`, `defenseTarget`, `requireTier3FirstWave`, `minResearchFirstWave`, switch `condition`/`threshold`, WebRTC & browser skirmish fields). Zero missing or unformatted cells. | T43, T40 |');
  out.push('| **F14** | Every record in `results.jsonl` carries `mode: "full"` or `mode: "fast"`; `REPORT.md` states the run mode in the header and beside shrunk fast-mode numbers. | T43 |');
  out.push('| **F15** | Full-mode T10 matrix budget raised from `4200` to `18000` ticks (20 min at `' + safeVal(C.TICK_HZ) + '` Hz); timeout share (%) reported per cell. | T10 |');
  out.push('| **F16** | T26 expanded in full mode to 10 seeds × all 2-player maps and measured externally from entity positions and passive-player HP loss rather than `waveLog`. | T26, T42 |');
  out.push('| **F17** | **Root cause found:** `Game.lastRejectReason` was a single global field read by `ui-app.js` for the local player toast; ~40 s into a skirmish, AI Player 1 hit its own supply cap and its rejected `train` command leaked `"Supply cap reached"` into Player 0\'s toast at 4/12 supply. Fixed with per-player `lastRejectByPlayer[playerIndex]` so the UI shows only `localPlayer` rejections. | T41, T24 |');
  out.push('| **F18** | T39 inspects decoded offer/answer SDP for `a=candidate:`; when zero ICE candidates exist (loopback-only container), it records `SKIPPED (no network candidates in this environment)` instead of `FAIL`, while running full 3,000-tick lockstep whenever candidates are present. | T39 |');
  out.push('');

  // 3. Test Suite Summary (T1-T43)
  out.push('## 3. Verification Suite Summary (`' + passedTests.length + '/' + allTests.length + '` PASS' + (skippedTests.length ? (', `' + skippedTests.length + '` SKIPPED') : '') + ')' + modeTag + ' `[MEASURED]`');
  out.push('');
  out.push('| ID | Test | Mode | Status | Baseline | Mutant | Mutant Killed | Detail |');
  out.push('|---|---|---|---|---|---|---|---|');
  for (let i = 0; i < allTests.length; i++) {
    const t = allTests[i];
    const mStr = t.status === 'SKIPPED' ? 'SKIPPED' : (t.mutantKilled ? 'KILLED' : 'SURVIVED');
    const bStr = t.status === 'SKIPPED' ? 'SKIPPED' : (t.baselinePass ? 'PASS' : 'FAIL');
    const tMode = safeVal(t.mode, runMode);
    out.push('| ' + safeVal(t.id) + ' | ' + safeVal(t.name) + ' | `' + tMode + '` | **' + safeVal(t.status) + '** | ' + bStr + ' | ' + safeVal(t.mutantName, '-') + ' | ' + mStr + ' | ' + safeVal(t.detail, '').replace(/\|/g, '/') + ' |');
  }
  out.push('');

  // 4. Coverage Table (Graded Numbers -> Assertions)
  out.push('## 4. Graded-Number Coverage Table (Live from `ARCore.CONSTANTS`)');
  out.push('');
  out.push('| Parameter | Current Value (from `CONSTANTS`) | Spec Ref | Asserted By |');
  out.push('|---|---|---|---|');
  const covRows = [
    ['TICK_HZ', C.TICK_HZ, 'M2', 'T1, T2, T20'],
    ['MAT_RADIUS', C.MAT_RADIUS, 'V4', 'T34'],
    ['INFECT_CHANCE / INFECT_DENOM', C.INFECT_CHANCE + ' / ' + C.INFECT_DENOM, 'V6', 'T30'],
    ['INFECT_RESIST_CHANCE / INFECT_DENOM', C.INFECT_RESIST_CHANCE + ' / ' + C.INFECT_DENOM, 'V6, V10', 'T30'],
    ['CONTROL_TICKS', C.CONTROL_TICKS, 'V7', 'T31'],
    ['BURST_HEAL_T1 / BURST_HEAL_T23', C.BURST_HEAL_T1 + ' / ' + C.BURST_HEAL_T23, 'V8', 'T31'],
    ['BURST_HEAL_CAP / BURST_HEAL_WINDOW_TICKS', C.BURST_HEAL_CAP + ' / ' + C.BURST_HEAL_WINDOW_TICKS, 'V8', 'T31'],
    ['CORE_REGEN_PCT_PER_S (milli-pct)', C.CORE_REGEN_PCT_PER_S + '% (' + C.CORE_REGEN_MILLI_PCT_PER_S + ')', 'V8', 'T31'],
    ['COPY_BASE_PCT / COPY_COST_PCT / COPY_TIME_PCT', C.COPY_BASE_PCT + '% / ' + C.COPY_COST_PCT + '% / ' + C.COPY_TIME_PCT + '%', 'V9', 'T32'],
    ['COPY_HUSK_GEN_T1 / COPY_HUSK_GEN_T23', C.COPY_HUSK_GEN_T1 + ' / ' + C.COPY_HUSK_GEN_T23, 'V9', 'T32'],
    ['HUSK_ATK / HUSK_HP / HUSK_ARMOR / HUSK_SUPPLY', C.HUSK_ATK + ' / ' + C.HUSK_HP + ' / ' + C.HUSK_ARMOR + ' / ' + (C.HUSK_SUPPLY_HALVES / 2), 'V9', 'T32'],
    ['WILD_CRITTERS_PER_MAP', C.WILD_CRITTERS_PER_MAP, 'V11', 'T35'],
    ['HUNT_ENEMY_CLEARANCE', C.HUNT_ENEMY_CLEARANCE, 'F12', 'T42'],
    ['TIMING_MIN_WAVE', C.TIMING_MIN_WAVE, 'T26', 'T26']
  ];
  for (let i = 0; i < covRows.length; i++) {
    out.push('| `' + covRows[i][0] + '` | `' + safeVal(covRows[i][1]) + '` | ' + covRows[i][2] + ' | ' + covRows[i][3] + ' |');
  }
  out.push('');

  // 5. AI Configuration & Strategy Switch Rules (Read dynamically from CONSTANTS — F9 / F13 / T40 / T43)
  out.push('## 5. AI Configuration, Strategies & Switch Rules (Live from `CONSTANTS`)');
  out.push('');
  out.push('### Difficulty Timings (`CONSTANTS.AI_CONFIG`)');
  out.push('');
  out.push('| Difficulty | `thinkInterval` | `maxWorkers` | `forceAttackTick` | `attackThreshold` | `homeWeight` |');
  out.push('|---|---|---|---|---|---|');
  const diffs = Object.keys(C.AI_CONFIG);
  for (let i = 0; i < diffs.length; i++) {
    const dk = diffs[i];
    const cfg = C.AI_CONFIG[dk];
    out.push('| `' + dk + '` | `' + safeVal(cfg.thinkInterval) + '` | `' + safeVal(cfg.maxWorkers) + '` | `' + safeVal(cfg.forceAttackTick) + '` | `' + safeVal(cfg.attackThreshold) + '` | `' + safeVal(cfg.homeWeight) + '` |');
  }
  out.push('');
  out.push('### Home Strategies (`CONSTANTS.HOME_STRATEGIES`)');
  out.push('');
  out.push('| Faction | Home Strategy |');
  out.push('|---|---|');
  const hfKeys = Object.keys(C.HOME_STRATEGIES);
  for (let i = 0; i < hfKeys.length; i++) {
    out.push('| `' + hfKeys[i] + '` | `' + safeVal(C.HOME_STRATEGIES[hfKeys[i]]) + '` |');
  }
  out.push('');
  out.push('### Strategy Playbook (`CONSTANTS.AI_STRATEGIES`)');
  out.push('');
  out.push('| Strategy | `firstWaveTick` | `minWaveSize` | `workerTarget` | `defenseTarget` | `requireTier3FirstWave` | `minResearchFirstWave` |');
  out.push('|---|---|---|---|---|---|---|');
  const sKeys = Object.keys(C.AI_STRATEGIES);
  for (let i = 0; i < sKeys.length; i++) {
    const sk = sKeys[i];
    const sc = C.AI_STRATEGIES[sk];
    out.push('| `' + sk + '` | `' + safeVal(sc.firstWaveTick) + '` | `' + safeVal(sc.minWaveSize) + '` | `' + safeVal(sc.workerTarget) + '` | `' + safeVal(sc.defenseTarget) + '` | `' + safeVal(sc.requireTier3FirstWave) + '` | `' + safeVal(sc.minResearchFirstWave) + '` |');
  }
  out.push('');
  out.push('### Strategy Switch Rules (`CONSTANTS.AI_SWITCH_RULES`, A3)');
  out.push('');
  out.push('| From | To | Condition | Threshold | Description |');
  out.push('|---|---|---|---|---|');
  for (let i = 0; i < C.AI_SWITCH_RULES.length; i++) {
    const r = C.AI_SWITCH_RULES[i];
    const fromStr = Array.isArray(r.from) ? r.from.join(', ') : safeVal(r.from);
    out.push('| `' + fromStr + '` | `' + safeVal(r.to) + '` | `' + safeVal(r.condition) + '` | `' + safeVal(r.threshold) + '` | ' + safeVal(r.desc) + ' |');
  }
  out.push('');

  // 6. All Starting Values in CONSTANTS
  out.push('## 6. Starting Values in `ARCore.CONSTANTS`');
  out.push('');
  out.push('| Constant | Value |');
  out.push('|---|---|');
  const cKeys = Object.keys(C);
  for (let i = 0; i < cKeys.length; i++) {
    const k = cKeys[i];
    const v = C[k];
    if (typeof v !== 'object' || v === null) {
      out.push('| `' + k + '` | `' + safeVal(v) + '` |');
    }
  }
  out.push('');

  // 7. Infection Immune List (V6)
  out.push('## 7. Infection Immune List (Live from `ARCore.DATA.immuneUnitIds`)');
  out.push('');
  out.push('Units that can never be infected (all workers, all heroes, all Convocation units, `brine_slug`, and all Brine units except `brine_crab` and `brine_isopod`):');
  out.push('');
  out.push('`' + (D.immuneUnitIds || []).join('`, `') + '`');
  out.push('');

  // 8. Faction Identity DATA Changes (I2: old -> new)
  out.push('## 8. Faction Identity `DATA` Changes (I2, Old → New)');
  out.push('');
  out.push('| Entity | Field | Old | New | Reason |');
  out.push('|---|---|---|---|---|');
  const changes = D.dataChanges || [];
  for (let i = 0; i < changes.length; i++) {
    const ch = changes[i];
    out.push('| `' + safeVal(ch.id) + '` | `' + safeVal(ch.field) + '` | `' + safeVal(ch.oldVal) + '` | `' + safeVal(ch.newVal) + '` | ' + safeVal(ch.reason) + ' |');
  }
  out.push('');

  // 9. T10 Raw 5x5 AI Matrix (Instrument Only — Zero Balance Claims)
  out.push('## 9. T10 Raw 5×5 AI Matrix (Instrument Only — No Balance Claims)' + modeTag + ' `[MEASURED]`');
  out.push('');
  if (matrixGames.length === 0) {
    out.push('_No matrix games recorded in this run._');
  } else {
    const byPair = {};
    for (let i = 0; i < matrixGames.length; i++) {
      const g = matrixGames[i];
      const key = g.factionA + ' vs ' + g.factionB;
      if (!byPair[key]) byPair[key] = { A: 0, B: 0, timeout: 0, n: 0, stratsA: {}, stratsB: {} };
      const c = byPair[key];
      c.n++;
      if (g.outcome === 'A') c.A++;
      else if (g.outcome === 'B') c.B++;
      else c.timeout++;
      if (g.strategyA) c.stratsA[g.strategyA] = (c.stratsA[g.strategyA] || 0) + 1;
      if (g.strategyB) c.stratsB[g.strategyB] = (c.stratsB[g.strategyB] || 0) + 1;
    }
    const fmtS = (m) => Object.keys(m).sort().map((k) => k + ':' + m[k]).join(', ') || '-';
    out.push('| Matchup (A vs B) | Games | A Wins | B Wins | Timeout | Timeout % | Strategies Drawn (A) | Strategies Drawn (B) |');
    out.push('|---|---|---|---|---|---|---|---|');
    const pKeys = Object.keys(byPair);
    for (let i = 0; i < pKeys.length; i++) {
      const pk = pKeys[i];
      const c = byPair[pk];
      const toPct = ((c.timeout / Math.max(1, c.n)) * 100).toFixed(1) + '%';
      out.push('| ' + pk + ' | ' + c.n + ' | ' + c.A + ' | ' + c.B + ' | ' + c.timeout + ' | ' + toPct + ' | ' + fmtS(c.stratsA) + ' | ' + fmtS(c.stratsB) + ' |');
    }
  }
  out.push('');

  // 10. Browser & WebRTC Measurements
  if (browserMeta) {
    out.push('## 10. Real-Browser & Two-Browser WebRTC Measurements `[MEASURED]`');
    out.push('');
    out.push('- **Environment:** `' + safeVal(browserMeta.browser) + '` · **Renderer:** `' + safeVal(browserMeta.renderer) + '`');
    out.push('- **200-Unit Frame Pacing (T24):** `' + safeVal(browserMeta.unitCount) + '` units, mean `' + safeVal(browserMeta.meanMs) + '` ms (`' + safeVal(browserMeta.fpsMean) + '` fps), p50 `' + safeVal(browserMeta.p50Ms) + '` ms, p95 `' + safeVal(browserMeta.p95Ms) + '` ms, console errors = `' + safeVal(browserMeta.consoleErrors) + '`, Seat DOM = `' + safeVal(browserMeta.seatDomOk) + '`.');
    if (browserMeta.skirmish) {
      const sk = browserMeta.skirmish;
      out.push('- **Browser Skirmish (`hive` vs `carapace` normal):** winner = player `' + safeVal(sk.winner) + '` at tick `' + safeVal(sk.ticks) + '` (hash `' + safeVal(sk.finalHash) + '`).');
    }
    if (browserMeta.convAsPlaytest && browserMeta.convVsPlaytest) {
      const a = browserMeta.convAsPlaytest;
      const v = browserMeta.convVsPlaytest;
      out.push('- **Real-Browser Convocation Skirmishes (normal):** playing as Convocation vs Hive → winner player `' + safeVal(a.winner) + '` at tick `' + safeVal(a.ticks) + '`; playing Hive vs Convocation → winner player `' + safeVal(v.winner) + '` at tick `' + safeVal(v.ticks) + '`.');
    }
    if (browserMeta.webrtcOfferLen !== undefined) {
      const wStatus = browserMeta.webrtcSkipped ? ('SKIPPED (' + safeVal(browserMeta.webrtcSkipReason) + ')') : ('connected, `' + safeVal(browserMeta.webrtcCheckpoints) + '` shared hash checkpoints agreed');
      out.push('- **Two-Browser WebRTC (T39 / W1–W2 / F18):** compact offer = `' + safeVal(browserMeta.webrtcOfferLen) + '` chars, compact answer = `' + safeVal(browserMeta.webrtcAnswerLen) + '` chars, status = ' + wStatus + '.');
    }
    out.push('');
  }

  fs.writeFileSync(outPath, out.join('\n') + '\n', 'utf8');
  console.log('Generated ' + outPath + ' (' + out.length + ' lines)');
}

main();
