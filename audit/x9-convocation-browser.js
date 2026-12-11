// Provenance: Armedthropods audit check X9 (Kehai Interim, 2026-12-10, MIT). Shot 3, preregistered checks
// "the timer in a real browser" and "no cyber from the UI". Real page, real mouse (CDP Input events).
// Setup (documented, not graded): a controlled hive_ant is made by setting the same fields the infection code sets,
// with controlTicksLeft shortened to 90 so the test doesn't wait 120 s. Everything after setup is real clicks.
const path = require('path'), open = require('./cdp.js');
const file = path.resolve(process.argv[2]);
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = await open(file, 9450); const out = {};
  try {
    await p.ev(`(()=>{const s=document.getElementById('slot-fac-0');s.value='convocation';s.dispatchEvent(new Event('change',{bubbles:true}));return s.value})()`);
    await p.ev(`document.getElementById('btn-start-skirmish').click()`); await sleep(1500);
    out.faction = await p.ev(`ARApp.game.players[ARApp.localPlayer].faction`);
    const toScreen = `((wx,wy)=>{const c=document.getElementById('game-canvas').getBoundingClientRect(),tp=ARRenderer.tilePx*ARApp.camera.zoom;return [c.left+(wx-ARApp.camera.x)*tp,c.top+(wy-ARApp.camera.y)*tp]})`;
    const click = async (q, button='left') => { for (const type of ['mousePressed','mouseReleased']) await p.send('Input.dispatchMouseEvent',{type,x:q[0],y:q[1],button,clickCount:1}); };
    // 1. Select a worker and the core with real clicks; read every command-card label.
    const pts = JSON.parse(await p.ev(`(()=>{const g=ARApp.game,me=ARApp.localPlayer;const all=g.entities;const w=all.find(e=>e.owner===me&&e.type==='conv_worker');const c=all.find(e=>e.owner===me&&e.type==='conv_core');const f=${toScreen};return JSON.stringify({w:f(w.x,w.y),c:f(c.x,c.y),cid:c.id})})()`));
    const cyberNames = await p.ev(`(()=>{const D=ARCore.DATA;return [...Object.values(D.buildings).filter(b=>b.cost&&b.cost.cybers>0).map(b=>b.name),...Object.values(D.upgrades).filter(u=>u.cybernetic).map(u=>u.name)]})()`);
    const labels = [];
    for (const q of [pts.w, pts.c]) { await click(q); await sleep(400);
      labels.push(...await p.ev(`[...document.querySelectorAll('#command-card button, .cmd-btn, [data-cmd]')].map(b=>(b.textContent||'')+' '+(b.title||''))`)); }
    out.cardButtons = labels.length; out.cyberOnCard = labels.filter(l => cyberNames.some(n => n && l.includes(n)));
    // 2. Controlled unit: ordered by real right-click before the timer, ignores it after; walks home and bursts.
    const setup = JSON.parse(await p.ev(`(()=>{const g=ARApp.game,me=ARApp.localPlayer;const c=g.entities.find(e=>e.id===${pts.cid});c.hp=c.maxHp-500;
      const u=g._spawnEntity(1-me,'hive_ant','unit',c.x+7,c.y+2,true);u.owner=me;u.isControlled=true;u.controlTicksLeft=90;u.returningToBurst=false;u.burstCompleted=false;u.order='idle';
      return JSON.stringify({id:u.id,coreHp:c.hp})})()`));
    const unitPt = async () => JSON.parse(await p.ev(`(()=>{const u=ARApp.game.entities.find(e=>e.id===${setup.id});const f=${toScreen};return JSON.stringify(u?f(u.x,u.y):null)})()`));
    let q = await unitPt(); await click(q); await sleep(300);
    out.selectedAfterClick = await p.ev(`JSON.stringify([...(ARApp.selection||ARApp.selected||[])])`);
    const pos0 = JSON.parse(await p.ev(`JSON.stringify((u=>[u.x,u.y])(ARApp.game.entities.find(e=>e.id===${setup.id})))`));
    const away = JSON.parse(await p.ev(`(()=>{const u=ARApp.game.entities.find(e=>e.id===${setup.id});const f=${toScreen};return JSON.stringify(f(u.x+3,u.y+3))})()`));
    await click(away, 'right'); await sleep(250);
    out.orderBeforeTimer = await p.ev(`ARApp.game.entities.find(e=>e.id===${setup.id}).order`); await sleep(1200);
    const pos1 = JSON.parse(await p.ev(`JSON.stringify((u=>[u.x,u.y])(ARApp.game.entities.find(e=>e.id===${setup.id})))`));
    out.movedBeforeTimer = +Math.hypot(pos1[0]-pos0[0], pos1[1]-pos0[1]).toFixed(2);
    // wait for the timer to run out (90 ticks at 15 Hz = 6 s of game time)
    for (let i = 0; i < 40; i++) { await sleep(500); if (await p.ev(`(ARApp.game.entities.find(e=>e.id===${setup.id})||{}).controlTicksLeft<=0`)) break; }
    q = await unitPt(); if (q) { await click(q); await sleep(300); const away2 = [q[0]+60, q[1]+60]; await click(away2, 'right'); await sleep(700); }
    out.afterTimer = await p.ev(`(()=>{const u=ARApp.game.entities.find(e=>e.id===${setup.id});return u?{order:u.order,returning:u.returningToBurst,hp:u.hp}:'gone'})()`);
    for (let i = 0; i < 60; i++) { await sleep(500); const gone = await p.ev(`!ARApp.game.entities.find(e=>e.id===${setup.id}&&e.hp>0)`); if (gone) break; }
    out.coreHpBefore = setup.coreHp; out.coreHpAfter = await p.ev(`ARApp.game.entities.find(e=>e.id===${pts.cid}).hp`);
    out.library = await p.ev(`JSON.stringify(ARApp.game.players[ARApp.localPlayer].sporeLibrary)`);
    out.pageExceptions = p.logs.length; out.firstException = p.logs[0] || '';
  } finally { p.close(); }
  const healed = out.coreHpAfter - out.coreHpBefore;
  const ok = out.faction === 'convocation' && out.cardButtons > 0 && out.cyberOnCard.length === 0 && out.movedBeforeTimer > 1 &&
    out.afterTimer !== null && (out.afterTimer === 'gone' || out.afterTimer.returning) && healed >= 100 && /hive_ant/.test(out.library);
  console.log(JSON.stringify(out)); console.log(`${ok ? 'PASS' : 'FAIL'} X9 Convocation in a real browser: core healed ${healed}`);
})();
