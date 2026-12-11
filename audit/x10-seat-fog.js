// Provenance: Armedthropods audit check X10 (Kehai Interim, 2026-12-10, MIT). Shot 3 fog probe for the seat:
// every non-own UNIT in seatState(p).visibleEnemies (enemies, wild critters, controlled units) must stand on a cell
// that is currently visible (fog 2) to p; every listed BUILDING must be on a cell p has at least explored (fog >= 1).
// Ground truth fog comes from the game's own fog grid. 8 seeds x 2 maps x checks every 150 ticks to 4500.
const {core:C}=require('./load.js')(process.argv[2]);
let checks=0,unitLeaks=0,bldLeaks=0,critterSeen=0,controlledSeen=0;const ex=[];
for(const mapId of ['scrap_basin','condenser_flats'])for(let s=0;s<8;s++){
 const g=new C.Game({seed:51000+s,mapId,players:[{faction:'convocation',ai:'normal'},{faction:s%2?'hive':'brine',ai:'normal'}]});
 for(let t=1;t<=4500;t++){g.step();if(t%150)continue;
  for(const p of [0,1]){const fog=g.viewFor(p).fog,W=g.viewFor(p).width;const se=process.env.CONTROL?g.entities.filter(x=>x.owner!==p).map(x=>({id:x.id,kind:x.kind,type:x.type})):g.seatState(p).visibleEnemies; // CONTROL: a seat that lists everything must fail
   for(const e of se){checks++;const f=fog[Math.floor(e.y??0)*W+Math.floor(e.x??0)];
    const ent=g.entities.find(x=>x.id===e.id);if(!ent)continue;const cell=fog[Math.floor(ent.y)*W+Math.floor(ent.x)];
    if(ent.owner<0)critterSeen++;if(ent.isControlled)controlledSeen++;
    if(e.kind==='unit'&&cell!==2){unitLeaks++;if(ex.length<3)ex.push({mapId,s,t,p,id:e.id,type:e.type,fog:cell})}
    if(e.kind==='building'&&cell<1){bldLeaks++;if(ex.length<3)ex.push({mapId,s,t,p,id:e.id,type:e.type,fog:cell})}}}}}
console.log(JSON.stringify({checks,unitLeaks,bldLeaks,critterSeen,controlledSeen,ex}));
console.log((unitLeaks+bldLeaks===0&&checks>0?'PASS':'FAIL')+' X10 seat shows only what fog allows');
