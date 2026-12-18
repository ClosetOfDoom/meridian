import * as T from 'three';
import {model,V,tau} from './grove.js';
export function armada(G,F,ships,derel,box){
 const hull=model(p=>{
  p('rock',0x304460,0,0,.03,.35,.19,1.16);
  p('rock',0x56cfed,0,.14,.29,.21,.11,.44);
  for(const s of [-1,1]){
   p('box',0x9ca9be,s*.49,-.025,-.18,.5,.047,.29,0,-s*.53);
   p('box',0xe8a451,s*.59,0,-.13,.061,.084,.67,0,-s*.12);
   p('.64,1,1,8',0x40516c,s*.67,.03,-.39,.17,.89,.17,1.57);
   p('box',0xe08838,s*.64,.22,-.62,.043,.19,.15,-.55,0,s*.14);
   p('rock',0x78e9fa,s*.67,.03,-.87,.11,.11,.19)
  }
 });
 const mat=new T.MeshBasicMaterial({vertexColors:true}),jetG=new T.ConeGeometry(.099,.84,8),jetM=new T.MeshBasicMaterial({color:0x60dcff,transparent:true,opacity:.8,depthWrite:false});
 const fleet=[];
 for(const b of [null,...F.life.worlds]){
  const ctr=b?b.ctr:V(2800,4700,900);
  for(let i=0;i<4;i++){
   const m=new T.Group(),h=new T.Mesh(hull,mat);m.add(h);m.userData.hull=h;
   const jets=[];
   for(const s of [-1,1]){const j=new T.Mesh(jetG,jetM);j.rotation.x=-1.57;j.position.set(s*.67,.03,-1.23);m.add(j);jets.push(j)}
   G.scene.add(m);m.scale.setScalar(44+i*4);
   const e={m,jets,b,ctr,i,route:true,angle:i*tau/4,rad:b?b.R*1.29:1700,v:100+i*9,max:5};
   fleet.push(e);ships.push(e)
  }
 }
 const hud=document.createElement('div');hud.style.cssText='position:absolute;top:60%;left:50%;transform:translateX(-50%);color:#fff3cd;background:#091423cc;border-bottom:2px solid #ffbd45;font:600 13px system-ui;padding:6px 12px;display:none';box.append(hud);
 function update(dt){
  for(const e of fleet){
   if(e.suck>0||e.dead>0||e.dying>0)continue;
   const a=e.angle+=dt*e.v/e.rad;
   e.m.position.copy(e.ctr).add(V(Math.sin(a)*e.rad,Math.sin(a*2)*e.rad*.071,Math.cos(a)*e.rad));
   e.m.lookAt(e.m.position.clone().add(V(Math.cos(a),.142*Math.cos(a*2),-Math.sin(a))));
   for(const j of e.jets)j.scale.y=.7+.29*Math.sin(G.S.t*43+e.i)
  }
  const lock=G.lock.p;let focus=null;
  for(const e of ships.concat(derel)){
   if(!e.m.visible||e.dying>0||e.dead>0)continue;
   if(lock===e.m.position)focus=e;
   if(e.hp>0&&e.hp<=(e.max||4)*.5&&Math.random()<dt*12){
    const p=e.m.position;G.emit(p.x,p.y,p.z,10,26,-32,1,e.m.scale.x*.18,0xff8637)
   }
  }
  hud.style.display=focus?'block':'none';
  if(focus){const hp=focus.max||(ships.includes(focus)?4:6);
   hud.textContent=(focus.route?'KUTER':ships.includes(focus)?'TRANSPORTOWIEC':'WRAK')+'   ·   '+Math.ceil(focus.hp??hp)+' / '+hp+'   ·   '+Math.round(G.H.pos.distanceTo(focus.m.position))+' m'}
 }
 update(0);
 function register(m,hp=5){
  if(m.parent!==G.scene)throw Error('Use a scene-level ship root');
  const existing=ships.concat(derel).find(e=>e.m===m);if(existing)return existing;
  const e={m,max:hp,route:true,external:true,home:m.position.clone()};ships.push(e);return e
 }
 return {update,fleet,register}
}
