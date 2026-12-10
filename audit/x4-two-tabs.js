// Provenance: Armedthropods audit check X4 (Kehai Interim, 2026-12-10, MIT). Preregistered check 4d: two tabs of the
// real page in one headless Chrome, joined over BroadcastChannel by clicking Host / Join / Start, play lockstep for
// ~60 s while both sides send gather and move commands through the same queue the UI uses. Pass: both reach the same
// ticks with equal stateHash at every hash checkpoint and no correction. Then one tab's game is nudged (a worker moved
// half a cell; the state hash rounds positions to 1/1000 of a cell, so a hair-width nudge can be invisible to it) from the console: the host must correct it ("Resynced"), and the hashes must agree again afterwards.
// Usage: node x4-two-tabs.js [html]   (served over http://127.0.0.1 so the two tabs share an origin)
const { spawn } = require('child_process'), path = require('path'), fs = require('fs');
const file = path.resolve(process.argv[2] || path.join(__dirname, '../index.html'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const dir = fs.mkdtempSync('/tmp/x4-'); fs.copyFileSync(file, dir + '/index.html');
  const srv = spawn('python3', ['-m', 'http.server', '8765', '--bind', '127.0.0.1'], { cwd: dir, stdio: 'ignore' });
  const port = 9340, chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    `--remote-debugging-port=${port}`, '--window-size=1280,800', '--user-data-dir=/tmp/x4-prof', 'about:blank'], { stdio: 'ignore' });
  try {
    await sleep(2500);
    const mk = async () => { const t = await (await fetch(`http://127.0.0.1:${port}/json/new?http://127.0.0.1:8765/index.html`, { method: 'PUT' })).json();
      const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); let id = 0; const pend = {}, logs = [];
      ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } if (d.method === 'Runtime.exceptionThrown') logs.push(JSON.stringify(d.params.exceptionDetails).slice(0, 300)); };
      const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
      await send('Runtime.enable');
      // Headless background tabs throttle timers; keep both tabs running at full rate.
      await send('Emulation.setFocusEmulationEnabled', { enabled: true }); await send('Page.setWebLifecycleState', { state: 'active' }).catch(() => {});
      const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };
      return { ev, logs, ws }; };
    const H = await mk(); const G = await mk(); await sleep(3000);
    await H.ev(`document.getElementById('btn-bc-host').click()`); await sleep(300);
    await G.ev(`document.getElementById('btn-bc-join').click()`); await sleep(1500);
    await H.ev(`document.getElementById('btn-mp-start').click()`); await sleep(2000);
    const orders = side => `(()=>{const g=ARApp.game,me=ARApp.localPlayer,s=g.snapshot();const ws=s.entities.filter(e=>e.owner===me&&e.kind==='unit').map(e=>e.id);
      const dep=s.entities.length&&g.snapshot().deposits?g.snapshot().deposits:null; const d=(g.deposits||[]).filter(x=>x.type==='mineral_node'||x.kind==='mineral_node');
      if(ws.length&&d.length) ARApp.lockstep.queueLocalCommand({t:'gather',ids:ws.slice(0,2),depositId:d[me%d.length].id,queue:false});
      if(ws.length>2) ARApp.lockstep.queueLocalCommand({t:'move',ids:ws.slice(2),x:20+me*10,y:20,queue:false}); return ws.length})()`;
    console.log('workers (host, guest):', await H.ev(orders('H')), await G.ev(orders('G')));
    const state = s => s.ev(`JSON.stringify({tick:ARApp.game.tick,status:ARApp.lockstep.status,msg:ARApp.lockstep.statusMessage,corr:ARApp.lockstep.correctionCount,notice:ARApp.lockstep.hudNotice,local:ARApp.lockstep.localHashes,remote:ARApp.lockstep.remoteHashes})`).then(JSON.parse);
    const compare = (h, g) => { let n = 0, bad = 0; for (const t in h.local) if (g.local[t] !== undefined) { n++; if (h.local[t] !== g.local[t]) bad++; } return { n, bad }; };
    await sleep(60000);
    let h = await state(H), g = await state(G), c = compare(h, g);
    const phase1 = c.n >= 10 && !c.bad && h.corr === 0 && g.corr === 0 && h.status === 'running' && g.status === 'running';
    console.log(`${phase1 ? 'PASS' : 'FAIL'} X4a two tabs, ~60 s lockstep: host tick ${h.tick}, guest tick ${g.tick}, ${c.n} shared hash checkpoints, ${c.bad} differ; corrections ${h.corr}/${g.corr}; status ${h.status}/${g.status} ${h.msg || ''}${g.msg || ''}`);
    // Phase 2: nudge the guest's game state from the console (not through any command).
    await G.ev(`(()=>{const e=ARApp.game.entities.find(e=>e.owner===ARApp.localPlayer&&e.kind==='unit'); e.x+=0.5; return e.id})()`);
    await sleep(15000);
    h = await state(H); g = await state(G);
    const after = {}; for (const t in h.local) if (+t > g.tick - 400 && g.local[t] !== undefined) after[t] = h.local[t] === g.local[t];
    const okAfter = Object.keys(after).length > 0 && Object.values(after).every(Boolean);
    const phase2 = (h.corr + g.corr) >= 1 && /Resynced/.test(h.notice + g.notice) && okAfter && h.status === 'running' && g.status === 'running';
    console.log(`${phase2 ? 'PASS' : 'FAIL'} X4b forced drift is corrected: corrections ${h.corr}/${g.corr}, notice "${g.notice || h.notice}", status ${h.status}/${g.status}, last ${Object.keys(after).length} shared checkpoints all equal: ${okAfter}`);
    console.log('page exceptions:', H.logs.length + G.logs.length, (H.logs[0] || G.logs[0] || '').slice(0, 200));
    process.exitCode = phase1 && phase2 ? 0 : 1; H.ws.close(); G.ws.close();
  } finally { chrome.kill(); srv.kill(); }
})();
