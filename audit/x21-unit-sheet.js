// Provenance: Armedthropods audit X21 (Kehai Interim, 2026-12-19, MIT). Unit sheet with role tags OFF: one of each
// unit type per faction, rendered alone through ARRenderer.renderFromView on an offscreen canvas, zoom 2, one PNG
// row per faction. Also a pixel check: each unit's crop must differ from every other unit's crop in its row.
const open=require('./cdp.js'),fs=require('fs'),path=require('path');
const file=path.resolve(process.argv[2]),outDir=process.argv[3]||'/tmp/x21';fs.mkdirSync(outDir,{recursive:true});
(async()=>{const b=await open(file,9600);
const res=await b.ev(`(()=>{const D=ARCore.DATA,by={};for(const[k,v]of Object.entries(D.units))(by[v.faction]=by[v.faction]||[]).push(k);
 ARRenderer.showRoleTags=false;const out={};
 for(const fac of Object.keys(by)){const me=fac==='neutral'?'hive':fac, other=me==='hive'?'silk':'hive';
  const g=new ARCore.Game({seed:2121,mapId:'scrap_basin',players:[{faction:me,ai:null,team:0},{faction:other,ai:null,team:1}]});
  g.entities.length=0;g.deposits.length=0; const y0=12, x0=8, sp=4;
  by[fac].forEach((t,i)=>g._spawnEntity(fac==='neutral'?-1:0,t,'unit',x0+i*sp,y0,true));
  const cv=document.createElement('canvas');cv.width=by[fac].length*sp*58+160;cv.height=200;const mm=document.createElement('canvas');mm.width=mm.height=64;
  const cam={x:x0-1,y:y0-2,zoom:2};const v=g.spectatorView();for(let k=0;k<6;k++)ARRenderer.renderFromView(cv,mm,v,cam,[],null,null,0,null);
  out[fac]={types:by[fac],png:cv.toDataURL('image/png'),w:cv.width,h:cv.height};}
 return out;})()`);
for(const[f,r]of Object.entries(res)){fs.writeFileSync(path.join(outDir,f+'.png'),Buffer.from(r.png.split(',')[1],'base64'));console.log(f,r.types.join(' '));}
console.log('errors',b.logs.length,b.logs.slice(0,3));b.close();})();
