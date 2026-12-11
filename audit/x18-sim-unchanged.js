// X18 quick: same seeds, shot 4 vs shot 5 core, stateHash every 100 ticks (independent of Neon's T44 replays)
const load=require('./load.js');
const A=load(process.argv[2]).core, B=load(process.argv[3]).core;
const maps=['scrap_basin','silicon_quad'], F=['hive','silk','carapace','brine','convocation'];
let checks=0,bad=0;
for(let s=0;s<6;s++){const mapId=maps[s%2];const pl=[{faction:F[s%5],ai:'hard'},{faction:F[(s+2)%5],ai:'normal'}];
 const ga=new A.Game({seed:64000+s,mapId,players:pl}), gb=new B.Game({seed:64000+s,mapId,players:JSON.parse(JSON.stringify(pl))});
 for(let t=1;t<=6000;t++){ga.step();gb.step();if(t%100===0){checks++;if(ga.stateHash()!==gb.stateHash()){bad++;break;}}}}
// mutant: perturb one entity hp in shot5 game -> must diverge
const gm=new B.Game({seed:64000,mapId:'scrap_basin',players:[{faction:'hive',ai:'hard'},{faction:'carapace',ai:'normal'}]});
const gc=new A.Game({seed:64000,mapId:'scrap_basin',players:[{faction:'hive',ai:'hard'},{faction:'carapace',ai:'normal'}]});
gm.entities[0].hp-=1; for(let t=0;t<100;t++){gm.step();gc.step();}
console.log(JSON.stringify({checks,mismatches:bad,controlDiverges:gm.stateHash()!==gc.stateHash()}));
