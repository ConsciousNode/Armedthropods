// X16: does a REJECTED colony order still use up a print's generation? Convocation with a hive_ant print at gen 0,
// a refreshed worker on the mat, and no money: 30 place_colony orders, all rejected for cost. Gen must stay 0.
// Control: same with money: gen must rise.
const {core:C}=require('./load.js')(process.argv[2]);
function run(rich){const g=new C.Game({seed:9,mapId:'scrap_basin',players:[{faction:'convocation',ai:null},{faction:'hive',ai:null}]});
 const p=g.players[0];p.sporeLibrary.hive_ant={gen:0,unlockedTick:0};p.infectionLocks.hive_ant={activeEntityId:null,waitingForDegrade:true};
 const w=g.entities.find(e=>e.owner===0&&e.type==='conv_worker');const core=g.entities.find(e=>e.owner===0&&e.type==='conv_core');
 w.workerLibrary={hive_ant:0};p.minerals=rich?99999:0;p.moisture=rich?99999:0;
 let accepted=0;for(let i=0;i<30;i++){const x=Math.floor(core.x)+2+(i%3),y=Math.floor(core.y)-3+Math.floor(i/3)%5;
  const r=g.issue(0,{t:'place_colony',workerId:w.id,unitType:'hive_ant',x,y});g.step();g.step();
  if(r===true)accepted++;}
 for(let k=0;k<5;k++)g.step();
 return {rich,gen:p.sporeLibrary.hive_ant.gen,colonies:g.entities.filter(e=>e.owner===0&&e.type==='conv_colony').length,locked:!!p.infectionLocks.hive_ant,minerals:p.minerals};}
const poor=run(false),rich=run(true);console.log(JSON.stringify(poor),JSON.stringify(rich));
console.log((poor.gen===0&&poor.colonies===0&&rich.gen>0?'PASS':'FAIL')+' X16 rejected colonies leave the print alone');
