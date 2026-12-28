'use strict';
/* Drapieżniki sześciu światów są terytorialne (herd.js): w spokoju co najmniej 25 j. od siebie, a czekając na swoją kolej w walce nie tłoczą się przy bohaterze.
   node test/walka/odstep.cjs http://127.0.0.1:4173/ */
const {open}=require('../flota/lib.cjs'),{przybycie,SWIATY}=require('./przybycie.cjs');
let fail=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fail++};
(async()=>{const s=await open(process.argv[2]),p=s.p;
 try{
  await p.waitForFunction(()=>F.cast?.ready,null,{timeout:120000});await przybycie(p);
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
  ok(!s.errors.length,'bez błędów strony',s.errors.slice(0,3));
 }finally{await s.close()}
 console.log(fail?'FAIL '+fail:'ALL PASS');process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
