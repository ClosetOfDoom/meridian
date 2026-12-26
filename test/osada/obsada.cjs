'use strict';
/* Obsada osad: każdy model postaci i zwierzęcia (motion/cast.js) wczytuje się i daje egzemplarz ze szkieletem, warianty też;
   numery kości trafiają na kartę jako Float32 (warmup.js), z tymi samymi wartościami co w pliku.
   node test/osada/obsada.cjs http://127.0.0.1:4173/ */
const {open}=require('../flota/lib.cjs');
(async()=>{const {p,errors,close}=await open(process.argv[2]);let fail=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fail++};
 try{await p.waitForFunction(()=>F.cast?.ready,null,{timeout:120000});
  // kule wariantów powstają w tle, w porcjach po 3 ms (cast.js later): ma się to skończyć, zanim ruszy pierwsza osada
  await p.waitForFunction(()=>Object.values(F.cast.alt).flat().every(e=>{let ok=true;e.scene.traverse(o=>{if(o.isSkinnedMesh)ok&&=o.boundingSphere?.radius>0});return ok}),null,{timeout:15000});
  const r=await p.evaluate(()=>{const out={};for(const n of ['npc_guard','npc_nemea','npc_sarga','npc_velin','mob_raider','mob_brute','animal_grazer']){
    const keys=[n,...(F.cast.alt[n]||[]).slice(1).map((_,i)=>n+'#'+(i+1))];out[n]=keys.map(k=>{const i=F.cast.take(k);if(!i)return null;let bones=0,float=true,max=0,sphere=true;
     i.obj.traverse(o=>{if(!o.isSkinnedMesh)return;const a=o.geometry.attributes.skinIndex;float&&=(a.array||a.data.array) instanceof Float32Array;for(let j=0;j<a.count;j++)max=Math.max(max,a.getX(j),a.getY(j),a.getZ(j),a.getW(j));bones=o.skeleton.bones.length;sphere&&=o.boundingSphere?.radius>0});
     const w={bones,float,max,sphere,acts:Object.keys(i.act).length};F.cast.give(i);return w})}return out});
  for(const n in r){ok(r[n].every(Boolean),n+': model i warianty są ('+r[n].length+')');
   const s=r[n].filter(x=>x?.bones);if(s.length)ok(s.every(x=>x.float&&x.sphere&&x.max>0&&x.max<x.bones&&x.acts>0),n+': szkielet, numery kości w zakresie, kula, klipy',s[0])}
  ok(Object.values(r).flat().filter(x=>x?.bones).length>=3,'postacie mają szkielety');
  ok(!errors.length,'bez błędów konsoli',errors.slice(0,2))}finally{await close()}
 if(fail)throw Error(fail+' FAIL');console.log('PASS osada/obsada')})().catch(e=>{console.error(e.message);process.exitCode=1});
