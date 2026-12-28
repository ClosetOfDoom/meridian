// BUDOWNICTWO OSAD: domy, ozdoby dachów, okna i wieża NEMEI, SARGI i VELINU z Blendera (tools/assets/domy) w obrysach dawnych modeli z grove.js.
// Miejsca, skala, zderzenia, nazwy partii i stan osady zostają w habitat.js i settlement.js; tu jest geometria, obrys dla kamery i materiał z teksturą listwową.
// ?osady=0 albo brak plików = dawne bryły.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {relief} from './relief.js';
const DIR='assets/forge/osady/',KTO={1:'nemea',2:'sarga',3:'velin'},DOM=/^(house|villa[12]|roof[0129]|tower|paver|lamp|chimney|wreck|scaffold|campfire|stool|crate|sack|plank|torch)$/,
 PARTIE=['house','villa1','villa2','roof0','roof1','roof2','lights','tower','paver','lamp','flame','lantern','chimney','wreck','scaffold','campfire','stool','crate','sack','plank','torch','roof9'];
export const osady={},ON=()=>new URLSearchParams(location.search).get('osady')!=='0';let start=null;
function siatka(o){ // pozycje z kwantyzacji do jednostek gry; barwa w pliku = połowa mnożnika
 o.updateWorldMatrix(true,false);const s=o.geometry,p=s.attributes.position,a=new Float32Array(p.count*3),v=new T.Vector3(),g=new T.BufferGeometry();
 for(let i=0;i<p.count;i++)v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).toArray(a,i*3);
 g.setAttribute('position',new T.BufferAttribute(a,3));for(const k of ['normal','uv','color'])g.setAttribute(k,s.attributes[k]);g.setIndex(s.index);g.computeBoundingBox();g.computeBoundingSphere();return g}
const obraz=url=>fetch(url).then(r=>{if(!r.ok)throw Error(url+' '+r.status);return r.blob()}).then(b=>createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'}));
function tekstura(img,srgb,an){const t=new T.Texture(img);t.flipY=false;if(srgb)t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=an;t.needsUpdate=true;return t}
export function loadOsady(renderer){
 if(!ON())return Promise.resolve();const an=Math.min(8,renderer?.capabilities.getMaxAnisotropy()||4);
 return start??=Promise.all(Object.entries(KTO).map(async([eco,n])=>{try{
  const [g,k,m]=await Promise.all([new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(DIR+n+'.glb'),obraz(DIR+n+'_kolor.webp'),obraz(DIR+n+'_nm.webp')]),geo={};
  g.scene.traverse(o=>{if(o.isMesh)geo[o.name]=siatka(o)});for(const x in geo)if(geo['k_'+x])geo[x].userData.obrys=geo['k_'+x];
  osady[eco]={geo,map:tekstura(k,true,an),nm:tekstura(m,false,2)}}catch(e){console.error('[osady] nie wczytano',n,e)}}))}
// podmiana brył w banku strefy; zwraca nazwy podmienionych partii. Geometria jest kopią (strefa zwalnia ją przy wyjściu), dane wierzchołków wspólne
export function osada(bank,b){
 const s=b.eco&&osady[b.eco];if(!s||!ON())return [];const out=[];
 for(const k of PARTIE){const g=k==='roof9'?s.geo.palik:s.geo[k]; // 'roof9' i 'blask' scala osada-nemea.js, tu tylko materiał
  if(!g||!bank[k]||bank[k].userData.osada)continue;const q=new T.BufferGeometry();for(const a in g.attributes)q.setAttribute(a,g.attributes[a]);q.setIndex(g.index);q.boundingBox=g.boundingBox.clone();q.boundingSphere=g.boundingSphere.clone();q.userData={osada:b.eco,obrys:g.userData.obrys};bank[k].dispose();bank[k]=q;out.push(k)}
 return out}
export const domowe=(name,g)=>DOM.test(name)&&!!g.userData.osada;
/* materiał partii (MeshBasic strefy): listwa, normalne, odcień różny dla każdego domu; chorągwie na masztach (roof2) falują */
export function budulec(mat,g,name){
 const s=osady[g.userData.osada];mat.map=s.map;const prev=mat.onBeforeCompile,key=mat.customProgramCacheKey(),flaga=name==='roof2',e=g.userData.osada,sila=name==='paver'?[0,1.35,1.2,1.05][e]:[0,2.7,2.15,2.9][e];
 mat.onBeforeCompile=(sh,r)=>{prev.call(mat,sh,r);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vNr,vViewPosition;varying float vOd;').replace('#include <project_vertex>',`${flaga?'if(uv.y>.5&&uv.y<.625){float fu=uv.x*12.;transformed.z+=(.10*fu+.02*fu*fu)*sin(clock*4.6-fu*1.5+instanceMatrix[3].x);transformed.y+=.05*fu*sin(clock*3.1-fu*1.1);}':''}
  #include <project_vertex>
  vNr=normalMatrix*(mat3(instanceMatrix)*normal);vViewPosition=-mvPosition.xyz;vOd=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vNr,vViewPosition;varying float vOd;').replace('#include <color_fragment>',`#include <color_fragment>
  vec3 normal=normalize(vNr);diffuseColor.rgb*=${sila.toFixed(2)}*mix(vec3(.88,.92,.99),vec3(1.10,1.04,.95),vOd);`)};
 mat.customProgramCacheKey=()=>key+'-osada'+e+(name==='paver'?'b':'')+(flaga?'f':'');
 return relief(mat,{normal:s.nm,gloss:g.userData.osada===2?.34:.24})}
/* promienie (kamera, testy zasłaniania) biorą prosty obrys zamiast kilkunastu tysięcy trójkątów */
export function obrys(o){
 if(!o.geometry.userData.obrys)return;o.raycast=function(r,h){const g=this.geometry,b=this.boundingSphere;this.geometry=g.userData.obrys;try{T.InstancedMesh.prototype.raycast.call(this,r,h)}finally{this.geometry=g}}}
