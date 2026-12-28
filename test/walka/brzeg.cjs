'use strict';
/* Stado, którego pastwisko wypada w strumieniu osady NEMEI, stoi na brzegu, nie w nurcie (habitat.js koryto, herd.js luz).
   node test/walka/brzeg.cjs http://127.0.0.1:4173/ */
const {open}=require('../flota/lib.cjs'),{przybycie}=require('./przybycie.cjs');
let fail=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fail++};
(async()=>{const s=await open(process.argv[2]),p=s.p;
 try{
  await p.waitForFunction(()=>F.cast?.ready,null,{timeout:120000});await przybycie(p);
  // stado, którego pastwisko wypada w strumieniu osady NEMEI, stoi na brzegu, nie w nurcie
  const W=await p.evaluate(()=>{const [x,z]=przybadz(0),Z=F.life.zone,P=Z.people.find(o=>!o.person&&!o.hostile&&o.pack&&o.hp>0).pack;let sx=0,sz=60;for(let i=-120;i<120;i++)if(Z.koryto(i,sz,0)){sx=i+4;break}
   for(const o of Z.people)if(!o.person&&o.hostile)o.hp=0;P.m.forEach(o=>{o.x=sx+o.ox;o.z=sz+o.oz;o.home={x:o.x,z:o.z}});const out={n:0,wWodzie:0,bez:0};G.H.inv=1e9;
   for(let i=0;i<60;i++){P.x=P.hx=sx;P.z=P.hz=sz;P.flee=0;postaw(sx+75,sz);G.S.hp=100;step(30,30);if(i<16)continue;for(const o of P.m){if(o.hp<=0||o.lt===undefined||!o.pose||o.sip)continue;out.n++;if(Z.koryto(o.x,o.z,.5))out.wWodzie++;if(Z.koryto(o.lx,o.lz,.5))out.bez++}}return out});
  ok(W.n>40&&W.bez>.2*W.n&&W.wWodzie<=.03*W.n,'stado przy strumieniu stoi na brzegu, nie w nurcie',W);
  ok(!s.errors.length,'bez błędów strony',s.errors.slice(0,3));
 }finally{await s.close()}
 console.log(fail?'FAIL '+fail:'ALL PASS');process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
