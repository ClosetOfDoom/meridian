'use strict';
/* Ustawienia kamery (motion/camera-view.js): kinowa bliżej, zbalansowana domyślna, taktyczna szerzej, dawna = kadr sprzed zmian (ead6ed9).
   Sprawdza wielkość postaci w kadrze, płynność przejścia, klawisz 0, zapis wyboru oraz to, że przy celowaniu wszystkie dają ten sam kadr.
   node test/kamera/ustawienia.cjs http://127.0.0.1:4173/ */
const L=require('../kinetic/lib.cjs');
(async()=>{
 const g=await L.open(process.argv[2]);let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
 try{
  const r=await g.p.evaluate(async()=>{
   const {view,VIEWS}=await import('./motion/camera-view.js'),{H,S,camera,keys}=G,names=Object.keys(VIEWS),o={names,start:view.name,idle:{},side:{},aim:{},hop:{}};
   const h=()=>{const f=k=>H.pos.clone().addScaledVector(G.up,k).project(camera);return Math.abs(f(-.9).y-f(8).y)*50},mid=()=>{const c=H.pos.clone().addScaledVector(G.up,4).project(camera);return [c.x,c.y]};
   const rel=()=>camera.position.clone().sub(H.pos),stand=()=>{K.land('SARGA',(K.planet('SARGA').sun||G.sunDir).toArray(),[1,0,0]);K.step(150)};
   for(const n of names){view.set(n,false);K.step(180);stand();o.idle[n]=h();{const e=rel(),u=e.dot(G.up);(o.boom??={})[n]=[Math.sqrt(e.lengthSq()-u*u),u]}o.side[n]=mid();S.aim=true;K.step(150);{const e=rel(),u=e.dot(G.up);o.aim[n]=[u,Math.sqrt(e.lengthSq()-u*u),camera.fov]}S.aim=false;K.step(60)}
   // każde przejście: największy krok kamery względem bohatera i czas dojścia
   stand();for(const f of F.life.zone?.people||[])if(f.hostile)f.hp=0; // bestia, która podejdzie w trakcie, włącza zbliżenie walki i zmienia mierzony czas przejścia
   K.step(120);for(const n of [...names,names[0]]){view.set(n,false);let p=rel(),m=0,last=0;for(let i=0;i<240;i++){K.step(1);const q=rel(),d=q.distanceTo(p);if(d>.01)last=i+1;m=Math.max(m,d);p=q}o.hop['->'+n]=[m,last/60]}
   const press=()=>{dispatchEvent(new KeyboardEvent('keydown',{code:'Digit0'}));return view.name};view.set(names[0],false);
   o.cycle=[press(),press(),press(),press()];o.saved=localStorage.getItem('mer_kamera_v1');
   return o});
  const f=x=>x.toFixed(1),I=r.idle;console.log('postać w kadrze (%):',Object.entries(I).map(([k,v])=>k+' '+f(v)).join(', '));
  ok(r.start==='zbalansowana','domyślna: zbalansowana ('+r.start+')');
  ok(I.kinowa>I.zbalansowana*1.2,'kinowa wyraźnie bliżej niż zbalansowana');
  ok(I.taktyczna<I.zbalansowana*.7,'taktyczna wyraźnie szerzej niż zbalansowana');
  {const [d,u]=r.boom.dawna;ok(Math.abs(d-23.5)<.7&&Math.abs(u-7.6)<.7,'dawna trzyma ramię z ead6ed9 (23,5 / 7,6): '+f(d)+' / '+f(u))}
  for(const n of r.names)ok(Math.abs(r.side[n][0])<.6&&Math.abs(r.side[n][1])<.8,n+': bohater w kadrze ('+r.side[n].map(x=>x.toFixed(2))+')');
  for(const n of r.names){const a=r.aim[n],b=r.aim.dawna,d=Math.hypot(a[0]-b[0],a[1]-b[1]);ok(d<.25&&Math.abs(a[2]-b[2])<.25,n+': przy celowaniu dawny kadr (różnica '+d.toFixed(3)+' j., '+Math.abs(a[2]-b[2]).toFixed(3)+'°)')}
  for(const [k,[m,t]] of Object.entries(r.hop))ok(m<1&&t<3,'przejście '+k+': krok '+m.toFixed(2)+' j./klatkę, '+t.toFixed(2)+' s');
  ok(r.cycle.join()===[...r.names.slice(1),r.names[0]].join(),'klawisz 0 po kolei: '+r.cycle);
  ok(r.saved===r.names[0],'wybór zapisany ('+r.saved+')');
  ok(!g.errors.length,'bez błędów strony '+g.errors.slice(0,2));
 }finally{await g.close()}
 if(fail)throw Error(fail+' FAIL');console.log('PASS kamera/ustawienia');
})().catch(e=>{console.error(e.message);process.exitCode=1});
