'use strict';
/* KINETIC: peleryna (motion/kinetic-cape.js) przy 30/60/120 Hz.
   node test/kinetic/cape.cjs URL
   Mierzone przesunięcie dolnego środkowego węzła łańcucha w przestrzeni wiązania (m modelu; +z = przód, +x = lewa bohatera, +y = góra):
   - bez wnikania: żaden węzeł nie wchodzi przed pozycję spoczynkową (plecy) o więcej niż 2,5 cm ani w nogi (odcinki ud/łydek, margines 8 cm)
   - bieg: peleryna odlatuje do tyłu względem postoju; hamowanie: w ciągu 0,6 s dół wychyla się do przodu o > 15 cm względem biegu
   - skręt ustalony (łuk 2 rad/s, średnia z 1,6 s po 0,4 s wejścia; peleryna kołysze się na boki w rytmie biegu): dół peleryny wynoszony na zewnątrz łuku: w lewo na prawo (-x), w prawo na lewo (+x)
   - skok: przy wybiciu dół zostaje w tyle (y spada względem stania), w opadaniu unosi się
   - lot z boostem: peleryna w świecie leży wzdłuż smugi, za bohaterem (kierunek zawieszenie->dół środkowego łańcucha
     tworzy z kierunkiem przeciwnym do lotu kąt < 35°; w przestrzeni wiązania zależy to od pozy Zenith, więc mierzymy w świecie), bez NaN;
     woda: tłumiona (prędkość węzła mała)
   - niezależność od Hz: przesunięcie w biegu ustalonym różni się < 6 cm (ok. 3°) między 30/60/120 Hz */
const L=require('./lib.cjs'),assert=require('node:assert/strict');
(async()=>{
 const g=await L.open(process.argv[2]);await g.p.evaluate(()=>K.golyGrunt('PIASKOWA'));const out=[];
 try{
  await g.p.evaluate(()=>{
   const {THREE:T}=G;
   K.chain=()=>{const c=window.__CAPE;if(!c)throw Error('brak __CAPE');return c};
   K.site=()=>{const d=G.sunDir.clone().multiplyScalar(4).add(new T.Vector3(.3,1,.2)).normalize();return K.land('PIASKOWA',d.toArray(),[0,0,1])};
   // dolny środkowy węzeł (łańcuch 1, węzeł 5) i średnia z 3 łańcuchów
   K.bot=()=>{const o=K.chain().offsets;return {x:(o[0][5].x+o[1][5].x+o[2][5].x)/3,y:o[1][5].y,z:o[1][5].z}};
   // wychylenie rąbka względem zawieszenia wzdłuż przodu bohatera w ŚWIECIE (m): klip hamowania odchyla plecy, więc w układzie pleców pion wygląda jak "do tyłu"
   K.hem=()=>{const P=K.chain().nodes[1],n=G.H.pos.clone().sub(F.landed.ctr).normalize(),h=F.hd.clone().projectOnPlane(n).normalize();return P[5].clone().sub(P[0]).dot(h)/K.chain().matrix.getMaxScaleOnAxis()};
   K.pen={back:0,leg:0};
   const legB=['Left','Right'].map(s=>['UpLeg','Leg','Foot'].map(k=>K.B[s+k]));
   K.check=()=>{const c=K.chain(),M=c.matrix,Mi=M.clone().invert(),R=c.rest,P=c.nodes;
    const legs=legB.map(L=>L.map(b=>b.getWorldPosition(new T.Vector3()).applyMatrix4(Mi)));
    for(let ci=0;ci<3;ci++)for(let k=1;k<6;k++){const p=P[ci][k].clone().applyMatrix4(Mi);
     K.pen.back=Math.max(K.pen.back,p.z-R[ci][k].z);
     for(const L of legs)for(let s=0;s<2;s++){const a=L[s],b=L[s+1];if(p.y<Math.min(a.y,b.y)||p.y>Math.max(a.y,b.y))continue;
      const f=(p.y-a.y)/((b.y-a.y)||1e-6),lx=a.x+(b.x-a.x)*f,lz=a.z+(b.z-a.z)*f;
      if(Math.abs(p.x-lx)<.1)K.pen.leg=Math.max(K.pen.leg,p.z-(lz-.08))}}};
   K.run=(n,hz,f)=>{let m={x:0,y:0,z:0};for(let i=0;i<n;i++){K.step(1,hz);K.check();if(f)f(i);const b=K.bot();m.x+=b.x/n;m.y+=b.y/n;m.z+=b.z/n}return m};
  });
  for(const hz of [30,60,120]){
   const r=await g.p.evaluate(hz=>{
    const {THREE:T,H,S,keys}=G,o={hz},r3=v=>+v.toFixed(3),R=m=>({x:r3(m.x),y:r3(m.y),z:r3(m.z)});
    const b=K.site();K.pen={back:0,leg:0};
    o.idle=R(K.run(hz*1.5,hz));
    keys.KeyW=true;K.step(hz,hz);let hr=0;o.run=R(K.run(hz*2.4,hz,()=>{hr+=K.hem()/(hz*2.4)}));o.runHem=r3(hr);
    keys.KeyW=false;let bz=-9;o.brake=R(K.run(Math.round(hz*.6),hz,()=>{bz=Math.max(bz,K.hem())}));o.brakeMax=r3(bz);K.step(hz,hz);
    const turn=dir=>{keys.KeyW=true;K.step(hz,hz);K.run(Math.round(hz*.4),hz,()=>{const n=H.pos.clone().sub(b.ctr).normalize();F.hd.applyAxisAngle(n,dir*2/hz)});const m=K.run(Math.round(hz*1.6),hz,()=>{const n=H.pos.clone().sub(b.ctr).normalize();F.hd.applyAxisAngle(n,dir*2/hz)});keys.KeyW=false;K.step(hz,hz);return R(m)};
    o.turnL=turn(1);o.turnR=turn(-1);
    // skok z miejsca: wybicie (pierwsze 0,15 s) i opadanie (F.jv<0)
    K.site();K.step(hz,hz);keys.Space=true;K.step(1,hz);keys.Space=false;
    let up=0,un=0,dn=0,dc=0;for(let i=0;i<hz*1.5;i++){K.step(1,hz);K.check();const y=K.bot().y;if(i<hz*.15){up+=y;un++}else if(F.ja>.3&&F.jv<0){dn+=y;dc++}}
    o.jumpUp=r3(up/Math.max(1,un));o.jumpDown=dc?r3(dn/dc):null;o.jumpAir=dc;
    o.pen={back:r3(K.pen.back),leg:r3(K.pen.leg)};
    // lot z boostem
    K.clearKeys();F.landed=null;F.dock=null;S.hover=false;H.pos.set(-18000,26000,-63000);H.q.identity();H.spd=130;H.boost=0;H.yawV=H.pitchV=0;F.stellar?.reset();
    keys.ShiftLeft=true;K.step(hz*2,hz);o.boostSpd=+H.spd.toFixed(0);o.boost=R(K.run(hz*.5,hz));{const n=__CAPE.nodes[1],d=n[5].clone().sub(n[0]).normalize(),back=new T.Vector3(0,0,-1).applyQuaternion(H.q);o.boostBack=+(Math.acos(Math.min(1,d.dot(back)))*180/Math.PI).toFixed(1)}keys.ShiftLeft=false;
    o.nan=[o.boost.x,o.boost.y,o.boost.z].some(v=>!Number.isFinite(v));
    K.clearKeys();return o},hz);
   // woda: osobny pomiar tłumienia (ten sam impuls bohatera, water true/false)
   r.water=await g.p.evaluate(hz=>{
    const {THREE:T,H}=G;const c=__CAPE,b=K.site();K.step(hz,hz);const up=H.pos.clone().sub(b.ctr).normalize();
    const meas=water=>{c.reset();c.update(1/hz,{up,water});const p0=G.heroModel.position.clone();
     // szarpnięcie modelem o 0,1 j. w bok i z powrotem, potem średnia prędkość dolnego węzła przez 0,5 s
     G.heroModel.position.x+=0.1*4.6;G.heroModel.updateMatrixWorld(true);c.update(1/hz,{up,water});G.heroModel.position.copy(p0);G.heroModel.updateMatrixWorld(true);
     let s=0,prev=K.bot();for(let i=0;i<hz/2;i++){c.update(1/hz,{up,water});const q=K.bot();s+=Math.hypot(q.x-prev.x,q.y-prev.y,q.z-prev.z);prev=q}return s/.5};
    return {air:+meas(false).toFixed(3),water:+meas(true).toFixed(3)}},hz);
   out.push(r);console.log(JSON.stringify(r));
  }
  for(const o of out){
   const s=JSON.stringify(o);
   assert(o.pen.back<.025,'peleryna wchodzi w plecy '+s);
   assert(o.pen.leg<.01,'peleryna wchodzi w nogi '+s);
   assert(o.run.z<o.idle.z-.05,'bieg: peleryna nie odlatuje do tyłu '+s);
   assert(o.brakeMax>o.runHem+.15,'hamowanie: dół nie idzie do przodu '+s);
   assert(o.turnL.x<o.run.x-.05&&o.turnR.x>o.run.x+.05,'skręt: dół peleryny nie idzie na zewnątrz łuku '+s);
   assert(o.jumpAir>0&&o.jumpDown>o.jumpUp+.02,'skok: brak reakcji pionowej '+s);
   assert(!o.nan&&o.boostSpd>400&&o.boostBack<35,'lot: peleryna nie odlatuje do tyłu '+s);
   assert(o.water.water<o.water.air*.6,'woda: brak tłumienia '+s);
  }
  const zs=out.map(o=>o.run.z);assert(Math.max(...zs)-Math.min(...zs)<.06,'zależność od Hz (bieg) '+zs); // 6 cm na 1,17 m peleryny = ok. 3°
  assert(!g.errors.length,'błędy strony '+g.errors.join('|'));
  console.log('PASS cape '+out.length);
 }finally{await g.close()}
})().catch(e=>{console.error(e);process.exit(1)});
