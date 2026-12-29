// Odbicie otoczenia w morzu i jeziorach: marsz promienia po głębi ekranu w ostatnim przebiegu (motion/grade.js), gdzie barwa jest już oświetlona.
// Tafla = kula morza planety (punkt przecięcia liczony, nie zgadywany z głębi, bo woda nie zapisuje głębi). Niebo odbija sam shader wody (motion/sea.js),
// tutaj dochodzi tylko to, co widać na ekranie: góry, drzewa, budowle, bohater. Bez drugiego rysowania świata, więc CPU nie płaci nic.
import * as T from 'three';
export const HEAD=`uniform mat4 uWI,uWP;uniform vec4 uWA,uWB,uWX,uWZ;uniform float uWS;
  vec3 wPos(vec2 p){vec4 q=uWI*vec4(p*2.-1.,texture2D(tDepth,p).r*2.-1.,1.);return q.xyz/q.w;}
  float wH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float wN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wH(i),wH(i+vec2(1,0)),f.x),mix(wH(i+vec2(0,1)),wH(i+1.),f.x),f.y);}
  vec3 water(vec3 c,vec2 p){
   vec3 A=uWA.xyz,v=wPos(p);float len=length(v);vec3 r=v/len;float e=dot(r,A);if(e>=-.0005)return c;
   float k=(1.-e*e)*uWB.y,D=e*e-4.*k*uWB.x;if(D<=0.)return c;
   float t=2.*uWB.x/(-e+sqrt(D));if(t>len-.25||t>4200.)return c;
   vec3 P=r*t;vec2 w=vec2(dot(P,uWX.xyz)+uWX.w,dot(P,uWZ.xyz)+uWZ.w);float s=uWB.z,a=.075*uWS/(1.+t*.010);
   // drobne fale: im dalej, tym większe płaty szumu, inaczej odbicie migocze
   float f=.36/(1.+t*.010),n0=wN(w*f+s*.55)+.5*wN(w*f*2.7-s*.8);
   vec2 g=vec2(wN((w+vec2(.6/f*.36,0.))*f+s*.55)+.5*wN((w+vec2(.6/f*.36,0.))*f*2.7-s*.8),wN((w+vec2(0.,.6/f*.36))*f+s*.55)+.5*wN((w+vec2(0.,.6/f*.36))*f*2.7-s*.8))-n0;
   vec3 N=normalize(A-(uWX.xyz*g.x+uWZ.xyz*g.y)*a*2.4),R=reflect(r,N);float up=dot(R,A);if(up<.004)R=normalize(R+A*(.004-up));
   float st=.5+t*.024,j=.8;vec3 q=P+A*.05,was=q;vec2 hit=vec2(-1.);float walk=0.;
   for(int i=0;i<26;i++){if(float(i)>=uWB.w)break;was=q;q+=R*st*(i==0?j:1.);walk+=st;vec4 h=uWP*vec4(q,1.);if(h.w<=0.)break;vec2 u=h.xy/h.w*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;
    vec3 b=wPos(u);float dz=b.z-q.z;
    if(dz>0.&&dz<st*2.2+2.+t*.03){
     vec3 lo=was,hi=q;for(int m=0;m<5;m++){vec3 y=(lo+hi)*.5;h=uWP*vec4(y,1.);u=h.xy/h.w*.5+.5;b=wPos(u);if(b.z>y.z)hi=y;else lo=y;}
     // dno pod taflą nie jest odbiciem
     if(dot(b,A)+uWB.x+dot(b,b)*uWB.y>.25){hit=u;break;}}
    st*=1.24;}
   if(hit.x<0.)return c;
   vec2 m=smoothstep(vec2(0.),vec2(.10,.14),min(hit,1.-hit));float fr=.05+.95*pow(1.-max(dot(-r,N),0.),4.);
   float K=clamp(fr*1.05+.10,0.,.86)*m.x*m.y*smoothstep(.2,3.2,len-t)*(1.-smoothstep(1800.,4200.,t))*uWA.w;
   // piana, ślad lotu i blask słońca zostają na wierzchu
   float l=dot(c,vec3(.2126,.7152,.0722));K*=1.-smoothstep(.72,.93,l);
   return mix(c,texture2D(tDiffuse,hit).rgb*vec3(.90,.95,.98),K);}
`;
export const TAP='if(uWA.w>0.)col=water(col,uv);';
export const uniforms=()=>({uWI:{value:new T.Matrix4()},uWP:{value:new T.Matrix4()},uWA:{value:new T.Vector4()},uWB:{value:new T.Vector4()},uWX:{value:new T.Vector4()},uWZ:{value:new T.Vector4()},uWS:{value:1}});
export function mirror(G,u){
 const n=new T.Vector3(),x=new T.Vector3(),z=new T.Vector3(),R=new T.Matrix3(),lab={k:1},sm=T.MathUtils.smoothstep;
 (window.__LABQ??=[]).push({id:'mirror',l:'Odbicie otoczenia w wodzie',group:'Nowe techniki',max:1.5,get:()=>lab.k,set:v=>{lab.k=v}});
 return {lab,update(live){
  const {camera,gfx,S}=G,b=live&&(window.F.landed||window.F.near),A=u.uWA.value;A.w=0;
  if(!b||b.sea===undefined||!gfx.water||!lab.k||u.uMN.value.w===0||b.cutT>0||b.absT>0||b.made&&b.birth<1)return;
  const r=b.R*(1+b.sea),h=n.copy(camera.position).sub(b.ctr).length()-r;if(h<.6||h>1400)return;n.normalize();const bg=b.bagno?.waga(n)||0; // stojąca woda bagna: odbicie bez marszczenia
  // osie płaszczyzny stałe w świecie: fale nie płyną razem z kamerą
  x.set(1,0,0).projectOnPlane(n);if(x.lengthSq()<.05)x.set(0,0,1).projectOnPlane(n);x.normalize();z.crossVectors(x,n).normalize();
  const ox=(camera.position.x-b.ctr.x)%4096,oz=(camera.position.z-b.ctr.z)%4096;
  R.setFromMatrix4(camera.matrixWorldInverse);
  u.uWX.value.set(...V3(x.applyMatrix3(R)),ox);u.uWZ.value.set(...V3(z.applyMatrix3(R)),-oz);n.applyMatrix3(R);
  u.uWS.value=1-.78*bg;A.set(n.x,n.y,n.z,lab.k*(1-sm(h,700,1400)));u.uWB.value.set(h,1/(2*r),S.t%600,gfx.water>1?26:20);
  u.uWI.value.copy(camera.projectionMatrixInverse);u.uWP.value.copy(camera.projectionMatrix)
 }}
}
const V3=v=>[v.x,v.y,v.z];
