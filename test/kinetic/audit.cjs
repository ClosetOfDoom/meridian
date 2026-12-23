'use strict';
/* KINETIC: arkusze klatek lokomocji bohatera (kamera gry, bok, przód; tempo 1x i 0.25x).
   node test/kinetic/audit.cjs URL KATALOG_WYJŚCIA [scenariusz,scenariusz...]
   Każdy arkusz: 3 rzędy (gra / bok / przód) x 8 kolumn. 1x: odstęp 1/8 s, 0.25x: odstęp 1/32 s (gęściej w tym samym ruchu). */
const L=require('./lib.cjs'),fs=require('node:fs'),path=require('node:path');
const out=process.argv[3];if(!out)throw Error('Podaj katalog wyjścia');fs.mkdirSync(out,{recursive:true});
const only=process.argv[4]?process.argv[4].split(','):null;
const W=240,Hh=200;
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
 brake:{fly:true,pre:2,keys:{KeyW:1,ShiftLeft:1},at:{0:{KeyW:0,ShiftLeft:0}},span:1.6},
};
(async()=>{
 const g=await L.open(process.argv[2],{w:W,h:Hh});
 try{
  await g.p.evaluate(()=>{
   const {THREE:T,H,S,camera:c}=G;
   K.slopeDir=()=>{const b=K.planet('PIASKOWA'),h=d=>F.tH(b,d,true),e=4/b.R,d=new T.Vector3();let best=null,gm=0,up=null;
    for(let i=0;i<3000;i++){d.set(Math.sin(i*1.7)*Math.cos(i*.31),Math.cos(i*1.3),Math.sin(i*.77)).normalize();
     const t=new T.Vector3(0,1,0).projectOnPlane(d).normalize(),s=new T.Vector3().crossVectors(d,t);
     const gx=(h(d.clone().addScaledVector(t,e).normalize())-h(d.clone().addScaledVector(t,-e).normalize()))/(2*e),gy=(h(d.clone().addScaledVector(s,e).normalize())-h(d.clone().addScaledVector(s,-e).normalize()))/(2*e);
     const m=Math.hypot(gx,gy);if(m>gm&&m<.6){gm=m;best=d.clone();up=t.clone().multiplyScalar(gx).addScaledVector(s,gy).normalize()}}
    return {d:best.toArray(),up:up.toArray(),g:gm}};
   const fov=c.fov;
   K.shot=view=>{
    const m=G.heroModel;m.updateWorldMatrix(true,true);
    // kierunek kadru zamrożony na początku nagrania (K.frame), żeby skręty były widoczne
    const up=G.up.clone();if(!K.frame)K.frame=new T.Vector3(0,0,1).transformDirection(m.matrixWorld);
    const fw=K.frame.clone().projectOnPlane(up).normalize(),rt=new T.Vector3().crossVectors(up,fw);
    const air=!F.landed,tgt=H.pos.clone().addScaledVector(up,air?0:3.6);
    const save=[c.position.clone(),c.quaternion.clone(),c.fov];
    if(view==='side'){c.fov=40;c.position.copy(tgt).addScaledVector(rt,air?22:16).addScaledVector(up,1);c.up.copy(up);c.lookAt(tgt)}
    else if(view==='front'){c.fov=40;c.position.copy(tgt).addScaledVector(fw,air?22:16).addScaledVector(up,air?4:2);c.up.copy(up);c.lookAt(tgt)}
    else c.fov=save[2]/2; // kamera gry, zoom 2x (ta sama pozycja i kierunek)
    // widoki boczny/przedni: "studio" = bez grup (ludzie, zwierzęta, statki, trawa strefy), teren planety i bohater zostają
    const hid=[];if(view!=='game'){const keep=new Set([G.heroRoot,F.landed?.grp]);for(const o of G.scene.children)if(o.visible&&o.isGroup&&!keep.has(o)){o.visible=false;hid.push(o)}}
    c.updateProjectionMatrix();c.updateMatrixWorld(true);F.sky?.();G.composer.render();for(const o of hid)o.visible=true;
    const d=G.renderer.domElement.toDataURL('image/jpeg',.82);
    c.position.copy(save[0]);c.quaternion.copy(save[1]);c.fov=save[2];c.updateProjectionMatrix();c.updateMatrixWorld(true);return d};
  });
  for(const [name,sc] of Object.entries(S)){
   if(only&&!only.includes(name))continue;
   for(const tempo of [1,.25]){
    const frames=await g.p.evaluate(([sc,tempo])=>{
     const {THREE:T,H,S,keys}=G;
     K.clearKeys();K.frame=null;
     if(sc.fly){
      F.landed=null;F.dock=null;S.hover=!Object.keys(sc.keys).length;H.pos.set(-18000,26000,-63000);H.q.identity();H.spd=sc.keys.KeyW?130:0;H.boost=0;H.yawV=H.pitchV=0;F.stellar?.reset();
     }else if(sc.slope){const s=K.slopeDir();K.land('PIASKOWA',s.d,s.up)}
     else{const b=K.planet('PIASKOWA');K.land('PIASKOWA',G.sunDir.clone().multiplyScalar(4).add(new T.Vector3(.3,1,.2)).toArray(),[1,0,0])}
     S.aim=!!sc.aim;
     const set=o=>{for(const k in o)keys[k]=!!o[k]};
     set(sc.keys);
     if(sc.fly)keys.KeyW=false; // w locie W pochyla nos; prędkość przelotowa z H.spd
     const hz=60;K.step(Math.round(sc.pre*hz),hz);
     K.each=sc.rot?(dt=>{const n=H.pos.clone().sub(F.landed.ctr).normalize();F.hd.applyAxisAngle(n,sc.rot*dt)}):null;
     const span=(sc.span||1)*tempo,n=8,out=[];let t=0;const at=sc.at||{};const fired=new Set();
     for(let i=0;i<n;i++){
      const tt=i*span/(n-1);
      while(t<tt-1e-6){for(const k in at)if(!fired.has(k)&&t>=+k){fired.add(k);set(at[k])}if(sc.fly&&sc.keys.ShiftLeft&&!fired.size)keys.ShiftLeft=true;K.step(1,hz);t+=1/hz}
      for(const k in at)if(!fired.has(k)&&t>=+k){fired.add(k);set(at[k])}
      const lab=(t).toFixed(2)+'s v'+(F.landed?(F.stepInfo?.v||0).toFixed(0):H.spd.toFixed(0));
      out.push({src:K.shot('game'),t:lab},{src:K.shot('side'),t:''},{src:K.shot('front'),t:''});
     }
     K.clearKeys();K.each=null;
     // rzędy: gra / bok / przód
     const rows=[[],[],[]];out.forEach((f,i)=>rows[i%3].push(f));return rows.flat();
    },[sc,tempo]);
    const img=await L.sheet(g.p,frames,8,name+' '+tempo+'x  (rzedy: kamera gry / bok / przod)');
    const file=path.join(out,name+'-'+(tempo===1?'1x':'025x')+'.jpg');L.save(file,img);console.log(file);
   }
  }
  if(g.errors.length)throw Error(g.errors.join('\n'));
 }finally{await g.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
