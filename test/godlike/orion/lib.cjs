'use strict';
/* Wspólne dla testów sanktuariów (opt.id, domyślnie orion; punkty w miejsca.cjs, w grze jako MD): gra sterowana klawiszami i myszą (test/chronicle/gracz.cjs) + położenie lokalne i lot do punktu tarasu.
   Test dostaje obiekt t: {ok(warunek, opis, dane), p, errors}; na końcu wypisuje PASS/FAIL i ustawia kod wyjścia. */
const {open}=require('../../chronicle/gracz.cjs');
exports.run=async(name,body,opt={})=>{
 const M=require('./miejsca.cjs')[opt.id||'orion'];
 const s=opt.manual?{close:async()=>{}}:await open(process.argv[2],opt),errors=s.errors||[],p=s.p;let fail=0,n=0;
 const ok=(c,m,x)=>{n++;console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?' '+JSON.stringify(x):''));if(!c)fail++};
 /* osobna gra z podanym zapisem: scene(zapis, funkcja) */
 const scene=async(seed,fn,o={})=>{const g=await open(process.argv[2],{...o,seed});await prep(g.p);try{return await fn(g.p)}finally{errors.push(...g.errors);await g.close()}};
 const prep=async p=>{
  await p.waitForFunction(id=>{const v=window.F?.sanct?.list.find(s=>s.id===id)?.view;v?.load();return v?.ready},M.id,{timeout:120000});
  await p.evaluate(MD=>{window.MD=MD;const T=G.THREE,s=F.sanct.list.find(s=>s.id===MD.id),{H,S}=G;window.SC=s;
   window.L=()=>s.local(H.pos,new T.Vector3());window.LA=()=>L().toArray().map(v=>+v.toFixed(2));window.W=(x,y,z)=>s.world(new T.Vector3(x,y,z),new T.Vector3());
   window.act=()=>{for(const k in G.keys)if(G.keys[k])B.up(k)};
   /* stopy: odległość podeszwy (kostki) od posadzki i zapis najgorszego odchylenia od podłogi */
   window.feet=()=>{const n=k=>G.heroModel.getObjectByName('mixamorig'+k)||G.heroModel.getObjectByName('mixamorig:'+k);G.heroRoot.updateWorldMatrix(true,true);
    return ['LeftFoot','RightFoot','LeftToeBase','RightToeBase'].map(k=>{const q=s.local(n(k).getWorldPosition(new T.Vector3()),new T.Vector3());return q.y-s.P.floor(q.x,q.z,true)})};
   /* najkrótsza droga w bryłę: >0 = bohater w środku ściany */
   window.inside=()=>{const q=L(),o={x:0,z:0};let m=-1e9,k='';for(const b of s.P.solids){if(q.y-1.1>b.y1-.4||q.y+6<b.y0)continue;const d=-s.P.side(b,q.x,q.z,o);if(d>m){m=d;k=b.k}}return {d:+m.toFixed(2),k}};
   /* lot nad taras lądowania prawdziwymi klawiszami, potem zejście: puszczony zawis, kamera w dół */
   window.stand=(x,z)=>{F.restorePos({layout:F.LAYOUT,abs:[0,0,0],s:{id:MD.id,p:[x,s.P.floor(x,z)+1.1,z]}});B.step(20)}},M)};
 try{
  if(p)await prep(p);
  await body({p,ok,errors,s,scene,M});
  ok(errors.length===0,'bez błędów strony i konsoli',errors.slice(0,3));
 }catch(e){console.error(e);fail++}
 await s.close();console.log(fail?`FAIL ${name}: ${fail}/${n}`:`PASS ${name}: ${n} asercji`);process.exit(fail?1:0)};
