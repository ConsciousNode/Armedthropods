// Provenance: Armedthropods audit check X11 (Kehai Interim, 2026-12-10, MIT). Shot 3 preregistered check 2:
// strategy signatures on seeds T26 didn't use (61000-61002), on the 4-player map silicon_quad, measured from the
// OUTSIDE (entity positions and ownership), never from the AI's own waveLog. Forced strategy vs a passive opponent.
// "Arrival" = first tick at least N of the AI's combat units are within 10 cells of the passive player's main base.
const {core:C}=require('./load.js')(process.argv[2]);const D=C.DATA;
const facs=['hive','silk','carapace','brine','convocation'],strats=['rush','boom','tech','turtle','harass','timing'],seeds=[61000,61001,61002];
const isCombat=e=>e.kind==='unit'&&!D.units[e.type].isWorker;
const defense=e=>e.kind==='building'&&(D.buildings[e.type].atk>0);
const tier3=e=>e.kind==='building'&&D.buildings[e.type].tier===3&&e.completed;
const rows=[];
for(const fac of facs)for(const st of strats)for(const sd of seeds){
 const g=new C.Game({seed:sd,mapId:'silicon_quad',players:[{faction:fac,ai:'normal',forcedStrategy:st},{faction:'carapace',ai:null}]});
 const base=g.entities.find(e=>e.owner===1&&e.kind==='building');
 let arr1=-1,arr3=-1,maxNear5400=0,w5400=null,defAtArr=null,t3AtArr=null,resAtArr=null,minNearArr=null;
 for(let t=1;t<=10800;t++){g.step();
  const mine=g.entities.filter(e=>e.owner===0&&e.hp>0);
  const near=mine.filter(e=>isCombat(e)&&Math.hypot(e.x-base.x,e.y-base.y)<=10).length;
  if(t<=5400)maxNear5400=Math.max(maxNear5400,near);
  if(near>=1&&arr1<0)arr1=t;
  if(near>=3&&arr3<0){arr3=t;defAtArr=mine.filter(defense).length;t3AtArr=fac==='convocation'?!!g.players[0].research.conv_inoc_2:mine.some(tier3);
    resAtArr=Object.keys(g.players[0].research).filter(k=>g.players[0].research[k]).length;}
  if(t===5400)w5400=mine.filter(e=>e.kind==='unit'&&D.units[e.type].isWorker).length;
  if(g.winner()!==null)break;}
 rows.push({fac,st,sd,arr1,arr3,maxNear5400,w5400,defAtArr,t3AtArr,resAtArr,winner:g.winner(),tick:g.tick});
 process.stderr.write('.');}
require('fs').writeFileSync(process.env.OUT||'/tmp/x11.json',JSON.stringify(rows));
const med=a=>{a=a.slice().sort((x,y)=>x-y);return a[Math.floor(a.length/2)]};
const verdict=[];
for(const fac of facs){const R=st=>rows.filter(r=>r.fac===fac&&r.st===st);
 const v={fac};
 v.rush=R('rush').map(r=>r.arr3).join('/');v.rushOk=R('rush').every(r=>r.arr3>0&&r.arr3<3600);
 v.boom=med(R('boom').map(r=>r.w5400))+' vs rush '+med(R('rush').map(r=>r.w5400));v.boomOk=med(R('boom').map(r=>r.w5400))>=1.3*med(R('rush').map(r=>r.w5400));
 v.tech=R('tech').map(r=>`${r.arr3}:${r.t3AtArr?'T3':'noT3'}:${r.resAtArr}r`).join(' ');v.techOk=R('tech').every(r=>r.arr3>0&&r.t3AtArr&&r.resAtArr>=2);
 v.turtle=R('turtle').map(r=>`${r.arr1}:${r.defAtArr}def`).join(' ');v.turtleOk=R('turtle').every(r=>r.arr1>=6000&&(fac==='convocation'||r.defAtArr>=3));
 v.harass=R('harass').map(r=>`${r.arr1}:max${r.maxNear5400}`).join(' ');v.harassOk=R('harass').every(r=>r.arr1>0&&r.arr1<5400&&r.maxNear5400<=6);
 v.timing=R('timing').map(r=>r.arr1).join('/');v.timingOk=R('timing').every(r=>r.arr1>=C.CONSTANTS.AI_STRATEGIES.timing.timingMinTick);
 verdict.push(v);console.log(JSON.stringify(v));}
