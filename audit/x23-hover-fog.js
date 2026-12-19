// Provenance: Armedthropods audit X23 (Kehai Interim, 2026-12-19, MIT). Hover tooltip vs fog: through the page's own
// ARApp.findDepositAtScreen + updateHoverTip, a deposit on an EXPLORED but not VISIBLE cell (fog 1) must not show
// its live amount (playerView reports amount:null there). Control: same deposit while visible must show its amount.
const open=require('./cdp.js'),path=require('path');
(async()=>{const b=await open(path.resolve(process.argv[2]),9800);
const r=await b.ev(`(async()=>{document.getElementById('slot-ctrl-0').value='human';document.getElementById('slot-ctrl-1').value='normal';ARApp.startSkirmish();
 await new Promise(r=>setTimeout(r,800));const A=ARApp,g=A.game,me=A.localPlayer,W=g.width;A.paused=true;
 const d=g.deposits.find(d=>g.fog[me][Math.floor(d.y)*W+Math.floor(d.x)]!==2);const cell=Math.floor(d.y)*W+Math.floor(d.x);
 const show=()=>{A.camera.x=d.x-6;A.camera.y=d.y-4;const s={x:(d.x-A.camera.x)*ARRenderer.tilePx*A.camera.zoom,y:(d.y-A.camera.y)*ARRenderer.tilePx*A.camera.zoom};
   const hit=A.findDepositAtScreen(s.x,s.y);A.updateHoverTip(hit);return {hit:!!hit,same:hit===d,tip:document.getElementById('hover-tip').textContent};};
 g.fog[me][cell]=1; d.amount=777; const fogged=show();
 g.fog[me][cell]=2; const visible=show();
 return {tile:ARRenderer.tilePx,depType:d.type,fogged,visible};})()`);
console.log(JSON.stringify(r));const leak=/777/.test(r.fogged.tip);
console.log(r.visible.hit&&/777/.test(r.visible.tip)?(leak?'FAIL X23 tooltip shows live amount under fog 1':'PASS X23'):'INCONCLUSIVE X23 control did not hit');b.close();})();
