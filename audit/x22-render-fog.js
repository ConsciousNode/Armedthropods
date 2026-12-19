// Provenance: Armedthropods audit X22 (Kehai Interim, 2026-12-19, MIT). Render-level fog: through the in-game entry
// ARRenderer.render(..., localPlayer=0, spectator=false), plant enemy units + a projectile + an effect on cells that
// are NOT visible to player 0; the main canvas and minimap pixels must not change. Baseline noise measured by
// rendering the unchanged scene twice. Control: same plant rendered as spectator must change pixels.
const open=require('./cdp.js'),path=require('path');
(async()=>{const b=await open(path.resolve(process.argv[2]),9700);
const r=await b.ev(`(()=>{ARRenderer.reducedMotion=true;
 const mk=()=>{const g=new ARCore.Game({seed:2222,mapId:'scrap_basin',players:[{faction:'hive',ai:null,team:0},{faction:'brine',ai:null,team:1}]});for(let i=0;i<30;i++)g.step();return g};
 const cv=document.createElement('canvas');cv.width=960;cv.height=540;const mm=document.createElement('canvas');mm.width=mm.height=160;
 const snap=()=>[cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data,mm.getContext('2d').getImageData(0,0,160,160).data];
 const diff=(a,b)=>{let n=0;for(let k=0;k<2;k++)for(let i=0;i<a[k].length;i+=4)if(a[k][i]!==b[k][i]||a[k][i+1]!==b[k][i+1]||a[k][i+2]!==b[k][i+2])n++;return n};
 const g0=mk(); const s=g0.map.starts[1]; const fog=g0.viewFor(0).fog,W=g0.width;
 const pts=[];for(let i=0;i<12;i++)pts.push({x:s.x+3+(i%4)*1.5,y:s.y+3+Math.floor(i/4)*1.5});
 const fogAt=pts.map(p=>fog[Math.floor(p.y)*W+Math.floor(p.x)]);
 const cam={x:s.x-4,y:s.y-4,zoom:1};
 const plant=g=>{pts.forEach((p,i)=>g._spawnEntity(1,i%2?'brine_crab':'brine_octo','unit',p.x,p.y,true));
   g.projectiles.push({x:s.x+5,y:s.y+5,vx:0.3,vy:0.1,atkType:'normal',owner:1,dmg:1,targetId:-1,ttl:30});
   g.effects.push({x:s.x+6,y:s.y+4,radius:2,ttl:20,kind:'ring'});};
 const run=(spect,doPlant)=>{const g=mk();if(doPlant)plant(g);ARRenderer.render(cv,mm,g,cam,0,spect,[],null,null,0,null);return snap()};
 const A1=run(false,false),A2=run(false,false),B=run(false,true),S1=run(true,false),S2=run(true,true);
 return {fogAtPlantCells:[...new Set(fogAt)],baselineNoisePx:diff(A1,A2),hiddenPlantDiffPx:diff(A1,B),controlSpectatorDiffPx:diff(S1,S2)};})()`);
console.log(JSON.stringify(r),'errors',b.logs.length,b.logs.slice(0,2));
console.log((r.fogAtPlantCells.every(f=>f!==2)&&r.hiddenPlantDiffPx<=r.baselineNoisePx&&r.controlSpectatorDiffPx>r.baselineNoisePx)?'PASS X22 nothing hidden reaches the pixels':'FAIL X22');b.close();})();
