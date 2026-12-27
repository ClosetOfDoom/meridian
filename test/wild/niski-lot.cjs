'use strict';
// Niski lot na dopalaczu (free.js: soar + poduszka, motion/skim-wake.js): nos w poziomie = lot w poziomie, zbocze nie zatrzymuje, nurkowanie ląduje,
// ślad na wodzie powstaje nisko i znika, bez dopalacza i wysoko grawitacja jak dotąd, zapis z ziemi wraca na ziemię.
// node test/wild/niski-lot.cjs <url>
const {open}=require('../pantheon/lib.cjs');
(async()=>{const g=await open(process.argv[2]);let fail=0;const ok=(c,m)=>{if(!c)fail++;console.log((c?'PASS ':'FAIL ')+m)};
 try{
  await g.p.evaluate(()=>{const {H,S,THREE:T}=G;window.V=(...a)=>new T.Vector3(...a);
   window.P=n=>F.planets.find(b=>b.n===n);window.surf=(b,n)=>Math.max(F.heightAt(b,n),b.sea!==undefined?b.R*(1+b.sea):0);
   // sucho: true = ląd na całej drodze, false = morze na całej drodze
   window.miejsce=(b,morze,m=2600)=>{for(let i=1;i<6000;i++){const z=1-2*((i*.754877)%1),a=i*2.399963,q=Math.sqrt(1-z*z),n=V(q*Math.cos(a),z,q*Math.sin(a)),d=V(.3,.8,.5).cross(n).normalize();let good=true;
     for(let s=0;s<=m&&good;s+=130){const p=n.clone().addScaledVector(d,s/b.R).normalize(),w=b.sea!==undefined&&F.tH(b,p,true)<b.sea-.0006;good=w===morze}if(good&&(morze||m<4000||Math.max(...[1,2,3,4,5,6,7].map(k=>surf(b,n.clone().addScaledVector(d,k*420/b.R).normalize())))-surf(b,n)>70))return {n,d}}throw Error('brak miejsca '+b.n)};
   window.ustaw=(b,n,d,alt,boost,pitch=0)=>{F.landed=F.dock=F.depart=null;F.lift=F.windup=F.megaT=0;F.megaFly=false;S.over=false;S.hp=100;S.hover=false;H.gv.set(0,0,0);for(const k in G.keys)G.keys[k]=false;
    H.pos.copy(b.ctr).addScaledVector(n,surf(b,n)+alt);const f=d.clone().multiplyScalar(Math.cos(pitch)).addScaledVector(n,Math.sin(pitch)),x=n.clone().cross(f).normalize(),y=f.clone().cross(x);
    H.q.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,f));G.fwd.copy(f);G.up.copy(y);G.right.copy(x);F.stellar.reset();F.sling.reset();F.sweepOk=false;H.spd=boost?540:180;H.boost=boost?1:0;G.keys.KeyW=true;G.keys.ShiftLeft=!!boost};
   window.wys=b=>{const n=H.pos.clone().sub(b.ctr),r=n.length();return r-surf(b,n.divideScalar(r))};
   window.poziom=(b,k=0)=>{const n=H.pos.clone().sub(b.ctr).normalize(),f=V(0,0,1).applyQuaternion(H.q);f.addScaledVector(n,-f.dot(n)).normalize().multiplyScalar(Math.cos(k)).addScaledVector(n,Math.sin(k));const x=n.clone().cross(f).normalize(),y=f.clone().cross(x);H.q.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,f))}});
  const morze=await g.p.evaluate(()=>{const b=P('ZIELONA'),{n,d}=miejsce(b,true),o=[];ustaw(b,n,d,60,true);for(let i=0;i<60;i++){poziom(b);tick(1,60)}for(const hz of [30,60,120]){ustaw(b,n,d,60,true);let lo=1e9,hi=-1e9;for(let i=0;i<3*hz;i++){poziom(b);tick(1,hz);if(i>hz*.8){lo=Math.min(lo,wys(b));hi=Math.max(hi,wys(b))}}o.push({hz,lo:+lo.toFixed(1),hi:+hi.toFixed(1),v:Math.round(G.H.spd),l:!!F.landed})}return o});
  ok(morze.every(x=>!x.l&&x.lo>8&&x.hi-x.lo<14&&x.hi<90),'nos w poziomie nad morzem trzyma wysokość: '+JSON.stringify(morze));
  ok(Math.max(...morze.map(x=>x.lo))-Math.min(...morze.map(x=>x.lo))<6,'zgodnie w 30/60/120 Hz');
  const slad=await g.p.evaluate(()=>{const b=P('ZIELONA'),{n,d}=miejsce(b,true);ustaw(b,n,d,22,true);for(let i=0;i<60;i++){poziom(b);tick(1,60)}const w=F.react.wake,a={n:w.count,s:w.now.s,dust:w.now.dust,vis:w.mesh.visible};
   const e=w.mesh.geometry.attributes.position.array;a.fin=e.every(Number.isFinite);for(let i=0;i<70;i++){poziom(b,.9);tick(1,60)}a.wys=Math.round(wys(b));a.live=w.live;for(let i=0;i<260;i++){tick(1,60)}a.po=w.count;a.poVis=w.mesh.visible;return a});
  ok(slad.n>12&&slad.s>.5&&slad.dust===0&&slad.vis&&slad.fin,'ślad na wodzie: '+JSON.stringify(slad));ok(!slad.live&&slad.po<2&&!slad.poVis,'ślad kończy się po wzniesieniu i znika');
  const lad=await g.p.evaluate(()=>{const o=[];for(const nm of ['PIASKOWA','LODOWA']){const b=P(nm);for(const hz of [30,60,120]){const {n,d}=miejsce(b,false,5200);ustaw(b,n,d,60,true);let lo=1e9,land=0,mx=0,g0=surf(b,n),rise=0,vmax=0;for(let i=0;i<6*hz;i++){poziom(b);tick(1,hz);if(F.landed){land=+(i/hz).toFixed(2);break}lo=Math.min(lo,wys(b));vmax=Math.max(vmax,G.H.spd);const q=G.H.pos.clone().sub(b.ctr).normalize();rise=Math.max(rise,surf(b,q)-g0)}o.push({nm,hz,lo:+lo.toFixed(1),land,rise:Math.round(rise),v:Math.round(vmax),dust:F.react.wake.now?.dust})}}return o});
  ok(lad.every(x=>!x.land&&x.lo>2),'zbocza przed bohaterem nie zatrzymują lotu: '+JSON.stringify(lad));ok(lad.some(x=>x.rise>60),'na trasie jest prawdziwe wzniesienie');ok(lad.every(x=>x.v<=600),'pułap prędkości nisko nad terenem trzyma się w podejściach pod górę');
  ok(lad.every(x=>x.dust===1),'nad piaskiem i śniegiem ślad to kurz');
  const nur=await g.p.evaluate(()=>{const o=[];for(const hz of [30,60,120]){const b=P('ZIELONA'),{n,d}=miejsce(b,false);ustaw(b,n,d,120,true,-.8);let t=0;for(let i=0;i<4*hz&&!F.landed;i++){tick(1,hz);t=i/hz}o.push({hz,l:F.landed?.n,t:+t.toFixed(2)})}return o});
  ok(nur.every(x=>x.l==='ZIELONA'&&x.t<1.2),'nurkowanie na dopalaczu dalej ląduje: '+JSON.stringify(nur));
  const bez=await g.p.evaluate(()=>{const b=P('ZIELONA'),{n,d}=miejsce(b,true),r=()=>G.H.pos.distanceTo(b.ctr),m=(alt,boost)=>{ustaw(b,n,d,alt,boost);const v=()=>G.H.gv.dot(G.H.pos.clone().sub(b.ctr).normalize());for(let i=0;i<60;i++){poziom(b);tick(1,60)}return +v().toFixed(1)};return {przelot:m(150,false),wysoko:m(1500,true),nisko:m(150,true),soarWys:F.soar}});
  ok(bez.przelot<-20&&bez.nisko>-12,'bez dopalacza opada jak dotąd, z dopalaczem nisko nie: '+JSON.stringify(bez));ok(bez.wysoko<-20,'powyżej 800 j. dopalacz nie znosi ciężaru');
  const zap=await g.p.evaluate(()=>{const o=[];for(const nm of ['PIASKOWA','LODOWA','ZIELONA']){const b=P(nm),{n}=miejsce(b,false);F.restorePos({pl:nm,rel:n.clone().multiplyScalar(1.02).toArray(),landed:true,h:1});for(const k in G.keys)G.keys[k]=false;let t=-1;for(let i=0;i<240;i++){tick(1,60);if(F.landed){t=+(i/60).toFixed(2);break}}o.push({nm,t,hp:G.S.hp})}return o});
  ok(zap.every(x=>x.t>=0&&x.t<3&&x.hp===100),'zapis z ziemi wraca na ziemię: '+JSON.stringify(zap));
  ok(!g.errors.length,'0 błędów strony '+g.errors.slice(0,2));
 }finally{await g.close?.()}
 console.log(fail?fail+' FAIL':'ALL PASS');process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
