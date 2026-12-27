// Relief i połysk materiałów, wspólne dla modeli z Meshy: mapy normalnych i szorstkości tam, gdzie plik je ma, a gdzie nie ma, mikrorelief z barwy
// (dwie dodatkowe próbki albedo) i połysk z jasności. Toon zachowuje swoje pasma: relief jest miękkim mnożnikiem na gotowej barwie, a nie szumem na granicy pasma.
// Budynki stref (barwy wierzchołków, bez UV) dostają ziarno kamienia i tynku liczone w układzie bryły. RL.k = 0 daje obraz sprzed zmian.
import * as T from 'three';
import {mineral} from './mineral.js';
// sun, up .. kierunki w świecie; sky .. barwa nieba na krawędziach połysku (światło otoczenia, którego Toon nie czyta z mapy)
export const RL={k:{value:1},sun:{value:new T.Vector3(0,1,0)},up:{value:new T.Vector3(0,1,0)},sky:{value:new T.Color(.10,.12,.18)},tr:{value:0},n:0};
const HEAD=`uniform float rlK;uniform vec3 rlSun,rlUp,rlSky;
float rlL(vec3 c){return dot(c,vec3(.3,.59,.11));}
// normalna z wysokości: pochodne ekranowe położenia (rx, ry) i wysokości (dh) w tych samych jednostkach
vec3 rlBump(vec3 n,vec3 rx,vec3 ry,vec2 dh){vec3 a=cross(ry,n),b=cross(n,rx);float d=dot(rx,a);vec3 g=sign(d)*(dh.x*a+dh.y*b);float m=length(g),l=1.1*abs(d);if(m>l)g*=l/max(m,1e-9);return normalize(abs(d)*n-g+n*1e-9);}`;
const UVMAP=(rough)=>`
vec3 rlN(vec3 n,vec3 P,out float r){
 vec3 rx=dFdx(P),ry=dFdy(P);vec2 ux=dFdx(vMapUv),uy=dFdy(vMapUv);
 #ifdef RL_NORMAL
 vec3 m=texture2D(rlNo,vMapUv).xyz*2.-1.;m.y=-m.y;
 vec3 a=cross(ry,n),b=cross(n,rx),t=a*ux.x+b*uy.x,s=a*ux.y+b*uy.y;float q=max(dot(t,t),dot(s,s)),e=q>0.?inversesqrt(q):0.;
 vec3 N=normalize(t*(m.x*e)+s*(m.y*e)+n*m.z);
 #else
 float h=rlL(texture2D(map,vMapUv,1.).rgb);
 float len=.5*(length(rx)/max(length(ux),1e-7)+length(ry)/max(length(uy),1e-7));
 vec3 N=rlBump(n,rx,ry,vec2(rlL(texture2D(map,vMapUv+ux,1.).rgb)-h,rlL(texture2D(map,vMapUv+uy,1.).rgb)-h)*len*RL_AMP);
 #endif
 ${rough?'r=texture2D(rlRo,vMapUv).g;':'vec3 c=texture2D(map,vMapUv,1.).rgb;float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));r=mix(.92,.42,smoothstep(.18,.75,rlL(c))*(1.-.55*(mx-mn)/max(mx,.01)));'}
 return N;
}`;
// Toon i Basic: różnica oświetlenia między normalną z reliefem a gładką + pasmo połysku + niebo na krawędziach
const SHADE=`
vec3 rlShade(vec3 c,vec3 n,vec3 N,vec3 V,float r){
 vec3 L=normalize((viewMatrix*vec4(rlSun,0.)).xyz),U=normalize((viewMatrix*vec4(rlUp,0.)).xyz),H=normalize(L+V);
 float d=(max(dot(N,L),-.25)-max(dot(n,L),-.25))*.95+(dot(N,U)-dot(n,U))*.34,g=1.-r;
 c*=clamp(1.+rlK*d,.5,1.6);
 float s=smoothstep(.3,.6,pow(max(dot(N,H),0.),exp2(2.+8.5*g)))*g*g*smoothstep(0.,.25,dot(n,L));
 float f=pow(1.-clamp(dot(N,V),0.,1.),4.)*g;
 return c+rlK*RL_GLOSS*(s*(.25+1.3*c)+f*rlSky*(.35+c));
}`;
function chain(mat,tag,edit){
 const prev=mat.onBeforeCompile,key=mat.customProgramCacheKey();RL.n++;
 mat.onBeforeCompile=(sh,r)=>{prev.call(mat,sh,r);sh.uniforms.rlK=RL.k;sh.uniforms.rlSun=RL.sun;sh.uniforms.rlUp=RL.up;sh.uniforms.rlSky=RL.sky;edit(sh)};
 if(mat.__key)mat.__key+=tag;const full=mat.__key||key+tag;mat.customProgramCacheKey=()=>full;mat.needsUpdate=true;return mat
}
const put=(s,at,x,before)=>{if(!s.includes(at))console.warn('[relief] brak '+at);return s.replace(at,()=>before?x+'\n'+at:at+'\n'+x)};
/* materiał z mapą barwy (Toon albo Standard). o: normal, rough .. mapy z pliku; amp .. siła reliefu z barwy (w jednostkach UV); gloss .. siła połysku Toon */
export function relief(mat,o={}){
 if(!mat?.map||mat.userData.rl)return mat;const pbr=!!mat.isMeshStandardMaterial;if(pbr&&mat.normalMap)return mat;
 const amp=(o.amp??.007).toFixed(4),gloss=(o.gloss??.5).toFixed(2),N=o.normal||null,R=o.rough||null;mat.userData.rl=1;
 return chain(mat,'-rl'+(N?'n':amp)+(R?'r':'')+gloss,sh=>{
  if(N)sh.uniforms.rlNo={value:N};if(R)sh.uniforms.rlRo={value:R};
  let f=put(sh.fragmentShader,'#include <common>',`${N?'#define RL_NORMAL\nuniform sampler2D rlNo;':''}${R?'uniform sampler2D rlRo;':''}
#define RL_AMP ${amp}
#define RL_GLOSS ${gloss}
${HEAD}${pbr?'':SHADE}`);
  f=put(f,'void main() {',UVMAP(!!R),true);
  if(pbr){ // Standard ma pełny model światła: wystarczy podać mu normalną i szorstkość
   f=put(f,'#include <normal_fragment_maps>','if(rlK>0.){float r;vec3 q=rlN(normal,-vViewPosition,r);normal=normalize(mix(normal,q,rlK));'+(mat.roughnessMap?'':'roughnessFactor=mix(roughnessFactor,clamp(roughnessFactor*.35+r*.62,.3,1.),rlK);')+'}')
  }else f=put(f,'#include <opaque_fragment>','if(rlK>0.){float r;vec3 q=rlN(normal,-vViewPosition,r);outgoingLight=rlShade(outgoingLight,normal,q,normalize(vViewPosition),r);}',true);
  sh.fragmentShader=f})
}
/* bryły bez mapy (MeshBasic, barwa wierzchołków, instancje): ziarno trójpłaszczyznowe w układzie bryły, razem ze skalą instancji. grain .. wielkość ziarna, amp .. głębokość w jednostkach świata */
export function masonry(mat,{grain=.16,amp=.026,gloss=.18}={}){
 if(mat.userData.rl)return mat;mat.userData.rl=1;
 return chain(mat,'-rm'+grain+'/'+amp+'/'+gloss,sh=>{
  sh.uniforms.rlG={value:mineral()};
  sh.vertexShader=put(put(sh.vertexShader,'#include <common>','varying vec3 rlP,rlV;'),'#include <project_vertex>',`rlV=mvPosition.xyz;rlP=position;
  #ifdef USE_INSTANCING
  rlP*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));rlP+=fract(instanceMatrix[3].xzx*.137)*9.;
  #endif`);
  let f=put(sh.fragmentShader,'#include <common>',`varying vec3 rlP,rlV;uniform sampler2D rlG;
#define RL_GLOSS ${gloss.toFixed(2)}
${HEAD}${SHADE}
vec4 rlT(vec3 p,vec3 W){return texture2D(rlG,p.yz)*W.x+texture2D(rlG,p.zx)*W.y+texture2D(rlG,p.xy)*W.z;}`);
  f=put(f,'#include <opaque_fragment>',`if(rlK>0.){float vd=length(rlV);if(vd<420.){
   vec3 rx=dFdx(rlV),ry=dFdy(rlV),n=normalize(cross(rx,ry)),W=pow(abs(normalize(cross(dFdx(rlP),dFdy(rlP))+1e-9)),vec3(4.));W/=W.x+W.y+W.z;
   vec4 a=rlT(rlP*${grain.toFixed(3)},W),b=rlT(rlP*${(grain*.31).toFixed(3)}+.37,W);float near=1.-smoothstep(140.,420.,vd),h=a.b*.6+b.b*.4;
   vec3 q=rlBump(n,rx,ry,vec2(dFdx(h),dFdy(h))*${amp.toFixed(3)}*8.);q=normalize(mix(n,q,near));
   // wynik wchodzi płynnie od granicy 420 j.: pochodne w gałęzi są na jej brzegu nieokreślone i na dużych bryłach (ściany dolin) rysowały kropkowaną linię
   vec3 o=rlShade(outgoingLight*(1.+rlK*near*(.30*(h-.5)+.10*(a.b-.5))),n,q,normalize(-rlV),mix(.95,a.a*.8,near));
   outgoingLight=mix(outgoingLight,clamp(o,0.,16.),smoothstep(0.,.05,near));}}`,true);
  sh.fragmentShader=f})
}
/* przeświecanie: materiał zapisuje w kanale alfa bufora sceny ujemną przepuszczalność (zwykłe materiały mają alfa ≥ 0), a światło dnia dolicza słońce od tyłu.
   mask 'leaf' .. zielone i oliwkowe części (pień nie świeci), 'snow' .. jasne i mało nasycone albo błękitne. Działa tylko z włączonym światłem dnia. */
export function thin(mat,T,mask=''){
 if(mat.userData.rt)return mat;mat.userData.rt=1;
 const m={leaf:'smoothstep(-.10,.06,(q.g-q.r)/x)*smoothstep(-.02,.2,(q.g-q.b)/x)',snow:'smoothstep(.22,.42,x)*smoothstep(-.12,.02,(q.b-q.r)/x)','':'1.'};
 const e=mask==='both'?'max('+m.leaf+','+m.snow+')':m[mask];
 return chain(mat,'-rt'+T+mask,sh=>{sh.uniforms.rlTr=RL.tr;
  sh.fragmentShader=put(put(sh.fragmentShader,'#include <common>','uniform float rlTr;'),'#include <opaque_fragment>',`if(rlTr>0.){vec3 q=diffuseColor.rgb;float x=max(.01,max(q.r,max(q.g,q.b)));gl_FragColor.a=mix(gl_FragColor.a,-${T.toFixed(2)}*${e},rlTr);}`)})
}
/* żywe i ruchome (ptaki, zwierzęta, ludzie, bohater): alfa .5 w buforze sceny mówi pogodzie, że śnieg, pył i kałuże ich nie kryją (daylight.js) */
export function alive(mat){
 if(!mat||mat.userData.al)return mat;mat.userData.al=1;
 return chain(mat,'-al',sh=>{sh.fragmentShader=put(sh.fragmentShader,'#include <opaque_fragment>','#ifdef OPAQUE\ngl_FragColor.a=.5;\n#endif')})
}
// tkanina (atrybut cloth 0..1): złota, ale matowa; odblask słońca rozlewa się po fałdach zamiast wypalać całą pelerynę
export function fabric(mat){
 if(!mat||mat.userData.fb)return mat;mat.userData.fb=1;
 return chain(mat,'-fb',sh=>{sh.vertexShader='attribute float cloth;varying float vCloth;\n'+put(sh.vertexShader,'#include <begin_vertex>','vCloth=cloth;');
  sh.fragmentShader='varying float vCloth;\n'+put(put(sh.fragmentShader,'#include <metalnessmap_fragment>','roughnessFactor=mix(roughnessFactor,max(roughnessFactor,.68),vCloth);metalnessFactor=mix(metalnessFactor,min(metalnessFactor,.55),vCloth);'),
   '#include <opaque_fragment>','{float l=dot(outgoingLight,vec3(.3,.55,.15)),m=1.05;if(vCloth>.01&&l>m)outgoingLight*=mix(1.,(m+(l-m)*.12)/l,vCloth);}',true)})
}
/* mikrorzeźba gruntu tylko w shaderze: drobna faktura z tekstury ziarna (gotowe nachylenia w kanałach RG, bez pochodnych ekranu, bo przy promieniu 46 tys. j.
   pochodne szumią), zmarszczki wiatru na piasku i skry na śniegu. Geometria, wysokość i kolizje bez zmian. kind: 0 runo, 1 piasek, 2 śnieg */
export const TERRA=`uniform float tdK;uniform sampler2D tdG;
vec3 tdTri(vec3 P,vec3 W,float m){vec2 x=texture2D(tdG,P.yz,m).rg-.5,y=texture2D(tdG,P.zx,m).rg-.5,z=texture2D(tdG,P.xy,m).rg-.5;return W.x*vec3(0.,x)+W.y*vec3(y.g,0.,y.r)+W.z*vec3(z,0.);}
float tdH(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 terra(vec3 c,vec3 P,vec3 n,vec3 S,vec3 E,float vd,float lit,int kind){
 float near=1.-smoothstep(110.,330.,vd);if(near<=0.||tdK<=0.)return c;
 vec3 D=normalize(P),W=pow(abs(n),vec3(5.));W/=W.x+W.y+W.z;float flatK=smoothstep(.80,.93,dot(n,D)),fine=1.-smoothstep(22.,80.,vd),q=dot(c,vec3(.3,.59,.11));
 vec3 b=tdTri(P*.19,W,0.)*(kind==1?1.1:1.5)+tdTri(P*.93,W,0.)*1.2*fine;float h=0.;
 if(kind==1){ // zmarszczki: dwa nakładające się kierunki wiatru, wygięte dużym szumem; giną na stokach i w oddali, zanim zaczną migotać
  vec3 A=vec3(.62,.33,.71),w=vec3(texture2D(tdG,vec2(dot(P,vec3(.7,.1,-.7)),dot(P,vec3(-.3,.9,.2)))*.0031,3.).rgb)-.5;float f=dot(P,A)*2.1+w.b*26.,k=flatK*(1.-smoothstep(45.,150.,vd))*smoothstep(-.22,.12,w.b);
  h=sin(f)+.35*sin(2.*f+.9);b+=(A-n*dot(A,n))*(cos(f)+.7*cos(2.*f+.9))*-.42*k;h*=k;
 }
 vec3 N=normalize(n+b*tdK);float d=(max(dot(N,S),-.2)-max(dot(n,S),-.2))*1.25*lit+(dot(N,D)-dot(n,D))*.5;
 vec3 o=c*clamp(1.+near*d+tdK*near*.13*h,.45,1.6);
 if(kind==2){ // skry: losowe kryształki zapalają się przy ruchu kamery
  vec3 g=P*5.5,i=floor(g);float r=tdH(i),t=fract(r*61.+dot(E,vec3(29.,17.,23.)));
  o+=tdK*lit*fine*flatK*smoothstep(.30,.5,q)*step(.955,r)*smoothstep(.90,1.,t)*(1.-smoothstep(.12,.42,length(g-i-.5)))*vec3(1.5,1.55,1.7);
 }
 return o;
}`;
export const TD={value:1};
export function terrain(mat,kind){
 return chain(mat,'-td'+kind,sh=>{sh.uniforms.tdK=TD;sh.uniforms.tdG={value:mineral()};
  sh.vertexShader=put(put(sh.vertexShader,'#include <common>','varying vec3 tdP,tdN;'),'#include <begin_vertex>','tdP=position;tdN=normal;');
  sh.fragmentShader=put(put(sh.fragmentShader,'#include <common>','varying vec3 tdP,tdN;uniform vec3 rlSun;\n'+TERRA),'#include <opaque_fragment>',`{vec3 S=normalize(rlSun);outgoingLight=terra(outgoingLight,tdP,normalize(tdN),S,normalize((vec4(vViewPosition,0.)*viewMatrix).xyz),length(vViewPosition),smoothstep(-.1,.2,dot(normalize(tdP),S)),${kind});}`,true)})
}
