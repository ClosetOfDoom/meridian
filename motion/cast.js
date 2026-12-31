// Obsada z Meshy (assets/meshy, pakowane tools/meshy_pack.mjs): mieszkancy osad, strazniki, moby, zwierzeta i drzewa.
// Postacie maja szkielet i dwa klipy (walk, run); klony SkeletonUtils z pula, zeby przebudowa osady nie tworzyla ich od nowa.
// Dopoki model sie nie wczyta (albo gdy plik brakuje), habitat rysuje stare postacie proceduralne.
import * as T from 'three';import {LEAD} from './impact.js';
import {relief,alive} from './relief.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {clone as skClone} from 'three/addons/utils/SkeletonUtils.js';
import {creature} from './creature.js';
import {seeThrough} from './see-through.js';
import {SPECIES} from './species.js';
import {FLYERS,FLOCK,flyer} from './flyer.js';
import {SERPENT,serpent} from './serpent.js';
// wysokosc w jednostkach gry przy sc=1 (proceduralny mieszkaniec ma ok. 7 j., zwierze ok. 6 j.)
export const CAST={npc_nemea:7.4,npc_sarga:7.4,npc_velin:7.4,npc_guard:8.2,mob_raider:7.6,mob_brute:8.4,animal_grazer:6.2};
export const TREES=['tree_jungle','tree_broad','tree_desert','tree_ice'];
// modele poprawione w FORGE (assets/forge/<nazwa>/<nazwa>.glb, meshopt); reszta z assets/meshy
const FORGE={animal_grazer:1,tree_broad:1};
// FORGE3: sylwetki – jeden GLB z siatkami body0 (oryginal), body1, body2 na wspolnym szkielecie; vs = skala wizualna wariantu (trafienia i sc bez zmian).
// Brak pliku = stary model w jednej sylwetce. inst.n zostaje nazwa bazowa, inst.key wskazuje wariant (pula osobna).
const VARIANTS={npc_nemea:{file:'npc_nemea',vs:[1,.97,1.02]},npc_sarga:{file:'npc_sarga',vs:[1,.97,1.02]},npc_velin:{file:'npc_velin',vs:[1,.97,1.02]},animal_grazer:{file:'animal_herd',vs:[1,.62,1.12]}};
const src=n=>FORGE[n]?'assets/forge/'+n+'/'+n+'.glb':'assets/meshy/'+n+'.glb';
// FORGE2: proceduralne drzewa z Blendera (tools/assets/forge_flora.py) zamiast drzew Meshy, z LOD1/LOD2
// (pliki <gatunek>_lod1.glb, _lod2.glb; geometria LOD normalizowana ta sama transformacja co LOD0)
export const FLORA={tree_jungle:{id:'tree_ancient',scale:32},tree_broad:{id:'tree_canopy',scale:27},tree_desert:{id:'tree_desert',scale:17}};
const flora=(n,l)=>'assets/forge/'+FLORA[n].id+'/'+FLORA[n].id+(l?'_lod'+l:'')+'.glb';
// [chód, bieg]: prędkość podporowej stopy w klipie (j./s przy sc=1), zmierzona na szkielecie (test/osada/ruch.cjs) – przy tej prędkości stopa stoi w miejscu
const PACE={npc_nemea:[6.05,20.5],npc_sarga:[6.6,22],npc_velin:[6.35,20.8],npc_guard:[6.5,21],mob_raider:[6.4,21],mob_brute:[5.15,16.6],animal_grazer:[5.38,14.8]};
const TAU=Math.PI*2,ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)},clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// poza stojąca ludzi: średnia z całego cyklu chodu (obie podeszwy na ziemi; pierwsza klatka chodu, używana dawniej, trzymała lewą stopę 0,3 j. nad gruntem)
function standing(walk){
const N=48;return new T.AnimationClip('stand',1,walk.tracks.map(k=>{
 const n=k.getValueSize(),f=k.createInterpolant(),a=new Float32Array(n);for(let i=0;i<N;i++){const v=f.evaluate(walk.duration*i/N);let d=1;if(n===4&&v[0]*a[0]+v[1]*a[1]+v[2]*a[2]+v[3]*a[3]<0)d=-1;for(let j=0;j<n;j++)a[j]+=d*v[j]/N}
 if(n===4){const l=Math.hypot(...a);for(let j=0;j<4;j++)a[j]/=l}return new k.constructor(k.name,[0],a)}))}
export function cast(G){
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),lib={},alt={},trees={},pool={},made={},STOCK=3;let pending=0;
 const box=new T.Box3(),tmp=new T.Box3();
 // robota na zapas po wczytaniu: jedna porcja na klatkę, po starcie gry i tylko gdy osada jeszcze jej nie potrzebuje
 const todo=[],later=f=>{todo.push(f);if(todo.length===1)setTimeout(work,60)};
 function work(){const t0=performance.now();while(todo.length&&performance.now()-t0<3){try{todo[0]()}catch(e){console.warn('[cast] zapas',e)}todo.shift()}if(todo.length)setTimeout(work,30)}
 function measure(root){
  root.updateMatrixWorld(true);box.makeEmpty();
  root.traverse(o=>{if(!o.isMesh)return;if(o.isSkinnedMesh){o.skeleton.update();o.computeBoundingBox();o.computeBoundingSphere();/* klony dziedziczą kulę: three liczyłby ją dla każdego z osobna wierzchołek po wierzchołku w klatce pierwszego rysowania (sama kolejność rysowania, odcinanie poza kadrem wyłączone) */tmp.copy(o.boundingBox)}else{o.geometry.computeBoundingBox();tmp.copy(o.geometry.boundingBox)}box.union(tmp.applyMatrix4(o.matrixWorld))});
  return box.clone()
 }
 function toon(m){
  const map=m.map||null;if(map)map.colorSpace=T.SRGBColorSpace;
  return alive(relief(new T.MeshToonMaterial({map,color:0xffffff,gradientMap:G.toonGrad,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.32,side:T.FrontSide})))
 }
 const meshy=n=>{
  pending++;
  const set=(g,vs)=>{
   const mats=new Map(),one=m=>mats.get(m)||(mats.set(m,seeThrough(fur(toon(m)),G)),mats.get(m)),
    fur=m=>{if(n==='npc_velin'){m.color.setScalar(.6);m.emissiveIntensity=.2}return m}; // białe futra przepalały się w słońcu do poświaty bloom
   g.scene.traverse(o=>{if(o.isMesh){o.material=one(o.material);o.frustumCulled=false;o.castShadow=false}});
   const body=i=>{const s=skClone(g.scene),del=[];s.traverse(o=>{if(o.isMesh&&o.name!=='body'+i)del.push(o)});for(const o of del)o.removeFromParent();return s};
   const base=vs?body(0):g.scene,bb=measure(base),h=bb.max.y-bb.min.y,clips=Object.fromEntries(g.animations.map(a=>[a.name,a]));if(clips.walk&&!clips.idle)clips.stand=standing(clips.walk);
   const entry=(scene,k)=>({scene,clips,norm:CAST[n]/h,base:-bb.min.y,rig:g.animations.length>0,vs:k});
   lib[n]=entry(base,1);if(vs){alt[n]=vs.map((k,i)=>i?entry(body(i),k):lib[n]);for(const e of alt[n].slice(1))later(()=>e.scene.traverse(o=>{if(o.isSkinnedMesh&&!o.boundingSphere){e.scene.updateMatrixWorld(true);o.skeleton.update();o.computeBoundingSphere()}}))}
   for(const k of vs?vs.map((_,i)=>i?n+'#'+i:n):[n])for(let i=0;i<STOCK;i++)later(()=>stock(k));pending--
  },old=()=>loader.load(src(n),g=>set(g,null),undefined,e=>{console.error('[cast] nie wczytano '+n,e);pending--;lib[n]=null});
  const v=VARIANTS[n];
  if(v)loader.load('assets/forge/'+v.file+'/'+v.file+'.glb',g=>{const names=new Set();g.scene.traverse(o=>{if(o.isMesh)names.add(o.name)});if(v.vs.every((k,i)=>names.has('body'+i)))set(g,v.vs);else old()},undefined,old);
  else old();
 };
 for(const n of Object.keys(CAST))if(!SPECIES[n])meshy(n);
 // studio stworzeń: gatunki z własnym ciałem, klipami i LOD (motion/creature.js, motion/species.js); bez pliku zostają dotychczasowe moby i zwierzęta (najeźdźcy: modele Meshy)
 const beasts={};
 for(const [n,SP] of Object.entries(SPECIES)){pending++;
  loader.load(SP.file,g=>{try{beasts[n]=creature(G,g,SP);lib[n]=beasts[n].lib;for(let i=0;i<STOCK;i++)later(()=>stock(n));if(beasts[n].trooper)later(beasts[n].trooper.warm)}catch(e){console.error('[cast] '+n,e);beasts[n]=lib[n]=null;if(CAST[n])meshy(n)}pending--},undefined,e=>{console.error('[cast] nie wczytano '+n,e);lib[n]=null;if(CAST[n])meshy(n);pending--})}
 // rodzina latająca: ciała podniebnych płaszczek (motion/flyer.js); bez pliku zostają proceduralne
 const flyers={};
 for(const [n,file] of Object.entries(FLYERS)){pending++;
  loader.load(file,g=>{try{lib[n]=flyers[n]=flyer(G,g,n);for(let i=0;i<5;i++)later(()=>flyers[n].stock(5))}catch(e){console.error('[cast] '+n,e);flyers[n]=lib[n]=null}pending--},undefined,e=>{console.error('[cast] nie wczytano '+n,e);pending--;lib[n]=null})}
 // wąż wodny strumieni NEMEI i ZIELONEJ (motion/serpent.js), jeden na całą grę: strumień pod bohaterem jest zawsze jeden
 let waz=null;pending++;loader.load(SERPENT,g=>{try{waz=lib.strumieniec=serpent(G,g)}catch(e){console.error('[cast] strumieniec',e);lib.strumieniec=null}pending--},undefined,e=>{console.error('[cast] nie wczytano strumieniec',e);pending--;lib.strumieniec=null});
 const flock=land=>flyers[FLOCK[land]?.form]||null;
 function firstMesh(g){let mesh=null;g.scene.traverse(o=>{if(o.isMesh&&!mesh)mesh=o});if(mesh)mesh.updateWorldMatrix(true,false);return mesh}
 for(const n of TREES){
  pending++;
  loader.load(FLORA[n]?flora(n,0):src(n),g=>{
   const mesh=firstMesh(g);if(!mesh){pending--;return}
   const geo=mesh.geometry.clone();geo.applyMatrix4(mesh.matrixWorld);geo.computeBoundingBox();
   const b=geo.boundingBox,c=b.getCenter(new T.Vector3()),h=b.max.y-b.min.y;
   const fit=q=>{q.translate(-c.x,-b.min.y,-c.z);q.scale(1/h,1/h,1/h);return q};fit(geo);
   const map=mesh.material.map;if(map)map.colorSpace=T.SRGBColorSpace;
   const t={geo,map,alpha:mesh.material.alphaTest>0,lods:[],scale:FLORA[n]?[FLORA[n].scale,FLORA[n].scale,FLORA[n].scale]:null};
   if(!FLORA[n]){trees[n]=t;pending--;return}
   // LOD1, LOD2 (bez nich drzewo dziala na samym LOD0); gatunek widoczny dla habitat dopiero z kompletem LOD-ow,
   // inaczej detailedTree powstaje bez dzieci LOD i caly las rysuje LOD0
   let left=2;const done=()=>{if(--left===0){trees[n]=t;pending--}};
   for(const l of [1,2])loader.load(flora(n,l),q=>{const m=firstMesh(q);if(m){const g2=m.geometry.clone();g2.applyMatrix4(m.matrixWorld);t.lods[l-1]=fit(g2)}done()},undefined,done);
  },undefined,()=>{pending--;trees[n]=null});
 }
 // egzemplarz postaci z puli
 // klucz egzemplarza: nazwa albo nazwa#wariant (gdy wariant wczytany)
 const key=(n,v)=>v&&alt[n]?.[v]?n+'#'+v:n;
 // egzemplarze na zapas: pierwsza osada nie klonuje dwudziestu kilku szkieletów w jednej klatce
 function stock(k){const p=pool[k]||(pool[k]=[]);if(p.length>=STOCK||made[k]>=STOCK)return;const i=make(k);if(i)p.push(i)}
 function take(k){
  const [n,v]=k.split('#'),L=v?alt[n]?.[v]:lib[n];if(!L)return null;
  const free=pool[k]||(pool[k]=[]);return free.length?free.pop():make(k)
 }
 function make(k){
  const [n,v]=k.split('#'),L=v?alt[n]?.[v]:lib[n];if(!L)return null;made[k]=(made[k]||0)+1;if(beasts[n])return beasts[n].make(skClone);
  const obj=skClone(L.scene),mixer=new T.AnimationMixer(obj),inst={n,key:k,vs:L.vs,obj,mixer,norm:L.norm,base:L.base,act:{}};
  for(const c of ['walk','run','idle','stand'])if(L.clips[c]){const a=mixer.clipAction(L.clips[c]);a.play();a.setEffectiveWeight(0);a.setEffectiveTimeScale(0);inst.act[c]=a}
  obj.name='cast_'+n;return inst
 }
 function give(inst){if(!inst)return;inst.obj.removeFromParent();(pool[inst.key]||(pool[inst.key]=[])).push(inst)}
 // ustawienie egzemplarza: pozycja lokalna w ukladzie osady, kurs, skala, predkosc do mieszania chod/bieg
 // Faza kroku jest wspólna dla chodu i biegu i liczy się z przebytej drogi, więc stopa nie ślizga się także między nimi.
 // Właściciel (inst.owner: gaze, warn, cool, stun, slope, far, quiet) steruje warstwą życia: oddech, ciężar ciała, spojrzenie, atak, trafienie.
 function drive(inst,parent,x,y,z,yaw,sc,speed,dt,lean=0,act=null){
  if(inst.own)return inst.eng.drive(inst,parent,x,y,z,yaw,sc,speed,dt,lean,act);
  if(inst.obj.parent!==parent)parent.add(inst.obj);sc*=inst.vs;
  const o=inst.owner||NONE,down=act==='down',{walk,run,idle,stand}=inst.act;
  if(inst.who!==o){inst.who=o;const r=((o.id||0)*.618034+(o.phase||0)*.37)%1;inst.seed=(r<0?r+1:r)*TAU;inst.t=inst.seed*7;inst.ph=inst.seed/TAU;inst.m=inst.v=inst.w=0;inst.yaw=yaw;inst.hitT=9;inst.wound=false;inst.lo=inst.bl=inst.th=0} // inna postać = inna faza, żadna grupa nie idzie w takt
  inst.t+=dt;
  const w0=Math.atan2(Math.sin(yaw-inst.yaw),Math.cos(yaw-inst.yaw))/Math.max(dt,1e-3);inst.yaw=yaw;inst.w+=(clamp(w0,-4,4)-inst.w)*(1-Math.exp(-9*dt));
  // ciężar: pochylenie w przyspieszenie i hamowanie, przechył do wnętrza zakrętu
  const push=down?0:clamp((speed-inst.v)*(o.back?-.016:.016),-.13,.15);inst.v+=(speed-inst.v)*(1-Math.exp(-4.5*dt));
  const slope=inst.slope=(inst.slope||0)+((down?0:o.slope||0)-(inst.slope||0))*(1-Math.exp(-7*dt));
  inst.obj.visible=true;inst.obj.position.set(x,y+inst.base*inst.norm*sc,z);inst.obj.rotation.set(lean+(idle?push*.5:push)-slope,yaw,down?0:clamp(-inst.w*speed*.006,-.13,.13),'YXZ');inst.obj.scale.setScalar(inst.norm*sc);
  if(o.rx&&walk&&!down){const r=o.rx,D=r.dur,t=r.t,a=r.kind===4?1.42*ss(.03,.34,t)**1.5*(1-ss(.6*D,.97*D,t)):.2*r.amp*ss(-.02,.06,t)*(1-ss(.35*D,D,t));
   inst.obj.rotation.x+=r.fx*a;inst.obj.rotation.z-=r.sx*a;if(r.kind===4){const b=inst.base*inst.norm*sc;inst.obj.position.y=y+b*Math.cos(a)+1.05*sc*Math.sin(a)}}
  if(down){inst.obj.position.y=y+1.1*sc;inst.obj.rotation.set(0,yaw,1.45,'YXZ')}
  if(walk){
   const [vw,vr]=PACE[inst.n],k=sc>0?speed/sc:0,r=run?ss(vw*1.4,vr*.68,k):0,Dw=walk.getClip().duration,Dr=run?run.getClip().duration:Dw;
   // obrót w miejscu: drobne kroki zamiast jazdy na nieruchomych stopach
   const spin=Math.abs(inst.w),turn=k<.4&&!down&&spin>.3?Math.min(.5,spin*.28):0,want=k>.4?Math.min(1,.45+k/vw):turn;
   inst.m+=(want-inst.m)*(1-Math.exp(-(want>inst.m?11:7)*dt));if(inst.m<.002&&!want)inst.m=0;const m=inst.m;
   const rate=k>.4?Math.min(idle?4.2:2.3,k/((1-r)*vw*Dw+r*vr*Dr)/Math.max(.6,Math.min(1,.45+k/vw))):turn?.9+spin*.2:0;
   inst.ph=(inst.ph+(o.back?1-rate*dt%1:rate*dt))%1;walk.time=inst.ph*Dw;walk.setEffectiveWeight(m*(1-r));if(run){run.time=inst.ph*Dr;run.setEffectiveWeight(m*r)}
   if(idle){idle.time=(down?0:inst.t*(.85+.05*inst.seed))%idle.getClip().duration;idle.setEffectiveWeight(1-m)}else if(stand)stand.setEffectiveWeight(1-m);
   inst.mixer.update(0);gesture(inst,o,act,sc,dt)
  }
 }
 const NONE={};
 // ZIELONA2: gesty mieszkańców i zwierząt nakładane na klip (kończyny obracane w układzie postaci):
 // carry, talk, listen, work, wave, panic, guard, sit, sittalk; zwierzęta: graze, rest. Wejście i wyjście wygładzone.
 const BONES=['LeftArm','LeftForeArm','RightArm','RightForeArm','Spine','Head','LeftUpLeg','LeftLeg','RightUpLeg','RightLeg','Spine02','LeftFoot','RightFoot'];
 const BEAST=['Neck1','Neck2','Head','UpperArm_L','Forearm_L','CannonF_L','UpperArm_R','Forearm_R','CannonF_R','Thigh_L','Shin_L','CannonH_L','Thigh_R','Shin_R','CannonH_R','Tail1','Tail2'];
 const gq=new T.Quaternion(),gp=new T.Quaternion(),ge=new T.Euler(),gt=new Float32Array(40),E=new Float32Array(60),qe=new T.Quaternion();
 const add=(i,x,y,z)=>{E[3*i]+=x;E[3*i+1]+=y;E[3*i+2]+=z};
 // przysiad: stopy zostają pod biodrami, ciało schodzi; zwraca obniżenie (j. przy sc=1)
 function squat(a){for(const [u,l,f] of [[6,7,11],[8,9,12]]){add(u,-a,0,0);add(l,2*a,0,0);add(f,-a,0,0)}return 4*(1-Math.cos(a))}
 // warstwa życia ludzi i mobów (kąty dodatkowe E, zwraca [bok, dół, przód] korzenia w j. przy sc=1)
 const shift=[0,0,0];
 function human(inst,o,act,dt){
  const t=inst.t,s=inst.seed,q=1-inst.m,sit=inst.sit||0;shift[0]=shift[1]=shift[2]=0;
  if(act==='down'){add(0,-.5,0,.75);add(1,-.5,0,0);add(2,.25,0,-.6);add(3,-.7,0,0);add(6,-.35,0,.1);add(7,.7,0,0);add(9,.35,0,0);return}
  if(!o.quiet){
   const b=Math.sin(t*(1.35+.06*s));add(10,-.012*b,0,0);add(4,.022*b,0,0);add(5,-.012*b,0,0);add(0,0,0,.014*b);add(2,0,0,-.014*b); // oddech
   // ciężar z nogi na nogę: biodra w bok, stopy na miejscu, odciążone kolano ugięte, barki kontrują
   const c=Math.tanh(2.4*Math.sin(t*(.21+.012*s)+s*2))*q*(1-sit),L=c*.045;shift[0]=c*.18;add(6,0,0,-L);add(8,0,0,-L);add(11,0,0,L);add(12,0,0,L);add(10,0,0,-.035*c);add(4,0,0,.05*c);add(5,0,0,-.02*c);
   const rl=.16*Math.max(0,c),ll=.16*Math.max(0,-c);add(8,-rl,0,0);add(9,2*rl,0,0);add(12,-rl,0,0);add(6,-ll,0,0);add(7,2*ll,0,0);add(11,-ll,0,0);
   const g=(o.gaze||0),idle=Math.abs(g)>.05?0:.34*q*Math.sin(t*.37+s)*Math.max(0,Math.sin(t*.19+s*3));add(5,-.05*Math.abs(g),g*.62+idle,0);add(4,0,g*.24+idle*.25,0)
  }
  if(o.rx)hurt(inst,o,dt);
  else if(o.stun>0){const k=Math.min(1,o.stun*5);add(4,-.3*k,.25*k,0);add(5,.3*k,0,.1*k);add(0,-.7*k,0,.7*k);add(2,-.5*k,0,-.75*k);shift[1]+=squat(.28*k);inst.wound=false;inst.hitT=9}
  // walka (motion/foe-mind.js): skradanie, zasłona przedramionami, markowany zamach
  if(o.low>0||inst.lo>.01){const k=inst.lo=(inst.lo||0)+((o.low||0)-(inst.lo||0))*(1-Math.exp(-8*dt));shift[1]+=squat(.5*k);add(10,.22*k,0,0);add(4,.16*k,0,0);add(5,-.34*k,0,0);add(0,-.35*k,0,0);add(2,-.35*k,0,0);add(1,-.7*k,0,0);add(3,-.7*k,0,0)}
  if(o.block>0||inst.bl>.01){const k=inst.bl=(inst.bl||0)+((o.block||0)-(inst.bl||0))*(1-Math.exp(-16*dt));add(0,-1.25*k,.35*k,0);add(2,-1.25*k,-.35*k,0);add(1,-1.45*k,0,0);add(3,-1.45*k,0,0);add(4,.14*k,0,0);add(5,.2*k,0,0);shift[1]+=squat(.26*k)}
  if((o.thr>0||inst.th>.01)&&!(o.warn>0)){const k=inst.th=(inst.th||0)+((o.thr||0)-(inst.th||0))*(1-Math.exp(-12*dt));strike(inst.n==='mob_brute',.42*k,0,0)}
  // atak: zamach (0,74 s zapowiedzi z habitat.js), cios dokładnie w chwili obrażeń, dobieg i powrót; brutal – oburącz z góry, zbir – pazurami z prawej
  if(o.warn>0){inst.wound=true;inst.hitT=9;const u=1-o.warn/(o.wind||.74);strike(inst.n==='mob_brute',ss(0,.5,u)*(1-ss(.84,1,u)),ss(.84,1,u),ss(.3,.8,u)*Math.sin(t*46)*.02)}
  else if(inst.wound){inst.wound=false;inst.hitT=o.cool>1.6?0:9}
  if(inst.hitT<.8){strike(inst.n==='mob_brute',0,1-ss(.16,.8,inst.hitT),0);inst.hitT+=dt}
 }
 // reakcja na trafienie (dane: motion/deaths.js): szybkie szarpnięcie w kierunku ciosu, głowa zostaje za tułowiem, potem powrót z lekkim przeregulowaniem
 function hurt(inst,o,dt){
  const r=o.rx;let h=dt;r.lead??=LEAD;const g0=Math.min(r.lead,h);r.lead-=g0;if(r.hold>0){const u=Math.min(r.hold,h-g0);r.hold-=u;h-=u}r.t+=h;inst.wound=false;inst.hitT=9;
  const D=r.dur,t=r.t;if(t>=D){o.rx=null;return}
  const a=r.amp*ss(-.02,.05,t)*(1-ss(.3*D,.82*D,t))-r.amp*.1*ss(.7*D,.85*D,t)*(1-ss(.85*D,D,t)),lag=r.amp*ss(.02,.11,t)*(1-ss(.35*D,.95*D,t)),f=r.fx,s=r.sx,w=r.twist;
  if(r.kind===4){ // powalenie: na plecy albo na twarz (obrót całej postaci w drive), ręce szukają podparcia przy wstawaniu
   const k=ss(.05,.3,t),g=ss(.62*D,.95*D,t),q=k*(1-g);add(0,-.9*q,0,.9*q);add(2,-.9*q,0,-.9*q);add(1,-.5*q,0,0);add(3,-.7*q,0,0);add(6,-.5*q,0,.1*q);add(7,.9*q,0,0);add(8,-.2*q,0,-.1*q);add(9,.5*q,0,0);add(5,-.35*q*Math.sign(f||1)+.4*k*g*(1-g)*4,0,0);
   if(g>0){shift[1]+=squat(.75*4*g*(1-g));add(10,.5*4*g*(1-g),0,0)}return}
  add(10,(.34*f+(r.up<0?.3:-.16*r.up))*a,.42*w*a,-.24*s*a);add(4,(.3*f+(r.up<0?.26:-.2*r.up))*a,.3*w*a,-.2*s*a);
  add(5,(-.5*f)*a+.55*f*lag-(r.up>0?.5*a:0)+(r.up<0?.35*a:0),-.35*w*a+.3*w*lag,.3*s*a);
  if(r.kind===0){const b=w>0?0:2;add(b,.55*a,0,(b?-1:1)*.75*a);add(b+1,-.9*a,0,0);add(2-b,-.35*a,0,0)}
  else if(r.kind===1){add(5,-.35*f*a,.45*r.side*a,.25*r.side*a);add(0,-.4*a,0,.5*a);add(2,-.5*a,0,-.45*a);add(3,-.8*a,0,0)}
  else if(r.kind===2){add(10,.32*a,0,0);add(0,-.75*a,.4*a,0);add(1,-1.2*a,0,0);add(2,-.75*a,-.4*a,0);add(3,-1.2*a,0,0);shift[1]+=squat(.3*Math.max(0,a))}
  else{ // utrata równowagi: krok podparcia w kierunku pchnięcia, ramiona łapią balans
   const q=ss(.06,.3,t)*(1-ss(.62*D,D,t)),i=r.side>0?6:8,j=14-i;add(i,-.75*f*q,0,-.35*s*q);add(i+1,.55*q,0,0);add(j,.35*f*q,0,.12*s*q);add(j+1,.35*q,0,0);add(0,-.3*q,0,1.15*q);add(2,-.3*q,0,-1.15*q);add(1,-.5*q,0,0);add(3,-.5*q,0,0);shift[1]+=squat(.34*q)}
  shift[0]+=.5*s*lag;shift[2]+=.55*f*lag}
 function strike(brute,a,b,j){
  if(brute){add(0,-2.75*a-.95*b,0,.25*a);add(2,-2.75*a-.95*b,0,-.25*a);add(1,-.7*a-.25*b,0,0);add(3,-.7*a-.25*b,0,0);add(10,-.2*a+.42*b+j,0,0);add(4,-.2*a+.4*b,0,0);add(5,.25*a-.45*b,0,0);shift[1]+=squat(.3*a+.62*b);shift[2]+=-.7*a+1.5*b}
  else{add(2,-2.1*a-.75*b,0,-.75*a+.45*b);add(3,-1.25*a-.2*b,0,0);add(0,-.75*a+.5*b,0,.25*a+.35*b);add(1,-1.1*a,0,0);add(10,-.06*a+.3*b+j,-.42*a+.5*b,0);add(4,.24*b,-.34*a+.36*b,0);add(5,-.3*b,.6*a-.6*b,0);
   shift[1]+=squat(.42*a);add(6,-.8*b,0,0);add(7,.72*b,0,0);add(11,.08*b,0,0);add(8,.42*b,0,0);add(9,.3*b,0,0);add(12,-.28*b,0,0);shift[1]+=.62*b;shift[2]+=-.6*a+2.1*b} // wypad: lewa noga z przodu, prawa odpycha
 }
 function animal(inst,o,act){
  const t=inst.t,s=inst.seed,q=1-inst.m;shift[0]=shift[1]=shift[2]=0;
  if(act==='down'){for(const i of [3,6,9,12])add(i,-.2+.1*(i%4),0,0);for(const i of [4,7,10,13])add(i,.35,0,0);add(0,.3,0,0);return}
  const g=o.gaze||0,up=Math.min(1,Math.abs(g)*2)*(act==='graze'?0:1);add(0,-.16*up,g*.45,0);add(1,-.08*up,g*.42,0);add(2,.2*up,g*.3,0);
  const fl=Math.max(0,Math.sin(t*.5+s*2))**6;add(15,-.25*inst.m,.55*fl*Math.sin(t*11),0);add(16,0,.5*fl*Math.sin(t*11-.8),0) // machnięcia ogonem seriami
 }
 function gesture(inst,o,act,sc,dt){
  const w=inst.gw=(inst.gw||0)+((act&&act!=='down'&&act!=='look'?1:0)-(inst.gw||0))*(1-Math.exp(-(inst.act.idle?3.2:8)*dt));
  if(act&&act!=='down'&&act!=='look')inst.gact=act;const beast=!!inst.act.idle,near=!o.far||act==='down'||o.warn>0;if(w<.01&&!inst.gon&&!near)return;inst.gon=w>=.01||near;
  const names=beast?BEAST:BONES;
  if(!inst.bones){inst.bones=names.map(n=>inst.obj.getObjectByName(n)||null);inst.pose0=names.map(()=>new T.Quaternion());inst.pose1=names.map(()=>new T.Quaternion(9,9,9,9))}
  // mikser three.js nie zapisuje kości, gdy klip stoi (wartość bez zmian): wtedy najpierw wraca poza bez gestu, inaczej gest by się kumulował
  for(let i=0;i<names.length;i++){const b=inst.bones[i];if(b&&b.quaternion.equals(inst.pose1[i]))b.quaternion.copy(inst.pose0[i])}
  const cur=inst.gv??=new Float32Array(40),g=gt.fill(0),t=inst.t;
  // kąty [x,z] na kość; ramiona wiszą wzdłuż -y, więc -x podnosi je do przodu
  if(beast){
   if(inst.gact==='graze'){const st=Math.sin(t*.55+inst.seed)>.72?.22:0;g[0]=1.32-st*1.6+.04*Math.sin(t*1.3);g[2]=.62;g[4]=-.62+.09*Math.sin(t*6.5)}
   else if(inst.gact==='rest'){g[0]=-.12+.05*Math.sin(t*.4);g[2]=.1;g[4]=.12;for(const i of [3,6]){g[2*i]=-1.05;g[2*i+2]=2.45;g[2*i+4]=.5}for(const i of [9,12]){g[2*i]=-1.0;g[2*i+2]=1.9;g[2*i+4]=-2.0}}}
  else switch(inst.gact){
   case 'carry':g[0]=g[4]=-.62;g[2]=g[6]=-1.02;g[8]=-.06;break;
   case 'talk':g[4]=-.42+.24*Math.sin(t*2.3);g[6]=-1.12+.34*Math.sin(t*3.1+1);g[5]=-.16;g[0]=-.16+.1*Math.sin(t*1.7);g[2]=-.58+.2*Math.sin(t*2.7);g[10]=.05*Math.sin(t*2.2);break;
   case 'listen':g[0]=g[4]=-.3;g[2]=g[6]=-.95;g[3]=.34;g[7]=-.34;g[10]=.07*Math.max(0,Math.sin(t*1.9));break;
   case 'work':g[4]=-1.05+.75*Math.sin(t*5.2);g[6]=-.75+.3*Math.sin(t*5.2+.6);g[0]=-.6;g[2]=-.7;g[8]=.26+.06*Math.sin(t*5.2);break;
   case 'wave':g[4]=-2.55;g[5]=-.2+.3*Math.sin(t*7);g[6]=-.25;g[7]=.4*Math.sin(t*7);break;
   case 'panic':g[0]=-2.4+.35*Math.sin(t*9);g[4]=-2.4+.35*Math.sin(t*9+2);g[2]=g[6]=-.6;g[8]=.16;break;
   case 'guard':g[4]=-.75;g[6]=-1.25;g[0]=-.2;g[8]=.05;break;
   case 'sit':case 'sittalk':g[12]=g[16]=-1.45;g[14]=g[18]=1.35;g[13]=.12;g[17]=-.12;g[8]=.1;g[0]=g[4]=-.55;g[2]=g[6]=-.7;if(inst.gact==='sittalk'){g[4]=-.7+.25*Math.sin(t*2.4);g[6]=-1.1+.35*Math.sin(t*3.2)}break
  }
  const k=1-Math.exp(-10*dt);for(let i=0;i<2*names.length;i++)cur[i]+=(g[i]-cur[i])*k;
  const sit=/^(sit|rest)/.test(inst.gact)?1:0;inst.sit=(inst.sit||0)+(sit-(inst.sit||0))*k;
  E.fill(0);if(near){if(beast)animal(inst,o,act);else human(inst,o,act,dt)}
  // obrót kości o R w układzie postaci: local' = P^-1 R P local (P = złożenie rodziców do korzenia postaci)
  for(let i=0;i<names.length;i++){
   const b=inst.bones[i];if(!b)continue;inst.pose0[i].copy(b.quaternion);const x=cur[2*i]*w+E[3*i],y=E[3*i+1],z=cur[2*i+1]*w+E[3*i+2];if(Math.abs(x)+Math.abs(y)+Math.abs(z)<.0005){inst.pose1[i].copy(b.quaternion);continue}
   gp.identity();for(let p=b.parent;p&&p!==inst.obj;p=p.parent)gp.premultiply(p.quaternion);
   gq.copy(gp).invert().multiply(qe.setFromEuler(ge.set(x,y,z))).multiply(gp);b.quaternion.premultiply(gq).normalize();inst.pose1[i].copy(b.quaternion)
  }
  const P=inst.obj.position;if(inst.sit>.01)P.y-=(beast?LIE:1.72)*sc*inst.sit*w;
  if(near&&act!=='down'){const sy=Math.sin(inst.yaw),cy=Math.cos(inst.yaw);P.x+=sc*(shift[0]*cy+shift[2]*sy);P.z+=sc*(shift[2]*cy-shift[0]*sy);P.y-=sc*shift[1]}
 }
 const LIE=1.75;
 // reakcja na trafienie {kind,fx,sx,amp,dur,hold}; false = ten model nie ma własnych reakcji
 const react=(inst,rx)=>!!(inst?.own&&inst.eng.react(inst,rx));
 // odłamane płyty pancerza żyją dłużej niż ich właściciel; off = strefa znika
 const debris=off=>{for(const k in beasts)beasts[k]?.trooper?.debris(off)};
 const plates=()=>Object.values(beasts).flatMap(b=>Object.values(b?.trooper?.pool||{}));
 return {/* ciała odłożone do pul (poza sceną) i liczba wszystkich zrobionych: test wycieków */get spare(){return [...Object.values(pool).flat().map(i=>i.obj),...Object.values(flyers).flatMap(f=>f?.spare||[]),...plates().flatMap(x=>x.free.map(p=>p.g))]},get bodies(){return Object.values(made).reduce((a,x)=>a+x,0)+Object.values(flyers).reduce((a,f)=>a+(f?.made||0),0)+plates().reduce((a,x)=>a+x.made,0)},take,give,drive,react,debris,key,flyers,flock,get serpent(){return waz},alt,lib,trees,beasts,get beast(){return beasts.predator_nemea},get ready(){return pending===0},get stocked(){return pending===0&&!todo.length},get loaded(){return Object.keys(lib).filter(n=>lib[n]).length}}
}
