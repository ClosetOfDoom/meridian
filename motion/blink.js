// Cosmic Blink: Tab przenosi bohatera na orbite planety, w ktora celuje srodek ekranu,
// o ile linia wzroku jest wolna (zadna inna planeta ani czarna dziura jej nie przecina).
import {setText} from './dom.js';import {controls} from './controls.js';
import * as T from 'three';
const DEG=Math.PI/180;
export const BLINK={key:'Tab',cool:12,orbit:1.33,aim:3*DEG,range:600000};

export function blink(G,F,{flash,burst,SFX,ring,box}){
 const {S,H,camera}=G;
 const dir=new T.Vector3(),v=new T.Vector3(),q=new T.Vector3(),seg=new T.Line3(),tmp=new T.Vector3();
 let cool=0,cand=null;
 const hint=document.createElement('div');hint.className='ink wprompt';
 hint.style.cssText='position:absolute;left:50%;top:calc(50% + 34px);transform:translateX(-50%);font:700 13px system-ui;letter-spacing:2px;color:#ffe08a;text-shadow:0 0 6px #000;pointer-events:none;white-space:nowrap;opacity:0;transition:opacity .15s';
 box.appendChild(hint);
 const usable=b=>b&&!(b.cutT>0)&&!(b.absT>0)&&!(b.made&&b.birth<1);
 // punkt docelowy na orbicie: po stronie planety zwroconej do bohatera
 const arrival=(b,out)=>out.copy(H.pos).sub(b.ctr).normalize().multiplyScalar(b.R*(b.size??1)*BLINK.orbit).add(b.ctr);
 function blocked(b,to){
  seg.set(H.pos,to);
  for(const o of F.planets){if(o===b||!usable(o))continue;seg.closestPointToPoint(o.ctr,true,tmp);if(tmp.distanceTo(o.ctr)<o.R*(o.size??1)*1.02)return o.n}
  for(const o of F.bhs||[]){seg.closestPointToPoint(o.ctr,true,tmp);if(tmp.distanceTo(o.ctr)<o.Rs*3)return o.n}
  // planeta, na ktorej lub przy ktorej stoi bohater, tez zaslania (start z powierzchni w niebo jest dozwolony)
  return null
 }
 function find(){
  camera.getWorldDirection(dir);
  let best=null,score=1e9;
  for(const b of F.planets){
   if(!usable(b))continue;
   v.copy(b.ctr).sub(camera.position);const d=v.length(),R=b.R*(b.size??1);
   if(d>BLINK.range||H.pos.distanceTo(b.ctr)<R*BLINK.orbit*1.15)continue;
   const off=Math.acos(Math.min(1,v.dot(dir)/d)),rad=Math.asin(Math.min(1,R/d));
   if(off>rad+BLINK.aim)continue;
   const s=off-rad;if(s<score){score=s;best=b}
  }
  if(!best)return null;
  const to=arrival(best,q),wall=blocked(best,to);
  return {b:best,to:to.clone(),wall}
 }
 function go(){
  if(S.mode!=='free'||S.over||F.talk||window.__PAUSE||window.__atlasOpen||F.dock)return false;
  if(cool>0){G.msg?.('MRUGNIĘCIE','Odnowienie '+Math.ceil(cool)+' s');return false}
  const c=find();
  if(!c){G.msg?.('MRUGNIĘCIE','Wyceluj w planetę');return false}
  if(c.wall){G.msg?.('MRUGNIĘCIE','Zasłania: '+c.wall);return false}
  burst(H.pos.clone(),40,420,.6,8,0xffe9a0);
  // stan jak po starcie z planety: bez ladowania, bez rozbiegu, bohater zawisa na orbicie
  F.echoes?.stop?.();F.stellar?.reset?.();F.duel?.cancel?.();
  F.landed=null;F.depart=null;F.settle=F.lift=F.windup=F.megaT=0;F.megaFly=false;F.jcOn=false;F.swim=0;F.swimRx=F.swimDy=F.myaw=0;
  H.pos.copy(c.to);H.gv.set(0,0,0);H.spd=0;H.boost=0;S.hover=true;ring.visible=true;
  const look=tmp.copy(c.b.ctr).sub(H.pos).normalize();
  H.q.setFromRotationMatrix(new T.Matrix4().lookAt(new T.Vector3(),look.negate(),new T.Vector3(0,1,0)));
  cool=BLINK.cool;F.blinks=(F.blinks||0)+1;
  flash(.35,'#fff1c2');burst(H.pos.clone(),60,520,.8,9,0xffd070);SFX.boom?.(1.2);S.shake=Math.max(S.shake,.4);
  G.msg?.('MRUGNIĘCIE','Orbita · '+c.b.n);
  return true
 }
 addEventListener('keydown',e=>{if(e.code!==BLINK.key||S.mode!=='free')return;e.preventDefault();if(!e.repeat)go()},true);
 function update(dt){
  cool=Math.max(0,cool-dt);
  cand=S.mode==='free'&&!S.over?find():null;
  const show=!!cand&&!(F.landed&&cand.wall)&&!window.__PAUSE&&!window.__atlasOpen&&!window.F?.aim?.lock?.o&&!window.F?.grav?.busy; // cel namierzony albo skała w dłoni: środek ekranu wolny
  hint.style.opacity=show?1:0;
  if(show)setText(hint,cand.wall?'MRUGNIĘCIE · zasłania '+cand.wall:cool>0?'MRUGNIĘCIE · '+Math.ceil(cool)+' s':controls.label(controls.mode==='pad'?'Digit5':'Tab')+' · MRUGNIĘCIE · '+cand.b.n);
 }
 return {go,update,find,get cool(){return cool},reset(){cool=0}}
}
