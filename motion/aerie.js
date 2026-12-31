import * as T from 'three';
import {V,tau,model} from './grove.js';
import {walled} from './foe-mind.js';
import {alive} from './relief.js';
const SIT=2.75; // wysokość tułowia siedzącej płaszczki nad gruntem przy skali 1
function wing(){
 const points=[],colors=[],ix=[];
 for(let i=0;i<=18;i++){
  const t=i/18,w=.15+Math.pow(1-t,.63)*3.2;
  for(let j=0;j<=8;j++){
   const k=i*9+j,u=j/8;
   points.push(1+t*10,Math.sin(t*3)*1.48+.92*Math.sin(u*Math.PI)*(1-t),-t*t*5+w*(1-2*u)-.68*Math.sin(13*t)**2*u);
   const c=new T.Color(j===0||j===7||i===17?0xffdb73:i%4===0?0x74e7d6:0x15546e);
   c.multiplyScalar(.63+.45*Math.sin(u*Math.PI));colors.push(...c.toArray());
   if(i&&j)ix.push(k-10,k-1,k,k-10,k,k-9)
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(ix);g.computeVertexNormals();return g
}
/* Ciało: rodzina latająca studia stworzeń (motion/flyer.js, GLB z Blendera); bez wczytanych modeli zostają bryły poniżej. Zachowanie, czasy, trafienia i liczba bez zmian. */
export function aerie(G,F,b,group,frame,land=null){
 const actors=[],wingG=wing(),bodyG=model(p=>{
  p('rock',0x163948,0,0,0,1.94,1.23,4.7);
  p('rock',0xf3cb84,0,-.55,.14,1.68,.78,4.31);
  for(const s of [-1,1]){
   p('bud',0x80fff4,1.18*s,.33,3,.44,.47,.86);
   p('0,1,1,6',0xffb538,s*1.67,.67,2.77,.57,4.55,.56,1.2,0,-s*.45)
  }
  for(let i=0;i<6;i++)p('bud',0x6aeee7,0,1.15-i*.065,1.6-i*.91,.28,.26,.56)
 });
 const tailG=new T.CylinderGeometry(.13,.21,1,6),red=new T.Color(1.75,.31,.19),jade=new T.Color(.7,1.64,1.4);
 const player=V(),dir=V(),local=V(),seg=V(),inverse=new T.Matrix4(),up=V(0,1,0);
 let region,flock=null;const FLAPPER={rotation:{z:0}};
 function reset(s){
  region=s;
  for(const o of actors){if(o.rig)flock.give(o.rig);o.m.removeFromParent()}actors.length=0;flock=F.cast?.flock?.(b.n);
  if(!s)return;
  s.skyDead??=new Set();s.friends??=new Set();
  for(let i=0;i<5;i++){
   if(s.skyDead.has(i))continue;
   const m=new T.Group(),rig=flock?.take(b.n,i),tame=s.friends.has(i),scale=i<2?1.23:.86;
   if(rig){ // wings, line: pola, po których reszta gry poznaje płaszczkę
    group.add(m);m.add(rig.root);m.scale.setScalar(scale*rig.sc);
    actors.push({i,m,rig,mat:rig.mat,line:{opacity:1},tail:[],wings:[FLAPPER,FLAPPER],world:V(),hostile:!tame&&i<(b.eco===2?3:2),hp:4,tame,phase:i*1.24,mode:'circle',t:0,cool:2+i,goal:V(),nap:14+i*7});continue}
   const mat=alive(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,alphaHash:true}));
   const wings=[],tail=[];group.add(m);m.add(new T.Mesh(bodyG,mat));
   for(const sign of [-1,1]){const w=new T.Mesh(wingG,mat);w.scale.x=sign;m.add(w);wings.push(w)}
   const line=alive(new T.MeshBasicMaterial({color:0xffae54,alphaHash:true}));
   for(let j=0;j<8;j++){const seg=new T.Mesh(tailG,line);seg.scale.y=1.35;m.add(seg);tail.push(seg)}
   const o={i,m,mat,line,tail,wings,world:V(),hostile:!tame&&i<(b.eco===2?3:2),hp:4,tame,phase:i*1.24,mode:'circle',t:0,cool:2+i,goal:V()};
   m.scale.setScalar(scale);
   actors.push(o)
  }
 }
 function release(){for(const o of actors){if(o.rig)flock.give(o.rig);else{o.mat.dispose();o.line.dispose()}o.m.removeFromParent()}actors.length=0}
 function update(s,dt,light){
  if(region!==s){release();reset(s)}
  if(!s)return '';
  const time=G.S.t;let status='';
  player.copy(G.H.pos).applyMatrix4(inverse.copy(frame).invert());
  // nalot pojedynczo: gdy jedna płaszczka zapowiada lub nurkuje, pozostałe krążą dalej; widoczne ładowanie miecza lub łuku płoszy część z nich
  let busy=false;for(const o of actors)if(o.hp>0&&o.hostile&&o.mode!=='circle')busy=true;
  const W=F.W,charge=!!W&&(W.cK>.05||W.ch&&(W.bhK>.05||W.lzK>.05));
  for(const o of actors){
   if(o.hp<=0){F.deaths?.manta(o,dt,frame,b);if(o.rig)flock.step(o.rig,o,dt,0,G.camera.position.distanceTo(o.world),0);continue}
   const {i,m}=o,a=o.phase+time*(.21+.017*i),r=91+i*19;
   local.set(Math.sin(a)*r,46+14*Math.sin(2*a)+i*4,Math.cos(a)*r);
   if(!o.ready){m.position.copy(local);o.ready=true}
   const d=m.position.distanceTo(player);
   o.t+=dt;o.cool-=dt;
   if(o.hostile&&d<75&&G.S.running&&F.slOn){
    o.trust=(o.trust||0)+dt;
    status='Oswajanie płaszczki   '+Math.floor(100*Math.min(1,o.trust/1.5))+'%';
    if(o.trust>=1.5){o.hostile=false;o.tame=true;s.friends.add(i);o.mode='escort';F.res+=12;G.SFX.seal?.();G.msg('Płaszczka oswojona','+12 materii · osłona osady')}
   }else o.trust=0;
   let speed=34;
   if(o.tame){
    local.copy(player).add(V(Math.cos(a)*23,16+i*4,Math.sin(a)*23));speed=47;
    if(d<44&&G.S.hp<100)G.S.hp=Math.min(100,G.S.hp+dt*1.3)
   }else if(o.hostile){
    if(o.away>0){o.away-=dt;local.multiplyScalar(1.3);local.y+=26;speed=52} // ranna albo spłoszona: odlot wyżej i dalej
    if(!charge)o.saw=0;else if(!o.saw){o.saw=1;o.rt=Math.random()<.5&&d<100?.35+Math.random()*.25:0}
    if(o.rt>0&&(o.rt-=dt)<=0&&charge&&o.mode!=='dive'){o.mode='circle';o.away=1.6;o.cool=Math.max(o.cool,1.8)}
    if(o.mode==='circle'&&d<125&&o.cool<=0&&!busy&&!G.S.over&&player.y<120&&!lane(o)){o.cool=.5;o.phase+=.35} // dach lub ściana na torze: przestawia się na okręgu
    if(o.mode==='circle'&&d<125&&o.cool<=0&&!busy&&!G.S.over&&player.y<120){
     busy=true;o.mode='warn';o.t=0;o.goal.copy(player);o.goal.y+=4
    }
    if(o.mode==='warn'){
     status='⚠ Nalot   ·   unik lub przytrzymaj światło Q';speed=8;
     if(o.t>.92){o.mode='dive';o.t=0}
    }
    if(o.mode==='dive'){
     local.copy(o.goal);speed=102;
     if(m.position.distanceTo(local)<3||o.t>1.8){
      if(d<14&&!G.S.over&&!F.slOn)G.hurt(8,m.getWorldPosition(new G.THREE.Vector3()),{kind:'body',id:o});
      o.mode='circle';o.cool=4.8+i;o.t=0
     }
    }
   }else if(d<54){if(o.sit)wzlot(o);o.nap=26+i*4;local.addScaledVector(dir.copy(m.position).sub(player).normalize(),45)}
   else if(o.rig&&land)speed=siad(o,dt,d,speed);
   if(o.sit&&(o.tame||o.hostile))wzlot(o);
   const y0=m.position.y;dir.subVectors(local,m.position);
   if(o.sit==='siad')m.quaternion.slerp(level(o),1-Math.exp(-dt*6));
   else if(dir.lengthSq()>.01){
    const len=dir.length();dir.divideScalar(len);
    const right=V().crossVectors(up,dir);
    if(right.lengthSq()<1e-5)right.set(1,0,0);else right.normalize();
    const target=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right,V().crossVectors(dir,right),dir));
    if(o.rig&&o.mode==='warn')target.copy(level(o)); // zapowiedź: staje dęba w miejscu, przodem do bohatera
    m.quaternion.slerp(target,1-Math.exp(-dt*5));
    m.position.addScaledVector(dir,Math.min(len,speed*dt*(o.imp&&o.mode!=='dive'?Math.min(1,(o.imp.t/.6)**2):1))) // trafiony odzyskuje ciąg skrzydeł po 0,6 s
   }
   if(o.imp)zachwianie(o,dt);
   o.world.copy(m.position).applyMatrix4(frame);
   // płaszczka między kamerą a bohaterem rozsiewa się do siatki punktów, zamiast zasłaniać postać (bez zmiany zachowania)
   {const c=G.camera.position,L=seg.subVectors(G.H.pos,c).length(),k=dir.subVectors(o.world,c).dot(seg)/(L*L);
    const near=k>-.15&&k<(F.talk?1.3:.86)&&dir.addScaledVector(seg,-k).length()<(F.talk?20:9);o.mat.opacity+=((near?.16:1)-o.mat.opacity)*(1-Math.exp(-dt*(near?16:7)));o.line.opacity=o.mat.opacity}
   if(o.rig){flock.step(o.rig,o,dt,o.sit==='siad'?0:speed,G.camera.position.distanceTo(o.world),dt>0?(m.position.y-y0)/dt:0);continue}
   const flap=Math.sin(time*(o.mode==='dive'?9:4)+o.phase)*.42;
   o.wings[0].rotation.z=-flap;o.wings[1].rotation.z=flap;
   o.mat.color.copy(o.hostile?red:jade).multiplyScalar(o.mode==='warn'?2+Math.sin(time*23):.6+.5*light);
   o.line.color.setHex(o.hostile?0xff5634:0x67fff2);
   for(let j=0;j<8;j++){const q=o.tail[j];q.position.set(Math.sin(time*4-j*.42)*j*.17,.3*Math.sin(j+time*3),-4-j*1.16);q.rotation.x=1.57;q.rotation.z=.31*Math.cos(time*4-j*.42)}
  }
  return status
 }
 /* ——— spokojne płaszczki co jakiś czas siadają na wolnym gruncie (tylko widok: nie atakują, a bohater bliżej niż 54 j. płoszy je jak dotąd) ——— */
 const lq=new T.Quaternion();
 function level(o){const f=dir.clone();if(o.sit)f.set(Math.sin(o.sy),0,Math.cos(o.sy));else f.copy(player).sub(o.m.position);if(o.sit!=='siad')return lq.setFromAxisAngle(up,Math.atan2(f.x,f.z));
  const n=o.nor;f.addScaledVector(n,-f.dot(n)).normalize();return lq.setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(n,f),n,f))} // siedzi zgodnie ze spadkiem gruntu
 function wzlot(o){if(o.sit==='siad')flock.once(o.rig,'rise',.12);o.sit=null;o.nap=30+o.i*6}
 // grunt pod całym ciałem i ogonem: płaszczyzna z ośmiu punktów; miejsce z progiem albo wgłębieniem odpada. Zostawia pion gruntu w nor
 const nor=V(),R=6.5;
 function rowno(x,z){const h=land.height(x,z),a=[];let gx=0,gz=0;for(let k=0;k<8;k++){const u=Math.sin(k*.7854),w=Math.cos(k*.7854),e=land.height(x+u*R,z+w*R)-h;a.push(u,w,e);gx+=u*e/4/R;gz+=w*e/4/R}
  if(Math.hypot(gx,gz)>.45)return false;for(let k=0;k<24;k+=3)if(Math.abs(a[k+2]-(gx*a[k]+gz*a[k+1])*R)>.55)return false;nor.set(-gx,1,-gz).normalize();return true}
 function siad(o,dt,d,speed){
  if(!o.sit){
   if((o.nap-=dt)>0||o.i<3||!land.on())return speed;
   o.nap=2.5;let x=0,z=0,ok=false;for(let k=0;k<12&&!ok;k++){const a=Math.atan2(local.x,local.z)+.4+k*.23,r=land.r()+(((o.t*7|0)+k*2)%6)*9;x=Math.sin(a)*r;z=Math.cos(a)*r;ok=Math.hypot(x-player.x,z-player.z)>78&&land.free(x,z)&&rowno(x,z)}if(!ok)return speed;
   o.sit='leci';o.sx=x;o.sz=z;o.gy=land.height(x,z)+SIT*o.m.scale.x;o.nor=nor.clone()}
  const l=Math.hypot(o.sx-o.m.position.x,o.sz-o.m.position.z);
  if(o.sit==='siad'){local.copy(o.m.position);if((o.nap-=dt)<=0)wzlot(o);return 0}
  // zejście po łuku, wyhamowanie na skrzydłach, dotknięcie ziemi
  local.set(o.sx,o.gy+Math.min(30,Math.max(0,l-3)*.5),o.sz);
  if(o.sit==='leci'&&l<15){o.sit='siada';o.sy=Math.atan2(o.sx-o.m.position.x,o.sz-o.m.position.z)}
  if(o.m.position.distanceTo(local)<.5&&l<.6){o.sit='siad';o.sy=Math.atan2(dir.x,dir.z)||o.sy||0;o.nap=20+o.i*3;return 0}
  return o.sit==='siada'?12:Math.min(speed,14+l*.5)}
 const sight=V(),su=V();
 /* Trafiony lotnik: najpierw zastyga razem z ostrzem, potem ucieka w kierunku cięcia, obraca się wokół osi ciała i traci wysokość,
    a na końcu wyrównuje skrzydłami z lekkim przeregulowaniem. Decyzji (tryb, odlot, odnowienie) nie zmienia; nurkującego nie spycha z toru, tylko nim szarpie. */
 function zachwianie(o,dt){const p=o.imp;if(p.hold>0){p.hold-=dt;p.lead-=dt;if(p.lead<=0){o.m.position.copy(p.at);return}}else p.t+=dt;
  const t=p.t,e=Math.exp(-t*3.4);if(o.mode!=='dive'){o.m.position.addScaledVector(p.v,dt*e);if(t<.55)o.m.position.y-=dt*p.sink*Math.sin(Math.PI*Math.min(1,t/.55));if(land.on?.())o.m.position.y=Math.max(o.m.position.y,land.height(o.m.position.x,o.m.position.z)+5)}
  if(p.lead>0||p.hold<=0)p.at.copy(o.m.position);p.roll=p.side*p.amp*1.25*Math.exp(-t*3.1)*Math.cos(t*7.4)*Math.min(1,(t+.02)/.05);p.pitch=-p.amp*.42*Math.exp(-t*4)*Math.cos(t*6);
  if(t>1.3){o.imp=null;if(o.rig){o.rig.root.rotation.x=0}}}
 function uderz(o,dir,amp){const v=V();if(dir)v.copy(dir).transformDirection(su2.copy(frame).invert());else v.copy(o.m.position).sub(player).normalize();
  const bok=sight.set(1,0,0).applyQuaternion(o.m.quaternion).dot(v);o.imp={t:0,v:v.clone().multiplyScalar(46*amp),sink:36*amp,amp,side:bok<0?1:-1,roll:0,pitch:0,lead:.02,hold:F.contact?.cur?.hold||0,at:o.m.position.clone()}}
 const su2=new T.Matrix4();
 function lane(o){const C=F.landed?.col;if(!C)return true;su.set(0,1,0).transformDirection(frame);return !walled(C,o.world,sight.copy(G.H.pos).addScaledVector(su,4).sub(o.world),su)}
 function harm(o,dmg,dir=null){
  if(!o.hostile||o.hp<=0)return false;
  const h0=o.hp;o.hp-=dmg;{const c=F.contact?.cur;if(o.hp>0)uderz(o,c?.cut?.lengthSq()>.5?c.cut:dir,Math.min(1.2,.55+dmg*.16))}if(o.rig&&o.hp>0&&o.mode!=='dive')flock.hit(o.rig,!dir||sight.set(1,0,0).applyQuaternion(o.m.quaternion).transformDirection(frame).dot(dir)<0);F.combat?.mobHit(o,dmg,h0);o.away=2.4;if(o.mode!=='dive')o.mode='circle';o.cool=Math.max(o.cool,2.6);G.burst(o.world,5,45,.28,1.4,0xff9a4f);
  if(o.hp<=0){if(!F.deaths?.fall(o,dir,frame))o.m.visible=false;region.skyDead.add(o.i);F.res+=10;G.burst(o.world,19,66,.65,1.8,0x68dbff)}
  return true
 }
 return {actors,update,harm,dispose(){release();bodyG.dispose();wingG.dispose();tailG.dispose()}}
}
