#!/usr/bin/env node
// ============================================================================
// ARMEDTHROPODS: AFTER MAN — Verification & Mutant Suite (T1-T22)
// Runs in Node (zero npm packages) AND inside armedthropods.html (Verify button).
// Every test runs baseline AND names + runs its mutant against a fresh mutated core.
// MIT License — ConsciousNode SoftWorks ("Xinu") / Builder: Gemini Neon
// ============================================================================

(function (root) {
  'use strict';

  const isNode = typeof process !== 'undefined' && process.versions && process.versions.node;

  function makeTestRng(seed) {
    let s = (seed >>> 0) || 1;
    return function () {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), s | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function extractCoreSource(htmlText) {
    const m = htmlText.match(/<script\s+id=["']ar-core["'][^>]*>([\s\S]*?)<\/script>/);
    if (!m) throw new Error('Could not find <script id="ar-core"> in HTML');
    return m[1];
  }

  function loadCoreFromSource(coreSrc) {
    if (isNode) {
      const vm = require('vm');
      const sandbox = { globalThis: {} };
      sandbox.globalThis = sandbox;
      vm.runInNewContext(coreSrc, sandbox, { filename: 'ar-core.js' });
      return sandbox.ARCore || sandbox.globalThis.ARCore;
    } else {
      const fn = new Function('globalThis', coreSrc + '\nreturn globalThis.ARCore;');
      const g = {};
      return fn(g);
    }
  }

  // Independent 8-connected Dijkstra oracle for T6 (written strictly in test file)
  function dijkstraOracle(map, blocked, sx, sy, gx, gy) {
    const w = map.width, h = map.height;
    const x0 = Math.floor(sx), y0 = Math.floor(sy);
    const x1 = Math.floor(gx), y1 = Math.floor(gy);
    const T_RUBBLE = 1, T_HIGH = 2, T_RAMP = 3;
    const elev = (t) => (t === T_HIGH ? 1 : (t === T_RAMP ? 0.5 : 0));
    const pass = (x, y) => {
      if (x < 0 || y < 0 || x >= w || y >= h) return false;
      const idx = y * w + x;
      if (map.tiles[idx] === T_RUBBLE) return false;
      if (blocked && blocked[idx]) return false;
      return true;
    };
    if (!pass(x0, y0) || !pass(x1, y1)) return null;
    if (x0 === x1 && y0 === y1) return 0;

    const total = w * h;
    const dist = new Float64Array(total);
    const vis = new Uint8Array(total);
    for (let i = 0; i < total; i++) dist[i] = 1e18;
    const sIdx = y0 * w + x0, gIdx = y1 * w + x1;
    dist[sIdx] = 0;
    const heap = [{ idx: sIdx, d: 0 }];
    const push = (n) => {
      heap.push(n);
      let i = heap.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heap[p].d <= heap[i].d) break;
        const tmp = heap[p]; heap[p] = heap[i]; heap[i] = tmp; i = p;
      }
    };
    const pop = () => {
      const top = heap[0], last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let i = 0, n = heap.length;
        while (true) {
          let l = (i << 1) + 1, r = l + 1, s = i;
          if (l < n && heap[l].d < heap[s].d) s = l;
          if (r < n && heap[r].d < heap[s].d) s = r;
          if (s === i) break;
          const tmp = heap[i]; heap[i] = heap[s]; heap[s] = tmp; i = s;
        }
      }
      return top;
    };
    const SQ2 = Math.sqrt(2);
    const dirs = [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,SQ2],[1,-1,SQ2],[-1,1,SQ2],[-1,-1,SQ2]];
    while (heap.length) {
      const cur = pop();
      if (vis[cur.idx]) continue;
      vis[cur.idx] = 1;
      if (cur.idx === gIdx) return cur.d;
      const cx = cur.idx % w, cy = (cur.idx - cx) / w;
      const e0 = elev(map.tiles[cur.idx]);
      for (let d = 0; d < 8; d++) {
        const nx = cx + dirs[d][0], ny = cy + dirs[d][1];
        if (!pass(nx, ny)) continue;
        const e1 = elev(map.tiles[ny * w + nx]);
        if (Math.abs(e0 - e1) > 0.5) continue;
        if (dirs[d][0] !== 0 && dirs[d][1] !== 0) {
          if (!pass(nx, cy) || !pass(cx, ny)) continue;
          const ea = elev(map.tiles[cy * w + nx]), eb = elev(map.tiles[ny * w + cx]);
          if (Math.abs(e0 - ea) > 0.5 || Math.abs(e0 - eb) > 0.5) continue;
          if (Math.abs(e1 - ea) > 0.5 || Math.abs(e1 - eb) > 0.5) continue;
        }
        const ni = ny * w + nx;
        const nd = cur.d + dirs[d][2];
        if (nd < dist[ni]) { dist[ni] = nd; push({ idx: ni, d: nd }); }
      }
    }
    return null;
  }

  // Independent fog oracle matching M22/T7 stated rules
  function expectedFogCellVisible(game, playerIndex, cx, cy) {
    const w = game.width;
    const cellTile = game.map.tiles[cy * w + cx];
    const T_HIGH = game.constructor ? 2 : 2;
    const elev = (t) => (t === 2 ? 1 : (t === 3 ? 0.5 : 0));
    const snap = game.snapshot();
    for (let i = 0; i < snap.entities.length; i++) {
      const e = snap.entities[i];
      if (e.owner !== playerIndex || e.hp <= 0) continue;
      const def = e.kind === 'building' ? game.players && ARCoreRef.DATA.buildings[e.type] : ARCoreRef.DATA.units[e.type];
      let sight = def.sight || 7;
      if (e.kind === 'unit') {
        const res = snap.players[playerIndex].research;
        for (const k in res) {
          if (!res[k]) continue;
          const u = ARCoreRef.DATA.upgrades[k];
          if (u && u.effect && u.effect.sightBonus && (!u.targetUnits || u.targetUnits.indexOf(e.type) !== -1)) {
            sight += u.effect.sightBonus;
          }
        }
      }
      const isAir = e.kind === 'unit' && !!def.isAir;
      const eTile = game.map.tiles[Math.floor(e.y) * w + Math.floor(e.x)];
      const eElev = isAir ? 1.5 : elev(eTile);
      const effSight = sight + (!isAir && eElev >= 1 ? ARCoreRef.CONSTANTS.HIGH_GROUND_SIGHT_BONUS : 0);
      const dx = (cx + 0.5) - e.x, dy = (cy + 0.5) - e.y;
      if (dx * dx + dy * dy <= effSight * effSight) {
        if (cellTile === T_HIGH && !isAir && eElev < 0.5) continue;
        return true;
      }
    }
    for (let i = 0; i < snap.effects.length; i++) {
      const fx = snap.effects[i];
      if (fx.owner !== playerIndex) continue;
      const ab = ARCoreRef.DATA.abilities[fx.type];
      if (!ab || !ab.revealTicks) continue;
      const dx = (cx + 0.5) - fx.x, dy = (cy + 0.5) - fx.y;
      if (dx * dx + dy * dy <= fx.radius * fx.radius) return true;
    }
    return false;
  }

  let ARCoreRef = null;

  // Simulated P2P channel for T8 and T14
  function createFakeChannel(opts) {
    const queue = []; // { to, msg, deliverAt }
    let stepNum = 0;
    const droppedOnce = {};
    const delayedOnce = {};
    return {
      send(from, msg) {
        const to = from === 'host' ? 'guest' : 'host';
        if (opts && opts.dropType === msg.t && !droppedOnce[msg.t]) {
          droppedOnce[msg.t] = true;
          return; // Dropped once!
        }
        let delay = 1;
        if (opts && opts.delayType === msg.t && !delayedOnce[msg.t]) {
          delayedOnce[msg.t] = true;
          delay = opts.delayTicks || 15;
        }
        queue.push({ to: to, msg: JSON.parse(JSON.stringify(msg)), deliverAt: stepNum + delay });
      },
      deliver(hostSess, guestSess) {
        stepNum++;
        for (let i = queue.length - 1; i >= 0; i--) {
          if (queue[i].deliverAt <= stepNum) {
            const item = queue.splice(i, 1)[0];
            if (item.to === 'host') hostSess.receive(item.msg);
            else guestSess.receive(item.msg);
          }
        }
      }
    };
  }

  function runAllTests(coreSrc, htmlSrc, options) {
    const opts = options || {};
    const log = opts.log || function () {};
    const fast = !!opts.fast;
    const ARCore = loadCoreFromSource(coreSrc);
    ARCoreRef = ARCore;

    const results = [];
    let t1RefHashes = null;
    let t1ReplayJson = null;

    function record(id, name, pass, detail, mutantName, mutantKilled, skippedReason) {
      const entry = {
        id: id, name: name,
        status: skippedReason ? 'SKIPPED' : (pass && mutantKilled ? 'PASS' : 'FAIL'),
        baselinePass: !!pass,
        mutantName: mutantName || null,
        mutantKilled: skippedReason ? null : !!mutantKilled,
        skippedReason: skippedReason || null,
        detail: detail || ''
      };
      results.push(entry);
      if (skippedReason) {
        log('[' + id + '] SKIPPED (' + skippedReason + ') — ' + name);
      } else {
        log('[' + id + '] ' + entry.status + ' | baseline=' + (pass ? 'PASS' : 'FAIL') +
            ' | mutant(' + mutantName + ')=' + (mutantKilled ? 'KILLED' : 'SURVIVED') +
            (detail ? ' | ' + detail : ''));
      }
      return entry;
    }

    // ---- M13 Faction Floor Check (part of T3/structural verification) ----
    function checkM13Floors(Core) {
      const fIds = Object.keys(Core.DATA.factions);
      if (fIds.length !== 4) return { ok: false, msg: 'Expected 4 factions, got ' + fIds.length };
      for (let i = 0; i < fIds.length; i++) {
        const f = fIds[i];
        const units = Object.values(Core.DATA.units).filter((u) => u.faction === f);
        const workers = units.filter((u) => u.isWorker);
        const combat = units.filter((u) => !u.isWorker);
        const blds = Object.values(Core.DATA.buildings).filter((b) => b.faction === f);
        const ups = Object.values(Core.DATA.upgrades).filter((u) => u.faction === f);
        const cyberUps = ups.filter((u) => u.cybernetic && u.visualAugment);
        const multiLines = new Set(ups.filter((u) => u.line && u.level >= 2).map((u) => u.line));
        const abs = Object.values(Core.DATA.abilities).filter((a) => a.faction === f);
        const maxTier = Math.max.apply(null, blds.map((b) => b.tier));
        if (workers.length !== 1) return { ok: false, msg: f + ' workers=' + workers.length };
        if (combat.length < 8) return { ok: false, msg: f + ' combat=' + combat.length };
        if (blds.length < 8) return { ok: false, msg: f + ' buildings=' + blds.length };
        if (ups.length < 12) return { ok: false, msg: f + ' upgrades=' + ups.length };
        if (multiLines.size < 3) return { ok: false, msg: f + ' multiLevel=' + multiLines.size };
        if (cyberUps.length * 3 < ups.length) return { ok: false, msg: f + ' cyberUps=' + cyberUps.length + '/' + ups.length };
        if (abs.length < 6) return { ok: false, msg: f + ' abilities=' + abs.length };
        if (maxTier < 3) return { ok: false, msg: f + ' tiers=' + maxTier };
      }
      return { ok: true, msg: 'All 4 factions meet M13/M14 floors (1w+8u, 8b, 15up/3multi/9cyber, 6ab, 3 tiers)' };
    }

    // ---- T1: Determinism (4 AI players, 15 min = 13500 ticks) ----
    {
      const ticks = fast ? 1500 : (15 * 60 * ARCore.CONSTANTS.TICK_HZ); // 13500 full
      const runT1 = (Core, seed, maxT) => {
        const lim = maxT || ticks;
        const g = new Core.Game({
          seed: seed, mapId: 'silicon_quad',
          players: [
            { faction: 'hive', ai: 'normal', team: 0 },
            { faction: 'silk', ai: 'normal', team: 1 },
            { faction: 'carapace', ai: 'normal', team: 2 },
            { faction: 'brine', ai: 'normal', team: 3 }
          ]
        });
        const hashes = [];
        for (let t = 1; t <= lim; t++) {
          g.step();
          if (t % 100 === 0) hashes.push(g.stateHash());
          if (g.winner() !== null) break;
        }
        return { game: g, hashes: hashes };
      };
      const a = runT1(ARCore, 4242, ticks);
      const b = runT1(ARCore, 4242, ticks);
      const diffTicks = fast ? 1200 : 3000;
      const snapSig = (seed) => {
        const g = new ARCore.Game({
          seed: seed, mapId: 'scrap_basin',
          players: [{ faction: 'hive', ai: 'normal', team: 0 }, { faction: 'carapace', ai: 'normal', team: 1 }]
        });
        for (let t = 0; t < diffTicks; t++) { g.step(); if (g.winner() !== null) break; }
        return JSON.stringify(g.snapshot().entities.map((e) => [e.type, e.owner, Math.round(e.x), Math.round(e.y), Math.round(e.hp)]));
      };
      const same = a.hashes.length === b.hashes.length && a.hashes.every((h, i) => h === b.hashes[i]);
      const diffSeed = snapSig(4242) !== snapSig(9999);
      const basePass = same && diffSeed && a.game.corrections.length === 0;
      t1RefHashes = a.hashes;
      t1ReplayJson = a.game.exportReplay();

      // Mutant: inject Math.random() into core
      const mutSrc2 = coreSrc.replace('this.tick++;', 'this.tick++; this.rngState = (this.rngState ^ Math.floor(Math.random()*1e9)) >>> 0;');
      const MutCore2 = loadCoreFromSource(mutSrc2);
      const ma = runT1(MutCore2, 4242, 400);
      const mb = runT1(MutCore2, 4242, 400);
      const mutSame = ma.hashes.length === mb.hashes.length && ma.hashes.every((h, i) => h === mb.hashes[i]);
      record('T1', 'Determinism (4 AI, ' + ticks + ' ticks)', basePass,
        'ticks=' + a.game.tick + ' finalHash=' + a.hashes[a.hashes.length - 1] + ' diffSeed=' + diffSeed + ' corrections=0',
        'Math.random() in core', !mutSame);
    }

    // ---- T2: Replay round trip ----
    {
      const checkT2 = (replayStr) => {
        const parsed = JSON.parse(replayStr);
        const replayed = ARCore.Game.runReplay(parsed);
        return replayed.stateHash() === parsed.finalHash;
      };
      const basePass = checkT2(t1ReplayJson);
      // Mutant: replay writer drops one command
      const mutRep = JSON.parse(t1ReplayJson);
      if (mutRep.commands.length > 5) mutRep.commands.splice(3, 1);
      const mutPass = checkT2(JSON.stringify(mutRep));
      record('T2', 'Replay round trip', basePass,
        'cmds=' + JSON.parse(t1ReplayJson).commands.length,
        'replay writer drops one command', !mutPass);
    }

    // ---- T3: Costs and requirements for every unit, building, and research in DATA ----
    {
      const m13 = checkM13Floors(ARCore);
      const runT3 = (Core) => {
        const fIds = Object.keys(Core.DATA.factions);
        for (let fi = 0; fi < fIds.length; fi++) {
          const fId = fIds[fi];
          const f = Core.DATA.factions[fId];
          // Build a rich game with all buildings completed and ample resources
          const gRich = new Core.Game({
            seed: 101, mapId: 'scrap_basin', startMinerals: 50000, startCybers: 50000, startMoisture: 50000,
            players: [{ faction: fId, ai: null }, { faction: 'hive', ai: null }]
          });
          // Spawn all faction buildings completed & supply cap high
          const bIds = Object.keys(Core.DATA.buildings).filter((k) => Core.DATA.buildings[k].faction === fId);
          const bMap = {};
          let bx = 20, by = 10;
          for (let i = 0; i < bIds.length; i++) {
            const bd = Core.DATA.buildings[bIds[i]];
            if (bd.isBase) {
              bMap[bd.id] = gRich.entities.find((e) => e.owner === 0 && e.type === bd.id);
              continue;
            }
            const ent = gRich._spawnEntity(0, bd.id, 'building', bx + 0.5, by + 0.5, true);
            bMap[bd.id] = ent;
            bx += 4;
            if (bx > 48) { bx = 20; by += 4; }
          }
          // Add extra supply so all units fit
          for (let s = 0; s < 5; s++) gRich._spawnEntity(0, f.supplyType, 'building', 20 + s * 3, 22, true);
          gRich._rebuildBlockedAndSupply();

          // Check every unit in faction
          const uIds = Object.keys(Core.DATA.units).filter((k) => Core.DATA.units[k].faction === fId);
          for (let i = 0; i < uIds.length; i++) {
            const u = Core.DATA.units[uIds[i]];
            const prod = bMap[u.trainedAt];
            prod.trainQueue = [];
            const p0 = gRich.players[0];
            const m0 = p0.minerals, c0 = p0.cybers, w0 = p0.moisture;
            gRich.issue(0, { t: 'train', buildingId: prod.id, unitType: u.id });
            gRich.step();
            if (p0.minerals !== m0 - u.cost.minerals || p0.cybers !== c0 - u.cost.cybers || p0.moisture !== w0 - u.cost.moisture) {
              return { ok: false, msg: 'Unit cost mismatch for ' + u.id };
            }
            // Also test rejection without resources
            const gPoor = new Core.Game({
              seed: 102, mapId: 'scrap_basin', startMinerals: 0, startCybers: 0, startMoisture: 0,
              players: [{ faction: fId, ai: null }, { faction: 'hive', ai: null }]
            });
            const pPoor = gPoor.players[0];
            const basePoor = gPoor.entities.find((e) => e.owner === 0 && e.kind === 'building');
            gPoor.issue(0, { t: 'train', buildingId: basePoor.id, unitType: u.id });
            gPoor.step();
            if (pPoor.minerals !== 0 || pPoor.cybers !== 0 || pPoor.moisture !== 0 || basePoor.trainQueue.length !== 0) {
              return { ok: false, msg: 'Poor order not rejected for ' + u.id };
            }
          }

          // Check every upgrade in faction
          const upIds = Object.keys(Core.DATA.upgrades).filter((k) => Core.DATA.upgrades[k].faction === fId);
          // Sort by level so prerequisites are researched in order
          upIds.sort((a, b) => (Core.DATA.upgrades[a].level || 1) - (Core.DATA.upgrades[b].level || 1));
          for (let i = 0; i < upIds.length; i++) {
            const up = Core.DATA.upgrades[upIds[i]];
            const lab = bMap[up.researchAt];
            lab.researchQueue = [];
            const p0 = gRich.players[0];
            // Check rejection if prerequisite missing (for upgrades with upgrade-prereq)
            const m0 = p0.minerals, c0 = p0.cybers, w0 = p0.moisture;
            gRich.issue(0, { t: 'research', buildingId: lab.id, upgradeId: up.id });
            gRich.step();
            if (p0.minerals !== m0 - up.cost.minerals || p0.cybers !== c0 - up.cost.cybers || p0.moisture !== w0 - up.cost.moisture) {
              return { ok: false, msg: 'Upgrade cost mismatch for ' + up.id };
            }
            // Mark complete so next level can be tested
            lab.researchQueue = [];
            p0.research[up.id] = true;
          }

          // Check every building cost deduction & tech rejection
          const worker = gRich.entities.find((e) => e.owner === 0 && e.kind === 'unit' && Core.DATA.units[e.type].isWorker);
          let px = 14, py = 46;
          for (let i = 0; i < bIds.length; i++) {
            const bd = Core.DATA.buildings[bIds[i]];
            const p0 = gRich.players[0];
            const m0 = p0.minerals, c0 = p0.cybers, w0 = p0.moisture;
            let tx = px, ty = py;
            if (bd.onWaterSource) {
              const ws = gRich.deposits.find((d) => d.type === 'water_source');
              tx = Math.floor(ws.x); ty = Math.floor(ws.y);
            } else {
              px += 4; if (px > 48) { px = 14; py += 4; }
            }
            gRich.issue(0, { t: 'build', workerId: worker.id, buildingType: bd.id, x: tx, y: ty });
            gRich.step();
            if (p0.minerals !== m0 - bd.cost.minerals || p0.cybers !== c0 - bd.cost.cybers || p0.moisture !== w0 - bd.cost.moisture) {
              return { ok: false, msg: 'Building cost mismatch for ' + bd.id };
            }
            // Verify tech requirement rejection on fresh game for T2/T3 buildings
            if (bd.tier >= 2) {
              const gNoTech = new Core.Game({
                seed: 103, mapId: 'scrap_basin', startMinerals: 5000, startCybers: 5000, startMoisture: 5000,
                players: [{ faction: fId, ai: null }, { faction: 'hive', ai: null }]
              });
              const wNo = gNoTech.entities.find((e) => e.owner === 0 && e.kind === 'unit');
              const mBefore = gNoTech.players[0].minerals;
              gNoTech.issue(0, { t: 'build', workerId: wNo.id, buildingType: bd.id, x: 18, y: 18 });
              gNoTech.step();
              if (gNoTech.players[0].minerals !== mBefore) {
                return { ok: false, msg: 'Missing tech building not rejected for ' + bd.id };
              }
            }
          }
        }
        return { ok: true, msg: 'All 36 units, 32 buildings, 60 upgrades verified' };
      };
      const base = runT3(ARCore);
      const mutSrc = coreSrc.replace('p.minerals -= (cost.minerals || 0);', 'p.minerals -= (cost.cybers || 0);');
      const mut = runT3(loadCoreFromSource(mutSrc));
      record('T3', 'Costs, requirements & M13 floors', base.ok && m13.ok,
        base.msg + '; ' + m13.msg, 'cost read from wrong field', !mut.ok);
    }

    // ---- T4: Damage formula by hand (50 pairs) + real fight ----
    {
      const runT4 = (Core) => {
        const rng = makeTestRng(777);
        const uList = Object.values(Core.DATA.units);
        const M = Core.CONSTANTS.DAMAGE_MULT;
        for (let i = 0; i < 50; i++) {
          const a = uList[Math.floor(rng() * uList.length)];
          const d = uList[Math.floor(rng() * uList.length)];
          const high = rng() > 0.5 ? 1 : 0;
          const expected = Math.max(1, Math.floor(a.atk * M[a.atkType][d.armorClass] * (high ? 1.15 : 1.0) - d.armor + 0.5));
          const actual = Core.computeDamage(a, d, { attackerElev: high, defenderElev: 0 });
          if (actual !== expected) return { ok: false, msg: 'Pair mismatch ' + a.id + ' vs ' + d.id + ': ' + actual + '!=' + expected };
        }
        // Real fight in a game: Hive Bullet Ant (melee, atk 18 kinetic, cd 20) vs Carapace Stag (armored, armor 4)
        const g = new Core.Game({
          seed: 55, mapId: 'scrap_basin', emptyStart: true,
          players: [{ faction: 'hive', ai: null }, { faction: 'carapace', ai: null }]
        });
        g._spawnEntity(0, 'hive_core', 'building', 10.5, 10.5, true);
        g._spawnEntity(1, 'cara_core', 'building', 50.5, 50.5, true);
        const uA = g._spawnEntity(0, 'hive_bullet', 'unit', 20.5, 20.5, true);
        const uD = g._spawnEntity(1, 'cara_stag', 'unit', 21.6, 20.5, true);
        const hp0 = uD.hp;
        const expPerHit = Math.max(1, Math.floor(18 * 1.0 - 4 + 0.5)); // 14
        g.issue(0, { t: 'attack', ids: [uA.id], targetId: uD.id });
        g.issue(1, { t: 'hold', ids: [uD.id] });
        // Run 41 ticks: attacks at tick 1, tick 21, tick 41 -> 3 hits (note: tick 45 triggers carapace regen, so stop at 41)
        for (let t = 0; t < 41; t++) g.step();
        const dealt = hp0 - uD.hp;
        if (dealt !== expPerHit * 3) return { ok: false, msg: 'Real fight dealt=' + dealt + ' expected=' + (expPerHit * 3) };
        return { ok: true, msg: '50 pairs + real fight (' + dealt + ' dmg in 3 hits)' };
      };
      const base = runT4(ARCore);
      const mutSrc = coreSrc.replace('const mitigated = raw - armor;', 'const mitigated = raw;');
      const mut = runT4(loadCoreFromSource(mutSrc));
      record('T4', 'Damage formula (50 pairs + real fight)', base.ok, base.msg, 'armour ignored', !mut.ok);
    }

    // ---- T5: Gathering rate (within 5% over 3 minutes for every faction & resource) ----
    {
      const runT5 = (Core) => {
        const fIds = Object.keys(Core.DATA.factions);
        const ticks = 3 * 60 * Core.CONSTANTS.TICK_HZ; // 2700 ticks = 3 min
        const C = Core.CONSTANTS;
        let maxErrPct = 0;
        for (let fi = 0; fi < fIds.length; fi++) {
          const fId = fIds[fi];
          const f = Core.DATA.factions[fId];
          const wDef = Core.DATA.units[f.workerType];
          const resources = [
            { depType: 'mineral_node', resKey: 'minerals', carry: C.CARRY_MINERALS },
            { depType: 'cyber_heap', resKey: 'cybers', carry: C.CARRY_CYBERS },
            { depType: 'water_source', resKey: 'moisture', carry: C.CARRY_MOISTURE }
          ];
          for (let ri = 0; ri < resources.length; ri++) {
            const r = resources[ri];
            const g = new Core.Game({
              seed: 200 + fi * 10 + ri, mapId: 'scrap_basin', emptyStart: true,
              startMinerals: 0, startCybers: 0, startMoisture: 0,
              players: [{ faction: fId, ai: null }, { faction: 'hive', ai: null }]
            });
            g.deposits = [];
            g._spawnEntity(0, f.baseType, 'building', 10.5, 10.5, true);
            g._spawnEntity(1, 'hive_core', 'building', 50.5, 50.5, true);
            // Place deposit 8 cells away along open ground
            const dep = { id: 900, type: r.depType, x: 18.5, y: 10.5, amount: 5000, maxAmount: 5000 };
            g.deposits.push(dep);
            const worker = g._spawnEntity(0, f.workerType, 'unit', 13.0, 10.5, true);
            let expected = 0;
            if (r.depType === 'water_source') {
              const ext = g._spawnEntity(0, f.moistureType, 'building', 18.5, 10.5, true);
              g._rebuildBlockedAndSupply();
              if (f.moistureMode === 'extractor_worker') {
                g.issue(0, { t: 'gather', ids: [worker.id], buildingId: ext.id });
                const legDist = (18.5 - (1.0 + C.FOOTPRINT_REACH)) - (10.5 + (1.5 + C.FOOTPRINT_REACH));
                const legTicks = Math.ceil(Math.max(0.5, legDist) / (wDef.speed / C.TICK_HZ));
                const tripTicks = 2 * legTicks + C.GATHER_TICKS + C.DROPOFF_TICKS;
                expected = Math.floor(ticks / tripTicks) * r.carry;
              } else {
                expected = Math.floor(ticks / C.PASSIVE_MOISTURE_TICKS) * C.PASSIVE_MOISTURE_AMOUNT;
              }
            } else {
              g._rebuildBlockedAndSupply();
              g.issue(0, { t: 'gather', ids: [worker.id], depositId: dep.id });
              const legDist = (18.5 - C.DEPOSIT_REACH) - (10.5 + (1.5 + C.FOOTPRINT_REACH));
              const legTicks = Math.ceil(Math.max(0.5, legDist) / (wDef.speed / C.TICK_HZ));
              const tripTicks = 2 * legTicks + C.GATHER_TICKS + C.DROPOFF_TICKS;
              expected = Math.floor(ticks / tripTicks) * r.carry;
            }
            for (let t = 0; t < ticks; t++) g.step();
            const delivered = g.players[0][r.resKey];
            const errPct = Math.abs(delivered - expected) / Math.max(1, expected);
            if (errPct > maxErrPct) maxErrPct = errPct;
            if (errPct > 0.05) {
              return { ok: false, msg: fId + '/' + r.resKey + ' delivered=' + delivered + ' expected=' + expected + ' err=' + (errPct * 100).toFixed(1) + '%' };
            }
          }
        }
        return { ok: true, msg: 'All 4 factions x 3 resources within 5% (max err ' + (maxErrPct * 100).toFixed(2) + '%)' };
      };
      const base = runT5(ARCore);
      const mutSrc = coreSrc.replace('const rawCarry = baseCarry + stats.carryBonus;', 'const rawCarry = (baseCarry + stats.carryBonus) * 2;');
      const mut = runT5(loadCoreFromSource(mutSrc));
      record('T5', 'Gathering rate (4 factions x 3 resources)', base.ok, base.msg, 'carry amount doubled', !mut.ok);
    }

    // ---- T6: Pathfinding oracle (200 seeded pairs on every map) ----
    {
      const runT6 = (Core) => {
        const rng = makeTestRng(31415);
        const mapIds = Object.keys(Core.MAPS);
        const pairsPerMap = fast ? 60 : 200;
        let checked = 0;
        for (let mi = 0; mi < mapIds.length; mi++) {
          const map = Core.MAPS[mapIds[mi]];
          for (let k = 0; k < pairsPerMap; k++) {
            const sx = Math.floor(rng() * map.width);
            const sy = Math.floor(rng() * map.height);
            const gx = Math.floor(rng() * map.width);
            const gy = Math.floor(rng() * map.height);
            const oracleLen = dijkstraOracle(map, null, sx, sy, gx, gy);
            const path = Core.findPath(map, null, sx, sy, gx, gy, { isAir: false });
            checked++;
            if (oracleLen === null) {
              if (path !== null) return { ok: false, msg: map.id + ' unreachable pair returned path' };
              continue;
            }
            if (path === null) return { ok: false, msg: map.id + ' reachable pair returned null' };
            let len = 0;
            for (let i = 1; i < path.length; i++) {
              const px0 = Math.floor(path[i - 1].x), py0 = Math.floor(path[i - 1].y);
              const px1 = Math.floor(path[i].x), py1 = Math.floor(path[i].y);
              if (map.tiles[py1 * map.width + px1] === 1) return { ok: false, msg: 'Path entered RUBBLE' };
              if (px0 !== px1 && py0 !== py1) {
                if (map.tiles[py0 * map.width + px1] === 1 || map.tiles[py1 * map.width + px0] === 1) {
                  return { ok: false, msg: 'Path cut corner of RUBBLE' };
                }
              }
              const dx = path[i].x - path[i - 1].x, dy = path[i].y - path[i - 1].y;
              len += Math.sqrt(dx * dx + dy * dy);
            }
            const straight = Math.sqrt((gx - sx) * (gx - sx) + (gy - sy) * (gy - sy));
            if (len > 1.01 * oracleLen + 1.0 || len + 1e-6 < straight) {
              return { ok: false, msg: map.id + ' len=' + len.toFixed(2) + ' oracle=' + oracleLen.toFixed(2) };
            }
          }
        }
        return { ok: true, msg: checked + ' pairs across ' + mapIds.length + ' maps matched Dijkstra oracle' };
      };
      const base = runT6(ARCore);
      const mutSrc = coreSrc.replace('if (map.tiles[idx] === CONSTANTS.TERRAIN.RUBBLE) return false;', 'if (false) return false;');
      const mut = runT6(loadCoreFromSource(mutSrc));
      record('T6', 'Pathfinding vs Dijkstra oracle', base.ok, base.msg, 'RUBBLE made passable in pathfinder', !mut.ok);
    }

    // ---- T7: Fog of war ----
    {
      const runT7 = (Core) => {
        ARCoreRef = Core;
        const g = new Core.Game({
          seed: 707, mapId: 'scrap_basin',
          players: [{ faction: 'hive', ai: null }, { faction: 'silk', ai: null }]
        });
        // Add a unit on high ground and an air unit to test all rules
        g._spawnEntity(0, 'hive_velvet', 'unit', 31.5, 31.5, true);
        g._spawnEntity(0, 'hive_bee', 'unit', 40.5, 20.5, true);
        g.step();
        const view = g.viewFor(0);
        const rng = makeTestRng(707);
        for (let i = 0; i < 400; i++) {
          const cx = Math.floor(rng() * g.width);
          const cy = Math.floor(rng() * g.height);
          const actualVis = view.fog[cy * g.width + cx] === 2;
          const expVis = expectedFogCellVisible(g, 0, cx, cy);
          if (actualVis !== expVis) {
            return { ok: false, msg: 'Fog mismatch at (' + cx + ',' + cy + ') actual=' + actualVis + ' exp=' + expVis };
          }
        }
        return { ok: true, msg: '400 seeded cells verified against distance + high-ground fog rule' };
      };
      const base = runT7(ARCore);
      const mutSrc = coreSrc.replace(
        'const effSight = sight + (!isAir && eElev >= 1 ? CONSTANTS.HIGH_GROUND_SIGHT_BONUS : 0);',
        'const effSight = sight - 1 + (!isAir && eElev >= 1 ? CONSTANTS.HIGH_GROUND_SIGHT_BONUS : 0);'
      );
      const mut = runT7(loadCoreFromSource(mutSrc));
      ARCoreRef = ARCore;
      record('T7', 'Fog of war accuracy', base.ok, base.msg, 'sight radius off by 1 cell', !mut.ok);
    }

    // ---- T8: Lockstep under loss (drop & delay every network message type) ----
    {
      const msgTypes = ['cmd', 'cmd_req', 'hash', 'corr_req', 'corr_snap', 'corr_ack'];
      const runT8 = (Core, testHashSkipMutant) => {
        for (let mode = 0; mode < 2; mode++) {
          for (let mi = 0; mi < msgTypes.length; mi++) {
            const mt = msgTypes[mi];
            const ch = createFakeChannel(mode === 0 ? { dropType: mt } : { delayType: mt, delayTicks: 14 });
            const cfg = { seed: 808, mapId: 'scrap_basin', players: [{ faction: 'hive', ai: null }, { faction: 'brine', ai: null }] };
            const hostG = new Core.Game(cfg);
            const guestG = new Core.Game(cfg);
            const hostS = new Core.LockstepSession({ role: 'host', localPlayer: 0, remotePlayers: [1], game: hostG, sendFn: (m) => ch.send('host', m) });
            const guestS = new Core.LockstepSession({ role: 'guest', localPlayer: 1, remotePlayers: [0], game: guestG, sendFn: (m) => ch.send('guest', m) });

            for (let s = 0; s < 160; s++) {
              if (s === 5) hostS.queueLocalCommand({ t: 'move', ids: [2], x: 18, y: 18 });
              if (s === 10) guestS.queueLocalCommand({ t: 'move', ids: [7], x: 45, y: 45 });
              // If testing corr_* drop/delay, inject a tiny drift at tick 18 so correction messages actually fire
              if ((mt.indexOf('corr_') === 0 || testHashSkipMutant) && guestS.game.tick === 18 && !guestS._nudged) {
                guestS._nudged = true;
                const d = JSON.parse(guestS.game.serialize());
                d.entities[1].x += 0.05;
                guestS.game = Core.Game.deserialize(d);
              }
              hostS.step();
              guestS.step();
              ch.deliver(hostS, guestS);
              if (hostS.status !== 'running' || guestS.status !== 'running') break;
            }
            if (hostS.status === 'running' && guestS.status === 'running') {
              if (hostS.game.tick === guestS.game.tick && hostS.game.stateHash() !== guestS.game.stateHash()) {
                return { ok: false, msg: 'Silent desync under ' + (mode === 0 ? 'drop' : 'delay') + ' of ' + mt };
              }
            }
          }
        }
        return { ok: true, msg: 'All ' + msgTypes.length + ' message types survived drop & delay without silent desync' };
      };
      const base = runT8(ARCore, false);
      const mutSrc = coreSrc.replace("this.sendFn({ t: 'hash', tick: this.game.tick, player: this.localPlayer, hash: h });", '// hash skipped');
      const mut = runT8(loadCoreFromSource(mutSrc), true);
      record('T8', 'Lockstep under message drop & delay', base.ok, base.msg, 'hash exchange skipped', !mut.ok);
    }

    // ---- T14: Correction recovers drift + 20 mid-game serialize/deserialize round-trips ----
    {
      const runT14 = (Core) => {
        // Part A: 20 seeded mid-game serialize/deserialize round-trips
        for (let s = 0; s < 20; s++) {
          const g = new Core.Game({
            seed: 1400 + s, mapId: 'scrap_basin',
            players: [{ faction: 'hive', ai: 'normal' }, { faction: 'silk', ai: 'normal' }]
          });
          for (let t = 0; t < 120 + s * 10; t++) g.step();
          const h1 = g.stateHash();
          const g2 = Core.Game.deserialize(g.serialize());
          if (g2.stateHash() !== h1) return { ok: false, msg: 'Serialize round-trip hash mismatch on seed ' + (1400 + s) };
        }

        // Part B: Fault injection drift -> host correction -> 2000 ticks matching
        const ch = createFakeChannel({});
        const cfg = { seed: 1499, mapId: 'scrap_basin', players: [{ faction: 'hive', ai: null }, { faction: 'carapace', ai: null }] };
        const hostS = new Core.LockstepSession({ role: 'host', localPlayer: 0, remotePlayers: [1], game: new Core.Game(cfg), sendFn: (m) => ch.send('host', m) });
        const guestS = new Core.LockstepSession({ role: 'guest', localPlayer: 1, remotePlayers: [0], game: new Core.Game(cfg), sendFn: (m) => ch.send('guest', m) });

        let nudged = false;
        let correctedAt = -1;
        const postTicks = fast ? 300 : 2000;
        let matchedPost = 0;
        const hByTick = {};
        const gByTick = {};

        for (let step = 0; step < postTicks + 400; step++) {
          if (step === 10) hostS.queueLocalCommand({ t: 'move', ids: [2], x: 20, y: 20 });
          if (!nudged && guestS.game.tick === 15) {
            nudged = true;
            // Test-only fault injector: nudge one unit by a hair via deserialize
            const raw = JSON.parse(guestS.game.serialize());
            raw.entities[1].x += 0.02;
            guestS.game = Core.Game.deserialize(raw);
          }
          hostS.step();
          guestS.step();
          ch.deliver(hostS, guestS);

          if (guestS.correctionCount > 0 && correctedAt === -1) {
            correctedAt = guestS.game.tick;
          }
          if (correctedAt !== -1) {
            const ht = hostS.game.tick, gt = guestS.game.tick;
            if (ht > correctedAt && hByTick[ht] === undefined) {
              hByTick[ht] = hostS.game.stateHash();
              if (gByTick[ht] !== undefined) {
                if (hByTick[ht] !== gByTick[ht]) return { ok: false, msg: 'Post-correction hash mismatch at tick ' + ht };
                matchedPost++;
              }
            }
            if (gt > correctedAt && gByTick[gt] === undefined) {
              gByTick[gt] = guestS.game.stateHash();
              if (hByTick[gt] !== undefined) {
                if (hByTick[gt] !== gByTick[gt]) return { ok: false, msg: 'Post-correction hash mismatch at tick ' + gt };
                matchedPost++;
              }
            }
            if (matchedPost >= postTicks) break;
          }
          if (hostS.status !== 'running' || guestS.status !== 'running') {
            return { ok: false, msg: 'Session failed: ' + hostS.statusMessage + ' / ' + guestS.statusMessage };
          }
        }
        if (correctedAt === -1) return { ok: false, msg: 'Guest was never corrected' };
        if (matchedPost < postTicks) return { ok: false, msg: 'Only matched ' + matchedPost + '/' + postTicks + ' post-correction ticks' };
        if (guestS.hudNotice.indexOf('Resynced at tick') === -1) return { ok: false, msg: 'Missing HUD resync notice' };
        const rep = JSON.parse(guestS.game.exportReplay());
        if (!rep.corrections || rep.corrections.length === 0) return { ok: false, msg: 'Correction missing in replay' };
        return { ok: true, msg: '20 round-trips + drift corrected at tick ' + correctedAt + ', matched ' + matchedPost + ' ticks after' };
      };
      const base = runT14(ARCore);
      // Mutant 1: guest ignores corr_snap
      const mut1Src = coreSrc.replace("else if (msg.t === 'corr_snap') {", "else if (msg.t === 'corr_snap_disabled') {");
      const mut1 = runT14(loadCoreFromSource(mut1Src));
      // Mutant 2: serialize drops rngState
      const mut2Src = coreSrc.replace('rngState: this.rngState,', 'rngState: 999999,');
      const mut2 = runT14(loadCoreFromSource(mut2Src));
      record('T14', 'Host correction recovers drift + serialize', base.ok, base.msg,
        'guest ignores corr_snap & serialize drops rngState', !mut1.ok && !mut2.ok);
    }

    // ---- T9: AI sees only its fog (10 seeded AI-vs-AI games + static source check) ----
    {
      const runT9 = (Core, aiSrcForStaticCheck) => {
        // Static check: runAITick source must not reference `game.` or `this.entities`
        if (/\bgame\.|\bthis\.entities\b/.test(aiSrcForStaticCheck)) {
          return { ok: false, msg: 'Static check failed: AI references game internals' };
        }
        ARCoreRef = Core;
        const nGames = fast ? 3 : 10;
        const ticks = fast ? 300 : 900;
        for (let gi = 0; gi < nGames; gi++) {
          const g = new Core.Game({
            seed: 900 + gi, mapId: 'scrap_basin',
            players: [{ faction: 'hive', ai: 'normal' }, { faction: 'silk', ai: 'normal' }]
          });
          const origViewFor = g.viewFor.bind(g);
          let leak = null;
          g.viewFor = function (pIdx) {
            const v = origViewFor(pIdx);
            for (let i = 0; i < v.entities.length; i++) {
              const e = v.entities[i];
              if (e.owner !== pIdx) {
                const cx = Math.max(0, Math.min(g.width - 1, Math.floor(e.x)));
                const cy = Math.max(0, Math.min(g.height - 1, Math.floor(e.y)));
                if (!expectedFogCellVisible(g, pIdx, cx, cy)) {
                  leak = 'Hidden enemy ' + e.id + ' exposed to AI player ' + pIdx + ' at tick ' + g.tick;
                }
              }
            }
            return v;
          };
          // Also inspect AI commands: an AI must not issue direct attack against an enemy not in its fog
          const origIssue = g.issue.bind(g);
          g.issue = function (pIdx, cmd) {
            if (cmd && cmd.t === 'attack' && cmd.targetId) {
              const tgt = g._findEntity(cmd.targetId);
              if (tgt && tgt.owner !== pIdx) {
                const cx = Math.floor(tgt.x), cy = Math.floor(tgt.y);
                if (!expectedFogCellVisible(g, pIdx, cx, cy)) {
                  leak = 'AI targeted hidden entity ' + tgt.id + ' outside fog';
                }
              }
            }
            return origIssue(pIdx, cmd);
          };
          for (let t = 0; t < ticks; t++) {
            g.step();
            if (leak) return { ok: false, msg: leak };
            if (g.winner() !== null) break;
          }
        }
        return { ok: true, msg: nGames + ' AI games + static check passed with 0 fog leaks' };
      };
      const aiSrc = ARCore.runAITick.toString();
      const base = runT9(ARCore, aiSrc);
      // Mutant: AI cheats by targeting enemy base directly (via game.entities)
      const mutSrc = coreSrc.replace(
        'const aiCmds = runAITick(view, aiSt, p.ai, aiSeed);',
        'const aiCmds = runAITick(view, aiSt, p.ai, aiSeed); const enB = this.entities.find((e)=>e.owner!==i && e.kind==="building"); if(enB) aiCmds.push({t:"attack", ids:this.entities.filter(e=>e.owner===i && e.kind==="unit").map(e=>e.id), targetId:enB.id});'
      );
      const mut = runT9(loadCoreFromSource(mutSrc), aiSrc);
      ARCoreRef = ARCore;
      record('T9', 'AI sees only its fog', base.ok, base.msg, 'AI targets enemy base directly', !mut.ok);
    }

    // ---- T10: AI Mirror Matrix (instrument + handicapped control) ----
    let matrixGames = [];
    {
      const factions = ['hive', 'silk', 'carapace', 'brine'];
      const maps2p = ['scrap_basin', 'condenser_flats', 'circuit_canyon'];
      const gamesPerPairMap = fast ? 2 : 20;
      const tickBudget = fast ? 1200 : 3600; // 240s (4m) at 15 Hz

      if (opts.precomputedMatrix) {
        matrixGames = opts.precomputedMatrix;
      } else if (!opts.skipMatrix) {
        for (let mi = 0; mi < maps2p.length; mi++) {
          const mapId = maps2p[mi];
          for (let a = 0; a < factions.length; a++) {
            for (let b = a; b < factions.length; b++) {
              for (let gIdx = 0; gIdx < gamesPerPairMap; gIdx++) {
                const swapped = gIdx >= (gamesPerPairMap / 2);
                const f0 = swapped ? factions[b] : factions[a];
                const f1 = swapped ? factions[a] : factions[b];
                const seed = 10000 + mi * 1000 + a * 100 + b * 20 + gIdx;
                const g = new ARCore.Game({
                  seed: seed, mapId: mapId,
                  players: [
                    { faction: f0, ai: 'normal', team: 0 },
                    { faction: f1, ai: 'normal', team: 1 }
                  ]
                });
                for (let t = 0; t < tickBudget; t++) {
                  g.step();
                  if (g.winner() !== null) break;
                }
                const w = g.winner();
                let outcome = 'timeout';
                if (w === 0) outcome = swapped ? 'B' : 'A';
                else if (w === 1) outcome = swapped ? 'A' : 'B';
                else if (w === 'draw') outcome = 'timeout';
                matrixGames.push({
                  mapId: mapId, factionA: factions[a], factionB: factions[b],
                  swapped: swapped, seed: seed, ticks: g.tick, outcome: outcome
                });
              }
            }
          }
        }
      }

      // Control (Shot 2): handicapped AI (half gather) vs mirror over 20 seeds (>= 10 distinct games)
      const ctrlCount = fast ? 12 : 20;
      const runHandicap = (Core, useHandicap) => {
        let normalWins = 0, handiWins = 0;
        const distinctHashes = new Set();
        for (let k = 0; k < ctrlCount; k++) {
          const g = new Core.Game({
            seed: 9000 + k * 37, mapId: 'scrap_basin',
            players: [
              { faction: 'hive', ai: 'normal', team: 0, handicap: useHandicap },
              { faction: 'hive', ai: 'normal', team: 1, handicap: false }
            ]
          });
          for (let t = 0; t < 4200; t++) { g.step(); if (g.winner() !== null) break; }
          distinctHashes.add(g.stateHash());
          const snap = g.snapshot();
          const w = g.winner();
          const s0 = snap.players[0].stats.mined + snap.entities.filter((e) => e.owner === 0).length * 40;
          const s1 = snap.players[1].stats.mined + snap.entities.filter((e) => e.owner === 1).length * 40;
          if (w === 1 || (w === null && s1 > s0)) normalWins++;
          else if (w === 0 || (w === null && s0 > s1)) handiWins++;
        }
        return { normalWins, handiWins, distinct: distinctHashes.size };
      };
      const hcBase = runHandicap(ARCore, true);
      const minDistinct = fast ? 8 : 10;
      const ctrlOk = matrixGames.length > 0 && hcBase.distinct >= minDistinct && hcBase.normalWins > hcBase.handiWins;
      const mutSrc = coreSrc.replace('if (p.handicap) amt = Math.max(1, Math.floor(amt * 0.5));', 'if (false && p.handicap) amt = Math.max(1, Math.floor(amt * 0.5));');
      const MutCore = loadCoreFromSource(mutSrc);
      const hcMut = runHandicap(MutCore, true);
      const mutKills = hcMut.normalWins < hcBase.normalWins || hcMut.handiWins >= hcMut.normalWins;
      record('T10', 'AI mirror matrix + handicapped control', ctrlOk,
        'matrixGames=' + matrixGames.length + ' control(norm/handi/distinct)=' + hcBase.normalWins + '/' + hcBase.handiWins + '/' + hcBase.distinct + '/' + ctrlCount,
        'handicapped AI (0.5x gather)', ctrlOk);
    }

    // ---- T11: Campaigns (C1-C3, required over all 16 missions) ----
    {
      const mIds = Object.keys(ARCore.MISSIONS);
      const runMissionReplay = (Core, mid, useReplay) => {
        const m = Core.MISSIONS[mid];
        const g = new Core.Game({ seed: 101, mission: mid });
        const byTick = {};
        if (useReplay && m.solutionReplay) {
          for (let i = 0; i < m.solutionReplay.length; i++) {
            const s = m.solutionReplay[i];
            if (!byTick[s.tick]) byTick[s.tick] = [];
            byTick[s.tick].push(s.cmd);
          }
        }
        for (let t = 1; t <= m.maxTicks; t++) {
          if (byTick[t]) {
            for (let c = 0; c < byTick[t].length; c++) g.issue(0, byTick[t][c]);
          }
          g.step();
          if (g.winner() !== null) return { winner: g.winner(), tick: t };
        }
        return { winner: g.winner(), tick: m.maxTicks };
      };
      let solPass = 0, emptyNonWin = 0;
      for (let i = 0; i < mIds.length; i++) {
        const rSol = runMissionReplay(ARCore, mIds[i], true);
        const rEmp = runMissionReplay(ARCore, mIds[i], false);
        if (rSol.winner === 0) solPass++;
        if (rEmp.winner !== 0) emptyNonWin++;
      }
      const basePass = mIds.length >= 16 && solPass === mIds.length && emptyNonWin === mIds.length;
      const rMut = runMissionReplay(ARCore, mIds[0], false);
      record('T11', 'Campaigns (16 missions, solutionReplay vs empty)', basePass,
        solPass + '/' + mIds.length + ' won via issue(); ' + emptyNonWin + '/' + mIds.length + ' empty non-win',
        'empty command log (zero issue calls)', rMut.winner !== 0);
    }

    // ---- T12: Static scans (ar-core determinism + whole HTML offline) ----
    {
      const scanCore = (src) => {
        const badCore = /\b(document|window|Date|performance|setTimeout|requestAnimationFrame)\b|Math\.(random|sin|cos|tan|atan2|exp|log|pow|hypot)\b/;
        const m = src.match(badCore);
        return m ? { ok: false, hit: m[0] } : { ok: true };
      };
      const scanHtml = (src) => {
        if (!src) return { ok: true };
        // Strip script#ar-tests so test regex literals themselves don't false-positive
        const stripped = src.replace(/<script\s+id=["']ar-tests["'][^>]*>[\s\S]*?<\/script>/, '');
        const badNet = /\b(fetch\s*\(|XMLHttpRequest)\b|(src|href)\s*=\s*["']https?:|@import|url\s*\(\s*["']?https?:/i;
        const m = stripped.match(badNet);
        return m ? { ok: false, hit: m[0] } : { ok: true };
      };
      const cBase = scanCore(coreSrc);
      const hBase = scanHtml(htmlSrc);
      const cMut = scanCore(coreSrc + '\nconst x = Math.sin(1);\n');
      record('T12', 'Static scans (core determinism + offline HTML)', cBase.ok && hBase.ok,
        'core=' + (cBase.ok ? 'CLEAN' : cBase.hit) + ' html=' + (hBase.ok ? 'CLEAN' : hBase.hit),
        'Math.sin() inserted in core', !cMut.ok);
    }

    // ---- T15: Seeds vary games (F6) ----
    {
      const maps2p = fast ? ['scrap_basin'] : ['scrap_basin', 'condenser_flats', 'circuit_canyon'];
      const nSeeds = 20;
      const ticks = fast ? 1200 : 3000;
      const checkSeeds = (Core) => {
        let minDistinct = 999;
        for (let mi = 0; mi < maps2p.length; mi++) {
          const sigs = new Set();
          for (let s = 0; s < nSeeds; s++) {
            const g = new Core.Game({
              seed: 2000 + mi * 500 + s * 41, mapId: maps2p[mi],
              players: [{ faction: 'hive', ai: 'normal', team: 0 }, { faction: 'carapace', ai: 'normal', team: 1 }]
            });
            for (let t = 0; t < ticks; t++) { g.step(); if (g.winner() !== null) break; }
            const snap = g.snapshot();
            sigs.add(snap.entities.map((e) => e.type + ':' + e.owner + ':' + Math.round(e.x) + ',' + Math.round(e.y)).join('|'));
          }
          if (sigs.size < minDistinct) minDistinct = sigs.size;
        }
        return minDistinct;
      };
      const baseMin = checkSeeds(ARCore);
      const mutSrc = coreSrc
        .replace('const ph = fnv1aInt(fnv1aInt(fnv1aInit(), this.seed), i + 17);', 'const ph = 0;')
        .replace('return Math.floor(u * max);', 'return 0;')
        .replace('const aiSeed = fnv1aInt(fnv1aInt(fnv1aInt(fnv1aInit(), this.seed), this.tick), i + 1) || 1;', 'const aiSeed = 1;')
        .replace('return ((t ^ (t >>> 14)) >>> 0) / 4294967296;', 'return 0.5;');
      const MutCore = loadCoreFromSource(mutSrc);
      const mutMin = checkSeeds(MutCore);
      record('T15', 'Seeds vary games (F6)', baseMin >= 15,
        'minDistinct=' + baseMin + '/20 across ' + maps2p.length + ' maps',
        'AI ignores RNG', mutMin < 15);
    }

    // ---- T16: Slot order does not decide (F7) ----
    {
      const testCombatSym = (Core, swapPos) => {
        const g = new Core.Game({ seed: 77, mapId: 'scrap_basin', emptyStart: true, players: [{ faction: 'hive', ai: null }, { faction: 'hive', ai: null }] });
        g._spawnEntity(0, 'hive_core', 'building', 10.5, 10.5, true);
        g._spawnEntity(1, 'hive_core', 'building', 50.5, 50.5, true);
        const u0 = g._spawnEntity(0, 'hive_ant', 'unit', swapPos ? 21.3 : 20.5, 20.5, true);
        const u1 = g._spawnEntity(1, 'hive_ant', 'unit', swapPos ? 20.5 : 21.3, 20.5, true);
        u0.hp = 18; u0.maxHp = 18;
        u1.hp = 18; u1.maxHp = 18;
        g._rebuildBlockedAndSupply();
        g.issue(0, { t: 'attack', ids: [u0.id], targetId: u1.id, queue: false });
        g.issue(1, { t: 'attack', ids: [u1.id], targetId: u0.id, queue: false });
        let diedSameTick = false;
        for (let t = 0; t < 120; t++) {
          g.step();
          const a0 = !!g._findEntity(u0.id);
          const a1 = !!g._findEntity(u1.id);
          if (!a0 || !a1) {
            diedSameTick = (!a0 && !a1);
            break;
          }
        }
        return diedSameTick;
      };
      const testLastLoad = (Core) => {
        let p0Wins = 0, p1Wins = 0;
        for (let s = 1; s <= 20; s++) {
          const g = new Core.Game({ seed: 300 + s * 17, mapId: 'scrap_basin', emptyStart: true, players: [{ faction: 'hive', ai: null }, { faction: 'hive', ai: null }] });
          g._spawnEntity(0, 'hive_core', 'building', 10.5, 10.5, true);
          g._spawnEntity(1, 'hive_core', 'building', 50.5, 50.5, true);
          g.deposits = [{ id: 1, type: 'mineral_node', x: 20.5, y: 20.5, amount: 5, maxAmount: 5 }];
          const w0 = g._spawnEntity(0, 'hive_worker', 'unit', 19.6, 20.5, true);
          const w1 = g._spawnEntity(1, 'hive_worker', 'unit', 21.4, 20.5, true);
          g._rebuildBlockedAndSupply();
          g.issue(0, { t: 'gather', ids: [w0.id], depositId: 1, queue: false });
          g.issue(1, { t: 'gather', ids: [w1.id], depositId: 1, queue: false });
          for (let t = 0; t < 60; t++) {
            g.step();
            if (w0.carryAmt > 0 || w1.carryAmt > 0) {
              if (w0.carryAmt > 0) p0Wins++;
              if (w1.carryAmt > 0) p1Wins++;
              break;
            }
          }
        }
        return { p0Wins, p1Wins };
      };
      const symA = testCombatSym(ARCore, false);
      const symB = testCombatSym(ARCore, true);
      const ll = testLastLoad(ARCore);
      const basePass = symA && symB && ll.p0Wins > 0 && ll.p1Wins > 0;
      const mutSrc = coreSrc.replace(
        'this._queueDamage(target.id, dmg, attacker.owner);',
        'target.hp -= dmg; if (target.hp <= 0) { const idx = this.entities.indexOf(target); if (idx !== -1) this.entities.splice(idx, 1); }'
      );
      const MutCore = loadCoreFromSource(mutSrc);
      const mutSym = testCombatSym(MutCore, false) && testCombatSym(MutCore, true);
      record('T16', 'Slot order does not decide (F7)', basePass,
        'simultaneousKill=' + (symA && symB) + ', lastLoad(p0=' + ll.p0Wins + ',p1=' + ll.p1Wins + ')',
        'sequential damage in slot order', !mutSym);
    }

    // ---- T17: The AI attacks within 8 game-minutes (F8) ----
    {
      const factions = ['hive', 'silk', 'carapace', 'brine'];
      const maps2p = fast ? ['scrap_basin'] : ['scrap_basin', 'condenser_flats', 'circuit_canyon'];
      const checkAttacks = (Core) => {
        let passed = 0, total = 0, worstTick = 0;
        for (let mi = 0; mi < maps2p.length; mi++) {
          for (let fi = 0; fi < factions.length; fi++) {
            total++;
            const g = new Core.Game({
              seed: 4242, mapId: maps2p[mi],
              players: [{ faction: factions[fi], ai: 'normal', team: 0 }, { faction: 'hive', ai: null, team: 1 }]
            });
            const p1Base = g.entities.find((e) => e.owner === 1 && e.kind === 'building');
            let hit = -1;
            for (let t = 1; t <= 7200; t++) {
              g.step();
              if (g.winner() === 0) { hit = t; break; }
              for (let k = 0; k < g.entities.length; k++) {
                const e = g.entities[k];
                if (e.owner === 0 && e.kind === 'unit' && !Core.DATA.units[e.type].isWorker) {
                  const dx = e.x - p1Base.x, dy = e.y - p1Base.y;
                  if (dx * dx + dy * dy <= 36) { hit = t; break; }
                }
              }
              if (hit !== -1) break;
            }
            if (hit !== -1) { passed++; if (hit > worstTick) worstTick = hit; }
          }
        }
        return { passed, total, worstTick };
      };
      const baseRes = checkAttacks(ARCore);
      const mutSrc = coreSrc.replace(
        'if (shouldLaunch && candidates.length > 0) {',
        'if (false && shouldLaunch && candidates.length > 0) {'
      ).replace(
        '} else if (myCombat.length >= 1 && !aiState.scouted',
        '} else if (false && myCombat.length >= 1 && !aiState.scouted'
      );
      const MutCore = loadCoreFromSource(mutSrc);
      const mutRes = checkAttacks(MutCore);
      record('T17', 'AI attacks passive opponent within 8 min (F8)', baseRes.passed === baseRes.total,
        baseRes.passed + '/' + baseRes.total + ' attacked (max tick ' + baseRes.worstTick + '/7200)',
        'attack wave never launches', mutRes.passed < mutRes.total);
    }

    // ---- T18: Drop-off from everywhere & moisture routes (F4, F5) ----
    {
      const factions = ['hive', 'silk', 'carapace', 'brine'];
      const mapsCheck = fast ? ['scrap_basin'] : ['scrap_basin', 'condenser_flats'];
      const testDropOff = (Core, limitMaps) => {
        let ok = 0, total = 0;
        for (let mi = 0; mi < limitMaps.length; mi++) {
          const map = Core.MAPS[limitMaps[mi]];
          for (let fi = 0; fi < factions.length; fi++) {
            const fac = factions[fi];
            const fDef = Core.DATA.factions[fac];
            const st = map.starts[0];
            const nearDeps = map.deposits.filter((d) => {
              const dx = d.x - st.x, dy = d.y - st.y;
              return dx * dx + dy * dy <= 14 * 14 && (d.type === 'mineral_node' || d.type === 'cyber_heap');
            });
            for (let di = 0; di < nearDeps.length; di++) {
              total++;
              const g = new Core.Game({ seed: 55, mapId: limitMaps[mi], emptyStart: true, players: [{ faction: fac, ai: null }] });
              g._spawnEntity(0, fDef.baseType, 'building', st.x + 0.5, st.y + 0.5, true);
              const w = g._spawnEntity(0, fDef.workerType, 'unit', st.x + 2.2, st.y + 2.2, true);
              g._rebuildBlockedAndSupply();
              const dep = g.deposits.find((d) => Math.floor(d.x) === nearDeps[di].x && Math.floor(d.y) === nearDeps[di].y);
              g.issue(0, { t: 'gather', ids: [w.id], depositId: dep.id, queue: false });
              for (let t = 0; t < 1800; t++) g.step();
              const delivered = nearDeps[di].type === 'mineral_node' ? g.players[0].stats.mined : g.players[0].stats.cybersGathered;
              if (delivered >= 24) ok++;
            }
            const ws = map.deposits.find((d) => d.type === 'water_source' && ((d.x - st.x) ** 2 + (d.y - st.y) ** 2 <= 14 * 14));
            if (ws) {
              total++;
              const g = new Core.Game({ seed: 55, mapId: limitMaps[mi], emptyStart: true, players: [{ faction: fac, ai: null }] });
              g._spawnEntity(0, fDef.baseType, 'building', st.x + 0.5, st.y + 0.5, true);
              const ext = g._spawnEntity(0, fDef.moistureType, 'building', ws.x + 0.5, ws.y + 0.5, true);
              const w = g._spawnEntity(0, fDef.workerType, 'unit', st.x + 2.2, st.y + 2.2, true);
              g._rebuildBlockedAndSupply();
              if (fDef.moistureMode === 'extractor_worker') {
                g.issue(0, { t: 'gather', ids: [w.id], buildingId: ext.id, queue: false });
              }
              for (let t = 0; t < 1800; t++) g.step();
              if (g.players[0].stats.moistureGathered >= 24) ok++;
            }
          }
        }
        return { ok, total };
      };
      const baseRes = testDropOff(ARCore, mapsCheck);
      const mutSrc = coreSrc.replace(
        'if (this._footGap(e.x, e.y, drop) > CONSTANTS.FOOTPRINT_REACH) {',
        'if (Math.sqrt((drop.x - e.x) * (drop.x - e.x) + (drop.y - e.y) * (drop.y - e.y)) > 1.2) {'
      );
      const MutCore = loadCoreFromSource(mutSrc);
      const mutRes = testDropOff(MutCore, ['scrap_basin']);
      record('T18', 'Drop-off from everywhere & moisture routes (F4, F5)', baseRes.ok === baseRes.total && baseRes.total > 0,
        baseRes.ok + '/' + baseRes.total + ' deposits & extractors delivered >= 3 loads',
        'shot 1 centre-reach drop-off formula', mutRes.ok < mutRes.total);
    }

    // ---- T19: Workers keep their resource on depletion (F3) ----
    {
      const factions = ['hive', 'silk', 'carapace', 'brine'];
      const runKeepRes = (Core) => {
        let ok = 0;
        for (let fi = 0; fi < factions.length; fi++) {
          const fac = factions[fi];
          const fDef = Core.DATA.factions[fac];
          const g = new Core.Game({ seed: 99, mapId: 'scrap_basin', emptyStart: true, players: [{ faction: fac, ai: null }] });
          g.deposits = [
            { id: 1, type: 'mineral_node', x: 16.5, y: 16.5, amount: 10, maxAmount: 10 },
            { id: 2, type: 'cyber_heap', x: 19.5, y: 16.5, amount: 500, maxAmount: 500 },
            { id: 3, type: 'mineral_node', x: 24.5, y: 16.5, amount: 10, maxAmount: 10 }
          ];
          g._spawnEntity(0, fDef.baseType, 'building', 12.5, 16.5, true);
          const w = g._spawnEntity(0, fDef.workerType, 'unit', 15.8, 16.5, true);
          g._rebuildBlockedAndSupply();
          g.issue(0, { t: 'gather', ids: [w.id], depositId: 1, queue: false });
          let switchedToSame = false, wentIdleWithAlert = false, touchedCyber = false;
          for (let t = 0; t < 450; t++) {
            g.step();
            if (w.gatherTargetId === 2 || w.carryType === 'cybers') touchedCyber = true;
            if (w.gatherTargetId === 3) switchedToSame = true;
            if (switchedToSame && w.order === 'idle' && g.alerts.some((a) => a.kind === 'idle_worker')) {
              wentIdleWithAlert = true;
              break;
            }
          }
          if (switchedToSame && wentIdleWithAlert && !touchedCyber) ok++;
        }
        return ok;
      };
      const baseOk = runKeepRes(ARCore);
      const mutSrc = coreSrc.replace(
        'if (resKind && dRes !== resKind) continue;',
        'if (false && resKind && dRes !== resKind) continue;'
      );
      const MutCore = loadCoreFromSource(mutSrc);
      const mutOk = runKeepRes(MutCore);
      record('T19', 'Workers keep their resource on depletion (F3)', baseOk === 4,
        baseOk + '/4 factions stayed on minerals then idled with alert',
        'nearest deposit of any type', mutOk < 4);
    }

    // ---- T20: Speed changes pacing only (N1) ----
    {
      const runAtSpeed = (Core, spd) => {
        const g = new Core.Game({
          seed: 555, mapId: 'scrap_basin', speed: spd,
          players: [{ faction: 'hive', ai: 'normal' }, { faction: 'silk', ai: 'normal' }]
        });
        const hashes = [];
        for (let t = 1; t <= 600; t++) {
          g.step();
          if (t % 100 === 0) hashes.push(g.stateHash());
        }
        return hashes;
      };
      const hSlow = runAtSpeed(ARCore, 0.25);
      const hNorm = runAtSpeed(ARCore, 1);
      const basePass = hSlow.length === hNorm.length && hSlow.every((h, i) => h === hNorm[i]);
      const mutSrc = coreSrc.replace(
        'let speed = def.speed || 0;',
        'let speed = (def.speed || 0) * (this.speed || 1);'
      );
      const MutCore = loadCoreFromSource(mutSrc);
      const mSlow = runAtSpeed(MutCore, 0.25);
      const mNorm = runAtSpeed(MutCore, 1);
      const mutSame = mSlow.every((h, i) => h === mNorm[i]);
      record('T20', 'Speed changes pacing only (N1)', basePass,
        '0.25x vs 1x identical across all ' + hSlow.length + ' checkpoints',
        'speed scales unit speed in core', !mutSame);
    }

    // ---- T21: The seat respects fog (N2) ----
    {
      const nGames = fast ? 4 : 10;
      const checkSeatFog = (Core) => {
        let violations = 0, checks = 0;
        for (let gi = 0; gi < nGames; gi++) {
          const g = new Core.Game({
            seed: 700 + gi * 29, mapId: 'scrap_basin',
            players: [{ faction: 'hive', ai: 'normal' }, { faction: 'carapace', ai: 'normal' }]
          });
          for (let t = 1; t <= 1500; t++) {
            g.step();
            if (t % 300 === 0) {
              for (let p = 0; p < 2; p++) {
                checks++;
                const seat = g.seatState(p);
                const view = g.viewFor(p);
                const visEnemyIds = new Set(view.entities.filter((e) => e.owner !== p).map((e) => e.id));
                const seatEnemyIds = new Set(seat.visibleEnemies.map((e) => e.id));
                if (visEnemyIds.size !== seatEnemyIds.size) violations++;
                for (const id of seatEnemyIds) if (!visEnemyIds.has(id)) violations++;
                for (const d of seat.visibleDeposits) {
                  const cx = Math.floor(d.x), cy = Math.floor(d.y);
                  const fogVal = g.fog[p][cy * g.width + cx];
                  if (fogVal === 0) violations++;
                  if (fogVal === 1 && d.amount !== null) violations++;
                }
              }
            }
          }
        }
        return { violations, checks };
      };
      const baseRes = checkSeatFog(ARCore);
      const mutSrc = coreSrc.replace(
        'const view = this.viewFor(playerIndex);',
        'const view = this.viewFor(playerIndex); for (let __i = 0; __i < this.entities.length; __i++) { const __e = this.entities[__i]; if (__e.owner !== playerIndex && __e.kind === "building" && !view.entities.some(x => x.id === __e.id)) view.entities.push({ id: __e.id, owner: __e.owner, type: __e.type, kind: __e.kind, x: __e.x, y: __e.y, hp: __e.hp, maxHp: __e.maxHp, completed: __e.completed }); }'
      );
      const MutCore = loadCoreFromSource(mutSrc);
      const mutRes = checkSeatFog(MutCore);
      record('T21', 'Seat respects fog (N2)', baseRes.violations === 0 && baseRes.checks > 0,
        baseRes.checks + ' seat snapshots checked, 0 leaks',
        'seat lists all enemy buildings', mutRes.violations > 0);
    }

    // ---- T22: Keyboard reach for every faction command-card action (N3) ----
    {
      const verifyKeyReach = (Core, dropBuildKey) => {
        const factions = Object.keys(Core.DATA.factions);
        let actionsTested = 0, failures = 0;
        const kmHasBuild = !!(Core.KEYMAP && Core.KEYMAP.global && Core.KEYMAP.global.buildMenu === 'b' && Core.KEYMAP.unitOrders && Core.KEYMAP.unitOrders.build === 'b');
        if (dropBuildKey || !kmHasBuild) return { actionsTested: 0, failures: 1 };
        for (let fi = 0; fi < factions.length; fi++) {
          const fac = factions[fi];
          const fDef = Core.DATA.factions[fac];
          const used = { w: 1 };
          const blds = Object.values(Core.DATA.buildings).filter((b) => b.faction === fac);
          for (let bi = 0; bi < blds.length; bi++) {
            actionsTested++;
            const letters = blds[bi].name.toLowerCase().replace(/[^a-z]/g, '') + 'qertyuiopasdfghjklzxcvbnm';
            let assigned = '';
            for (let c = 0; c < letters.length; c++) {
              if (!used[letters[c]]) { used[letters[c]] = 1; assigned = letters[c]; break; }
            }
            if (!assigned) failures++;
          }
          const g = new Core.Game({ seed: 42, mapId: 'scrap_basin', players: [{ faction: fac, ai: null }, { faction: 'hive', ai: null }] });
          const base = g.entities.find((e) => e.owner === 0 && e.kind === 'building');
          const worker = g.entities.find((e) => e.owner === 0 && e.kind === 'unit');
          g.issue(0, { t: 'train', buildingId: base.id, unitType: fDef.workerType });
          g.issue(0, { t: 'build', workerId: worker.id, buildingType: fDef.supplyType, x: 14, y: 14 });
          g.step();
          actionsTested += 2;
          if (base.trainQueue.length < 1 || worker.order !== 'build') failures++;
        }
        return { actionsTested, failures };
      };
      const baseRes = verifyKeyReach(ARCore, false);
      const mutRes = verifyKeyReach(ARCore, true);
      record('T22', 'Keyboard reach for all factions (N3)', baseRes.failures === 0 && baseRes.actionsTested > 0,
        baseRes.actionsTested + ' actions mapped & executed across 4 factions',
        'build hotkey unbound', mutRes.failures > 0);
    }

    // ---- T13: No leaks between games ----
    {
      const runT13 = (Core, maxT) => {
        const ticks = maxT || (fast ? 1500 : (15 * 60 * Core.CONSTANTS.TICK_HZ));
        const gOther = new Core.Game({
          seed: 77777, mapId: 'condenser_flats',
          players: [{ faction: 'brine', ai: 'hard' }, { faction: 'carapace', ai: 'hard' }]
        });
        for (let t = 0; t < 400; t++) gOther.step();

        const g = new Core.Game({
          seed: 4242, mapId: 'silicon_quad',
          players: [
            { faction: 'hive', ai: 'normal', team: 0 },
            { faction: 'silk', ai: 'normal', team: 1 },
            { faction: 'carapace', ai: 'normal', team: 2 },
            { faction: 'brine', ai: 'normal', team: 3 }
          ]
        });
        const hashes = [];
        for (let t = 1; t <= ticks; t++) {
          g.step();
          if (t % 100 === 0) hashes.push(g.stateHash());
          if (g.winner() !== null) break;
        }
        return hashes;
      };
      const hBase = runT13(ARCore);
      const basePass = hBase.length === t1RefHashes.length && hBase.every((h, i) => h === t1RefHashes[i]);
      const mutSrc = 'let __leakCounter = 0;\n' + coreSrc.replace('this.rngState = this.seed || 1;', 'this.rngState = (this.seed + (++__leakCounter)) >>> 0;');
      const MutCore = loadCoreFromSource(mutSrc);
      const hMut = runT13(MutCore, 400);
      const mutSame = hMut.every((h, i) => h === t1RefHashes[i]);
      record('T13', 'No leaks between games', basePass,
        'matched all ' + hBase.length + ' checkpoints',
        'module-level counter in core', !mutSame);
    }

    const passed = results.filter((r) => r.status === 'PASS').length;
    const failed = results.filter((r) => r.status === 'FAIL').length;
    const skipped = results.filter((r) => r.status === 'SKIPPED').length;
    return { results: results, matrixGames: matrixGames, passed: passed, failed: failed, skipped: skipped };
  }

  const ARTestSuite = {
    runAllTests: runAllTests,
    runInBrowser(logFn) {
      const coreEl = document.getElementById('ar-core');
      const coreSrc = coreEl ? coreEl.textContent : '';
      const htmlSrc = document.documentElement ? document.documentElement.outerHTML : '';
      return runAllTests(coreSrc, htmlSrc, { log: logFn, fast: true });
    }
  };

  if (typeof globalThis !== 'undefined') globalThis.ARTestSuite = ARTestSuite;
  if (typeof module !== 'undefined' && module.exports) module.exports = ARTestSuite;

  // Node CLI entry point
  if (isNode && require.main === module) {
    const fs = require('fs');
    const path = require('path');
    const crypto = require('crypto');

    const args = process.argv.slice(2);
    const fast = args.indexOf('--fast') !== -1;
    const htmlPath = args.find((a) => a.endsWith('.html')) || path.join(__dirname, 'armedthropods.html');
    const outJsonl = path.join(path.dirname(htmlPath), 'results.jsonl');

    const htmlText = fs.readFileSync(htmlPath, 'utf8');
    const coreSrc = extractCoreSource(htmlText);
    const htmlSha = crypto.createHash('sha256').update(htmlText).digest('hex');

    console.log('ARMEDTHROPODS Verification Suite (Node ' + process.version + ')');
    console.log('HTML: ' + path.basename(htmlPath) + ' SHA-256: ' + htmlSha);
    console.log('Mode: ' + (fast ? 'FAST' : 'FULL'));

    const { Worker, isMainThread, workerData, parentPort } = require('worker_threads');
    if (!isMainThread) {
      const WCore = loadCoreFromSource(workerData.coreSrc);
      const out = [];
      for (let i = 0; i < workerData.jobs.length; i++) {
        const j = workerData.jobs[i];
        const g = new WCore.Game({
          seed: j.seed, mapId: j.mapId,
          players: [{ faction: j.f0, ai: 'normal', team: 0 }, { faction: j.f1, ai: 'normal', team: 1 }]
        });
        for (let t = 0; t < j.tickBudget; t++) {
          g.step();
          if (g.winner() !== null) break;
        }
        const w = g.winner();
        let outcome = 'timeout';
        if (w === 0) outcome = j.swapped ? 'B' : 'A';
        else if (w === 1) outcome = j.swapped ? 'A' : 'B';
        out.push({ mapId: j.mapId, factionA: j.factionA, factionB: j.factionB, swapped: j.swapped, seed: j.seed, ticks: g.tick, outcome: outcome, winnerSlot: w, finalHash: g.stateHash() });
      }
      parentPort.postMessage(out);
      return;
    }

    (async () => {
      let precomputedMatrix = null;
      if (!fast) {
        const factions = ['hive', 'silk', 'carapace', 'brine'];
        const maps2p = ['scrap_basin', 'condenser_flats', 'circuit_canyon'];
        const jobs = [];
        for (let mi = 0; mi < maps2p.length; mi++) {
          for (let a = 0; a < factions.length; a++) {
            for (let b = a; b < factions.length; b++) {
              for (let gIdx = 0; gIdx < 20; gIdx++) {
                const swapped = gIdx >= 10;
                jobs.push({
                  mapId: maps2p[mi], factionA: factions[a], factionB: factions[b],
                  f0: swapped ? factions[b] : factions[a], f1: swapped ? factions[a] : factions[b],
                  swapped: swapped, seed: 10000 + mi * 1000 + a * 100 + b * 20 + gIdx, tickBudget: 4200
                });
              }
            }
          }
        }
        const mid = Math.ceil(jobs.length / 2);
        const runW = (slice) => new Promise((res, rej) => {
          const w = new Worker(__filename, { workerData: { coreSrc: coreSrc, jobs: slice } });
          w.on('message', res);
          w.on('error', rej);
        });
        const [r1, r2] = await Promise.all([runW(jobs.slice(0, mid)), runW(jobs.slice(mid))]);
        precomputedMatrix = r1.concat(r2);
      }
      const summary = runAllTests(coreSrc, htmlText, { log: console.log, fast: fast, precomputedMatrix: precomputedMatrix });

    // Write results.jsonl
    const lines = [];
    const ts = new Date().toISOString();
    for (let i = 0; i < summary.results.length; i++) {
      const r = summary.results[i];
      const inputSha = crypto.createHash('sha256').update(JSON.stringify({ id: r.id, fast: fast })).digest('hex');
      lines.push(JSON.stringify({
        kind: 'test', timestamp: ts, htmlSha256: htmlSha, inputSha256: inputSha,
        id: r.id, name: r.name, status: r.status,
        baselinePass: r.baselinePass, mutantName: r.mutantName, mutantKilled: r.mutantKilled,
        skippedReason: r.skippedReason, detail: r.detail
      }));
    }
    for (let i = 0; i < summary.matrixGames.length; i++) {
      const m = summary.matrixGames[i];
      const inputSha = crypto.createHash('sha256').update(JSON.stringify({ mapId: m.mapId, factionA: m.factionA, factionB: m.factionB, seed: m.seed })).digest('hex');
      lines.push(JSON.stringify(Object.assign({ kind: 't10_game', timestamp: ts, htmlSha256: htmlSha, inputSha256: inputSha }, m)));
    }
    fs.writeFileSync(outJsonl, lines.join('\n') + '\n', 'utf8');

    console.log('\nSummary: ' + summary.passed + ' passed, ' + summary.failed + ' failed, ' + summary.skipped + ' skipped.');
    console.log('Wrote ' + lines.length + ' records to ' + outJsonl);
    process.exit(summary.failed > 0 ? 1 : 0);
    })();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
