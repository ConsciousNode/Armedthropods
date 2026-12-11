// Provenance: Armedthropods audit check X13 (Kehai Interim, 2026-12-10, MIT). Preregistered check 5: export a
// campaign record, edit ONE choice by hand in the exported text, re-import, compare: exactly that choice diverges.
const {core:C}=require('./load.js')(process.argv[2]);let all=true;
for(const fac of Object.keys(C.CAMPAIGN_CHOICES)){const cat=C.CAMPAIGN_CHOICES[fac];
 const choices=Object.fromEntries(cat.map(c=>[c.id,c.options[0].id]));
 const rec=C.createCampaignRecord({faction:fac,seed:4242,choices,missions:[{id:fac+'_m1',outcome:'win'}]});
 const text=C.exportCampaignRecord(rec);
 const edited=text.replace(JSON.stringify(cat[1].options[0].id),JSON.stringify(cat[1].options[1].id)); // hand edit: 2nd choice flipped
 const back=C.importCampaignRecord(edited);const cmp=C.compareRecords(C.importCampaignRecord(text),back);
 const d=cmp.divergingChoices||cmp.choices||[];const ok=d.length===1&&d[0].choiceId===cat[1].id&&edited!==text;
 all=all&&ok;console.log(fac,ok?'ok':'BAD',d.map(x=>x.choiceId+':'+x.aOption+'->'+x.bOption).join(','),'choices in campaign',cat.length);}
console.log((all?'PASS':'FAIL')+' X13 compare shows exactly the hand-edited choice');
