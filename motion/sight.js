import * as T from 'three';
import {gfx} from './gfx.js';
import {treeBend} from './ground-react.js';
// Zanikanie roslin zaslaniajacych bohatera: PER INSTANCJA, nie dziura we wspolnym materiale calego lasu.
// Kazda instancja (drzewo, kepka, krzak) to dwie kapsuly w ukladzie widoku: pien (0..0.5 wysokosci, waska) i korona
// (0.45..1 wysokosci, promien 0.47 wysokosci). Jesli odcinek kamera -> bohater (na wysokosci torsu) przechodzi przez kapsule
// przed bohaterem, cala instancja rozplywa sie ditheringiem do ok. 10% pokrycia; przejscie jest plynne (smoothstep po
// odleglosci odcinkow), wiec przy ruchu kamery drzewo zanika i wraca stopniowo. Rosliny obok linii wzroku i za bohaterem
// zostaja nietkniete (gestosc lasu bez zmian). Fragmenty blizej niz 1.2 j. od kamery sa zawsze odrzucane (liscie na obiektywie).
// height: wysokosc modelu w jego jednostkach lokalnych (0 = male rosliny: przyjete 3).
// near > 0: obiekt tuż przy obiektywie (słup latarni, głaz) rozsiewa się do punktów, zamiast zasłaniać róg kadru
export function clearView(mat,H,height=0,near=0){
 const compile=mat.onBeforeCompile,key=mat.customProgramCacheKey();
 const target={value:H.pos},VH=(height>0?height:3).toFixed(3);
 mat.onBeforeCompile=function(sh,renderer){
  compile.call(this,sh,renderer);
  sh.uniforms.vistaHero=target;
  sh.vertexShader=`uniform vec3 vistaHero; varying vec3 vistaEye; varying float vistaFade;
  // odleglosc odcinka 0->A (kamera->bohater) od odcinka P..P+D; s: parametr na linii wzroku
  float vistaSeg(vec3 A,vec3 P,vec3 D,out float s){
   vec3 r=-P;float a=dot(A,A),e=max(dot(D,D),1e-4),b=dot(A,D),c=dot(A,r),f=dot(D,r),den=a*e-b*b;
   s=den>1e-6?clamp((b*f-c*e)/den,0.,1.):0.;
   float t=clamp((b*s+f)/e,0.,1.);
   s=clamp((b*t-c)/a,0.,1.);
   return length(A*s-(P+D*t));
  }
  float vistaCaps(vec3 A,vec3 P,vec3 D,float R){
   float s;float d=vistaSeg(A,P,D,s);
   return (1.-smoothstep(R*.92,R*1.4,d))*(1.-smoothstep(.86,.98,s));
  }
  `+sh.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    vistaEye=mvPosition.xyz;
    {
     #ifdef USE_INSTANCING
      mat4 vistaM=modelViewMatrix*instanceMatrix;
     #else
      mat4 vistaM=modelViewMatrix;
     #endif
     vec3 base=(vistaM*vec4(0.,0.,0.,1.)).xyz,axis=(vistaM*vec4(0.,${VH},0.,0.)).xyz;
     float h=length(axis);
     vec3 aim=(viewMatrix*vec4(vistaHero,1.)).xyz+vec3(0.,2.6,0.);
     vistaFade=aim.z<-.5?max(vistaCaps(aim,base+axis*.45,axis*.55,h*.47),vistaCaps(aim,base,axis*.5,h*.09+.5)):0.;
    }
  `);
  sh.fragmentShader='varying vec3 vistaEye; varying float vistaFade;\n'+sh.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    if(-vistaEye.z<1.2)discard;
    float vistaK=${near?`max(vistaFade,.94*(1.-smoothstep(${(near*.55).toFixed(2)},${near.toFixed(2)},length(vistaEye))))`:'vistaFade'};
    if(vistaK>.002){
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      if(vistaK>grain)discard;
    }`);
 };
 mat.customProgramCacheKey=()=>key+'-vista7-'+VH+(near?'n'+near:'');mat.needsUpdate=true;
 return mat
}
// Wspolny zegar wiatru drzew FORGE2 (aktualizowany w onBeforeRender, bez zaleznosci od petli gry).
const floraTime={value:0};
// Kolory wierzcholkow: oswietlenie z normalnych (MeshBasic), dla modeli FORGE2 pomnozone przez zapieczone AO/odcien z GLB.
const shaded=new WeakMap();
// gotowa geometria (kolory, normalne, skala) jest wspólna dla kolejnych stref: dispose() zwalnia tylko bufory karty
export function shadeOf(src,scale){let g=shaded.get(src);if(!g)shaded.set(src,g=shade(src.clone(),scale));return g}
function shade(g,scale){
 g.scale(...scale);
 if(!g.attributes.normal)g.computeVertexNormals();
 const pos=g.attributes.position,n=g.attributes.normal,c=new Float32Array(pos.count*3),src=g.attributes.color,top=scale[1];
 for(let i=0;i<pos.count;i++){
  const s=.85+.45*Math.max(0,.82*n.getY(i)+.42*n.getX(i)+.38*n.getZ(i))+.23*pos.getY(i)/(top-2);
  if(src)c.set([s*src.getX(i),s*src.getY(i),s*src.getZ(i)],i*3);else c.set([s,s,s],i*3)
 }
 g.setAttribute('color',new T.BufferAttribute(c,3));
 const w=g.getAttribute('_wind');if(w){g.deleteAttribute('_wind');g.setAttribute('floraWind',w)}
 return g
}
// Wiatr per wierzcholek (atrybut _WIND z Blendera: 0 pien u podstawy .. 1 konce lisci i lian); faza z pozycji instancji.
function windy(mat){
 const prev=mat.onBeforeCompile;
 mat.onBeforeCompile=function(sh,r){
  if(prev)prev.call(this,sh,r);
  sh.uniforms.floraTime=floraTime;
  const react=treeBend(sh);sh.vertexShader='attribute float floraWind;\nuniform float floraTime;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  {
   vec3 ip=instanceMatrix[3].xyz;float ph=ip.x*.071+ip.z*.053;
   float gust=.55+.45*sin(floraTime*.63+ph*1.7);
   float w=floraWind*floraWind;
   transformed.x+=w*gust*(1.1*sin(floraTime*1.45+ph)+.3*sin(floraTime*3.9+position.y*.21+ph));
   transformed.z+=w*gust*(.8*cos(floraTime*1.17+ph*1.3)+.25*sin(floraTime*4.7+position.x*.3));
   transformed.y+=floraWind*.18*sin(floraTime*6.1+position.x*.9+position.z*.7);
   ${react}
  }`)
 };
 return mat
}
// ZIELONA2: drzewa bliskie rozpływają się ditheringiem na granicy LODR.x–y (dalej stoi sylwetka treeFar / drzewo pośrednie);
// drzewa monumentalne (skala instancji > 2.8) widać do 1000 j.
function edge(mat,{walker,lodR}){
 const prev=mat.onBeforeCompile,key=mat.customProgramCacheKey();
 mat.onBeforeCompile=function(sh,r){
  prev?.call(this,sh,r);sh.uniforms.edgeW=walker;sh.uniforms.edgeR=lodR;
  sh.vertexShader='uniform vec3 edgeW;uniform vec4 edgeR;varying float vEdge;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  {float ed=distance(instanceMatrix[3].xyz,edgeW);bool big=dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz)>7.8;
  vEdge=1.-(big?smoothstep(860.,950.,ed):smoothstep(edgeR.x,edgeR.y,ed));if(edgeR.y<0.)vEdge=1.;}`).replace('#include <project_vertex>','if(vEdge<=0.)transformed*=0.;\n#include <project_vertex>');
  sh.fragmentShader='varying float vEdge;\n'+sh.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
  if(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>=vEdge)discard;`)
 };
 mat.customProgramCacheKey=()=>key+'-edge';return mat
}
// The single GLB already parsed by free.js stays owned by the prop registry.
// Clone the geometry once per active habitat, sharing its sRGB texture.
// FORGE2: asset.lods (LOD1, LOD2) -> instancje potomne; podzial wg odleglosci od kamery przy kazdej aktualizacji macierzy
// (przed wyslaniem buforow), wiec habitat dalej pisze wszystkie egzemplarze do jednego InstancedMesh.
export const LOD_NEAR=70,LOD_MID=125;
export function detailedTree(asset,H,cap=180,name='treeMeshy',ring=null){
 const scale=asset.scale||[23,28,23],g=shadeOf(asset.geo,scale);
 const alpha=!!asset.alpha,wind=!!g.getAttribute('floraWind');
 let mat=new T.MeshBasicMaterial({map:asset.map,vertexColors:true,alphaTest:alpha?.5:0,side:alpha?T.DoubleSide:T.FrontSide});
 if(wind)windy(mat);if(ring)edge(mat,ring);
 mat=clearView(mat,H,scale[1]*.95,14);/* szerokie korony (SARGA) nie mieszczą się w kapsule: liście tuż przy obiektywie rozrzedzają się zawsze */
 const o=new T.InstancedMesh(g,mat,cap);o.name=name;o.frustumCulled=false;o.count=0;
 o.userData.trunk=g.userData.trunk??=trunkRadius(g);
 const lods=(asset.lods||[]).filter(Boolean);
 if(wind)o.onBeforeRender=()=>{floraTime.value=performance.now()/1000};
 if(!lods.length)return o;
 const kids=lods.map((q,i)=>{const k=new T.InstancedMesh(shadeOf(q,scale),mat,cap);k.name=name+'_lod'+(i+1);k.frustumCulled=false;k.count=0;o.add(k);return k});
 const src=new Float32Array(cap*16),lvl=new Int8Array(cap),eye=new T.Vector3().copy(H.pos),local=new T.Vector3(),inv=new T.Matrix4();
 let srcN=0,seen=-1,sig='';o.userData.all=()=>o.instanceMatrix.version!==seen?null:{a:src,n:srcN}; // pełny zbiór sprzed podziału na poziomy szczegółu
 const look=(r,s,cam)=>{eye.setFromMatrixPosition(cam.matrixWorld);floraTime.value=performance.now()/1000};
 o.onBeforeRender=look;for(const k of kids)k.onBeforeRender=look;
 const base=o.updateMatrixWorld;
 o.updateMatrixWorld=function(force){
  base.call(this,force);
  const im=o.instanceMatrix;
  if(im.version!==seen){srcN=Math.min(cap,o.count);src.set(im.array.subarray(0,srcN*16));lvl.fill(-1);sig=''}
  local.copy(eye).applyMatrix4(inv.copy(o.matrixWorld).invert());
  const lim=[LOD_NEAR*gfx.far,LOD_MID*gfx.far];let key='';
  for(let i=0;i<srcN;i++){
   const big=Math.hypot(src[i*16+4],src[i*16+5],src[i*16+6]);
   const d=Math.hypot(src[i*16+12]-local.x,src[i*16+13]-local.y,src[i*16+14]-local.z)*(big>2.8?.5:1); // drzewa monumentalne: szczegół dwa razy dalej
   let l=d<lim[0]?0:d<lim[1]?1:2;
   // histereza 6 j.: brak migotania na granicy
   const p=lvl[i];if(p>=0&&p!==l&&Math.abs(d-lim[Math.min(p,l)])<6)l=p;
   l=Math.min(l,kids.length);lvl[i]=l;key+=l
  }
  if(key===sig&&im.version===seen)return;
  sig=key;const outs=[o,...kids],cnt=outs.map(()=>0);
  for(let i=0;i<srcN;i++){const t=outs[lvl[i]];t.instanceMatrix.array.set(src.subarray(i*16,i*16+16),cnt[lvl[i]]++*16)}
  outs.forEach((t,j)=>{t.count=cnt[j];t.instanceMatrix.needsUpdate=true});
  seen=im.version
 };
 return o
}
// Promien kolizji pnia przy skali 1 (jednostki gry): 80. percentyl odleglosci od osi wierzcholkow
// na wysokosci kolan (0.8-2.4 j.), bez dalekich elementow (liany, galezie) powyzej 7 j. od osi.
export function trunkRadius(g){
 const p=g.attributes.position,r=[];
 for(let i=0;i<p.count;i++){const y=p.getY(i);if(y<.8||y>2.4)continue;const d=Math.hypot(p.getX(i),p.getZ(i));if(d<7)r.push(d)}
 if(r.length<8)return 1.43;
 r.sort((a,b)=>a-b);return Math.max(1.43,r[Math.floor(r.length*.8)])
}
