// Provenance: Armedthropods audit X19 (Kehai Interim, 2026-12-19, MIT). Every campaign mission, shot 4 core vs shot 5
// core, same seed, stateHash every 100 ticks for 3000 ticks. Mutant control: one hp nudge must diverge.
const load=require('./load.js');
const A=load(process.argv[2]).core, B=load(process.argv[3]).core;
const ids=Object.keys(B.MISSIONS); const out={missions:ids.length,checks:0,mismatches:[]};
for(const m of ids){ if(!A.MISSIONS[m]){out.mismatches.push(m+':missing-in-shot4');continue;}
  const ga=new A.Game({seed:77000,mission:m}), gb=new B.Game({seed:77000,mission:m});
  for(let t=1;t<=3000;t++){ga.step();gb.step();if(t%100===0){out.checks++;if(ga.stateHash()!==gb.stateHash()){out.mismatches.push(m+'@'+t);break;}}}}
const m0=ids[0], gm=new B.Game({seed:77000,mission:m0}), gc=new A.Game({seed:77000,mission:m0});
gm.entities[0].hp-=1; for(let t=0;t<100;t++){gm.step();gc.step();}
out.controlDiverges=gm.stateHash()!==gc.stateHash(); console.log(JSON.stringify(out));
