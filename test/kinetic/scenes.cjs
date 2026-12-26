'use strict';
/* KINETIC: wspólne scenariusze ruchu bohatera dla audit.cjs (arkusze klatek) i transitions.cjs (ciągłość pozy). */
// setup: przygotowanie stanu; drive: klawisze w chwili t (s) od początku nagrania; pre: sekundy przed nagraniem
const S={
 walk:{pre:1.2,keys:{KeyW:1,ControlLeft:1}},
 run:{pre:1.2,keys:{KeyW:1}},
 sprint:{pre:1.4,keys:{KeyW:1,ShiftLeft:1}},
 turn90:{pre:1,keys:{KeyW:1},at:{0:{KeyW:0,KeyD:1}}},
 turn180:{pre:1,keys:{KeyW:1},at:{0:{KeyW:0,KeyS:1}}},
 stop:{pre:1.2,keys:{KeyW:1},at:{0:{KeyW:0}}},
 strafe:{pre:1,keys:{KeyD:1}},
 jump:{pre:1,keys:{KeyW:1},at:{0:{Space:1},.05:{Space:0}},span:1.6},
 slope:{pre:1,keys:{KeyW:1},slope:true},
 aimrun:{pre:1,keys:{KeyW:1,KeyA:1},aim:true},
 aimside:{pre:1,keys:{KeyD:1},aim:true},
 aimback:{pre:1,keys:{KeyS:1},aim:true},
 aimflip:{pre:1,keys:{KeyD:1,KeyW:1},aim:true,at:{0:{KeyW:0,KeyS:1}}},
 idle:{pre:1,keys:{},span:2},
 idleturn:{pre:1,keys:{},span:1.6,rot:3.2},
 aimturn:{pre:1,keys:{},span:1.2,rot:2.5,aim:true},
 hover:{fly:true,pre:1.5,keys:{},span:2},
 cruise:{fly:true,pre:2,keys:{KeyW:1}},
 boost:{fly:true,pre:2,keys:{KeyW:1,ShiftLeft:1}},
 bankL:{fly:true,pre:1.2,keys:{KeyW:1,KeyA:1}},
 bankR:{fly:true,pre:1.2,keys:{KeyW:1,KeyD:1}},
 // SPRINT2/MOTION2: przejścia (pola: do = wywołania w chwili t, wykonywane w stronie; site 'shore' = brzeg planety z morzem)
 idlewalk:{/* połowa prędkości chodu (8,5 j/s) */pre:1,keys:{},at:{0:{KeyW:1,ControlLeft:1}}},
 idlerun:{pre:1,keys:{},at:{0:{KeyW:1}}},
 runsprint:{pre:1,keys:{KeyW:1},at:{0:{ShiftLeft:1}}},
 sprintstop:{pre:1.4,keys:{KeyW:1,ShiftLeft:1},at:{0:{KeyW:0,ShiftLeft:0}}},
 sprint180:{pre:1.4,keys:{KeyW:1,ShiftLeft:1},at:{0:{KeyW:0,KeyS:1}}},
 combatstrafe:{pre:1,keys:{KeyA:1},aim:true,at:{0:{KeyA:0,KeyD:1}}},
 takeoff:{pre:1,keys:{},do:{0:"dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'}))"},span:1.4},
 landsoft:{drop:[14,70],keys:{},span:1.6},
 landhard:{drop:[60,260],keys:{},span:1.6},
 landrun:{drop:[14,70],keys:{KeyW:1},span:1.6},
 waterexit:{shore:true,keys:{KeyW:1},span:2},
 weapon:{pre:1,keys:{},do:{0:"dispatchEvent(new KeyboardEvent('keydown',{code:'Digit2'}))",.6:"dispatchEvent(new KeyboardEvent('keydown',{code:'Digit1'}))"},span:1.4},
 slashrun:{pre:1,keys:{KeyW:1},do:{0:'F.duel.down();F.duel.up()'},span:1.4},
 slashcancel:{pre:1,keys:{KeyW:1},do:{0:'F.duel.down();F.duel.up()',.2:"dispatchEvent(new KeyboardEvent('keydown',{code:'Digit2'}))"},span:1.2},
 // Solar Step (X): zryw kierunkowy na ziemi i unik z beczką w locie
 dashside:{pre:1,keys:{KeyD:1},do:{0:"F.style.reset();dispatchEvent(new KeyboardEvent('keydown',{code:'KeyX'}))"},span:.8},
 dashback:{pre:1,keys:{},do:{0:"F.style.reset();dispatchEvent(new KeyboardEvent('keydown',{code:'KeyX'}))"},span:.8},
 airdodge:{fly:true,pre:1.5,keys:{KeyW:1,KeyA:1},do:{0:"F.style.reset();dispatchEvent(new KeyboardEvent('keydown',{code:'KeyX'}))"},span:.8},
 // przejścia walki i broni: cios w odwrocie, z biegu bokiem, unik z ciosu, walka w biegu, zmiana broni w biegu, lądowanie w sprint, lot -> walka, zawis -> tarcza
 retreatslash:{pre:1,keys:{KeyS:1},do:{0:'F.duel.down();F.duel.up()'},span:1.2},
 lateralslash:{pre:1,keys:{KeyD:1},do:{0:'F.duel.down();F.duel.up()'},span:1.2},
 slashdodge:{pre:1,keys:{},do:{0:'F.duel.down();F.duel.up()',.2:"F.style.reset();G.keys.KeyA=true;dispatchEvent(new KeyboardEvent('keydown',{code:'KeyX'}))"},at:{.6:{KeyA:0}},span:1.4},
 fightrun:{pre:1,keys:{KeyW:1},do:{0:'F.duel.down();F.duel.up()',.42:'F.duel.down();F.duel.up()',.9:'F.duel.down();F.duel.up()'},span:2.2},
 swaprun:{pre:1,keys:{KeyW:1},do:{0:"dispatchEvent(new KeyboardEvent('keydown',{code:'Digit2'}))",.5:"dispatchEvent(new KeyboardEvent('keydown',{code:'Digit3'}))",1:"dispatchEvent(new KeyboardEvent('keydown',{code:'Digit1'}))"},span:1.6},
 landsprint:{drop:[14,70],keys:{KeyW:1,ShiftLeft:1},span:1.6},
 flyslash:{fly:true,pre:1.5,keys:{KeyW:1},do:{0:'F.duel.down();F.duel.up()'},span:1.4},
 hovershield:{fly:true,pre:1.5,keys:{},do:{0:"dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF'}));G.keys.KeyF=true",1:"dispatchEvent(new KeyboardEvent('keyup',{code:'KeyF'}));G.keys.KeyF=false"},span:1.7},
 brake:{fly:true,pre:2,keys:{KeyW:1,ShiftLeft:1},at:{0:{KeyW:0,ShiftLeft:0}},span:1.6},
};
exports.S=S;
exports.install=p=>p.evaluate(()=>{
   const {THREE:T,H,S,keys}=G;
   K.slopeDir=()=>{const b=K.planet('PIASKOWA'),h=d=>F.tH(b,d,true),e=4/b.R,d=new T.Vector3();let best=null,gm=0,up=null;
    for(let i=0;i<3000;i++){d.set(Math.sin(i*1.7)*Math.cos(i*.31),Math.cos(i*1.3),Math.sin(i*.77)).normalize();
     const t=new T.Vector3(0,1,0).projectOnPlane(d).normalize(),s=new T.Vector3().crossVectors(d,t);
     const gx=(h(d.clone().addScaledVector(t,e).normalize())-h(d.clone().addScaledVector(t,-e).normalize()))/(2*e),gy=(h(d.clone().addScaledVector(s,e).normalize())-h(d.clone().addScaledVector(s,-e).normalize()))/(2*e);
     const m=Math.hypot(gx,gy);if(m>gm&&m<.6){gm=m;best=d.clone();up=t.clone().multiplyScalar(gx).addScaledVector(s,gy).normalize()}}
    return {d:best.toArray(),up:up.toArray(),g:gm}};
   // brzeg: punkt pod wodą (4..12 j.), z którego w kierunku 'up' w odległości <= 200 j. jest suchy ląd
   K.shore=()=>{const b=K.planet('ZIELONA'),dep=d=>(b.sea-F.tH(b,d,true))*b.R,d=new T.Vector3();
    for(let i=0;i<20000;i++){d.set(Math.sin(i*1.7)*Math.cos(i*.31),Math.cos(i*1.3),Math.sin(i*.77)).normalize();const h=dep(d);if(h<4||h>12)continue;
     for(let a=0;a<12;a++){const u=new T.Vector3(0,1,0).projectOnPlane(d).normalize().applyAxisAngle(d,a*Math.PI/6);
      if(dep(d.clone().addScaledVector(u,45/b.R).normalize())<-4&&dep(d.clone().addScaledVector(u,130/b.R).normalize())<-4)return {d:d.toArray(),up:u.toArray()}}}
    throw Error('brak brzegu')};
   const set=o=>{for(const k in o)keys[k]=!!o[k]};
   let sc=null,fired=null,done=null;
   // przygotowanie: stan sprzed nagrania (K.t=0 = początek nagrania)
   K.begin=(s,hz=60)=>{sc=s;fired=new Set();done=new Set();K.t=0;K.each=null;K.clearKeys();
    for(const a of ['settle','windup','lift','megaT','swim','ja','jv'])F[a]=0;F.jcOn=F.megaFly=false;F.depart=null;F.duel?.cancel();S.clip=null;if(F.W.wpn!==0)dispatchEvent(new KeyboardEvent('keydown',{code:'Digit1'}));F.W.cd=F.W.swing=F.W.rec=F.W.guard=0;
    if(sc.fly){
     F.landed=null;F.dock=null;S.hover=!Object.keys(sc.keys).length;H.pos.set(-18000,26000,-63000);H.q.identity();H.spd=sc.keys.KeyW?130:0;H.boost=0;H.yawV=H.pitchV=0;F.stellar?.reset();
    }else if(sc.shore){const s=K.shore();K.land('ZIELONA',s.d,s.up,true);
    }else if(sc.slope){const s=K.slopeDir();K.land('PIASKOWA',s.d,s.up)
    }else{
     const b=K.land('PIASKOWA',G.sunDir.clone().multiplyScalar(4).add(new T.Vector3(.3,1,.2)).toArray(),[1,0,0]);
     if(sc.drop){
      const n=H.pos.clone().sub(b.ctr).normalize(),f=F.hd.clone();F.landed=null;H.pos.addScaledVector(n,sc.drop[0]);H.gv.copy(n).multiplyScalar(-sc.drop[1]);H.spd=0;H.boost=0;
      H.q.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3().crossVectors(n,f),n,f));G.fwd.copy(f);G.up.copy(n);G.right.crossVectors(n,f)}
    }
    S.aim=!!sc.aim;set(sc.keys);
    if(sc.fly)keys.KeyW=false; // w locie W pochyla nos; prędkość przelotowa z H.spd
    K.step(Math.round((sc.pre||0)*hz),hz);
    // wyjście z wody: nagranie zaczyna się tuż przed progiem pływania (3,2 j. głębokości)
    if(sc.shore){const b=F.landed,dep=()=>(b.sea-F.tH(b,H.pos.clone().sub(b.ctr).normalize(),true))*b.R;let i=0;while(F.swim&&dep()>4&&i++<20*hz)K.step(1,hz);if(!F.swim||i>=20*hz)throw Error('brak wyjścia z wody')}
    K.each=sc.rot?(dt=>{const n=H.pos.clone().sub(F.landed.ctr).normalize();F.hd.applyAxisAngle(n,sc.rot*dt)}):null;
   };
   K.fire=()=>{const at=sc.at||{},cmd=sc.do||{};
    for(const k in at)if(!fired.has(k)&&K.t>=+k-1e-6){fired.add(k);set(at[k])}
    for(const k in cmd)if(!done.has(k)&&K.t>=+k-1e-6){done.add(k);(0,eval)(cmd[k])}};
   K.tick=hz=>{K.fire();K.step(1,hz);K.t+=1/hz};
  });
