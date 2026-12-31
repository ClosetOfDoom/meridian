/* STUDIO STWORZEŃ – ciało czworonoga i najeźdźcy (SP.biped: dwie nogi, stany walki, pancerz w motion/trooper.js) w grze, wspólne dla wszystkich gatunków (opis gatunku: motion/species.js, modele: tools/blender/creature_*.py).
   GLB: body0/body1/body2 = LOD 0/1/2 na jednym szkielecie o stałych nazwach kości, klipy 30 kl./s. Decyzje podejmują motion/foe-mind.js i motion/herd.js; tu jest tylko ciało.
   Klatka: stan z pól właściciela (warn, wind, low, hop, thr, stun, mind, pose, sip) -> próbka jednego klipu -> gaśnięcie różnicy po zmianie stanu
   (inercyjnie, bez przerywania ruchu) -> warstwy proceduralne (spojrzenie, reakcje, zakręt, ogon) -> stopy: faza z przebytej drogi,
   stopa podporowa przytrzymana w miejscu, wysokość i nachylenie gruntu, dwukostkowa kinematyka odwrotna.
   Osobnik: proporcje (skala każdej kości z ziarna i wieku), wielkość, barwa jasnych i ciemnych partii, znaki, świecenie, temperament (SP.traits). Młode mają krótszy pysk i tułów,
   dłuższe nogi i większą głowę, nie tylko mniejszą skalę. Zmierzone wymiary szkieletu liczą się raz na osobnika, więc stopy trafiają w grunt przy każdych proporcjach.
   Reakcje: react(inst, rx), rx = {kind 0 bark | 1 głowa | 2 zgięcie | 3 utrata równowagi | 4 powalenie, fx, sx, amp, dur, hold, up, twist, side};
   fx: pchnięcie wzdłuż ciała (+ do przodu), sx: w bok (+ w lewo zwierzęcia, lokalne +X). Pole o.rx właściciela (motion/deaths.js) jest odczytywane samo: nowy obiekt = nowa reakcja;
   tu upływa jego czas (t, hold) i tu znika po dur, tak samo jak u postaci z motion/cast.js – hold wstrzymuje też odrzut w deaths.reel. */
import * as T from 'three';import {LEAD} from './impact.js';
import {osobnik} from './species.js';
import {seeThrough} from './see-through.js';
import {trooper} from './trooper.js';
const FPS=30,TAU=Math.PI*2,clamp=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const LEAP=.27; // jak w foe-mind.js: ostatnie 0,27 s zapowiedzi to skok
// czas gaśnięcia różnicy przy wejściu w stan (s); domyślnie .2
const FADE={wind:.13,leap:.04,leapclaw:.04,leapclawL:.04,land:.05,back:.1,evadeL:.07,evadeR:.07,hitL:.06,hitR:.06,hitF:.06,strike:.05,block:.12,fallB:.07,fallF:.07,fallL:.07,fallR:.07,riseB:.1,riseF:.1,stagB:.06,stagF:.06,stagL:.06,stagR:.06,evade:.07,stagger:.08,staggerR:.08,death:.12,deathR:.12,look:.5,roar:.25,eat:.55,rest:.7,idle:.32,run:.24,trot:.24,walk:.28,bite:.09,claw:.09,drink:.6,alert:.16};
const LOOP={block:1,turn:1,idle:1,look:1,walk:1,trot:1,run:1,stalk:1,prowl:1,turnL:1,turnR:1,eat:1,rest:1,drink:1};
// kości skalowane razem: nazwa grupy -> kości (SP.traits zwraca mnożniki grup)
const GROUP={head:['Head','Jaw','EarL','EarR','HornL','HornR'],jaw:['Jaw'],ear:['EarL','EarR'],horn:['HornL','HornR'],mane:['ManeN','ManeS'],neck:['Neck1','Neck2'],tail:['Tail1','Tail2','Tail3','Tail4','Tail5','Tail6'],
 leg:['UpperArm','Forearm','Paw','ToeIn','ToeOut','Thigh','Shin','Hock','ToeHIn','ToeHOut'],varA:['VarA'],varB:['VarB'],varAn:['VarAn'],varBn:['VarBn','VarBh'],paw:['Paw','ToeIn','ToeOut','Hock','ToeHIn','ToeHOut']};

// ————— kwaterniony na tablicach —————
function mul(o,i,a,j,b,k){const ax=a[j],ay=a[j+1],az=a[j+2],aw=a[j+3],bx=b[k],by=b[k+1],bz=b[k+2],bw=b[k+3];o[i]=ax*bw+aw*bx+ay*bz-az*by;o[i+1]=ay*bw+aw*by+az*bx-ax*bz;o[i+2]=az*bw+aw*bz+ax*by-ay*bx;o[i+3]=aw*bw-ax*bx-ay*by-az*bz}
function mulInv(o,i,a,j,b,k){const ax=-a[j],ay=-a[j+1],az=-a[j+2],aw=a[j+3],bx=b[k],by=b[k+1],bz=b[k+2],bw=b[k+3];o[i]=ax*bw+aw*bx+ay*bz-az*by;o[i+1]=ay*bw+aw*by+az*bx-ax*bz;o[i+2]=az*bw+aw*bz+ax*by-ay*bx;o[i+3]=aw*bw-ax*bx-ay*by-az*bz} // a^-1 b
function turn(o,i,q,j,x,y,z){const a=q[j],b=q[j+1],c=q[j+2],w=q[j+3],tx=2*(b*z-c*y),ty=2*(c*x-a*z),tz=2*(a*y-b*x);o[i]=x+w*tx+b*tz-c*ty;o[i+1]=y+w*ty+c*tx-a*tz;o[i+2]=z+w*tz+a*ty-b*tx}
function norm(o,i){const l=1/Math.sqrt(o[i]*o[i]+o[i+1]*o[i+1]+o[i+2]*o[i+2]+o[i+3]*o[i+3]||1);o[i]*=l;o[i+1]*=l;o[i+2]*=l;o[i+3]*=l}
// najkrótszy obrót a -> b (dowolne długości)
function arc(o,i,ax,ay,az,bx,by,bz){const w=Math.sqrt((ax*ax+ay*ay+az*az)*(bx*bx+by*by+bz*bz))+ax*bx+ay*by+az*bz;o[i]=ay*bz-az*by;o[i+1]=az*bx-ax*bz;o[i+2]=ax*by-ay*bx;o[i+3]=w;if(w<1e-6)o[i+1]=1;norm(o,i)}
// skręt (Y) * pochylenie (X, + pysk w dół) * przechył (Z)
function euler(o,i,x,y,z){const a=Math.sin(x/2),b=Math.cos(x/2),c=Math.sin(y/2),d=Math.cos(y/2),e=Math.sin(z/2),f=Math.cos(z/2);o[i]=a*d*f+b*c*e;o[i+1]=b*c*f-a*d*e;o[i+2]=b*d*e-a*c*f;o[i+3]=b*d*f+a*c*e}

export function creature(G,gltf,SP){
 const NAME=SP.name,GAITS=SP.gaits,LODS=SP.lods,ATT=SP.attacks||{far:['leap'],near:[]},PREY=SP.role==='prey',BI=!!SP.biped;
 const src=gltf.scene;src.updateMatrixWorld(true);
 // ————— szkielet —————
 const rootBone=src.getObjectByName('Root'),names=[],nodes=[];rootBone.traverse(b=>{if(b.isBone){names.push(b.name);nodes.push(b)}});
 const N=names.length,id=Object.fromEntries(names.map((n,i)=>[n,i])),par=new Int16Array(N),RT=new Float32Array(N*3),RQ=new Float32Array(N*4);
 for(let i=0;i<N;i++){par[i]=i?id[nodes[i].parent.name]:-1;nodes[i].position.toArray(RT,i*3);nodes[i].quaternion.toArray(RQ,i*4)}
 const LEG=BI?['Left','Right'].map(s=>[s+'UpLeg',s+'Leg',s+'Foot',s+'ToeBase',s+'ToeBase'].map(n=>id[n])):[['UpperArm_L','Forearm_L','Paw_L','ToeIn_L','ToeOut_L'],['UpperArm_R','Forearm_R','Paw_R','ToeIn_R','ToeOut_R'],['Thigh_L','Shin_L','Hock_L','ToeHIn_L','ToeHOut_L'],['Thigh_R','Shin_R','Hock_R','ToeHIn_R','ToeHOut_R']].map(l=>l.map(n=>id[n]));
 const NONE={},HIPS=id.Hips,HEAD=id.Head,TAIL=[1,2,3,4,5,6].map(i=>id[(BI?'Ogon':'Tail')+i]),HI=BI?0:2,UPPER=['Neck1','Neck2','Head','Jaw','ManeN','ManeS','EarL','EarR'].map(n=>id[n]);
 if(BI)Object.assign(id,{Spine2:id.Spine01,Chest:id.Spine,Neck1:id.neck});
 const one=new Float32Array(N).fill(1);let BS=one; // skala kości bieżącego osobnika
 // ————— klipy: równe klatki 30/s —————
 const W=new Float32Array(N*4),P=new Float32Array(N*3),tq=new Float32Array(16),tv=new Float32Array(12);
 function fk(q,h){for(let i=0;i<N;i++){const p=par[i],i4=i*4,i3=i*3;if(p<0){P[i3]=RT[i3];P[i3+1]=RT[i3+1];P[i3+2]=RT[i3+2];W.set(q.subarray(i4,i4+4),i4);continue}
  const t=i===HIPS&&h?h:RT,o=i===HIPS&&h?0:i3,e=BS[p];turn(tv,0,W,p*4,t[o]*e,t[o+1]*e,t[o+2]*e);P[i3]=P[p*3]+tv[0];P[i3+1]=P[p*3+1]+tv[1];P[i3+2]=P[p*3+2]+tv[2];mul(W,i4,W,p*4,q,i4)}}
 fk(RQ,null);const P0=P.slice();const ball=(k,o)=>{const a=LEG[k][3]*3,b=LEG[k][4]*3;o[0]=(P[a]+P[b])/2;o[1]=(P[a+1]+P[b+1])/2;o[2]=(P[a+2]+P[b+2])/2};
 const REST=LEG.map((_,k)=>{const o=[0,0,0];ball(k,o);return o}),FLOOR=REST[0][1],LEN=LEG.map(l=>{const d=(a,b)=>Math.hypot(P[a*3]-P[b*3],P[a*3+1]-P[b*3+1],P[a*3+2]-P[b*3+2]);return [d(l[0],l[1]),d(l[1],l[2])]}),TI=names.map((_,i)=>TAIL.indexOf(i)),JX=[0,0,0];
 {const h=HEAD*4,q=[-W[h],-W[h+1],-W[h+2],W[h+3]];turn(JX,0,q,0,1,0,0)} // lewa strona zwierzęcia w układzie kości głowy
 const clips={};
 for(const c of gltf.animations){
  const n=Math.max(1,Math.round(c.duration*FPS)),F=n+1,q=new Float32Array(F*N*4),h=new Float32Array(F*3),on=new Uint8Array(F*4),foot=new Float32Array(F*12);
  for(let f=0;f<F;f++){q.set(RQ,f*N*4);h.set(RT.subarray(HIPS*3,HIPS*3+3),f*3)}
  for(const t of c.tracks){const d=t.name.lastIndexOf('.'),b=id[t.name.slice(0,d)],k=t.name.slice(d+1);if(b===undefined||k!=='quaternion'&&!(k==='position'&&b===HIPS))continue;const it=t.createInterpolant();
   for(let f=0;f<F;f++){const v=it.evaluate(c.duration*f/n);if(k==='position')h.set([v[0],v[1],v[2]],f*3);else for(let j=0;j<4;j++)q[(f*N+b)*4+j]=v[j]}}
  for(let f=0;f<F;f++){fk(q.subarray(f*N*4,(f+1)*N*4),h.subarray(f*3,f*3+3));for(let k=0;k<LEG.length;k++){const o=foot.subarray(f*12+k*3,f*12+k*3+3);ball(k,o);on[f*4+k]=o[1]<FLOOR+.035?1:0}}
  clips[c.name]={name:c.name,n,T:c.duration,q,h,on,foot}
 }
 // ————— materiał: toon jak reszta obsady + normalne, połysk z szorstkości, obrys światła, świecące znaki —————
 const FUR=(()=>{let f=false;src.traverse(o=>{if(o.isMesh&&o.geometry.attributes.color)f=true});return f})(),mat0=(()=>{let m;src.traverse(o=>{if(o.isMesh)m??=o.material});return m})();mat0.map.colorSpace=T.SRGBColorSpace;for(const k of ['map','normalMap','emissiveMap','roughnessMap'])mat0[k].anisotropy=4;
 const EXT=(()=>{let e=1;src.traverse(o=>{if(o.isMesh&&o.name==='body0'){o.geometry.computeBoundingBox();const s=o.geometry.boundingBox.getSize(new T.Vector3());e=Math.max(s.x,s.y,s.z)}});return e})(),LOOK={ink:.97,self:.32,rim:.6,...SP.look},f1=x=>x.toFixed(4);
 // położenie wierzchołka w jednostkach gry (siatka bywa skwantowana): spoczynek kości * jej macierz odwrotna
 const RAW=(()=>{let m;src.traverse(o=>{if(o.isMesh&&o.name==='body0')m=o});const k=m.skeleton.bones.findIndex(b=>b.name==='Hips');return new T.Matrix4().copy(src.matrixWorld).invert().multiply(m.skeleton.bones[k].matrixWorld).multiply(m.skeleton.boneInverses[k]).multiply(m.bindMatrix).elements.slice()})();
 const J3=n=>[P0[id[n]*3],P0[id[n]*3+1],P0[id[n]*3+2]].map(f1);
 // osobnik: łata innej barwy (każdy ma swój układ), siwy pysk, blizny po pazurach
 const LA=SP.look?.lata||[.5,.55]; // łaty: gęstość wzoru i próg (niżej = większe łaty)
 const ZNAKI=BI?'':(h=>`
 float la=smoothstep(${f1(LA[1])},${f1(LA[1]+.05)},n3(vSkora*${f1(LA[0])}+uOsob.x)+.08*n3(vSkora*4.+uOsob.x));diffuseColor.rgb=mix(diffuseColor.rgb,uLata*min(.22+1.15*lum,.62),la*uOsob.y);
 float sw=uOsob.z*smoothstep(.35,1.5,vCia.z-${h[2]})*smoothstep(1.3,.4,vCia.y-${h[1]});diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.6,.57)*(.5+.9*lum),sw);
 float bl=smoothstep(.62,.7,n3(vSkora*.7+uOsob.x*1.7+31.))*smoothstep(.8,.93,abs(fract(dot(vSkora,vec3(.5,1.1,2.1))*1.6+.25*n3(vSkora*2.))-.5)*2.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.3,.26),bl*uOsob.w);`)(J3('Head'));
 // najeźdźca: barwa tkanin i lamówek jego chorągwi, obręcze stopnia na jednym przedramieniu, pas przez hełm
 const BARWY=!BI?'':((l,r,h)=>`
 float tk=uTkan.w*smoothstep(.008,.04,min(diffuseColor.r,diffuseColor.b)-1.15*diffuseColor.g);diffuseColor.rgb=mix(diffuseColor.rgb,uTkan.rgb*(.3+7.*lum),tk);
 float rx=vCia.x*uOsob.x,rk=(rx-${l[0]})/(${r[0]}-(${l[0]})),ob=0.;if(abs(vCia.y-${l[1]})<1.1&&rk>0.&&rk<1.)ob=step(rk*7.,2.*uOsob.z)*step(.45,fract(rk*3.5));
 float ph=uOsob.w*step(${h[1]},vCia.y)*step(abs(vCia.x-.12*uOsob.x),.17)*step(-.2,vCia.z-${h[2]});diffuseColor.rgb=mix(diffuseColor.rgb,uLata*(.45+.9*sqrt(lum)),max(ob,ph)*uOsob.y);`)(J3('LeftForeArm'),J3('LeftHand'),J3('Head'));
 function skin(){
  const m=new T.MeshToonMaterial({map:mat0.map,normalMap:mat0.normalMap,emissiveMap:mat0.emissiveMap,emissive:0xffffff,gradientMap:G.toonGrad,...(FUR?{vertexColors:true,alphaTest:.42,side:T.DoubleSide}:{})});m.normalScale.copy(mat0.normalScale).multiplyScalar(1.1);
  const u=m.userData.u={uBio:{value:new T.Vector3(.1,.95,.78)},uHot:{value:1.1},uRough:{value:mat0.roughnessMap},uLo:{value:new T.Vector3(1,1,1)},uHi:{value:new T.Vector3(1,1,1)},uSpot:{value:new T.Vector4()},uOsob:{value:new T.Vector4()},uLata:{value:new T.Vector3(1,1,1)},uTkan:{value:new T.Vector4()}};
  m.customProgramCacheKey=()=>'stwor-'+(BI?'zolnierz-'+NAME+'-':SP.marks?NAME+'-':'')+(FUR?'futro-':'')+(SP.marks||'')+JSON.stringify(LOOK);
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
   if(SP.marks){ // znaki osobnika: szum w położeniu spoczynkowym skóry (przed skinningiem), więc plamy trzymają się ciała
    s.vertexShader='varying vec3 vSkora,vCia;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vSkora=position*'+f1(8/EXT)+';vCia=(mat4('+RAW.map(x=>x.toFixed(6)).join()+')*vec4(position,1.)).xyz;');
    s.fragmentShader='varying vec3 vSkora,vCia;uniform vec3 uLo,uHi,uLata;uniform vec4 uSpot,uOsob,uTkan;\nfloat h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\nfloat n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}\n'
     +s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {float lum=dot(diffuseColor.rgb,vec3(.3,.55,.15));float pl=smoothstep(.5,.62,n3(vSkora*uSpot.y+uSpot.x)+.12*n3(vSkora*uSpot.y*3.+uSpot.x))*uSpot.z;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(lum),uSpot.w);diffuseColor.rgb*=mix(uLo,uHi,smoothstep(.05,.42,lum))*(1.+pl*(lum<.2?1.:-.45));${BI?BARWY:ZNAKI}}`)}
   if(FUR)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace(/float faceDirection = [^;]+;/,'float faceDirection=1.;')) // karta sierści świeci jak skóra pod nią z obu stron
    .replace('#include <alphatest_fragment>','{vec2 e=fwidth(vMapUv)*1024.;diffuseColor.a*=1.+.28*max(0.,log2(max(max(e.x,e.y),1e-4)));}\n#include <alphatest_fragment>'); // mipmapy rozmywają kosmyki do zera: krycie rośnie z poziomem
   s.fragmentShader='uniform vec3 uBio;uniform float uHot;uniform sampler2D uRough;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
 vec3 znak=texture2D(emissiveMap,vEmissiveMapUv).rgb;float szorst=texture2D(uRough,vMapUv).g;
 float skos=1.-saturate(dot(normal,normalize(vViewPosition)));
 diffuseColor.rgb*=1.-smoothstep(.04,.42,znak.b-.3*znak.r)*${f1(LOOK.ink)}; // pod znakiem prawie czarno: w słońcu widać barwę światła, nie futra
 totalEmissiveRadiance=diffuseColor.rgb*(${f1(LOOK.self)}+${f1(LOOK.rim)}*smoothstep(.5,.95,skos))+uBio*max(znak.b-.06*znak.r,0.)+vec3(1.,.42,.07)*max(znak.r-.06*znak.b,0.)*uHot;`)
    .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
 #if NUM_DIR_LIGHTS>0
 {vec3 pol=normalize(directionalLights[0].direction+normalize(vViewPosition));float b=pow(saturate(dot(normal,pol)),mix(90.,9.,szorst));
  reflectedLight.directSpecular+=directionalLights[0].color*smoothstep(.32,.52,b)*pow(1.-szorst,2.4)*.5;}
 #endif`).replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;','vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + totalEmissiveRadiance;')};
  return seeThrough(m,G)}
 const proto=skin();src.traverse(o=>{if(o.isMesh){o.material=proto;o.geometry.computeBoundingSphere();o.boundingSphere=o.geometry.boundingSphere.clone();/* klony ją dziedziczą; bez niej three liczy kulę przy pierwszym rysowaniu każdego egzemplarza, wierzchołek po wierzchołku (służy tylko kolejności rysowania) */o.frustumCulled=false;o.castShadow=false;o.visible=o.name==='body0'}});
 const box=new T.Box3().setFromObject(src);
 let api=null;
 // ————— egzemplarz —————
 function make(clone){
  const obj=clone(src),bones=names.map(n=>obj.getObjectByName(n)),mat=skin(),lod=[];obj.traverse(o=>{if(o.isMesh){o.material=mat;lod[+o.name.slice(4)]=o}});obj.name='cast_'+NAME;
  const f=()=>new Float32Array(N*4);
  return {n:NAME,key:NAME,vs:1,eng:api,obj,mixer:null,norm:1,base:0,act:{walk:{},idle:{}},own:true,bones,mat,lod,level:0,
   S:f(),O:f(),Q:f(),hS:new Float32Array(3),hO:new Float32Array(3),foot:LEG.map(()=>({on:false,x:0,z:0,ox:0,oz:0,st:9,sx:0,sz:0,wx:0,wy:0,wz:0,up:0})),tail:new Float32Array(24),rx:[],fresh:true}
 }
 // wymiary osobnika: skala kości -> miejsca stóp w spoczynku, długości nóg, droga na cykl. Przednie nogi dobierają długość tak, żeby grzbiet został poziomo.
 function build(i,tr){
  const bs=i.bs||(i.bs=new Float32Array(N));bs.fill(1);const lg=tr.leg||1,body=tr.body||1;for(let b=1;b<N;b++)bs[b]=body;
  const GR=SP.groups||GROUP,set=(g,k)=>{for(const n of GR[g]||[])for(const q of [n,n+'_L',n+'_R'])if(id[q]!==undefined)bs[id[q]]*=k};
  for(const g of Object.keys(GR))if(tr[g]&&g!=='leg'&&g!=='paw')set(g,tr[g]);set('leg',lg/body);if(tr.paw)set('paw',tr.paw);
  BS=bs;fk(RQ,null);const o=[0,0,0],low=k=>{ball(k,o);return o[1]},FL=i.FLOOR=FLOOR*bs[LEG[0][2]];
  for(let n=BI?3:0;n<3;n++){const d=(low(0)-FL)-(low(2)-FLOOR*bs[LEG[2][2]]);if(Math.abs(d)<1e-4)break;const h=P[LEG[0][0]*3+1]-low(0),k=1+d/h;for(const s of 'LR')for(const q of ['UpperArm','Forearm'])bs[id[q+'_'+s]]*=k;fk(RQ,null)}
  i.up=FLOOR*bs[LEG[HI][2]]-low(HI);i.ks=lg; // o ile podnieść miednicę, żeby tylne stopy stały na gruncie
  i.RS=LEG.map((_,k)=>{ball(k,o);return [o[0],o[1]+i.up,o[2]]});i.LN=LEG.map((l,k)=>[LEN[k][0]*bs[l[0]],LEN[k][1]*bs[l[1]]]);i.OF=LEG.map((l,k)=>OFF[k].map(v=>v*bs[l[2]]));BS=one;
  for(let b=1;b<N;b++)i.bones[b].scale.setScalar(bs[b]/bs[par[b]]);i.bones[0].scale.setScalar(bs[0]);i.plain=bs.every(v=>v===1)}
 function reset(i,o,x,z,yaw){
  const r=((o.id||0)*.618034+(o.phase||0)*.37)%1;i.seed=r<0?r+1:r;i.who=o;i.fresh=true;i.st='idle';i.u=i.seed;i.t=0;i.ph=i.seed;i.k=0;i.fade=1;i.v=0;i.th=0;i.w=0;i.x=x;i.z=z;i.yaw=yaw;i.slope=i.roll=i.lift=i.drop=0;i.ly=i.lp=0;i.vel={};i.kursV=yaw;i.dt=0;i.dead=0;i.side='';i.knock=null;i.stag=null;
  i.landT=9;i.killT=9;i.mode='';i.near=null;i.roarT=9;i.rw=1;i.mute=0;i.idleT=2+5*i.seed;i.lookT=9;i.backT=0;i.wound=false;i.stun=0;i.hitT=9;i.hitD=.4;i.hit='hitF';i.hold=0;i.re=false;i.rx.length=0;i.seen=o.rx||null;i.vy=0;i.hop=0;i.low=0;i.lean=0;i.al=0;i.thr=0;i.seenFight=false;i.claw=i.seed*3|0;i.tail.fill(0);
  const tr=i.traits=SP.traits(o,i.seed),u=i.mat.userData.u;build(i,tr);i.vs=tr.vs;i.bold=tr.bold??1;i.mat.color.setRGB(...(tr.coat||[1,1,1]));i.glow=tr.glow||[0,0,0];u.uLo.value.fromArray(tr.dark||[1,1,1]);u.uHi.value.fromArray(tr.light||[1,1,1]);u.uSpot.value.fromArray(tr.spot||[0,1,0,0]);const os=osobnik(SP,o,i.seed,tr);u.uOsob.value.fromArray(os.znak);u.uLata.value.fromArray(os.lata);u.uTkan.value.fromArray(os.tkan);i.post=os.post;i.tempo=os.tempo;for(const f of i.foot){f.on=false;f.ox=f.oz=0;f.st=9}if(BI)tr0.reset(i,o)
 }
 // ————— reakcje —————
 function react(i,rx){
  if(!i?.own||!rx||i.dead)return false;const q={t:0,kind:rx.kind|0,fx:rx.fx||0,sx:rx.sx||0,amp:rx.amp??1,dur:rx.dur||.35,up:rx.up||0,tw:rx.twist||0,side:rx.side||0};i.hold=rx.hold||0;i.lead=LEAD;i.trem=0;i.remA=q.amp;if(BI)return tr0.react(i,q);
  if(q.kind===4){i.knock={t:0,dur:Math.max(.9,q.dur),side:q.sx>0?'death':'deathR'};i.stag=null;i.hitT=9;i.rx.length=0;return true}
  if(q.kind===3){i.stag={t:0,dur:Math.max(.5,q.dur),side:q.sx<=0?'stagger':'staggerR'};i.hitT=9;i.re=true;return true}
  // słabsze: pełny klip z właściwej strony w tempie reakcji, na nim warstwa zależna od rodzaju, siły i ruchu ostrza
  if(!(i.who?.warn>0)&&!i.knock&&!i.stag&&q.amp>.3){i.hitT=0;i.hitD=clamp(q.dur*1.15,.3,.6);i.hit=Math.abs(q.sx)>.5?(q.sx<0?'hitL':'hitR'):'hitF';i.re=true}
  if(i.rx.length>3)i.rx.shift();i.rx.push(q);return true}
 // pole wysiłku z reakcji: [pochylenie, skręt, przechył tułowia; pochylenie, skręt, przechył głowy; ugięcie; szczęka]
 const R=new Float32Array(8);
 function reactions(i,dt){
  R.fill(0);for(let n=i.rx.length-1;n>=0;n--){const r=i.rx[n];r.t+=dt;const e=Math.min(1,r.t/.05)*(r.t<.05?1:Math.exp(-(r.t-.05)*5/r.dur));if(r.t>.05+r.dur){i.rx.splice(n,1);continue}
   const a=e*r.amp,wob=Math.cos((r.t)*17)*.35+.65,b=r.kind===1?.25:r.kind===2?1.2:.8,h=r.kind===1?2.1:.6;
   R[0]+=a*b*(r.fx>0?.12:-.1)*Math.abs(r.fx);R[1]+=-a*b*.2*r.sx*wob;R[2]+=-a*b*.15*r.sx;R[3]+=a*h*-.42*(-r.fx)*wob*(r.fx<0?1:-.5);R[4]+=a*h*.4*r.sx*wob;R[5]+=a*h*-.3*r.sx*wob;R[6]+=a*(r.kind===2?.62:.16);R[7]+=a*.35;
   R[1]+=a*b*.14*r.tw;R[3]-=a*h*.3*r.up;R[4]+=a*h*(.14*r.tw+(r.kind===1?.12*r.side:0));if(r.up<0)R[6]+=a*.22}
  if(i.trem>0){const q=Math.sin(i.trem*330)*.028*(i.remA||1);R[2]+=q;R[1]-=q*.6;R[5]+=q*1.5} // drżenie ciała pod zatrzymaną klingą
  for(let k=0;k<8;k++)R[k]=clamp(R[k],-1.1,1.1)}
 // ————— stan —————
 let pick='idle',at=0;
 // chód dla prędkości; próg wejścia wyższy niż wyjścia, więc klipy nie migoczą. '' = stoi
 const chod=(st,v,i)=>{if(!(v>(GAITS[st]?.35:.7)))return '';if(BI)return v>(st==='run'?SP.run*.85:SP.run)&&i.back<.5?'run':'walk';if(PREY){const r=st==='run'?SP.run*.82:SP.run,t=st==='trot'||st==='run'?SP.trot*.84:SP.trot;return v>r?'run':v>t?'trot':'walk'}
  const low=i.low>.35,r=st==='run'?12:14.2,t=st==='trot'||st==='prowl'||st==='run'?6.2:7.4;return v>r&&i.back<.5?'run':v>t?(low?'prowl':'trot'):low?'stalk':'walk'};
 function choose(i,o,act,v,dt){
  if(BI){const c=tr0.choose(i,o,act,v,dt,chod);pick=c[0];at=c[1];return}
  const m=o.mind,ma=m?.act||'';
  if(act==='down'){if(!i.dead){i.dead=1;i.dt=0;const d=o.dth;i.side=d?(Math.cos(i.yaw)*d.x-Math.sin(i.yaw)*d.z>0?'death':'deathR'):i.seed>.5?'death':'deathR';i.knock=i.stag=null;i.rx.length=0}i.dt=o.dth?o.dth.t:i.dt+dt;pick=i.side;at=Math.min(1,i.dt/clips.death.T);return}
  i.dead=0;
  if(i.knock){const k=i.knock;k.t+=dt; // powalenie mieści się w czasie wytrącenia: upadek, chwila na ziemi, zebranie się przez leżenie na brzuchu
   if(k.t<.56*k.dur){const q=k.t/Math.min(.5,.4*k.dur);pick=k.side;at=q<1?.62*q:Math.min(.8,.62+.3*(q-1));return}if(k.t<.86*k.dur){pick='rest';at=0;return}i.knock=null}
  if(o.warn>0){const w=o.wind||.95;if(!i.wound){i.wound=true;i.claw++;i.near=m?.close&&ATT.near.length?ATT.near[i.claw%ATT.near.length]:null}i.stag=null;
   // z bliska (m.close: do bohatera zostaje mniej niż długość ciała) ugryzienie albo pazury zamiast skoku; ta sama chwila obrażeń
   if(i.near&&(o.warn>LEAP||!(m?.far))){pick=i.near;at=o.warn>LEAP?.24*Math.sqrt(clamp((w-o.warn)/(w-LEAP)*1.6,0,1)):.24+.26*clamp(1-o.warn/LEAP,0,1);return}
   i.near=null;if(o.warn>LEAP){pick='wind';at=clamp((w-o.warn)/(w-LEAP),0,1)}else{pick=ATT.far[i.claw%ATT.far.length];at=clamp(1-o.warn/LEAP,0,1)}return}
  if(i.wound){i.wound=false;i.landT=o.cool>1.2?0:9}
  if(o.mode!==i.mode){if(o.mode==='eat'&&i.mode==='chase'&&clips.bite)i.killT=0;i.mode=o.mode}if(i.killT<clips.death.T){i.killT+=dt;const q=.4+i.killT/clips.bite.T*.8;if(q<1){pick='bite';at=q;return}i.killT=9} // dopadnięta zwierzyna: chwyt szczękami, potem posiłek
  if(i.stag){i.stag.t+=dt;if(i.stag.t<i.stag.dur){pick=i.stag.side;at=i.stag.t/i.stag.dur;return}i.stag=null}
  // wytrącenie (motion/deaths.js): mocne = pełny klip, słabe = warstwa reakcji; kierunek z odrzutu
  const st=o.stun||0;if(st>i.stun+.02&&!(o.rx&&o.rx===i.seen)){const kx=o.kx||0,kz=o.kz||0,l=Math.hypot(kx,kz)||1,s=(Math.cos(i.yaw)*kx-Math.sin(i.yaw)*kz)/l,f=(Math.sin(i.yaw)*kx+Math.cos(i.yaw)*kz)/l;if(st>.3){i.hitT=0;i.hitD=clips.hitF.T;i.re=true;i.hit=Math.abs(s)>.55?(s<0?'hitL':'hitR'):'hitF'}else react(i,{kind:0,fx:f,sx:s,amp:.8,dur:.32})}i.stun=st;
  if((i.hitT+=dt)<i.hitD&&(v<11||st>0)){ // wytrącony nie biegnie: v to jeszcze rozpęd i odrzut
   pick=i.hit;at=i.hitT/i.hitD;return}
  if(PREY)return grazer(i,o,act,v,dt);
  if((i.landT+=dt)<clips.land.T&&(v<3||ma==='recover')&&ma!=='back'){if(i.near){pick=i.near;at=Math.min(1,.5+i.landT/clips[i.near].T)}else{pick='land';at=i.landT/clips.land.T}return}
  if(ma==='back'&&(v>4||i.st==='back')&&i.backT<clips.back.T){i.backT+=dt;pick='back';at=Math.min(1,i.backT/clips.back.T);return}if(ma!=='back')i.backT=0;
  if(ma==='evade'){pick=Math.cos(i.yaw)*m.ax-Math.sin(i.yaw)*m.az>0?'evadeL':'evadeR';at=clamp(1-m.at/.3,0,1)*.86;return}
  if(ma==='feint'&&v<4){pick='feint';at=clamp(1-m.at/.5,0,1);return}
  if(pick=chod(i.st,v,i)){at=-1;i.idleT=4+4*i.seed;return}
  if(o.pose==='graze'){pick='eat';at=-2;return}if(o.pose==='rest'){pick='rest';at=-2;return}
  if(Math.abs(i.w)>(i.st==='turnL'||i.st==='turnR'?.35:.7)){pick=i.w>0?'turnL':'turnR';at=-1;return}
  // bezruch: co kilka sekund węszenie i rozejrzenie się; podczas szukania zaraz po zatrzymaniu
  if(i.st==='look'&&i.lookT<clips.look.T&&!i.fight){i.lookT+=dt;pick='look';at=i.lookT/clips.look.T;return}
  i.idleT-=dt*(m?.st===3?6:1);if(i.idleT<=0&&!i.fight){i.idleT=(6+6*i.seed)/i.tempo;i.lookT=0;pick='look';at=0;return}
  pick='idle';at=-2}
 // roślinożerca: chód–kłus–cwał, wypas, picie, nasłuchiwanie, leżenie; płochliwość (bold) decyduje, jak często podnosi głowę
 function grazer(i,o,act,v,dt){
  if(pick=chod(i.st,v,i)){at=-1;i.alT=0;return}
  if(Math.abs(i.w)>(i.st==='turnL'||i.st==='turnR'?.35:.7)&&act!=='rest'){pick=i.w>0?'turnL':'turnR';at=-1;return}
  if(act==='rest'){pick='rest';at=-2;return}
  if(act==='graze'&&!(o.scare>0)){ // co kilka kęsów głowa w górę: nie całe stado naraz
   const c=(i.gz=(i.gz??i.seed*9)+dt)%(7+6*i.bold);if(c<1.7/i.bold&&!o.sip){pick='alert';at=Math.min(1,.25+(c)/clips.alert.T);return}pick=o.sip?'drink':'eat';at=-2;return}
  if(act==='look'||o.scare>0||Math.abs(o.gaze||0)>.3){i.alT=(i.st==='alert'?i.alT||0:0)+dt;const T1=clips.alert.T;pick='alert';at=i.alT<T1?i.alT/T1:.5+.5*Math.abs(((i.alT/T1)%2)-1);return}
  pick='idle';at=-2}
 // próbka klipu (u 0..1) do S i hS
 const smp=new Float32Array(N*4),smh=new Float32Array(3);
 function sample(c,u,loop,q,h){const x=(loop?((u%1)+1)%1:clamp(u,0,1))*c.n,a=Math.min(c.n-1,x|0),t=x-a,A=a*N*4,B=A+N*4,D=c.q;
  for(let k=0;k<N*4;k+=4){const s=D[A+k]*D[B+k]+D[A+k+1]*D[B+k+1]+D[A+k+2]*D[B+k+2]+D[A+k+3]*D[B+k+3]<0?-t:t,r=1-t;q[k]=D[A+k]*r+D[B+k]*s;q[k+1]=D[A+k+1]*r+D[B+k+1]*s;q[k+2]=D[A+k+2]*r+D[B+k+2]*s;q[k+3]=D[A+k+3]*r+D[B+k+3]*s;norm(q,k)}
  for(let k=0;k<3;k++)h[k]=c.h[a*3+k]*(1-t)+c.h[a*3+3+k]*t;return x}
 const NOROAR={T:0};
 const dq=new Float32Array(4),d2=new Float32Array(4),iq=new Float32Array(4),sl=new Float32Array(4),M=new T.Matrix4(),hv=new T.Vector3(),cv=new T.Vector3();let mFor=null,mAt=-1;
 // dodatkowy obrót kości i w osiach zwierzęcia, w trakcie liczenia łańcucha
 function extra(i,x,y,z){euler(dq,0,x,y,z);mul(d2,0,dq,0,W,i*4);W.set(d2,i*4)}
 // dojście do celu bez skoku prędkości (tłumienie krytyczne, wynik niezależny od liczby klatek)
 function ease(i,k,to,w,dt){const d=i[k]-to,v=i.vel[k]||0,q=(v+w*d)*dt,x=Math.exp(-w*dt);i.vel[k]=(v-w*q)*x;i[k]=to+(d+q)*x}
 function drive(i,parent,x,y,z,yaw,sc,speed,dt,lean,act){
  if(i.obj.parent!==parent)parent.add(i.obj);const o=i.owner||NONE;if(i.who!==o||Math.abs(x-i.x)+Math.abs(z-i.z)>8+90*dt)reset(i,o,x,z,yaw);
  // decyzje potrafią obrócić wroga o 0,3 rad w klatce i zaraz z powrotem; ciało ma masę, więc dochodzi do kursu w ok. 0,1 s
  i.kurs=i.yaw+wrap(yaw-i.yaw);if(i.dead||dt<=0)yaw=i.yaw;else{ease(i,'kursV',i.kurs,20,dt);yaw=i.kursV}
  sc*=i.vs;const s=sc,e=r=>1-Math.exp(-r*dt),near=!o.far||act==='down'||o.warn>0;
  if(o.rx&&o.rx!==i.seen){i.seen=o.rx;react(i,o.rx)}else if(!o.rx)i.seen=null;
  const dt1=dt,go0=Math.min(i.lead||0,dt),still=Math.min(i.hold,dt-go0);if(i.lead>0)i.lead-=go0;i.hold-=still;dt-=still;i.trem=still>0?(i.trem||0)+still:0; // najpierw drgnięcie od ciosu, potem zastygnięcie razem z ostrzem: stoi klip, reakcja i ogon
  if(o.rx){const r=o.rx;r.hold=Math.max(0,(r.hold||0)-dt1);r.t=(r.t||0)+dt;if(r.t>=(r.dur||.35))o.rx=i.seen=null}
  const hop=o.hop||0,gy=y-(act==='down'?0:hop),dx=x-i.x,dz=z-i.z,go=Math.hypot(dx,dz),v=dt1>0?go/dt1/s:0,m=o.mind;
  i.w+=(clamp(wrap(yaw-i.yaw)/Math.max(dt1,1e-3),-6,6)-i.w)*e(9);const dyaw=wrap(yaw-i.yaw);
  const acc=(v-i.v),v0=i.v;i.v+=acc*e(8);i.lean+=(clamp(-acc*.02*(i.back>.5?-1:1),-.12,.12)*(o.warn>0?.4:1)-i.lean)*e(6);i.low+=((o.low||0)-i.low)*e(9);i.thr+=((o.thr||0)-i.thr)*e(14);
  const vy=dt1>0?(hop-i.hop)/dt1:0;i.vy+=(vy-i.vy)*e(20);i.hop=hop;
  // kierunek kroku względem ciała; powyżej ok. 105° krok wstecz (faza cofa się)
  if(go>1e-4&&dt1>0&&v>.3){let a=wrap(Math.atan2(dx,dz)-yaw);const back=Math.abs(a)>(i.back?1.45:1.95)?1:0;if(back)a=wrap(a+Math.PI);if(back!==i.back){i.back=back;i.th=a}else i.th+=wrap(a-i.th)*e(12);i.th=clamp(wrap(i.th),-1.95,1.95)}
  i.fight=!!m&&m.st>=1&&m.st!==3;
  // alarm: ryk pierwszego, który zauważył bohatera (warstwa głowy i szyi, nie wstrzymuje decyzji)
  if(i.fight&&!i.seenFight){i.seenFight=true;if(!m.told){i.roarT=0;i.rw=1;i.mute=0}}else if(!m||m.st===0)i.seenFight=false;
  choose(i,o,act,i.v,dt);
  const c=clips[pick],G0=GAITS[pick],st0=i.st;
  if(pick!==i.st||i.fresh||i.re){i.re=false; // zmiana stanu: różnica pozy gaśnie na tle nowego klipu
   const was=i.st;if(pick==='idle')i.u=0;
   i.st=pick;i.fade=i.fresh?1:0;i.fT=i.dead?.1:FADE[was==='death'||was==='deathR'?'rest':pick]??.2;i.t=0;i.sw=!i.fresh}
  let u=at,ks=1;
  // faza kroku liczona w odcinkach 1/120 s (prędkość, progi chodów i długość kroku), więc rozbieg wygląda tak samo przy 30 i 120 Hz
  if(at===-1&&G0){const n=Math.max(1,Math.round(dt1*120)),d=(i.back?-1:1)*go/(s*i.ks*n);let g=st0;
   for(let j=1;j<=n;j++){const vj=v-(v-v0)*Math.exp(-8*dt1*j/n),h=j===n?pick:chod(g,vj,i),A=GAITS[h],B=GAITS[g];if(!A)continue;
    if(h!==g){if(B&&(h==='run')!==(g==='run'))i.ph+=.5;else if(!B&&!g.startsWith('turn'))i.ph=Math.sin(i.th)>.3||i.seed>.5?.02:.52;g=h}
    ks=clamp(.62+.42*vj/(A.v*i.ks),.62,1.22)*(BI?1-.3*Math.abs(Math.sin(i.th)):1);i.ph+=d/(A.L*ks)}
   u=i.ph}
  else if(at===-1){i.ph+=Math.abs(dyaw)/(80*Math.PI/180);u=i.ph}
  else if(at===-2){i.u+=dt/c.T*(pick==='idle'?(i.fight?1.35:1)*i.tempo:1);u=i.u}
  i.t+=dt;const fr=sample(c,u,!!LOOP[pick],smp,smh);
  if(i.sw){i.sw=false;for(let k=0;k<N*4;k+=4){const S=i.S;iq[0]=-smp[k];iq[1]=-smp[k+1];iq[2]=-smp[k+2];iq[3]=smp[k+3];mul(i.O,k,S,k,iq,0);if(i.O[k+3]<0)for(let j=0;j<4;j++)i.O[k+j]*=-1}for(let k=0;k<3;k++)i.hO[k]=i.hS[k]-smh[k]}
  i.fade=Math.min(1,i.fade+dt/i.fT);const kf=1-i.fade*i.fade*i.fade*(i.fade*(6*i.fade-15)+10);
  for(let k=0;k<N*4;k+=4){if(kf>.001){const O=i.O;dq[0]=O[k]*kf;dq[1]=O[k+1]*kf;dq[2]=O[k+2]*kf;dq[3]=1-kf+O[k+3]*kf;norm(dq,0);mul(i.S,k,dq,0,smp,k)}else{i.S[k]=smp[k];i.S[k+1]=smp[k+1];i.S[k+2]=smp[k+2];i.S[k+3]=smp[k+3]}}
  for(let k=0;k<3;k++)i.hS[k]=smh[k]+i.hO[k]*kf;
  // ryk na wierzch szyi, głowy i grzywy
  i.Q.set(i.S);const Q=i.Q;if(BI)tr0.layers(i,o,dt,Q,sample,smp,smh);const rc=clips.roar||NOROAR;if(o.warn>0||i.dead||i.knock||i.stag)i.mute=1;i.rw+=((i.mute?0:1)-i.rw)*e(16);
  if(i.roarT<rc.T&&i.rw>.004){i.roarT+=dt;const k=i.rw*ss(0,.25,i.roarT)*(1-ss(rc.T-.4,rc.T,i.roarT));sample(rc,i.roarT/rc.T,false,smp,smh);for(const b of UPPER)for(let j=0,g=b*4,d=Q[g]*smp[g]+Q[g+1]*smp[g+1]+Q[g+2]*smp[g+2]+Q[g+3]*smp[g+3]<0?-1:1;j<4;j++)Q[g+j]=Q[g+j]*(1-k)+d*k*smp[g+j];for(const b of UPPER)norm(Q,b*4)}
  // ————— LOD —————
  const cam=G.camera;let lv=i.level;if(cam){const me=i.obj.matrixWorld.elements,D=Math.hypot(cam.position.x-me[12],cam.position.y-me[13],cam.position.z-me[14]);lv=D<LODS[0]*(i.level>0?.92:1.08)?0:D<LODS[1]*(i.level>1?.92:1.08)?1:2;if(i.fresh)lv=D<LODS[0]?0:D<LODS[1]?1:2}
  if(lv!==i.level||i.fresh){i.level=lv;for(let k=0;k<3;k++)if(i.lod[k])i.lod[k].visible=k===lv}
  // ————— spojrzenie na cel —————
  const free=pick==='look'||pick==='eat'||pick==='rest'||i.dead||i.knock||i.stag?0:1,aim=free&&near&&(i.fight||Math.abs(o.gaze||0)>.02)&&G.H?1:0;let ay=0,ap=0;
  if(aim){if(mFor!==parent||mAt!==G.S?.t){mFor=parent;mAt=G.S?.t;hv.copy(G.H.pos).applyMatrix4(M.copy(parent.matrixWorld).invert())}
   const a=wrap(Math.atan2(hv.x-x,hv.z-z)-yaw);ay=clamp(a,-1.15,1.15)*(Math.abs(a)>2.3?0:1);ap=clamp(-Math.atan2(hv.y+3.5-(gy+hop+(SP.eye||3.9)*s),Math.max(6,Math.hypot(hv.x-x,hv.z-z))),-.4,.4)}
  ease(i,'ly',ay,aim?12:8,dt);ease(i,'lp',ap,9,dt);
  reactions(i,dt);
  // ————— grunt pod stopami —————
  const RE=i.RS,LN=i.LN,OF=i.OF,FL0=i.FLOOR,KL=i.ks,H=i.gnd,sy=Math.sin(yaw),cy=Math.cos(yaw),ik=near&&!i.dead&&!i.knock&&!!H,air=hop>.12&&!i.dead,gr=i.gr||(i.gr=new Float32Array(4)),D=c.foot,f0=Math.min(c.n,Math.round(fr));
  if(H&&(near||(i.gT=(i.gT||0)-dt)<=0)){i.gT=.2;for(let k=0;k<LEG.length;k++){const f=i.foot[k],on=ik&&f.on;gr[k]=on?H(f.x,f.z)-gy:H(x+s*(RE[k][0]*cy+RE[k][2]*sy),z+s*(RE[k][2]*cy-RE[k][0]*sy))-gy}}else if(!H)gr.fill(0);
  if(BI)tr0.ground(i,o,gr,H,x,z,gy,sy,cy,s);const gF=(gr[0]+gr[1])/2,gB=(gr[2]+gr[3])/2,gL=(gr[0]+gr[2])/2,gR=(gr[1]+gr[3])/2,z0=BI?3:RE[0][2]-RE[2][2],x0=BI?3:2*RE[0][0],as=air?.35:1;
  i.slope+=(clamp(Math.atan2(gF-gB,z0*s),-.62,.62)*as-i.slope)*e(9);i.roll+=(clamp(Math.atan2(gL-gR,x0*s),-.45,.45)*as-i.roll)*e(9);i.lift+=(clamp(BI&&!i.dead?Math.min(i.g0,i.g1):(gF+gB)/2,-1.6*s,1.6*s)*as-i.lift)*e(12);
  euler(sl,0,-i.slope*(i.dead?1:.85),0,i.roll*(i.dead?1:.55));
  // ————— łańcuch kości z warstwami —————
  const w=clamp(i.w,-3.5,3.5),mv=clamp(i.v/8,0,1),hurt=(R[6]*1.1+i.drop)*(i.dead?1:Math.min(1,KL)),bs=i.bs,hy0=RT[HIPS*3+1];
  for(let b=0;b<N;b++){const p=par[b],b4=b*4,b3=b*3;
   if(p<0){P[b3]=RT[b3];P[b3+1]=RT[b3+1];P[b3+2]=RT[b3+2];for(let j=0;j<4;j++)W[b4+j]=Q[b4+j];continue}
   if(b===HIPS){{const e=bs[p];turn(tv,0,W,p*4,i.plain?i.hS[0]:RT[HIPS*3]*e+(i.hS[0]-RT[HIPS*3])*KL,i.plain?i.hS[1]:hy0*e+(i.hS[1]-hy0)*KL+i.up,i.plain?i.hS[2]:RT[HIPS*3+2]*e+(i.hS[2]-RT[HIPS*3+2])*KL)}tv[1]-=hurt;turn(P,b3,sl,0,tv[0]+P[p*3],tv[1]+P[p*3+1],tv[2]+P[p*3+2]);P[b3+1]+=i.lift/s;mul(tq,0,W,p*4,Q,b4);mul(W,b4,sl,0,tq,0);
    if(!i.dead)extra(b,i.lean+R[0]*.5-clamp(i.vy*.008,-.11,.11),R[1]*.4,clamp(-w*mv*.055,-.16,.16)+R[2]*.6);continue}
   {const e=bs[p];turn(tv,0,W,p*4,RT[b3]*e,RT[b3+1]*e,RT[b3+2]*e)}P[b3]=P[p*3]+tv[0];P[b3+1]=P[p*3+1]+tv[1];P[b3+2]=P[p*3+2]+tv[2];mul(W,b4,W,p*4,Q,b4);if(i.dead)continue;
   if(b===id.Spine2)extra(b,R[0]*.5+i.thr*.06+i.post[0],w*mv*.05+R[1]*.5,R[2]*.4+i.post[1]);else if(b===id.Chest)extra(b,R[0]*.6+i.thr*.1+i.post[0]*.6,w*mv*.06+i.ly*.12+R[1]*.5,R[2]*.4);
   else if(b===id.Neck1)extra(b,i.slope*.3+i.lp*.3+R[3]*.4-i.thr*.12,i.ly*.22+w*.05+R[4]*.4,R[5]*.3);else if(b===id.Neck2)extra(b,i.slope*.3+i.lp*.3+R[3]*.4,i.ly*.28+w*.05+R[4]*.4,R[5]*.3);
   else if(b===HEAD)extra(b,i.slope*.2+i.lp*.4+R[3]*.4+i.post[2],i.ly*.38+R[4]*.4,R[5]*.5-i.post[1]*1.4);
   else if(b===id.Jaw){const k=R[7]*.6+i.thr*.42+(i.fight?.05+.035*Math.sin(i.u*9+i.seed*6):0);if(k>.001){turn(tv,0,W,p*4,JX[0],JX[1],JX[2]);const q=Math.sin(k/2);dq[0]=tv[0]*q;dq[1]=tv[1]*q;dq[2]=tv[2]*q;dq[3]=Math.cos(k/2);mul(d2,0,dq,0,W,b4);W.set(d2,b4)}} // oś zawiasu w układzie głowy
   else if(BI&&i.spr?.[b]){const q=i.spr[b];extra(b,q[0],q[2],q[4])}else if(TI[b]>=0)extra(b,i.tail[TI[b]*4+2],i.tail[TI[b]*4],0)}
  tail(i,dt,w,mv);if(BI)tr0.springs(i,dt,w,mv,R);
  // ————— stopy —————
  let over=0;
  for(let k=0;k<LEG.length;k++){
   const f=i.foot[k],L=LEG[k],a=LEG[k][3]*3,b=LEG[k][4]*3;let bx=(P[a]+P[b])/2,by=(P[a+1]+P[b+1])/2,bz=(P[a+2]+P[b+2])/2;
   if(!ik){f.on=false;f.ox=f.oz=0;f.st=9;f.up=by-FL0;continue}
   // cel stopy bierze się z klipu (z gaśnięciem), bez warstw tułowia: tułów się rusza, stopa zostaje
   const t0=Math.min(c.n-1,fr|0),t1=fr-t0,g=k*3;let cx=D[t0*12+g]*(1-t1)+D[t0*12+12+g]*t1,ch=D[t0*12+g+1]*(1-t1)+D[t0*12+13+g]*t1,cz=D[t0*12+g+2]*(1-t1)+D[t0*12+14+g]*t1,ex=cx-RE[k][0],ez=cz-RE[k][2];if(!i.plain){ex=(cx-REST[k][0])*KL;ez=(cz-REST[k][2])*KL;cx=RE[k][0]+ex;cz=RE[k][2]+ez}
   if(G0){const S=Math.sin(i.th),C=Math.cos(i.th);ex*=ks;ez*=ks;cx=RE[k][0]+ex*C+ez*S;cz=RE[k][2]+ez*C-ex*S}
   const gx=x+s*(cx*cy+cz*sy),gz=z+s*(cz*cy-cx*sy),on=!!c.on[f0*4+k]&&!air;let px,pz,up=Math.max(0,ch-FLOOR)*(i.plain?1:KL);
   if(i.fresh){f.ox=f.oz=0}
   if(on&&f.st>=1){
    if(!f.on){f.on=true;f.x=i.fresh?gx:f.wx;f.z=i.fresh?gz:f.wz}
    const lx=f.x-gx,lz=f.z-gz,far=lx*lx+lz*lz,lim=(G0?1.25:.62)*s;px=f.x;pz=f.z;
    if(far>lim*lim||f.over>.22){ // stopa za daleko od miejsca z klipu: przestawia się, najwyżej dwie naraz i nie obie z jednej pary
     const pal=i.foot[k^1],dia=(i.foot[k^2]?.st<1)+(pal.st<1);if(G0||(pal.st>=1&&dia<1)||far>4*lim*lim){f.st=0;f.sx=lx;f.sz=lz;f.on=false}}
   }else if(f.on){f.on=false;f.ox=f.x-gx;f.oz=f.z-gz}
   if(f.st<1){f.st=Math.min(1,f.st+dt/(G0?.13:.17));const q=1-ss(0,1,f.st);px=gx+f.sx*q;pz=gz+f.sz*q;up=Math.max(up,.34*Math.sin(Math.PI*f.st));f.ox=f.oz=0}
   else if(!f.on){const q=Math.exp(-13*dt);f.ox*=q;f.oz*=q;px=gx+f.ox;pz=gz+f.oz}
   if(i.fresh){px=gx;pz=gz}
   f.wx=px;f.wz=pz;f.up=up;
   const G1=air?-hop:(H(px,pz)-y),ty=(air?0:G1)/s+FL0+up,rx=(px-x)/s,rz=(pz-z)/s,tx=rx*cy-rz*sy,tz=rx*sy+rz*cy;f.wy=y+ty*s;
   // nadgarstek/pięta: przesunięcie względem kłębu stopy z klipu, obrócone do gruntu
   euler(iq,0,-i.slope,0,i.roll);const flat=1-ss(.1,.8,up);dq[0]=iq[0]*flat;dq[1]=iq[1]*flat;dq[2]=iq[2]*flat;dq[3]=1-flat+iq[3]*flat;norm(dq,0);
   // odchyłka tułowia (sl i warstwy) nie przenosi się na stopę: orientacja z klipu
   mul(d2,0,dq,0,clipQ(i,L[2]),0);const ft=foot3;ft[0]=d2[0];ft[1]=d2[1];ft[2]=d2[2];ft[3]=d2[3];
   turn(tv,3,d2,0,OF[k][0],OF[k][1],OF[k][2]);over=Math.max(over,solve(L,LN[k],tx-tv[3],ty-tv[4],tz-tv[5],f));
   W[L[2]*4]=ft[0];W[L[2]*4+1]=ft[1];W[L[2]*4+2]=ft[2];W[L[2]*4+3]=ft[3];for(const t of [L[3],L[4]]){mul(d2,0,dq,0,clipQ(i,t),0);W.set(d2,t*4)}
  }
  if(i.plain)i.drop+=(clamp(over,0,.9)-i.drop)*e(over>i.drop?16:5);else i.drop+=over>.01?(clamp(i.drop+over,0,.7)-i.drop)*e(16):-i.drop*e(G0?1.2:4) // braki zasięgu nogi zbierają się w ugięciu bioder na cały krok, więc stopa nie odrywa się pod koniec podporu
  // ————— zapis —————
  for(let b=0;b<N;b++){const B=i.bones[b],p=par[b];if(p<0){B.quaternion.set(W[0],W[1],W[2],W[3]);continue}mulInv(tq,0,W,p*4,W,b*4);B.quaternion.set(tq[0],tq[1],tq[2],tq[3])}
  {const p=par[HIPS],a=HIPS*3;iq[0]=-W[p*4];iq[1]=-W[p*4+1];iq[2]=-W[p*4+2];iq[3]=W[p*4+3];turn(tv,0,iq,0,P[a]-P[p*3],P[a+1]-P[p*3+1],P[a+2]-P[p*3+2]);const e=bs[p];i.bones[HIPS].position.set(tv[0]/e,tv[1]/e,tv[2]/e)}
  i.obj.visible=true;i.obj.position.set(x,y,z);i.obj.rotation.set(0,yaw,0);i.obj.scale.setScalar(s);
  // świecenie: spokojny turkus, w gniewie bursztyn, w zapowiedzi skoku rozbłysk
  const warn=o.warn>0?ss(0,1,1-o.warn/(o.wind||.95)):0;i.al+=((i.dead?0:warn>0?.55+.45*warn:i.fight?.3:0)-i.al)*e(warn>0?14:3);const U=i.mat.userData.u,life=i.dead?Math.max(.12,1-i.dt/2.2):1,br=(.5+.07*Math.sin(i.u*TAU+i.seed*6)+.5*warn)*life,q=ss(.34,.85,i.al),c0=(1-q)*(1-q),c1=q*q,gl=i.glow,an=SP.anger||[1.7,.36,.02]; // przejście przez przygaszenie, nie przez szarość
  U.uBio.value.set((gl[0]*c0+an[0]*c1)*br,(gl[1]*c0+an[1]*c1)*br,(gl[2]*c0+an[2]*c1)*br);U.uHot.value=(1.05+.9*warn)*life;
  i.x=x;i.z=z;i.yaw=yaw;i.fresh=false}
 // orientacja kości stopy z samego klipu (układ zwierzęcia): liczona po łańcuchu próbki, bez warstw
 const foot3=new Float32Array(4),cq=new Float32Array(4),cp=new Float32Array(4),OFF=LEG.map((l,k)=>{fk(RQ,null);const c=l[2]*3;iq0(W,l[2]*4);turn(tv,0,cp,0,REST[k][0]-P[c],REST[k][1]-P[c+1],REST[k][2]-P[c+2]);return [tv[0],tv[1],tv[2]]});
 function iq0(a,j){cp[0]=-a[j];cp[1]=-a[j+1];cp[2]=-a[j+2];cp[3]=a[j+3]}
 function clipQ(i,b){cq[0]=i.S[b*4];cq[1]=i.S[b*4+1];cq[2]=i.S[b*4+2];cq[3]=i.S[b*4+3];for(let p=par[b];p>=0;p=par[p]){mul(cp,0,i.S,p*4,cq,0);cq[0]=cp[0];cq[1]=cp[1];cq[2]=cp[2];cq[3]=cp[3]}return cq}
 // dwie kości: korzeń a, zgięcie b, koniec w (tx,ty,tz); biegun z bieżącej pozy. Zwraca brak zasięgu.
 function solve(L,len,tx,ty,tz,f){
  const a=L[0]*3,b=L[1]*3,c=L[2]*3,ax=P[a],ay=P[a+1],az=P[a+2],ox=P[c]-ax,oy=P[c+1]-ay,oz=P[c+2]-az,kx=P[b]-ax,ky=P[b+1]-ay,kz=P[b+2]-az;let dx=tx-ax,dy=ty-ay,dz=tz-az,l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-6;const la=len[0],lb=len[1],mx=(la+lb)*.995,over=Math.max(0,l-mx);f.over=over;
  const ux=dx/l,uy=dy/l,uz=dz/l;l=clamp(l,Math.abs(la-lb)+.2,mx);
  arc(tq,4,ox,oy,oz,ux,uy,uz);turn(tv,6,tq,4,kx,ky,kz);let h=tv[6]*ux+tv[7]*uy+tv[8]*uz,px=tv[6]-ux*h,py=tv[7]-uy*h,pz=tv[8]-uz*h,pl=Math.sqrt(px*px+py*py+pz*pz);if(pl<1e-4){px=0;py=0;pz=1;pl=1}
  const xx=(la*la-lb*lb+l*l)/(2*l),yy=Math.sqrt(Math.max(0,la*la-xx*xx))/pl,ex=ux*xx+px*yy,ey=uy*xx+py*yy,ez=uz*xx+pz*yy;
  // udo/ramię: najpierw obrót całej nogi na nowy kierunek, potem w jej płaszczyźnie
  arc(tq,8,tv[6],tv[7],tv[8],ex,ey,ez);mul(tq,12,tq,8,tq,4);mul(tq,0,tq,12,W,L[0]*4);W.set(tq.subarray(0,4),L[0]*4);
  turn(tv,9,tq,4,ox-kx,oy-ky,oz-kz);arc(tq,8,tv[9],tv[10],tv[11],ux*l-ex,uy*l-ey,uz*l-ez);mul(tq,12,tq,8,tq,4);mul(tq,0,tq,12,W,L[1]*4);W.set(tq.subarray(0,4),L[1]*4);
  P[b]=ax+ex;P[b+1]=ay+ey;P[b+2]=az+ez;P[c]=ax+ux*l;P[c+1]=ay+uy*l;P[c+2]=az+uz*l;return over}
 // ogon: łańcuch sprężyn; zakręt i podskok wleką go za ciałem. Krok wewnętrzny 1/120 s, więc wynik nie zależy od liczby klatek
 function tail(i,dt,w,mv){const t=i.tail;let left=Math.min(dt,.1);while(left>1e-5){const h=Math.min(left,1/120);left-=h;
  for(let n=0;n<6;n++){const o=n*4,k=150-14*n,c=2*.42*Math.sqrt(k),ty=clamp(-w*(.05+.022*n),-.3,.3)-R[1]*.12,tp=clamp(i.vy*.006*(1+.3*n),-.2,.2)+i.lean*.5,by=n?t[o-4]*.35:0,bp=n?t[o-2]*.35:0;
   t[o+1]+=(k*(ty+by-t[o])-c*t[o+1])*h;t[o]+=t[o+1]*h;t[o+3]+=(k*(tp+bp-t[o+2])-c*t[o+3])*h;t[o+2]+=t[o+3]*h}}}
 const tr0=BI?trooper(G,{SP,names,id,par,clips,N,src,skin,P,REST:P.slice()}):null;
 const lib={scene:src,clips:Object.fromEntries(gltf.animations.map(a=>[a.name,a])),norm:1,base:0,rig:true,vs:1,height:box.max.y-box.min.y};
 api={name:NAME,lib,make,drive,react,clips,names,REST,FLOOR,LEN,SP,trooper:tr0};return api
}
