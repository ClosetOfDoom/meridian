'use strict';
/* Wspólne dla testu stanów lotu, arkusza póz i nagrań: przepisy na każdy stan z tablic wejścia (klawisze i mysz jak u gracza).
   Wejście jest zapisane z góry na osi czasu (bez sprzężenia z grą), więc ten sam przepis daje porównywalny tor przy każdym Hz i w każdej wersji.
   ev: [t,'+KeyW'] wciśnięcie, [t,'-KeyW'] puszczenie, [t0,t1,yaw,pitch] ruch myszy w rad/s (yaw + w lewo, pitch + w górę).
   od: 'ziemia' | 'zawis' | 'przelot'; alt: wysokość nad gruntem; okno: [t0,t1], w którym stan ma się pokazać; kadr: chwila do arkusza. */
const PRZEPISY={
 zawis:{od:'zawis',alt:900,ev:[],s:2.4,okno:[.6,2.4],kadr:2},
 ruszenie:{od:'zawis',alt:900,ev:[[.4,'+Space'],[.46,'-Space'],[.4,'+KeyW']],s:1.6,okno:[.45,1.2],kadr:.78},
 przelot:{od:'przelot',alt:900,ev:[[0,'+KeyW']],s:3.6,okno:[.5,2.4],kadr:1.8},
 rozpedzanie:{od:'przelot',alt:900,ev:[[0,'+KeyW'],[1.5,'+ShiftLeft']],s:2.6,okno:[1.55,2.6],kadr:1.95},
 dopalacz:{od:'przelot',alt:900,ev:[[0,'+KeyW'],[.5,'+ShiftLeft']],s:4.5,okno:[1.6,4.5],kadr:4.2},
 hamowanie:{od:'przelot',alt:900,ev:[[0,'+KeyW'],[.3,'+ShiftLeft'],[2,'-ShiftLeft'],[2,'-KeyW'],[2,'+KeyS']],s:3.4,okno:[2.05,3],kadr:2.4},
 'przechyl-l':{od:'przelot',alt:900,ev:[[0,'+KeyW'],[1,'+KeyA'],[1,3,1.1,0]],s:3,okno:[1.3,3],kadr:2.2},
 'przechyl-p':{od:'przelot',alt:900,ev:[[0,'+KeyW'],[1,'+KeyD'],[1,3,-1.1,0]],s:3,okno:[1.3,3],kadr:2.2},
 wznoszenie:{od:'przelot',alt:900,ev:[[0,'+KeyW'],[.6,1.4,0,1.35]],s:3,okno:[1.2,3],kadr:2.4},
 nurkowanie:{od:'przelot',alt:1500,ev:[[0,'+KeyW'],[.6,1.4,0,-1]],s:3.2,okno:[1.2,3.2],kadr:2.4},
 nawrot:{od:'przelot',alt:900,ev:[[0,'+KeyW'],[1.5,2.1,5,0]],s:2.8,okno:[1.6,2.3],kadr:1.95},
 niski:{od:'przelot',alt:200,ev:[[0,'+KeyW'],[.6,1.4,0,1]],s:3,okno:[1,3],kadr:2.4},
 podejscie:{od:'zawis',alt:200,ev:[],s:4,okno:[.4,2.4],kadr:2.05},
 start:{od:'ziemia',ev:[[.3,'+KeyE'],[.36,'-KeyE'],[.7,'+KeyW']],s:2.2,okno:[.5,1.6],kadr:1.25}};
/* te same środki, ujęcia efektów powietrza (motion/flight-air.js) */
const EFEKTY={
 para:{od:'przelot',alt:620,ev:[[0,'+KeyW'],[.2,'+ShiftLeft'],[.7,2.4,1.7,.12]],s:2.4,kadr:1.45},
 stozek:{od:'przelot',alt:260,ev:[[0,'+KeyW'],[.2,'+ShiftLeft'],[0,.4,0,.8]],s:2,kadr:1.12},
 wejscie:{od:'przelot',alt:4200,ev:[[0,'+KeyW'],[.1,.8,0,-.8],[.5,'+ShiftLeft']],s:3.6,kadr:3.3}};
/* funkcja wstrzykiwana do strony (po test/chronicle/gracz.cjs: B, G, F) */
const STRONA=()=>{const {H,S,THREE:T}=G,V=(...a)=>new T.Vector3(...a),L=window.L={};
 L.clear=()=>{for(const k of Object.keys(G.keys))G.keys[k]=false;S.aim=S.lmb=S.lmbDown=S.lmbUp=false};
 L.dry=(b,d)=>{if(b.sea!==undefined)for(let i=0;i<4000&&F.tH(b,d,true)<b.sea+.004;i++)d.set(Math.sin(i*1.7)*Math.cos(i*.31),Math.cos(i*1.3),Math.sin(i*.77)).normalize();return d};
 L.alt=()=>{const b=F.near;if(!b)return 1e9;const u=H.pos.clone().sub(b.ctr),r=u.length();return r-F.heightAt(b,u.divideScalar(r))};
 /* ustawienie startowe (jedyne ułatwienie): na ziemi albo w powietrzu nad planetą, twarzą po stycznej */
 L.ground=(n,d,face,hz=60)=>{L.clear();const b=F.planets.find(b=>b.n===n);L.dry(b,d.normalize());F.dock=F.depart=null;F.lift=F.windup=F.megaT=0;F.megaFly=false;F.hover.reset();F.stellar.reset();F.sling?.reset?.();F.aureola.reset();
  F.landed=b;F.gy=undefined;F.lb=1;S.hover=false;G.ring.visible=false;H.boost=H.spd=0;H.gv.setScalar(0);H.pos.copy(b.ctr).addScaledVector(d,b.R*(1+F.tH(b,d,true))+1.1);F.ja=F.jv=0;F.jcOn=false;F.swim=0;
  (F.hd=F.hd||V()).copy(face).projectOnPlane(d).normalize();for(let i=0;i<hz;i++){H.inv=1e9;__M.update(1/hz)}};
 L.air=(n,d,face,alt,hover,hz=60)=>{L.clear();const b=F.planets.find(b=>b.n===n);L.dry(b,d.normalize());F.landed=F.dock=F.depart=null;F.lift=F.windup=F.megaT=0;F.megaFly=false;F.hover.reset();F.stellar.reset();F.sling?.reset?.();F.aureola.reset();
  const f=face.clone().projectOnPlane(d).normalize();H.pos.copy(b.ctr).addScaledVector(d,F.heightAt(b,d)+alt);H.q.setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(d,f),d,f));
  H.gv.setScalar(0);H.yawV=H.pitchV=H.bank=H.strV=0;H.boost=0;H.spd=hover?0:130;S.hover=!!hover;G.ring.visible=true;__MS.flight.reset();for(let i=0;i<hz*.5;i++){H.inv=1e9;__M.update(1/hz)}};
 L.vac=(hover,hz=60)=>{L.clear();F.landed=F.dock=F.depart=null;F.lift=F.windup=F.megaT=0;F.megaFly=false;F.hover.reset();F.stellar.reset();F.aureola.reset();H.pos.set(-18000,150000,-63000);H.q.identity();H.gv.setScalar(0);H.yawV=H.pitchV=H.bank=H.strV=0;H.boost=0;H.spd=hover?0:130;S.hover=!!hover;G.ring.visible=true;__MS.flight.reset();for(let i=0;i<hz*.5;i++){H.inv=1e9;__M.update(1/hz)}};
 L.setup=(r,n,hz=60,vac=false)=>{const d=V(.2,1,.1),f=V(1,0,0);if(vac)L.vac(r.od==='zawis',hz);else if(r.od==='ziemia')L.ground(n,d,f,hz);else L.air(n,d,f,r.alt,r.od==='zawis',hz)};
 L.play=(ev,sec,hz,cb)=>{const dt=1/hz,ks=ev.filter(e=>typeof e[1]==='string').sort((a,b)=>a[0]-b[0]),ms=ev.filter(e=>typeof e[1]==='number');let k=0;
  for(let i=0;i<Math.round(sec*hz);i++){const t=i*dt;H.inv=1e9;S.hp=100;while(k<ks.length&&ks[k][0]<=t+1e-6){const c=ks[k++][1];(c[0]==='+'?B.down:B.up)(c.slice(1))}
   let y=0,p=0;for(const m of ms)if(t>=m[0]-1e-6&&t<m[1]-1e-6){y+=m[2];p+=m[3]}if(y||p)B.mouse(-y*dt/.0021,-p*dt/.0021);
   __M.update(dt);if(cb?.(t+dt,i))break}
  L.clear()}};
module.exports={PRZEPISY,EFEKTY,STRONA};
