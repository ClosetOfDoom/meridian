// ŚLAD NISKIEGO LOTU: ciśnienie pierścienia rozcina powierzchnię na dwie ściany (woda: bryzgi i piana w kształcie V, piasek i śnieg: kurz unoszący się za bohaterem).
// Tor lotu to pierścień próbek (miejsce, normalna, bok, siła, wiek). Z tego samego toru rysuje się:
//  ściany   jedna siatka, jedno wywołanie rysowania; wysokość rośnie od razu za pierścieniem i opada z wiekiem
//  morze    rozstęp grzbietów, piana i zmarszczki w shaderze sea.js (WAKE)
// Siła: wysokość, prędkość i przechył (zewnętrzna ściana w zakręcie jest wyższa). Tylko obraz.
import * as T from 'three';
export const SKIM_N=12;
export const WAKE={uWk:{value:Array.from({length:SKIM_N},()=>new T.Vector4())},uWkA:{value:new Float32Array(SKIM_N)},uWkN:{value:0}};
// najbliższy odcinek toru: x = odległość od osi, y = wiek, z = siła; w = znak strony
export const WAKE_GLSL=`uniform vec4 uWk[${SKIM_N}];uniform float uWkA[${SKIM_N}];uniform int uWkN;
vec4 wakeAt(vec2 p){vec4 o=vec4(1e6,9.,0.,1.);for(int i=0;i<${SKIM_N-1};i++){if(i>=uWkN-1)break;vec2 a=uWk[i].xy,e=uWk[i+1].xy-a,q=p-a;float L=max(dot(e,e),1.),t=clamp(dot(q,e)/L,0.,1.),s=mix(uWk[i].z,uWk[i+1].z,t);if(s<.01)continue;
 q-=e*t;float l=length(q);if(l<o.x)o=vec4(l,mix(uWkA[i],uWkA[i+1],t),s,sign(q.x*e.y-q.y*e.x));}return o;}
float wakeArm(float age){return 8.+30.*age-3.6*age*age;}
`;
const N=96,R=6,LIFE=3.2,sm=T.MathUtils.smoothstep;
const TINT={water:[.90,.965,1],sand:[.86,.66,.42],snow:[.93,.97,1]};
export function skimWake(scene){
 const ring=Array.from({length:N},()=>({p:new T.Vector3(),n:new T.Vector3(),d:new T.Vector3(),x:new T.Vector3(),s:0,t:9,u:0,bank:0,dust:0,c:[1,1,1]}));
 let head=-1,count=0,dist=0,run=0,live=false,lit=1;const org=new T.Vector3(),v0=new T.Vector3();
 // po 2 ściany, każda N x R wierzchołków
 const vn=2*N*R,pos=new Float32Array(vn*3),nor=new Float32Array(vn*3),side=new Float32Array(vn*3),dat=new Float32Array(vn*4),col=new Float32Array(vn*4),row=new Float32Array(vn),ix=[];
 for(let w=0;w<2;w++)for(let i=0;i<N;i++)for(let r=0;r<R;r++){const k=(w*N+i)*R+r;row[k]=r/(R-1);if(i<N-1&&r<R-1)ix.push(k,k+1,k+R,k+1,k+R+1,k+R)}
 const g=new T.BufferGeometry(),at=(n,a,s)=>{const x=new T.BufferAttribute(a,s);x.setUsage(T.DynamicDrawUsage);g.setAttribute(n,x);return x};
 const A=[at('position',pos,3),at('aN',nor,3),at('aS',side,3),at('aD',dat,4),at('aC',col,4)];g.setAttribute('aR',new T.BufferAttribute(row,1));g.setIndex(ix);
 const U={uLit:{value:1},uK:{value:1}};
 const mat=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:T.DoubleSide,
  // aD: wiek, siła, droga, znak strony; aC: barwa, udział kurzu
  vertexShader:`attribute vec3 aN,aS;attribute vec4 aD,aC;attribute float aR;uniform float uK;varying vec4 vC;varying vec4 vD;varying float vR,vZ;
   void main(){float t=aD.x,s=aD.y*uK,dust=aC.w;
    float up=1.-exp(-t*mix(26.,13.,dust)),fall=mix(max(0.,1.-t*t*.42),1.-.35*smoothstep(1.6,3.2,t),dust);
    float wob=.72+.28*sin(aD.z*.11+aD.w*1.7)*sin(aD.z*.043)+.22*sin(aD.z*.31);
    float hgt=mix(20.,15.+7.*t,dust)*s*up*fall*wob,open=mix(7.+30.*t-3.6*t*t,7.+15.*t,dust);
    vec3 p=position+aS*(open+aR*aR*hgt*mix(.75,.55,dust))+aN*(hgt*aR-.8);
    vC=aC;vD=aD;vR=aR;vec4 e=modelViewMatrix*vec4(p,1.);vZ=-e.z;gl_Position=projectionMatrix*e;}`,
  fragmentShader:`uniform float uLit,uK;varying vec4 vC,vD;varying float vR,vZ;
   float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
   void main(){float t=vD.x,dust=vC.w,u=vD.z+vD.w*37.;
    // woda: strugi pochylone do tyłu, u góry rozpadają się na krople
    float j=n(vec2(u*.30-vR*2.4,vR*2.2-t*5.))*.62+n(vec2(u*.95-vR*5.,vR*6.-t*9.))*.38;
    float drops=smoothstep(.70,.80,n(vec2(u*1.9,vR*17.-t*14.)))*smoothstep(.25,.6,vR);
    float aw=smoothstep(.06+.60*vR+.12*t,.30+.72*vR+.16*t,j)*(1.-.35*vR)+drops*.55*(1.-vR);
    // kurz: kłęby, miękka krawędź
    float b=n(vec2(u*.055,vR*1.5-t*.6))*.55+n(vec2(u*.14+3.,vR*3.1-t*1.1))*.3+n(vec2(u*.4,vR*7.-t*2.))*.15;
    float ad=smoothstep(.18+.5*vR,.62+.45*vR,b+.16)*(1.-smoothstep(.55,1.,vR))*.62;
    float a=mix(aw*.92*(1.-smoothstep(.9,1.55,t)),ad*(1.-smoothstep(1.2,3.1,t)),dust);
    a*=smoothstep(0.,mix(.07,.02,dust),vR)*smoothstep(.02,.3,vD.y*uK)*smoothstep(mix(3.,16.,dust),mix(16.,74.,dust),vZ)*(1.-smoothstep(900.,1500.,vZ));
    if(a<.012)discard;
    vec3 c=vC.rgb*(mix(.80,.50,dust)+mix(.26*j,.72*b,dust)+.10*(1.-vR));
    gl_FragColor=vec4(c*uLit,a);
    #include <colorspace_fragment>
   }`});
 const mesh=new T.Mesh(g,mat);mesh.name='skimWake';mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=4;scene.add(mesh);
 const add=()=>{head=(head+1)%N;count=Math.min(N,count+1);return ring[head]};
 function put(o,p,n,d,s,kind,tint,bank){o.p.copy(p);o.n.copy(n);o.d.copy(d);o.x.crossVectors(d,n).normalize();o.s=s;o.t=0;o.u=dist;o.bank=bank;o.dust=kind==='water'?0:1;const c=tint||TINT[kind];o.c[0]=c[0];o.c[1]=c[1];o.c[2]=c[2]}
 // p: punkt na powierzchni pod bohaterem, d: kierunek lotu w poziomie, s: siła 0..1 (0 = przerwa)
 function feed(dt,p,n,d,v,s,kind,tint,bank=0){
  if(!TINT[kind]||v<70)s=0;
  if(s<=.01){if(live&&head>=0){ring[head].s=0;live=false}return}
  v0.copy(p).addScaledVector(d,Math.min(46,v*.085)); // fala ciśnienia wyprzedza bohatera, więc rozstęp zaczyna się przed pierścieniem
  if(!live){dist+=400;put(add(),v0,n,d,0,kind,tint,bank);put(add(),v0,n,d,s,kind,tint,bank);live=true;run=0;return}
  const o=ring[head];dist+=v*dt;run+=v*dt;put(o,v0,n,d,s,kind,tint,bank);if(run>=Math.max(5,v*.035)){run=0;const e=add();put(e,v0,n,d,s,kind,tint,bank)}
 }
 function tick(dt,light=1,k=1){
  U.uLit.value=light;U.uK.value=k;let n=0;if(head<0||k<=0){mesh.visible=false;WAKE.uWkN.value=0;return}
  for(let i=0;i<count;i++){const o=ring[(head-i+N)%N];if(i||!live)o.t+=dt;if(o.t>LIFE){count=i;break}n=i+1}
  mesh.visible=n>1;if(n<2){WAKE.uWkN.value=0;return}
  org.copy(ring[head].p);mesh.position.copy(org);
  for(let w=0;w<2;w++){const sg=w?1:-1;for(let i=0;i<N;i++){const o=ring[(head-Math.min(i,n-1)+N)%N],s=(i<n?o.s:0)*(1+sg*o.bank*.45);
   for(let r=0;r<R;r++){const k=(w*N+i)*R+r,a=k*3,b=k*4;pos[a]=o.p.x-org.x;pos[a+1]=o.p.y-org.y;pos[a+2]=o.p.z-org.z;nor[a]=o.n.x;nor[a+1]=o.n.y;nor[a+2]=o.n.z;side[a]=o.x.x*sg;side[a+1]=o.x.y*sg;side[a+2]=o.x.z*sg;dat[b]=o.t;dat[b+1]=s;dat[b+2]=o.u;dat[b+3]=sg;col[b]=o.c[0];col[b+1]=o.c[1];col[b+2]=o.c[2];col[b+3]=o.dust}}}
  for(const x of A)x.needsUpdate=true
 }
 // tor w układzie płatu morza: inv = odwrotność macierzy płatu
 function toSea(inv){let m=0;if(head>=0&&mesh.visible){const step=Math.max(1,Math.ceil((count-1)/(SKIM_N-1)));
   for(let i=0;i<count&&m<SKIM_N;i+=step){const o=ring[(head-i+N)%N];v0.copy(o.p).applyMatrix4(inv);WAKE.uWk.value[m].set(v0.x,v0.z,o.dust?0:o.s*U.uK.value*(1-sm(o.t,1.9,LIFE)),0);WAKE.uWkA.value[m]=o.t;m++}}
  WAKE.uWkN.value=m}
 return {feed,tick,toSea,mesh,reset(){head=-1;count=0;live=false;mesh.visible=false;WAKE.uWkN.value=0},get count(){return count},get live(){return live},get now(){return head<0?null:ring[head]}}
}
