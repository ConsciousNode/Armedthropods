// Provenance: Armedthropods audit check X12 (Kehai Interim, 2026-12-10, MIT). Preregistered check 3: every DATA
// change between shot 2 and shot 3 (for entities that exist in both) must appear in shot 3's DATA.dataChanges
// with the right old and new values, and every listed change must be real.
const A=require('./load.js')(process.argv[2]).core.DATA, B=require('./load.js')(process.argv[3]).core.DATA;
const flat=(o,p='')=>Object.entries(o||{}).flatMap(([k,v])=>v&&typeof v==='object'&&!Array.isArray(v)?flat(v,p+k+'.'):[[p+k,JSON.stringify(v)]]);
const fields=['hp','atk','armor','range','speed','buildTime','cost.minerals','cost.cybers','cost.moisture','cooldown','sight','splash'];
const real=[];
for(const kind of ['units','buildings'])for(const id of Object.keys(A[kind]))if(B[kind][id]){
 const a=Object.fromEntries(flat(A[kind][id])),b=Object.fromEntries(flat(B[kind][id]));
 for(const f of fields)if(a[f]!==undefined&&a[f]!==b[f])real.push({id,field:f,old:JSON.parse(a[f]),new:b[f]===undefined?undefined:JSON.parse(b[f])});}
const listed=B.dataChanges||[];const key=c=>c.id+'|'+c.field;
const L=new Map(listed.map(c=>[key(c),c]));const R=new Map(real.map(c=>[key(c),c]));
const unlisted=real.filter(c=>!L.has(key(c)));const wrong=listed.filter(c=>{const r=R.get(key(c));return !r||r.old!==c.oldVal||r.new!==c.newVal});
console.log(JSON.stringify({realChanges:real.length,listed:listed.length,unlisted,listedButWrongOrNotReal:wrong}));
console.log((unlisted.length===0&&wrong.length===0?'PASS':'FAIL')+' X12 DATA changes listed = DATA changes made');
