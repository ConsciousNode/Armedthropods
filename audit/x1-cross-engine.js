// Provenance: Armedthropods audit check X1 (Kehai Interim, 2026-12-10, MIT). Preregistered check 4a: the same game's
// stateHash() every 100 ticks for 10,000 ticks, computed in Node (V8 via vm) and in the real page in headless Chrome,
// must be identical. Game: 4 AI players on the 4-player map (the busiest state we can make). Usage: node x1-cross-engine.js [html]
const path = require('path'), load = require('./load.js'), open = require('./cdp.js');
const file = path.resolve(process.argv[2] || path.join(__dirname, '../index.html'));
const N = 10000;
const body = `(function(A){ const maps=Object.keys(A.MAPS); const m=maps.find(k=>(A.MAPS[k].maxPlayers||A.MAPS[k].players||0)>=4)||maps[maps.length-1];
  const g=new A.Game({seed:4242,mapId:m,players:['hive','silk','carapace','brine'].map((f,i)=>({faction:f,ai:'hard',team:i}))});
  const h=[]; for(let t=1;t<=${N};t++){ g.step(); if(t%100===0) h.push(g.stateHash()); } return {map:m, ents:g.snapshot().entities.length, h}; })`;
(async () => {
  const node = eval(body)(load(file).core);
  const p = await open(file); let br;
  try { br = await p.ev(body + '(globalThis.ARCore)'); } finally { p.close(); }
  let firstDiff = -1; for (let i = 0; i < node.h.length; i++) if (node.h[i] !== br.h[i]) { firstDiff = i; break; }
  const ok = firstDiff < 0 && node.h.length === br.h.length && node.h.length === N / 100;
  console.log(`${ok ? 'PASS' : 'FAIL'} X1 cross-engine determinism: map ${node.map}, ${node.h.length} checkpoints, ${node.ents} entities at end; ` +
    (ok ? `all hashes equal (last ${node.h[node.h.length - 1]})` : `first differs at tick ${(firstDiff + 1) * 100}: node ${node.h[firstDiff]} chrome ${br.h[firstDiff]}`));
  process.exitCode = ok ? 0 : 1;
})();
