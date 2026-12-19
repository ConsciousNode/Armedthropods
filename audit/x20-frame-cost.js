// Provenance: Armedthropods audit X20 (Kehai Interim, 2026-12-19, MIT). Per-frame WORK time in the live game loop
// (each requestAnimationFrame callback timed with performance.now), not rAF intervals, which vsync pins at 16.7 ms.
// Same seed, same 200 units spawned at the human's start, camera on them. Builds alternated A,B,A,B on one machine.
const open=require('./cdp.js'), path=require('path');
const files=process.argv.slice(2).map(f=>path.resolve(f));
const setup=`(async()=>{
 window.__ft=[];const raf=window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame=cb=>raf(ts=>{const t0=performance.now();cb(ts);window.__ft.push(performance.now()-t0)});
 document.getElementById('sel-map').value='scrap_basin';document.getElementById('sel-pcount').value='2';
 document.getElementById('inp-seed').value='2020';document.getElementById('slot-fac-0').value='hive';document.getElementById('slot-fac-1').value='carapace';
 document.getElementById('slot-ctrl-0').value='human';document.getElementById('slot-ctrl-1').value='normal';ARApp.startSkirmish();
 await new Promise(r=>setTimeout(r,1500));const g=window.__ARApp.game;const s=g.map.starts[0];
 for(let i=0;i<100;i++){g._spawnEntity(0,'hive_ant','unit',s.x+4+(i%10)*1.2,s.y+4+Math.floor(i/10)*1.2,true);
  g._spawnEntity(1,'cara_tiger','unit',s.x+18+(i%10)*1.2,s.y+4+Math.floor(i/10)*1.2,true);}
 const app=window.__ARApp; if(app.cam){app.cam.x=s.x+2;app.cam.y=s.y;} if(app.camera){app.camera.x=s.x+2;app.camera.y=s.y;}
 await new Promise(r=>setTimeout(r,1000)); window.__ft=[];
 await new Promise(r=>setTimeout(r,8000));
 const t=window.__ft.slice().sort((a,b)=>a-b),q=p=>+t[Math.floor(t.length*p)].toFixed(2);
 return {frames:t.length,units:g.entities.filter(e=>e.kind==='unit').length,tick:g.tick,p50:q(.5),p95:q(.95),max:+t[t.length-1].toFixed(2),mean:+(t.reduce((a,b)=>a+b,0)/t.length).toFixed(2)};})()`;
(async()=>{const out=[];for(const round of [0,1])for(const f of files){const b=await open(f,9400+out.length);
 try{const r=await b.ev(setup);out.push({build:path.basename(path.dirname(f)),round,...r,errors:b.logs.length});}catch(e){out.push({build:f,error:String(e).slice(0,300)})} b.close();}
 console.log(JSON.stringify(out,null,1));})();
