'use strict';
// Etykiety celów (planety, czarne dziury): na powierzchni planety nie prześwitują przez jej bryłę
// i żadne dwie widoczne etykiety nie nachodzą na siebie; w kosmosie etykiety nadal są widoczne.
const {open}=require('../flota/lib.cjs');
// pod __NOREN render nie aktualizuje macierzy kamery – robimy to tu, jak renderer przed klatką
const STEP='window.stepC=(n,hz=60)=>{for(let i=0;i<n;i++){__M.update(1/hz);G.camera.updateMatrixWorld()}}';
(async()=>{const o=await open(process.argv[2],{w:1280,h:720});await o.p.evaluate(STEP);let fail=0;
 try{
  const probe=()=>o.p.evaluate(()=>{const cam=G.camera||window.__M?.camera,b=F.landed||F.near,els=[...document.querySelectorAll('.n')].map(n=>n.parentElement).filter((e,i,a)=>a.indexOf(e)===i);
   const vis=els.filter(e=>+getComputedStyle(e).opacity>0.01).map(e=>{const r=e.getBoundingClientRect();return {t:e.textContent.trim().slice(0,40),x:r.x,y:r.y,w:r.width,h:r.height,on:!e.dataset.off}});
   let over=[];for(let i=0;i<vis.length;i++)for(let j=i+1;j<vis.length;j++){const a=vis[i],c=vis[j];if(a.on&&c.on&&a.x<c.x+c.w&&c.x<a.x+a.w&&a.y<c.y+c.h&&c.y<a.y+a.h)over.push([a.t,c.t])}
   // zasłonięcie geometryczne: kamera -> cel przechodzi przez planetę pod bohaterem
   return {planet:b?.n||null,landed:F.landed?.n||null,n:vis.length,on:vis.filter(v=>v.on).length,over,list:vis.map(v=>v.t+(v.on?'':' [kraw]'))}});
  const occluded=()=>o.p.evaluate(()=>{const b=F.landed||F.near;if(!b)return [];const cam=window.__M?.camera||G.camera;const out=[];
   for(const e of document.querySelectorAll('.n')){const el=e.parentElement;if(+getComputedStyle(el).opacity<=.01)continue;const r=el.getBoundingClientRect();if(el.dataset.off)continue;
    // odtwórz promień z piksela środka etykiety i sprawdź przecięcie z bryłą planety przed odległością celu
    const nd=new G.THREE.Vector3(((r.x+r.width/2)/innerWidth)*2-1,-((r.y+r.height/2)/innerHeight)*2+1,.5).unproject(cam).sub(cam.position).normalize();
    const oc=b.ctr.clone().sub(cam.position),tc=oc.dot(nd);if(tc<=0)continue;const m=+(e.textContent.match(/(\d+) km/)||[0,0])[1]*10;if(m&&tc>m)continue;
    if(oc.lengthSq()-tc*tc<b.R*b.R*.98)out.push(el.textContent.trim().slice(0,40))}return out});
  // 1) kosmos nad ZIELONĄ
  await o.p.evaluate(()=>{const b=F.planets.find(x=>x.n==='ZIELONA');const L=F.planets.find(x=>x.n==='LODOWA'),p=b.ctr.clone().add(b.ctr.clone().sub(L.ctr).normalize().multiplyScalar(b.R*7));F.restorePos({layout:F.LAYOUT,abs:p.toArray()});const d=b.ctr.clone().sub(p).normalize();for(let k=0;k<3;k++){stepC(1);G.H.q.premultiply(new G.THREE.Quaternion().setFromUnitVectors(G.fwd.clone().normalize(),d))}F.restorePos({layout:F.LAYOUT,abs:p.toArray()});G.H.spd=0;stepC(40,30)});
  const sp=await probe();console.log('kosmos',JSON.stringify(sp));
  if(sp.on<2){console.log('FAIL: w kosmosie mniej niż 2 etykiety na ekranie (test bez treści)');fail++}
  if(sp.over.length){console.log('FAIL: nakładające się etykiety w kosmosie',JSON.stringify(sp.over));fail++}
  // 2) powierzchnia ZIELONEJ, kilka kierunków kamery (obrót bohatera)
  await o.p.evaluate(()=>{const b=F.planets.find(x=>x.n==='ZIELONA');const d=G.H.pos.clone().set(0,1,0);F.restorePos({pl:b.n,rel:[0,1.02,0],landed:true,h:1});G.H.pos.copy(b.ctr).addScaledVector(d,b.R*(1+F.tH(b,d,true))+4);G.H.gv.setScalar(0);G.H.spd=0;G.S.hover=false;for(let i=0;i<150&&F.landed!==b;i++)stepC(1,60);stepC(30,60)});
  let onG=0;for(let k=0;k<6;k++){
   await o.p.evaluate(k=>{const n=G.H.pos.clone().sub(F.landed.ctr).normalize();F.hd.applyAxisAngle(n,Math.PI/3);stepC(40,60)},k);
   const r=await probe(),oc=await occluded();console.log('grunt',k,JSON.stringify({landed:r.landed,n:r.n,on:r.on,over:r.over,occ:oc}));
   if(!r.landed){console.log('FAIL: nie wylądował');fail++;break}
   if(oc.length){console.log('FAIL: etykieta prześwituje przez planetę',JSON.stringify(oc));fail++}
   if(r.over.length){console.log('FAIL: nakładające się etykiety',JSON.stringify(r.over));fail++}onG+=r.on}
  if(onG<1){console.log('FAIL: na gruncie żadnej etykiety na ekranie (test bez treści)');fail++}
  if(o.errors.length){console.log('FAIL: błędy strony',o.errors.slice(0,3));fail++}
  console.log(fail?'HUD etykiety FAIL '+fail:'HUD etykiety PASS');if(fail)process.exitCode=1;
 }finally{await o.close()}})().catch(e=>{console.error(e);process.exitCode=1});
