// X15: do AI-vs-AI games end if given time? T10's matrix stops at 4,200 ticks (4.7 min) and 574/600 time out.
// 20 games (every faction pair incl. mirrors, seed 62000+i, scrap_basin, normal) with a 27,000-tick (30 min) budget.
const {core:C}=require('./load.js')(process.argv[2]);const F=['hive','silk','carapace','brine','convocation'];const res=[];let i=0;
for(let a=0;a<F.length;a++)for(let b=a;b<F.length;b++){const g=new C.Game({seed:62000+i++,mapId:'scrap_basin',players:[{faction:F[a],ai:'normal'},{faction:F[b],ai:'normal'}]});
 for(let t=0;t<27000&&g.winner()===null;t++)g.step();const w=g.winner();res.push({a:F[a],b:F[b],winner:w===null?'timeout':(w===0?F[a]:F[b]),minutes:+(g.tick/900).toFixed(1),strategies:g.aiStates.map(s=>s.strategy).join('/')});process.stderr.write('.');}
console.log(JSON.stringify(res));const ended=res.filter(r=>r.winner!=='timeout');console.log(`ended ${ended.length}/${res.length}; median end ${ended.map(r=>r.minutes).sort((x,y)=>x-y)[Math.floor(ended.length/2)]} min`);
