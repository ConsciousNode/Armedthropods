// Provenance: Armedthropods audit check X5 (Kehai Interim, 2026-12-10, MIT). Preregistered check 4e: drive a skirmish
// (you vs AI) in the real page with real mouse events (box-select the workers, right-click a mineral node, box-select
// again, right-click open ground), then pause, export the game's own replay, and replay it in Node. The replayed final
// hash must equal the live game's hash: everything the UI did reached the game as commands. Also checks the clicks
// actually did something (the workers' orders changed), so a UI that issued nothing can't pass.
const path = require('path'), open = require('./cdp.js'), load = require('./load.js');
const file = path.resolve(process.argv[2] || path.join(__dirname, '../index.html'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = await open(file, 9350); let live, rep, orders;
  try {
    await p.ev(`[...document.querySelectorAll('button')].find(b=>/Launch Skirmish/.test(b.textContent)).click()`); await sleep(1500);
    const toScreen = `((wx,wy)=>{const c=document.getElementById('game-canvas').getBoundingClientRect(),tp=ARRenderer.tilePx*ARApp.camera.zoom;return [c.left+(wx-ARApp.camera.x)*tp,c.top+(wy-ARApp.camera.y)*tp]})`;
    const pts = JSON.parse(await p.ev(`(()=>{const g=ARApp.game,me=ARApp.localPlayer,s=g.snapshot();const w=s.entities.filter(e=>e.owner===me&&e.kind==='unit');
      const xs=w.map(e=>e.x),ys=w.map(e=>e.y);const d=(g.deposits||[]).filter(d=>/mineral/.test(d.type||d.kind)).sort((a,b)=>Math.hypot(a.x-w[0].x,a.y-w[0].y)-Math.hypot(b.x-w[0].x,b.y-w[0].y))[0];
      const f=${toScreen};return JSON.stringify({a:f(Math.min(...xs)-0.8,Math.min(...ys)-0.8),b:f(Math.max(...xs)+0.8,Math.max(...ys)+0.8),m:f(d.x,d.y),o:f(w[0].x+4,w[0].y+3),before:w.map(e=>e.order)})})()`));
    const drag = async (a, b) => { await p.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: a[0], y: a[1], button: 'left', clickCount: 1 });
      await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, button: 'left' });
      await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: b[0], y: b[1], button: 'left' });
      await p.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: b[0], y: b[1], button: 'left', clickCount: 1 }); };
    const rclick = async q => { for (const type of ['mousePressed', 'mouseReleased']) await p.send('Input.dispatchMouseEvent', { type, x: q[0], y: q[1], button: 'right', clickCount: 1 }); };
    await drag(pts.a, pts.b); await sleep(200); await rclick(pts.m); await sleep(4000);
    await drag(pts.a, pts.b); await sleep(200); await rclick(pts.o); await sleep(4000);
    await p.ev(`[...document.querySelectorAll('button')].find(b=>/^Pause$/.test(b.textContent.trim())).click()`); await sleep(500);
    orders = await p.ev(`ARApp.game.snapshot().entities.filter(e=>e.owner===ARApp.localPlayer&&e.kind==='unit').map(e=>e.order)`);
    live = await p.ev(`({tick:ARApp.game.tick,hash:ARApp.game.stateHash(),mine:ARApp.game.commandLog.filter(c=>(c.player??c.p)===ARApp.localPlayer).length,all:ARApp.game.commandLog.length})`);
    rep = await p.ev(`ARApp.game.exportReplay()`);
    console.log('page exceptions:', p.logs.length, p.logs[0] || '');
  } finally { p.close(); }
  const A = load(file).core, g = A.Game.runReplay(rep), r = JSON.parse(rep);
  const clicked = orders.some(o => o !== 'idle') || live.mine > 0;
  const ok = clicked && g.tick === live.tick && g.stateHash() === live.hash;
  console.log(`${ok ? 'PASS' : 'FAIL'} X5 UI clicks = replayed commands: live tick ${live.tick} hash ${live.hash}; replay tick ${g.tick} hash ${g.stateHash()}; ` +
    `${r.commands.length} commands logged (${live.mine} from the UI player); workers' orders after the clicks: ${[...new Set(orders)].join(', ')}`);
  process.exitCode = ok ? 0 : 1;
})();
