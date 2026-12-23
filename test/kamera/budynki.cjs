'use strict';
/* Kamera a budynki osad: (1) kamera nigdy w ścianie budynku (walce b.col, r>=6: budynki; pnie FORGE2 r<=4.6 obsługuje zanikanie), (2) geometria budynków (house/villa/roof/tower)
   nigdy nie zasłania piersi bohatera – promień kamera↔pierś w obie strony, bo dachy są jednostronne.
   Odtwarza QA 24-water (marsz W przez VELIN kończył się kamerą w dachu chaty) oraz cofanie i obroty przy chatach w trzech osadach.
   node test/kamera/budynki.cjs http://127.0.0.1:4173/ */
const {open}=require('../flota/lib.cjs');
(async()=>{
 const {p,errors,close}=await open(process.argv[2]);let fail=0;
 const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
 try{
  for(const world of ['VELIN','NEMEA','SARGA']){
   const r=await p.evaluate(world=>{
    const {H,S,keys,camera}=G;const i=F.life.worlds.findIndex(w=>w.n===world);if(i<0)return {err:'brak '+world};
    F.life.travel(i,0);step(225,30);F.life.hour(12);step(10,60);S.hp=100;H.inv=1e9;
    const b=F.landed;if(!b)return {err:'nie wylądował'};
    const inside=()=>{const col=b.col||[],c=camera.position,n=c.clone().sub(b.ctr).normalize();let worst=0;
     for(let k=0;k<col.length;k+=5){const r=col[k+3],h=col[k+4];if(r<6)continue;const dx=c.x-col[k],dy=c.y-col[k+1],dz=c.z-col[k+2],dn=dx*n.x+dy*n.y+dz*n.z;if(dn<0||dn>h)continue;
      const l=Math.hypot(dx-n.x*dn,dy-n.y*dn,dz-n.z*dn);if(l<r)worst=Math.max(worst,r-l)}return worst};
    const T=G.THREE,ms=[];F.life.zone.root.traverse(o=>{if(o.isMesh&&/^(house|villa\d|roof\d|tower)$/.test(o.name)&&(!o.isInstancedMesh||o.count>0))ms.push(o)});
    const rc=new T.Raycaster(),chest=new T.Vector3(),dir=new T.Vector3();
    const occluded=()=>{G.scene.updateMatrixWorld(true);const n=H.pos.clone().sub(b.ctr).normalize();chest.copy(H.pos).addScaledVector(n,3*G.heroRoot.scale.x/(G.hscale||1));
     dir.subVectors(camera.position,chest);const L=dir.length();dir.normalize();rc.set(chest,dir);rc.far=L;if(rc.intersectObjects(ms,false).length)return true;
     rc.set(camera.position,dir.clone().negate());rc.far=L;return rc.intersectObjects(ms,false).length>0};
    let frames=0,bad=0,depth=0,off=0,jump=0,occ=0;const prev=camera.position.clone(),hp=G.THREE?new G.THREE.Vector3():H.pos.clone();
    __M.update(1/60);prev.copy(camera.position);
    const tick=n=>{for(let f=0;f<n;f++){__M.update(1/60);frames++;const w=inside();if(w>0){bad++;depth=Math.max(depth,w)}if(occluded())occ++;
     camera.updateMatrixWorld();hp.copy(H.pos).project(camera);if(hp.z>1||Math.abs(hp.x)>.95||Math.abs(hp.y)>.95)off++;jump=Math.max(jump,camera.position.distanceTo(prev));prev.copy(camera.position)}};
    const big=(b.col||[]).filter((v,k)=>k%5===3&&v>=6).length;
    keys.KeyW=true;tick(480);keys.KeyW=false;                    // jak QA 24: 8 s marszu
    keys.KeyS=true;tick(360);keys.KeyS=false;                    // cofanie w stronę zabudowy
    for(let s=0;s<4;s++){keys.KeyA=true;tick(40);keys.KeyA=false;keys.KeyS=true;tick(150);keys.KeyS=false}
    const hd=H.pos.distanceTo(camera.position);
    return {frames,bad,occ,meshes:ms.length,off,jump:+jump.toFixed(2),depth:+depth.toFixed(2),big,hd:+hd.toFixed(1),landed:F.landed?.n}
   },world);
   console.log(world,JSON.stringify(r));
   if(r.err){ok(false,world+': '+r.err);continue}
   ok(r.big>0,world+': osada ma bryły budynków ('+r.big+')');
   ok(r.landed===world,world+': bohater nadal na planecie');
   ok(r.bad===0,world+': kamera poza ścianami budynków we wszystkich '+r.frames+' klatkach (w środku: '+r.bad+', maks. głębokość '+r.depth+')');
   ok(r.meshes>0&&r.occ===0,world+': budynki ('+r.meshes+' siatek) nie zasłaniają bohatera w żadnej klatce (zasłonięty: '+r.occ+')');
   ok(r.off===0,world+': bohater w kadrze we wszystkich klatkach (poza: '+r.off+', największy skok kamery '+r.jump+' j./klatkę)');
   ok(r.hd>4,world+': kamera nie wchodzi w bohatera ('+r.hd+')');
  }
  ok(errors.length===0,'bez błędów strony ('+errors.length+')');
 }catch(e){console.error(e);fail++}
 await close();console.log(fail?'FAIL '+fail:'PASS');process.exit(fail?1:0);
})();
