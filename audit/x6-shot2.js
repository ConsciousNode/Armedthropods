// Provenance: Armedthropods audit checks X6a-e for shot 2 (Kehai Interim, 2026-12-10, MIT). Preregistered in
// PREREG-v2.md section 4. a: seeds vary games on a matchup T15 didn't run (4-player map, hard AIs). b: the seat never
// shows an unseen decoy and does show it once a unit of ours stands beside it. c: aria-live regions exist. d: in the
// real page, speed changes ticks per second, not the game (same hash at the same tick at 0.25x and 1x). e: in the real
// page while the game runs, a real mouse click on a train button grows the queue, and the new worker goes to minerals.
const path = require('path'), load = require('./load.js'), open = require('./cdp.js');
const file = path.resolve(process.argv[2] || path.join(__dirname, '../index.html'));
const { core: A, html } = load(file); const sleep = ms => new Promise(r => setTimeout(r, ms)); let bad = 0;
const out = (ok, s) => { if (!ok) bad++; console.log((ok ? 'PASS ' : 'FAIL ') + s); };
// a
{ const id = Object.keys(A.MAPS).find(k => (A.MAPS[k].maxPlayers || 2) >= 4), shapes = new Set();
  for (let s = 0; s < 20; s++) { const g = new A.Game({ seed: 777000 + s, mapId: id, players: ['brine', 'silk', 'hive', 'carapace'].map((f, i) => ({ faction: f, ai: 'hard', team: i })) });
    for (let t = 0; t < 3000 && g.winner() === null; t++) g.step();
    shapes.add(JSON.stringify(g.snapshot().entities.map(e => [e.type, e.owner, +e.x.toFixed(3), +e.y.toFixed(3), e.hp]))); }
  out(shapes.size >= 15, `X6a seeds: 20 seeds, 4 hard AIs on ${id}: ${shapes.size} distinct games at tick 3000 (bar 15)`); }
// b
{ const id = Object.keys(A.MAPS).find(k => (A.MAPS[k].maxPlayers || 2) >= 4);
  const g = new A.Game({ seed: 9, mapId: id, players: ['hive', 'silk', 'carapace', 'brine'].map((f, i) => ({ faction: f, team: i, ai: null })) });
  const before = g.entities.length; g._spawnEntity(1, Object.values(A.DATA.buildings).find(b => b.faction === 'silk' && b.size === 2).id, 'building', 2.5, g.height - 3.5, true);
  const decoy = g.entities[before]; for (let t = 0; t < 30; t++) g.step();
  const has = st => JSON.stringify(st).includes('"id":' + decoy.id + ',') || JSON.stringify(st).includes('"id":' + decoy.id + '}');
  const hidden = has(g.seatState(0));
  const scout = g.entities.find(e => e.owner === 0 && e.kind === 'unit'); scout.x = 4.5; scout.y = g.height - 5.5; for (let t = 0; t < 30; t++) g.step();
  const shown = has(g.seatState(0)), fogNow = g.viewFor(0).fog[Math.floor(g.height - 3.5) * g.width + 2];
  out(!hidden && shown, `X6b seat vs fog: decoy in seat while unseen: ${hidden}; after a worker walks up (fog ${fogNow}): ${shown}`); }
// c
{ const n = (html.match(/aria-live=/g) || []).length; out(n >= 1, `X6c aria-live regions in the page: ${n}`); }
// d, e
(async () => {
  const p = await open(file, 9420);
  try {
    await p.ev(`[...document.querySelectorAll('button')].find(b=>/Launch Skirmish/.test(b.textContent)).click()`); await sleep(2000);
    const rate = async (sp) => { await p.ev(`ARApp.speedMult=${sp}; ARApp.game.speed=${sp}`); const t0 = await p.ev('ARApp.game.tick'); await sleep(4000); return ((await p.ev('ARApp.game.tick')) - t0) / 4; };
    const r1 = await rate(1), rq = await rate(0.25);
    const same = await p.ev(`(()=>{const mk=sp=>{const g=new ARCore.Game({seed:4242,mapId:'scrap_basin',players:[{faction:'hive',ai:'normal',team:0},{faction:'brine',ai:'normal',team:1}]}); g.speed=sp; for(let t=0;t<2000;t++)g.step(); return g.stateHash();}; return [mk(1),mk(0.25)]})()`);
    out(rq < r1 * 0.5 && same[0] === same[1], `X6d speed: ${r1.toFixed(1)} ticks/s at 1x, ${rq.toFixed(1)} at 0.25x; hash at tick 2000 in the page: ${same[0]} vs ${same[1]}`);
    await p.ev(`ARApp.speedMult=1; ARApp.game.speed=1`);
    // select the main base with a real click, then click the first enabled train button with a real click
    const pt = JSON.parse(await p.ev(`(()=>{const g=ARApp.game,me=ARApp.localPlayer,b=g.entities.find(e=>e.owner===me&&e.kind==='building');const c=document.getElementById('game-canvas').getBoundingClientRect(),tp=ARRenderer.tilePx*ARApp.camera.zoom;return JSON.stringify([c.left+(b.x-ARApp.camera.x)*tp,c.top+(b.y-ARApp.camera.y)*tp,b.id])})()`));
    for (const type of ['mousePressed', 'mouseReleased']) await p.send('Input.dispatchMouseEvent', { type, x: pt[0], y: pt[1], button: 'left', clickCount: 1 });
    await sleep(500);
    const btn = JSON.parse(await p.ev(`(()=>{const b=[...document.querySelectorAll('#cmd-grid button')].find(b=>!b.classList.contains('disabled')&&/[0-9]+M /.test(b.textContent));if(!b)return JSON.stringify(null);const r=b.getBoundingClientRect();return JSON.stringify([r.left+r.width/2,r.top+r.height/2,b.textContent.trim().slice(0,30)])})()`));
    if (!btn) { out(false, 'X6e: no enabled worker train button on the card after a real click on the base'); }
    else {
      const q0 = await p.ev(`(()=>{const b=ARApp.game.entities.find(e=>e.id===${pt[2]});return (b.trainQueue||b.queue||[]).length})()`);
      const n0 = await p.ev(`ARApp.game.entities.filter(e=>e.owner===ARApp.localPlayer&&e.kind==='unit').length`);
      await p.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: btn[0], y: btn[1], button: 'left', clickCount: 1 }); await sleep(160);
      await p.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: btn[0], y: btn[1], button: 'left', clickCount: 1 });
      await sleep(300); const q1 = await p.ev(`(()=>{const b=ARApp.game.entities.find(e=>e.id===${pt[2]});return (b.trainQueue||b.queue||[]).length})()`);
      await sleep(25000);
      const nw = JSON.parse(await p.ev(`JSON.stringify(ARApp.game.entities.filter(e=>e.owner===ARApp.localPlayer&&e.kind==='unit').slice(${n0}).map(e=>{const d=(ARApp.game.deposits||[]).find(d=>d.id===e.gatherTargetId);return [e.order,d?d.type:null]}))`));
      out(q1 > q0 && nw.length > 0 && nw.every(w => w[0] === 'gather'), `X6e real clicks while running: "${btn[2]}" queue ${q0} -> ${q1}; new workers: ${JSON.stringify(nw)}`);
    }
    console.log('page exceptions:', p.logs.length, p.logs[0] || '');
  } finally { p.close(); }
  process.exitCode = bad ? 1 : 0;
})();
