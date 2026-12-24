import * as T from 'three';
import {V,surfaces,named,sprite,NOISE,getter} from '../sanctuary-kit.js';
/* Sanktuarium Regulusa, „Arena Ostrzy”: piaskowiec, piach, żelazo i brąz; zbrocza ostrzy grzywy, proporce na wietrze, kurz nad areną,
   piach sypiący się z wyłomu w murze; po sekrecie blizna na posągu ojca, ostrza zapalane od ściętego i jego widmo na dawnym miejscu.
   Części wspólne: sanctuary-view.js. */
const {smoothstep:sm}=T.MathUtils,RAD=Math.PI/180;
/* Lew: Regulus (0), sierp nad nim, zad z Denebolą (8); x rośnie na wschód, jak na niebie */
const LEO={y:1.6,first:[0,1,2,3],s:[[0,0,.80,'#dbe8ff'],[-.08,1.2,.39,'#eef3ff'],[.7,1.95,.55,'#ffd9a0'],[.5,2.85,.39,'#fff0cf'],[-.95,3.5,.36,'#ffcf98'],[-1.4,2.95,.39,'#ffe3b0'],[4.0,2.1,.47,'#eef3ff'],[4.0,.85,.41,'#eef3ff'],[6.1,.65,.63,'#e6eeff'],[4.6,-.4,.28,'#fff3dd']],
 l:[[0,1],[1,2],[2,3],[3,4],[4,5],[2,6],[6,8],[8,7],[7,0],[6,7],[7,9]]};

function materials(dir,lm){
 const {std,nm,map}=surfaces(dir,lm,[.92,.74,.86],[1.16,1.02,.86]);
 return named({
  rock:std('rock',{map:map('tex_rock.webp',true),...nm('tex_rock_n.webp',1),roughness:.95,metalness:0,color:0xffffff,envMapIntensity:.6}),
  block:std('block',{map:map('tex_block.webp',true),...nm('tex_block_n.webp',.9),roughness:.93,metalness:0,envMapIntensity:.6}),
  sand:std('sand',{...nm('tex_sand_n.webp',.7),color:0xb98a58,roughness:1,metalness:0,envMapIntensity:.35}),
  metal:std('metal',{map:map('tex_metal.webp',true),...nm('tex_metal_n.webp',.8),roughness:.5,metalness:.62,envMapIntensity:1.25,emissive:0x3a1a08,emissiveIntensity:.16}),
  glow:new T.MeshBasicMaterial({color:new T.Color(.5,.28,.1)})})}

/* proporzec: czerwień, złote słońce z trzynastoma promieniami (grzywa) */
function cloth(){
 const c=document.createElement('canvas');c.width=128;c.height=384;const x=c.getContext('2d');x.fillStyle='#7c1410';x.fillRect(0,0,128,384);x.fillStyle='#651009';for(let i=0;i<384;i+=6)x.fillRect(0,i,128,2);
 x.fillStyle='#d79a3c';x.fillRect(6,0,5,384);x.fillRect(117,0,5,384);x.save();x.translate(64,130);for(let i=0;i<13;i++){x.save();x.rotate((-78+13*i)*RAD);x.beginPath();x.moveTo(-3.4,-24);x.lineTo(-4,-44);x.lineTo(0,-54);x.lineTo(4,-44);x.lineTo(3.4,-24);x.fill();x.restore()}
 x.beginPath();x.arc(0,0,17,0,7);x.fill();x.fillStyle='#7c1410';x.beginPath();x.arc(0,0,10,0,7);x.fill();x.restore();x.fillStyle='#d79a3c';for(const y of [214,226,300])x.fillRect(18,y,92,y===226?3:6);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.userData.own=true;return t}

export function leoView({G,s,root,time}){
 const {D}=s,{S}=G,A=D.floors.find(f=>f.id==='arena'),HB=D.hub,cut=D.blades.findIndex(b=>b.cut),add=(o,p=root)=>{o.frustumCulled=false;o.userData.cull=false;p.add(o);return o};
 // układ ostrza jak w skrypcie Blendera: środek, odchylenie do tyłu, przesunięcie, obrót o th
 const frame=(b,y=0)=>new T.Matrix4().makeTranslation(HB.x,HB.y,HB.z).multiply(new T.Matrix4().makeRotationX(-HB.tilt*RAD)).multiply(new T.Matrix4().makeTranslation(0,0,b.z)).multiply(new T.Matrix4().makeRotationZ(-b.th*RAD)).multiply(new T.Matrix4().makeTranslation(0,y,0));

 /* ————— zbrocza ostrzy: żar w rowku, zapalany od ściętego ostrza na boki ————— */
 const N=D.blades.length,lv=new Float32Array(N),veinG=new T.BoxGeometry(1,1,1);veinG.translate(0,.5,0);
 const vein=add(new T.InstancedMesh(veinG,new T.MeshBasicMaterial(),N*2)),low=new T.Color(.42,.13,.035),hot=new T.Color(3.0,1.55,.5),c=new T.Color();
 D.blades.forEach((b,i)=>{const y0=48,y1=b.cut?b.r1-3:b.full*b.taper;for(const e of [0,1])vein.setMatrixAt(i*2+e,frame(b,y0).multiply(new T.Matrix4().makeTranslation(0,0,e?-2.5:2.5)).scale(V(1.5,Math.max(.1,y1-y0),.25)));vein.setColorAt(i*2,low);vein.setColorAt(i*2+1,low)});vein.name='sanct_zbrocza';

 /* ————— widmo ściętego ostrza na jego dawnym miejscu ————— */
 const ghU={t:time,k:{value:0}},ghost=(()=>{const b=D.blades[cut],L=b.full-b.r1,w=b.w,q=[[-w,-.42*w],[w,.42*w],[w,L*.72],[0,L],[-w,L*.72]],sh=new T.Shape(q.map(p=>new T.Vector2(...p))),g=new T.ShapeGeometry(sh);
  const m=add(new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:ghU,vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:NOISE+`uniform float t,k;varying vec2 v;void main(){float w=${w.toFixed(2)},L=${L.toFixed(2)},y=v.y/L,tw=w*clamp((1.-y)/.28,.0,1.),e=1.-smoothstep(0.,2.4,min(w*step(y,.72)+tw*step(.72,y)-abs(v.x),v.y-.42*v.x+1.2)),n=n2(vec2(v.x*.22,v.y*.11-t*.6)),r=smoothstep(k*1.25-.25,k*1.25-.45,y);float a=(.10+.30*n*n+.9*e+.8*smoothstep(1.,.2,abs(v.x)))*r;gl_FragColor=vec4(mix(vec3(1.,.42,.10),vec3(1.,.85,.5),e),a*.85);}`})));
  m.applyMatrix4(frame(b,b.r1));m.visible=false;return m})();

 /* ————— proporce: fala rośnie ku dołowi ————— */
 const flagU={t:time},flagG=new T.PlaneGeometry(9.6,28.8,4,14);flagG.translate(0,-14.4,0);
 const flagM=new T.MeshStandardMaterial({map:cloth(),side:T.DoubleSide,roughness:.9,metalness:0,envMapIntensity:.5,emissive:0x5a0f08,emissiveIntensity:.35});flagM.name='sanct_proporzec';
 flagM.onBeforeCompile=sh=>{sh.uniforms.ft=flagU.t;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float ft;').replace('#include <beginnormal_vertex>',`float fp=instanceMatrix[3].x*.7+instanceMatrix[3].z*.3,fd=-position.y/28.8,fw=fd*3.+position.x*.16-ft*3.1+fp;
 vec3 objectNormal=normalize(vec3(-cos(fw)*.45*fd,-cos(fw)*.4*fd,1.));`).replace('#include <begin_vertex>','vec3 transformed=position+vec3(sin(ft*.8+fp)*1.2*fd*fd,1.8*fd*fd,(sin(fw)*2.6+2.2)*fd);')};flagM.customProgramCacheKey=()=>'sanct-proporzec';
 const flags=add(new T.InstancedMesh(flagG,flagM,D.poles.length));flags.name='sanct_proporce';D.poles.forEach(([x,z,y,h,a],i)=>flags.setMatrixAt(i,new T.Matrix4().makeTranslation(x,y+h-3.4,z).multiply(new T.Matrix4().makeRotationY(a*RAD)).multiply(new T.Matrix4().makeTranslation(0,0,.9))));

 /* ————— kurz niesiony tuż nad piaskiem areny ————— */
 const dustU={t:time,f:{value:.5}},haze=add(new T.Mesh(new T.CircleGeometry(85,48),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:dustU,vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:NOISE+'uniform float t,f;varying vec2 v;void main(){vec2 p=vec2(v.x*.9+v.y*.25,v.y-v.x*.25);float a=n2(vec2(p.x*.018-t*.55,p.y*.085)),b=n2(vec2(p.x*.05-t*1.3,p.y*.24+a*2.)),w=n2(p*.013+vec2(-t*.12,3.));float d=smoothstep(.52,.95,a*.55+b*.45)*smoothstep(.25,.75,w)*(1.-smoothstep(66.,85.,length(v)));gl_FragColor=vec4(.93,.70,.44,d*f);}'})));
 haze.rotation.x=-Math.PI/2;haze.position.set(A.x,A.y+1.5,A.z);

 /* ————— piach sypiący się z wyłomu w murze i z krawędzi skały: wstęgi w dół ————— */
 const fallU={t:time},falls=(()=>{const pos=[],uv=[],id=[],K=10;const strip=(x,z,y,az,w,h)=>{const b=pos.length/3,ux=Math.cos(az*RAD),uz=-Math.sin(az*RAD),nx=Math.sin(az*RAD),nz=Math.cos(az*RAD);for(let k=0;k<=K;k++){const q=k/K,o=5*Math.sqrt(q)+.6,ww=w*(1+.35*q);for(const e of [-1,1]){pos.push(x+ux*e*ww+nx*o,y-q*h,z+uz*e*ww+nz*o);uv.push((e*.5+.5)*w*.5+x,q)}if(k<K){const j=b+k*2;id.push(j,j+2,j+1,j+1,j+2,j+3)}}};
  for(const a of [106,114,122])strip(A.x+114*Math.sin(a*RAD),A.z+114*Math.cos(a*RAD),A.y+.4,a,3.6+(a%3),150);for(const [x,z,a] of [[-96,34,-70],[92,-46,116],[-60,-88,214]])strip(x,z,-6,a,3.2,170);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(id);
  return add(new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:fallU,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:NOISE+'uniform float t;varying vec2 v;void main(){float q=sqrt(v.y),a=n2(vec2(v.x*2.6,q*9.-t*2.6)),b=n2(vec2(v.x*7.,q*26.-t*6.));float d=smoothstep(.30,.85,a*.6+b*.5)*pow(1.-v.y,1.5)*smoothstep(0.,.02,v.y+.01);gl_FragColor=vec4(mix(vec3(.86,.60,.36),vec3(1.,.82,.56),b),d*.75);}'})))})();

 let glowS,glowA,glS,glA;const dim=new T.Color(.55,.26,.09),lit3=new T.Color(3.2,1.75,.62),st=D.solids.find(o=>o.k==='statue'),scarP=V(st.x-14,st.y0+(st.y1-st.y0)*.62,st.z),stump=V(0,0,0).applyMatrix4(frame(D.blades[cut],D.blades[cut].r1));
 function build(src,mech){
  const get=getter(src),glow=n=>{const o=get(n,mech),m=new T.MeshBasicMaterial({color:dim.clone(),side:T.DoubleSide});m.name='sanct_zar';o.traverse(x=>{if(x.isMesh)x.material=m});return m};
  glowS=glow('scar');glowA=glow('cutA');glow('cutB').color=glowA.color;
  glS=sprite(0xff9a40,46,.0);glS.position.copy(scarP);glA=sprite(0xff9a40,70,.12);glA.position.copy(stump);mech.add(glS,glA)}
 return {
  surfaces:materials,build,
  sky:{figure:LEO,scale:70,pos:[60,430,-860]},beams:[[scarP,stump]],beamCol:[1,.62,.25],
  sound:{noise:[[210,.5,.06],[680,1.6,.016],[2600,.8,.004]],drone:[[49,.045],[73.4,.03],[73.9,.026]],every:[4.5,6],notes:[98,130.8,146.8],bell:[[1,.05],[1.51,.02],[2.74,.012],[4.1,.005]]},
  motes:{n:620,box:[640,150,700],at:[20,-46,130],col:[1,.72,.42],wind:26},
  // grzywa świeci sama z siebie: słabiej, żeby było widać pysk i sierść
  guardian(m){m.traverse(o=>{if(o.isMesh&&o.material?.color){o.material.color.setRGB(.62,.56,.50);o.material.emissiveIntensity=.10}})},
  show(d){haze.visible=d<2600;flags.visible=falls.visible=d<5000;vein.visible=d<9000},
  tick(dt,{on,lit,pulse,ev}){
   for(let i=0;i<N;i++){const n=Math.abs(i-cut),w=lit&&(ev>20||ev-1.6>n*.22)?1:0;lv[i]+=(w-lv[i])*(1-Math.exp(-dt*3));const f=(.9+.1*Math.sin(S.t*1.7+i*1.3))*(1+.5*pulse);for(const e of [0,1])vein.setColorAt(i*2+e,c.copy(low).lerp(hot,lv[i]).multiplyScalar(f))}vein.instanceColor.needsUpdate=true;
   ghU.k.value=lit?ev>20?1:sm(ev,1.8,3.6):0;ghost.visible=lit>0;dustU.f.value=.55+.35*Math.sin(S.t*.23)**2+.3*pulse;
   glowS.color.copy(dim).lerp(lit3,on*(.8+.2*Math.sin(S.t*2)));glowA.color.copy(dim).lerp(lit3,lit*.9);glS.material.opacity=.45*on+.3*pulse;glA.material.opacity=.12+.42*lit+.25*pulse;glA.scale.setScalar(66+40*lit+50*pulse)}}}
leoView.beacon={col:0xffb45c,at:[0,120,-80]};
