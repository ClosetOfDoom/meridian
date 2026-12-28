import {shell} from './solid.js';
import * as T from 'three';
import {relief} from './relief.js';
const V=(...a)=>new T.Vector3(...a),tau=Math.PI*2,sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
let glowMap;
function glow(){if(glowMap)return glowMap;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
 for(const [t,a] of [[0,1],[.2,.8],[.5,.2],[1,0]])g.addColorStop(t,'rgba(255,255,255,'+a+')');x.fillStyle=g;x.fillRect(0,0,64,64);return glowMap=new T.CanvasTexture(c)}
const spr=(color,size)=>{const s=new T.Sprite(new T.SpriteMaterial({map:glow(),color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));s.scale.setScalar(size);return s};
/* len = długość największego wymiaru w jednostkach świata; fix = obrót [x,y,z] by nos wskazywał +Z */
const SPEC={
 station_ring:{len:1800,fix:null},station_spire:{len:2300,fix:null},fighter:{len:120,fix:[0,Math.PI/2,0],ship:1},freighter:{len:560,fix:[0,Math.PI/2,0],ship:1},
 mothership:{len:3600,fix:[0,-Math.PI/2,0],ship:1},satellite:{len:110,fix:null},miner:{len:230,fix:[0,-Math.PI/2,0],ship:1},warpgate:{len:2100,fix:null}};
// FORGE3: modele z tools/assets/forge_{freighter,satellite,miner}.py (te same osie i proporcje najdłuższego wymiaru); glow = mnożnik poświaty silnika,
// żeby nie zakrywała rufy. Brak pliku = model z assets/cosmos.
const FORGE={freighter:{glow:.5},satellite:{glow:1},miner:{glow:.6}};
export function cosmos(G,F,opt={}){
 const FIX=opt.fix||{},root=new T.Group();root.name='Cosmos';G.scene.add(root);
 const protos={},ents=[],H=G.H,rnd=(a,b)=>a+Math.random()*(b-a);
 const P=F.planets,sun=G.sunDir||V(.8,.35,-.5).normalize();
 const q=new T.Quaternion(),qa=new T.Quaternion(),e=new T.Euler(),v1=V(),v2=V(),v3=V(),mx=new T.Matrix4();
 function prep(name,gltf){
  const s=gltf.scene,box=new T.Box3().setFromObject(s),sz=box.getSize(V()),ctr=box.getCenter(V());
  const f=FIX[name]||SPEC[name].fix;const g=new T.Group();s.position.sub(ctr);g.add(s);
  if(f)g.rotation.set(f[0],f[1],f[2]);
  const w=new T.Group();w.add(g);
  const b2=new T.Box3().setFromObject(w),s2=b2.getSize(V());const k=SPEC[name].len/Math.max(s2.x,s2.y,s2.z);w.scale.setScalar(k);
  const out=new T.Group();out.add(w);out.userData.size=s2.clone().multiplyScalar(k);
  s.traverse(o=>{if(o.isMesh){o.frustumCulled=false;if(o.material){o.material.metalness=Math.min(o.material.metalness??0,.35);o.material.roughness=Math.max(o.material.roughness??.8,.55);if(o.material.map)o.material.map.anisotropy=4;relief(o.material,{amp:.003})}}});
  return out}
 const make=n=>{const m=protos[n].clone(true);m.userData.size=protos[n].userData.size;return m};
 /* — ruch — */
 function orbitPath(c,r,rate,ph,plane,sy=.12){return t=>{const a=ph+t*rate;return v3.set(Math.cos(a)*r,Math.sin(a*2)*r*sy,Math.sin(a)*r).applyQuaternion(plane).add(c)}}
 function steer(en,dt,pos,bank=1){
  const m=en.m;v1.copy(pos).sub(m.position);const sp=v1.length()/Math.max(dt,1e-3);
  if(sp>.01){mx.lookAt(V(),v1.normalize().negate(),V(0,1,0));q.setFromRotationMatrix(mx);
   const w=bank?1-Math.exp(-3.2*dt):1-Math.exp(-1.2*dt);m.quaternion.slerp(q,w)}
  m.position.copy(pos)}
 /* — światła i silniki — */
 function rig(en,o={}){
  const sz=en.m.userData.size,L=sz.z||sz.length(),lights=[];
  if(o.engine){const n=o.engine,col=o.eCol||0x7fd8ff;en.eng=[];for(let i=0;i<n;i++){const s=spr(col,L*(o.eSize||.5)*(en.m.userData.glow||1));s.position.set((i-(n-1)/2)*sz.x*(o.eSpread||.28),0,-L*.5);en.m.add(s);en.eng.push(s)}}
  if(o.nav){for(const [x,c] of [[-1,0xff3a3a],[1,0x3aff6a]]){const s=spr(c,L*.1);s.position.set(x*sz.x*.5,0,-L*.1);s.userData.ph=Math.random()*6;lights.push(s);en.m.add(s)}}
  if(o.beacon){const s=spr(0xff7a30,L*.07);s.position.set(0,sz.y*.5,0);s.userData.ph=Math.random()*6;lights.push(s);en.m.add(s)}
  en.lights=lights}
 const KIND_TYPE={lane:'freighter',fight:'fighter',miner:'miner',mother:'mother'};
 function link(en){
  if(en.reg||!F.armada)return;const type=KIND_TYPE[en.kind];if(!type)return;
  const sz=en.m.userData.size,r=Math.max(sz.x,sz.z,sz.y)*.42;
  en.reg=F.armada.register(en.m,undefined,{type,rad:r,root:true,home:false,respawn:type==='mother'?240:type==='freighter'?120:70,extra:{cos:en}})}
 function add(en){root.add(en.m);ents.push(en);link(en);return en}
 /* — ślady silników: jeden Points dla wszystkich statków — */
 const TR=14,trailShips=[];let trail,tpos,tcol,tacc=0;
 function initTrail(){
  const n=trailShips.length*TR;if(!n)return;tpos=new Float32Array(n*3);tcol=new Float32Array(n*3);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(tpos,3));g.setAttribute('color',new T.BufferAttribute(tcol,3));
  trail=new T.Points(g,new T.PointsMaterial({map:glow(),size:34,sizeAttenuation:true,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));trail.frustumCulled=false;root.add(trail);
  trailShips.forEach((s,i)=>{for(let k=0;k<TR;k++){const o=(i*TR+k)*3;const p=s.m.position;tpos[o]=p.x;tpos[o+1]=p.y;tpos[o+2]=p.z}})}
 function trailStep(dt){
  if(!trail)return;tacc+=dt;const step=tacc>.06;if(step)tacc=0;
  trailShips.forEach((s,i)=>{const base=i*TR*3;
   if(step){for(let k=TR-1;k>0;k--){const a=base+k*3,b=a-3;tpos[a]=tpos[b];tpos[a+1]=tpos[b+1];tpos[a+2]=tpos[b+2]}
    v1.set(0,0,-s.m.userData.size.z*.5).applyQuaternion(s.m.quaternion).add(s.m.position);tpos[base]=v1.x;tpos[base+1]=v1.y;tpos[base+2]=v1.z}
   for(let k=0;k<TR;k++){const f=Math.pow(1-k/TR,2)*(s.tc?1:.7),c=s.tc||[.35,.7,1];const o=base+k*3;tcol[o]=c[0]*f;tcol[o+1]=c[1]*f;tcol[o+2]=c[2]*f}});
  trail.geometry.attributes.position.needsUpdate=trail.geometry.attributes.color.needsUpdate=true}
 /* — budowa świata — */
 function populate(){
  const Z=P[0],L=P[1],D=P[2],plane=n=>new T.Quaternion().setFromEuler(new T.Euler(.2*n,n,-.15*n));
  /* stacje */
  const stRing=add({m:make('station_ring'),kind:'st',spin:.02,pos:Z.ctr.clone().add(V(Z.R*2.1,Z.R*.55,Z.R*.9)),tilt:V(.3,0,.2)});
  const stSpire=add({m:make('station_spire'),kind:'st',spin:.015,pos:L.ctr.clone().add(V(-L.R*1.9,L.R*.8,L.R*1.1)),tilt:V(0,0,.12)});
  const stDesert=add({m:make('station_ring'),kind:'st',spin:-.017,pos:D.ctr.clone().add(V(D.R*1.7,-D.R*.2,D.R*1.6)),tilt:V(.9,0,.1),scale:.8});
  for(const s of [stRing,stSpire,stDesert]){s.m.position.copy(s.pos);s.m.rotation.set(s.tilt.x,0,s.tilt.z);if(s.scale)s.m.scale.setScalar(s.scale);rig(s,{beacon:1})}
  const stations=[stRing,stSpire,stDesert];
  /* brama */
  const gate=add({m:make('warpgate'),kind:'st',spin:0,pos:V(5200,900,-5200),tilt:V(0,.9,0)});gate.m.position.copy(gate.pos);gate.m.rotation.set(0,.9,0);
  const gl=spr(0x6fd6ff,SPEC.warpgate.len*.8);gate.m.add(gl);gate.core=gl;
  /* kolizje i zniszczalnosc rzeczywistych konstrukcji (F.solids): kadlub z probkowanej geometrii GLB, otwor bramy i obreczy pozostaje wolny */
  if(F.solids){const reg=(en,name,hp,div)=>{try{en.solid=F.solids.register(en.m,{name,hp,respawn:45,parts:shell(en.m,div)})}catch(err){console.warn('solid',name,err.message)}};
   reg(stRing,'Stacja pierscieniowa',12,40);reg(stSpire,'Stacja iglicowa',12,40);reg(stDesert,'Stacja pustynna',12,40);reg(gate,'Brama',8,36)}
  /* satelity */
  for(let i=0;i<10;i++){const p=P[i%3];const en=add({m:make('satellite'),kind:'sat',path:orbitPath(p.ctr,p.R*rnd(1.25,1.6),rnd(.02,.045)*(i%2?1:-1),rnd(0,tau),plane(i+1),.3),spin:rnd(.2,.5)});rig(en,{beacon:1});en.m.userData.size.z=en.m.userData.size.z}
  /* frachtowce — wahadłowe trasy między stacjami i bramą */
  const lanes=[[stRing,stSpire],[stSpire,stDesert],[stDesert,gate],[gate,stRing],[stRing,stDesert]];
  lanes.forEach(([a,b],i)=>{const en=add({m:make('freighter'),kind:'lane',a,b,u:rnd(0,1),v:1/rnd(90,140),dir:i%2?1:-1});en.tc=[1,.55,.2];rig(en,{engine:2,eCol:0xffa050,eSize:.35,nav:1});trailShips.push(en)});
  /* myśliwce — klucze po 3 */
  [[stRing,0],[stSpire,2],[stDesert,4],[gate,5]].forEach(([st,k])=>{
   const lead={c:st.pos,r:st.m.userData.size.x*rnd(1.1,1.5),rate:rnd(.12,.2)*(k%2?1:-1),ph:rnd(0,tau),pl:plane(k+1),st};
   for(let j=0;j<3;j++){const en=add({m:make('fighter'),kind:'fight',lead,j,off:V(j?(j%2?1:-1)*90:0,0,j?-110*Math.ceil(j/1):0)});rig(en,{engine:2,eCol:0x7fe8ff,eSize:.55,nav:1});trailShips.push(en)}});
  /* górnicy przy skałach */
  for(let i=0;i<4;i++)add({m:make('miner'),kind:'miner',rock:null,t0:rnd(0,9),ph:rnd(0,tau)});
  ents.filter(x=>x.kind==='miner').forEach(en=>{rig(en,{engine:1,eCol:0xffb060,eSize:.45,nav:1});trailShips.push(en)});
  /* statek matka — wielkie koło wokół słońca */
  const mo=add({m:make('mothership'),kind:'mother',path:orbitPath(V(0,1500,-4500),19000,.0035,rnd(0,tau),plane(3),.05)});mo.tc=[.8,.55,1];rig(mo,{engine:3,eCol:0xb090ff,eSize:.18,eSpread:.2});trailShips.push(mo);
  initTrail()}
 /* — aktualizacja — */
 let t=0,burstT=0;
 /* trasa górnika omija czarne dziury: wciąganie od 3,3 Rs, znoszenie od 7 Rs (ships.js); bez tego statek odradzał się w miejscu śmierci i ginął od nowa bez końca */
 const AWAY=7.2,nearHole=(p,k)=>(F.bhs||[]).find(h=>h.ctr.distanceTo(p)<h.Rs*k);
 function clearHole(p){const h=nearHole(p,AWAY);if(!h)return;v3.copy(p).sub(h.ctr);if(v3.lengthSq()<1)v3.set(1,0,0);v3.setLength(h.Rs*AWAY);p.copy(h.ctr).add(v3)}
 /* odrodzenie górnika: pole skał dryfuje, gdy statku nie ma, więc zapamiętany punkt bywa w środku skały i nowy statek zaczynał od zderzenia */
 function clearRock(p,r){for(let k=0;k<3;k++){let hit=false;for(const o of G.A||[]){if(!o?.alive||!o.p)continue;const lim=o.s+r+40;if(p.distanceToSquared(o.p)>=lim*lim)continue;hit=true;v3.copy(p).sub(o.p);if(v3.lengthSq()<1)v3.set(0,1,0);p.copy(o.p).add(v3.setLength(lim+5))}
   for(const o of ents){if(o.kind!=='miner'||!o.pos||o.pos===p||p.distanceToSquared(o.pos)>=9*r*r)continue;hit=true;v3.copy(p).sub(o.pos);if(v3.lengthSq()<1)v3.set(0,1,0);p.copy(o.pos).add(v3.setLength(3*r+5))}if(!hit)return}}
 const taken=(o,en)=>ents.some(x=>x!==en&&x.kind==='miner'&&x.rock===o); // dwóch górników przy jednej skale zderzało się ze sobą na orbicie
 function pickRock(en){const A=G.A||[];const live=[];for(let k=0;k<A.length;k++){const o=A[k];if(o&&o.alive&&o.s>30&&o.p&&!nearHole(o.p,AWAY+1))live.push(o)}
  if(!live.length){en.rock=null;return}
  let best=null,bd=1e18;for(let k=0;k<4;k++){const o=live[(Math.random()*live.length)|0];if(o===en.rock||taken(o,en))continue;const d=o.p.distanceToSquared(en.pos||o.p);if(d<bd){bd=d;best=o}}en.rock=best}
 /* górnik: leci do asteroidy (bez teleportu), obiega ją i wydobywa wiązką, potem wybiera następną */
 function minerStep(en,dt,far){
  if(!en.pos){const g0=en.m.position.lengthSq()>1?en.m.position:V(rnd(-1500,1500),rnd(-100,100),rnd(-1500,1500));en.pos=g0.clone();en.mode='pick';en.t0=0}
  const rg=en.reg;if(rg&&!rg.onRespawn)rg.onRespawn=()=>{clearRock(en.pos,F.fleet?.rad(rg)||100);clearHole(en.pos);en.mode='pick';for(const p of [rg.m.position,rg.pp,rg.fp])p.copy(en.pos)};
  if(en.reg&&(en.reg.ai.s==='flee'||en.reg.free)){en.mining=false;return}
  const A=G.A;
  if(!en.rock||!en.rock.alive||en.mode==='pick'){pickRock(en);en.mode=en.rock?'travel':'pick';en.t0=0;if(!en.rock)return}
  const o=en.rock,r=o.s*1.5+90;
  if(en.mode==='travel'){
   v1.copy(o.p).sub(en.pos);const d=v1.length();const sp=Math.min(420,60+d*.5);
   if(d<r*1.25){en.mode='mine';en.t0=rnd(20,45)}else{v1.multiplyScalar(sp*dt/d);en.pos.add(v1);const h=nearHole(en.pos,AWAY);
    /* ruch prosto w dziurę: krok w bok, reszta to ześlizg po kuli AWAY */
    if(h){v2.copy(en.pos).sub(h.ctr).cross(v3.set(0,1,0));if(v2.lengthSq()<1)v2.set(1,0,0);en.pos.addScaledVector(v2.normalize(),sp*dt*.5);clearHole(en.pos)}}
   en.mining=false;return}
  /* wydobycie: orbita wokół skały */
  en.t0-=dt;en.ph+=dt*.25;const a=en.ph;v2.set(Math.cos(a)*r,o.s*.4,Math.sin(a)*r).add(o.p);en.pos.lerp(v2,Math.min(1,dt*2));
  en.mining=!far;en.mined=(en.mined||0)+dt;
  if(en.t0<=0)en.mode='pick'}
 function mineFx(en,dt){
  if(!en.beam){const g=new T.BufferGeometry().setFromPoints([V(),V(0,0,1)]);en.beam=new T.Line(g,new T.LineBasicMaterial({color:0xffb050,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false}));en.beam.frustumCulled=false;root.add(en.beam)}
  en.beam.visible=!!en.mining&&!!en.rock&&en.m.visible;if(!en.beam.visible)return;
  const p=en.beam.geometry.attributes.position;p.setXYZ(0,en.m.position.x,en.m.position.y,en.m.position.z);v1.copy(en.rock.p).addScaledVector(v2.copy(en.m.position).sub(en.rock.p).normalize(),en.rock.s);p.setXYZ(1,v1.x,v1.y,v1.z);p.needsUpdate=true;
  en.beam.material.opacity=.55+.3*Math.sin(t*40);
  burstT-=dt;if(burstT<0&&G.burst&&en.m.position.distanceTo(H.pos)<5000){burstT=rnd(.3,.8);G.burst(v1.clone(),5,60,.5,4,0xffb050)}}
 /* myśliwce wypuszczane z okrętu-matki: tymczasowe, nominalna pozycja = pozycja matki */
 function spawn(kind,mother){
  if(!protos._ready||!F.armada)return null;
  const m=make('fighter');m.position.copy(mother.m.position);root.add(m);m.quaternion.copy(mother.m.quaternion);
  const en={m,kind:'eph',spin:0};rig(en,{engine:2,eCol:0x7fe8ff,eSize:.55,nav:1});
  const sz=m.userData.size;
  const reg=F.armada.register(m,undefined,{type:'fighter',rad:Math.max(sz.x,sz.z)*.42,root:true,home:false,respawn:1e9,extra:{cos:en,born:G.S.t,eph:true,mother,faction:mother.faction}});
  /* matka unieruchomiona lub ginie: nominalna zostaje tam, gdzie była (wcześniej skok do miejsca startu reg.fp); ships.js zwalnia wtedy myśliwiec */
  reg.ctl=()=>{if(mother.free||mother.dead>0||mother.dying>0){reg.m.position.copy(reg.nom)}else reg.m.position.copy(mother.m.position)};
  en.reg=reg;ents.push(en);
  const a=rnd(0,tau);reg.ov.set(Math.cos(a)*520,rnd(-120,120),Math.sin(a)*520);reg.ai.s='idle';
  return reg}
 const ENGAGED=new Set(['dodge','counter','chase','flee']);
 function drop(reg){const en=reg.cos;if(!en)return;const i=ents.indexOf(en);if(i>=0)ents.splice(i,1);root.remove(en.m);
  // światła silników i nawigacyjne z rig() mają własne materiały (model jest klonem, geometria wspólna)
  if(en.kind==='eph')for(const s of [...(en.eng||[]),...(en.lights||[])])s.material?.dispose()}
 function update(dt){
  if(!protos._ready)return;dt=Math.min(dt,.05);t+=dt;
  const hp=H.pos;
  for(const en of ents){
   if(!en.reg)link(en);
   const m=en.m,d0=m.position.distanceTo(hp),rg=en.reg;
   if(rg&&rg.dead>0){m.visible=false;if(en.beam)en.beam.visible=false;continue}
   if(en.solid&&en.solid.dead>0){m.visible=false;continue}
   if(en.kind==='eph'){m.visible=true;if(en.lights)for(const s of en.lights){s.material.opacity=Math.sin(t*3+s.userData.ph)>.55?1:.25}continue}
   /* autonomia: frachtowce płyną też gdy gracza nie ma w pobliżu */
   if(en.kind==='lane'&&d0>=80000){en.u+=en.v*dt*en.dir;if(en.u>1){en.u=1;en.dir=-1}if(en.u<0){en.u=0;en.dir=1}}
   if(en.kind==='miner'&&d0>=80000)minerStep(en,dt,true);
   m.visible=d0<80000;if(!m.visible){if(en.beam)en.beam.visible=false;continue}
   if(en.kind==='st'){m.rotateOnWorldAxis?0:0;
    if(en.spin){m.rotateY(en.spin*dt)}
    if(en.core){en.core.material.opacity=.55+.25*Math.sin(t*1.7);en.core.scale.setScalar(SPEC.warpgate.len*(.7+.08*Math.sin(t*2.3)))}}
   else if(en.kind==='sat'){m.position.copy(en.path(t));m.rotation.y+=en.spin*dt;m.rotation.x+=en.spin*.3*dt}
   else if(en.kind==='lane'){en.u+=en.v*dt*en.dir;if(en.u>1){en.u=1;en.dir=-1}if(en.u<0){en.u=0;en.dir=1}
    const k=en.u*en.u*(3-2*en.u),a=en.a.pos,b=en.b.pos;{const sc=x=>Math.max(x.m.userData.size.x,x.m.userData.size.z)*.5*(x.m.scale.x||1)+420;v1.copy(b).sub(a).normalize();v2.copy(a).addScaledVector(v1,sc(en.a));v3.copy(b).addScaledVector(v1,-sc(en.b));v2.lerp(v3,k)}v2.y+=Math.sin(k*Math.PI)*320;
    steer(en,dt,v2);if(en.dir<0)0}
   else if(en.kind==='mother'){steer(en,dt,en.path(t),0)}
   else if(en.kind==='fight'){
    /* eskorta frachtowca: punkt nominalny formacji krąży z prędkością ~r*rate (setki u/s, rośnie ze skalą układu) i zjadałby
       większość prędkości dolotu (620-700 u/s). Na czas zadania 'guard' oraz walki (unik/kontratak/pościg/ucieczka) zamrażamy punkt nominalny, a przy końcu zadania
       przeliczamy offset tak, by pozycja była ciągła (bez teleportu). */
    const tk=rg?.task,held=!!rg&&!rg.free&&!rg.bh&&(ENGAGED.has(rg.ai.s)||!!(tk&&tk.k==='guard'&&G.S.t<tk.until&&tk.tgt&&!(tk.tgt.dead>0)&&!(tk.tgt.dying>0)&&tk.tgt.m.visible));
    if(held){if(!en.hold)en.hold=rg.nom.clone();steer(en,dt,en.hold)}
    else{const l=en.lead,w=sm(4200,1500,hp.distanceTo(l.c)); /* eskorta bohatera */
    const cc=v3.copy(l.c).lerp(hp,w*.9);
    const rr=l.r*(1-.55*w),a=l.ph+t*l.rate*(1+w*.8);
    v2.set(Math.cos(a)*rr,Math.sin(a*2)*rr*.15,Math.sin(a)*rr).applyQuaternion(l.pl).add(cc);
    /* kierunek lotu lidera → offset formacji */
    const a2=a+.02*Math.sign(l.rate);v1.set(Math.cos(a2)*rr,Math.sin(a2*2)*rr*.15,Math.sin(a2)*rr).applyQuaternion(l.pl).add(cc).sub(v2).normalize();
    e.set(0,Math.atan2(v1.x,v1.z),0);q.setFromEuler(e);v2.add(v1.set(en.off.x,en.off.y,en.off.z).applyQuaternion(q));
    if(en.hold){if(rg)rg.off.copy(m.position).sub(v2);en.hold=null}
    steer(en,dt,v2)}}
   else if(en.kind==='miner'){minerStep(en,dt,false);if(en.pos)steer(en,dt,en.pos)}
   if(en.kind==='miner')mineFx(en,dt);
   if(en.lights)for(const s of en.lights){const on=Math.sin(t*3+s.userData.ph)>.55?1:.25;s.material.opacity=on}
   if(en.eng)for(const s of en.eng)s.scale.setScalar(m.userData.size.z*(m.userData.glow||1)*(.45+.05*Math.sin(t*30+s.id)))}
  trailStep(dt)}
 /* — ładowanie — */
 const names=Object.keys(SPEC);let left=names.length;
 for(const n of names){const load=(forge,fail)=>G.gl.load(forge?'assets/forge/'+n+'/'+n+'.glb':'assets/cosmos/'+n+'.glb',g=>{protos[n]=prep(n,g);protos[n].userData.glow=forge?FORGE[n].glow:1;if(--left===0){protos._ready=1;populate()}},undefined,fail);
  const old=()=>load(false,err=>{console.warn('cosmos',n,err);protos[n]=new T.Group();protos[n].userData.size=V(1,1,1);if(--left===0){protos._ready=1;populate()}});
  if(FORGE[n])load(true,old);else old()}
 return {update,ents,root,protos,spawn,drop,make,rig,add}
}
