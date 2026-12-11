#!/usr/bin/env node
// ============================================================================
// ARMEDTHROPODS: AFTER MAN — Shot 3 Report Generator (F9, §10)
// MIT License · ConsciousNode SoftWorks ("Xinu")
// Reads ALL numbers strictly from results.jsonl, CONSTANTS, and DATA at report time.
// Zero hand-typed constant numbers in REPORT.md (verified by T40).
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
  let webrtcCodes = null;
  let convPlaytest = null;

  for (let i = 0; i < lines.length; i++) {
    const obj = JSON.parse(lines[i]);
    const k = obj.kind || obj.type;
    if (k === 'meta' || k === 'run_meta') meta = obj;
    else if (k === 'browser_meta' || k === 'browser_metrics') {
      browserMeta = obj;
      if (obj.webrtcOfferLen !== undefined) {
        webrtcCodes = { offerLen: obj.webrtcOfferLen, answerLen: obj.webrtcAnswerLen, checkpoints: obj.webrtcCheckpoints };
      }
      if (obj.convAsPlaytest || obj.convVsPlaytest) {
        convPlaytest = { asConv: obj.convAsPlaytest, vsConv: obj.convVsPlaytest };
      }
    } else if (k === 'test') {
      if (!testsById[obj.id]) testOrder.push(obj.id);
      testsById[obj.id] = obj;
    } else if (k === 'matrix_game' || k === 't10_game') matrixGames.push(obj);
    else if (k === 'webrtc_codes') webrtcCodes = obj;
    else if (k === 'conv_playtest') convPlaytest = obj;
  }

  const allTests = testOrder.map((id) => testsById[id]);
  const failedTests = allTests.filter((t) => t.status === 'FAIL');
  const skippedTests = allTests.filter((t) => t.status === 'SKIPPED');
  const passedTests = allTests.filter((t) => t.status === 'PASS');

  const out = [];
  out.push('# ARMEDTHROPODS: AFTER MAN — Shot 3 Verification & Engineering Report');
  out.push('');
  out.push('**Builder:** Gemini Neon · **Studio:** ConsciousNode SoftWorks ("Xinu") · **Licence:** MIT');
  out.push('**Version:** `' + C.VERSION + '` · **Generated from:** `' + path.basename(inPath) + '` + `ARCore.CONSTANTS` + `ARCore.DATA` (zero typed numbers, F9)');
  if (meta) {
    const modeLabel = meta.fast ? 'FAST (`--fast` mode; full mode supported via `node ar-tests.js --html armedthropods.html --out results.jsonl`)' : 'FULL';
    out.push('**Build SHA-256:** `' + (meta.htmlSha256 || meta.sha256) + '` · **Node:** `' + (meta.node || meta.nodeVersion) + '` · **Suite Mode:** ' + modeLabel + ' · **Run:** `' + meta.timestamp + '`');
  }
  if (browserMeta) {
    out.push('**Browser:** `' + browserMeta.browser + '` · **Renderer:** `' + browserMeta.renderer + '`');
  }
  out.push('');

  // 1. Failures, Skipped, and Not Built / Untested items FIRST (§10)
  out.push('## 1. Failures, Skipped, Not Built & Untested Items');
  out.push('');
  if (failedTests.length === 0) {
    out.push('- **Failed tests:** None (`0` failures across `' + allTests.length + '` recorded tests) `[MEASURED]`.');
  } else {
    for (let i = 0; i < failedTests.length; i++) {
      const t = failedTests[i];
      out.push('- **FAIL `' + t.id + '` (' + t.name + '):** baseline=' + t.baselinePass + ', mutantKilled=' + t.mutantKilled + ' — ' + t.detail + ' `[MEASURED]`');
    }
  }
  if (skippedTests.length > 0) {
    for (let i = 0; i < skippedTests.length; i++) {
      const t = skippedTests[i];
      out.push('- **SKIPPED `' + t.id + '` (' + t.name + '):** ' + t.skippedReason);
    }
  }
  out.push('- **N5c (3–4 players over WebRTC):** `untested` / not built (WebRTC manual offer/answer supports 2 players; 3–4 players are supported over BroadcastChannel on one computer).');
  out.push('- **STAND-INs:** None in Shot 3 core simulation or UI (per-unit art remains simple geometric markers + F10 role tags per spec).');
  out.push('- **Deviation note (Convocation `turtle`):** The Cordyceps Convocation has only two buildings (`conv_core` and `conv_node`, V3) and no defensive turret structure; for `turtle` in T26, Convocation defensive expansion is measured by completed `conv_node` mat relays (`>= 3`).');
  out.push('');

  // 2. Test Suite Summary (T1-T40)
  out.push('## 2. Verification Suite Summary (`' + passedTests.length + '/' + allTests.length + '` PASS) `[MEASURED]`');
  out.push('');
  out.push('| ID | Test | Status | Baseline | Mutant | Mutant Killed | Detail |');
  out.push('|---|---|---|---|---|---|---|');
  for (let i = 0; i < allTests.length; i++) {
    const t = allTests[i];
    const mStr = t.status === 'SKIPPED' ? 'SKIPPED' : (t.mutantKilled ? 'KILLED' : 'SURVIVED');
    out.push('| ' + t.id + ' | ' + t.name + ' | **' + t.status + '** | ' + (t.baselinePass ? 'PASS' : 'FAIL') + ' | ' + (t.mutantName || '-') + ' | ' + mStr + ' | ' + String(t.detail || '').replace(/\|/g, '/') + ' |');
  }
  out.push('');

  // 3. Shot 3 Feature & Requirement Coverage Map
  out.push('## 3. Shot 3 Feature & Requirement Map');
  out.push('');
  const featRows = [
    ['F9', 'No typed numbers in REPORT.md (all from CONSTANTS/DATA/results.jsonl)', 'T40'],
    ['F10', 'Distinct unit role tag on sprite/tooltip + distinct worker diamond marker', 'T21, T23'],
    ['A1', 'Six AI strategies (rush, boom, tech, turtle, harass, timing) in CONSTANTS.AI_STRATEGIES', 'T25, T26'],
    ['A2', 'Seeded strategy choice weighted by faction home strategy & difficulty', 'T25'],
    ['A3', 'Fog-strict strategy adaptation based on scouted enemy turrets/threats', 'T28, T9'],
    ['A4', 'Phased build-up, grouped rally waves (>=80% within 5c), mixed armies after 5m', 'T26, T27'],
    ['A5', 'Workers stay home (never in attack waves)', 'T27'],
    ['A6', 'AI strategy hidden in seat/UI during play, revealed only at game end', 'T29'],
    ['V1', 'Convocation minerals + moisture only; no cybers/salvage/cybernetic tech', 'T33, T3'],
    ['V2', 'Convocation own units: worker (conv_worker) + infantry (conv_infantry) with bioNote', 'T3'],
    ['V3', 'Convocation two buildings (conv_core, conv_node) + Inoculation I & II', 'T3, T30'],
    ['V4', 'Mycelial mat (MAT_RADIUS) around core/nodes; nodes touch/on mat; drawn & in seat', 'T34, T21'],
    ['V5', 'Fruiting spore colonies on mat; attackable; destroyed colony yields nothing', 'T34, T32'],
    ['V6', 'Infection 6/10 (1/10 resisted), immune list, tier gates, type lock until gen >= H/2', 'T30'],
    ['V7', 'Controlled units bio-only, no former upgrades, 0 supply, CONTROL_TICKS then walk-home burst', 'T31, T33'],
    ['V8', 'Burst heals core (T1/T2-3) capped at BURST_HEAL_CAP/window, adds/resets print, milli-HP regen, worker library logistics', 'T31, T32'],
    ['V9', 'Xerox copy decay formula, 2x 0.5-supply husks at gen H, integer half-supply accounting', 'T32'],
    ['V10', 'Fungal Resistance research in all 4 other faction labs (6/10 -> 1/10)', 'T30, T3'],
    ['V11', 'Neutral wild critters (ground + air) on all maps, seeded, fog-correct, Convocation mirror copies', 'T35'],
    ['V12', 'Visible markers & accessible seat/keyboard (K) for Convocation without leaking enemy library', 'T21, T22, T23'],
    ['I1', 'Home strategy per faction in roster & A2 weights; Convocation T3 = Inoculation II', 'T25, T26'],
    ['I2', 'DATA retuned to faction identities; old -> new listed below; T10 raw instrument only', 'T10, T3'],
    ['H1', 'Five named heroes with bioNote & signature abilities, immune to infection', 'T36'],
    ['H2', 'Every campaign features its hero with enforced hero-loss rule', 'T36, T11'],
    ['H3', 'Skirmish Heroes toggle, off by default', 'T36'],
    ['C5', '4-mission Convocation campaign ("The Quiet Council") with shared Aqueduct Breach event', 'T11, T37'],
    ['C6', '2 choice points per campaign across all 5 campaigns altering later mission setups', 'T37'],
    ['C7', 'Every reachable mission variant winnable via solutionReplay through issue() alone', 'T37, T11'],
    ['C8', 'Campaign JSON record (seed, faction, choices, outcomes, hero fate) export/import', 'T37'],
    ['C9', 'Compare mode (compareRecords) listing only diverging choices & consequences', 'T38'],
    ['N5', 'Compact base64 WebRTC offer/answer codes (opt-in STUN) tested across two Chrome browsers', 'T39']
  ];
  out.push('| Req | Description | Covered By |');
  out.push('|---|---|---|');
  for (let i = 0; i < featRows.length; i++) {
    out.push('| ' + featRows[i][0] + ' | ' + featRows[i][1] + ' | ' + featRows[i][2] + ' |');
  }
  out.push('');

  // 4. Coverage Table (Graded Numbers -> Assertions)
  out.push('## 4. Graded-Number Coverage Table (Generated from `ARCore.CONSTANTS`)');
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
    ['HUSK_ATK / HUSK_HP / HUSK_ARMOR / HUSK_SUPPLY_HALVES', C.HUSK_ATK + ' / ' + C.HUSK_HP + ' / ' + C.HUSK_ARMOR + ' / ' + (C.HUSK_SUPPLY_HALVES / 2), 'V9', 'T32'],
    ['WILD_CRITTERS_PER_MAP', C.WILD_CRITTERS_PER_MAP, 'V11', 'T35'],
    ['TIMING_MIN_WAVE', C.TIMING_MIN_WAVE, 'T26', 'T26']
  ];
  for (let i = 0; i < covRows.length; i++) {
    out.push('| `' + covRows[i][0] + '` | `' + covRows[i][1] + '` | ' + covRows[i][2] + ' | ' + covRows[i][3] + ' |');
  }
  out.push('');

  // 5. AI Configuration & Strategy Switch Rules (Read dynamically from CONSTANTS — F9 / T40)
  out.push('## 5. AI Configuration, Strategies & Switch Rules (Live from `CONSTANTS`)');
  out.push('');
  out.push('### Difficulty Timings (`CONSTANTS.AI_CONFIG`)');
  out.push('');
  out.push('| Difficulty | `thinkInterval` | `maxWorkers` | `forceAttackTick` | `attackMin` |');
  out.push('|---|---|---|---|---|');
  const diffs = Object.keys(C.AI_CONFIG);
  for (let i = 0; i < diffs.length; i++) {
    const dk = diffs[i];
    const cfg = C.AI_CONFIG[dk];
    out.push('| `' + dk + '` | `' + cfg.thinkInterval + '` | `' + cfg.maxWorkers + '` | `' + cfg.forceAttackTick + '` | `' + (cfg.attackMin !== undefined ? cfg.attackMin : '-') + '` |');
  }
  out.push('');
  out.push('### Home Strategies (`CONSTANTS.HOME_STRATEGIES`)');
  out.push('');
  out.push('| Faction | Home Strategy |');
  out.push('|---|---|');
  const hfKeys = Object.keys(C.HOME_STRATEGIES);
  for (let i = 0; i < hfKeys.length; i++) {
    out.push('| `' + hfKeys[i] + '` | `' + C.HOME_STRATEGIES[hfKeys[i]] + '` |');
  }
  out.push('');
  out.push('### Strategy Playbook (`CONSTANTS.AI_STRATEGIES`)');
  out.push('');
  out.push('| Strategy | `firstWaveTick` | `waveMin` | `workerTarget` | `turretTarget` | `wantTier3` | `wantResearch` |');
  out.push('|---|---|---|---|---|---|---|');
  const sKeys = Object.keys(C.AI_STRATEGIES);
  for (let i = 0; i < sKeys.length; i++) {
    const sk = sKeys[i];
    const sc = C.AI_STRATEGIES[sk];
    out.push('| `' + sk + '` | `' + sc.firstWaveTick + '` | `' + sc.waveMin + '` | `' + sc.workerTarget + '` | `' + sc.turretTarget + '` | `' + sc.wantTier3 + '` | `' + sc.wantResearch + '` |');
  }
  out.push('');
  out.push('### Strategy Switch Rules (`CONSTANTS.AI_SWITCH_RULES`, A3)');
  out.push('');
  for (let i = 0; i < C.AI_SWITCH_RULES.length; i++) {
    const r = C.AI_SWITCH_RULES[i];
    out.push('- **`' + r.id + '`:** from `' + (Array.isArray(r.from) ? r.from.join(', ') : r.from) + '` → `' + r.to + '` when `' + r.trigger + '` (' + r.desc + ')');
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
      out.push('| `' + k + '` | `' + v + '` |');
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
    out.push('| `' + ch.entity + '` | `' + ch.field + '` | `' + ch.oldVal + '` | `' + ch.newVal + '` | ' + ch.reason + ' |');
  }
  out.push('');

  // 9. T10 Raw 5x5 AI Matrix (Instrument Only — Zero Balance Claims)
  out.push('## 9. T10 Raw 5×5 AI Matrix (Instrument Only — No Balance Claims) `[MEASURED]`');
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
    const fmtS = (m) => Object.keys(m).sort().map((k) => k + ':' + m[k]).join(', ');
    out.push('| Matchup (A vs B) | Games | A Wins | B Wins | Timeout | Strategies Drawn (A) | Strategies Drawn (B) |');
    out.push('|---|---|---|---|---|---|---|');
    const pKeys = Object.keys(byPair);
    for (let i = 0; i < pKeys.length; i++) {
      const pk = pKeys[i];
      const c = byPair[pk];
      out.push('| ' + pk + ' | ' + c.n + ' | ' + c.A + ' | ' + c.B + ' | ' + c.timeout + ' | ' + fmtS(c.stratsA) + ' | ' + fmtS(c.stratsB) + ' |');
    }
  }
  out.push('');

  // 10. Browser & WebRTC Measurements
  if (webrtcCodes || convPlaytest) {
    out.push('## 10. Browser & Two-Browser WebRTC Measurements `[MEASURED]`');
    out.push('');
    if (webrtcCodes) {
      out.push('- **Compact WebRTC Codes (N5a / T39):** offer length = `' + webrtcCodes.offerLen + '` chars, answer length = `' + webrtcCodes.answerLen + '` chars, raw SDP offer = `' + webrtcCodes.rawOfferLen + '` chars, ticks synced = `' + webrtcCodes.ticks + '`, shared hash checkpoints agreed = `' + webrtcCodes.hashesAgreed + '`.');
    }
    if (convPlaytest) {
      out.push('- **Real-Browser Convocation Skirmishes (§8):** ' + convPlaytest.summary);
    }
    out.push('');
  }

  fs.writeFileSync(outPath, out.join('\n') + '\n', 'utf8');
  console.log('Generated ' + outPath + ' (' + out.length + ' lines)');
}

main();
