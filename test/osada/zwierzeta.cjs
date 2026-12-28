'use strict';
/* Zwierzęta (motion/herd.js) na ZIELONEJ i NEMEI. node test/osada/zwierzeta.cjs http://127.0.0.1:4173/   (zmienne jak w test/README.md)
   1. stado trzyma się razem, pasie się i wędruje; nocą leży na legowisku
   2. strach jednego przenosi się na całe stado; silny atak płoszy też drapieżniki
   3. drapieżnik poluje w swoim terytorium: podchodzi, goni, upolowany leży i nie jest celem dla bohatera, stado się uzupełnia
   4. zachowanie wobec bohatera bez zmian: roślinożerca ucieka, drapieżnik zapowiada atak; dalekie osobniki liczone rzadziej
   5. zabite przez bohatera nie wracają po odlocie i powrocie (pole defeated jak dotąd) */
const {open}=require('../flota/lib.cjs');let fail=0;
const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fail++};
(async()=>{
 const s=await open(process.argv[2]),p=s.p;
 try{
  await p.waitForFunction(()=>F.cast?.ready,null,{timeout:120000}); // bez wczytanych modeli zwierzęta nie mają ciał (o.rig) i nie ma czego liczyć
  await p.evaluate(()=>{window.H=G.H;const T=G.THREE,H=G.H,V=(...a)=>new T.Vector3(...a);let now=performance.now();window.V=V;window.B=F.planets.find(b=>b.n==='ZIELONA');
   window.fr=(n=1)=>{for(let i=0;i<n;i++){G.S.hp=100;H.inv=1e9;now+=1000/30;__M.frame(now)}};
   window.land=(b,d)=>{F.landed=b;F.gy=undefined;F.lb=1;H.pos.copy(b.ctr).addScaledVector(d,F.heightAt(b,d)+1);H.gv.setScalar(0);H.spd=0;F.ja=F.jv=0;F.jcOn=false;F.swim=0;F.hd=(Math.abs(d.y)<.9?V(0,1,0):V(1,0,0)).projectOnPlane(d).normalize()};
   window.Q=()=>F.life.zone.people.filter(o=>!o.person&&!o.raid);window.herdOf=()=>Q().filter(o=>!o.hostile&&o.hp>0);
   // strefa bez bohatera w pobliżu: bohater w punkcie x,z układu strefy (stoi, więc strefa się nie przebudowuje)
   window.hero=(x,z)=>{const q=V(x,0,z).applyMatrix4(F.life.zone.frame).sub(B.ctr).normalize();land(B,q)};
   // miejsce z najpełniejszym składem na lądzie, dzień i noc wg słońca planety
   window.find=day=>{let best=null,bn=-1;for(let i=0;i<900;i++){const y=1-2*(i+.5)/900,a=i*2.39996,r=Math.sqrt(1-y*y),d=V(r*Math.cos(a),y,r*Math.sin(a)),l=d.dot(G.sunDir);if(day?l<.5:l>-.4)continue;let c=0;for(let k=0;k<12;k++){const e=V(Math.cos(k*.52),.1,Math.sin(k*.52)).projectOnPlane(d).normalize();if(B.R*(F.tH(B,d.clone().addScaledVector(e,150/B.R).normalize(),true)-B.sea)>12)c++}if(c>bn){bn=c;best=d}}return best}});
  // 1.
  const A=await p.evaluate(()=>{land(B,find(true));fr(10);const n=Q().length;hero(150,0);const spread=()=>{const out=[];for(const k of F.life.zone.herd.packs){const m=k.m.filter(o=>o.hp>0);if(m.length>1)out.push(Math.max(...m.map(o=>Math.hypot(o.x-k.x,o.z-k.z))))}return out};
   for(const o of Q())if(o.hostile)o.mt=1e9;fr(30*45);const s1=spread(),p0=F.life.zone.herd.packs.map(k=>[k.x,k.z]);let graze=0,look=0,N=0;for(let i=0;i<30*70;i++){fr(1);for(const o of herdOf()){N++;graze+=o.pose==='graze';look+=o.pose==='look'}}
   const moved=F.life.zone.herd.packs.map((k,i)=>Math.hypot(k.x-p0[i][0],k.z-p0[i][1]));return {n,packs:F.life.zone.herd.packs.map(k=>k.m.length),s1:s1.map(x=>+x.toFixed(1)),s2:spread().map(x=>+x.toFixed(1)),graze:+(graze/N).toFixed(2),look:+(look/N).toFixed(2),moved:moved.map(x=>+x.toFixed(1)),home:F.life.zone.root.uuid}});
  ok(A.packs.length>=2&&A.packs.every(n=>n<=5)&&Math.max(...A.packs)>=4,'stada po najwyżej 5 sztuk',A.packs);
  ok(Math.max(...A.s1,...A.s2)<34,'stado trzyma się razem (najdalszy osobnik od środka stada)',{po45s:A.s1,po115s:A.s2});
  ok(A.graze>.3&&A.look>.05,'wypas i rozglądanie się',{wypas:A.graze,czujnosc:A.look});
  ok(Math.max(...A.moved)>10,'stado przechodzi na następne pastwisko',A.moved);
  // 2.
  const P=await p.evaluate(()=>{const z=F.life.zone,k=z.herd.packs.reduce((a,b)=>b.m.filter(o=>o.hp>0).length>a.m.filter(o=>o.hp>0).length?b:a),m=k.m.filter(o=>o.hp>0),o=m[0],before=m.map(q=>Math.hypot(q.x-(o.x+20),q.z-o.z));const fx=o.x+20,fz=o.z;o.fear=2;o.fx=fx;o.fz=fz;const at=m.map(q=>[q.x,q.z]);fr(75);const run=m.map((q,i)=>+(Math.hypot(q.x-fx,q.z-fz)-before[i]).toFixed(1));
   fr(30*8);const h=Q().find(q=>q.hostile&&q.hp>0),c=h.world.clone();const d0=0;F.smash(c,40,60);fr(1);const weak=h.fear>0;F.smash(c,130,240);fr(1);const strong=h.fear>0,x=h.x,zz=h.z;fr(60);return {n:m.length,run,weak,strong,stan:[h.hp,+(h.fear||0).toFixed(2),h.mode,h.mind?.st,h.mind?.act,+(h.mind?.shun||0).toFixed(1),h.stun,Math.round(h.world.distanceTo(H.pos))],ran:+Math.hypot(h.x-x,h.z-zz).toFixed(1)}});
  ok(P.run.filter(x=>x>12).length>=Math.ceil(P.n*.75),'strach jednego płoszy całe stado (przyrost odległości w 2,5 s)',P.run);
  ok(!P.weak&&P.strong&&P.ran>12,'potężny atak płoszy drapieżnika, słaby nie (ucieczka '+P.ran+' j.)',P.stan);
  // 3.
  const K=await p.evaluate(()=>{const z=F.life.zone,st=z.herd.stats,k0={...st};hero(200,0);for(const o of Q())if(o.hostile){o.mode='patrol';o.mt=1+o.id;}
   const seen={},home=new Set();let far=0,kill=null,hitDead=null,frames=0,back=false,count=herdOf().length;const alive0=count,prey=new Set();
   for(let i=0;i<30*420&&!(kill&&back);i++){fr(1);frames=i;for(const o of Q())if(o.hostile&&o.hp>0){seen[o.mode]=1;const D=Math.hypot(o.x-o.home.x,o.z-o.home.z);// pogoń za bohaterem (< 83 j.) nie jest polowaniem: liczone od powrotu na legowisko
     if(o.world&&o.world.distanceTo(G.H.pos)<90)home.delete(o);else if(D<50)home.add(o);if(home.has(o))far=Math.max(far,D)}
    for(const o of Q())if(o.down>0)prey.add(o); // którekolwiek upolowane; leżące blisko bohatera nie znika mu sprzed oczu
    if(!kill){kill=Q().find(o=>o.down>0)||null;if(kill){fr(2);const hs=new Set();z.hit(kill.world,2,1,null,hs);hitDead={hp:kill.hp,hit:hs.has(kill),hp2:kill.hp,def:[...(B.wildlife.defeated)].includes(kill.id),pose:kill.rig?.n||null}}}
    else for(const o of prey)if(!(o.down>0)&&o.hp===3)back=true}
   return {seen:Object.keys(seen),far:Math.round(far),hunts:st.hunts-k0.hunts,kills:st.kills-k0.kills,panics:st.panics-k0.panics,hitDead,back,s:Math.round(frames/30),alive0,alive:herdOf().length,lie:Q().filter(o=>!o.hostile&&o.down>0).length}});
  ok(['patrol','stalk','chase'].every(m=>K.seen.includes(m))&&K.hunts>=1&&K.panics>=1,'polowanie: obchód, podchodzenie, pościg, stado w popłochu',{hunts:K.hunts,panics:K.panics,stany:K.seen});
  ok(K.far<92+60,'drapieżnik nie opuszcza terytorium (najdalej '+K.far+' j. od legowiska)');
  ok(K.kills>=1&&K.hitDead&&K.hitDead.hp===0&&!K.hitDead.hit&&!K.hitDead.def,'upolowane zwierzę leży: nie jest celem ani zdobyczą bohatera',K.hitDead);
  ok(K.back&&K.alive+K.lie===K.alive0,'stado uzupełnia się po upolowaniu (po '+K.s+' s, sztuk '+K.alive0+' → '+K.alive+' i '+K.lie+' leżących)');
  // 4.
  const H4=await p.evaluate(()=>{const z=F.life.zone;for(const o of Q())if(o.hostile){o.mode='rest';o.mt=1e9}const o=herdOf().find(o=>!(o.fear>0));hero(o.x+22,o.z);const d0=Math.hypot(o.x-(o.x+22),0),x0=o.x,z0=o.z;fr(45);const flee=+Math.hypot(o.x-x0,o.z-z0).toFixed(1);
   const near=l=>l.sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z))[0],h=near(Q().filter(q=>q.hostile&&q.hp>0)),hr=Math.max(1,Math.hypot(h.x,h.z));if(h.mind)h.mind.shun=0;/* urazę po pościgu z poprzedniej części (20 s bez zainteresowania bohaterem) kasujemy: tu liczy się pierwsze spotkanie */{const c=B.col||[],up=G.H.pos.clone().sub(B.ctr).normalize();let a0=Math.atan2(-h.x,-h.z);const free=a=>{for(let r=4;r<=30;r+=2){const q=V(h.x+r*Math.sin(a),0,h.z+r*Math.cos(a)).applyMatrix4(F.life.zone.frame);for(let k=0;k<c.length;k+=5){const e=q.clone().sub(V(c[k],c[k+1],c[k+2])).projectOnPlane(up);if(e.length()<c[k+3]+1)return false}}return true};/* 30 j. od drapieżnika, po stronie osady, bez ściany po drodze (przez ścianę nie widzi) */let a=a0;for(let k=1;k<32&&!free(a);k++)a=a0+(k&1?1:-1)*Math.ceil(k/2)*.2;hero(h.x+30*Math.sin(a),h.z+30*Math.cos(a))}let warn=0,min=1e9;for(let i=0;i<150;i++){fr(1);warn=Math.max(warn,h.warn||0);const L=G.H.pos.distanceTo(h.world);min=Math.min(min,L)}
   // dalekie: krok wykonywany co trzecią klatkę
   let X=0,Z=0;{const e=Q().filter(q=>q.hp>0&&!(q.down>0)).sort((a,b)=>Math.hypot(b.x,b.z)-Math.hypot(a.x,a.z))[0],r=Math.hypot(e.x,e.z)||1;X=-e.x/r*70;Z=-e.z/r*70}
   hero(X,Z);fr(60);const f=Q().filter(q=>q.hp>0&&q.rig&&!(q.down>0));let steps=0,poss=0;for(let i=0;i<90;i++){const a=f.map(q=>q.acc);fr(1);f.forEach((q,j)=>{const L=Math.hypot(q.x-X,q.z-Z);if(L>115){poss++;if(q.acc===0)steps++}})}
   return {stan:[h.hp,+(h.fear||0).toFixed(2),h.mode,h.mind?.st,h.mind?.see,h.mind?.act,+(h.mind?.shun||0).toFixed(1),h.stun,Math.round(h.x-h.home.x),Math.round(h.z-h.home.z)],same:F.life.zone.people.includes(h),flee,warn:+warn.toFixed(2),min:+min.toFixed(1),steps,poss}});
  ok(H4.flee>12,'roślinożerca ucieka przed bohaterem ('+H4.flee+' j. w 1,5 s)');
  ok(H4.warn>.5&&H4.min<20,'drapieżnik atakuje bohatera z zapowiedzią jak dotąd',{zapowiedz:H4.warn,dystans:H4.min,strefa:H4.same,stan:H4.stan});
  ok(H4.poss>60&&H4.steps/H4.poss<.45,'dalekie zwierzęta liczone co trzecią klatkę ('+H4.steps+'/'+H4.poss+')');
  // 1b. noc: osobna strefa
  const N=await p.evaluate(()=>{land(B,find(false));fr(10);hero(150,0);for(const o of Q())if(o.hostile)o.mt=1e9;fr(30*50);let rest=0,n=0;for(let i=0;i<150;i++){fr(1);for(const o of herdOf()){n++;rest+=o.pose==='rest'}}return {rest:+(rest/n).toFixed(2),n}});
  ok(N.rest>.7,'nocą stado leży na legowisku',N);
  // 5.
  const E=await p.evaluate(()=>{const d=G.H.pos.clone().sub(B.ctr).normalize(),o=herdOf()[0],id=o.id;hero(o.x+6,o.z);let g=0;while(o.hp>0&&g++<10)F.life.zone.hit(o.world,3,1);fr(5);const dead=o.hp<=0,def=B.wildlife.defeated.has(id);land(F.planets.find(b=>b.n==='LODOWA'),V(0,0,1));fr(8);land(B,d);fr(8);return {dead,def,again:F.life.zone.people.some(q=>!q.person&&q.id===id)}});
  ok(E.dead&&E.def&&!E.again,'zabite przez bohatera nie wraca',E);
  ok(!s.errors.length,'bez błędów strony '+s.errors.slice(0,2).join(' | '))
 }finally{await s.close()}
 console.log(fail?'FAIL '+fail:'PASS');process.exit(fail?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
