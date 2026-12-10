// Provenance: Armedthropods audit check X2 (Kehai Interim, 2026-12-10, MIT; rewritten for shot 2). On the 4-player
// map, player 0 is an AI and players 1-3 sit still. Both runs spawn a decoy player-1 building in an unseen far corner
// (so entity ids line up); the control run removes it again at once. Player 0's AI command stream (logged at the
// runAITick call) must be identical in both runs until the decoy is first visible to player 0 or a game ends.
// Comparing commands, not unit positions: once the AI wins, the decoy legitimately keeps player 1 alive, which changes
// the state for reasons that are not fog. Control: an AI handed an enemy building directly must diverge.
const load = require('./load.js'), vm = require('vm');
const L = load(process.argv[2]);
const CALL = /const aiCmds = runAITick\(([^)]*)\);/;
function core(src) { const sb = { globalThis: {} }; vm.runInNewContext(src, sb); return [sb.globalThis.ARCore || sb.ARCore, sb.globalThis]; }
function probe(src) {
  const run = keep => { const [A, G] = core(src); G.__log = [];
    const id = Object.keys(A.MAPS).find(k => (A.MAPS[k].maxPlayers || 2) >= 4);
    const g = new A.Game({ seed: 5, mapId: id, players: ['hive', 'silk', 'carapace', 'brine'].map((f, i) => ({ faction: f, ai: i ? null : 'normal', team: i })) });
    const me = g.snapshot().entities.filter(e => e.owner === 0)[0];
    const cx = me.x < g.width / 2 ? 2.5 : g.width - 3.5, cy = me.y < g.height / 2 ? g.height - 3.5 : 2.5;
    const before = g.entities.length;
    g._spawnEntity(1, Object.values(A.DATA.buildings).find(b => b.faction === 'silk' && b.size === 2).id, 'building', cx, cy, true);
    const d = g.entities[before];
    if (!keep) { g.entities.splice(before, 1); if (g._rebuildBlockedAndSupply) g._rebuildBlockedAndSupply(); }
    return { g, G, cell: Math.floor(cy) * g.width + Math.floor(cx) }; };
  const a = run(false), b = run(true);
  for (let t = 1; t <= 6000; t++) { a.g.step(); b.g.step();
    if (b.g.viewFor(0).fog[b.cell] === 2) return { same: true, until: t, why: 'the decoy came into view' };
    const n = Math.min(a.G.__log.length, b.G.__log.length);
    for (let i = 0; i < n; i++) if (a.G.__log[i] !== b.G.__log[i]) return { same: false, until: t };
    if (a.g.winner() !== null || b.g.winner() !== null) return { same: true, until: t, why: 'a game ended' }; }
  return { same: true, until: 6000, why: 'never saw it' }; }
const log = L.src.replace(CALL, (m) => m + ' if (globalThis.__log && i === 0) globalThis.__log.push(this.tick + ":" + JSON.stringify(aiCmds));');
const cheat = log.replace(CALL, (m) => m + ' { const enB = this.entities.filter((e) => e.owner !== i && e.kind === "building").pop(); if (enB) aiCmds.push({ t: "attack", ids: this.entities.filter((e) => e.owner === i && e.kind === "unit").map((e) => e.id), targetId: enB.id }); }');
if (log === L.src) { console.log('FAIL X2: could not find the runAITick call to log'); process.exit(1); }
const base = probe(log), ctrl = probe(cheat);
const ok = base.same && !ctrl.same;
console.log(`${ok ? 'PASS' : 'FAIL'} X2 fog probe: player 0's AI commands ${base.same ? 'identical' : 'DIVERGED'} with and without an unseen decoy ${base.same ? 'for ' + base.until + ' ticks (' + base.why + ')' : 'at tick ' + base.until}; cheating-AI control ${ctrl.same ? 'did NOT diverge (blind probe)' : 'diverged at tick ' + ctrl.until}`);
process.exitCode = ok ? 0 : 1;
