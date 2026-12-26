/* STRAŻNICY GWIAZDOZBIORÓW: warstwowy aktor bez miksera. Dane postaci: motion/guardian-cast.js, szkielety: tools/blender/rig_guardian.py.
   Kości mają w spoczynku obrót zerowy, więc wszystkie kąty są wokół osi modelu: x+ pochylenie w przód, y+ w lewo (ku +x), z+ przechył w prawo.
   Warstwy: postawa + oddech + ciężar (miednica nad stopami) + spojrzenie (głowa pierwsza, tułów później) + gesty z kluczami;
   każda kość ma własną sprężynę (dłoń i broń domykają ruch po ramieniu). Nogi: IK do stóp przyklejonych do posadzki,
   obrót do bohatera krokami. Tkaniny i ogony: sprężyny z bezwładnością. */
import * as T from 'three';
import {CAST} from './guardian-cast.js';
const D=Math.PI/180,TAU=Math.PI*2,clamp=T.MathUtils.clamp,damp=T.MathUtils.damp,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion(),UP=V(0,1,0),RT=V(1,0,0);
const e=new T.Euler(0,0,0,'YXZ'),q1=Q(),q2=Q(),m1=new T.Matrix4(),v1=V(),v2=V(),v3=V(),ax=V(),ay=V(),az=V(),X=V(),K=V(),H=V(),A=V(),pol=V();
// obrót, którego oś y idzie wzdłuż d, a z leży po stronie pole
function basis(out,d,pole){ay.copy(d).normalize();az.copy(pole).addScaledVector(ay,-pole.dot(ay)).normalize();ax.crossVectors(ay,az);return out.setFromRotationMatrix(m1.makeBasis(ax,ay,az))}

export function guardian(gltf,id){
 const C=CAST[id],B={},order=[];
 gltf.scene.traverse(o=>{if(o.isBone){const b=B[o.name]={n:o.name,o,r:o.position.clone(),p:B[o.parent?.name]||null,x:[0,0,0],v:[0,0,0],t:[0,0,0],Q:Q(),P:V(),dy:0,w:C.omega?.[o.name]||C.w||9};order.push(b)}});
 for(const b of order){b.M=b.r.clone();if(b.p)b.M.add(b.p.M)} // położenia spoczynkowe w układzie modelu
 let seed=7;for(const c of id)seed=(seed*31+c.charCodeAt(0))%2147483647;
 const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,pick=(l,not)=>{let k=(rnd()*l.length)|0;if(l.length>1&&l[k]===not)k=(k+1)%l.length;return l[k]};
 const add=(n,x,y,z,k=1)=>{const b=B[n];if(b){b.t[0]+=x*k;b.t[1]+=y*k;b.t[2]+=z*k}};
 const pose=(p,k)=>{if(p&&Math.abs(k)>1e-4)for(const n in p)if(n!=='@foot')add(n,p[n][0],p[n][1],p[n][2],k)};
 // ── nogi ──
 const legs=(C.legs||[]).map((l,i)=>{
  const [th,sh,ft,hk]=l.b.map(n=>B[n]),L={...l,i,th,sh,ft,hk,prop:!th,rest:ft.M.clone(),pp:0};if(!th)return L;
  const an=hk||ft;L.a=V().subVectors(sh.M,th.M);L.c=V().subVectors(an.M,sh.M);L.la=L.a.length();L.lc=L.c.length();L.pole=V(0,0,l.bend||1);
  const ha=V().subVectors(an.M,th.M);L.off=L.a.clone().addScaledVector(ha,-L.a.dot(ha)/ha.lengthSq()); // naturalne wychylenie kolana z modelu
  L.qa=basis(Q(),L.a,L.pole).invert();L.qc=basis(Q(),L.c,L.pole).invert();L.hv=hk?V().subVectors(hk.M,ft.M):null;
  if(l.plant){L.rest.set(...l.plant);L.pp=l.pitch*D}return L});
 const real=legs.filter(l=>!l.prop),pivot=V();for(const l of real)pivot.addScaledVector(l.rest,1/real.length);pivot.y=0;
 const feet=legs.map(()=>({yaw:0,from:0,to:0,t:1,dur:1,lift:0,pitch:0,jx:0,jz:0,fx:0,fz:0,tx:0,tz:0,ax:0,ay:0,az:0,ap:0}));
 const legBones=new Set(legs.flatMap(l=>[l.th,l.sh,l.ft,l.hk].filter(Boolean))),under=new Set();
 for(const b of order)if(b.p&&(legBones.has(b.p)||under.has(b.p))&&!legBones.has(b))under.add(b);
 const upper=order.filter(b=>!legBones.has(b)&&!under.has(b)),held=new Set(C.reach?C.reach.b.slice(0,3):[]);
 const cloth=(C.cloth||[]).map(c=>({...c,b:B[c.n],x:[0,0,0],v:[0,0,0]}));for(const c of cloth)c.b.cloth=true;
 // ── stan ──
 let yaw=0,yawV=0,goal=0,hurry=0,queue=[],turning=0,idleStep=8+rnd()*10,clock=rnd()*20,near=false,skip=0,conv=0,lis=0,gw=0,sw=0;
 let breath=rnd()*TAU,side=1,shiftT=3+rnd()*4,act=null,actT=0,last=null,wait=1.5+rnd()*2,wasTalk=false,glT=2+rnd()*3,glY=0,glP=0,glH=0,gY=0,gP=0,holdT=0;
 const off=V(),offV=V(),offT=V(),layer=w=>({getEffectiveWeight:w});
 const actions={Rest:layer(()=>Math.max(0,1-gw-sw)),Greet:layer(()=>gw),Speak:layer(()=>sw),Listen:layer(()=>sw*lis)};
 const start=a=>{act=a;actT=0};
 // klucze gestu; brak kości w kluczu = poza neutralna. '@foot': [[stopa, bok, wysokość, przód, pochylenie], ...]
 function keys(a,t,k){
  const L=a.k;let i=0;while(i<L.length&&L[i][0]<=t)i++;const p=i?L[i-1]:null,n=L[i]||null,u=ss(p?p[0]:0,n?n[0]:a.d,t);
  for(const [s,w] of [[p,(1-u)*k],[n,u*k]])if(s){pose(s[1],w);for(const f of s[1]['@foot']||[]){const F=feet[f[0]];F.ax+=f[1]*w;F.ay+=f[2]*w;F.az+=f[3]*w;F.ap+=f[4]*w}}
 }
 // ── obrót krokami: każda stopa po łuku na nowy kierunek, tułów dogania środek stóp ──
 function steps(dt,want,talk){
  const S=C.turn;if(!S)return;
  if(!queue.length&&feet.every(f=>f.t>=1)){
   const err=wrap(want-goal),thr=turning>0?.12:talk?S.thr*.6:S.thr;turning-=dt;
   if(Math.abs(err)>thr){{hurry=ss(.8,2,Math.abs(err));const m=S.max*(1+.8*hurry);goal+=clamp(err,-m,m)}queue=(err>0?S.left:S.right).slice();turning=.5}
   else if((idleStep-=dt)<0&&!talk&&!act){idleStep=14+rnd()*16;queue=[real[(rnd()*real.length)|0].i];hurry=0} // od czasu do czasu poprawia stopę
  }
  if(queue.length&&feet.every(f=>f.t>=S.gap*(1-.2*hurry))){const f=feet[queue.shift()];f.from=f.yaw;f.to=goal;f.t=0;f.dur=S.dur*(.92+.16*rnd())*(1-.34*hurry);f.fx=f.jx;f.fz=f.jz;f.tx=(rnd()-.5)*S.jit;f.tz=(rnd()-.5)*S.jit}
  let sum=0;
  for(const f of feet)if(f.t<1){f.t=Math.min(1,f.t+dt/f.dur);const u=clamp((f.t-.24)/.66,0,1),s=u*u*u*(u*(6*u-15)+10),far=Math.min(1,.45+Math.abs(wrap(f.to-f.from))*1.6);
   f.yaw=f.from+wrap(f.to-f.from)*s;f.jx=f.fx+(f.tx-f.fx)*s;f.jz=f.fz+(f.tz-f.fz)*s;f.lift=S.lift*far*Math.pow(4*u*(1-u),1.6);
   f.pitch=(ss(0,.3,u)*(1-ss(.35,.8,u))*S.toe-ss(.6,.85,u)*(1-ss(.9,1,u))*S.heel)*D*far}
  for(const l of real)sum+=wrap(feet[l.i].yaw-yaw);
  const k=(S.body||5.5)*(1+.35*hurry);yawV+=(sum/real.length*k*k-2*k*yawV)*dt;yaw+=yawV*dt;
 }
 // cel stopy w układzie modelu; q1 zostaje obrotem stopy względem tułowia
 function aim(L){const f=feet[L.i];q1.setFromAxisAngle(UP,f.yaw-yaw);X.set(L.rest.x+f.jx+f.ax-pivot.x,0,L.rest.z+f.jz+f.az-pivot.z).applyQuaternion(q1);X.x+=pivot.x;X.z+=pivot.z;X.y=L.rest.y+f.lift+f.ay;return f}
 function solve(L){
  const f=aim(L),turn=(f.yaw-yaw)*.55,pitch=f.pitch+f.ap*D;L.ft.Q.copy(q1).multiply(q2.setFromAxisAngle(RT,pitch+L.pp));
  if(pitch>0&&L.toe)X.y+=Math.sin(pitch)*L.toe;                    // pięta w górę: staw przetacza się nad palcami
  if(L.prop){L.ft.P.copy(X);return}
  if(L.hk){L.hk.Q.copy(q1).multiply(q2.setFromAxisAngle(RT,pitch*.5));A.copy(L.hv).applyQuaternion(L.hk.Q).add(X)}else A.copy(X);
  H.copy(L.th.r).applyQuaternion(L.th.p.Q).add(L.th.p.P);
  let d=v1.subVectors(A,H).length();// miękkie dojście do wyprostu: kolano nigdy nie przeskakuje przez wyprost, resztę bierze niewidoczne wydłużenie o 1–3%
  const full=L.la+L.lc,r=d/full,st=r>.94?r/(.94+.055*(1-Math.exp((.94-r)/.055))):1,la=L.la*st,lc=L.lc*st;v1.normalize();
  const c=clamp((la*la+d*d-lc*lc)/(2*la*d),-1,1),h=la*Math.sqrt(1-c*c);
  // kolano: naturalne wychylenie z modelu z przewagą przodu (stały kierunek, bez obrotu w trakcie zginania)
  q2.setFromAxisAngle(UP,turn);pol.copy(L.pole).multiplyScalar(.05).add(L.off).applyQuaternion(q2);pol.addScaledVector(v1,-pol.dot(v1)).normalize();
  K.copy(H).addScaledVector(v1,c*la).addScaledVector(pol,h);A.copy(H).addScaledVector(v1,d);v2.copy(L.pole).applyQuaternion(q2);
  basis(L.th.Q,v3.subVectors(K,H),v2).multiply(L.qa);L.th.P.copy(H);basis(L.sh.Q,v3.subVectors(A,K),v2).multiply(L.qc);L.sh.P.copy(K);
  if(L.hk){L.hk.P.copy(A);L.ft.P.copy(A).sub(v3.copy(L.hv).applyQuaternion(L.hk.Q))}else L.ft.P.copy(A);
 }
 const put=b=>{if(b.p){q1.copy(b.p.Q).invert();b.o.quaternion.copy(q1).multiply(b.Q);b.o.position.subVectors(b.P,b.p.P).applyQuaternion(q1)}else{b.o.quaternion.copy(b.Q);b.o.position.copy(b.P)}b.o.quaternion.normalize()};
 const low=C.low&&{b:C.low.b.map(n=>B[n]),tip:V(...C.low.tip),y:C.low.y};
 const fk=b=>{b.Q.setFromEuler(e.set(b.x[0]*D,b.x[1]*D,b.x[2]*D,'YXZ'));if(b.p){b.Q.premultiply(b.p.Q);b.P.copy(b.r).applyQuaternion(b.p.Q).add(b.p.P)}else b.P.copy(b.r).add(off);b.P.y+=b.dy};
 // dłoń trzymająca stojący rekwizyt (kostur): ramię dochodzi do niego IK
 const grip=C.reach&&(()=>{const [a,f,h,s]=C.reach.b.map(n=>B[n]),r=V().subVectors(h.M,s.M),La=V().subVectors(f.M,a.M),Lf=V().subVectors(h.M,f.M),pl=V(...C.reach.pole),qa=basis(Q(),La,pl).invert(),qf=basis(Q(),Lf,pl).invert(),la=La.length(),lf=Lf.length(),oo=V().subVectors(h.M,a.M),k=La.clone().addScaledVector(oo,-La.dot(oo)/oo.lengthSq()).normalize();
  return ()=>{A.copy(r).applyQuaternion(s.Q).add(s.P);H.copy(a.r).applyQuaternion(a.p.Q).add(a.p.P);let d=v1.subVectors(A,H).length();const g=clamp(d/((la+lf)*.999),1,1.15),l1=la*g,l2=lf*g;d=Math.min(d,(l1+l2)*.9999);v1.normalize();const c=clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1);
   pol.copy(k).applyQuaternion(a.p.Q);pol.addScaledVector(v1,-pol.dot(v1)).normalize();K.copy(H).addScaledVector(v1,c*l1).addScaledVector(pol,l1*Math.sqrt(1-c*c));v2.copy(pl).applyQuaternion(a.p.Q);
   A.copy(H).addScaledVector(v1,d);basis(a.Q,v3.subVectors(K,H),v2).multiply(qa);a.P.copy(H);basis(f.Q,v3.subVectors(A,K),v2).multiply(qf);f.P.copy(K);h.Q.copy(s.Q);h.P.copy(A);put(a);put(f);put(h);
   for(const b of upper)if(b.p===f&&b!==h){fk(b);put(b)}}})();
 function frame(dt,yawIn,pitchIn,focus,talking,mode){
  clock+=dt;const listen=talking&&mode==='listen';
  conv=damp(conv,+talking,4.5,dt);lis=damp(lis,+listen,3.2,dt);sw=damp(sw,+talking,7,dt);
  for(const b of order)b.t[0]=b.t[1]=b.t[2]=0;for(const f of feet){f.gx=f.ax;f.gy=f.ay;f.gz=f.az;f.gp=f.ap;f.ax=f.ay=f.az=f.ap=0}
  // gesty: mówi / słucha / powitanie / drobne czynności w spoczynku (bez widza wolniejsze)
  if(talking&&!wasTalk&&!act)wait=.15;wasTalk=talking;
  if(act){actT+=dt*(act===C.greet||talking?1:.62+.38*focus);if(actT>=act.d){last=act;act=null;wait=talking?(listen?2.2+rnd()*3:.12+rnd()*.7):(C.pause||5)*(1+rnd())*(1.7-.7*focus)}}
  else if((wait-=dt)<0&&!queue.length)start(pick(talking?(listen?C.nods:C.talk):C.idle,last));
  if(act)keys(act,actT,1);
  const fk1=1-Math.exp(-16*dt);for(const f of feet){f.ax=f.gx+(f.ax-f.gx)*fk1;f.ay=f.gy+(f.ay-f.gy)*fk1;f.az=f.gz+(f.az-f.gz)*fk1;f.ap=f.gp+(f.ap-f.gp)*fk1;if(f.ay<1e-4)f.ax*=.9}
  gw=act===C.greet?ss(0,.24,actT)*(1-ss(act.d-.5,act.d,actT))*(1-sw):damp(gw,0,9,dt);
  pose(C.stance,1);pose(C.speak,conv*(1-lis));pose(C.listen,conv*lis);
  // oddech: wdech krótszy niż wydech; w rozmowie szybszy i płytszy
  const R=C.breath;breath=(breath+dt*R.rate*(1+.25*conv))%TAU;const air=breath<2.4?ss(0,2.4,breath):1-ss(2.4,6,breath),br=(air-.45)*(1-.25*conv);pose(R.p,br);for(const n in R.y||{})B[n].dy=R.y[n]*br;
  // ciężar: miednica wędruje nad jedną nogę, biodro i barki w kontrze; przed krokiem nad nogę podporową
  offT.set(0,-(C.crouch||0),0);let up=null;for(const l of real){const f=feet[l.i];if(f.t<.86||f.ay>.02)up=l}
  if(C.shift){const S=C.shift;if((shiftT-=dt)<0){shiftT=S.every*(.7+rnd()*.8);side=Math.sign(side)*(rnd()<.8?-1:1)*(.45+.55*rnd())}
   let s=side*(1-.35*conv);if(up){s=(up.rest.x>pivot.x?-1:1)*S.carry;if(real.length>3)offT.z-=Math.sign(up.rest.z-pivot.z)*S.x*.5;offT.y-=C.turn.dip}
   offT.x+=s*S.x;pose(S.p,0);for(const n in S.p)add(n,S.p[n][0]*Math.abs(s),S.p[n][1]*s,S.p[n][2]*s)}
  // spojrzenie: skok wzroku, utrzymanie, zerknięcie w bok (w mowie częściej, w słuchaniu wcale)
  if(!act||talking)glT-=dt;if(glT<0){glT=(talking?2.8:3.5)+rnd()*4;glH=.7+rnd()*(talking?.5:1.8);glY=(rnd()<.5?-1:1)*(talking?10+rnd()*8:12+rnd()*16);glP=-4+rnd()*9}
  glH-=dt;const L=C.look,gl=glH>0&&(!act||talking)?(1-focus)*(1-conv)+conv*(1-lis)*.8:0,yd=yawIn/D,seen=1-ss(100,130,Math.abs(yd));
  const tY=clamp(yd,-L.max,L.max)*focus*(C.turn?1:seen)+glY*gl,tP=clamp(-pitchIn/D,L.p[0],L.p[1])*focus*(C.turn?1:seen)+glP*gl;
  if((holdT-=dt)<0||Math.abs(tY-gY)>5||Math.abs(tP-gP)>4){gY=tY;gP=tP;holdT=.35+rnd()*.6}
  const lk=clamp(gY,-L.max,L.max);for(const [n,y,p] of L.b)add(n,gP*p,lk*y,lk*y*(L.roll||0));
  for(const b of order)if(!b.cloth&&!legBones.has(b)){const w=b.w;for(let i=0;i<3;i++){b.v[i]+=(w*w*(b.t[i]-b.x[i])-1.9*w*b.v[i])*dt;b.x[i]+=b.v[i]*dt}}
  const y0=yaw;steps(dt,yaw+yawIn,talking);const rate=wrap(yaw-y0)/dt/D,w=C.offW||4.2;
  offV.addScaledVector(v1.subVectors(offT,off).multiplyScalar(w*w).addScaledVector(offV,-2*w),dt);off.addScaledVector(offV,dt);
  // tkaniny, ogony, latarnie: wiszą pionowo (kontra pochylenia rodzica) i spóźniają się za obrotem ciała
  for(let i=0;i<cloth.length;i++){const c=cloth[i],p=c.b.p,W=c.wind||[0,0,0],h=c.hang||0,s=clock*(c.f||1.1)-i*(c.lag||.55),t=c.b.t,k=c.k||26,z=c.z||5;
   t[0]+=W[0]*(Math.sin(s)+.4*Math.sin(s*2.3+1))-p.x[0]*h+(c.drag||0)*Math.abs(rate);t[1]+=W[1]*Math.sin(s*.9+.6)-(c.yaw||0)*rate;t[2]+=W[2]*(Math.sin(s*.83+2)+.35*Math.sin(s*1.9))-p.x[2]*h+(c.roll||0)*rate;
   for(let j=0;j<3;j++){c.v[j]+=((t[j]-c.x[j])*k-z*c.v[j]-(c.inertia||0)*p.v[j]*6)*dt;c.b.x[j]=c.x[j]=clamp(c.x[j]+c.v[j]*dt,-(c.lim||28),c.lim||28)}}
 }
 function apply(){
  for(const b of upper)fk(b);
  // stopa nie może stracić podłoża: gdy noga nie sięga, cała postać siada niżej
  let drop=0;for(const L of real){aim(L);if(L.hk)X.add(v1.copy(L.hv).applyQuaternion(q1));H.copy(L.th.r).applyQuaternion(L.th.p.Q).add(L.th.p.P);
   const len=(L.la+L.lc)*(1+((L.stretch||1)-1)*.7)*.998,h2=(X.x-H.x)**2+(X.z-H.z)**2;drop=Math.max(drop,H.y-X.y-Math.sqrt(Math.max(1e-6,len*len-h2)))}
  if(drop>0){drop=Math.min(drop,.12);for(const b of upper)b.P.y-=drop}
  // długi ogon nie wchodzi w podłogę, także gdy ciało siada na szeroko rozstawionych łapach: nasada unosi się o tyle, ile brakuje
  if(low)for(let i=0;i<6;i++){const q=low.b.at(-1),miss=low.y-v1.copy(low.tip).applyQuaternion(q.Q).add(q.P).y;if(miss<.002)break;const a=low.b[0].x;a[0]=Math.min(60,a[0]+miss*150);for(const b of low.b)fk(b)}
  for(const b of upper)if(!held.has(b.n)&&!held.has(b.p?.n))put(b);
  for(const L of legs){solve(L);if(L.th){put(L.th);put(L.sh)}if(L.hk)put(L.hk);put(L.ft)}
  if(grip)grip();
  for(const b of order)if(under.has(b)){fk(b);put(b)}
  if(api.root){const p=api.pivot,c=Math.cos(yaw),n=Math.sin(yaw);api.root.rotation.y=yaw;api.root.position.set(p.x-p.x*c-p.z*n,0,p.z+p.x*n-p.z*c)}
 }
 const api={actions,id,turns:!!C.turn,fit:C.fit[0],root:null,pivot:V(),feet,legs,bones:B,get yaw(){return yaw},get stepping(){return feet.some(f=>f.t<1)},get act(){return act},
  // w: obiekt skalujący w grze, m: model; rozmiar i podeszwa z danych, osią obrotu jest środek stóp
  mount(w,m){const F=C.fit;w.scale.setScalar(F[0]);m.position.set(F[1],F[2],F[3]);api.root=w;api.pivot.copy(pivot).add(m.position).multiplyScalar(w.scale.x);api.pivot.y=0},
  // d: odległość w wysokościach postaci, turn: kąt do celu względem tułowia, mode: 'talk' | 'listen'
  npc(dt,d,talking,turn,pitch,mode){
   if(dt<=0)return;
   if(d>30&&!talking){near=false;skip=0;return}                    // za daleko, by ruch był widoczny
   if(d>4&&!talking){skip+=dt;if(skip<1/30)return;dt=skip;skip=0} // dalej niż 4 h wystarcza 30 Hz
   if(!near&&d<3){near=true;start(C.greet)}if(d>3.7)near=false;
   const want=yaw+turn,n=Math.min(6,Math.ceil(dt/.034)),h=Math.min(.2,dt)/n;for(let i=0;i<n;i++)frame(h,wrap(want-yaw),pitch,1-ss(3,7,d),talking,mode);
   apply()
  }};
 return api
}
