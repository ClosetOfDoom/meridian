'use strict';
/* Padające drzewo z boku i z bliska przełom: te same klatki dla każdego gatunku, prawdziwy render bez interfejsu.
   node tools/qa/lamanie-bok.cjs <url> <katalog> NEMEA|ZIELONA [gatunek,gatunek] */
const fs=require('node:fs'),path=require('node:path');const {open}=require('../../test/chronicle/gracz.cjs');const [url,dir,swiat='ZIELONA',ktore='']=process.argv.slice(2);
(async()=>{fs.mkdirSync(dir,{recursive:true});const s=await open(url,{render:true,rt:true,inv:false,w:1280,h:720,rng:7}),p=s.p;p.setDefaultTimeout(120000);
 await p.waitForFunction(()=>F.cast?.ready&&F.life,null,{timeout:90000});
 const l=await p.evaluate(async([pl,ktore])=>{const {S,H,THREE:T}=G,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),b=F.planets.find(b=>b.n===pl&&!b.made);await F.solReady;await F.breakage.load();S.hp=100;H.inv=1e9;window.sen=ms=>new Promise(r=>setTimeout(r,ms));await sen(400);
  const d=(b.sun?.lengthSq()>.5?b.sun:G.sunDir).clone().applyAxisAngle(V(0,1,0),.75).normalize();if(!F.restorePos({layout:F.LAYOUT,pl:b.n,rel:d.clone().multiplyScalar(F.heightAt(b,d)/b.R).toArray(),landed:true,h:1})){F.landed=b;F.gy=undefined;F.lb=1;H.pos.copy(b.ctr).addScaledVector(d,F.heightAt(b,d)+1);H.gv.setScalar(0);H.spd=0;F.hd=V(0,1,0).projectOnPlane(d).normalize()}S.hover=false;
  for(let i=0;i<150&&!(F.forest&&F.life.zone.las?.trees.size);i++)await sen(200);F.life.hour?.(10.5);await sen(9000);document.querySelectorAll('body>*:not(canvas)').forEach(e=>{if(!e.querySelector?.('canvas'))e.style.opacity=0});
  // kamera kadru zastępuje kamerę gry tuż przed renderem
  const u0=G.routeUpdate;window.kam=null;G.routeUpdate=function(){u0?.apply(this,arguments);if(kam){G.camera.position.copy(kam.p);G.camera.up.copy(kam.u);G.camera.lookAt(kam.t);G.camera.updateMatrixWorld()}};
  const L=F.life.zone.las,K=L.bio,seen=new Set();window.LISTA=L.items(330,false).map(e=>({k:e[0],i:K.K[e[0]],p:V(e[1],e[2],e[3]).add(b.ctr),d:e[5]})).sort((x,y)=>x.d-y.d).filter(e=>e.d>25&&e.i<K.klody&&(ktore?ktore.split(',').includes(e.k):e.i<K.mlode)&&!seen.has(e.k)&&seen.add(e.k));window.B0=b;return LISTA.map(e=>e.k)},[swiat,ktore]);
 console.log(l.join());
 for(let i=0;i<Math.min(4,l.length);i++){const n=x=>path.join(dir,swiat+'-'+l[i]+'-'+x+'.jpg'),shot=x=>p.screenshot({path:n(x),type:'jpeg',quality:86});
  await p.evaluate(async i=>{const V=(x=0,y=0,z=0)=>new G.THREE.Vector3(x,y,z),e=LISTA[i],b=B0,u=e.p.clone().sub(b.ctr).normalize(),h=70,t=V(.3,.5,.8).cross(u).normalize(),r=t.clone().cross(u);window.E1={e,u,t,r};kam={p:e.p.clone().addScaledVector(r,h*1.25).addScaledVector(u,h*.42).addScaledVector(t,h*.25),t:e.p.clone().addScaledVector(u,h*.3).addScaledVector(t,h*.35),u};
   const g=kam.p.clone().sub(b.ctr),n=g.length(),gr=F.heightAt(b,g.clone().normalize());if(n<gr+6)kam.p.addScaledVector(u,gr+6-n);await sen(700)},i);await shot(0);
  await p.evaluate(()=>{const {e,u,t}=E1;F.breakage.from(t,.5,'blade');E1.n=F.breakage.fell(e.p.clone().addScaledVector(u,4),1,1);E1.x=F.breakage.live.filter(x=>x.kind==='tree').at(-1)});
  for(const [j,t] of [900,900,900,1400].entries()){await p.waitForTimeout(t);await shot(j+1)}
  // z bliska: przełom kłody i pniak
  await p.evaluate(async()=>{const {e,u,t,r,x}=E1,c=x.pivot,w=Math.max(4,x.ax.r*x.e.s.x);kam={p:c.clone().addScaledVector(r,w*3.4).addScaledVector(t,-w*2.6).addScaledVector(u,w*2.6),t:c.clone().addScaledVector(t,w*1.4),u};await sen(600)});await shot('przelom')}
 console.log('bledy',JSON.stringify(s.errors||s.errs||[]).slice(0,400));await p.context().browser()?.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
