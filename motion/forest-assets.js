// ZASOBY LASÓW i materiały. NEMEA: assets/forge/nemea_* (tools/assets/nemea/build.sh), pozostałe biomy: assets/forge/las_<biom> (tools/assets/las/budowa.sh).
// Jeden atlas i jeden shader dla wszystkich roślin: wiatr w hierarchii (pień, gałąź, liść), przejścia LOD wzorem w alfie (dopełniającym się:
// piksel gaśnie w jednym poziomie dokładnie wtedy, gdy zapala się w następnym), dziura widoku kamera -> bohater, przeświecanie z maski atlasu.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {plantBend,treeBend} from './ground-react.js';
import {RL} from './relief.js';
import {ZAR,zarWierzcholek,zarPiksel} from './poswiata.js';
const DIR='assets/forge/',ATLAS=DIR+'nemea_atlas/',N3=n=>`${DIR}nemea_${n}/nemea_${n}.glb`,Z=n=>DIR+'las_zielona/'+n,
 // biom z biblioteki tools/assets/las: komplet plików w jednym katalogu; `miejsca` = bryły odkrywalnych miejsc (motion/miejsca.js)
 biomu=(k,miejsca=true)=>{const D=n=>`${DIR}las_${k}/${n}`;return {glb:['olbrzym','srednie','podszyt',...(miejsca?['miejsca']:[])].map(n=>D(n+'.glb')),info:D(k+'.json'),imp:D('dal.json'),tex:['kolor','nm','dal','dal_n'].map(n=>D(n+'.webp'))}};
// NEMEA: `stare` pierwsze pliki siatek mają uv kwadratu 2048 (atlas ma dziś 2560 px, z pasem bagna po prawej), `nowe` = opis gatunków z las_nemea
// biom -> pliki: siatki, opis gatunków, opis impostorów, atlas (barwa, normalne + prześwit), impostory (barwa, normalne)
const PLIKI={nemea:{glb:[...['olbrzym','srodkowe','podszyt'].map(N3),DIR+'las_nemea/bagno.glb',DIR+'las_nemea/miejsca.glb'],stare:3,info:ATLAS+'nemea.json',imp:ATLAS+'nemea_dal.json',nowe:DIR+'las_nemea/nemea.json',tex:['nemea_kolor','nemea_nm','nemea_dal','nemea_dal_n'].map(n=>ATLAS+n+'.webp')},
 zielona:{glb:['olbrzym.glb','srednie.glb','podszyt.glb','miejsca.glb'].map(Z),info:Z('zielona.json'),imp:Z('dal.json'),tex:['kolor','nm','dal','dal_n'].map(n=>Z(n+'.webp'))},
 lodowa:biomu('lodowa'),velin:biomu('velin'),piaskowa:biomu('piaskowa'),sarga:biomu('sarga')};
export const forestStores=Object.fromEntries(Object.keys(PLIKI).map(k=>[k,{geo:{},info:null,imp:null,map:null,nm:null,dal:null,dalN:null,ready:false,failed:false}]));const started={};
const image=url=>fetch(url).then(r=>{if(!r.ok)throw Error(url+' '+r.status);return r.blob()}).then(b=>createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'}));
function texture(img,srgb,aniso,repeat){const t=new T.Texture(img);t.flipY=false;t.premultiplyAlpha=false;if(srgb)t.colorSpace=T.SRGBColorSpace;t.wrapT=repeat?T.RepeatWrapping:T.ClampToEdgeWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=aniso;t.needsUpdate=true;return t}
// geometria z pliku: pozycje w jednostkach gry (kwantyzacja siedzi w macierzy węzła), dodatkowe zestawy uv pod własnymi nazwami
function unpack(o,ku=1){o.updateWorldMatrix(true,false);const s=o.geometry,g=new T.BufferGeometry(),p=s.attributes.position,a=new Float32Array(p.count*3),v=new T.Vector3();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);a[i*3]=v.x;a[i*3+1]=v.y;a[i*3+2]=v.z}
 g.setAttribute('position',new T.BufferAttribute(a,3));g.setAttribute('normal',s.attributes.normal);{const u=s.attributes.uv;if(ku===1)g.setAttribute('uv',u);else{const q=new Float32Array(u.count*2);for(let i=0;i<u.count;i++){q[i*2]=u.getX(i)*ku;q[i*2+1]=u.getY(i)}g.setAttribute('uv',new T.BufferAttribute(q,2))}}g.setAttribute('laW',s.attributes.uv1);g.setAttribute('laL',s.attributes.uv2);g.setAttribute('laC',s.attributes.color);g.setIndex(s.index);g.computeBoundingSphere();return g}
// atlas barwy biomu, wspólny dla lasu i rekwizytów planety (motion/ostance.js): jedna tekstura w pamięci karty
const kolory={};export const forestColor=(renderer,biom)=>kolory[biom]??=image(PLIKI[biom].tex[0]).then(i=>texture(i,true,Math.min(8,renderer?.capabilities.getMaxAnisotropy()||4),true));
export function loadForest(renderer,biom='nemea'){
 if(started[biom])return started[biom];const store=forestStores[biom],P=PLIKI[biom],L=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),an=Math.min(8,renderer?.capabilities.getMaxAnisotropy()||4),json=u=>fetch(u).then(r=>{if(!r.ok)throw Error(u+' '+r.status);return r.json()});
 started[biom]=Promise.all([P.nowe?json(P.nowe):null,...P.glb.map(u=>L.loadAsync(u)),json(P.info),json(P.imp),forestColor(renderer,biom),...P.tex.slice(1).map(image)])
 .then(([nowe,...all])=>{const glb=all.slice(0,P.glb.length),[info,imp,k,n,d,dn]=all.slice(P.glb.length);glb.forEach((f,j)=>f.scene.traverse(o=>{if(o.isMesh)store.geo[o.name]=unpack(o,j<P.stare?.8:1)}));if(nowe)Object.assign(info,nowe);
  Object.assign(store,{info,imp,map:k,nm:texture(n,false,2,true),dal:texture(d,true,2),dalN:texture(dn,false,1),ready:true})})
 .catch(e=>{console.error('[las] nie wczytano',biom,e);store.failed=true}).then(()=>store);
 return started[biom]}
const forestStore=forestStores.nemea;export {forestStore};
const GRAIN='fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))';
// światło barwy: miękki próg toon z normalnej korony; resztę (cień z mapy, AO, słońce) dokłada światło dnia
const TONE=`uniform vec3 lasSun,lasUp;uniform float lasNight;
vec3 lasTone(vec3 n,vec3 s,vec3 u){float l=smoothstep(-.42,.62,dot(n,s)),h=dot(n,u)*.5+.5;return mix(vec3(.60,.74,.92),vec3(1.24,1.16,.88),l)*(.70+.36*h);}
`;
// karta liści widziana kantem jest smugą: znika wzorem, zanim zrobi się kreską
const KANT=`if(vLc.a>.5){float f=abs(dot(normalize(cross(dFdx(vLe),dFdy(vLe))),normalize(vLe)));if(f<.09+.09*fract(${GRAIN}*5.31+.17))discard;}`;
// mech na korze i kamieniu (vLc.a < .5): próg z trzech źródeł (północ, góra, nasada) łamany jasnością kory, więc siada na płytach i omija bruzdy
// śnieg (LODOWA): leży na wszystkim, co patrzy w górę, od strony północy przykleja się do pni, u nasady zaspa
const SNIEG=o=>`if(vLc.a<.5){vec3 mp=vMp;float w=.5+.25*(sin(mp.x*.9+1.7*sin(mp.y*.6))+sin(mp.y*1.1+1.4*sin(mp.x*.8+mp.z*.7))),wd=.5+.5*sin(mp.x*5.1+2.*sin(mp.z*4.3))*sin(mp.y*4.7+2.*sin(mp.z*5.1+mp.x*3.));
 float nn=dot(n,lasPn),uu=dot(n,lasUp),k=${o.gora}*smoothstep(.22,.80,uu)+${o.polnoc}*smoothstep(.55,.98,nn)*(.4+.6*w)+${o.nasada}*(1.-smoothstep(.1,2.6,vMp.z+1.2*w-.6))*smoothstep(-.4,.4,uu);
 float q=smoothstep(.40,.60,k+.42*(w-.5)+.22*(wd-.5));// śnieg ma własną barwę: odcień kamienia lub kości z wierzchołka (do 1,9) nie może go rozjaśnić ponad biel, zostaje sam cień zagłębień
 vec3 vt=max(vLc.rgb,vec3(.05));diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.66,.76,.90),vec3(.86,.90,.95),.35+.65*clamp(uu,0.,1.))*(.93+.07*wd)*min(1.,max(vt.r,max(vt.g,vt.b)))/vt,q*.95);}`;
const MECH=o=>o.snieg?SNIEG(o):`if(vLc.a<.5){float lum=dot(diffuseColor.rgb,vec3(.33));
 vec3 mp=vMp*vec3(1.,1.,.8);float w=.5+.25*(sin(mp.x*1.3+1.7*sin(mp.z*.7))+sin(mp.y*1.5+1.4*sin(mp.z*.9+mp.x))),wd=.5+.5*sin(mp.x*6.1+2.*sin(mp.z*4.3))*sin(mp.y*5.7+2.*sin(mp.z*5.1+mp.x*3.));
 float nn=dot(n,lasPn),uu=dot(n,lasUp),k=${o.polnoc}*smoothstep(.05,.95,nn)*(1.-smoothstep(9.,40.,vMp.z))+${o.gora}*smoothstep(.30,.90,uu)+${o.nasada}*(1.-smoothstep(.2,5.,vMp.z));
 float q=smoothstep(.52,.74,k+.62*(w-.5)+.34*(wd-.5)+1.1*(min(lum,.30)-.13));lum=min(lum,.20);vec3 mo=mix(vec3(.045,.085,.014),vec3(.20,.27,.045),clamp(.15+.45*wd*w+lum*1.9,0.,1.));
 diffuseColor.rgb=mix(diffuseColor.rgb,mo*(.55+2.6*lum),q*.86);}`;
// mech na murach miejsc orientacyjnych (partie `ruin` w habitat.js, malowane wierzchołkami, bez normalnych): góry kamieni, nasady i plamy; jaskrawe zielone wstawki matowieją
export function mossy(mat){const prev=mat.onBeforeCompile,key=mat.customProgramCacheKey();
 mat.onBeforeCompile=function(sh,r){prev.call(this,sh,r);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 mkP,mkV,mkU;').replace('#include <project_vertex>',`#include <project_vertex>
  mkP=position*length(instanceMatrix[1].xyz)+fract(instanceMatrix[3].xzx*.137)*vec3(9.,0.,9.);mkV=mvPosition.xyz;mkU=normalize((modelViewMatrix*vec4(0.,1.,0.,0.)).xyz);`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 mkP,mkV,mkU;').replace('#include <color_fragment>',`#include <color_fragment>
  {vec3 c=diffuseColor.rgb;float ziel=smoothstep(1.25,1.8,c.g/max(c.r,.004))*(1.-smoothstep(.75,1.1,c.b/max(c.g,.004)));
   float u=dot(normalize(cross(dFdx(mkV),dFdy(mkV))),mkU),w=.5+.25*(sin(mkP.x*.9+1.7*sin(mkP.y*.6))+sin(mkP.z*1.1+1.4*sin(mkP.y*.8+mkP.x))),d=.5+.5*sin(mkP.x*5.3+2.*sin(mkP.y*4.1))*sin(mkP.z*4.9+2.*sin(mkP.y*5.3+mkP.x*3.));
   float q=smoothstep(.46,.70,.55*smoothstep(.25,.9,u)+.50*(1.-smoothstep(.2,8.,mkP.y))+.60*(w-.5)+.24*(d-.5));vec3 mo=mix(vec3(.040,.080,.014),vec3(.150,.215,.040),.2+.5*d*w+.3*w);
   diffuseColor.rgb=mix(mix(c*(.80+.2*w),mo,q*.88),mo*1.1,ziel);}`)};
 mat.customProgramCacheKey=()=>key+'-omsz';return mat}
// uniformy wspólne dla strefy: lasCam .. kamera w układzie strefy, lasHero .. bohater (świat)
export const forestUniforms=(st=forestStore)=>({lasCam:{value:new T.Vector3()},lasHero:{value:null},lasFoe:{value:new T.Vector4()},lasSun:{value:new T.Vector3(0,1,0)},lasSunL:{value:new T.Vector3(0,1,0)},lasUp:{value:new T.Vector3(0,1,0)},lasT:{value:0},lasW:{value:1},lasNight:{value:0},lasGrow:{value:1},lasNm:{value:st.nm},lasDal:{value:st.dal},lasDalN:{value:st.dalN},lasPn:{value:new T.Vector3(0,1,0)},lasFar:{value:new T.Vector4(640,700,4500,4900)}});
// typ: 'drzewo' | 'ziele' (ugina się pod krokiem) | 'runo' (także do ścięcia). fade [a,b,c,d]: zapala się a..b, gaśnie c..d (j. od kamery). H: wysokość modelu
// mech: porost na korze z cienia północy, od góry konarów i u nasady (kierunek północy lasPn w układzie świata), liście ustawione kantem do kamery rozpływają się
// dziura: [promień przy kamerze, promień przy bohaterze]; dalej początek i koniec zaniku na linii kamera (0) -> bohater (1): drewna i kamienia, potem liści drzew i krzewów
export const DZIURA=['4.6','3.4','.84,.96','.84,.96'];
// polysk: dopisek GLSL po oświetleniu (tylko 'drzewo'; n .. normalna w świecie, vLe .. położenie w oku), np. szkło SARGI
// poswiata: barwa świecenia (laL.y wierzchołka); domyślnie turkus grzybów i pnączy
const GLOW='vec3(.03,.62,.50)',mechKey=m=>m?'-mech'+(m.snieg?'S':'')+m.polnoc+m.gora+m.nasada:'';
export function plantMaterial(U,{typ,fade,H,st=forestStore,mech=null,dziura=DZIURA,poswiata=GLOW,polysk='',nocny=false}){
 const m=new T.MeshBasicMaterial({map:st.map,alphaTest:.5,side:T.DoubleSide}),own={lasR:{value:fade},lasH:{value:H}};m.userData.fade=fade;const niski=H<1.3,caly=typ==='drzewo'&&H>=6&&H<46; // caly: gdy linia widoku tnie sam pień, znika całe drzewo, bo korona bez pnia wisiałaby w powietrzu; niski: zaspa i ściółka nie zasłaniają bohatera: bez dziury widoku
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U,own);sh.uniforms.rlTr=RL.tr;
  const react=typ==='drzewo'?treeBend(sh):plantBend(sh,typ==='runo'?{k:.85,cut:true}:{k:.5});
  sh.vertexShader=`attribute vec2 laW,laL;attribute vec4 laC;uniform vec3 lasCam,lasHero;uniform vec4 lasR,lasFoe;uniform float lasH,lasT,lasGrow,lasW;varying vec2 vLod;varying vec3 vLn,vLe,vLa,vLb;varying vec4 vLc;varying float vLg,vFz;${caly?'varying float vPd;':''}${mech?'varying vec3 vMp;':''}${nocny?`uniform float lasNight;varying vec3 vZar${typ==='drzewo'?',vZp':''};`+ZAR:''}
`+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  vec3 base=instanceMatrix[3].xyz;float ims=length(instanceMatrix[1].xyz);
  {vec3 q=base;q.y+=clamp(lasCam.y-base.y,0.,lasH*ims*.8);float ld=distance(q,lasCam);
   vLod=vec2(smoothstep(lasR.x,lasR.y,ld),smoothstep(lasR.z,lasR.w,ld));}
  float ph=base.x*.071+base.z*.053,gust=(.55+.45*sin(lasT*.63+ph*1.7))*lasW,wb=laW.x,wl=laL.x;
  {float up=clamp(position.y/max(lasH,1.),0.,1.2),a=laW.y*6.2832;
   // pień: powolne kołysanie rosnące z wysokością; gałąź: własna faza i ruch w pionie; liść: drobne drżenie
   vec2 trunk=vec2(sin(lasT*.52+ph),.7*cos(lasT*.41+ph*1.3))*up*up*lasH*.0062*(.5+gust);
   vec3 limb=vec3(sin(lasT*1.21+ph*2.+a),.55*sin(lasT*.93+a*1.7+ph),cos(lasT*1.07+a))*wb*wb*(.10+lasH*.0055)*gust;
   vec3 leaf=vec3(sin(lasT*4.3+position.y*1.9+a),sin(lasT*5.7+position.x*1.7+position.z*1.3),cos(lasT*3.9+position.z*2.1))*wl*${typ==='drzewo'?'.085':'.05'}*(.35+gust);
   transformed+=vec3(trunk.x,0.,trunk.y)+limb+leaf;}
  ${typ==='drzewo'?'float floraWind=max(wb*.8,wl*.45);':''}
  ${react}
  transformed*=smoothstep(0.,1.,lasGrow*1.6-.6*fract(base.x*.137+base.z*.071));
  if(vLod.x<=0.||vLod.y>=1.)transformed*=0.;
  vLc=laC*vec4(2.,2.,2.,1.);vLg=laL.y;vFz=laW.y;vLn=mat3(modelMatrix)*mat3(instanceMatrix)*normal;${mech?'vMp=vec3(position.xz*ims,position.y*ims);':''}${nocny?zarWierzcholek(typ==='drzewo'):''}`).replace('#include <project_vertex>',`#include <project_vertex>
  vLe=mvPosition.xyz;vLa=(viewMatrix*vec4(lasHero,1.)).xyz+vec3(0.,2.6,0.);vLb=(viewMatrix*vec4(lasFoe.xyz,1.)).xyz+vec3(0.,1.6,0.);${caly?`
  {vec3 o=normalize((modelViewMatrix*vec4(instanceMatrix[1].xyz,0.)).xyz),q=(modelViewMatrix*vec4(base,1.)).xyz,k=vLa-o*dot(vLa,o);q-=o*dot(q,o);float s=dot(q,k)/max(dot(k,k),1e-3);vPd=vLa.z<-.5?(1.-smoothstep(2.4,4.2,length(q-k*clamp(s,0.,1.))))*(1.-smoothstep(.84,.98,s)):0.;}`:''}`);
  sh.fragmentShader=`varying vec2 vLod;varying vec3 vLn,vLe,vLa,vLb;varying vec4 vLc;varying float vLg,vFz;${caly?'varying float vPd;':''}uniform vec4 lasFoe;uniform sampler2D lasNm;uniform float rlTr;${mech?'varying vec3 vMp;uniform vec3 lasPn;':''}${nocny?`varying vec3 vZar${typ==='drzewo'?',vZp':''};`:''}${TONE}`+sh.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
  ${mech&&typ==='drzewo'?KANT:''}
  {float g=${GRAIN};if(g<1.-vLod.x||g>=1.-vLod.y)discard;
   // dziura widoku: rośliny przy odcinku kamera -> bohater rozpływają się wokół tej linii, reszta drzewa zostaje pełna
   float e=length(vLe),near=1.-smoothstep(1.4,vLc.a>.5?6.5:3.2,e),hole=0.;
   if(vLa.z<-.5){float s=dot(vLe,vLa)/dot(vLa,vLa),d=length(vLe-vLa*clamp(s,0.,1.)),R=mix(${dziura[0]},${dziura[1]},clamp(s,0.,1.));hole=(1.-smoothstep(R*.62,R,d))*${dziura[2]===dziura[3]?`(1.-smoothstep(${dziura[2]},s))`:`(1.-(vLc.a>.5?smoothstep(${dziura[3]},s):smoothstep(${dziura[2]},s)))`};}
   // ta sama dziura do bestii, z którą trwa walka: węższa przy obiektywie, przy niej na szerokość ciała
   if(lasFoe.w>.01&&vLb.z<-.5){float s=dot(vLe,vLb)/dot(vLb,vLb),d=length(vLe-vLb*clamp(s,0.,1.)),R=mix(2.2,5.4,clamp(s,0.,1.));hole=max(hole,lasFoe.w*(1.-smoothstep(R*.6,R,d))*(1.-smoothstep(.86,.98,s)));}
   // liście znikają całymi kartami (każda ma własną fazę), wzór zostaje tylko na wąskim brzegu; ziarno na całej gałęzi wyglądało jak zepsuta alfa
   float zn=${niski?'0.':caly?'max(max(near,hole),vPd)*1.03':'max(near,hole*1.03)'};if(vLc.a>.5){float kf=.62*(1.-smoothstep(16.,30.,length(vLa)));zn=clamp((zn-kf*fract(vFz*7.31))/(1.-kf),0.,1.)*1.03;} // z daleka od bohatera zwykły wzór: ziarna i tak nie widać, a całe karty dawały skok obrazu
   if(zn>g)discard;}`).replace('#include <alphatest_fragment>',`{vec2 q=vMapUv*2048.;float lv=max(0.,.5*log2(max(dot(dFdx(q),dFdx(q)),dot(dFdy(q),dFdy(q)))));if(vLc.a>.5&&lv>.15)diffuseColor.a=texture2D(map,vMapUv,min(lv*.8,.9)).a;diffuseColor.a*=1.+.20*min(lv,4.);} // mipmapy zjadają pokrycie liści; alfa z gładszego poziomu: igły cieńsze od piksela nie rozsypują się w ziarno
  #include <alphatest_fragment>`).replace('#include <opaque_fragment>',`{vec3 n=normalize(vLn);${mech&&typ==='drzewo'?MECH(mech):''}outgoingLight=diffuseColor.rgb*vLc.rgb*lasTone(n,lasSun,lasUp)+vLg*${poswiata}*(.30+1.5*lasNight);${typ==='drzewo'?polysk:''}${nocny?zarPiksel(typ==='drzewo'):''}}
  #include <opaque_fragment>
  if(rlTr>0.&&vLc.a>.5)gl_FragColor.a=mix(gl_FragColor.a,-.92*texture2D(lasNm,vMapUv).b,rlTr);`)};
 m.customProgramCacheKey=()=>'las-'+typ+(nocny?'-noc':'')+(polysk?'-polysk':'')+(niski?'-n':caly?'-c':'')+(dziura===DZIURA?'':'-dz'+dziura)+mechKey(mech)+(poswiata===GLOW?'':poswiata);return m}
// ŁAMANIE (motion/breakage.js): ten sam wygląd co LOD0, ale dla zwykłej siatki: bez instancji, wiatru, przejść LOD i dziury widoku.
//  u.uCut  wysokość przełomu w jednostkach geometrii (kłoda: wzdłuż osi x), u.uSide +1 zostaje część nad linią, -1 pod nią, u.uFade 0..1 znikanie wzorem
//  Linia jest poszarpana szumem kąta wokół pnia. Gdy cięcie leży pod koroną, wszystko, co odstaje od pnia (zwisające gałęzie i liście), należy do góry.
//  Od przełomu widać środek pnia: jasne drewno z włóknami, w głębi ciemne.
export function fellMaterial(U,{st=forestStore,H,r=1,korona=0,os='y',mech=null,poswiata=GLOW}){
 const m=new T.MeshBasicMaterial({map:st.map,alphaTest:.5,side:T.DoubleSide}),u=m.userData.u={uCut:{value:-1e4},uSide:{value:1},uFade:{value:0}},own={uPien:{value:new T.Vector4(H,r,korona,os==='x'?1:0)}};
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U,own,u);sh.uniforms.rlTr=RL.tr;
  sh.vertexShader=`attribute vec2 laW,laL;attribute vec4 laC;varying vec3 vLn,vPo,vMp;varying vec4 vLc;varying float vLg,vGa;
`+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  vPo=position;vGa=laW.x;vLc=laC*vec4(2.,2.,2.,1.);vLg=laL.y;vLn=mat3(modelMatrix)*normal;vMp=vec3(position.xz,position.y)*length(modelMatrix[1].xyz);`);
  sh.fragmentShader=`varying vec3 vLn,vPo,vMp;varying vec4 vLc;varying float vLg,vGa;uniform float uCut,uSide,uFade;uniform vec4 uPien;uniform sampler2D lasNm;uniform float rlTr;uniform vec3 lasPn;float ciecie;${TONE}
`+sh.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
  {if(uFade>0.&&${GRAIN}<uFade)discard;
   vec3 q=uPien.w>.5?vec3(vPo.y,vPo.x,vPo.z):vPo;float k=atan(q.z,q.x),jag=.42*sin(k*3.+1.7)+.30*sin(k*7.+.6)+.28*sin(k*17.+2.1);
   ciecie=q.y-uCut-(vLc.a>.5?0.:jag*.06*min(uPien.x,uPien.y*7.));
   if(uPien.w<.5&&uCut<uPien.z&&vGa>.02&&length(q.xz)>uPien.y*(vLc.a>.5?1.35:2.3))ciecie=max(ciecie,.01);
   if(ciecie*uSide<0.)discard;}`).replace('#include <alphatest_fragment>',`{vec2 q=vMapUv*2048.;float lv=max(0.,.5*log2(max(dot(dFdx(q),dFdx(q)),dot(dFdy(q),dFdy(q)))));diffuseColor.a*=1.+.20*min(lv,4.);}
  #include <alphatest_fragment>`).replace('#include <opaque_fragment>',`{vec3 n=normalize(vLn);${mech?MECH(mech):''}
   if(!gl_FrontFacing&&vLc.a<.5){float k=atan(vPo.z,vPo.x),g=abs(ciecie)/max(uPien.y,.3),w=.80+.13*sin(k*41.+vPo.y*.6)+.09*sin(k*97.+vPo.y*1.7);
    diffuseColor.rgb=mix(vec3(.60,.40,.20),vec3(.42,.25,.11),smoothstep(0.,1.2,g))*w*(1.-.86*smoothstep(.5,3.2,g));n=lasUp;outgoingLight=diffuseColor.rgb*lasTone(n,lasSun,lasUp);}
   else outgoingLight=diffuseColor.rgb*vLc.rgb*lasTone(n,lasSun,lasUp)+vLg*${poswiata}*(.30+1.5*lasNight);}
  #include <opaque_fragment>
  if(rlTr>0.&&vLc.a>.5)gl_FragColor.a=mix(gl_FragColor.a,-.92*texture2D(lasNm,vMapUv).b,rlTr);`)};
 m.customProgramCacheKey=()=>'las-lamany'+mechKey(mech)+(poswiata===GLOW?'':poswiata);return m}
// cień: sama sylwetka z alfą, bez wiatru i przejść (drzewa rzucają pełny cień także wtedy, gdy kamera je przepuszcza)
export function shadowMaterial(U,st=forestStore){const m=new T.MeshBasicMaterial({map:st.map,alphaTest:.45,side:T.DoubleSide});
 m.onBeforeCompile=sh=>{sh.uniforms.lasGrow=U.lasGrow;sh.vertexShader='uniform float lasGrow;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{vec3 base=instanceMatrix[3].xyz;transformed*=smoothstep(0.,1.,lasGrow*1.6-.6*fract(base.x*.137+base.z*.071));}')};m.customProgramCacheKey=()=>'las-cien';return m}
// impostor: kwadrat zwrócony do kamery, klatka atlasu wg azymutu i wysokości (sąsiednie klatki mieszane wzorem), normalna z atlasu
export const quad=()=>{const g=new T.PlaneGeometry(2,2);g.computeBoundingSphere();return g};
export function impostorMaterial(U,{st=forestStore,k=0,r=1,h=0,grove=false,kinds=null,fade}){ // kinds = wszystkie rodzaje w jednej siatce, wybór atrybutem impK
 const m=new T.MeshBasicMaterial({map:st.dal,alphaTest:.42,side:T.DoubleSide}),WI=(st.imp.wiersze||12).toFixed(1),own={impO:{value:kinds?kinds.map(o=>new T.Vector4(o.k%2,o.k>>1,o.r,o.h)):new T.Vector4(k%2,k>>1,r,h)},lasR:{value:fade}};m.userData.fade=fade;
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U,own,AIR);sh.uniforms.rlTr=RL.tr;
  sh.vertexShader=`uniform vec3 lasCam,lasSunL;uniform vec4 impO${kinds?`[${kinds.length}]`:''},lasR;${kinds?'attribute float impK;':''}uniform float lasGrow;varying vec2 vLod,vXY,vPick;varying vec3 vSt;varying vec4 vCell;varying float vCmp,vLd;\n`+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  vec3 base=instanceMatrix[3].xyz;float ims=length(instanceMatrix[1].xyz);vec4 O=impO${kinds?'[int(impK+.5)]':''};
  ${grove?'O.x=step(.5,fract(base.x*.0137+base.z*.0171));':''}
  float gr=smoothstep(0.,1.,lasGrow*1.6-.6*fract(base.x*.137+base.z*.071));
  vec3 c=base+vec3(0.,O.w*ims,0.),v=lasCam-c;float ld=length(v);v/=max(ld,1e-3);
  {vec3 q=base;q.y+=clamp(lasCam.y-base.y,0.,O.w*ims*1.6);float l=distance(q,lasCam);vLod=vec2(smoothstep(lasR.x,lasR.y,l),smoothstep(lasR.z,lasR.w,l));}
  vec3 vt=transpose(mat3(instanceMatrix))*v/ims;
  float az=atan(vt.x,vt.z)*1.2732395,el=asin(clamp(vt.y,-1.,1.)),er=el<.56?clamp((el-.07)/.49,0.,1.):1.+clamp((el-.56)/.57,0.,1.);
  vCell=vec4(floor(az),smoothstep(.25,.75,fract(az)),floor(min(er,1.999)),smoothstep(.25,.75,fract(min(er,1.999))));vPick=vec2(O.x*8.,O.y*3.);
  vec3 rt=normalize(vec3(v.z,0.,-v.x)+vec3(1e-5,0.,0.)),up=cross(v,rt);float pull=min(O.z*ims*.45,ld*.3);
  vec3 P=c+v*pull+(rt*position.x+up*position.y)*O.z*ims*(ld-pull)/max(ld,1e-3);P=mix(base,P,gr);if(vLod.x<=0.||vLod.y>=1.)P=base;
  vXY=position.xy;vSt=transpose(mat3(instanceMatrix))*lasSunL/ims;vLd=ld;
  // światło dnia widzi płaski kwadrat: wyrównanie jasności do bryły korony
  vCmp=mix(1.,(.52+.81*.55)/(.52+.81*max(0.,dot(v,lasSunL))),1.-smoothstep(700.,850.,ld));`).replace('#include <project_vertex>','vec4 mvPosition=modelViewMatrix*vec4(P,1.);gl_Position=projectionMatrix*mvPosition;');
  sh.fragmentShader=`varying vec2 vLod,vXY,vPick;varying vec3 vSt;varying vec4 vCell;varying float vCmp,vLd;uniform sampler2D lasDalN;uniform float rlTr;uniform vec4 lasFar;${TONE}`+sh.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
  float g0=${GRAIN};if(g0<1.-vLod.x||g0>=1.-vLod.y)discard;
  float g1=fract(g0*7.13+.37),g2=fract(g0*13.7+.71);
  vec2 cell=vec2(vPick.x+mod(vCell.x+step(g1,vCell.y),8.),vPick.y+vCell.z+step(g2,vCell.w)),iuv=(cell+vec2(vXY.x*.5+.5,.5-vXY.y*.5))/vec2(16.,${WI});`).replace('#include <map_fragment>',`diffuseColor*=textureGrad(map,iuv,dFdx(vXY)*vec2(.5/16.,.5/${WI}),dFdy(vXY)*vec2(.5/16.,.5/${WI}));`).replace('#include <opaque_fragment>',`{vec3 n=normalize(texture2D(lasDalN,iuv).rgb-.5);outgoingLight=diffuseColor.rgb*lasTone(n,vSt,vec3(0.,1.,0.))*vCmp;
   outgoingLight=mix(outgoingLight,lasAir,lasMist(vLd));}
  #include <opaque_fragment>
  if(rlTr>0.)gl_FragColor.a=mix(gl_FragColor.a,-.55,rlTr);`).replace('#include <common>','#include <common>\n'+MIST)};
 m.customProgramCacheKey=()=>'las-dal'+WI+(grove?'-gaj':kinds?'-rodzaje'+kinds.length:'');return m}
// powietrze oddali: światło dnia (daylight.js) gasi swoją mgłę między 530 a 850 j.; tu przejmuje ją ten sam kolor nieba dla sylwetek, gajów
// i gruntu (frontier.js), dzięki czemu nie ma granicy między bladym środkiem a jaskrawą dalą. Kolor: AIR.lasAir (nemea-forest.js)
export const AIR={lasAir:{value:new T.Color(.32,.50,.49)}};
export const MIST=`
uniform vec3 lasAir;
float lasMist(float d){return (.40+.20*smoothstep(850.,3800.,d))*smoothstep(540.,850.,d)*(1.-smoothstep(4800.,15600.,d));}
`;
