'use strict';
/* Kamera na dnie morza Kasjopei: marsz klawiszem W po dnie i schodach, kamera z tyłu, z boku i z dołu.
   Obiektyw nie schodzi pod taflę (cały ekran w kolorze wody), nie przeskakuje między klatkami, bohater zostaje w kadrze.
   node test/godlike/cassio/kamera.cjs http://127.0.0.1:4173/ [katalog na zrzuty] */
const {run}=require('../orion/lib.cjs'),path=require('path');
run('cassio/kamera',async({p,ok})=>{
 await p.evaluate(()=>{const T=G.THREE;B.hz=30;let ft=performance.now();window.tick=()=>{G.H.inv=1e9;ft+=1000/30;__M.frame(ft)};
  window.cam=()=>{const c=SC.local(G.camera.position,new T.Vector3()),D=SC.D.sea,h=G.H.pos.clone().project(G.camera);return {y:c.y-D.y,in:Math.hypot(c.x-D.x,c.z-D.z)<D.r-8,h:[h.x,h.y,h.z],c}}});
 for(const [name,from,to,lift] of [['schody',[0,146],[0,66],24],['dno',[0,216],[0,140],20],['z dołu',[-20,150],[40,150],60]]){
  const r=await p.evaluate(([a,b,h])=>{stand(...a);const at=()=>W(b[0],L().y+h,b[1]);for(let i=0;i<60;i++){B.turn(at(),.3);tick()}B.down('KeyW');
   let low=1e9,n=0,jump=0,out=0,q=null;for(let i=0;i<120;i++){B.turn(at(),.12);tick();const c=cam();if(c.in){n++;low=Math.min(low,c.y)}if(q)jump=Math.max(jump,q.distanceTo(c.c));q=c.c;if(Math.abs(c.h[0])>1||Math.abs(c.h[1])>1||c.h[2]>1)out++;if(Math.hypot(L().x-b[0],L().z-b[1])<6)B.up('KeyW')}
   act();return {klatek:n,low:+low.toFixed(2),skok:+jump.toFixed(2),pozaKadrem:out}},[from,to,lift]);
  if(process.argv[3])await p.screenshot({path:path.join(process.argv[3],'cassio-kamera-'+name.replace(/\W/g,'')+'.jpg'),type:'jpeg',quality:88});
  ok(r.klatek>20&&r.low>1,name+': obiektyw nad taflą',r);ok(r.skok<8,name+': bez przeskoku kadru',r.skok);ok(r.pozaKadrem===0,name+': bohater w kadrze',r.pozaKadrem);
 }
},{id:'cassio',render:true,w:1280,h:720});
