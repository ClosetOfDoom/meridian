import * as T from 'three';
import {V,sprite,figure,beams as rays,motes,untex} from './sanctuary-kit.js';
import {orionView} from './sanctuaries/orion-view.js';
import {polarisView} from './sanctuaries/polaris-view.js';
import {leoView} from './sanctuaries/leo-view.js';
import {cassioView} from './sanctuaries/cassio-view.js';
import {cygnusView} from './sanctuaries/cygnus-view.js';
import {ursaView} from './sanctuaries/ursa-view.js';
import {riderView} from './sanctuaries/rider-view.js';
import {lyraView} from './sanctuaries/lyra-view.js';
import {cruxView} from './sanctuaries/crux-view.js';
/* Wygląd sanktuarium, część wspólna: GLB z Blendera, LOD, mechanizmy, osłona, przebieg sekretu, gwiazdozbiór, latarnia z daleka, dźwięk.
   Tożsamość miejsca (materiały, ruchome części, barwy, brzmienie) daje widok z VIEWS: {surfaces(dir,lm), build(src,mech), show(d), tick(dt,st), guardian(model),
   sky:{figure,scale,pos,rot}, beams:[[od,do]…], sound, motes}; pola nieobowiązkowe mają wartości domyślne. Barwa i miejsce latarni: xxxView.beacon.
   Bez nowych świateł sceny: słońce i cienie są w mapie światła (R = okluzja, G = widoczność słońca), blask to materiały i sprite'y.
   LOD: 0 do 900 j., 1 do 4000 j., 2 dalej; mechanizmy do 6500 j.; dalej tylko latarnia (sprite).
   Pamięć: siatki, tekstury i ruchome części powstają dopiero bliżej niż LOAD, a po odlocie za DROP są zwalniane (load/drop); z daleka zostaje sama latarnia. */
const VIEWS={orion:orionView,polaris:polarisView,leo:leoView,cassio:cassioView,cygnus:cygnusView,ursa:ursaView,rider:riderView,lyra:lyraView,crux:cruxView};
const {clamp,smoothstep:sm,lerp}=T.MathUtils,LOD=[900,4000,70000],MECH=6500,LOAD=12000,DROP=17000;

export function sanctView(G,F,s){
 const {D,be}=s,{S,camera}=G,root=new T.Group(),time={value:0};root.name='Sanct_'+s.id;be.g.add(root);
 const make=VIEWS[s.id],WD={r:[350,250,410],c:[0,20,60],col:['vec3(1.,.62,.2)','vec3(1.,.93,.7)'],...D.ward},dir=D.files.lod[0].replace(/[^/]+$/,'');
 let own=null,inner=null,lod=[null,null,null],shown=-1,mech=null,ready=0,dressed=false,gen=0,pin=false,dust,sky,skyU,beams,beamU;
 const adopt=(g,set)=>{g.traverse(o=>{if(!o.isMesh)return;const k=o.material.name.replace(/\.\d+$/,'');o.material=set[k]||set[Object.keys(set)[0]];o.matrixAutoUpdate=true})};
 // siatki i atrybuty instancji; programy shaderów zostają (te same przy następnej wizycie, więc powrót nie kompiluje ich od nowa)
 const free=g=>g.traverse(o=>{if(o.isSprite)return;o.geometry?.dispose();if(o.isInstancedMesh)o.dispose();for(const m of [o.material].flat())if(m?.map?.isCanvasTexture&&m.map.userData.own)m.map.dispose()});
 function load(hold=false){
  if(hold)pin=true;if(own)return;
  const n=++gen;inner=new T.Group();inner.name='sanct_wnetrze';root.add(inner);own=make({G,F,s,root:inner,time});ready=0;shown=-1;
  const M=own.surfaces(dir,dir+'lm.webp'),MM=own.surfaces(dir,null),fail=u=>e=>console.error('sanktuarium',u,e);
  D.files.lod.forEach((url,i)=>G.gl.load(url,gt=>{const g=gt.scene;if(n!==gen)return free(g);adopt(g,M);g.visible=false;g.name='sanct_lod'+i;g.traverse(o=>{if(o.isMesh)o.frustumCulled=i<2});lod[i]=g;inner.add(g);g.updateMatrixWorld(true);F.warm?.add?.(g);ready++},undefined,fail(url)));
  G.gl.load(D.files.mech,gt=>{if(n!==gen)return free(gt.scene);const src={};gt.scene.traverse(o=>{if(o.name)src[o.name]??=o});adopt(gt.scene,MM);mech=new T.Group();mech.name='sanct_mech';own.build(src,mech);mech.traverse(o=>{if(o.isMesh)o.frustumCulled=o.userData.cull!==false});mech.visible=false;inner.add(mech);mech.updateMatrixWorld(true);F.warm?.add?.(mech);ready++},undefined,fail(D.files.mech));
  dust=motes(own.motes||{},time);inner.add(dust);
  ({g:sky,u:skyU}=figure(own.sky.figure,own.sky.scale,time));sky.position.set(...own.sky.pos);if(own.sky.rot)sky.rotation.set(...own.sky.rot,'YXZ');inner.add(sky);
  ({g:beams,u:beamU}=rays(own.beams,time,own.beamCol));inner.add(beams)}
 function drop(){
  if(!own)return;gen++;if(bus){sound(0);mute()}free(inner);root.remove(inner);untex(dir);own=inner=mech=null;lod=[null,null,null];ready=0;shown=-1}

 /* ————— osłona: sześciokątna fala od miejsca trafienia (odpowiedź na atak) ————— */
 const wardU={p:{value:V()},a:{value:9},k:{value:0},t:time},ward=new T.Mesh(new T.SphereGeometry(1,64,40),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:wardU,
  vertexShader:'varying vec3 q;void main(){q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform vec3 p;uniform float a,k;varying vec3 q;float hx(vec2 c){c=abs(c);return max(dot(c,vec2(.5,.8660254)),c.x);}void main(){vec3 d=normalize(q);vec2 u=vec2(atan(d.x,d.z)*9.,asin(clamp(d.y,-1.,1.))*10.);vec2 r=vec2(1.,1.7320508),h=r*.5;vec2 A=mod(u,r)-h,B=mod(u-h,r)-h;vec2 g=dot(A,A)<dot(B,B)?A:B;float e=smoothstep(.40,.49,hx(g)),s=distance(d,normalize(p)),w=a*1.5;float f=exp(-pow((s-w)*4.2,2.))+.9*exp(-s*5.)*exp(-a*3.)+.16*exp(-a*1.6);gl_FragColor=vec4(mix(${WD.col[0]},${WD.col[1]},e),f*(.16+.84*e)*k*exp(-a*1.1));}`}));
 ward.scale.set(...WD.r);ward.position.set(...WD.c);ward.visible=false;ward.frustumCulled=false;root.add(ward);

 /* ————— sekret: promienie i gwiazdozbiór na niebie ————— */
 let on=0,want=0,ev=99;
 function wake(show){want=1;if(show)ev=0;else{on=1;ev=99}}

 /* ————— latarnia z daleka ————— */
 const beacon=sprite(make.beacon?.col??0xffd890,900,.0);beacon.position.set(...(make.beacon?.at||[0,60,0]));beacon.material.sizeAttenuation=true;root.add(beacon);

 /* ————— dźwięk: szyna otoczenia AU.amb, bez nowych plików ————— */
 let bus=null,cx=null,next=0,src=[];const amb={gain:0};
 function sound(k){
  const a=G.AU,Z=own?.sound;if(!Z||!a?.ctx||!a.m||!a.nb)return;
  if(!bus){if(k<=0)return;cx=a.ctx;bus=cx.createGain();bus.gain.value=0;bus.connect(a.amb||a.fx||a.m);
   const noise=(f,q,g)=>{const s=cx.createBufferSource(),b=cx.createBiquadFilter(),v=cx.createGain();s.buffer=a.nb;s.loop=true;b.type='bandpass';b.frequency.value=f;b.Q.value=q;v.gain.value=g;s.connect(b).connect(v).connect(bus);s.start(0,Math.random()*.5);src.push(s)};for(const n of Z.noise)noise(...n);
   for(const [f,g] of Z.drone){const o=cx.createOscillator(),v=cx.createGain();o.frequency.value=f;v.gain.value=g;o.connect(v).connect(bus);o.start();src.push(o)}}
  const now=cx.currentTime,act=a.on&&!globalThis.__PAUSE&&!S.over?k:0;amb.gain=act;bus.gain.cancelScheduledValues(now);bus.gain.setTargetAtTime(act,now,.35);bus.gain.setTargetAtTime(0,now+.6,.2);
  if(act>.05&&now>next){next=now+Z.every[0]+Math.random()*Z.every[1];const f=Z.notes[Math.random()*Z.notes.length|0];for(const [m,g] of Z.bell){const o=cx.createOscillator(),v=cx.createGain();o.frequency.value=f*m;v.gain.setValueAtTime(0,now);v.gain.linearRampToValueAtTime(g,now+.01);v.gain.exponentialRampToValueAtTime(.0001,now+2.6/m**.5);o.connect(v).connect(bus);o.start(now);o.stop(now+2.7)}}}
 function mute(){for(const n of src)n.stop(cx.currentTime+1);src=[];const b=bus;bus=null;if(b)setTimeout(()=>b.disconnect(),1500)}
 let sT=0;

 const st={on:0,lit:0,pulse:0,ev:99,want:0};
 function update(dt){
  const d=camera.position.distanceTo(s.O);
  if(d<DROP)pin=false;if(d<LOAD)load();else if(d>DROP&&!pin)drop();
  beacon.material.opacity=.42*sm(d,3500,12000);beacon.scale.setScalar(lerp(500,2600,sm(d,4000,40000)));beacon.visible=d>3500;
  if(!own)return;
  let w=d<LOD[0]?0:d<LOD[1]?1:d<LOD[2]?2:-1;if(shown===0&&d<LOD[0]*1.08)w=0;
  if(w>=0&&!lod[w])w=lod[2]?2:lod[1]?1:lod[0]?0:-1;
  if(w!==shown){for(let i=0;i<3;i++)if(lod[i])lod[i].visible=i===w;shown=w}
  const near=d<MECH;if(mech)mech.visible=near;
  dust.visible=d<2600;own.show?.(d);if(be.m&&!dressed){dressed=true;own.guardian?.(be.m)}
  if(!near){if(d<LOD[2])time.value=S.t;sT=0;if(bus)sound(0);return}
  time.value=S.t;
  if(ward.visible){wardU.a.value+=dt;if(wardU.a.value>1.9)ward.visible=false}
  // sekret: 0–1 przyrząd rusza, 1–2,2 promienie, 2–6 gwiazdozbiór; potem stan trwały
  if(ev<20){ev+=dt;on=Math.max(on,sm(ev,.2,1.4))}
  st.on=on;st.ev=ev;st.want=want;st.pulse=ev<20?sm(ev,0,.8)*(1-sm(ev,7,11)):0;st.lit=want?ev<20?sm(ev,1.3,2.6):1:0;
  if(mech)own.tick(dt,st,d);
  beams.visible=st.pulse>.01||st.lit>0;beamU.k.value=ev<20?sm(ev,.8,2.4):1;beamU.f.value=.12*st.lit+.85*st.pulse;
  sky.visible=want>0;skyU.k.value=want?ev<20?clamp((ev-1.9)/3.2,0,1.2):1.2:0;
  sT-=dt;if(sT<=0){sT=.25;sound(.9*(1-sm(d,260,1100))*(own.hush?.(st)??1))}}
 return {root,update,wake,load:()=>load(true),drop,miss:()=>own?.miss?.(),get own(){return own},ward(p,k){wardU.p.value.copy(p).sub(ward.position).divide(ward.scale);if(wardU.p.value.lengthSq()<1e-4)wardU.p.value.set(0,1,0);wardU.a.value=0;wardU.k.value=k*1.25;ward.visible=true},
  get ready(){return ready===4},get loaded(){return !!own},get lod(){return shown},get on(){return on},get sky(){return own?skyU.k.value:0},amb,get wardOn(){return ward.visible},get mech(){return mech},get lods(){return lod}}}
