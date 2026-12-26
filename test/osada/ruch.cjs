'use strict';
/* Ruch postaci z puli (motion/cast.js), pomiar na kościach. node test/osada/ruch.cjs http://127.0.0.1:4173/
   1. stopa podporowa stoi w miejscu przy każdej prędkości chodu i biegu (poślizg liczony w świecie, jako ułamek prędkości postaci)
   2. żadna grupa nie idzie w takt: ta sama prędkość, różne fazy
   3. stojąca postać oddycha i przenosi ciężar, a jej stopy nie jeżdżą; daleka (far) i nieruchoma (quiet) nie liczy warstwy życia
   4. atak: wyraźny zamach przed ciosem, cios w chwili końca zapowiedzi, powrót; wytrącenie przerywa atak
   5. zwierzę: pysk przy ziemi podczas skubania, leżące nisko; obrót w miejscu krokami */
const {open}=require('../flota/lib.cjs');let fail=0;
const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fail++};
(async()=>{
 const s=await open(process.argv[2]),p=s.p;
 try{
  await p.waitForFunction(()=>F.cast?.ready,null,{timeout:120000});
  const R=await p.evaluate(()=>{const T=G.THREE,C=F.cast,root=new T.Group(),KINDS=['npc_nemea','npc_sarga','npc_velin','npc_guard','mob_raider','mob_brute','animal_grazer'],out={slip:{},stand:{},atak:{}};
   const feet=k=>k==='animal_grazer'?['HoofF_L','HoofF_R','HoofH_L','HoofH_R']:['LeftToeBase','RightToeBase'];
   const at=(i,n)=>{i.obj.updateMatrixWorld(true);return new T.Vector3().setFromMatrixPosition(i.obj.getObjectByName(n).matrixWorld)};
   const mk=(k,id=3)=>{const i=C.take(k);i.owner={id,phase:id*1.86,gaze:0,warn:0,cool:0};return i},end=i=>{i.owner=null;C.give(i)};
   // średni poślizg najniższej stopy (fazy podporu) w ułamku prędkości
   for(const k of KINDS){out.slip[k]={};for(const v of k==='animal_grazer'?[3,5,14]:[3,4.6,6,8,20]){const i=mk(k),N=240,dt=1/120;let z=0,sum=0,n=0,old=null;const low={};for(let q=0;q<240;q++){C.drive(i,root,0,0,0,0,1,v,dt);if(q>=120)for(const x of feet(k))low[x]=Math.min(low[x]??9,at(i,x).y)}for(let q=0;q<120+N;q++){z+=v*dt;C.drive(i,root,0,0,z,0,1,v,dt);const f=feet(k).map(x=>at(i,x));if(q>=120&&old){const j=f.reduce((a,b,m)=>f[m].y<f[a].y?m:a,0);if(f[j].y<low[feet(k)[j]]+.09&&old[j].y<low[feet(k)[j]]+.09){sum+=Math.abs(f[j].z-old[j].z)/dt/v;n++}}old=f}out.slip[k][v]=+(sum/n).toFixed(3);end(i)}}
   // fazy grupy
   const g=[0,1,2,3,4,5].map(id=>mk('npc_nemea',id));for(let q=0;q<90;q++)g.forEach(i=>C.drive(i,root,0,0,0,0,1,5,1/30));const ph=g.map(i=>i.ph).sort((a,b)=>a-b);out.gap=+Math.min(...ph.map((x,j)=>(ph[(j+1)%6]-x+1)%1)).toFixed(3);out.ph=ph.map(x=>+x.toFixed(2));g.forEach(end);
   // postój
   const ang=(a,b)=>2*Math.acos(Math.min(1,Math.abs(a.dot(b))));
   const still=(k,extra)=>{const i=mk(k);Object.assign(i.owner,extra);for(let q=0;q<60;q++)C.drive(i,root,0,0,0,0,1,0,1/30);const b=i.obj.getObjectByName(k==='animal_grazer'?'Neck1':'Spine'),q0=b.quaternion.clone(),f0=feet(k).map(x=>at(i,x));let mv=0,fs=0;for(let q=0;q<600;q++){C.drive(i,root,0,0,0,0,1,0,1/30);mv=Math.max(mv,ang(q0,b.quaternion));feet(k).forEach((x,j)=>{const w=at(i,x);fs=Math.max(fs,Math.hypot(w.x-f0[j].x,w.z-f0[j].z))})}end(i);return [+mv.toFixed(3),+fs.toFixed(3)]};
   for(const k of KINDS)out.stand[k]=still(k,{});out.far=still('npc_nemea',{far:true});out.quiet=still('npc_guard',{quiet:true});
   // atak: ręka w górze i z tyłu przed ciosem, z przodu i nisko przy ciosie
   for(const k of ['mob_raider','mob_brute']){const i=mk(k),o=i.owner,hand=()=>{const h=at(i,'RightHand');return [h.y,h.z]};for(let q=0;q<30;q++)C.drive(i,root,0,0,0,0,1,0,1/30);const a=hand();let top=null,w=.74,q=0;for(;w>0;w-=1/60){o.warn=w;C.drive(i,root,0,0,0,0,1,0,1/60);const h=hand();if(!top||h[0]>top[0])top=h}o.warn=0;o.cool=2.1;C.drive(i,root,0,0,0,0,1,0,1/60);const hit=hand();for(q=0;q<90;q++){o.cool-=1/60;C.drive(i,root,0,0,0,0,1,0,1/60)}const rest=hand();
    for(let z=.74;z>.3;z-=1/60){o.warn=z;C.drive(i,root,0,0,0,0,1,0,1/60)}o.warn=0;o.cool=.9;o.stun=.42;for(q=0;q<60;q++){o.stun=Math.max(0,o.stun-1/60);C.drive(i,root,0,0,0,0,1,0,1/60);o.cool=Math.max(0,o.cool-1/60)}const cut=hand();
    out.atak[k]={spoczynek:a,zamach:top,cios:hit,powrot:rest,przerwany:cut};for(const n in out.atak[k])out.atak[k][n]=out.atak[k][n].map(x=>+x.toFixed(2));end(i)}
   // zwierzę
   const i=mk('animal_grazer'),run=(act,n)=>{for(let q=0;q<n;q++)C.drive(i,root,0,0,0,0,1,0,1/30,0,act)};run(null,60);out.head0=+at(i,'Head').y.toFixed(2);out.chest0=+at(i,'Chest').y.toFixed(2);let lo=9;for(let q=0;q<240;q++){run('graze',1);lo=Math.min(lo,at(i,'Head').y)}out.graze=+lo.toFixed(2);run('rest',120);out.lie=+at(i,'Chest').y.toFixed(2);out.lieFeet=feet('animal_grazer').map(n=>+at(i,n).y.toFixed(2));run(null,150);out.up=+at(i,'Chest').y.toFixed(2);end(i);
   const t=mk('npc_velin');let y=0,lift=0;for(let q=0;q<40;q++)C.drive(t,root,0,0,0,0,1,0,1/30);const f0=at(t,'LeftToeBase').y;for(let q=0;q<40;q++){y+=.07;C.drive(t,root,0,0,0,y,1,0,1/30);lift=Math.max(lift,at(t,'LeftToeBase').y-f0)}out.turnLift=+lift.toFixed(2);end(t);
   return out});
  for(const k in R.slip){const v=Object.entries(R.slip[k]),big=k==='animal_grazer'?'14':'20';ok(v.every(([q,x])=>x<(q===big?.45:.2)),'poślizg stopy podporowej '+k+' (ułamek prędkości; chód <0,2, bieg <0,45)',R.slip[k])}
  ok(R.gap>.01,'sześciu idących obok siebie: każdy w innej fazie kroku',{najmniejszaRoznica:R.gap,fazy:R.ph});
  ok(Object.values(R.stand).every(([m,f])=>m>.015&&f<.3),'postój: ciało żyje, stopy stoją [ruch rad, przesunięcie stóp j.]',R.stand);
  ok(R.far[0]<.002&&R.quiet[0]<.002,'daleka i nieruchoma postać bez warstwy życia',{far:R.far,quiet:R.quiet});
  for(const k in R.atak){const a=R.atak[k];ok(a.zamach[0]>a.spoczynek[0]+2&&a.cios[0]<a.zamach[0]-1.5&&a.cios[1]>a.zamach[1]+1&&Math.abs(a.powrot[0]-a.spoczynek[0])<.3&&Math.abs(a.przerwany[0]-a.spoczynek[0])<.4,'atak '+k+': zamach, cios z przodu, powrót, wytrącenie przerywa [wys., przód dłoni]',a)}
  ok(R.graze<R.head0*.66,'skubanie: głowa schodzi do trawy',{stoi:R.head0,skubie:R.graze});
  ok(R.lie<R.chest0*.65&&Math.min(...R.lieFeet)>-.35&&Math.abs(R.up-R.chest0)<.12,'leżenie i wstanie',{stoi:R.chest0,lezy:R.lie,wstalo:R.up,kopyta:R.lieFeet});
  ok(R.turnLift>.12,'obrót w miejscu krokami (uniesienie stopy '+R.turnLift+' j.)');
  ok(!s.errors.length,'bez błędów strony '+s.errors.slice(0,2).join(' | '))
 }finally{await s.close()}
 console.log(fail?'FAIL '+fail:'PASS');process.exit(fail?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
