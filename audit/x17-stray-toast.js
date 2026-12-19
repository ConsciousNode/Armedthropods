// Provenance: Armedthropods audit check X17 (Kehai Interim, 2026-12-10, MIT). Shot 4 F17: run a Convocation
// skirmish (you vs a normal AI) for 75 s of real time with no orders, recording every feedback toast the page shows
// the local player. Run on shot 3 (should show the stray "Supply cap reached") and shot 4 (should not).
const path=require('path'),open=require('./cdp.js');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{for(const [label,file,port] of [['shot3','../delivery/shot3/armedthropods.html',9481],['under test',path.resolve(process.argv[2]),9482]]){
 const p=await open(path.resolve(__dirname,file),port);try{
  await p.ev(`(()=>{const s=document.getElementById('slot-fac-0');s.value='convocation';s.dispatchEvent(new Event('change',{bubbles:true}))})()`);
  await p.ev(`document.getElementById('btn-start-skirmish').click()`);await sleep(500);
  await p.ev(`(()=>{window.__toasts=[];const f=ARApp.showFeedback.bind(ARApp);ARApp.showFeedback=(m,...a)=>{const g=ARApp.game,me=ARApp.localPlayer;window.__toasts.push({m:String(m),tick:g.tick,mySupply:g.players[me].supplyUsedHalves/2+'/'+g.players[me].supplyCapHalves/2,aiSupply:g.players[1-me].supplyUsedHalves/2+'/'+g.players[1-me].supplyCapHalves/2});return f(m,...a)}})()`);
  await sleep(75000);const t=await p.ev(`JSON.stringify(window.__toasts)`);const toasts=JSON.parse(t);
  const stray=toasts.filter(x=>/Supply cap/.test(x.m));console.log(label,'ticks',await p.ev(`ARApp.game.tick`),'toasts',toasts.length,'supply-cap toasts',stray.length,JSON.stringify(stray.slice(0,2)));
 }finally{p.close();}}})();
