// Asysta grawitacyjna: bliski oblot planety albo czarnej dziury na dopalaczu oddaje pęd przy wyjściu z łuku.
// Bez nowego klawisza. Gracz sam wybiera wysokość, prowadzi łuk i decyduje, kiedy wyjść: liczy się kąt oblotu
// (od 40°, pełnia od 120°) i bliskość najniższego punktu. Zysk ma limit, wygasa jak każdy pęd, a zawis go wyhamowuje.
import {sm} from './celestial.js';
export const RULE={planet:{lo:.06,best:.3,hi:.9},hole:{lo:1.3,best:2.2,hi:6},sweep:[40*Math.PI/180,120*Math.PI/180],exit:.35,minV:400,minQ:.12,cap:2200,gv:2600,ramp:.35,cool:12};
export const quality=(kind,min,ang)=>{const k=RULE[kind];return min<k.lo?0:sm(RULE.sweep[0],RULE.sweep[1],ang)*(1-sm(k.best,k.hi,min))};
export const gainFor=(q,v)=>q<RULE.minQ?0:Math.min(RULE.cap,q*(260+.45*v));
export function slingshot(G,F){
 const {H,S,THREE:T}=G,v=new T.Vector3(),n=new T.Vector3(),push=new T.Vector3(),orb=new Map();
 const hud=document.createElement('div');hud.style.cssText='position:fixed;bottom:20%;left:50%;transform:translateX(-50%);pointer-events:none;color:#ffe6a2;text-shadow:0 1px 5px #000,0 0 9px #ff9a2a;font:bold 13px system-ui;letter-spacing:2px;z-index:4';
 document.body.appendChild(hud);
 let left=0,rate=0,budget=0,note=0,label='',count=0,last=0;
 const show=t=>{if(t!==label){label=t;hud.textContent=t}};
 const blocked=()=>F.landed||F.dock||S.over||S.hover||F.talk||F.life?.trip||F.echoes?.active||F.megaT>0||(F.boss&&F.boss.state!=='dead');
 function reset(){for(const q of orb.values())q.on=false;left=budget=note=0;show('')}
 // po każdej klatce lotu, gdy prędkość i pozycja są już po całkowaniu
 function update(dt){
  // hamowanie pędu z asysty: zawis i podejście do lądowania
  if(budget>20){
   budget*=Math.exp(-.14*dt);
   const near=F.near,low=near&&F.alt<near.R*.12&&n.subVectors(H.pos,near.ctr).dot(H.gv)<0;
   if(S.hover||low){const k=Math.exp(-(S.hover?1.8:1.5)*dt);H.gv.multiplyScalar(k);budget*=k;left=0}
  }
  if(left>0){
   const add=Math.min(left,rate*dt);left-=add;H.gv.addScaledVector(push,add);if(H.gv.length()>RULE.gv)H.gv.setLength(RULE.gv);
  }
  if(note>0){note-=dt;if(note<=0)show('')}
  if(blocked()){for(const q of orb.values())q.on=false;if(note<=0)show('');return}
  v.copy(G.fwd).multiplyScalar(H.spd).add(H.gv);const speed=v.length(),ready=H.boost>.5&&speed>RULE.minV;let best=0;
  const pass=(b,kind,x)=>{
   let q=orb.get(b);if(!q)orb.set(b,q={on:false,ang:0,min:9,paid:false,cool:0,d:new T.Vector3()});
   q.cool=Math.max(0,q.cool-dt);const k=RULE[kind];
   if(x>k.hi*1.08||x<k.lo){q.on=q.paid=false;return}
   if(q.paid||q.cool>0||!ready){q.on=false;return}
   n.subVectors(H.pos,b.ctr).normalize();
   if(!q.on){if(x>k.hi)return;q.on=true;q.ang=0;q.min=x;q.d.copy(n);return}
   q.ang+=Math.atan2(push2.crossVectors(q.d,n).length(),q.d.dot(n));q.d.copy(n);q.min=Math.min(q.min,x);
   const Q=quality(kind,q.min,q.ang);
   if(v.dot(n)/speed>RULE.exit&&x>q.min+.02){
    const g=gainFor(Q,speed);if(g<=0){if(q.ang<RULE.sweep[0])return;q.paid=true;return}
    q.paid=true;q.cool=RULE.cool;q.on=false;left=g;rate=g/RULE.ramp;budget=g;push.copy(v).divideScalar(speed);last=g;count++;note=2.2;
    show('ASYSTA GRAWITACYJNA  +'+Math.round(g));S.shake=Math.max(S.shake,.22);G.SFX?.bowShot?.(.8);G.burst(H.pos,40,260,.7,5,0xffe08a);
   }else if(q.ang>.2&&Q>best)best=Q;
  };
  for(const b of F.planets)if(!(b.absT>0)&&!(b.cutT>0)&&!(b.made&&b.birth<1)){const R=b.R*(b.size??1);pass(b,'planet',(H.pos.distanceTo(b.ctr)-R)/R)}
  for(const b of F.bhs)pass(b,'hole',H.pos.distanceTo(b.ctr)/b.Rs);
  if(note<=0)show(best>=RULE.minQ?'OBLOT '+Math.round(best*100)+' %  ·  WYJDŹ Z ŁUKU':'');
 }
 const push2=new T.Vector3();
 return {update,reset,get last(){return last},get count(){return count},get budget(){return budget},get label(){return label},state:b=>orb.get(b)};
}
