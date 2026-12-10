// Provenance: Armedthropods audit check X2 (Kehai Interim, 2026-12-10, MIT). Preregistered check 4b. On the 4-player
// map, player 0 is an AI; players 1-3 sit still (ai: null). Run B adds one extra player-1 building (a decoy) in the
// corner farthest from player 0. Until the decoy's cell is first visible to player 0 (its own fog view), player 0's
// state must be identical in both runs: an AI that never saw the decoy can't act on it. Control: the same probe on
// a copy of the core where the AI is handed the enemy's buildings directly (the cheat T9 names) must diverge.
const load = require('./load.js'), vm = require('vm');
const L = load(process.argv[2]);
function core(src) { const sb = { globalThis: {} }; vm.runInNewContext(src, sb); return sb.globalThis.ARCore || sb.ARCore; }
function probe(A, ai) {
  const id = Object.keys(A.MAPS).find(k => (A.MAPS[k].maxPlayers || 2) >= 4);
  const mk = decoy => { const g = new A.Game({ seed: 5, mapId: id, players: ['hive', 'silk', 'carapace', 'brine'].map((f, i) => ({ faction: f, ai: i ? null : ai, team: i })) });
    const me = g.snapshot().entities.filter(e => e.owner === 0)[0]; // Off-diagonal corner (the far corner on the same side): away from where the AI's armies head, so the probe tests
    // the AI's decisions, not pathing. (Placed on the AI's own attack target, units re-path around the unseen
    // building: see AUDIT, finding 3.)
    const cx = me.x < g.width / 2 ? 2.5 : g.width - 3.5, cy = me.y < g.height / 2 ? g.height - 3.5 : 2.5;
    if (decoy) g._spawnEntity(1, Object.values(A.DATA.buildings).find(b => b.faction === 'silk' && b.size === 2).id, 'building', cx, cy, true);
    return { g, cell: Math.floor(cy) * g.width + Math.floor(cx) }; };
  const a = mk(false), b = mk(true); // Entity ids are left out: the decoy takes an id, so later ids shift by one with no change in behaviour.
  const mine = g => JSON.stringify(g.snapshot().entities.filter(e => e.owner === 0).map(e => { const c = Object.assign({}, e); delete c.id; for (const k in c) if (/[iI]d$|[iI]ds$/.test(k)) delete c[k]; return c; }));
  for (let t = 1; t <= 4000; t++) { a.g.step(); b.g.step();
    if (b.g.viewFor(0).fog[b.cell] === 2) return { same: true, until: t, seen: true };
    if (mine(a.g) !== mine(b.g)) return { same: false, until: t }; }
  return { same: true, until: 4000, seen: false }; }
const base = probe(L.core, 'normal');
const cheat = L.src.replace('const aiCmds = runAITick(view, this.aiStates[i], p.ai);',
  'const aiCmds = runAITick(view, this.aiStates[i], p.ai); const enB = this.entities.filter((e)=>e.owner!==i && e.kind==="building").pop(); if(enB) aiCmds.push({t:"attack", ids:this.entities.filter(e=>e.owner===i && e.kind==="unit").map(e=>e.id), targetId:enB.id});');
const ctrl = cheat === L.src ? null : probe(core(cheat), 'normal');
const ok = base.same && ctrl && !ctrl.same;
console.log(`${ok ? 'PASS' : 'FAIL'} X2 fog probe: player 0 ${base.same ? 'identical' : 'DIVERGED'} with and without an unseen decoy ${base.same ? 'for ' + base.until + ' ticks' + (base.seen ? ' (until the decoy came into view)' : ' (never saw it)') : 'at tick ' + base.until}; cheating-AI control ${ctrl ? (ctrl.same ? 'did NOT diverge (blind probe)' : 'diverged at tick ' + ctrl.until) : 'could not be built'}`);
process.exitCode = ok ? 0 : 1;
