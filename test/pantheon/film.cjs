'use strict';
// PANTHEON: klatki spotkania z Lewiatanem (kamera gry + kamera boczna).
// node test/pantheon/film.cjs <url> <katalog wyjściowy> [1x|0.25x] [sekundy] [od]
const fs=require('fs'),path=require('path');const {open,save}=require('./lib.cjs');
const [url,out='film',speed='1x',secs='14',from='0']=process.argv.slice(2);
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const g=await open(url,{w:640,h:360});const p=g.p;
 try{
  await p.evaluate(()=>{shot(60,2.45);for(let i=0;i<600&&!F.boss;i++)tick(1,60);if(!F.boss)throw Error('brak bossa');
   const b=F.boss,src=b.encounter.source,o=src.ctr.clone(),out=G.H.pos.clone().sub(o).normalize();
   const side=new G.THREE.Vector3().crossVectors(new G.THREE.Vector3(0,1,0),out).normalize();
   window.view={o,out,side};window.hits=0;
  });
  const dt=speed==='1x'?1/30:1/120,step=speed==='1x'?2:8; // 60 Hz symulacja; klatka co 1/30 s gry albo co 1/30 s w zwolnieniu 0.25x
  const N=Math.round(+secs*(speed==='1x'?30:120)),start=Math.round(+from*60);
  await p.evaluate(n=>tick(n,60),start);
  // FILM_HP: ustawia HP bossa po przewinięciu (kadry fazy II/III bez długiej walki)
  if(process.env.FILM_HP)await p.evaluate(hp=>{F.boss.hp=hp},+process.env.FILM_HP);
  for(let i=0;i<N;i++){
   const r=await p.evaluate(([k,hz,process])=>{
    // pilot: celuje w bossa, co 0.4 s trafia; unik po telegrafie (Y)
    const b=F.boss;if(!b)return null;
    for(let j=0;j<k;j++){
     const {H,THREE:T}=G;const v=b.pos.clone().sub(H.pos).normalize();H.q.setFromUnitVectors(new T.Vector3(0,0,1),v);
     tick(1,hz);
    }
    // FILM_VIEW=top: z góry nad areną (kształt ciała i opłatanie gracza); domyślnie z boku areny
    const rig=b.encounter.rig,mid=rig&&b.g.visible?rig.joint(9).clone():view.o.clone().addScaledVector(view.out,1100);
    const top=process.env.FILM_VIEW==='top';
    const c=top?G.H.pos.clone().addScaledVector(view.out,900).add(new G.THREE.Vector3(0,5200,0)):mid.clone().addScaledVector(view.side,-3400).add(new G.THREE.Vector3(0,900,0));
    const at=top?G.H.pos.clone().addScaledVector(view.out,-300):mid;
    return {cam:Math.round(G.camera.position.distanceTo(G.H.pos)),near:Math.round(Math.min(...Array.from({length:20},(_,i)=>b.encounter.rig?b.encounter.rig.joint(i).distanceTo(G.camera.position):1e9))),st:b.state,ph:b.encounter.phase,hp:b.hp,a:snap(),s:sideSnap(c,at,.86,top?48:34)};
   },[speed==='1x'?2:1,speed==='1x'?60:120,{env:{FILM_VIEW:process.env.FILM_VIEW}}]);
   if(!r)break;
   save(path.join(out,'g'+String(i).padStart(4,'0')+'.jpg'),r.a);save(path.join(out,'s'+String(i).padStart(4,'0')+'.jpg'),r.s);
   if(i%15===0)console.log(i,r.st,r.ph,r.hp,'kamera-bohater',r.cam,'najbliższy staw',r.near);
  }
  console.log('pageerrors',g.errors.length);
 }finally{await g.close()}
})();
