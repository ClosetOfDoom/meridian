/* STUDIO STWORZEŃ – rodzina wężowa: strumieniec, spokojny wąż wodny strumieni NEMEI i ZIELONEJ (tools/blender/serpent_build.py).
   Jeden na strumień. Pływa dolnym biegiem i zatoką, żeruje, podnosi szyję i przygląda się bohaterowi, z bliska grozi i nurkuje, wynurza się dalej.
   Nie jest celem ani przeszkodą: nie zadaje i nie przyjmuje obrażeń, nic z niego nie wypada, nie wchodzi do zapisu; znika pod wodą, zanim bohater go dotknie.
   Ciało: klip z GLB, a na nim skręt kości po śladzie głowy (kręgosłup idzie torem, którym przepłynęła głowa). Bez pliku GLB strumień jest pusty. */
import * as T from 'three';
import {clone as skClone} from 'three/addons/utils/SkeletonUtils.js';
import {alive} from './relief.js';
export const SERPENT='assets/forge/strumieniec/strumieniec.glb';
// mix: wiersze macierzy barwy, glow: światło plamek (nocą mocniejsze)
const COAT={ZIELONA:{mix:[1,0,0, 0,1,0, 0,0,1],glow:[.25,1,.7]},NEMEA:{mix:[.25,.62,.1, .62,.05,.18, .1,.75,.5],glow:[1,.35,1.2]}};
/* osobnik strumienia: ziarno z nazwy świata i strumienia. Wielkość i proporcje, odcień, cętki, siwizna starego, ciekawość (patrzy czy żeruje, jak długo).
   Odległości, przy których grozi i nurkuje, są wspólne dla wszystkich. */
export function osobnik(key){
 let h=2166136261;for(const c of String(key))h=Math.imul(h^c.charCodeAt(0),16777619);const r=n=>{const v=Math.sin((h>>>0)%9973*12.9898+n*78.233)*43758.5453;return v-Math.floor(v)},od=(n,a,b)=>a+(b-a)*r(n);
 const wiek=r(1)<.3?'mlody':r(1)>.72?'stary':'dorosly',w=wiek==='mlody'?od(2,.72,.82):wiek==='stary'?od(2,1.04,1.12):od(2,.9,1.03);
 return {wiek,wielkosc:w,glowa:wiek==='mlody'?od(3,1.12,1.2):od(3,.94,1.05),szyja:od(4,.94,1.08),barwa:[od(5,.76,1.18),od(6,.8,1.14),od(7,.76,1.2)],siwy:wiek==='stary'?od(8,.35,.55):0,znaki:[r(9)*40,od(10,7,15),(r(11)<.5?-1:1)*od(12,.22,.42)],zar:od(13,.75,1.3),ciekawosc:wiek==='mlody'?od(14,.6,1):od(14,0,.85)}}
const LOOPS=new Set(['swim','glide','flee','look','feed']),DIST=[70,170],SC=.8,STEP=.5,LEN=48,SEG=1.3*SC,F0=.615,F1=.95,Z0=-107,ZL=240,CALM=60,NEAR=26,DIVE=15;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function serpent(G,gltf){
 const src=gltf.scene,clips=Object.fromEntries(gltf.animations.map(a=>[a.name,a]));let mat0=null;src.traverse(o=>{if(o.isMesh){mat0??=o.material;o.geometry.computeBoundingSphere();o.boundingSphere=o.geometry.boundingSphere.clone();o.frustumCulled=false;o.castShadow=false}});
 for(const k of ['map','normalMap','emissiveMap'])mat0[k].anisotropy=4;
 const m=new T.MeshToonMaterial({map:mat0.map,normalMap:mat0.normalMap,emissiveMap:mat0.emissiveMap,emissive:0xffffff,gradientMap:G.toonGrad,side:T.DoubleSide}),u={uMix:{value:new T.Matrix3()},uGlow:{value:new T.Vector3()},uZnaki:{value:new T.Vector4()}};
 m.userData.u=u; m.customProgramCacheKey=()=>'strumieniec';
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.fragmentShader='uniform mat3 uMix;uniform vec3 uGlow;uniform vec4 uZnaki;\nfloat hs(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*40.);}\nfloat ns(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}\n'+s.fragmentShader
  .replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb=uMix*diffuseColor.rgb;\n // osobnik: cętki (położenie, gęstość, siła) i siwizna\n diffuseColor.rgb*=1.+uZnaki.z*smoothstep(.54,.64,ns(vMapUv*vec2(1.,1.6)*uZnaki.y*2.4+uZnaki.x)+.1*ns(vMapUv*90.+uZnaki.x));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.55,.15)))*vec3(1.12,1.18,1.2),uZnaki.w);')
  .replace('#include <emissivemap_fragment>',`
 vec3 zn=texture2D(emissiveMap,vEmissiveMapUv).rgb;float skos=1.-saturate(abs(dot(normal,normalize(vViewPosition))));
 totalEmissiveRadiance=diffuseColor.rgb*(.16+.2*skos)+uGlow*max(zn.r,max(zn.g,zn.b));`) // mokra skóra: odblask słońca i nieba
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
 #if NUM_DIR_LIGHTS>0
 {vec3 hv=normalize(directionalLights[0].direction+normalize(vViewPosition));float mok=pow(saturate(dot(normal,hv)),70.);reflectedLight.directDiffuse+=directionalLights[0].color*(.32*smoothstep(.25,.7,mok));}
 #endif`)};
 alive(m);
 const root=new T.Group(),obj=skClone(src),lod=[],bone={};root.name='strumieniec';root.add(obj);root.visible=false;obj.traverse(o=>{if(o.isMesh){o.material=m;lod[+o.name.slice(4)]=o}if(o.isBone)bone[o.name]=o});
 // oś pionu w układzie rodzica każdej kości, z pozy spoczynkowej: dodatkowy skręt działa zawsze w poziomie
 const chain=[...Array(10)].map((_,i)=>bone['Body'+(i+1)]),neck=['Neck1','Neck2','Neck3','Neck4','Head'].map(n=>bone[n]);root.updateMatrixWorld(true);
 const ruch=[...chain,...neck].map(b=>({b,ax:new T.Vector3(0,1,0).applyQuaternion(b.parent.getWorldQuaternion(new T.Quaternion()).invert()),base:b.quaternion.clone(),out:new T.Quaternion(9,9,9,9)}));
 const mixer=new T.AnimationMixer(obj),act={};for(const [n,c] of Object.entries(clips)){const a=act[n]=mixer.clipAction(c);if(!LOOPS.has(n)){a.setLoop(T.LoopOnce);a.clampWhenFinished=true}}
 const s={mode:'plynie',t:0,x:0,z:0,yaw:0,v:0,w:0,dir:1,next:9,far:0,clip:'',look:0,level:0,wake:0,sink:0,count:{nurkowania:0,groznie:0,patrzy:0,zeruje:0}},trail=new Float32Array(LEN*2),dq=new T.Quaternion(),p=new T.Vector3();let key=null,env=null,head=0,acc=0,skip=0;
 function play(n,fade=.35){const a=act[n];if(s.clip===n)return;const old=act[s.clip];a.reset().setEffectiveWeight(1).play();if(old)old.crossFadeTo(a,fade,false);s.clip=n}
 const mid=f=>env.cross(f),zf=z=>(z-Z0)/ZL;
 // ślad: punkty co STEP za punktem oparcia ciała; po wynurzeniu ciało leży prosto pod prąd
 function straight(){for(let i=0;i<LEN;i++){trail[i*2]=s.x-Math.sin(s.yaw)*STEP*i;trail[i*2+1]=s.z-Math.cos(s.yaw)*STEP*i}head=0}
 function at(d,o){const l=Math.hypot(s.x-trail[head*2],s.z-trail[head*2+1]);if(d<l){const t=d/l;o[0]=s.x+(trail[head*2]-s.x)*t;o[1]=s.z+(trail[head*2+1]-s.z)*t;return}let k=(d-l)/STEP,i=Math.min(LEN-2,k|0),t=Math.min(1,k-i),a=(head+i)%LEN*2,b=(head+i+1)%LEN*2;const fx=trail[a],fz=trail[a+1];o[0]=fx+(trail[b]-fx)*t;o[1]=fz+(trail[b+1]-fz)*t}
 function place(f,dir){const [x]=mid(f);s.dir=dir;s.z=Z0+f*ZL;s.x=x;const [x2]=mid(f+.01*dir);s.yaw=Math.atan2(x2-x,.01*ZL*dir);s.v=4;s.w=0;straight()}
 function attach(e){env=e;key=e.key;e.parent.add(root);const C=COAT[e.land]||COAT.ZIELONA;const q=s.osobnik=osobnik(e.key);u.uMix.value.set(...C.mix.map((v,i)=>v*q.barwa[i/3|0]));u.uZnaki.value.set(...q.znaki,q.siwy);s.glow=C.glow.map(v=>v*q.zar);for(const [n,b] of Object.entries(bone)){if(n==='Head')b.scale.setScalar(q.glowa/q.szyja);else if(n==='Neck1')b.scale.setScalar(q.szyja)}s.mode='plynie';s.t=0;s.next=7;s.sink=0;s.look=0;mixer.stopAllAction();s.clip='';play('swim',0);place(.8,1)}
 function detach(){root.removeFromParent();root.visible=false;key=null;env=null}
 const A=[0,0],B=[0,0];
 function splash(k){if(!env.sip)return;for(let i=0;i<k;i++){const a=i*2.4,r=.4+.35*i;p.set(s.x+Math.sin(a)*r,water(s.x,s.z)+.1,s.z+Math.cos(a)*r).applyMatrix4(env.parent.matrixWorld);env.sip(p)}}
 const water=(x,z)=>env.height(x,z)+.52+.08*(1-zf(z));
 function mode(n,clip,fade){s.mode=n;s.t=0;if(clip)play(clip,fade)}
 /* e: {parent, key, land, height, cross, sip: krople na wodzie}; hero: bohater w tym samym układzie; night 0..1; here: bohater stoi na tej planecie */
 function update(dt,e,hero,night,here){
  if(!e){if(key!==null)detach();return}if(key!==e.key||root.parent!==e.parent)attach(e);env=e;
  const D=Math.hypot(hero.x-s.x,hero.y-env.height(s.x,s.z),hero.z-s.z);s.D=D;if(D>420){root.visible=false;return}
  s.t+=dt;const near=here?Math.hypot(hero.x-s.x,hero.z-s.z)+Math.max(0,Math.abs(hero.y-env.height(s.x,s.z))-6):1e9,f=zf(s.z);let v=5,steer=true;
  if(s.mode==='plynie'){if(s.t>.6)play((s.t*.13)%1>.7?'glide':'swim',.7);
   if(near<DIVE)nurkuj();else if(near<NEAR&&s.t>1.5){s.count.groznie++;mode('podnosi','rise',.2);s.po='warn'}
   else if((s.next-=dt)<=0){s.next=11+6*((s.count.patrzy*.618+s.count.zeruje*.37)%1);if(near<CALM&&s.count.patrzy<=s.count.zeruje+(s.osobnik.ciekawosc>.6?1:0)){s.count.patrzy++;mode('podnosi','rise',.25);s.po='look'}else{s.count.zeruje++;mode('zeruje','feed',.4)}}}
  else if(s.mode==='podnosi'){v=1.2;if(near<DIVE*.8)nurkuj();else if(s.t>1.05)s.po==='warn'?mode('grozi','warn',.15):mode('patrzy','look',.2)}
  else if(s.mode==='patrzy'){v=.5;if(near<DIVE)nurkuj();else if(near<NEAR&&s.t>1){s.count.groznie++;mode('grozi','warn',.15)}else if(s.t>4.4+2.6*s.osobnik.ciekawosc)mode('opuszcza','down',.2)}
  else if(s.mode==='grozi'){v=.2;if(near<DIVE*.8||s.t>1.55)near<NEAR?nurkuj():mode('opuszcza','down',.2)}
  else if(s.mode==='opuszcza'){v=2.5;if(near<DIVE)nurkuj();else if(s.t>.95)mode('plynie','swim',.3)}
  else if(s.mode==='zeruje'){v=.9;if(near<NEAR){mode('plynie','swim',.25)}else if(s.t>6.3)mode('plynie','swim',.4)}
  else if(s.mode==='nurkuje'){v=9;if(s.t>1.75){s.mode='pod';s.t=0;root.visible=false}}
  else if(s.mode==='pod'){ // pod wodą: na drugi koniec biegu, z dala od bohatera
   if(s.t>3.2){const a=F0+.03,b=F1-.045,da=q=>{const [x]=mid(q);return here?Math.hypot(hero.x-x,hero.z-(Z0+q*ZL)):1e9},g=da(a)>da(b)?a:b;if(da(g)>NEAR+8){place(g,g===a?1:-1);mode('wynurza','surface',0);mixer.update(0);splash(7)}else s.t=2.2}
   if(s.mode==='pod')return}
  else if(s.mode==='wynurza'){v=4;if(s.t>1.35)mode('plynie','swim',.3)}
  // ster: punkt na środku nurtu przed głową, kołysany na boki; na końcach biegu zawraca
  if(f>F1-.012)s.dir=-1;else if(f<F0+.012)s.dir=1;
  const ff=clamp(f+s.dir*.035,F0,F1),[cx,cw]=mid(ff),tx=cx+cw*.34*Math.sin(s.z*.09*s.dir+s.count.zeruje)*(s.dir>0?1:-.8),tz=Z0+ff*ZL,W=v>3?1.15:.12;let want=wrap(Math.atan2(tx-s.x,tz-s.z)-s.yaw);
  // zawraca ciasno i w stronę środka nurtu, nie w brzeg
  if(v>3&&v<6&&Math.abs(want)>1.5){v=3.1;const [x]=mid(f),q=(s.x-x)*Math.cos(s.yaw);if(Math.abs(q)>.5&&Math.abs(want)>2)want=-Math.sign(q)*Math.abs(want)}
  s.w+=(clamp(want*1.6,-W,W)-s.w)*(1-Math.exp(-dt*3));s.v+=(v-s.v)*(1-Math.exp(-dt*2.2));s.yaw+=s.w*dt;
  let nx=s.x+Math.sin(s.yaw)*s.v*dt,nz=s.z+Math.cos(s.yaw)*s.v*dt;{const [x,w]=mid(clamp(zf(nz),0,.985)),r=Math.max(1,w-2.6),e=nx-clamp(nx,x-r,x+r);nx=clamp(nx-e*(1-Math.exp(-dt*2.5)),x-r-1.2,x+r+1.2)}s.x=nx;s.z=nz;
  while(Math.hypot(s.x-trail[head*2],s.z-trail[head*2+1])>=STEP){const a=head*2,l=Math.hypot(s.x-trail[a],s.z-trail[a+1]),px=trail[a]+(s.x-trail[a])*STEP/l,pz=trail[a+1]+(s.z-trail[a+1])*STEP/l;head=(head+LEN-1)%LEN;trail[head*2]=px;trail[head*2+1]=pz}
  // ułożenie: nachylenie lustra wody wzdłuż ciała
  const sy=Math.sin(s.yaw),cy=Math.cos(s.yaw),y=water(s.x,s.z),y1=water(s.x+sy*4,s.z+cy*4),y0=water(s.x-sy*7,s.z-cy*7);
  root.visible=true;root.position.set(s.x,y-.05,s.z);root.rotation.set(-Math.atan2(y1-y0,11),s.yaw,0,'YXZ');root.scale.setScalar(SC*s.osobnik.wielkosc);
  const lv=D<DIST[0]*(s.level>0?.92:1.08)?0:D<DIST[1]*(s.level>1?.92:1.08)?1:2;s.level=lv;lod.forEach((q,k)=>q.visible=k===lv);
  const g=.45+1.25*night;u.uGlow.value.set(s.glow[0]*g,s.glow[1]*g,s.glow[2]*g);
  acc+=dt;if(lv===2&&++skip%2)return;act.swim.timeScale=act.glide.timeScale=clamp(s.v/5,.5,1.5);mixer.update(acc);
  // spojrzenie na bohatera przy podniesionej szyi
  const up=s.mode==='patrzy'||s.mode==='grozi'||s.mode==='podnosi',aim=up&&here?clamp(wrap(Math.atan2(hero.x-s.x,hero.z-s.z)-s.yaw),-1.9,1.9):0;s.look+=(aim-s.look)*(1-Math.exp(-acc*4));acc=0;
  let prev=s.yaw;for(let i=0;i<ruch.length;i++){const r=ruch[i];let a=0;
   if(i<10){at(SEG*s.osobnik.wielkosc*i,A);at(SEG*s.osobnik.wielkosc*(i+1),B);const h=Math.atan2(A[0]-B[0],A[1]-B[1]);a=clamp(wrap(h-prev),-.7,.7);prev=prev+a}else a=s.look*.2+(up?0:s.w*.09);
   if(!r.b.quaternion.equals(r.out))r.base.copy(r.b.quaternion); // mikser nie zapisuje kości, której wartość się nie zmieniła
   r.b.quaternion.copy(r.base).premultiply(dq.setFromAxisAngle(r.ax,a));r.out.copy(r.b.quaternion)}
  // kręgi i krople: głowa tnie wodę, zanurzenie i wynurzenie rozbryzgują
  s.wake-=dt*(s.mode==='nurkuje'||s.mode==='wynurza'?5:Math.min(1.4,s.v*.25));if(s.wake<=0&&D<130){s.wake=.42;splash(1)}
 }
 function nurkuj(){s.count.nurkowania++;mode('nurkuje','dive',.12);splash(8)}
 return {update,scene:src,root,state:s,clips,act,lod,trail,material:m,bones:bone,scare(q,r){if(env&&root.visible&&s.mode!=='nurkuje'&&s.mode!=='pod'&&q.distanceTo(root.getWorldPosition(p))<r+12)nurkuj()},off:detach,get env(){return env}}}
