'use strict';
/* Zwierzęta nie stają w kępach roślin (herd.js luz, habitat.js kepa, forest.js gaszcz). Sześć światów, 60 s spokojnego stada na świat.
   node test/walka/postoj.cjs http://127.0.0.1:4173/
   Porównanie z tym samym miejscem bez omijania: ile razy punkt postoju wyznaczony przez stado wypadał w kępie. */
const {open}=require('../flota/lib.cjs'),{przybycie,SWIATY}=require('./przybycie.cjs');
let fail=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fail++};
(async()=>{const s=await open(process.argv[2]),p=s.p;let A=0,B=0,N=0;
 try{
  await p.waitForFunction(()=>F.cast?.ready,null,{timeout:120000});await przybycie(p);
  for(const [n,w] of SWIATY){
   const R=await p.evaluate(w=>{const [x,z]=przybadz(w),Z=F.life.zone,out={n:0,wKepie:0,bez:0,stop:0,ruch:0,ms:0,ile:Z.people.filter(o=>!o.person).length};G.H.inv=1e9;step(600,30);
    for(let i=0;i<60;i++){G.S.hp=100;step(30,30);for(const o of Z.people){if(o.person||o.hostile||o.hp<=0||!o.pose||!o.world||o.lt===undefined||o.world.distanceTo(G.H.pos)>150)continue;const r=2.2*o.sc;out.n++;if(Z.kepa(o.x,o.z,r))out.wKepie++;if(Z.kepa(o.lx,o.lz,r))out.bez++}}
    const t=performance.now();for(let i=0;i<400;i++)Z.kepa(x+i%20*5-50,z+(i/20|0)*5-50,3);out.ms=+((performance.now()-t)/400).toFixed(4);return out},w);
   A+=R.wKepie;B+=R.bez;N+=R.n;console.log('     '+n,JSON.stringify(R));
   ok(R.n>40&&R.wKepie<=.06*R.n,n+': stojące zwierzęta poza kępami (najwyżej 6% próbek)',{proby:R.n,wKepie:R.wKepie,bezOmijania:R.bez})}
  ok(B>.1*N&&A<.25*B,'omijanie naprawdę działa: bez niego kęp jest wielokrotnie więcej',{proby:N,wKepie:A,bezOmijania:B});
  // drapieżniki są terytorialne: w spokoju trzymają się osobno, a w walce nie tłoczą się przy bohaterze
  for(const [n,w] of SWIATY){
   const D=await p.evaluate(w=>{const [x,z]=przybadz(w),Z=F.life.zone,P=Z.people.filter(o=>o.hostile&&!o.person&&!o.raid&&o.hp>0),out={ile:P.length,min:1e9,par:0,walka:[]};G.H.inv=1e9;
    // bohater staje tam, gdzie do najbliższego legowiska jest najdalej, żeby drapieżniki zajmowały się sobą
    let hx=x,hz=z,naj=-1;for(let k=0;k<24;k++){const u=k*.2618,a=x+120*Math.sin(u),c=z+120*Math.cos(u),d=Math.min(...P.map(o=>Math.hypot(o.den.x-a,o.den.z-c)));if(d>naj){naj=d;hx=a;hz=c}}
    for(let i=0;i<120;i++){G.S.hp=100;if(i%4===0)postaw(hx,hz);step(15,30);if(i<30)continue;for(const a of P)for(const c of P)if(a.id<c.id&&!a.mind?.st&&!c.mind?.st&&![a.mode,c.mode].some(m=>/stalk|chase|eat/.test(m)))out.par++,out.min=Math.min(out.min,Math.hypot(a.x-c.x,a.z-c.z))}
    // cała grupa rusza na bohatera
    P.forEach((o,k)=>Object.assign(o,{x:x+20+k*3,z:z+30,scare:1,mode:'patrol',shun:0}));const hurt=G.hurt;G.hurt=()=>{};for(let i=0;i<60;i++){G.S.hp=100;for(const o of P)o.hp=Math.max(o.hp,3);postaw(x,z);step(15,30);if(i<12)continue;const f=P.filter(o=>o.mind?.st===2&&!o.mind.tok&&!(o.warn>0));for(const a of f)for(const c of f)if(a.id<c.id)out.walka.push(Math.hypot(a.x-c.x,a.z-c.z))}G.hurt=hurt;
    out.walka.sort((a,b)=>a-b);const q=out.walka;out.n=q.length;out.walka=q.length?+q[q.length>>2].toFixed(1):null;out.min=+out.min.toFixed(1);return out},w);
   ok(D.ile>1&&D.par>10&&D.min>=25,n+': spokojne drapieżniki trzymają odstęp co najmniej 25 j.',D);ok(!(D.n>20)||D.walka>=12,n+': czekające na swoją kolej nie stoją ciało przy ciele (dolny kwartyl odległości)',{n:D.n,kwartyl:D.walka})}
  // stado, którego pastwisko wypada w strumieniu osady NEMEI, stoi na brzegu, nie w nurcie
  const W=await p.evaluate(()=>{const [x,z]=przybadz(0),Z=F.life.zone,P=Z.people.find(o=>!o.person&&!o.hostile&&o.pack&&o.hp>0).pack;let sx=0,sz=60;for(let i=-120;i<120;i++)if(Z.koryto(i,sz,0)){sx=i+4;break}
   for(const o of Z.people)if(!o.person&&o.hostile)o.hp=0;P.m.forEach(o=>{o.x=sx+o.ox;o.z=sz+o.oz;o.home={x:o.x,z:o.z}});const out={n:0,wWodzie:0,bez:0};G.H.inv=1e9;
   for(let i=0;i<60;i++){P.x=P.hx=sx;P.z=P.hz=sz;P.flee=0;postaw(sx+75,sz);G.S.hp=100;step(30,30);if(i<16)continue;for(const o of P.m){if(o.hp<=0||o.lt===undefined||!o.pose||o.sip)continue;out.n++;if(Z.koryto(o.x,o.z,.5))out.wWodzie++;if(Z.koryto(o.lx,o.lz,.5))out.bez++}}return out});
  ok(W.n>40&&W.bez>.2*W.n&&W.wWodzie<=.03*W.n,'stado przy strumieniu stoi na brzegu, nie w nurcie',W);
  ok(!s.errors.length,'bez błędów strony',s.errors.slice(0,3));
 }finally{await s.close()}
 console.log(fail?'FAIL '+fail:'ALL PASS');process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
