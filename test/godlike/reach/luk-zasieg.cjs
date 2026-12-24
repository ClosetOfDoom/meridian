'use strict';
/* Zasięg łuku względem promienia planet: każda planeta × 0,25/1/3/5 R nad powierzchnią, pełny naciąg, prawdziwa mysz.
   Mierzy kontakt z powierzchnią, czas lotu i dokończenie pochłaniania, także gdy gracz po kontakcie odlatuje na 8 R.
   node test/godlike/reach/luk-zasieg.cjs <url> [--hz 60] [--tylko LODOWA] [--json plik] */
const {open,shoot,runner}=require('./lib.cjs'),fs=require('node:fs');
const opt=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d};
const HZ=+opt('hz',60),HS=[.25,1,3,5],T_MAX=10; // s: najdłuższy lot, który gracz ma obejrzeć
(async()=>{const {ok,end}=runner(),g=await open(process.argv[2]),{p}=g,rows=[];
 try{const names=await p.evaluate(()=>F.planets.filter(b=>!b.made).map(b=>b.n));
  const one=async(n,h,{hz=HZ,sec=2.95,far=false}={})=>{
   await p.evaluate(([n,h])=>{const b=F.planets.find(b=>b.n===n);reach.place(b,b._dir??=reach.clear(b),h)},[n,h]);
   await shoot(p,hz,sec,n);
   const r=await p.evaluate(([n,hz,far])=>{const b=F.planets.find(b=>b.n===n),n0=F.sparks.length;let s=null,t=0,hit=null,at=null,surf=null,done=null,gone=null,back=0;const wrong=()=>F.planets.find(q=>q!==b&&q.absT>0)?.n;
     for(let i=0;i<25*hz;i++){reach.hold();step(1,hz);t+=1/hz;s??=F.sparks.at(-1);
      if(hit===null&&b.absT>0&&b.absPh===0){hit=t;const v=s.g.position.clone().sub(b.ctr),d=v.length();surf=d-F.heightAt(b,v.normalize());at=(s.rc||s.r);
       if(far){const d=b._dir;G.H.pos.copy(b.ctr).addScaledVector(d,b.R*9);reach.home=G.H.pos.clone()}}
      if(hit!==null&&b.absPh===1){back=1;break}
      if(b.absPh===2&&b.absT>0){done=t;break}
      if(hit===null&&s&&(s.ph===1||!F.sparks.includes(s))){gone=t;break}}
     const out={k:s?.k,big:s?.big,hit,surf,rc:at,done,gone,back,wrong:wrong(),dist:s?Math.round(s.g.position.distanceTo(b.ctr)-b.R):null};
     // przywrócenie planety: skrócone 60 s nieobecności, potem zwykły powrót
     if(b.absT>0){b.absWait=0;for(let i=0;i<8*60&&b.absT>0;i++){reach.hold();step(1,60)}}for(let i=0;i<4*60&&F.sparks.length;i++){for(const q of F.sparks)q.life=0;reach.hold();step(1,60)}
     return out},[n,hz,far]);
   await p.mouse.up({button:'right'});await p.evaluate(()=>{for(let i=0;i<100;i++){reach.hold();step(1,60)}});return {n,h,hz,far,...r}};
  const fmt=r=>r.hit===null?`BRAK (zgasł po ${r.gone?.toFixed(1)} s, ${r.dist} j. nad pow.)`:r.done===null?`trafił ${r.hit.toFixed(2)} s, pochłanianie COFNIĘTE`:`trafił ${r.hit.toFixed(2)} s, pochłonięta ${r.done.toFixed(2)} s`;
  const list=names.filter(n=>!opt('tylko')||opt('tylko')===n);
  for(const n of list)for(const h of HS){const r=await one(n,h);rows.push(r);
   ok(r.hit!==null&&r.done!==null&&r.hit<=T_MAX&&!r.wrong,`${n} ${h} R: ${fmt(r)}`+(r.wrong?' pochłonięta zła planeta '+r.wrong:''));
   if(r.hit!==null)ok(r.surf>-60&&r.surf<=r.rc*1.05+60,`${n} ${h} R: kontakt z powierzchnią (środek ${Math.round(r.surf)} j. nad terenem, promień ${Math.round(r.rc)})`)}
  // odlot na 8 R tuż po kontakcie: ten sam koniec w tym samym czasie
  for(const n of list){const a=rows.find(r=>r.n===n&&r.h===1),r=await one(n,1,{far:true});rows.push(r);
   ok(r.done!==null&&Math.abs((r.done-r.hit)-(a.done-a.hit))<.05,`${n}: gracz odleciał na 8 R, ${fmt(r)}`)}
  if(!opt('tylko'))for(const hz of [20,30,120]){const r=await one('LODOWA',3,{hz});rows.push(r);ok(r.done!==null,`LODOWA 3 R przy ${hz} Hz: ${fmt(r)}`)}
  ok(!g.errors.length,'brak błędów strony '+g.errors.slice(0,2));
  if(opt('json'))fs.writeFileSync(opt('json'),JSON.stringify(rows,null,1));
  console.log('\nplaneta    '+HS.map(h=>(h+' R').padEnd(16)).join(''));
  for(const n of list)console.log(n.padEnd(11)+HS.map(h=>{const r=rows.find(r=>r.n===n&&r.h===h);return (r.hit===null?'nie':r.done===null?'cofnięte':'tak '+r.hit.toFixed(1)+' s').padEnd(16)}).join(''));
 }finally{await g.close()}end()})().catch(e=>{console.error('FAIL',e);process.exit(1)});
