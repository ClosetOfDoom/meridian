// DOLINY: kanion słońca (PIASKOWA) i dolina lodowca (LODOWA) w ciągłym świecie. Kształt: valley-plan.js, bryły: valley-props.js, obraz: valley-view.js.
// Tu jest wszystko, co styka się z grą: wysokość gruntu (heightAt woła over), ściany w chodzie i w locie, kamera, celownik i klinga,
// rozstawianie roślin i omijanie ścian przez zwierzęta, znacznik, nazwa przy wejściu, budowa i zwalnianie siatek.
// Fizyka nie zależy od obrazu ani od ustawień grafiki: działa także wtedy, gdy siatki jeszcze powstają.
import * as T from 'three';
import {valleyPlan,SITES} from './valley-plan.js';
import {furnish} from './valley-props.js';
import {valleyView} from './valley-view.js';
import {unfinished} from './terra.js';
const V=(...a)=>new T.Vector3(...a),{clamp,smoothstep:sm}=T.MathUtils,BODY=2.6,RING=5.5,FEET=1.1;
export function valleys(G,F,{ground,mark}){
 const {H,S}=G,list=[],gone=b=>b.absT>0||b.cutT>0||unfinished(b)||!F.planets.includes(b);
 const land=(b,d)=>ground(b,d),q=V(),d0=V(),l0=V(),l1=V(),n0=V(),hit={k:0,x:0,z:0,y:0};
 for(const b of F.planets)if(SITES[b.n]){const n=V(...SITES[b.n].d).normalize(),v={b,n,near:1-((SITES[b.n].L/2+760)/b.R)**2/2,P:null,X:null,view:null,k:null};list.push(v);b.dolina=v;
  // czy kierunek d trafia w masyw albo w korytarz (kratery ich nie ruszają)
  v.over=d=>{if(d.dot(n)<v.near)return false;const P=plan(v);P.local(d,l0);if(!P.inZ(l0.z))return false;const u=P.seat(l0.x,l0.z),s=u>0?1:0;return P.pick(P.ends,s,P.row[0],P.row[1])>.04&&Math.abs(u)<P.TT[(s*P.N+P.row[0])*P.K+P.K-3]}}
 // tablica przekrojów powstaje przy pierwszym pytaniu o wysokość w okolicy albo w tle po starcie
 const plan=v=>{if(!v.P){const t=performance.now();v.P=valleyPlan(v.b,land);v.X=furnish(v.P,land);v.grid=bins(v.X.posts);v.ms=performance.now()-t}return v.P};
 // walce w kubełkach co 40 j. wzdłuż osi
 function bins(posts){const m=new Map();for(const p of posts)for(let i=Math.floor((p[1]-p[4]-8)/40);i<=Math.floor((p[1]+p[4]+8)/40);i++){if(!m.has(i))m.set(i,[]);m.get(i).push(p)}return m}
 const none=[],posts=(v,z)=>v.grid.get(Math.floor(z/40))||none;
 const by=b=>b.dolina&&!gone(b)?b.dolina:null;
 // planeta i dolina, przy której jest punkt p; do l wpisuje położenie w dolinie (x,z), zwraca opis albo null
 const at=(p,l,m=1.12)=>{for(const v of list){q.copy(p).sub(v.b.ctr);const r=q.length();if(r>v.b.R*m||q.dot(v.n)<v.near*r||gone(v.b))continue;const P=plan(v);P.local(q.divideScalar(r),l);if(!P.inZ(l.z))return null;l.y=r-P.B(l.z);return v}return null};
 const world=(v,x,z,r,o)=>v.P.dir(x,z,o).multiplyScalar(r).add(v.b.ctr);
 /* ——— wysokość ——— */
 // podłoga doliny bez masywu
 const floorOf=(v,d,u,z,s,r)=>{const P=v.P,pits=v.b.pits;let g=r;if(pits?.length){v.b.pits=null;g=land(v.b,d);v.b.pits=pits}return g+P.floor(u,z,s,P.row[0],P.row[1])};
 function over(b,d,r,feet=0){
  const v=b.dolina;if(!v||d.dot(v.n)<v.near||gone(b))return r;
  const P=plan(v);P.local(d,l0);const z=l0.z;if(!P.inZ(z))return r;
  const u=P.seat(l0.x,z),s=u>0?1:0,a=Math.abs(u),i=P.row[0],f=P.row[1],t=P.top(s,i,f,a);let h=r;
  if(a<P.pick(P.TM,s,i,f)+6)h=floorOf(v,d,u,z,s,r); // krater po mega skoku nie narusza lodu ani skały pod stopami
  if(t>-900)h=Math.max(h,P.B(z)+t);
  if(feet)h=Math.max(h,P.B(z)+deck(v,l0.x,z,feet-P.B(z)));
  return h}
 // wierzch łuku pod stopami na wysokości y; -1e3 = nie ma łuku albo jest nad głową
 const c1=V();
 function deck(v,x,z,y){
  let best=-1e3;for(const a of v.X.arches){if(Math.abs(z-a.z)>60||y<a.low+4)continue;let p=clamp((x-a.x0)/(a.x1-a.x0),0,1),e=0;
   for(let i=0;i<6;i++){a.surf(p,Math.acos(e),c1);const w=c1.k;p=clamp(p+(x-c1.x)/(a.x1-a.x0),0,1);e=clamp(e+(z-c1.z)/w*.9,-1,1);}
   a.surf(p,Math.acos(e),c1);if(Math.abs(c1.z-z)<1.2&&Math.abs(c1.x-x)<1.6&&y>c1.y-3)best=Math.max(best,c1.y)}
  return best}
 // stopy bohatera: tylko one mogą stać na łuku
 const feetOf=b=>H.pos.distanceTo(b.ctr)-FEET;
 /* ——— zetknięcie kuli/walca z bryłami: najgłębsze wejście; normalna w ramce (x,z) i y ——— */
 function wallAt(v,x,z,y,lo,hi){ // odległość od osi, w której zaczyna się skała między y+lo i y+hi; strona i pochylenie wzdłuż osi
  const P=v.P;const u=P.seat(x,z),s=u>0?1:0,W=(i,f)=>{let w=P.wall(s,i,f,y+lo);if(hi!==lo)w=Math.min(w,P.wall(s,i,f,y),P.wall(s,i,f,y+hi));return w};
  const i=P.row[0],f=P.row[1],w=W(i,f);return {u,s,w,W,i,f}}
 function contact(v,x,z,y,r,lo,hi,air){
  const P=v.P;hit.k=0;hit.y=0;const c=wallAt(v,x,z,y,lo,hi);
  if(c.w-Math.abs(c.u)<r*2.6&&c.w<1e8){
   const a=c.W(Math.max(0,c.i-1),c.f),e=c.W(Math.min(P.N-2,c.i+1),c.f),g=a<1e8&&e<1e8?clamp((e-a)/8,-2.2,2.2):0,m=Math.sqrt(1+g*g),k=r-(c.w-Math.abs(c.u))/m;
   if(k>0){const cs=P.cs(z),dc=P.dc(z),sg=c.s?1:-1;hit.k=Math.min(k,40);hit.x=(-sg*cs+g*dc*cs)/m;hit.z=(sg*dc*cs+g*cs)/m}}
  for(const p of posts(v,z)){const dx=x-p[0],dz=z-p[1],R=p[4]+r;if(y>p[2]+p[3]||y+8<p[2]||dx*dx+dz*dz>=R*R)continue;const l=Math.hypot(dx,dz)||1e-4;if(R-l>hit.k){hit.k=R-l;hit.x=dx/l;hit.z=dz/l;hit.y=0}}
  if(air&&v.X.arches.some(a=>Math.abs(a.z-z)<90))for(const b of v.X.balls){const dz=z-b[2],R0=b[3]+r;if(dz>R0||dz<-R0)continue;const dx=x-b[0],dy=y-b[1],l=Math.hypot(dx,dy,dz)||1e-4,R=R0-(r+2)*sm(dy/l,.3,.6);/* od góry łuk jest gruntem: ląduje się na nim */if(R-l>hit.k){hit.k=R-l;hit.x=dx/l;hit.z=dz/l;hit.y=dy/l}}
  return hit.k}
 const out=(v,o)=>{o.copy(v.P.X).multiplyScalar(hit.x).addScaledVector(v.P.Z,hit.z);o.addScaledVector(d0,-o.dot(d0));if(hit.y)o.addScaledVector(d0,hit.y);return o.normalize()};
 /* ——— chód: ściana zatrzymuje i prowadzi wzdłuż siebie, krawędź półki zrzuca, niski próg przepuszcza ——— */
 function slide(v,l,r){let any=false;for(let j=0;j<5;j++){const k=contact(v,l.x,l.z,l.y,r,2.4,2.4,false);if(k<=.01)break;any=true;l.x+=hit.x*(k+.01);l.z+=hit.z*(k+.01)}return any}
 const stuck=(v,l,r)=>contact(v,l.x,l.z,l.y,r,2.4,2.4,false)>.35;
 function walk(start){
  const b=F.landed,v=by(b);if(!v)return;const e=at(H.pos,l1);if(e!==v)return;
  const x1=l1.x,z1=l1.z;if(at(start,l0)!==v)return;
  const P=v.P,rad=start.distanceTo(b.ctr)-FEET,r=BODY*Math.max(1,S.grow||1),l=c0.set(l0.x,rad-P.B(l0.z),l0.z),x0=l.x,z0=l.z;
  const here=over(b,q.copy(start).sub(b.ctr).normalize(),land(b,q),rad),N=clamp(Math.ceil(Math.hypot(x1-x0,z1-z0)/1.2),1,200),sx=(x1-x0)/N,sz=(z1-z0)/N;
  let any=false,feet=rad;const on=F.ja<.05;
  for(let i=0;i<N;i++){const px=l.x,pz=l.z;l.x+=sx;l.z+=sz;l.y=feet-P.B(l.z);if(slide(v,l,r))any=true;if(any&&stuck(v,l,r)){l.x=px;l.z=pz;break}
   if(on){const h=surf(v,l.x,l.z,feet);if(h-feet<2.6&&feet-h<1.6)feet=h}}
  const R=H.pos.distanceTo(b.ctr);if(any)world(v,l.x,l.z,R,H.pos);
  const y=surf(v,l.x,l.z,rad);
  if(y<here-1.6){if(on)F.jv=0;F.ja+=here-y;F.gy=undefined}else if(y>here+1.3&&!on){F.ja=Math.max(0,F.ja+here-y);F.gy=undefined}
 }
 const c0=V(),surf=(v,x,z,feet)=>{v.P.dir(x,z,c2);return over(v.b,c2,land(v.b,c2),feet)},c2=V();
 /* ——— lot: zamiatana kula; ślizg po ścianie bez utraty kierunku, zderzenie na wprost wyhamowuje ——— */
 const dx=V(),p=V(),w=V(),bump=V();
 function flight(dt,last,swept){
  const v=at(H.pos,l1)||swept&&at(last,l1);if(!v)return false;
  p.copy(swept?last:H.pos);const L=p.distanceTo(H.pos),N=clamp(Math.ceil(L/3),1,400);dx.subVectors(H.pos,p).divideScalar(N);let any=false;
  for(let i=0;i<N;i++){p.add(dx);
   for(let j=0;j<4;j++){if(at(p,l1)!==v)break;if(l1.y>260)break;d0.copy(p).sub(v.b.ctr).normalize();const k=contact(v,l1.x,l1.z,l1.y,RING,-1.2,RING*.8,true);if(k<=0)break;out(v,w);p.addScaledVector(w,k+.02);bump.copy(w);any=true;const into=dx.dot(w);if(into<0)dx.addScaledVector(w,-into)}}
  if(!any)return false;
  H.pos.copy(p);const g=H.gv.dot(bump),a=G.fwd.dot(bump),imp=-Math.min(0,g)-Math.min(0,a)*H.spd;
  if(g<0)H.gv.addScaledVector(bump,-g);if(a<0)H.spd*=Math.exp(-dt*8*a*a)*(1-.10*Math.min(1,-a));
  if(imp>150&&!(v.hitT>S.t)){v.hitT=S.t+.7;S.shake=Math.max(S.shake,Math.min(.5,imp/700));G.burst(H.pos,14,90,.5,3,v.P.ice?0xdff4ff:0xe0a070);G.SFX.hit?.()}
  return true}
 // Poduszka dopalacza patrzy do 0,6 s przed siebie; na zakręcie widzi szczyt ściany i wyrzucała bohatera z kanionu. W korytarzu liczy się dno.
 const inside=v=>v&&l1.y<ceil(v,l1)-4;
 function ceil(v,l){const P=v.P,u=P.seat(l.x,l.z),s=u>0?1:0;return Math.abs(u)<P.pick(P.TR,s,P.row[0],P.row[1])+2?P.pick(P.RH,s,P.row[0],P.row[1]):-1e3}
 const corridor=()=>{if(S.t===cT&&H.pos.equals(cP))return cV;cT=S.t;cP.copy(H.pos);const v=at(H.pos,l1);return cV=inside(v)?v:null};let cT=-1,cV=null;const cP=V();
 // dno korytarza w kierunku d: nad ścianą zwraca wysokość przy jej stopie; bohater poza korytarzem: zwykły grunt
 function bed(b,d,r){
  const v=corridor();if(!v||v.b!==b||d.dot(v.n)<v.near)return r;const P=v.P;P.local(d,l0);if(!P.inZ(l0.z))return r;
  const u=P.seat(l0.x,l0.z),s=u>0?1:0,m=P.pick(P.TM,s,P.row[0],P.row[1])-12;if(Math.abs(u)<=m)return r;
  const e=P.pick(P.ends,s,P.row[0],P.row[1]);if(e<.25)return r; // u wylotu czoło masywu jest zwykłym wzniesieniem
  P.dir(P.c(l0.z)+Math.sign(u)*m/P.cs(l0.z),l0.z,c2);return Math.min(r,over(b,c2,land(b,c2)))}
 /* ——— kamera, celownik, klinga: odcinek przeciw ścianom, łukom i walcom ——— */
 const e0=V(),e1=V();
 function blocked1(v,l,m,thin,arc){const P=v.P,u=P.seat(l.x,l.z),s=u>0?1:0,W=P.wall(s,P.row[0],P.row[1],l.y);
  let gap=W<1e8?(W-Math.abs(u))*.8-m:l.y-P.top(s,P.row[0],P.row[1],Math.abs(u))-m;
  for(const p of posts(v,l.z)){if(p[4]<thin||l.y>p[2]+p[3]+m||l.y<p[2]-m)continue;gap=Math.min(gap,Math.hypot(l.x-p[0],l.z-p[1])-p[4]-m)}
  if(arc&&v.X.arches.some(a=>Math.abs(a.z-l.z)<90))for(const b of v.X.balls)gap=Math.min(gap,Math.hypot(l.x-b[0],l.y-b[1],l.z-b[2])-b[3]-m);
  return gap}
 function march(o,dir,L,m,thin){
  const v=at(o,e0);if(!v)return L;const g0=blocked1(v,e0,m,thin,true);let t=0,skip=g0<0; // start w obrysie (pierś tuż przy ścianie): liczy się dopiero ponowne wejście
  for(let i=0;i<220&&t<L;i++){e1.copy(o).addScaledVector(dir,t);if(at(e1,e0)!==v)return L;const g=blocked1(v,e0,m,thin,true);if(g>=0)skip=false;else if(!skip&&g<-.02)return Math.max(0,t-.3);else if(skip&&g<-m)return Math.max(0,t-.3);t+=Math.max(m>1?1:.6,g*.9)}
  return L}
 const probe=(o,dir,L,test=false)=>test?!!at(o,e0):Math.min(L,march(o,dir,L,1.8,0));
 const cast=(o,dir,L,thin=0)=>{const v=at(o,e0);if(!v)return L;return march(o,dir,L,.05,thin)};
 // punkt na stromej skale: klinga ma o co uderzyć, a zwierzęta i rośliny nie mają tam czego szukać
 function steep(b,d,k=1.1){const v=by(b);if(!v||d.dot(v.n)<v.near)return false;const P=plan(v);P.local(d,l0);if(!P.inZ(l0.z))return false;
  const u=P.seat(l0.x,l0.z),s=u>0?1:0,a=Math.abs(u),i=P.row[0],f=P.row[1];if(a<P.TT[(s*P.N+i)*P.K]+4)return false;const h=t=>Math.max(-18,P.top(s,i,f,t));return Math.abs(h(a+2)-h(a-2))>4*k}
 // ostatnie domknięcie kadru w locie: obiektyw jedzie za bohaterem po łuku i na zakręcie ścinałby ścianę
 function eye(cam){const v=corridor();if(!v||at(cam.position,l1)!==v)return;const k=contact(v,l1.x,l1.z,l1.y,3,-1,2,true);if(k>0){d0.copy(cam.position).sub(v.b.ctr).normalize();cam.position.addScaledVector(out(v,w),k)}}
 /* ——— rośliny planety i zwierzęta ——— */
 function taken(b,d,grass,far=false){const v=by(b);if(!v||d.dot(v.n)<v.near)return false;const P=plan(v);P.local(d,l0);const z=l0.z;if(!P.inZ(z))return false;
  const u=P.seat(l0.x,z),s=u>0?1:0,a=Math.abs(u),i=P.row[0],f=P.row[1],E=P.pick(P.ends,s,i,f),o=(s*P.N+i)*P.K;
  if(a>P.TT[o+P.K-1])return false;if(E<.03&&a>60)return false;
  if(a<P.half(z)+(grass?P.ice?9:2:16))return true;
  for(const p of posts(v,z))if((p[0]-l0.x)**2+(p[1]-z)**2<(p[4]*(grass?.8:1)+(grass?0:9))**2)return true;
  if(a<P.pick(P.TR,s,i,f)+(grass?2:9))return !grass||a>P.pick(P.TM,s,i,f)-2||P.ice&&noiseIce(P,u,z);
  return steep(b,d,grass?.7:.5)}
 const noiseIce=(P,u,z)=>P.n2(u/26,z/34,71)<.56; // na zaspach pod ścianami lodu kępy stoją płatami
 function deep(p){const v=at(p,l1);if(!v)return 0;const P=v.P,u=P.seat(l1.x,l1.z),s=u>0?1:0,a=Math.abs(u),m=P.pick(P.TM,s,P.row[0],P.row[1])-3,x=P.pick(P.TR,s,P.row[0],P.row[1])+4;let k=a>m&&a<x?Math.min(a-m,x-a)+.1:0;
  for(const q of posts(v,l1.z)){const r=q[4]+2,e=Math.hypot(l1.x-q[0],l1.z-q[1]);if(e<r)k=Math.max(k,r-e)}return k}
 /* ——— klatka: budowa w plastrach czasu, zwalnianie, znacznik, nazwa ——— */
 const BUILD=14000,DROP=21000;
 function update(){
  for(const v of list){const b=v.b,off=gone(b),D=H.pos.distanceTo(q.copy(b.ctr).addScaledVector(v.n,b.R));v.D=D;
   v.mark??=mark?.(SITES[b.n].name,V());
   if(v.mark){v.mark.o.consumed=off||F.near!==b&&F.landed!==b||D<900||D>8000;if(!v.mark.o.consumed&&v.P)v.mark.pos.copy(b.ctr).addScaledVector(v.n,v.P.R0+60);else if(!v.P)v.mark.o.consumed=true}
   if(v.view&&(D>DROP||off&&!F.planets.includes(b))){v.view.dispose();v.view=null;v.seen=false}
   if(D>3200)v.told=false;
   if(off){if(v.view)v.view.grp.visible=false;continue}
   if(D<BUILD+4000&&!v.P)plan(v);
   if(D<BUILD&&!v.view){v.view=valleyView(v.P,v.X,(b,d)=>{const s=b.pits;b.pits=null;const r=land(b,d);b.pits=s;return r},G);v.view.grp.visible=false;G.scene.add(v.view.grp);v.view.place();v.view.grp.updateMatrixWorld(true);v.t0=S.t;v.built=0}
   const w=v.view;if(!w)continue;
   if(w.it){const t=performance.now(),lim=D<1600?9:D<5000?4:2.2;let r;do{r=w.it.next()}while(!r.done&&performance.now()-t<lim);const e=performance.now()-t;v.built+=e;v.slice=Math.max(v.slice||0,e);if(r.done)w.it=null}
   w.grp.visible=!w.it||D<1600;if(!w.ctr||!w.ctr.equals(b.ctr)){w.ctr=b.ctr.clone();w.place()}
   if(!v.told&&S.mode==='free'&&!S.over){const e=at(H.pos,l1);if(e===v&&inside(v)&&Math.abs(l1.z)<v.P.D.L/2-60&&l1.y<150){v.told=true;G.msg(v.P.D.name,v.P.D.sub)}}}
  // odrzut, dobieg i lądowanie przesuwają bohatera poza walk(): nie zostaje w skale
  const v=by(F.landed||{});if(v&&F.ja<.05&&F.lb>=1&&at(H.pos,l1)===v){const r=BODY*Math.max(1,S.grow||1);l1.y-=FEET;c0.copy(l1);const R=H.pos.distanceTo(v.b.ctr);if(slide(v,c0,r)&&!stuck(v,c0,r))world(v,c0.x,c0.z,R,H.pos)}}
 // tablice obu miejsc w tle po starcie, żeby pierwsze pytanie o wysokość w okolicy nie liczyło ich w klatce lotu
 let idle=list.slice();const warm=()=>{const v=idle.shift();if(!v)return;if(!gone(v.b))plan(v);setTimeout(warm,400)};setTimeout(warm,2500);
 const state=b=>{const v=b.dolina;return v&&{ready:!!v.view&&!v.view.it,plan:!!v.P,ms:v.ms,built:v.built,slice:v.slice,D:v.D,meshes:v.view?.grp.children.length||0,posts:v.X?.posts.length,inst:v.X&&Object.fromEntries(Object.entries(v.X.inst).map(([k,a])=>[k,a.length]))}};
 return {list,over,feetOf,walk,flight,bed,probe,cast,steep,eye,taken,deep,update,corridor,plan:b=>b.dolina&&plan(b.dolina),props:b=>b.dolina&&(plan(b.dolina),b.dolina.X),state,contact:(p,r=.5)=>{const v=at(p,l1);return v?contact(v,l1.x,l1.z,l1.y,r,0,0,true):0},group:b=>{const w=b.dolina?.view;return w?.grp.visible?w.grp:undefined}}
}
