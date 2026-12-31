/* GODLIKE/COMBAT: reakcja na trafienie i śmierć celów innych niż statki (statki: rozpad kadłuba w motion/ships.js).
   Mob: wytrącenie i odrzut w kierunku ciosu, upadek od ciosu, ciało leży BODY s, zapada się i wraca do puli (limit MAX_BODIES).
   Płaszczka: spada na grunt i rozpada się w światło. Bestia (energetyczna): bezwład, przeciążenie, rozpad.
   Obrażeń tu nie ma; liczy je motion/damage.js. */
import {zwiotczenie} from './boss-body.js';
export const BODY=14,SINK=2.4,MAX_BODIES=12,MANTA=9,BEAST=4.2;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function deaths(G,F){
 const T=G.THREE,{S,H,scene}=G,V=()=>new T.Vector3(),d=V(),n=V(),p=V(),ax=V(),q=new T.Quaternion(),q2=new T.Quaternion(),m=new T.Matrix4(),UP=new T.Vector3(0,1,0);
 const bodies=[],beasts=[],st={bodies:0,evicted:0,mantas:0,beasts:0,staggers:0};
 // kierunek ciosu w układzie strefy (poziomo); bez kierunku: od bohatera
 function local(o,dir,inv){if(dir)d.copy(dir);else d.copy(o.world).sub(H.pos);d.transformDirection(inv);d.y=0;if(d.lengthSq()<1e-6)d.set(Math.sin(o.yaw||0),0,Math.cos(o.yaw||0));return d.normalize()}
 /* ——— moby ——— */
 // cięcie z prawdziwego toru klingi (motion/blade-contact.js) w układzie strefy: cx, cz poziomo, cy w górę; bez miecza: kierunek trafienia
 const cut={on:false,x:0,y:0,z:0,high:.5};
 function readCut(c,inv){cut.on=!!c?.cut&&!!c.hit&&W().swing>0;if(!cut.on)return;p.copy(c.cut).transformDirection(inv);cut.x=p.x;cut.y=p.y;cut.z=p.z;cut.high=c.high??.5}
 // kierunek poziomy: k1 od bohatera, k2 wzdłuż cięcia
 function lean(k1,k2){if(cut.on){const x=d.x*k1+cut.x*k2,z=d.z*k1+cut.z*k2,l=Math.hypot(x,z);if(l>1e-3){ax.set(x/l,0,z/l);return ax}}return ax.copy(d)}
 function stagger(o,got,dir,inv){
  local(o,dir,inv);readCut(F.contact?.cur,inv);
  if(o.hp<=0){o.stun=0;o.warn=0;lean(.75,.7);o.dth={t:0,x:ax.x,z:ax.z,on:false};bodies.push(o);st.bodies++;
   if(bodies.length>MAX_BODIES){const old=bodies.find(b=>b.dth.t<BODY);if(old){old.dth.t=BODY;st.evicted++}}return}
  // próg wytrącenia: ok. 40% wytrzymałości w krótkim czasie przerywa zapowiedziany cios; słabsze trafienie tylko nim wstrząsa
  if(o.block>0)got*=.4; // zasłona: życie traci jak dotąd, ale trudniej go wytrącić
  const now=S.t;o.poise=now-(o.poiseT??-9)>1.6?got:(o.poise||0)+got;o.poiseT=now;const hard=o.poise>=(o.raid?1.6:1.2)*(o.heavy?1.4:1)&&now-(o.stagT??-9)>1.5;
  if(hard){o.poise=0;o.stagT=now;o.warn=0;o.cool=Math.max(o.cool||0,.9);st.staggers++}
  const c=F.contact?.cur,cls=c?.hit&&G.S.t-(o.poiseT??0)<.01&&W().swing>0?c.def.cls:'light',mass=o.heavy?.6:1;
  const down=hard&&cls==='finisher'&&!o.heavy&&!(o.block>0);
  // cios kończący wytrąca z równowagi każdego lżejszego wroga (krok podparcia), nawet gdy nie przerywa zamiaru
  const reelK=cls==='finisher'&&!hard&&!o.heavy&&!(o.block>0);
  o.stun=Math.max(o.stun||0,down?1.25:hard?.42:reelK?.3:.13);const v=(down?26:hard?17:reelK?12:7)*(o.heavy||o.block>0?.55:1);lean(1,.45);o.kx=ax.x*v;o.kz=ax.z*v;
  react(o,cls,hard||reelK,down,mass,c)}
 const W=()=>F.W;
 /* reakcja ciała na cios (poza w motion/cast.js, human/hurt): kierunek względem postaci, siła z klasy ciosu i masy, inna przy każdym trafieniu.
    kind: 0 barki, 1 głowa, 2 zgięcie w pasie, 3 utrata równowagi (krok), 4 powalenie; hold: cel zastyga razem z ostrzem */
 function react(o,cls,hard,down,mass,c){
  lean(.5,1);const y=o.yaw||0,fx=ax.x*Math.sin(y)+ax.z*Math.cos(y),sx=ax.x*Math.cos(y)-ax.z*Math.sin(y),mv=c?.move||'';
  let k=down?4:hard?3:cut.on?cut.high>.78?1:cut.high<.22?2:0:mv==='Zenith'?1:mv==='Fall'?2:cls==='heavy'?(o.rxN|0)%2*2:(o.rxN|0)%3;const r=o.rx;if(r&&r.kind===k&&k<3)k=(k+1)%3;o.rxN=(o.rxN|0)+1;
  o.rx={t:0,kind:k,fx,sx,amp:(cls==='light'?.72:cls==='heavy'?1:1.2)*mass*(o.block>0?.45:1),dur:down?1.25:hard?.62:cls==='light'?.34:.46,
   hold:c?.hit?c.hold??c.def.stop:0,up:cut.on?clamp(cut.y*1.4,-1,1):mv==='Zenith'?1:mv==='Fall'||mv==='Crown'?-1:0,twist:cut.on?clamp(sx*1.25,-1,1):mv==='East'?1:mv==='West'?-1:mv==='Zenith'?.6:-.6,side:(o.rxN&1)?1:-1};
  st.reacts=(st.reacts||0)+1;if(down)st.downs=(st.downs||0)+1}
 // odrzut podczas wytrącenia (gaśnie w ok. 0,2 s)
 function reel(o,dt){if(o.rx?.hold>0){dt=Math.max(0,dt-o.rx.hold);if(!dt)return}o.stun=Math.max(0,o.stun-dt);const e=Math.exp(-9*dt),s=(1-e)/9;o.x+=(o.kx||0)*s;o.z+=(o.kz||0)*s;o.kx=(o.kx||0)*e;o.kz=(o.kz||0)*e}
 const lying=o=>!!o.dth&&!o.dth.off;
 function drop(o){o.dth.off=true;const i=bodies.indexOf(o);if(i>=0)bodies.splice(i,1)}
 function corpse(o,dt,root,height){
  const c=o.dth;if(!c||c.off)return false;if(!o.rig||!F.cast||c.t>=BODY+SINK){drop(o);return false}
  c.t+=dt;const s=16*Math.exp(-5*c.t)*dt;o.x+=c.x*s;o.z+=c.z*s;
  // upadek: najpierw zachwianie, potem przyspieszające przewrócenie od ciosu i jedno małe odbicie
  const k=clamp((c.t-.09)/.5,0,1),a=1.5*k*k-(c.t>.59?.13*Math.exp(-7*(c.t-.59))*Math.abs(Math.sin((c.t-.59)*13)):0),y=height(o.x,o.z),sink=clamp((c.t-BODY)/SINK,0,1);
  const r=o.rig,sc=o.sc;if(r.own){ // własny klip śmierci (motion/predator.js)
   F.cast.drive(r,root,o.x,y-sink*3.4*sc*r.vs,o.z,o.yaw,sc,0,dt,0,'down');o.world?.set(o.x,y+2,o.z).applyMatrix4(root.matrixWorld);
   if(c.t>1.02&&!c.on){c.on=true;if(o.world)G.burst(o.world,14,26,.6,1.5,0xb59a72)}return true}
  F.cast.drive(r,root,o.x,y,o.z,o.yaw,sc,0,dt,0,'down');const g=r.obj,stand=r.base*r.norm*sc*r.vs;
  g.position.y=y+stand*Math.cos(Math.min(a,1.57))+1.1*sc*r.vs*Math.sin(a)-sink*3.4*sc*r.vs;
  ax.set(c.z,0,-c.x);q.setFromAxisAngle(ax,a);q2.setFromAxisAngle(UP,o.yaw);g.quaternion.copy(q).multiply(q2);
  o.world?.set(o.x,y+2,o.z).applyMatrix4(root.matrixWorld);
  if(k>=1&&!c.on){c.on=true;if(o.world)G.burst(o.world,14,26,.6,1.5,0xb59a72)}
  return true}
 /* ——— płaszczki ——— */
 function fall(o,dir,frame){if(!o.world)return false;d.copy(dir||d.copy(o.world).sub(H.pos)).normalize().transformDirection(m.copy(frame).invert());o.dth={t:0,vx:d.x*16,vy:4,vz:d.z*16,gy:null,on:false};st.mantas++;return true}
 // przechył do spadku gruntu pod leżącym ciałem (układ strefy)
 function spadek(at,frame,b){const inv=m.copy(frame).invert(),h=(x,z)=>{p.set(at.x+x,at.y,at.z+z).applyMatrix4(frame);n.copy(p).sub(b.ctr).normalize();return p.copy(b.ctr).addScaledVector(n,F.heightAt(b,n)).applyMatrix4(inv).y},r=5,w=new T.Vector3(h(-r,0)-h(r,0),2*r,h(0,-r)-h(0,r)).normalize();return new T.Quaternion().setFromUnitVectors(UP,w)}
 function manta(o,dt,frame,b){
  const c=o.dth;if(!c||c.off)return;c.t+=dt;const g=o.m;
  if(c.gy===null||!c.on){p.copy(g.position).applyMatrix4(frame);n.copy(p).sub(b.ctr).normalize();const h=F.heightAt(b,n);p.copy(b.ctr).addScaledVector(n,h).applyMatrix4(m.copy(frame).invert());c.gy=p.y}
  if(!c.on){c.vy-=46*dt;g.position.x+=c.vx*dt;g.position.y+=c.vy*dt;g.position.z+=c.vz*dt;g.rotateZ(dt*3.4);g.rotateX(dt*.9);
   if(g.position.y<=c.gy+1.1){g.position.y=c.gy+1.1;c.on=true;c.t=Math.max(c.t,0);c.t0=c.t;q.setFromAxisAngle(UP,Math.atan2(c.vx,c.vz));c.q=q.clone();if(o.rig)c.q.premultiply(spadek(g.position,frame,b));G.burst(o.world,16,34,.6,1.7,0xc9b07c)}
   for(const w of o.wings)w.rotation.z*=Math.exp(-dt*2)}
  else{g.quaternion.slerp(c.q,1-Math.exp(-dt*9));const k=c.t-c.t0;if(k>MANTA-3){const e=clamp((k-MANTA+3)/3,0,1);o.mat.opacity=o.line.opacity=1-e;if(Math.random()<dt*24)G.emit(o.world.x,o.world.y,o.world.z,(Math.random()-.5)*12,(Math.random()-.5)*12,(Math.random()-.5)*12,.9,1.1,0x7affee,.2);if(e>=1){g.visible=false;c.off=true}}}
  o.world.copy(g.position).applyMatrix4(frame)}
 /* ——— bestie ——— */
 function beast(be){
  if(beasts.some(x=>x.be===be))return;const f=F.combat?.flinch(be);d.copy(be.pos).sub(H.pos);if(f?.dir&&f.t<2)d.copy(f.dir);d.normalize();
  beasts.push({be,t:0,v:be.fwdv.clone().multiplyScalar(70).addScaledVector(d,95),ax:new T.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize(),gone:!!be.boss,em:0,q:be.g.quaternion.clone()});be.g.visible=true;st.beasts++}
 function beastsUpdate(dt){
  for(let i=beasts.length-1;i>=0;i--){const x=beasts[i],be=x.be,g=be.g;x.t+=dt;
   const end=x.t>=BEAST;if(end||be.state!=='dead'){if(x.gone)scene.remove(g);if(be.state==='dead')g.visible=false;beasts.splice(i,1);continue}
   x.v.multiplyScalar(Math.exp(-dt*.5));be.pos.addScaledVector(x.v,dt);q.setFromAxisAngle(x.ax,dt*.55);g.quaternion.premultiply(q);g.position.copy(be.pos);zwiotczenie(x,F.combat?.flinch(be));
   const k=x.t/BEAST,over=clamp((k-.35)/.4,0,1),out=clamp((k-.62)/.38,0,1);
   for(const mt of be.mats)mt.emissiveIntensity=.15+(k<.35?.5*Math.abs(Math.sin(x.t*21))*(1-k/.35):over*over*3.2);
   const sc=be.L*Math.max(.001,be.sc)*(1+over*.06*Math.sin(x.t*38)*(1-out));g.scale.set(sc*(1-out*out),sc*(1-out*out),sc*(1-out*.55));
   // energia ucieka wzdłuż kręgosłupa
   x.em+=dt*(30+over*130);while(x.em>=1){x.em--;const u=(Math.random()-.5)*be.L*.9*(1-out*.5),w=be.L*.09;p.copy(be.fwdv).applyQuaternion(q2.identity()).multiplyScalar(u).add(be.pos);const s=40+over*190;
    G.emit(p.x+(Math.random()-.5)*w,p.y+(Math.random()-.5)*w,p.z+(Math.random()-.5)*w,x.v.x*.4+(Math.random()-.5)*s,x.v.y*.4+(Math.random()-.5)*s,x.v.z*.4+(Math.random()-.5)*s,.6+Math.random()*.9,be.L*(.008+.014*over),Math.random()<.3?0xffffff:Math.random()<.5?0xff3aa0:0x9a4aff,.5)}
   if(!x.pop&&out>.5){x.pop=true;G.burst(be.pos,70,be.L*1.1,1.1,be.L*.03,0xc46aff);G.burst(be.pos,30,be.L*.7,.8,be.L*.022,0xffffff)}}}
 return {stagger,reel,corpse,lying,fall,manta,beast,update:beastsUpdate,bodies,beasts,stats:st}}
