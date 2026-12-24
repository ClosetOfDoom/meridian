'use strict';
/* Wspólne dla testów sanktuarium Oriona: gra sterowana klawiszami i myszą (test/chronicle/gracz.cjs) + położenie lokalne i lot do punktu tarasu.
   Test dostaje obiekt t: {ok(warunek, opis, dane), p, errors}; na końcu wypisuje PASS/FAIL i ustawia kod wyjścia. */
const {open}=require('../../chronicle/gracz.cjs');
exports.run=async(name,body,opt={})=>{
 const s=await open(process.argv[2],opt),{p,errors}=s;let fail=0,n=0;
 const ok=(c,m,x)=>{n++;console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?' '+JSON.stringify(x):''));if(!c)fail++};
 try{
  await p.waitForFunction(()=>window.F?.sanct?.list[0]?.view.ready,null,{timeout:120000});
  await p.evaluate(()=>{const T=G.THREE,s=F.sanct.list[0],{H,S}=G;window.SC=s;
   window.L=()=>s.local(H.pos,new T.Vector3());window.LA=()=>L().toArray().map(v=>+v.toFixed(2));window.W=(x,y,z)=>s.world(new T.Vector3(x,y,z),new T.Vector3());
   window.act=()=>{for(const k in G.keys)if(G.keys[k])B.up(k)};
   /* stopy: odległość podeszwy (kostki) od posadzki i zapis najgorszego odchylenia od podłogi */
   window.feet=()=>{const n=k=>G.heroModel.getObjectByName('mixamorig'+k)||G.heroModel.getObjectByName('mixamorig:'+k);G.heroRoot.updateWorldMatrix(true,true);
    return ['LeftFoot','RightFoot','LeftToeBase','RightToeBase'].map(k=>{const q=s.local(n(k).getWorldPosition(new T.Vector3()),new T.Vector3());return q.y-s.P.floor(q.x,q.z,true)})};
   /* najkrótsza droga w bryłę: >0 = bohater w środku ściany */
   window.inside=()=>{const q=L(),o={x:0,z:0};let m=-1e9,k='';for(const b of s.P.solids){if(q.y-1.1>b.y1-.4||q.y+6<b.y0)continue;const d=-s.P.side(b,q.x,q.z,o);if(d>m){m=d;k=b.k}}return {d:+m.toFixed(2),k}};
   /* lot nad taras lądowania prawdziwymi klawiszami, potem zejście: puszczony zawis, kamera w dół */
   window.stand=(x,z)=>{F.restorePos({layout:F.LAYOUT,abs:[0,0,0],s:{id:'orion',p:[x,s.P.floor(x,z)+1.1,z]}});B.step(20)}});
  await body({p,ok,errors,s});
  ok(errors.length===0,'bez błędów strony i konsoli',errors.slice(0,3));
 }catch(e){console.error(e);fail++}
 await s.close();console.log(fail?`FAIL ${name}: ${fail}/${n}`:`PASS ${name}: ${n} asercji`);process.exit(fail?1:0)};
