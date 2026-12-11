// X7b: one catch per type. After one hive_ant is infected, keep 6 more ants under attack for 600 ticks
// (well under CONTROL_TICKS, so no burst, no fresh print): no second hive_ant may change owner.
const {core:C}=require('./load.js')(process.argv[2]);
let games=0,second=0,firstSeen=0;
for(let s=0;s<40;s++){const g=new C.Game({seed:70000+s,mapId:'scrap_basin',emptyStart:true,players:[{faction:'convocation',ai:null},{faction:'hive',ai:null}]});
 g._spawnEntity(0,'conv_core','building',8.5,8.5,true);g._spawnEntity(1,'hive_core','building',55.5,55.5,true);
 const inf=[],ants=[];for(let i=0;i<7;i++){inf.push(g._spawnEntity(0,'conv_infantry','unit',28.5,26.5+i*1.2,true));ants.push(g._spawnEntity(1,'hive_ant','unit',29.6,26.5+i*1.2,true));}
 for(let i=0;i<7;i++)g.issue(0,{t:'attack',ids:[inf[i].id],targetId:ants[i].id});
 let first=-1;
 for(let k=0;k<600;k++){g.step();const conv=ants.filter(a=>a.owner===0&&a.hp>0).length;if(first<0&&conv>=1)first=g.tick;if(conv>=2){second++;break}}
 games++;if(first>=0)firstSeen++;}
console.log(JSON.stringify({games,gamesWithAnInfection:firstSeen,gamesWithASecondHiveAntInfected:second}));
