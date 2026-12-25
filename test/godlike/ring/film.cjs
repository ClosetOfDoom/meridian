'use strict';
/* Nagranie pierścienia z prawdziwego renderu i klawiszy gracza; klatki idą strumieniem do ffmpeg.
   tarcza: pierścień → tarcza, bloki, impuls, rzut, kopuła, przeciążenie (trafienia podaje skrypt); rozmowa: zawis i ruch obok Oriona, rozmowa z wyborem i zakończenie.
   node test/godlike/ring/film.cjs <url> tarcza|rozmowa <plik.mp4> [--shots <katalog>] */
const {open}=require('../../chronicle/gracz.cjs'),{spawn}=require('child_process');
(async()=>{const which=process.argv[3],W=1280,Hh=720,SH=process.argv[5]==='--shots'&&process.argv[6],g=await open(process.argv[2],{render:true,w:W,h:Hh,inv:false});const p=g.p;
 const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-r','30','-i','-','-c:v','libx264','-crf','23','-pix_fmt','yuv420p','-movflags','+faststart',process.argv[4]]);ff.stderr.on('data',d=>process.stderr.write(d));
 await p.evaluate(w=>{B.hz=60;const {H,S,THREE:T}=G,V=(...a)=>new T.Vector3(...a);
  window.REC={i:0,ev:[]};
  if(w==='tarcza'){const b=F.planets[0];H.pos.copy(b.ctr).add(V(0,b.R*1.5,b.R*1.6));H.gv.set(0,0,0);H.spd=60;S.hover=false;B.step(60);
   const hit=(x,y,n=16)=>()=>{H.inv=0;G.hurt(n,H.pos.clone().addScaledVector(G.fwd,60).addScaledVector(G.right,x).addScaledVector(G.up,y),{kind:'body',id:Math.random()})};
   REC.ev=[[40,()=>B.key('Space')],[100,()=>B.down('KeyF')],[190,hit(18,16)],[240,hit(-22,4)],[310,()=>{B.btn(0,true)}],[314,()=>B.btn(0,false)],[370,()=>B.up('KeyF')],[450,()=>{F.aureola.st.energy=100;B.down('KeyF')}],[510,()=>B.btn(2,true)],[515,()=>B.btn(2,false)],[650,()=>{B.down('KeyQ');B.up('KeyQ')}],[730,hit(30,60,8)],[800,()=>B.up('KeyF')],[900,()=>{F.aureola.st.energy=100;B.down('KeyF')}],[960,hit(18,16)],[985,hit(-20,-8)],[1010,hit(2,6,20)],[1035,hit(-8,14,20)],[1060,()=>B.up('KeyF')]];REC.n=1180}
  else{const o=F.beings.find(b=>b.d.id==='orion'),pos=o.g.position.clone().add(V(90,o.d.h*.35,Math.max(170,o.d.h*1.9)).applyQuaternion(o.g.quaternion));H.pos.copy(pos);H.gv.set(0,0,0);H.q.setFromUnitVectors(V(0,0,1),o.g.position.clone().add(V(0,20,0)).sub(pos).normalize());H.spd=0;S.hover=true;B.step(2);
   REC.ev=[[60,()=>B.down('KeyD')],[130,()=>B.up('KeyD')],[150,()=>B.down('Space')],[185,()=>B.up('Space')],[200,()=>B.down('KeyC')],[235,()=>B.up('KeyC')],[250,()=>B.down('KeyW')],[330,()=>B.up('KeyW')],[380,()=>B.key('KeyT')],[560,()=>B.key('Space')],[640,()=>B.key('Digit1')],[840,()=>B.key('Space')],[900,()=>B.key('Digit1')],[1080,()=>{for(let i=0;i<4&&F.talk;i++)B.key('Escape')}]];REC.n=1180}
 },which);
 const n=await p.evaluate(()=>REC.n);
 for(let f=0;f<n;f+=2){await p.evaluate(()=>{for(let k=0;k<2;k++){for(const [t,fn] of REC.ev)if(t===REC.i)fn();B.step(1);REC.i++}G.composer.render()});const j=await p.screenshot({type:'jpeg',quality:88});ff.stdin.write(j);if(SH&&f%74===0)require('fs').writeFileSync(require('path').join(SH,which+String(f).padStart(5,'0')+'.jpg'),j)}
 ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log(which,n,g.errors);await g.close()})()

