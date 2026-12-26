// PANTHEON: wtórna deformacja skóry Lewiatana w shaderze (przed skinningiem, w przestrzeni wiązania).
// Szczęka: wierzchołki żuchwy (maska z rigu, sprawdzona w test/pantheon/rig-view.cjs) obracają się
// wokół zawiasu. Płetwy: kolce dalej od osi kręgosłupa falują wzdłuż stycznej kości, z fazą zależną
// od położenia na ciele i strony (lewa/prawa płetwa nie poruszają się razem).
const HINGE=[0,.015,.2],SLOPE=.35;
const smooth=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
// Naprawa wag modelu: końcówki wąsów i kolców przy głowie miały wagi kości z połowy tułowia (np. Spine22 obok Spine12),
// więc trójkąty rozciągały się przez całe ciało (prosta „kreska” od głowy do ogona). Płaty siatki odcięte takimi
// krawędziami przejmują wagi sąsiedniego wierzchołka z większego płatu.
export const repairWeights=(...a)=>{const it=repairSteps(...a);let r;do r=it.next();while(!r.done);return r.value};
function* repairSteps(geo,idx,jump=4){
 const P=geo.attributes.position,S=geo.attributes.skinIndex,W=geo.attributes.skinWeight,I=geo.index,n=P.count;
 if(!I)return 0;
 const weld=new Map(),rep=new Int32Array(n);
 for(let i=0;i<n;i++){if(!(i&1023))yield;const k=P.getX(i).toFixed(5)+','+P.getY(i).toFixed(5)+','+P.getZ(i).toFixed(5);const w=weld.get(k);if(w===undefined){weld.set(k,i);rep[i]=i}else rep[i]=w}
 const mean=i=>{let a=0,w=0;for(let k=0;k<4;k++){const q=W.getComponent(i,k);a+=idx[S.getComponent(i,k)]*q;w+=q}return a/(w||1)};
 let fixed=0;
 for(let pass=0;pass<4;pass++){
  const m=new Float32Array(n);for(let i=0;i<n;i++){if(!(i&4095))yield;m[i]=mean(i)}
  const par=new Int32Array(n);for(let i=0;i<n;i++)par[i]=rep[i];
  const find=x=>{while(par[x]!==x){par[x]=par[par[x]];x=par[x]}return x};
  const bad=[];
  for(let i=0;i<I.count;i+=3)for(let e=0;e<3;e++){
   if(!e&&!(i%6144))yield;
   const a=rep[I.getX(i+e)],b=rep[I.getX(i+(e+1)%3)];
   if(Math.abs(m[a]-m[b])>jump)bad.push(a,b);else{const x=find(a),y=find(b);if(x!==y)par[x]=y}
  }
  if(!bad.length)break;
  const size=new Map();for(let i=0;i<n;i++){const r=find(i);size.set(r,(size.get(r)||0)+1)}
  const from=new Map();
  for(let i=0;i<bad.length;i+=2){let a=bad[i],b=bad[i+1],x=find(a),y=find(b);if(x===y)continue;if(size.get(x)>size.get(y)){[a,b]=[b,a];[x,y]=[y,x]}if(!from.has(x))from.set(x,b)}
  if(!from.size)break;
  const src=new Map();for(const [c,v] of from)src.set(c,[0,1,2,3].map(k=>[S.getComponent(v,k),W.getComponent(v,k)]));
  for(let i=0;i<n;i++){if(!(i&4095))yield;const q=src.get(find(i));if(!q)continue;for(let k=0;k<4;k++){S.setComponent(i,k,q[k][0]);W.setComponent(i,k,q[k][1])}fixed++}
 }
 if(fixed){S.needsUpdate=true;W.needsUpdate=true}
 return fixed;
}
// Naprawa wag i atrybuty skóry (ok. 110 ms) liczone są po trochu zaraz po wczytaniu modelu (prepareSkin), a nie w klatce przyzwania.
// Geometria jest wspólna dla wszystkich kopii bestii, więc wystarczy raz; wywołanie przed końcem przygotowania kończy je od razu.
const jobs=new WeakMap(),jobOf=(T,mesh)=>{let j=jobs.get(mesh.geometry);if(!j)jobs.set(mesh.geometry,j=skinSteps(T,mesh));return j};
export function skinAttributes(T,mesh){
 const geo=mesh.geometry;if(!geo.userData.pantheon){const it=jobOf(T,mesh);while(!it.next().done);}
 return geo.userData.pantheon}
export function prepareSkin(T,mesh,ms=4){
 const it=jobOf(T,mesh);(function step(){if(mesh.geometry.userData.pantheon)return;const t0=performance.now();while(performance.now()-t0<ms)if(it.next().done)return;setTimeout(step,0)})()}
function* skinSteps(T,mesh){
 const geo=mesh.geometry;
 const P=geo.attributes.position,S=geo.attributes.skinIndex,W=geo.attributes.skinWeight,n=P.count;
 const bones=mesh.skeleton.bones,inv=mesh.skeleton.boneInverses;
 const J=inv.map(m=>new T.Vector3().setFromMatrixPosition(m.clone().invert()));
 const idx=bones.map(b=>+b.name.slice(5));
 const repaired=yield* repairSteps(geo,idx);
 const dom=new Uint8Array(n),along=new Float32Array(n);
 for(let i=0;i<n;i++){if(!(i&2047))yield;let b=0,m=-1;for(let k=0;k<4;k++){const w=W.getComponent(i,k);if(w>m){m=w;b=S.getComponent(i,k)}}dom[i]=idx[b]}
 const joint=[];for(let i=0;i<bones.length;i++)joint[idx[i]]=J[i];
 // odległość wierzchołka od odcinka kości i promień ciała (35. percentyl) dla każdej kości 0..18
 const radial=new Float32Array(n),tan=[],lists=Array.from({length:19},()=>[]);
 const v=new T.Vector3(),a=new T.Vector3(),d=new T.Vector3();
 for(let b=0;b<19;b++)tan[b]=new T.Vector3().subVectors(joint[b+1],joint[b]);
 for(let i=0;i<n;i++){
  if(!(i&1023))yield;const b=dom[i];if(b>18)continue;
  v.fromBufferAttribute(P,i);a.copy(joint[b]);d.copy(tan[b]);
  const t=Math.max(0,Math.min(1,v.clone().sub(a).dot(d)/d.lengthSq()));
  along[i]=t;radial[i]=v.distanceTo(a.addScaledVector(d,t));lists[b].push(radial[i]);
 }
 yield;const r0=lists.map(l=>{l.sort((x,y)=>x-y);return l[Math.floor(l.length*.35)]||.02});
 // długość łuku od głowy (kość 19) do każdej kości
 const arc=new Float32Array(26);for(let b=18;b>=0;b--)arc[b]=arc[b+1]+tan[b].length();
 // położenie na ciele: 0 = kark i głowa, 1 = koniec ogona (fala ładowania, petryfikacja, przejście przez wyrwę)
 const body=new Float32Array(n);for(let i=0;i<n;i++)if(dom[i]<19)body[i]=Math.min(1,(arc[dom[i]]-along[i]*tan[dom[i]].length())/arc[0]);
 const jaw=new Float32Array(n),fin=new Float32Array(n*4);
 let jawN=0,finN=0;
 for(let i=0;i<n;i++){
  if(!(i&1023))yield;const b=dom[i],x=P.getX(i),y=P.getY(i),z=P.getZ(i);
  if(b>=19){
   if(z<.02||z>.4)continue;
   const s=(y-HINGE[1])+(z-HINGE[2])*SLOPE;
   if(s<0){jaw[i]=Math.min(1,-s/.04)*Math.min(1,(.4-z)/.04);jawN++}
   continue;
  }
  const w=smooth(r0[b]*1.25,r0[b]*2.4,radial[i]);if(w<=0)continue;
  const t=tan[b].clone().normalize().multiplyScalar(-(radial[i]-r0[b])*.42*w);
  // strona płetwy: znak składowej bocznej (oś X modelu) przesuwa fazę o pół okresu
  const sideK=x-(joint[b].x+joint[b+1].x)/2>0?0:Math.PI;
  fin.set([t.x,t.y,t.z,arc[b]*9.5+sideK],i*4);finN++;
 }
 geo.setAttribute('aJaw',new T.BufferAttribute(jaw,1));
 geo.setAttribute('aArc',new T.BufferAttribute(body,1));
 geo.setAttribute('aFin',new T.BufferAttribute(fin,4));
 return geo.userData.pantheon={jawN,finN,arc,radius:r0,repaired,hinge:new T.Vector3(...HINGE)};
}
export function skinUniforms(T){
 return {uJaw:{value:0},uFinT:{value:0},uFinA:{value:0},uHinge:{value:new T.Vector3(...HINGE)},
  // uCharge 0..1 fala ładowania ogon→głowa; uGlow jej siła; uGlowC barwa; uVein pęknięcia fazy III (czas), uVeinA ich siła;
  // uStone 0..1 petryfikacja ogon→głowa; uHide x: ukryta część od głowy, y: widoczna tylko do tego łuku
  uCharge:{value:0},uGlow:{value:0},uGlowC:{value:new T.Color(0x9a6aff)},uVein:{value:0},uVeinA:{value:0},uStone:{value:0},uHide:{value:new T.Vector2(-1,2)}};
}
const FRAG_HEAD=`varying float vArc;varying vec3 vBind;uniform float uCharge,uGlow,uVein,uVeinA,uStone;uniform vec3 uGlowC;uniform vec2 uHide;
float phs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float pvn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(phs(i),phs(i+vec3(1,0,0)),f.x),mix(phs(i+vec3(0,1,0)),phs(i+vec3(1,1,0)),f.x),f.y),mix(mix(phs(i+vec3(0,0,1)),phs(i+vec3(1,0,1)),f.x),mix(phs(i+vec3(0,1,1)),phs(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
const FRAG_BODY=`{
 if(vArc<uHide.x||vArc>uHide.y)discard;
 float lum=min(.4,dot(diffuseColor.rgb,vec3(.3,.5,.2))),rim=pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),2.5);
 // krawędź wyrwy: rozżarzony przekrój
 float cutE=exp(-min(abs(vArc-uHide.x),abs(vArc-uHide.y))*70.);
 if(uHide.x>-.5||uHide.y<1.5)outgoingLight+=vec3(1.7,.55,2.6)*cutE;
 // ładowanie ataku: światło biegnie wzdłuż grzbietu ku głowie, faktura skóry zostaje czytelna
 if(uGlow>0.){float h=1.-uCharge;float w=exp(-pow((vArc-h)*7.,2.)),tr=smoothstep(h-.02,h+.12,vArc)*.22;
  outgoingLight+=uGlowC*uGlow*(w+tr)*(.03+2.1*lum+.5*rim);}
 // faza III: żarzące się pęknięcia (grań szumu), puls biegnie od głowy
 float gr=0.;if(uVeinA>0.||uStone>0.){vec3 q=vBind+.03*vec3(pvn(vBind*31.),pvn(vBind*31.+9.),0.);float a=pvn(q*58.),b=pvn(q*143.+7.);
  gr=pow(clamp(1.-abs(2.*(a*.62+b*.38)-1.),0.,1.),26.)*smoothstep(.34,.66,pvn(vBind*11.+3.));}
 if(uVeinA>0.)outgoingLight+=vec3(2.6,.72,.16)*gr*uVeinA*(.7+.5*sin(vArc*21.-uVein*5.));
 // śmierć: kamień wędruje od ogona ku głowie, na froncie żar
 if(uStone>0.){float f=uStone*1.25-(1.-vArc)-.12*pvn(vBind*23.);float st=smoothstep(0.,.05,f);
  vec3 rock=vec3(.30,.27,.33)*(.35+lum*2.)*(length(outgoingLight)*.55+.10);
  outgoingLight=mix(outgoingLight,rock,st)+vec3(2.4,.9,.3)*exp(-abs(f)*26.)*step(-.2,f)+vec3(1.5,.42,.10)*gr*st*max(0.,1.-f*2.2);}
 // jeden piksel NaN/Inf zamienia się po bloomie w czarną klatkę (zdegenerowane normalne)
 if(!(dot(outgoingLight,vec3(1.))<1e4))outgoingLight=vec3(0.);
}`;
// Wstrzyknięcie do MeshStandardMaterial (onBeforeCompile). Zwraca zmieniony shader.
export function skinChunk(s,u){
 Object.assign(s.uniforms,u);
 s.vertexShader='attribute float aJaw,aArc;attribute vec4 aFin;varying float vArc;varying vec3 vBind;uniform float uJaw,uFinT,uFinA;uniform vec3 uHinge;\n'+s.vertexShader
  .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n{float ja=uJaw*aJaw,jc=cos(ja),js=sin(ja);objectNormal=vec3(objectNormal.x,jc*objectNormal.y-js*objectNormal.z,js*objectNormal.y+jc*objectNormal.z);}')
  .replace('#include <begin_vertex>','#include <begin_vertex>\n{float ja=uJaw*aJaw,jc=cos(ja),js=sin(ja);vec3 jp=transformed-uHinge;transformed=uHinge+vec3(jp.x,jc*jp.y-js*jp.z,js*jp.y+jc*jp.z);\n transformed+=aFin.xyz*uFinA*sin(uFinT-aFin.w);vArc=aArc;vBind=position;}');
 s.fragmentShader=FRAG_HEAD+s.fragmentShader.replace('#include <opaque_fragment>',FRAG_BODY+'\n#include <opaque_fragment>');
 return s;
}
