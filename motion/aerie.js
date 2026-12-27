import * as T from 'three';
import {V,tau,model} from './grove.js';
import {walled} from './foe-mind.js';
import {alive} from './relief.js';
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
export function aerie(G,F,b,group,frame){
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
 let region;
 function reset(s){
  region=s;
  for(const o of actors)o.m.removeFromParent();actors.length=0;
  if(!s)return;
  s.skyDead??=new Set();s.friends??=new Set();
  for(let i=0;i<5;i++){
   if(s.skyDead.has(i))continue;
   const m=new T.Group(),mat=alive(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,alphaHash:true}));
   const wings=[],tail=[];group.add(m);m.add(new T.Mesh(bodyG,mat));
   for(const sign of [-1,1]){const w=new T.Mesh(wingG,mat);w.scale.x=sign;m.add(w);wings.push(w)}
   const line=alive(new T.MeshBasicMaterial({color:0xffae54,alphaHash:true}));
   for(let j=0;j<8;j++){const seg=new T.Mesh(tailG,line);seg.scale.y=1.35;m.add(seg);tail.push(seg)}
   const tame=s.friends.has(i);
   const o={i,m,mat,line,tail,wings,world:V(),hostile:!tame&&i<(b.eco===2?3:2),hp:4,tame,phase:i*1.24,mode:'circle',t:0,cool:2+i,goal:V()};
   m.scale.setScalar(i<2?1.23:.86);
   actors.push(o)
  }
 }
 function release(){for(const o of actors){o.mat.dispose();o.line.dispose();o.m.removeFromParent()}actors.length=0}
 function update(s,dt,light){
  if(region!==s){release();reset(s)}
  if(!s)return '';
  const time=G.S.t;let status='';
  player.copy(G.H.pos).applyMatrix4(inverse.copy(frame).invert());
  // nalot pojedynczo: gdy jedna płaszczka zapowiada lub nurkuje, pozostałe krążą dalej; widoczne ładowanie miecza lub łuku płoszy część z nich
  let busy=false;for(const o of actors)if(o.hp>0&&o.hostile&&o.mode!=='circle')busy=true;
  const W=F.W,charge=!!W&&(W.cK>.05||W.ch&&(W.bhK>.05||W.lzK>.05));
  for(const o of actors){
   if(o.hp<=0){F.deaths?.manta(o,dt,frame,b);continue}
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
   }else if(d<54)local.addScaledVector(dir.copy(m.position).sub(player).normalize(),45);
   dir.subVectors(local,m.position);
   if(dir.lengthSq()>.01){
    const len=dir.length();dir.divideScalar(len);
    const right=V().crossVectors(up,dir);
    if(right.lengthSq()<1e-5)right.set(1,0,0);else right.normalize();
    const target=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right,V().crossVectors(dir,right),dir));
    m.quaternion.slerp(target,1-Math.exp(-dt*5));
    m.position.addScaledVector(dir,Math.min(len,speed*dt))
   }
   o.world.copy(m.position).applyMatrix4(frame);
   // płaszczka między kamerą a bohaterem rozsiewa się do siatki punktów, zamiast zasłaniać postać (bez zmiany zachowania)
   {const c=G.camera.position,L=seg.subVectors(G.H.pos,c).length(),k=dir.subVectors(o.world,c).dot(seg)/(L*L);
    const near=k>-.15&&k<(F.talk?1.3:.86)&&dir.addScaledVector(seg,-k).length()<(F.talk?20:9);o.mat.opacity+=((near?.16:1)-o.mat.opacity)*(1-Math.exp(-dt*(near?16:7)));o.line.opacity=o.mat.opacity}
   const flap=Math.sin(time*(o.mode==='dive'?9:4)+o.phase)*.42;
   o.wings[0].rotation.z=-flap;o.wings[1].rotation.z=flap;
   o.mat.color.copy(o.hostile?red:jade).multiplyScalar(o.mode==='warn'?2+Math.sin(time*23):.6+.5*light);
   o.line.color.setHex(o.hostile?0xff5634:0x67fff2);
   for(let j=0;j<8;j++){const q=o.tail[j];q.position.set(Math.sin(time*4-j*.42)*j*.17,.3*Math.sin(j+time*3),-4-j*1.16);q.rotation.x=1.57;q.rotation.z=.31*Math.cos(time*4-j*.42)}
  }
  return status
 }
 const sight=V(),su=V();
 function lane(o){const C=F.landed?.col;if(!C)return true;su.set(0,1,0).transformDirection(frame);return !walled(C,o.world,sight.copy(G.H.pos).addScaledVector(su,4).sub(o.world),su)}
 function harm(o,dmg,dir=null){
  if(!o.hostile||o.hp<=0)return false;
  const h0=o.hp;o.hp-=dmg;F.combat?.mobHit(o,dmg,h0);o.away=2.4;if(o.mode!=='dive')o.mode='circle';o.cool=Math.max(o.cool,2.6);G.burst(o.world,5,45,.28,1.4,0xff9a4f);
  if(o.hp<=0){if(!F.deaths?.fall(o,dir,frame))o.m.visible=false;region.skyDead.add(o.i);F.res+=10;G.burst(o.world,19,66,.65,1.8,0x68dbff)}
  return true
 }
 return {actors,update,harm,dispose(){release();bodyG.dispose();wingG.dispose();tailG.dispose()}}
}
