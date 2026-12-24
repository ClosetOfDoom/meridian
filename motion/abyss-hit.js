// Kontakt ciała bestii z bohaterem (GODLIKE §5): kapsuły przypięte do kości, zamiatane między klatkami.
// Kolejność w klatce: ruch bohatera → stan ataku → poza szkieletu (matrixWorld) → step() → test. Dzięki temu trafia to, co widać.
// Obie strony są ciągłe: kapsuła z poprzedniej do bieżącej klatki i bohater z poprzedniej do bieżącej pozycji (bez tunelowania przy 30 Hz).
export const HERO=8; // promień ciała bohatera (j.); model ma ok. 14 j. wysokości
// Przekrój odcinka i (kość i → i+1) w długościach ciała, z pomiaru siatki w grze (mediany promieni w 8 kierunkach, bez kolców):
// przesunięcie środka względem osi kości w jej poprzecznej osi y, półoś y, półoś x. Ogon jest płaski, tułów leży obok kości.
export const SECTION=[[.02,.03,.025],[-.01,.06,.03],[-.01,.13,.035],[.03,.16,.04],[-.02,.11,.04],[-.05,.075,.035],[-.01,.09,.07],[.04,.1,.07],[.065,.1,.045],[.08,.1,.04],[.07,.12,.06],[.03,.15,.11],[-.01,.15,.125],[-.045,.145,.13],[-.1,.16,.125],[-.05,.15,.145],[-.01,.15,.15],[-.015,.16,.155],[0,.17,.165]];
// głowa w układzie patrzenia (przód, góra, bok) w długościach ciała: górna szczęka, żuchwa (opada z kątem rozwarcia), czaszka, policzki i boki żuchwy po obu stronach
const JAW={up:[[.3,0],[.68,-.1],.115],low:[[.15,-.15],[.58,-.38],.1],skull:[[-.1,.08],[.3,-.01],.19],cheek:[[.1,-.03,.1],[.56,-.09,.09],.13],jowl:[[.15,-.17,.1],[.52,-.27,.11],.105],
 chin:[[.2,-.2,.06],[.52,-.33,.08],.09]}; // spód brody; po uniku tylko odpycha, jak policzki
export const TAIL=8; // odcinki 0..TAIL-1 to ogon
/* najmniejsza odległość punktu od odcinka [a,b], gdy wszystkie trzy przesuwają się liniowo w czasie klatki;
   podkroki ≤ połowa promienia. Zwraca ułamek klatki pierwszego kontaktu albo -1; out: normalna i głębokość w chwili kontaktu. */
export function sweepCapsule(T){
 const a=new T.Vector3(),b=new T.Vector3(),h=new T.Vector3(),n=new T.Vector3(),out={u:-1,n:new T.Vector3(),p:new T.Vector3(),d:0,f:0};
 const dist=(A,B,P)=>{n.subVectors(B,A);const l=n.lengthSq();out.f=l?Math.max(0,Math.min(1,(P.x-A.x)*n.x/l+(P.y-A.y)*n.y/l+(P.z-A.z)*n.z/l)):0;out.p.copy(A).addScaledVector(n,out.f);n.subVectors(P,out.p);return n.length()};
 return (a0,b0,a1,b1,h0,h1,r)=>{
  const mv=Math.max(a0.distanceTo(a1),b0.distanceTo(b1))+h0.distanceTo(h1);out.u=-1;
  if(dist(a1,b1,h1)-mv>r)return out;
  const N=Math.min(48,Math.max(1,Math.ceil(mv/(r*.5))));
  for(let i=1;i<=N;i++){const u=i/N;const d=dist(a.lerpVectors(a0,a1,u),b.lerpVectors(b0,b1,u),h.lerpVectors(h0,h1,u));
   if(d<r){out.u=u;out.d=d;out.n.copy(d>1e-3?n.divideScalar(d):n.set(0,1,0));return out}}
  return out}}
export function bodyHits(T,rig,b){
 const V=()=>new T.Vector3(),sweep=sweepCapsule(T),caps=[],f=V(),u=V(),L=()=>b.L,J1=Array.from({length:20},V);
 // płaski przekrój = 2–5 równoległych kapsuł wzdłuż dłuższej półosi
 SECTION.forEach(([cy,ry,rx],i)=>{const d=ry-rx,n=d>.02?Math.min(5,Math.ceil(ry/(1.15*rx))):1;for(let k=0;k<n;k++)caps.push({part:i<TAIL?'tail':'body',i,r:rx*b.L,o:(cy+(n>1?d*(2*k/(n-1)-1):0))*b.L,a0:V(),b0:V(),a1:V(),b1:V()})});
 const Y=Array.from({length:19},V),ax=V(),xv=V();
 const head=(name,q)=>{const c={part:'head',name,q,r:q[2]*b.L,a0:V(),b0:V(),a1:V(),b1:V()};caps.push(c);return c};
 const up=head('up',JAW.up),low=head('low',JAW.low),skull=head('skull',JAW.skull),mouth={part:'mouth',r:110,a0:V(),b0:V(),a1:V(),b1:V()};
 caps.push(mouth);let ready=false;
 const pair=(name,q)=>[1,-1].map(s=>head(name,[[q[0][0],q[0][1],s*q[0][2]],[q[1][0],q[1][1],s*q[1][2]],q[2]])),cheeks=pair('cheek',JAW.cheek),jowls=pair('jowl',JAW.jowl),chins=pair('chin',JAW.chin),w=V();
 const at=(o,q,fall=0)=>o.copy(b.pos).addScaledVector(f,q[0]*L()).addScaledVector(u,(q[1]-fall)*L()).addScaledVector(w,(q[2]||0)*L());
 // cur = pozycje po pozie; prev = z poprzedniej klatki. reset() po przeskoku ciała (wynurzenie z wyrwy)
 function step(jaw=0){
  for(const c of caps){c.a0.copy(c.a1);c.b0.copy(c.b1)}
  for(let i=0;i<20;i++)rig.joint(i,J1[i]);
  for(let i=0;i<19;i++){ax.subVectors(J1[i+1],J1[i]).normalize();Y[i].setFromMatrixColumn(rig.bone[i].matrixWorld,0);Y[i].addScaledVector(ax,-Y[i].dot(ax)).normalize();xv.copy(Y[i]);Y[i].crossVectors(ax,xv)}
  for(const c of caps)if(c.i!==undefined){c.a1.copy(J1[c.i]).addScaledVector(Y[c.i],c.o);c.b1.copy(J1[c.i+1]).addScaledVector(Y[c.i],c.o)}
  rig.headFrame(f,u);w.crossVectors(f,u);const open=jaw*.5; // jaw < 0 zamyka szczęki
  for(const c of [up,skull,...cheeks]){at(c.a1,c.q[0]);at(c.b1,c.q[1])}for(const c of [...jowls,...chins]){at(c.a1,c.q[0],open*.3);at(c.b1,c.q[1],open*.9)}at(low.a1,JAW.low[0],open*.3);at(low.b1,JAW.low[1],open);
  at(mouth.a1,[.3,-.12],open*.2);at(mouth.b1,[.5,-.22],open*.5);
  if(!ready){ready=true;for(const c of caps){c.a0.copy(c.a1);c.b0.copy(c.b1)}}}
 const res={cap:null,u:2,n:V(),p:V(),d:0,vel:V()};
 // najwcześniejszy kontakt z kapsułami spełniającymi filtr; vel = prędkość powierzchni w punkcie kontaktu
 function test(h0,h1,rh,dt,want,still){ // still: tylko bieżące pozycje ciała (rozsuwanie po wypchnięciu)
  res.cap=null;res.u=2;
  for(const c of caps){if(!want(c))continue;const s=sweep(still?c.a1:c.a0,still?c.b1:c.b0,c.a1,c.b1,h0,h1,c.r+rh);if(s.u<0||s.u>=res.u)continue;
   res.cap=c;res.u=s.u;res.n.copy(s.n);res.p.copy(s.p).addScaledVector(s.n,c.r);res.d=s.d;res.vel.subVectors(c.a1,c.a0).multiplyScalar(1-s.f).add(f.subVectors(c.b1,c.b0).multiplyScalar(s.f)).divideScalar(dt)}
  return res.cap?res:null}
 return {step,test,caps,reset(){ready=false},get ready(){return ready}}}
/* Dawne bestie i Władca Otchłani (beastUpdate w free.js). Klip „Lunge” zwijał ciało tak, że widoczna głowa była nawet 1,5 długości ciała
   za punktem ataku: trafiało niewidoczne miejsce, a pysk przelatywał przez gracza. lead() w szarży prowadzi kręgosłup do pozy spoczynkowej
   i stawia głowę na torze; kapsuły leżą na tych samych kościach. test(): zamiatany kontakt głowy i karku; solid(): reszta ciała to przeszkoda. */
export function beastHits(T,H){
 const V=()=>new T.Vector3(),sweep=sweepCapsule(T),h0=V(),old=H.pos.clone(),a=V(),b=V(),m=new T.Matrix4(),q=new T.Quaternion();let id=0;
 const REACH=.36,SKULL=[new T.Vector3(-.015,.044,.0646),new T.Vector3(-.0055,.0385,-.0983)], // potylica i pysk w układzie kości Spine22 (z pomiaru siatki)
  PARTS=[[0,3,.05],[3,6,.09],[6,8,.09],[8,10,.1],[10,12,.12],[12,14,.12],[14,16,.13],[16,18,.14],[18,20,.16],[20,22,.15]],HEAD=.12;
 function init(be){
  let sm;be.g.traverse(o=>{if(o.isSkinnedMesh)sm=o});const sk=sm.skeleton,ix=n=>sk.bones.indexOf(be.spine[n]);
  be.restQ=be.spine.map((_,n)=>n?m.copy(sk.boneInverses[ix(n-1)]).multiply(sk.boneInverses[ix(n)].clone().invert())&&q.setFromRotationMatrix(m).clone():null);
  be.lead=0;be.off=V();be.caps=[...PARTS.map(([i,j,r])=>({i,j,r})),{i:22,j:22,r:HEAD,head:true}].map(c=>Object.assign(c,{a0:V(),b0:V(),a1:V(),b1:V()}))}
 return {
  // przed falą kręgosłupa: k=1 w końcówce zapowiedzi i w szarży
  lead(be,dt){if(!be.restQ)init(be);const on=be.state==='lunge'||be.state==='tele'&&be.t>.75;be.lead+=((on?1:0)-be.lead)*(1-Math.exp(-dt*(on?9:3)));if(be.lead<.002)be.lead=0;
   if(be.lead)for(let i=1;i<be.spine.length;i++)be.spine[i].quaternion.slerp(be.restQ[i],be.lead);return 1-.7*be.lead},
  // po fali: głowa na tor, kapsuły z kości
  pose(be){
   be.off.set(0,0,0);be.g.updateMatrixWorld(true);
   if(be.lead){a.copy(SKULL[1]).applyMatrix4(be.spine[22].matrixWorld);be.off.copy(be.fwdv).multiplyScalar(be.L*REACH).add(be.pos).sub(a).multiplyScalar(be.lead);be.g.position.add(be.off);be.g.updateMatrixWorld(true)}
   for(const c of be.caps){c.a0.copy(c.a1);c.b0.copy(c.b1);
    if(c.head){c.a1.copy(SKULL[0]).applyMatrix4(be.spine[22].matrixWorld);c.b1.copy(SKULL[1]).applyMatrix4(be.spine[22].matrixWorld)}else{c.a1.setFromMatrixPosition(be.spine[c.i].matrixWorld);c.b1.setFromMatrixPosition(be.spine[c.j].matrixWorld)}
    if(!be.capsOn){c.a0.copy(c.a1);c.b0.copy(c.b1)}}be.capsOn=true},
  test(be){h0.copy(old);if(h0.distanceTo(H.pos)>3000)h0.copy(H.pos); // przeskok (odrodzenie, blink) nie jest ruchem
   for(const c of be.caps)if(c.head||c.i===20){const s=sweep(c.a0,c.b0,c.a1,c.b1,h0,H.pos,be.L*c.r+HERO);if(s.u>=0)return s.p.clone().addScaledVector(s.n,be.L*c.r)}return null},
  solid(be){let hit=null;for(const c of be.caps){const r=be.L*c.r*be.sc+HERO,s=sweep(c.a1,c.b1,c.a1,c.b1,H.pos,H.pos,r);if(s.u<0)continue;H.pos.copy(s.p).addScaledVector(s.n,r+.01);hit=(hit||b).copy(s.n)}return hit},
  info(be,point){return {kind:'bite',dir:be.fwdv.clone(),point,id:'bestia-'+(++id),blockable:true,reflectable:false}},
  step(){old.copy(H.pos)}}}
/* Podgląd deweloperski (?dev=1&hits=1 albo F.hitsOn=true przy ?dev=1): kapsuły bestii, ciało bohatera, zamiatane tory, okno ataku, nietykalność */
export function hitView(G,F){
 const {THREE:T,scene,H,S}=G,N=4000,pos=new Float32Array(N*3),col=new Float32Array(N*3),g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));g.setAttribute('color',new T.BufferAttribute(col,3).setUsage(T.DynamicDrawUsage));
 const m=new T.LineSegments(g,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.95,depthTest:false,depthWrite:false}));m.frustumCulled=false;m.renderOrder=999;m.visible=false;scene.add(m);
 const box=document.createElement('div');box.style.cssText='position:absolute;left:460px;bottom:110px;font:12px/1.45 monospace;color:#fff;background:#000a;padding:6px 9px;white-space:pre;pointer-events:none;display:none';document.getElementById('hud')?.appendChild(box);
 let n=0;const c=new T.Color(),a=new T.Vector3(),e1=new T.Vector3(),e2=new T.Vector3(),p=new T.Vector3(),q=new T.Vector3(),ax=new T.Vector3();
 const line=(x,y)=>{if(n+2>N)return;for(const v of [x,y]){v.toArray(pos,n*3);c.toArray(col,n*3);n++}};
 const ring=(o,r,x,y)=>{for(let i=0;i<=16;i++){q.copy(o).addScaledVector(x,Math.cos(i*Math.PI/8)*r).addScaledVector(y,Math.sin(i*Math.PI/8)*r);if(i)line(p,q);p.copy(q)}};
 const base=(A,B)=>{ax.subVectors(B,A);if(ax.lengthSq()<1e-6)ax.set(0,1,0);ax.normalize();e1.set(0,1,0).cross(ax);if(e1.lengthSq()<1e-4)e1.set(1,0,0).cross(ax);e1.normalize();e2.crossVectors(ax,e1)};
 function capsule(A,B,r){base(A,B);ring(A,r,e1,e2);ring(B,r,e1,e2);for(const [x,s] of [[e1,1],[e1,-1],[e2,1],[e2,-1]])line(a.copy(A).addScaledVector(x,s*r),q.copy(B).addScaledVector(x,s*r).clone())}
 const old=H.pos.clone();
 function update(on){
  m.visible=on;box.style.display=on?'block':'none';if(!on)return;n=0;const E=F.boss?.encounter,A=E?.attack;
  if(E?.hits&&E.open)for(const k of E.hits.caps){const live=A&&A.on&&A.parts(k);c.set(live?0xff3344:k.part==='head'||k.part==='mouth'?0xffa030:k.part==='tail'?0x66ddff:0x7788aa);if(k.part==='mouth'&&!live)continue;capsule(k.a1,k.b1,k.r);if(live){c.set(0xffe060);line(k.a0,k.a1);line(k.b0,k.b1)}}
  for(const k of E?.balls||[]){c.set(0xff60ff);base(k.o.position,H.pos);ring(k.o.position,42-HERO,e1,e2);line(k.p0||k.o.position,k.o.position)}
  for(const k of E?.shards||[]){c.set(0xc58cff);base(k.o.position,H.pos);ring(k.o.position,62-HERO,e1,e2)}
  for(const be of F.beasts||[]){if(be.encounter||!be.g.visible||!be.caps)continue;for(const k of be.caps){const live=be.state==='lunge'&&(k.head||k.i===20);c.set(live?0xff3344:k.head?0xffa030:0x7788aa);capsule(k.a1,k.b1,k.r*be.L*be.sc);if(live){c.set(0xffe060);line(k.b0,k.b1)}}}
  const inv=H.inv>0||F.slOn;c.set(inv?0x55ff88:0xffffff);capsule(a.copy(H.pos).addScaledVector(G.up,-4).clone(),q.copy(H.pos).addScaledVector(G.up,4).clone(),HERO);c.set(0xffffff);line(old,H.pos);old.copy(H.pos);
  g.setDrawRange(0,n);g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true;
  const t='BOSS '+(F.boss?.state||'-')+' t '+(F.boss?.t||0).toFixed(2)+'\nATAK '+(A?A.id+' '+A.kind+' '+A.n+(A.hit?' TRAFIŁ':A.on?' OKNO OTWARTE':' czeka'):'brak')+'\nNIETYKALNOŚĆ '+(H.inv>0?H.inv.toFixed(2)+' s':F.slOn?'światło gwiezdne':'nie')+'  PARADA '+(F.style?.st.parry>0?'tak':'nie')+'  HP '+Math.round(S.hp)+'\nOSTATNI KONTAKT '+(E?.last||'-');
  if(box._t!==t){box._t=t;box.textContent=t}}
 return {update,m}}
