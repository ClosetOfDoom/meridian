import * as T from 'three';
const V=(...a)=>new T.Vector3(...a),tau=Math.PI*2,sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
let glowMap;
function glow(){if(glowMap)return glowMap;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
 for(const [t,a] of [[0,1],[.2,.8],[.5,.2],[1,0]])g.addColorStop(t,'rgba(255,255,255,'+a+')');x.fillStyle=g;x.fillRect(0,0,64,64);return glowMap=new T.CanvasTexture(c)}
const spr=(color,size)=>{const s=new T.Sprite(new T.SpriteMaterial({map:glow(),color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));s.scale.setScalar(size);return s};
/* len = długość największego wymiaru w jednostkach świata; fix = obrót [x,y,z] by nos wskazywał +Z */
const SPEC={
 station_ring:{len:1800,fix:null},station_spire:{len:2300,fix:null},fighter:{len:120,fix:[0,Math.PI/2,0],ship:1},freighter:{len:560,fix:[0,Math.PI/2,0],ship:1},
 mothership:{len:3600,fix:[0,-Math.PI/2,0],ship:1},satellite:{len:110,fix:null},miner:{len:230,fix:[0,-Math.PI/2,0],ship:1},warpgate:{len:2100,fix:null}};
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
  s.traverse(o=>{if(o.isMesh){o.frustumCulled=false;if(o.material){o.material.metalness=Math.min(o.material.metalness??0,.35);o.material.roughness=Math.max(o.material.roughness??.8,.55);if(o.material.map)o.material.map.anisotropy=4}}});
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
  if(o.engine){const n=o.engine,col=o.eCol||0x7fd8ff;en.eng=[];for(let i=0;i<n;i++){const s=spr(col,L*(o.eSize||.5));s.position.set((i-(n-1)/2)*sz.x*(o.eSpread||.28),0,-L*.5);en.m.add(s);en.eng.push(s)}}
  if(o.nav){for(const [x,c] of [[-1,0xff3a3a],[1,0x3aff6a]]){const s=spr(c,L*.1);s.position.set(x*sz.x*.5,0,-L*.1);s.userData.ph=Math.random()*6;lights.push(s);en.m.add(s)}}
  if(o.beacon){const s=spr(0xff7a30,L*.07);s.position.set(0,sz.y*.5,0);s.userData.ph=Math.random()*6;lights.push(s);en.m.add(s)}
  en.lights=lights}
 function add(en){root.add(en.m);ents.push(en);return en}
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
 function pickRock(en){const A=G.A||[];for(let k=0;k<30;k++){const o=A[(Math.random()*A.length)|0];if(o&&o.alive&&o.s>30&&o.p&&o.p.distanceTo(H.pos)<30000){en.rock=o;return}}}
 function update(dt){
  if(!protos._ready)return;dt=Math.min(dt,.05);t+=dt;
  const hp=H.pos;
  for(const en of ents){
   const m=en.m,d0=m.position.distanceTo(hp);
   m.visible=d0<80000;if(!m.visible)continue;
   if(en.kind==='st'){m.rotateOnWorldAxis?0:0;
    if(en.spin){m.rotateY(en.spin*dt)}
    if(en.core){en.core.material.opacity=.55+.25*Math.sin(t*1.7);en.core.scale.setScalar(SPEC.warpgate.len*(.7+.08*Math.sin(t*2.3)))}}
   else if(en.kind==='sat'){m.position.copy(en.path(t));m.rotation.y+=en.spin*dt;m.rotation.x+=en.spin*.3*dt}
   else if(en.kind==='lane'){en.u+=en.v*dt*en.dir;if(en.u>1){en.u=1;en.dir=-1}if(en.u<0){en.u=0;en.dir=1}
    const k=en.u*en.u*(3-2*en.u),a=en.a.pos,b=en.b.pos;v2.copy(a).lerp(b,k);v2.y+=Math.sin(k*Math.PI)*320;
    steer(en,dt,v2);if(en.dir<0)0}
   else if(en.kind==='mother'){steer(en,dt,en.path(t),0)}
   else if(en.kind==='fight'){
    const l=en.lead,w=sm(4200,1500,hp.distanceTo(l.c)); /* eskorta bohatera */
    const cc=v3.copy(l.c).lerp(hp,w*.9);
    const rr=l.r*(1-.55*w),a=l.ph+t*l.rate*(1+w*.8);
    v2.set(Math.cos(a)*rr,Math.sin(a*2)*rr*.15,Math.sin(a)*rr).applyQuaternion(l.pl).add(cc);
    /* kierunek lotu lidera → offset formacji */
    const a2=a+.02*Math.sign(l.rate);v1.set(Math.cos(a2)*rr,Math.sin(a2*2)*rr*.15,Math.sin(a2)*rr).applyQuaternion(l.pl).add(cc).sub(v2).normalize();
    e.set(0,Math.atan2(v1.x,v1.z),0);q.setFromEuler(e);v2.add(v1.set(en.off.x,en.off.y,en.off.z).applyQuaternion(q));
    steer(en,dt,v2)}
   else if(en.kind==='miner'){
    if(!en.rock||!en.rock.alive||en.t0<=0){pickRock(en);en.t0=rnd(40,90)}en.t0-=dt;
    if(en.rock){const o=en.rock,r=o.s*1.5+90,a=en.ph+t*.25;v2.set(Math.cos(a)*r,o.s*.4,Math.sin(a)*r).add(o.p);steer(en,dt,v2)}
    if(en.rock&&d0<4000){burstT-=dt;if(burstT<0){burstT=rnd(.5,1.2);G.burst&&G.burst(en.rock.p.clone().addScaledVector(v1.copy(m.position).sub(en.rock.p).normalize(),en.rock.s),5,60,.5,4,0xffb050)}}}
   if(en.lights)for(const s of en.lights){const on=Math.sin(t*3+s.userData.ph)>.55?1:.25;s.material.opacity=on}
   if(en.eng)for(const s of en.eng)s.scale.setScalar(m.userData.size.z*(.45+.05*Math.sin(t*30+s.id)))}
  trailStep(dt)}
 /* — ładowanie — */
 const names=Object.keys(SPEC);let left=names.length;
 for(const n of names){G.gl.load('assets/cosmos/'+n+'.glb',g=>{protos[n]=prep(n,g);if(--left===0){protos._ready=1;populate()}},undefined,err=>{console.warn('cosmos',n,err);protos[n]=new T.Group();protos[n].userData.size=V(1,1,1);if(--left===0){protos._ready=1;populate()}})}
 return {update,ents,root,protos}
}
