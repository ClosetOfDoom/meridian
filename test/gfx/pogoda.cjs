'use strict';
/* Pogoda (motion/weather-cycle.js): przebieg z ziarna, przejścia, mokry grunt i pokrywa, deszcz nie pada w budynku, błyskawice, przełącznik laboratorium.
   Prawdziwy render. node test/gfx/pogoda.cjs http://127.0.0.1:4173/ */
const {open}=require('../kinetic/lib.cjs'),base=process.argv[2]||'http://127.0.0.1:4173/';
const out=[],ok=(n,c,x)=>{out.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
(async()=>{const u=new URL(base);u.searchParams.set('gfxlab','1');const s=await open(u.href,{render:true}),p=s.p;await p.waitForFunction(()=>window.__LAB&&F.cast?.ready);
 await p.evaluate(()=>{let now=performance.now()+100;window.L=__LAB;window.W=F.weather;window.fr=(n=1,ms=16)=>{for(let i=0;i<n;i++){now+=ms;__M.frame(now)}};
  const gl=G.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
  window.px=()=>{L.shot('image/jpeg',.1);const a=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);return a};
  window.dif=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>9)n++;return n};
  window.lum=a=>{let s=0;for(let i=0;i<a.length;i+=4)s+=.3*a[i]+.59*a[i+1]+.11*a[i+2];return +(s/a.length*4).toFixed(2)};
  window.spot=(n,sun)=>{const b=K.planet(n),q=new G.THREE.Vector3();for(let i=1;i<20000;i++){const z=1-2*((i*.754877)%1),a=i*2.399963,r=Math.sqrt(1-z*z);q.set(r*Math.cos(a),z,r*Math.sin(a));if(Math.abs(q.dot(G.sunDir)-sun)>.04||b.sea!==undefined&&F.tH(b,q,true)<b.sea+.0025)continue;return q.toArray()}throw Error('brak miejsca '+n)};
  F.life.travel(F.life.worlds.findIndex(x=>x.n==='NEMEA'),0);for(let i=0;i<120&&!F.landed;i++)fr(10);F.life.hour(11);fr(60)});
 // przebieg
 const A=await p.evaluate(()=>{const r={};for(const n of ['NEMEA','SARGA','VELIN','LODOWA','PIASKOWA']){const w=F.life.worlds.find(x=>x.n===n)||{n,eco:n==='LODOWA'?3:2,seed:K.planet(n).seed};const c={},one=[],two=[];for(let i=0;i<400;i++){const x=W.at(w,i*110+50);c[x]=(c[x]||0)+1;one.push(x)}for(let i=0;i<400;i++)two.push(W.at(w,i*110+50));r[n]={c,same:one.join()===two.join(),all:W.states(w).length===Object.keys(c).length}}return r});
 ok('każda planeta przechodzi przez wszystkie swoje stany, przebieg powtarzalny',Object.values(A).every(x=>x.same&&x.all),Object.fromEntries(Object.entries(A).map(([k,v])=>[k,v.c])));
 ok('pogodnie co najmniej w czwartej części czasu',Object.values(A).every(x=>x.c.clear>=100),Object.values(A).map(x=>x.c.clear));
 // ten sam moment przy 30, 60 i 120 Hz; skok w czasie najwyżej o jeden krok
 const B=await p.evaluate(()=>{const b=W.planet,r={},t0=G.S.t;for(const hz of [30,60,120]){G.S.t=t0;W.update(null,0);W.update(null,0);W.update(null,0);W.update(null,0);W.update(b,0);let jump=0,q={...W.now};const n=Math.round(300*hz);for(let i=0;i<n;i++){G.S.t+=1/hz;W.update(b,0);for(const k of ['precip','cloud','fog','wind','wet','cover'])jump=Math.max(jump,Math.abs(W.now[k]-q[k])*hz);q={...W.now}}r[hz]={st:W.state,now:{...W.now},jump:+jump.toFixed(3)}}G.S.t=t0;return r});
 {const d=Math.max(...['precip','cloud','fog','wind','wet'].flatMap(k=>[Math.abs(B[30].now[k]-B[60].now[k]),Math.abs(B[120].now[k]-B[60].now[k])]));ok('30, 60 i 120 Hz: ten sam stan i ta sama mokrość po 5 minutach',B[30].st===B[60].st&&B[120].st===B[60].st&&d<.02,{d,...B[60]});
 ok('żadna wielkość nie skacze (najwyżej 0,35 na sekundę)',[30,60,120].every(h=>B[h].jump<.35),[B[30].jump,B[60].jump,B[120].jump])}
 // mokry grunt: moknie w deszczu, schnie po nim
 const C=await p.evaluate(()=>{const b=W.planet,go=s=>{for(let i=0;i<s*30;i++){G.S.t+=1/30;W.update(b,0)}return +W.now.wet.toFixed(3)};W.set('clear',true);const r={t:G.S.t,sucho:go(5)};W.set('rain');r.po4=go(4);r.po40=go(36);W.set('clear');r.po30s=go(30);r.po120s=go(100);const s0=W.strikes;W.set('storm',true);let f=0,on=0;for(let i=0;i<120*60;i++){G.S.t+=1/60;W.update(b,0);f=Math.max(f,W.now.flash);if(W.now.flash>.12)on++}r.grzmoty=W.strikes-s0;r.blysk=+f.toFixed(2);r.jasno=+(on/7200).toFixed(3);W.set('clear',true);G.S.t=r.t;for(let i=0;i<4;i++)W.update(null,0);fr(20);return r});
 ok('grunt moknie w deszczu stopniowo i wysycha po nim',C.sucho===0&&C.po4<.6&&C.po40>.95&&C.po30s>.3&&C.po120s===0,C);
 ok('burza: błyskawice co kilka–kilkanaście sekund, krótkie',C.grzmoty>=6&&C.grzmoty<=20&&C.blysk>.5&&C.blysk<=1.4&&C.jasno<.05,[C.grzmoty,C.blysk,C.jasno]);
 // obraz: deszcz, mokro i chmury zmieniają kadr; przełącznik wraca co do piksela
 const D=await p.evaluate(()=>{F.cp=.05;fr(30);const r={};W.set('clear',true);fr(12);r.clear=lum(px());W.set('storm',true);fr(60);L.toggle('mblur',false);L.freezeWorld(true);fr(2);const a=px();r.storm=lum(a);
   const rain=F.life.zone.root.getObjectByName('weather');rain.visible=false;r.krople=dif(a,px());rain.visible=true;r.wraca=dif(a,px());L.freezeWorld(false);
   // przełącznik w klatce o długości 0: ten sam moment gry z pogodą, bez niej i znów z nią
   fr(1,0);const x=px();L.toggle('weather',false);fr(1,0);r.pogoda=dif(x,px());L.toggle('weather',true);fr(1,0);r.tam=dif(x,px());r.st=[W.state,W.k,{...W.now}];return r});
 ok('burza: krople widać, niebo i grunt ciemnieją',D.krople>4000&&D.storm<D.clear*.9&&D.wraca===0&&D.pogoda>1e5&&D.tam<300,D);
 // w budynku nie pada: kamera w środku chaty, widok na ścianę
 const E=await p.evaluate(()=>{const b=F.landed,c=b.col,T=G.THREE,P=G.H.pos,rain=F.life.zone.root.getObjectByName('weather'),U=rain.material.uniforms;W.set('storm',true);
   let m=null,d=1e9;for(let i=0;i<c.length;i+=5){if(c[i+3]<7||c[i+4]>c[i+3]*3)continue;const q=Math.hypot(c[i]-P.x,c[i+1]-P.y,c[i+2]-P.z);if(q<d){d=q;m=i}}
   // bohater staje pod ścianą najbliższej chaty
   {const z=F.life.zone.root,inv=z.matrixWorld.clone().invert(),v=new T.Vector3();v.set(c[m],c[m+1],c[m+2]).applyMatrix4(inv);v.x-=Math.sign(v.x)*(c[m+3]+16);v.applyMatrix4(z.matrixWorld);P.copy(v.sub(b.ctr).setLength(P.distanceTo(b.ctr)).add(b.ctr));fr(40)}
   const roof=U.roof.value.map(v=>+v.z.toFixed(1)).filter(Boolean);
   // te same krople liczone jak w shaderze, w walcu najbliższej chaty: ile by tam padało bez dachu i ile zostaje
   const seat=rain.geometry.attributes.seat.array,D=U.drift.value,e=U.eye.value,mod=(x,n)=>x-n*Math.floor(x/n);let bez=0,pod=0;const R=U.roof.value[0];
   for(let i=0;i<seat.length;i+=3){const x=mod(seat[i]*72+D.x-e.x+36,72)-36,y=mod(seat[i+1]*50+D.y-e.y+25,50)-25,z=mod(seat[i+2]*72+D.z-e.z+36,72)-36;if(Math.hypot(e.x+x-R.x,e.z+z-R.y)<R.z&&e.y+y<R.w){bez++}}
   const cam=G.camera,keep=cam.position.clone(),kq=cam.quaternion.clone(),inv=F.life.zone.root.matrixWorld,at=new T.Vector3(R.x,R.w*.35,R.y).applyMatrix4(inv),to=new T.Vector3(R.x+R.z*.3,R.w*.35,R.y).applyMatrix4(inv);
   cam.position.copy(at);cam.up.copy(P).sub(b.ctr).normalize();cam.lookAt(to);cam.updateMatrixWorld();
   const near=cam.far;cam.far=R.z*1.0;cam.updateProjectionMatrix();const f=()=>{const a=px();rain.visible=false;const q=px();rain.visible=true;return dif(a,q)};pod=f();const w=R.w;R.w=-1e6;const others=U.roof.value.slice(1).map(v=>v.w);U.roof.value.forEach(v=>v.w=-1e6);const bezDachu=f();R.w=w;U.roof.value.slice(1).forEach((v,i)=>v.w=others[i]);
   cam.far=near;cam.updateProjectionMatrix();cam.position.copy(keep);cam.quaternion.copy(kq);cam.updateMatrixWorld();return {roof,d:+d.toFixed(1),kropliWWalcu:bez,pod,bezDachu}});
 ok('w budynku nie pada: 0 pikseli kropel pod dachem, bez dachu widać je od razu',E.roof.length>0&&E.kropliWWalcu>5&&E.pod===0&&E.bezDachu>50,E);
 // pokrywa: śnieg na gruncie LODOWEJ, nie na żywych; pył na PIASKOWEJ przyciemnia i ociepla
 const H=await p.evaluate(()=>{const r={};for(const [n,st] of [['LODOWA','blizzard'],['PIASKOWA','sandstorm']]){K.land(n,spot(n,.6));fr(150);W.set('clear',true);fr(6);L.toggle('mblur',false);const a=px();W.set(st,true);fr(6);const b=px();r[n]={d:dif(a,b),cover:W.now.cover,wet:W.now.wet,linie:F.life.zone.root.getObjectByName('weather-gale').visible};let hi=0;for(let i=0;i<b.length;i+=4)if(Math.min(b[i],b[i+1],b[i+2])>=246)hi++;r[n].biel=+(hi/b.length*400).toFixed(2)}
   let al=0,all=0;G.heroModel.traverse(o=>{if(o.isMesh&&!o.material.transparent){all++;al+=!!o.material.userData.al}});r.bohater=[al,all];return r});
 ok('zamieć i burza piaskowa: pokrywa, smugi w powietrzu, bez mokrego gruntu i bez wypalonej bieli',['LODOWA','PIASKOWA'].every(n=>H[n].d>1e5&&H[n].cover>.5&&H[n].wet===0&&H[n].linie&&H[n].biel<1),H);
 ok('bohater oznaczony jako żywy (śnieg go nie kryje)',H.bohater[0]>0,H.bohater);
 const er=await p.evaluate(()=>L.errors);ok('0 błędów',!s.errors.length&&!er.length,[...s.errors,...er].slice(0,4));
 await s.close();const bad=out.filter(x=>!x).length;console.log(bad?'FAILED '+bad:'ALL PASS '+out.length);process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
