// Barwa bazowa gruntu i śniegu, której nie da się naprawić gradacją: PIASKOWA (ciemna czerwień → terakota i ochra), LODOWA (mięta → śnieg z błękitem
// w zagłębieniach), SARGA (piasek wybielony dwukrotnym światłem → albedo realnego piasku), białe drzewa (albedo śniegu zamiast bieli ×1,5).
// Tylko shader: kształt terenu, kolizje i zapis bez zmian. SK.k = 0 daje obraz sprzed zmian (laboratorium: „Barwy gruntu i śniegu”).
import * as T from 'three';
import {mineral} from './mineral.js';
import {thin,terrain} from './relief.js';
import {gruntPiasku} from './biome-piaskowa.js';
export const SK={k:{value:1},snow:new T.Color()};
const SNOW=[.70,.70,.71]; // biel śniegu na drzewach; pełne słońce mnoży ją dalej ok. 1,5 raza
export const setSkins=v=>{SK.k.value=v;SK.snow.setRGB(1+(SNOW[0]-1)*v,1+(SNOW[1]-1)*v,1+(SNOW[2]-1)*v)};setSkins(1);
// białe drzewa: material.color nadpisuje co klatkę światło strefy (habitat.js), więc albedo śniegu wchodzi osobnym uniformem
export function snowy(mat){
 const prev=mat.onBeforeCompile,key=mat.customProgramCacheKey();
 mat.onBeforeCompile=function(sh,r){prev.call(this,sh,r);sh.uniforms.skSnow={value:SK.snow};sh.fragmentShader='uniform vec3 skSnow;\n'+sh.fragmentShader.replace('#include <alphatest_fragment>','diffuseColor.rgb*=skSnow;\n#include <alphatest_fragment>')};
 mat.customProgramCacheKey=()=>key+'-snow';mat.needsUpdate=true;return mat
}
const NOISE=`
float skH(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float skN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec3 e=vec3(1.,0.,0.);
return mix(mix(mix(skH(i),skH(i+e),f.x),mix(skH(i+e.yxz),skH(i+e+e.yxz),f.x),f.y),mix(mix(skH(i+e.zyx),skH(i+e.zyx+e),f.x),mix(skH(i+e.zyx+e.yxz),skH(i+1.),f.x),f.y),f.z);}
vec4 skT(vec3 P,vec3 W){return texture2D(skG,P.yz)*W.x+texture2D(skG,P.zx)*W.y+texture2D(skG,P.xy)*W.z;}`;
// ten sam szum co noise() w verdure.js: krajobrazy PIASKOWEJ mają barwę dokładnie tam, gdzie rośliny
const PVN=`
float pvh(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float pvn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec3 e=vec3(1.,0.,0.);
return mix(mix(mix(pvh(i),pvh(i+e),f.x),mix(pvh(i+e.yxz),pvh(i+e+e.yxz),f.x),f.y),mix(mix(pvh(i+e.zyx),pvh(i+e.zyx+e),f.x),mix(pvh(i+e.zyx+e.yxz),pvh(i+1.),f.x),f.y),f.z);}`;
const BODY={
 // czerwona pustynia: ochra na płaskim, terakota w obniżeniach, zwietrzała skała na stokach; barwa wierzchołka zostaje jako odcień okolicy
 PIASKOWA:`
   vec3 low=mix(vec3(.190,.066,.027),vec3(.285,.112,.046),m1),high=mix(vec3(.31,.142,.050),vec3(.43,.225,.086),m1);
   vec3 col=mix(low,high,smoothstep(.02,.22,l0+.10*(big-.5)));
   col=mix(col,mix(vec3(.15,.060,.036),vec3(.30,.135,.076),m1),smoothstep(.09,.22,slope+.05*(m1-.5)));
   col=mix(col,c0*2.1,.22);`,
 // śnieg: biel z rezerwą na światło, błękit w cieniu wklęsłości, odsłonięta skała na stromych stokach, lód bez zmian (niski, blisko morza)
 LODOWA:`
   vec3 snow=mix(vec3(.47,.55,.66),vec3(.61,.645,.69),smoothstep(.25,.75,.5*m1+.5*big));
   vec3 rockC=mix(vec3(.085,.105,.14),vec3(.23,.26,.31),m1);
   vec3 col=mix(snow,rockC,smoothstep(.24,.36,slope+.14*(m1-.5)+.10*(big-.5)));
   col=mix(col,c0*1.05,mix(.22,.92,1.-smoothstep(2.,10.,hgt+5.*(big-.5))));`
};
export function storySkin(mat,b){
 const pust=b.n==='PIASKOWA'&&new URLSearchParams(location.search).get('las')!=='0',body=BODY[b.n]&&(pust?'m1=mix(.5,m1,1.-.75*smoothstep(250.,1000.,vd));'+BODY[b.n]+gruntPiasku(b):BODY[b.n]);if(!body)return;const prev=mat.onBeforeCompile;
 mat.onBeforeCompile=function(sh,r){
  prev.call(this,sh,r);sh.uniforms.skG={value:mineral()};sh.uniforms.skK=SK.k;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 skNo;').replace('#include <begin_vertex>','#include <begin_vertex>\nskNo=normal;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
  varying vec3 skNo;uniform sampler2D skG;uniform float skK;${NOISE}${pust?PVN:''}`).replace('#include <alphatest_fragment>',`
  if(skK>0.){float vd=length(vViewPosition),near=mix(.45,1.,1.-smoothstep(3500.,9000.,vd));
   const float R=${b.R.toFixed(1)};vec3 c0=diffuseColor.rgb,D=normalize(vLP),P=D*R,W=pow(abs(D),vec3(5.));W/=W.x+W.y+W.z;
   float l0=dot(c0,vec3(.2126,.7152,.0722)),slope=1.-dot(normalize(skNo),D),hgt=(length(vLP)/R-1.-(${(b.sea??-1).toFixed(7)}))*R;
   P+=8.*(vec3(skN(P/19.),skN(P/23.+5.),skN(P/21.+9.))-.5);
   vec4 g1=skT(P*.047,W),g3=skT(P*.21,W);float big=skT(P*.0062,W).b,m1=smoothstep(.2,.8,.65*g1.b+.35*g3.b);
   ${body}
   col*=mix(1.,.80+.40*g3.b,1.-smoothstep(700.,1900.,vd));
   diffuseColor.rgb=mix(c0,col,near*skK);}
  #include <alphatest_fragment>`)};
 mat.__key='skin-'+b.n;mat.customProgramCacheKey=()=>mat.__key;terrain(mat,b.n==='LODOWA'?2:1);if(b.n==='LODOWA')thin(mat,.8,'snow')
}
