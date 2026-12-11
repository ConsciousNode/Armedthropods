// X7 (shot 3): my own infection-odds check through issue() and the tick loop.
// One fresh game per trial (so locks never interfere), seeds 90000+.
// Setup uses _spawnEntity and sets research flags directly (setup only; the roll is untouched).
const {core:C}=require('./load.js')(process.argv[2]);
const N=+process.argv[3]||300;
function trial(seed,tFac,tType,opts={}){
  const g=new C.Game({seed,mapId:'scrap_basin',emptyStart:true,players:[{faction:'convocation',ai:null},{faction:tFac,ai:null}]});
  if(opts.resist) g.players[1].research[tFac+'_fungal_res']=true;
  if(opts.inoc1) g.players[0].research.conv_inoc_1=true;
  if(opts.inoc2) g.players[0].research.conv_inoc_2=true;
  g._spawnEntity(0,'conv_core','building',8.5,8.5,true); g._spawnEntity(1,C.DATA.factions[tFac].baseType,'building',55.5,55.5,true); // keep both players alive
  const a=g._spawnEntity(0,'conv_infantry','unit',30.5,30.5,true);
  const t=g._spawnEntity(1,tType,'unit',31.5,30.5,true);
  g.issue(0,{t:'attack',ids:[a.id],targetId:t.id});
  const hp0=t.hp;
  for(let k=0;k<300;k++){g.step();
    if(t.owner===0) return {inf:true,dmg:hp0-t.hp};
    if(t.hp<hp0||t.hp<=0) return {inf:false,dmg:hp0-t.hp};}
  return {inf:null};
}
const cases=[
 ['unresisted hive_ant','hive','hive_ant',{}],
 ['resisted hive_ant','hive','hive_ant',{resist:true}],
 ['immune hive_worker','hive','hive_worker',{}],
 ['immune brine_slug','brine','brine_slug',{}],
 ['immune brine_mantis','brine','brine_mantis',{}],
 ['infectable brine_crab','brine','brine_crab',{}],
 ['immune conv_infantry (mirror)','convocation','conv_infantry',{}],
];
const t2=Object.entries(C.DATA.units).find(([id,u])=>u.faction==='hive'&&u.tier===2&&!u.isWorker);
cases.push(['tier-2 '+t2[0]+' without Inoculation','hive',t2[0],{}]);
cases.push(['tier-2 '+t2[0]+' with Inoculation I','hive',t2[0],{inoc1:true}]);
const out={};
for(const [name,f,ty,o] of cases){let inf=0,hit=0,none=0,dmgOnInf=0;
  for(let i=0;i<N;i++){const r=trial(90000+i,f,ty,o);if(r.inf===null){none++;continue}hit++;if(r.inf){inf++;if(r.dmg!==0)dmgOnInf++}}
  out[name]={hits:hit,infected:inf,rate:+(inf/Math.max(hit,1)).toFixed(3),noContact:none,damagedWhenInfected:dmgOnInf};
  console.log(name,JSON.stringify(out[name]));}
// 99.9% binomial interval check (normal approx; z=3.29)
function ok(k,n,p){const m=n*p,s=Math.sqrt(n*p*(1-p));return Math.abs(k-m)<=3.29*s}
const u=out['unresisted hive_ant'],r=out['resisted hive_ant'];
console.log('unresisted within 99.9%:',ok(u.infected,u.hits,0.6),'resisted within 99.9%:',ok(r.infected,r.hits,0.1));
