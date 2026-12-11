// Provenance: Armedthropods audit check X8 (Kehai Interim, 2026-12-10, MIT). Shot 3: the Convocation can't reach
// cybers through issue(): gather a cyber heap, build anything costing cybers, research anything cybernetic.
// Control: a Hive worker gathers the same heap.
const {core:C}=require('./load.js')(process.argv[2]);const D=C.DATA;
const cyberB=Object.keys(D.buildings).filter(i=>(D.buildings[i].cost||{}).cybers>0),cyberU=Object.keys(D.upgrades).filter(i=>D.upgrades[i].cybernetic);
const g=new C.Game({seed:5,mapId:'scrap_basin',players:[{faction:'convocation',ai:null},{faction:'hive',ai:null}]});const p=g.players[0];
const startCyb=p.cybers;p.minerals=p.moisture=99999;
const ws=g.entities.filter(e=>e.owner===0&&e.type==='conv_worker'),core=g.entities.find(e=>e.owner===0&&e.type==='conv_core');
const heap=g.deposits.find(d=>d.type==='cyber_heap');g.issue(0,{t:'gather',ids:[ws[0].id],depositId:heap.id});
cyberB.forEach((b,i)=>g.issue(0,{t:'build',workerId:ws[1+i%3].id,buildingType:b,x:Math.floor(core.x)+3+(i%4)*3,y:Math.floor(core.y)+3+Math.floor(i/4)*3}));
cyberU.forEach(u=>g.issue(0,{t:'research',buildingId:core.id,upgradeId:u}));for(let k=0;k<900;k++)g.step();
const r={startCybers:startCyb,cybersAfter:p.cybers,cyberBuildingsOwned:g.entities.filter(e=>e.owner===0&&cyberB.includes(e.type)).length,cyberResearch:cyberU.filter(u=>p.research[u]).length};
const h=new C.Game({seed:5,mapId:'scrap_basin',players:[{faction:'hive',ai:null},{faction:'convocation',ai:null}]});const hw=h.entities.find(e=>e.owner===0&&e.type==='hive_worker');
h.issue(0,{t:'gather',ids:[hw.id],depositId:h.deposits.find(d=>d.type==='cyber_heap').id});const h0=h.players[0].cybers;for(let k=0;k<900;k++)h.step();r.controlHive=h0+' -> '+h.players[0].cybers;
console.log(JSON.stringify(r));console.log((r.cybersAfter===0&&r.cyberBuildingsOwned===0&&r.cyberResearch===0&&h.players[0].cybers>h0?'PASS':'FAIL')+' X8 no cyber route for the Convocation');
