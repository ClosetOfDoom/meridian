import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
// SOL INVICTUS: klipy szermierki z Blendera (tools/blender/forge_sword.py -> motion/sword-moves.glb) i warstwa postawy między ciosami.
// Klipy Sun_* (ziemia) i Air_* (nogi w powietrzu) grają przez G.playClip jak dotąd; ta warstwa prowadzi przyzwanie, postawę bojową,
// miecz w biegu i w locie oraz odwołanie. Kolejność w klatce (game.js): restore() -> mixer -> inert.capture() -> strafe -> apply(dt) -> inert.apply(dt),
// więc przejścia cios <-> postawa wygasza ta sama bezwładność pozy co resztę ruchu, a kości ciała przywraca inert.restore().
export const DISMISS=.6,DISMISS_CLIP=.42; // odwołanie zaczyna się przy tylu s gardy; klinga gaśnie po tylu s klipu
const short=n=>n.replace(/^mixamorig:?/,'');
const LEG=/^(Hips|(Left|Right)(UpLeg|Leg|Foot|ToeBase))$/,ARM=/^Right(Shoulder|Arm|ForeArm|Hand)$/,FINGER=/^(Left|Right)Hand(Thumb|Middle)/,BODY=/^(Spine[12]?|Neck|Head|Left(Shoulder|Arm|ForeArm|Hand))$/;
// Klipy z Blendera miały pojedyncze przeskoki ręki w jednej klatce (Sun_Dive: przedramiona o 170°, Sun_Fall: lewa ręka o 50°, Sun_Nova: dłoń o 57°):
// kość obracała się wokół własnej osi na drugą stronę. Skok zostaje rozłożony na SPAN klatek po obu stronach; początek, koniec i czasy klipu bez zmian.
// Kość ramienia zmienia się po stronie własnej osi, dłoń po stronie rodzica, więc skręt przedramienia i dłoni znosi się i klinga nie skacze.
export function mendJumps(clip,SPAN=5){
 const p=new T.Quaternion(),q=new T.Quaternion(),J=new T.Quaternion(),one=new T.Quaternion(),k=new T.Quaternion(),done=[];
 for(const t of clip.tracks){
  if(!/(Arm|Hand)\.quaternion$/.test(t.name))continue;const v=t.values,n=t.times.length,hand=/Hand\./.test(t.name);if(n<8)continue;
  const step=i=>p.fromArray(v,i*4).angleTo(q.fromArray(v,i*4+4))*180/Math.PI/Math.max(1e-4,(t.times[i+1]-t.times[i])*60),w=Array.from({length:n-1},(_,i)=>step(i));
  for(let i=1;i<n-2;i++){if(w[i]<25||w[i]<2*Math.max(w[i-1],w[i+1]))continue;
   p.fromArray(v,i*4);q.fromArray(v,i*4+4);if(hand)J.copy(q).multiply(k.copy(p).invert());else J.copy(p).invert().multiply(q);if(J.w<0)J.set(-J.x,-J.y,-J.z,-J.w);
   const a=Math.min(SPAN,i),b=Math.min(SPAN,n-2-i);
   for(let j=-a;j<=b+1;j++){const s=T.MathUtils.smoothstep(j,-a,b+1),f=j<=0?s:s-1;if(!f)continue;const o=(i+j)*4;q.fromArray(v,o);k.copy(one).slerp(J,Math.abs(f));if(f<0)k.invert();(hand?q.premultiply(k):q.multiply(k)).normalize().toArray(v,o)}
   done.push(t.name+'@'+t.times[i].toFixed(3)+' '+w[i].toFixed(0));i+=b+1}}
 return done}
export function swordStance(G,F){
 const {S,H}=G,W=F.W,clips={},q=new T.Quaternion(),q2=new T.Quaternion(),v=new T.Vector3(),v2=new T.Vector3();
 const st={on:0,still:1,air:0,t:0,mode:'',look:0,want:0,lt:0,sum:-1,dis:-1,ready:false,wpn:W.wpn};let B=null,fingers=[],saved=false,tracks={};
 const load=Promise.all(['sword-moves.glb','sword-air.glb'].map(f=>new GLTFLoader().loadAsync(new URL(f,import.meta.url).href))).then(l=>{for(const c of l.flatMap(g=>g.animations)){clips[c.name]=c;if(!/^Sol_/.test(c.name))mendJumps(c)}if(!clips.Sun_Dawn||!clips.Sol_Guard)throw Error('niepełny plik klipów');return clips});
 // akcje pod nazwami, których szuka motion/duel.js; dawne klipy z bake() zostają zapasem
 function install(){for(const n in clips)if(!/^Sol_/.test(n)){G.acts[n]?.stop();G.acts[n]=G.mixer.clipAction(clips[n])}
  B={};G.heroModel.traverse(o=>{if(o.isBone)B[short(o.name)]=o});
  for(const n of ['Guard','Move','Fly','Summon','Dismiss']){const c=clips['Sol_'+n];tracks[n]={d:c.duration,l:[]};
   for(const t of c.tracks){const [b,p]=t.name.split('.'),k=short(b);if(B[k])tracks[n].l.push({k,b:B[k],p,f:t.createInterpolant(),set:LEG.test(k)?0:ARM.test(k)?1:FINGER.test(k)?2:3})}}
  fingers=Object.keys(B).filter(k=>FINGER.test(k)).map(k=>[B[k],new T.Quaternion()]);st.ready=true}
 function restore(){if(!saved)return;for(const [b,o] of fingers)b.quaternion.copy(o);saved=false}
 // waga zestawów: 0 nogi, 1 prawa ręka, 2 palce, 3 tułów z głową i lewą ręką
 function pose(name,t,w){const m=tracks[name];
  for(const e of m.l){const k=w[e.set];if(k<=.001)continue;const a=e.f.evaluate(Math.min(m.d-1e-4,Math.max(0,t)));
   if(e.p==='quaternion')e.b.quaternion.slerp(q.fromArray(a),Math.min(1,k));else e.b.position.lerp(v.fromArray(a),Math.min(1,k))}}
 function summon(){if(!st.ready||S.clip||S.over||S.aim||F.swim||F.jcOn||W.wpn!==0||W.swing>0)return false;st.sum=0;W.guardWeapon=0;W.guard=1.9;return true}
 const active=()=>st.ready&&!S.clip&&!S.over&&S.mode==='free'&&W.wpn===0&&!S.aim&&!F.swim&&!F.jcOn&&!(W.castT>0)&&!(H.punch>0)&&!F.dock&&(W.guard>0||W.guardPending&&W.swing<=.05);
 // głowa (część skrętu) za najbliższym zagrożeniem przed bohaterem
 function threat(dt){st.lt-=dt;if(st.lt<=0){st.lt=.25;st.want=0;const t=F.style?.targets(700)[0];
   if(t){v.copy(t.p).sub(H.pos);G.heroModel.getWorldQuaternion(q);v.applyQuaternion(q.invert());const a=Math.atan2(v.x,v.z);if(Math.abs(a)<1.9)st.want=T.MathUtils.clamp(a,-.85,.85)}}
  st.look=T.MathUtils.damp(st.look,st.want,6,dt)}
 function apply(dt,air){
  if(!st.ready||!(dt>0))return;
  const I=window.__MS?.inert;
  if(!active()){if(st.on&&!S.clip&&st.out>.05)I?.trigger(.2);st.on=0;st.sum=-1;st.dis=-1;st.t=0;st.mode='';st.look=0;return}
  const a=F.stepInfo||{},moving=!air&&(a.v||0)>1&&!F.glide,fresh=!st.on;if(fresh)I?.trigger(st.sum>=0?.24:.3); // koniec ciosu -> postawa: bez tego klinga przeskakiwała 50-90° w jednej klatce
  st.on=1;st.t+=dt;
  const still=!air&&!moving?1:0;if(fresh){st.still=still;st.air=air?1:0}
  st.still=T.MathUtils.damp(st.still,still,still?9:16,dt);st.air=T.MathUtils.damp(st.air,air?1:0,10,dt);
  if(st.sum>=0){st.sum+=dt;if(st.sum>=tracks.Summon.d+.07){st.sum=-1;if(st.still<.5)I?.trigger(.25)}}
  if(W.guard<=DISMISS&&st.sum<0&&!W.guardPending){if(st.dis<0&&st.still<.5)I?.trigger(.25);st.dis=DISMISS-W.guard}else st.dis=-1;
  for(const [b,o] of fingers)o.copy(b.quaternion);saved=true;
  const full=st.still,out=st.dis<0?1:1-T.MathUtils.smoothstep(st.dis,.42,DISMISS),w=[full*out,full*out,1,full*out];st.out=out;
  if(full<.999){const m=[0,out,1,0];if(st.air<.999)pose('Move',.6*(((F.stridePhase||0)%1+1)%1),m);if(st.air>.001)pose('Fly',st.t%tracks.Fly.d,m.map(x=>x*st.air))}
  const name=st.sum>=0?'Summon':st.dis>=0?'Dismiss':'Guard',t=st.sum>=0?st.sum-.07*(1-Math.exp(-st.sum/.07)):st.dis>=0?st.dis:st.t%tracks.Guard.d;st.mode=name;
  // w ruchu przyzwanie i odwołanie prowadzą samą rękę
  if(name!=='Guard')w[1]=out;if(w[1]>.001)pose(name,t,w);
  threat(dt);if(full>.01&&Math.abs(st.look)>.01){G.heroModel.getWorldQuaternion(q2);v2.set(0,1,0).applyQuaternion(q2);for(const [n,k] of [['Neck',.4],['Head',.45]]){const b=B[n];b.updateWorldMatrix(true,false);v.copy(v2).applyQuaternion(b.parent.getWorldQuaternion(q2).invert());b.quaternion.premultiply(q.setFromAxisAngle(v,st.look*k*full*out));b.updateMatrixWorld()}}
 }
 // wybór odmiany klipu dla ruchu (czasy trafień i blokad zostają z tabeli moves)
 function variant(id){const K=G.keys,air=!F.landed||F.ja>.25,want=W.sunVariant||(id==='Dawn'?S.t-(st.step||-9)<.75?'Dodge':K.KeyS&&!K.KeyW?'Retreat':'':'');W.sunVariant=null;
  const has=n=>st.ready&&G.acts[n]?n:null;return (air?want==='Dive'&&has('Sun_Dive')||want&&has('Air_'+want)||has('Air_'+id):want&&has('Sun_'+want))||'Sun_'+id}
 return {load,install,restore,apply,summon,variant,st,tracks,get active(){return !!st.on}}
}
