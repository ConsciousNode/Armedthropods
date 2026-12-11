// X11b: follow-up to X11. For Convocation under turtle and timing (and Hive as a control), what are the AI's combat
// units doing near the passive base before tick 4200: damage dealt to the passive player, and units infected.
// Also rush workers at tick 5400 (counted at game end if the rush won earlier), for the boom comparison.
const {core:C}=require('./load.js')(process.argv[2]);const D=C.DATA;
const SEEDS=(process.env.SEEDS||'61000,61001,61002').split(',').map(Number),FACS=(process.env.FACS||'convocation,hive').split(',');
for(const fac of FACS)for(const st of ['turtle','timing'])for(const sd of SEEDS){
 const g=new C.Game({seed:sd,mapId:'silicon_quad',players:[{faction:fac,ai:'normal',forcedStrategy:st},{faction:'carapace',ai:null}]});
 const hp0=()=>g.entities.filter(e=>e.owner===1).reduce((a,e)=>a+e.hp,0);let lostHp=0,lastHp=hp0(),infected=0,firstHit=-1;const base=g.entities.find(e=>e.owner===1&&e.kind==='building');
 const own1=new Set(g.entities.filter(e=>e.owner===1).map(e=>e.id));let critterKillsNearBase=0;
 for(let t=1;t<=4200;t++){g.step();const h=hp0();if(h<lastHp){lostHp+=lastHp-h;if(firstHit<0)firstHit=t}lastHp=h;}
 infected=g.entities.filter(e=>own1.has(e.id)&&e.owner===0).length;
 console.log(JSON.stringify({fac,st,sd,passiveHpLostBefore4200:lostHp,firstHitTick:firstHit,passiveUnitsInfected:infected,strategyNow:g.aiStates[0].strategy}));}
if(process.env.NORUSH)process.exit(0);
const rushW=[];for(const fac of ['hive','silk','carapace','brine','convocation'])for(const sd of [61000,61001,61002]){
 const g=new C.Game({seed:sd,mapId:'silicon_quad',players:[{faction:fac,ai:'normal',forcedStrategy:'rush'},{faction:'carapace',ai:null}]});
 for(let t=1;t<=5400&&g.winner()===null;t++)g.step();rushW.push({fac,sd,end:g.tick,workers:g.entities.filter(e=>e.owner===0&&e.kind==='unit'&&D.units[e.type].isWorker&&e.hp>0).length});}
console.log(JSON.stringify(rushW));
