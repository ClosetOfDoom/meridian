import * as T from 'three';
import {surfaceMaterial} from './nova-blade.js';
/* SŁONECZNE PĘKNIĘCIE (F.rupture): rozwinięcie cięcia wznoszącego (G). Stuknięcie G działa jak dotąd; gdy G jest nadal wciśnięte
   w chwili cięcia, ostrze rozcina grunt: żarząca się szczelina biegnie po powierzchni planety, a za jej czołem wybijają się nieregularne,
   roztopione skały, na końcu największa. Obrażenia idą razem z czołem: cel obrywa raz, dopiero gdy wybuch dojdzie do niego.
   Droga idzie po narysowanym gruncie i krzywiźnie planety (kolejne kroki styczne, wysokość z F.floorAt), kończy się na wodzie i na ścianie.
   Wszystko z puli: jedna wstęga i trzy siatki instancji, geometria szczeliny dopisywana w miarę biegu, bez alokacji i bez przestoju. */
export const RUPTURE={len:128,step:2.1,v0:62,v1:138,cd:7,dmg:4,last:6.5,life:11};
const N=64,COL=9,WIDE=12,ARM=.56,CAP=44,clamp=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// dwa ramiona szczeliny: rozchodzą się tuż za bohaterem, obiegają oś ciosu i schodzą się w miejscu ostatniego wybuchu (ta sama funkcja w shaderze)
const arm=(s,L)=>ARM*Math.pow(Math.max(0,Math.sin(Math.PI*clamp(s/L,0,1))),.7);
// ciemny, świeżo wyrwany materiał: żar ma być najjaśniejszy na ekranie, a nie sama skała
const ROCK={rock:0x241b18,sand:0x3a2417,snow:0x4a5a66,ice:0x4c7382,foliage:0x231a13,water:0x241b18};
function spike(seed){ // nieregularny odłamek: pięć ścian, zwężenie, krzywy czubek; podstawa pod gruntem
 let s=seed*7919;const r=()=>{s=s*16807%2147483647;return s/2147483647},P=[],K=5,rows=[[-.3,1.05],[.18,.92],[.52,.62],[.8,.3]],ring=rows.map(([y,w],j)=>Array.from({length:K},(_,i)=>{const a=(i+.55*r())/K*6.283,q=w*(.72+.5*r());return [Math.cos(a)*q+(j>1?.12*(j-1)*(r()-.3):0),y+(j?.1*(r()-.5):0),Math.sin(a)*q*.8]})),tip=[.22*(r()-.4),1,.2*(r()-.5)];
 for(let j=0;j<3;j++)for(let i=0;i<K;i++){const a=ring[j][i],b=ring[j][(i+1)%K],c=ring[j+1][i],d=ring[j+1][(i+1)%K];P.push(...a,...c,...b,...b,...c,...d)}
 for(let i=0;i<K;i++)P.push(...ring[3][i],...tip,...ring[3][(i+1)%K]);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.computeVertexNormals();return g}
const NOISE=`float rh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float rn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rh(i),rh(i+vec2(1,0)),f.x),mix(rh(i+vec2(0,1)),rh(i+vec2(1,1)),f.x),f.y);}`;
export function solarRupture(G,F){
 const {scene,H,S}=G,V=()=>new T.Vector3(),root=new T.Group();root.name='SolarRupture';root.visible=false;scene.add(root);
 // ——— szczelina ———
 const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(N*COL*3),3).setUsage(T.DynamicDrawUsage),inf=new T.BufferAttribute(new Float32Array(N*COL*2),2).setUsage(T.DynamicDrawUsage),ix=[];
 for(let i=0;i<N-1;i++)for(let j=0;j<COL-1;j++){const a=i*COL+j,b=a+COL;ix.push(a,b,a+1,a+1,b,b+1)}geo.setIndex(ix);geo.setAttribute('position',pos);geo.setAttribute('inf',inf);
 const U={uF:{value:0},uA:{value:0},uSeed:{value:0},uL:{value:100},uCold:{value:new T.Color(.03,.022,.02)}};
 const crack=new T.Mesh(geo,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5,
  blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:`attribute vec2 inf;varying vec2 vI;void main(){vI=inf;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float uF,uA,uSeed,uL;uniform vec3 uCold;varying vec2 vI;${NOISE}
  void main(){float s=vI.x,v=vI.y,ahead=uF-s;if(ahead<0.)discard;
   float age=uA-0.;float open=smoothstep(0.,14.,ahead),taper=smoothstep(0.,7.,s)*(1.-smoothstep(uL-3.,uL+1.,s)*.4);
   float sg=v<0.?-1.:1.,off=${ARM}*pow(max(0.,sin(3.14159*clamp(s/uL,0.,1.))),.7),jag=(rn(vec2(s*.42,uSeed+sg*3.))-.5)*.26+(rn(vec2(s*1.7,uSeed+4.+sg))-.5)*.10,d=abs(v-sg*off-jag);
   float w=(.022+.05*rn(vec2(s*.8,uSeed+9.+sg)))*open*taper;
   float main_=1.-smoothstep(w*.35,w+.008,d);
   float r=1.-abs(2.*rn(vec2(s*.33+v*3.2,v*5.6-s*.17+uSeed))-1.),br=smoothstep(.90,.985,r)*(1.-smoothstep(.10,.34,d))*(1.-smoothstep(.8,1.,abs(v)))*smoothstep(4.,20.,ahead)*taper;
   float cool=exp(-uA*.42),front=exp(-ahead*.10);
   float m=max(main_,br*.75),pulse=.82+.18*sin(uA*5.-s*.35);
   vec3 hot=mix(vec3(.9,.07,.004),vec3(1.,.42,.07),clamp(cool*1.5,0.,1.));hot=mix(hot,vec3(1.,.8,.45),clamp(front*1.2+main_*cool*.3,0.,1.));
   float halo=exp(-d*15.)*(cool*.30+front*.45)*taper*open;
   float gone=1.-smoothstep(.72,1.,uA/${RUPTURE.life.toFixed(1)});
   vec3 c=hot*m*(1.15*cool+.6*front+.10)*pulse+vec3(1.,.26,.03)*halo;float a=clamp(m*.92+br*.1+exp(-d*11.)*.22*open,0.,.94);
   c=c*gone+uCold*a*gone;a*=gone;if(a<.004&&c.r<.004)discard;gl_FragColor=vec4(c,a);}`}));
 crack.frustumCulled=false;crack.renderOrder=3;crack.name='RuptureCrack';root.add(crack);
 // ——— skały ———
 const mat=new T.MeshStandardMaterial({color:0xffffff,roughness:.86,metalness:.04,flatShading:true}),time={value:0};
 mat.onBeforeCompile=s=>{s.uniforms.uNow=time;
  s.vertexShader='attribute vec3 hot;varying vec3 vHot;varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvHot=hot;vP=position;');
  s.fragmentShader=`uniform float uNow;varying vec3 vHot;varying vec3 vP;${NOISE}\n`+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   {float age=max(0.,uNow-vHot.x),cool=exp(-age*vHot.z),low=1.-smoothstep(-.1,.95,vP.y);
    float n=rn(vP.xy*3.1+vHot.y*17.)*.6+rn(vP.zy*6.7-vHot.y*9.)*.4,vein=smoothstep(.10,.0,abs(n-.5));
    float h=clamp(cool*(.35+1.1*low)+vein*cool*1.4-(1.-cool)*.35,0.,1.6);
    totalEmissiveRadiance+=mix(vec3(.75,.05,.003),mix(vec3(1.,.20,.012),vec3(1.,.40,.06),clamp(h-.75,0.,1.)),clamp(h*1.5,0.,1.))*h*h*.8;
    diffuseColor.rgb*=mix(1.,.45,low*.7);}`)};mat.customProgramCacheKey=()=>'rupture1';
 const kinds=[1,2,3].map(k=>{const g=spike(k*13+5),h=new T.InstancedBufferAttribute(new Float32Array(CAP*3),3).setUsage(T.DynamicDrawUsage);g.setAttribute('hot',h);const m=new T.InstancedMesh(g,mat,CAP);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true;m.name='RuptureRock';for(let i=0;i<CAP;i++)m.setColorAt(i,new T.Color(1,1,1));m.count=0;root.add(m);return {m,h,n:0}});
 const rocks=Array.from({length:CAP*3},(_,i)=>({k:i%3,i:i/3|0,on:false,p:V(),q:new T.Quaternion(),ax:V(),l:1,w:1,t:0,hold:3,still:false}));
 // ——— stan ———
 const A={on:false,b:null,t:0,front:0,done:0,len:0,seed:0,mat:'rock',last:-99},P=Array.from({length:N},()=>({p:V(),n:V(),s:0})),burst=[],seen=new Set(),st={casts:0,eruptions:0,hits:0,made:0};
 const d=V(),tg=V(),sd=V(),q=V(),n=V(),c=V(),ax=V(),t1=V(),M=new T.Matrix4(),S3=V(),Q=new T.Quaternion(),UP=new T.Vector3(0,1,0),tint=new T.Color();let turn=0,wob=0,head=0,K=1,rnd=Math.random;
 const level=(b,u)=>(F.floorAt||F.heightAt)(b,u);
 const ready=()=>!!F.landed&&!F.swim&&!S.over&&S.t-A.last>=RUPTURE.cd&&!(F.ja>6);
 function cast(dir){
  const b=F.landed;if(!ready())return false;const seed=Math.random()*1e6|0;let s=seed;rnd=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
  K=Math.max(1,Math.sqrt(S.grow||1));A.on=true;A.b=b;A.t=0;A.front=0;A.done=0;A.len=RUPTURE.len*K;A.seed=seed%97;A.last=S.t;A.end=false;A.sw=8*K;seen.clear();burst.length=0;for(const r of rocks)r.on=false;for(const k of kinds)k.m.count=0;
  d.copy(H.pos).sub(b.ctr).normalize();tg.copy(dir).addScaledVector(d,-dir.dot(d)).normalize();turn=0;wob=rnd()*20;
  d.addScaledVector(tg,5*K/b.R).normalize();A.dir=(A.dir||V()).copy(tg);A.bok=(A.bok||V()).crossVectors(tg,d).normalize();A.mat=surfaceMaterial(b,d,F);
  // wybuchy: nierówne odstępy i rozmiary, ostatni największy; miejsce poprzeczne w obrębie szczeliny
  let sg=rnd()<.5?-1:1,x=(8+4*rnd())*K;while(x<A.len-15*K){const u=x/A.len;sg=rnd()<.8?-sg:sg;burst.push({s:x,side:sg*(arm(x,A.len)*WIDE+(rnd()-.5)*2.4)*K,z:(.62+.55*u)*(.7+.65*rnd()),fired:false,last:false});x+=(5.5+10*rnd()*rnd()+3*rnd())*K}
  burst.push({s:A.len-2*K,side:0,z:2.05,fired:false,last:true});
  U.uSeed.value=A.seed;U.uA.value=0;U.uF.value=0;U.uL.value=A.len;geo.setDrawRange(0,0);root.visible=true;root.position.copy(b.ctr);st.casts++;
  F.combat?.kick(tg,1.1);return true}
 // kolejny przekrój szczeliny: krok styczny po planecie, lekko błądzący kurs, wysokość gruntu w pięciu punktach;
 // kurs łagodnie wraca do linii celowania (A.bok = jej bok): bez tego dryf sięgał 20 j. i cel stojący na wprost bywał omijany
 function grow(){
  const b=A.b,i=A.done,e=P[i],ds=A.len/(N-1);
  if(i){turn+=((Math.sin(i*.37+wob)+.6*Math.sin(i*.91+wob*2.3))*.05-turn*.12);const an=turn*.16-d.dot(A.bok)*b.R/K*.0012-tg.dot(A.bok)*.03;sd.crossVectors(tg,d);tg.addScaledVector(sd,an).normalize();d.addScaledVector(tg,ds/b.R).normalize();tg.addScaledVector(d,-tg.dot(d)).normalize()}
  const h=level(b,d);e.p.copy(d).multiplyScalar(h);e.n.copy(d);e.s=i*ds;
  // woda gasi pęknięcie; ściana albo przepaść je zatrzymuje
  const wet=b.sea!==undefined&&b.seaQ&&F.tH&&(F.tH(b,d)-b.sea)*b.R<=.1,wall=i&&Math.abs(e.p.length()-P[i-1].p.length())>ds*2.4;
  sd.crossVectors(tg,d).normalize();const wide=WIDE*K;
  for(let j=0;j<COL;j++){const v=j/(COL-1)*2-1,o=(i*COL+j);q.copy(d).addScaledVector(sd,v*wide/b.R).normalize();const r=j===(COL>>1)?h:level(b,q),lift=Math.abs(r-h)>2.5*K?h:r;q.multiplyScalar(lift+.10);pos.setXYZ(o,q.x,q.y,q.z);inf.setXY(o,e.s,v)}
  A.done++;pos.needsUpdate=inf.needsUpdate=true;
  if(wet||wall){A.end=true;A.len=e.s;U.uL.value=e.s;for(let k=burst.length-1;k>=0;k--)if(burst[k].s>e.s&&!burst[k].last)burst.splice(k,1);const l=burst[burst.length-1];l.s=e.s;if(wet)l.wet=true;if(e.s<14*K)l.z=1}}
 function at(s,o,no){const ds=A.len/(N-1),x=clamp(s/((P[1].s-P[0].s)||ds),0,A.done-1),i=Math.min(A.done-1,x|0),j=Math.min(A.done-1,i+1);o.copy(P[i].p).lerp(P[j].p,x-i);no.copy(P[i].n).lerp(P[j].n,x-i).normalize();t1.subVectors(P[j].p,P[Math.max(0,i-1)].p);if(t1.lengthSq()<1e-6)t1.copy(A.dir);return t1.normalize()}
 // każdy cel raz na całe pęknięcie (seen)
 function wound(q,r,dmg,dir){const h0=seen.size;F.life?.hit(q,r,dmg,dir,seen);for(const t of F.style?.targets(A.len+300)||[])if(!seen.has(t.o)&&t.p.distanceTo(q)<r+t.r){seen.add(t.o);F.style.damage(t,dmg*.8)}st.hits+=seen.size-h0}
 // szczelina rani też w przerwach między wybuchami (do 18 j.): idzie 9 j. za czołem, więc pierwszeństwo mają wybuchy, a ostatnie 26 j. ma końcowy
 function seam(){for(;A.sw<=A.len&&A.sw+9*K<=A.front&&(A.sw<A.len-26*K||burst[burst.length-1]?.fired);A.sw+=5*K){const al=at(A.sw,c,n);ax.copy(al);wound(q.copy(c).add(A.b.ctr).addScaledVector(n,2),5*K,RUPTURE.dmg*(F.style?.mul()||1),ax.clone().addScaledVector(n,.9).normalize())}}
 function erupt(e){
  const b=A.b,z=e.z*K,along=at(e.s,c,n);sd.crossVectors(along,n).normalize();ax.copy(along);
  if(e.side){c.addScaledVector(sd,e.side);const l=level(b,q.copy(c).normalize());if(Math.abs(l-c.length())<4*K)c.setLength(l)}
  // obraz rośnie z odległością szybciej niż pole rażenia (z): dalsze wybuchy mają być widać ponad bohaterem i trafionymi
  const v=z*(e.last?1.5:1.12+.62*clamp(e.s/A.len,0,1));
  const m=e.wet?'water':A.mat,cnt=e.wet?0:e.last?11:3+(rnd()*3.4|0);st.eruptions++;
  for(let k=0;k<cnt;k++){
   const r=rocks[head=(head+1)%rocks.length],ang=rnd()*6.283,rad=(k?1.6+3.4*rnd():0)*z*1.1,main_=k===0;
   r.on=true;r.still=false;r.t=-(k*.012+.02*rnd());r.l=(main_?10+4*rnd():3.2+5.6*rnd())*v*(e.last?1.35:1);r.w=(main_?1.9+.7*rnd():.8+1.1*rnd())*v*(e.last?1.2:1);r.hold=2.3+1.7*rnd()+(e.last?1.2:0);
   r.p.copy(c).addScaledVector(sd,Math.cos(ang)*rad).addScaledVector(ax,Math.sin(ang)*rad*1.25);const h=level(b,q.copy(r.p).normalize());if(Math.abs(h-r.p.length())<4*K)r.p.setLength(h);
   // skały pochylają się w stronę biegu i na zewnątrz wybuchu
   r.ax.copy(n).addScaledVector(ax,.30+.34*rnd()).addScaledVector(sd,Math.cos(ang)*(main_?.12:.52)).addScaledVector(ax,Math.sin(ang)*(main_?.05:.36)).normalize();
   r.q.setFromUnitVectors(UP,r.ax).multiply(Q.setFromAxisAngle(UP,rnd()*6.283));
   const kd=kinds[r.k];kd.h.setXYZ(r.i,time.value+r.t,rnd(),e.last?.42:.6+.4*rnd());kd.h.needsUpdate=true;tint.setHex(ROCK[m]||ROCK.rock).multiplyScalar(.75+.5*rnd());kd.m.setColorAt(r.i,tint);kd.m.instanceColor.needsUpdate=true}
  // świat: cząstki, żar na gruncie, obrażenia, kamera, dźwięk
  const w=c.clone().add(b.ctr),dir=ax.clone().addScaledVector(n,.9).normalize(),vfx=F.vfx,near=.6+.4*Math.min(1,z);
  if(vfx){vfx.flash(c.clone().add(b.ctr).addScaledVector(n,3*v),{size:7*v,life:.11,color:0xff8a28,prio:e.last?3:1,dir});vfx.pulse(w,{intensity:7*near,distance:70*z,color:0xff9038,life:e.last?.5:.24});
   for(let k=0,cn=vfx.count((e.last?64:20)*near,w,5);k<cn;k++){t1.copy(dir).multiplyScalar(.75+rnd()).addScaledVector(sd,(rnd()-.5)*1.3).addScaledVector(ax,(rnd()-.5)*.8);const sp=(20+54*rnd())*Math.sqrt(v),hot=rnd();
    vfx.add.emit(w.x,w.y,w.z,t1.x*sp,t1.y*sp,t1.z*sp,.45+.8*rnd(),(.15+.27*rnd())*near,.35,1,.3+.5*hot,.04+.3*hot*hot,1,rnd()<.4?0:1,1.1,-n.x*62,-n.y*62,-n.z*62,.7)}}
  F.nova?.hits.impact(m,w,ax,n,{power:e.last?1.5:.62*near,scale:z*.8,solarLayer:false});
  if(!e.wet)F.combat?.heat?.onPlanet(b,w,(e.last?6.5:2.6)*z,{along:ax,len:(e.last?7:3.6)*z,life:RUPTURE.life,power:e.last?1.3:1});
  const r=(e.last?9.5:7.5)*z+2*K,dmg=(e.last?RUPTURE.last:RUPTURE.dmg)*(F.style?.mul()||1);q.copy(w).addScaledVector(n,2.5*z);
  // cel w polu końcowego wybuchu czeka na niego ok. 0,1 s i dostaje cios końcowy, nie słabszy pośredni; skrócone pęknięcie rani bez czekania
  const rw=e.last||A.end?r:Math.min(r,A.len-26*K-e.s);if(rw>0)wound(q,rw,dmg,dir);F.solids?.area(q,r,dmg*.6);F.smash?.(q,r*.8,e.last?18:6);
  F.impacts?.emit({id:'pekniecie'+st.eruptions,p:w,dir,normal:n,speed:RUPTURE.v1,power:e.last?1.6:.8,weapon:'rupture',cls:e.last?'charged':e.z>.95?'heavy':'light',material:m,kind:'ground',mass:e.last?2:1,stop:0});
  F.combat?.kick(n,(e.last?1.7:.34)*Math.min(1.4,z),w)}
 function update(dt){
  time.value+=dt;if(!A.on)return;const b=A.b;
  if(!b||F.landed&&F.landed!==b||b.absT>0||b.cutT>0||!F.landed&&H.pos.distanceTo(b.ctr)>b.R*1.6){clear();return}
  root.position.copy(b.ctr);A.t+=dt;
  const sp=(RUPTURE.v0+(RUPTURE.v1-RUPTURE.v0)*ss(0,1,A.front/A.len))*K;A.front=Math.min(A.front+sp*dt,A.len+60);U.uF.value=A.front;U.uA.value=A.t;
  const ds=RUPTURE.len*K/(N-1);while(!A.end&&A.done<N&&(A.done<2||A.done*ds<A.front+ds*2))grow();
  geo.setDrawRange(0,Math.max(0,A.done-1)*(COL-1)*6);
  for(const e of burst)if(!e.fired&&A.front>=e.s){e.fired=true;erupt(e)}
  seam();
  // skały: wybicie z przestrzeleniem, bezruch podczas stygnięcia, drżenie i zapadnięcie
  let live=0;const top=[0,0,0];
  for(const r of rocks){if(!r.on)continue;r.t+=dt;const out=r.hold+1.1;if(r.t>=out){r.on=false;M.makeScale(0,0,0);kinds[r.k].m.setMatrixAt(r.i,M);kinds[r.k].m.instanceMatrix.needsUpdate=true;continue}
   live++;top[r.k]=Math.max(top[r.k],r.i+1);const x=r.t;if(x>.3&&x<r.hold-.3){if(r.still)continue;r.still=true}else r.still=false;
   const u=clamp(x/.13,0,1),up=x<=0?0:x<.3?1+2.2*Math.pow(u-1,3)+1.2*Math.pow(u-1,2):1,sink=ss(r.hold,out,x),tr=x>r.hold-.3?.05*r.w*Math.sin(x*61+r.i):0;
   q.copy(r.p).addScaledVector(r.ax,-r.l*1.12*(1-up)-r.l*1.2*sink*sink).addScaledVector(ax.set(r.ax.z,r.ax.x,r.ax.y),tr);
   M.compose(q,r.q,S3.set(r.w,r.l,r.w));kinds[r.k].m.setMatrixAt(r.i,M);kinds[r.k].m.instanceMatrix.needsUpdate=true}
  kinds.forEach((k,i)=>{k.m.count=Math.max(top[i],0)});
  if(A.t>=RUPTURE.life&&!live)clear()}
 function clear(){A.on=false;root.visible=false;burst.length=0;seen.clear();for(const r of rocks)r.on=false;for(const k of kinds)k.m.count=0;geo.setDrawRange(0,0)}
 return {cast,update,clear,ready,st,A,burst,rocks,root,get cooldown(){return Math.max(0,RUPTURE.cd-(S.t-A.last))}}
}
