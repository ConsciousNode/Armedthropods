// Provenance: Armedthropods audit check X14 (Kehai Interim, 2026-12-10, MIT). Shot 3 preregistered check 6:
// two separate headless Chrome instances connect through the page's own copy-paste codes (no STUN), then play.
// The codes travel between the pages only as text, the way a person would paste them.
const path=require('path'),open=require('./cdp.js');const file=path.resolve(process.argv[2]);const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const A=await open(file,9461),B=await open(file,9462);const out={};
 try{
  await A.ev(`document.getElementById('btn-rtc-offer').click()`);
  for(let i=0;i<30&&!(out.offer=await A.ev(`document.getElementById('rtc-offer-out').value`));i++)await sleep(300);
  await B.ev(`(()=>{const t=document.getElementById('rtc-offer-in');t.value=${JSON.stringify('X')}.replace('X',''); })()`);
  await B.ev(`document.getElementById('rtc-offer-in').value=${JSON.stringify(out.offer||'')}`); await B.ev(`document.getElementById('btn-rtc-answer').click()`);
  for(let i=0;i<30&&!(out.answer=await B.ev(`document.getElementById('rtc-answer-out').value`));i++)await sleep(300);
  await A.ev(`document.getElementById('rtc-answer-in').value=${JSON.stringify(out.answer||'')}`); await A.ev(`document.getElementById('btn-rtc-accept').click()`);
  for(let i=0;i<40;i++){await sleep(300);out.aConnected=await A.ev(`!!ARApp.net.connected`);out.bConnected=await B.ev(`!!ARApp.net.connected`);if(out.aConnected&&out.bConnected)break;}
  out.offerLen=(out.offer||'').length;out.answerLen=(out.answer||'').length;
  const dec=c=>{try{return JSON.parse(Buffer.from(c.replace(/^AR3:/,''),'base64').toString()).c.length}catch(e){return 'n/a'}};
  out.offerCandidates=dec(out.offer||'');out.answerCandidates=dec(out.answer||'');
  out.aStatus=await A.ev(`(document.getElementById('net-status')||{}).textContent||ARApp.net.status||''`);out.iceA=await A.ev(`ARApp.net.pc&&ARApp.net.pc.iceConnectionState`);out.iceB=await B.ev(`ARApp.net.pc&&ARApp.net.pc.iceConnectionState`);
  delete out.offer;delete out.answer;
  if(out.aConnected&&out.bConnected){
   await A.ev(`document.getElementById('btn-mp-start').click()`); await sleep(3000);
   out.aHasLockstep=await A.ev(`!!ARApp.lockstep`); out.bHasLockstep=await B.ev(`!!ARApp.lockstep`);
   // commands from both sides through the page's own path: every own unit attack-moves to the map centre
   const cmd=`(()=>{const g=ARApp.game,me=ARApp.localPlayer;const ids=g.entities.filter(e=>e.owner===me&&e.kind==='unit').map(e=>e.id);ARApp.lockstep.queueLocalCommand({t:'move',ids,x:g.width/2,y:g.height/2});return ids.length})()`;
   out.aCmdUnits=await A.ev(cmd); out.bCmdUnits=await B.ev(cmd);
   await sleep(25000);
   const hashes=`JSON.stringify(ARApp.lockstep.localHashes)`;const ha=JSON.parse(await A.ev(hashes)),hb=JSON.parse(await B.ev(hashes));
   const shared=Object.keys(ha).filter(t=>t in hb);out.sharedCheckpoints=shared.length;out.mismatched=shared.filter(t=>ha[t]!==hb[t]).length;
   out.aTick=await A.ev(`ARApp.game.tick`);out.bTick=await B.ev(`ARApp.game.tick`);
   out.aStatus=await A.ev(`ARApp.lockstep.status+' corr='+ARApp.lockstep.correctionCount`);out.bStatus=await B.ev(`ARApp.lockstep.status+' corr='+ARApp.lockstep.correctionCount`);
   out.logsA=A.logs.length;out.logsB=B.logs.length;
   // X4 over WebRTC: nudge one unit on the guest by half a cell; the host's correction must bring it back
   out.nudgeTick=await B.ev(`(()=>{const u=ARApp.game.entities.find(e=>e.kind==='unit'&&e.hp>0);u.x+=0.5;return ARApp.game.tick})()`);
   await sleep(15000);
   const ha2=JSON.parse(await A.ev(hashes)),hb2=JSON.parse(await B.ev(hashes));
   const after=Object.keys(ha2).filter(t=>t in hb2&&+t>out.nudgeTick+60);out.checkpointsAfterNudge=after.length;out.mismatchedAfterNudge=after.filter(t=>ha2[t]!==hb2[t]).length;
   out.bCorrections=await B.ev(`ARApp.lockstep.correctionCount`);out.bNotice=await B.ev(`ARApp.lockstep.hudNotice||''`);
  }
 }finally{A.close();B.close();}
 console.log(JSON.stringify(out));const ok=out.aConnected&&out.bConnected&&out.sharedCheckpoints>=10&&out.mismatched===0&&out.aCmdUnits>0&&out.bCmdUnits>0&&out.bCorrections>=1&&out.checkpointsAfterNudge>=3&&out.mismatchedAfterNudge===0;console.log((ok?'PASS':'FAIL')+' X14 two Chromes connect with pasted codes and stay in lockstep');})();
