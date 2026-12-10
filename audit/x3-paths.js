// Provenance: Armedthropods audit check X3 (Kehai Interim, 2026-12-10, MIT). Preregistered check 4c, widened: paths
// around buildings as well as terrain (T6 only ever passed blocked = null). For each map, an AI game is run to tick
// 3000 so bases exist; I build my own blocked grid from the snapshot's buildings (footprint: size x size cells starting
// floor(size/2) up-left of the centre cell), then for 100 fresh pairs check the core's findPath against my own
// 8-connected Dijkstra (rules from the spec + REPORT: rubble and buildings impassable, no step between elevations
// more than half apart, no diagonal corner-cutting). Every step of every returned path is validated by my code too.
// Control: the same pairs with buildings left out of MY grid must disagree somewhere (proves buildings are in the loop).
const path = require('path'), load = require('./load.js');
const A = load(process.argv[2]).core, T = A.CONSTANTS.TERRAIN;
const elev = t => t === T.HIGH ? 1 : t === T.RAMP ? 0.5 : 0;
function myBlocked(g) { const w = g.width, b = new Uint8Array(w * g.height);
  for (const e of g.snapshot().entities) { if (e.kind !== 'building' || e.hp <= 0) continue; const s = A.DATA.buildings[e.type].size || 2, h = Math.floor(s / 2);
    for (let dy = -h; dy < s - h; dy++) for (let dx = -h; dx < s - h; dx++) { const x = Math.floor(e.x) + dx, y = Math.floor(e.y) + dy; if (x >= 0 && y >= 0 && x < w && y < g.height) b[y * w + x] = 1; } }
  return b; }
function ok(m, b, x, y) { return x >= 0 && y >= 0 && x < m.width && y < m.height && m.tiles[y * m.width + x] !== T.RUBBLE && !(b && b[y * m.width + x]); }
function step(m, b, x0, y0, x1, y1) { if (!ok(m, b, x1, y1)) return false; const t = (x, y) => elev(m.tiles[y * m.width + x]);
  if (Math.abs(t(x0, y0) - t(x1, y1)) > 0.5) return false;
  if (x0 !== x1 && y0 !== y1) { if (!ok(m, b, x1, y0) || !ok(m, b, x0, y1)) return false;
    for (const [ax, ay] of [[x1, y0], [x0, y1]]) if (Math.abs(t(x0, y0) - t(ax, ay)) > 0.5 || Math.abs(t(x1, y1) - t(ax, ay)) > 0.5) return false; }
  return true; }
function dij(m, b, x0, y0, x1, y1) { if (!ok(m, b, x0, y0) || !ok(m, b, x1, y1)) return null; const w = m.width, n = w * m.height, d = new Float64Array(n).fill(Infinity); d[y0 * w + x0] = 0;
  const done = new Uint8Array(n); const q = [[0, y0 * w + x0]];
  while (q.length) { let bi = 0; for (let i = 1; i < q.length; i++) if (q[i][0] < q[bi][0]) bi = i; const [dc, c] = q.splice(bi, 1)[0]; if (done[c]) continue; done[c] = 1;
    if (c === y1 * w + x1) return dc; const cx = c % w, cy = (c - cx) / w;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { if (!dx && !dy) continue; const nx = cx + dx, ny = cy + dy; if (!step(m, b, cx, cy, nx, ny)) continue;
      const nd = dc + (dx && dy ? Math.SQRT2 : 1), ni = ny * w + nx; if (nd < d[ni]) { d[ni] = nd; q.push([nd, ni]); } } }
  return null; }
let bad = 0, pairs = 0, withBld = 0, ctrlDiff = 0; let seed = 99991; const rnd = () => (seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296;
for (const id of Object.keys(A.MAPS)) {
  const pl = ['hive', 'silk', 'carapace', 'brine'].slice(0, (A.MAPS[id].maxPlayers || 2)).map((f, i) => ({ faction: f, ai: 'normal', team: i }));
  const g = new A.Game({ seed: 1, mapId: id, players: pl }); for (let t = 0; t < 3000 && g.winner() === null; t++) g.step();
  const m = A.MAPS[id], b = myBlocked(g); let nb = 0; for (const v of b) nb += v;
  for (let k = 0; k < 100; k++) {
    const sx = Math.floor(rnd() * m.width), sy = Math.floor(rnd() * m.height), gx = Math.floor(rnd() * m.width), gy = Math.floor(rnd() * m.height);
    const want = dij(m, b, sx, sy, gx, gy), got = A.findPath(m, b, sx, sy, gx, gy, { isAir: false }); pairs++;
    const noB = dij(m, null, sx, sy, gx, gy); if ((noB === null) !== (want === null) || (noB !== null && Math.abs(noB - want) > 1e-9)) ctrlDiff++;
    if (want === null) { if (got !== null) { bad++; console.log('FAIL', id, 'path to unreachable goal'); } continue; }
    if (got === null) { bad++; console.log('FAIL', id, 'no path to reachable goal', sx, sy, gx, gy); continue; }
    let len = 0; for (let i = 1; i < got.length; i++) { const a = got[i - 1], c = got[i];
      if (!step(m, b, Math.floor(a.x), Math.floor(a.y), Math.floor(c.x), Math.floor(c.y))) { bad++; console.log('FAIL', id, 'illegal step', a, c); break; }
      len += Math.sqrt((c.x - a.x) ** 2 + (c.y - a.y) ** 2); }
    if (len > 1.01 * want + 1) { bad++; console.log('FAIL', id, 'long path', len, want); }
    if (got.some(p => b[Math.floor(p.y) * m.width + Math.floor(p.x)])) withBld++;
  }
  console.log(`${id}: ${nb} building cells blocked at tick ${g.tick}`);
}
const ctrlOk = ctrlDiff > 0;
console.log(`${!bad && ctrlOk ? 'PASS' : 'FAIL'} X3 paths around terrain and buildings: ${pairs} pairs, ${bad} failures; control (buildings removed from my grid) changes ${ctrlDiff} answers${ctrlOk ? '' : ' (buildings never mattered: check is blind)'}`);
process.exitCode = !bad && ctrlOk ? 0 : 1;
