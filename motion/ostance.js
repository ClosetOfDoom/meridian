// OSTAŃCE: rekwizyty całej planety (głaz, kryształ, filar, grzyb, drzewo) we własnej postaci dla każdego świata, na atlasie jego lasu.
// Miejsca, wielkości, kolizje i łamanie zostają z free.js: tu jest tylko bryła (wysokość 1, podstawa w zerze) i materiał ze śniegiem, mchem albo piaskiem na półkach.
// Bryły: tools/assets/las/ostance_lib.py -> assets/forge/las_<biom>/ostance.glb. ?ostance=0 = dawne modele (porównania).
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {forestColor} from './forest-assets.js';
// świat -> biom, pokrywa na półkach, świecenie własne (jak daleko od czerni w cieniu)
export const OSTANCE={ZIELONA:{biom:'zielona',pokrywa:'mech',tint:0xffffff,glow:.05,drzewo:.28},LODOWA:{biom:'lodowa',pokrywa:'snieg',tint:0xffffff,glow:.12,drzewo:.42},PIASKOWA:{biom:'piaskowa',pokrywa:'piasek',tint:0xffffff,glow:.04}};
const KRYJ={
 snieg:['vec3(.80,.86,.93)','.95','smoothstep(.30,.72,u)+.35*smoothstep(.10,.0,h)+.52*smoothstep(.35,.95,nn)*(.5+.5*w)'],
 mech:['mix(vec3(.050,.095,.016),vec3(.190,.255,.050),.25+.55*d*w)','.90','.72*smoothstep(.05,.85,u)+.62*smoothstep(.30,.02,h)+.42*smoothstep(-.1,.9,nn)'],
 piasek:['vec3(.70,.44,.22)','.90','smoothstep(.45,.85,u)+.45*smoothstep(.10,.0,h)']};
/* cieniowanie wgłębień z wierzchołka (osA; brak atrybutu, np. na odłamkach = 1) i pokrywa na tym, co patrzy w górę (układ bryły) */
export function pokrywa(mat,rodzaj,H){
 const [barwa,ile,prog]=KRYJ[rodzaj],prev=mat.onBeforeCompile,key=mat.customProgramCacheKey();
 mat.onBeforeCompile=function(sh,r){prev.call(this,sh,r);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float osA;varying float vOa;varying vec3 vOp,vOn;').replace('#include <begin_vertex>',`#include <begin_vertex>
  vOa=osA>0.?osA:1.;vOp=position;vOn=normal;`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vOa;varying vec3 vOp,vOn;').replace('#include <map_fragment>',`#include <map_fragment>
  {vec3 q=vOp*${H.toFixed(1)};float u=normalize(vOn).y,nn=normalize(vOn).x,h=vOp.y,w=.5+.25*(sin(q.x*.7+1.7*sin(q.y*.5))+sin(q.z*.8+1.4*sin(q.x*.6+q.y*.4))),d=.5+.5*sin(q.x*3.1+2.*sin(q.z*2.3))*sin(q.y*2.7+2.*sin(q.z*3.1+q.x*2.));
   float k=smoothstep(.42,.62,${prog}+.40*(w-.5)+.24*(d-.5));${'' /* liście i igły mają własną barwę: pokrywa tylko na skale i korze (lewa część atlasu) */}
   if(vMapUv.x<.376)diffuseColor.rgb=mix(diffuseColor.rgb,${barwa}*(.90+.10*d),k*${ile});diffuseColor.rgb*=vOa;}`)};
 mat.__key=key+'-os'+rodzaj+H.toFixed(0);const full=mat.__key;mat.customProgramCacheKey=()=>full;return mat}
function bryla(o,wys){
 o.updateWorldMatrix(true,false);const s=o.geometry,P=s.attributes.position,C=s.attributes.color,U=s.attributes.uv,N=s.attributes.normal,n=P.count,p=new Float32Array(n*3),q=new Float32Array(n*3),u=new Float32Array(n*2),a=new Float32Array(n),v=new T.Vector3(),g=new T.BufferGeometry();
 for(let i=0;i<n;i++){v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld).divideScalar(wys);v.toArray(p,i*3);v.fromBufferAttribute(N,i).normalize().toArray(q,i*3);u[i*2]=U.getX(i);u[i*2+1]=U.getY(i);a[i]=Math.min(1,Math.max(.12,2*C.getY(i)))}
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(q,3));g.setAttribute('uv',new T.BufferAttribute(u,2));g.setAttribute('osA',new T.BufferAttribute(a,1));g.setIndex(s.index?[...s.index.array]:null);g.computeBoundingBox();g.computeBoundingSphere();return g}
/* wczytanie jednego świata: {rodzaj: {geo, lod, map, H}}; brak pliku = dawne modele */
export async function ostance(swiat,renderer){
 const o=OSTANCE[swiat];if(!o||new URLSearchParams(location.search).get('ostance')==='0')return null;
 try{const [g,map]=await Promise.all([new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`assets/forge/las_${o.biom}/ostance.glb`),forestColor(renderer,o.biom)]),M={},out={};
  g.scene.traverse(m=>{if(m.isMesh)M[m.name]=m});
  for(const n in M){const r=/^o([a-z]+)0_l0$/.exec(n);if(!r)continue;const b=new T.Box3().setFromObject(M[n]),H=b.max.y;out[r[1]]={geo:bryla(M[n],H),lod:bryla(M['o'+r[1]+'0_l1'],H),map,H,opis:o}}
  return out}catch(e){console.error('[ostance] nie wczytano',swiat,e);return null}}
