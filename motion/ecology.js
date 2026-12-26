/* Ekosystem kosmiczny: konwoje między planetami (frachtowiec + transportowce + eskorta), piraci atakujący konwoje,
   nagroda za uratowanie konwoju. Działa bez udziału gracza. Odległe jednostki: uproszczona symulacja (pozycja z trasy, walka liczbowa),
   pełna fizyka i AI tylko w pobliżu gracza (to robi shipSystem dla widocznych jednostek w LOD_FULL). */
import * as T from 'three';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),rnd=(a,b)=>a+Math.random()*(b-a),clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function ecology(G,F,FS){
 const {H,S,scene}=G;
 const convoys=[],raids=[];let built=false,t=0;
 const stats={rescued:0,lost:0,raids:0,ticks:0};
 const q1=new T.Quaternion(),m4=new T.Matrix4(),UP=V(0,1,0),t1=V(),t2=V(),t3=V();
 const VIS=FS.LOD_SIM;
 // współczynnik wygładzania na klatkę 60 Hz przeliczony na dowolny krok (to samo zachowanie przy 30/60/120 Hz)
 const fk=(k,dt)=>1-Math.pow(1-k,Math.min(dt,.25)*60);
 function ready(){return F.cosmos?.protos?._ready&&F.shipSrc?.()&&F.armada&&F.planets?.length>=2}
 const planetsOK=()=>F.planets.filter(b=>!b.made&&b.R>500&&!(b.absT>0));
 function lookQ(out,dir){m4.lookAt(t3.set(0,0,0),t2.copy(dir).negate(),UP);return out.setFromRotationMatrix(m4)}
 /* ——— budowa ——— */
 function tint(m,c){m.traverse(o=>{if(o.isMesh&&o.material){o.material=o.material.clone();o.material.color.multiply(new T.Color(c));if(o.material.emissive)o.material.emissive.setRGB(.18,.02,.02)}})}
 function mk(name,cv,form,type,opt={}){
  let m;if(name==='skyjunk'){m=F.mkShip(190)}else{m=F.cosmos.make(name);scene.add(m)}
  m.visible=false;const sz=m.userData.size;
  let rad=name==='skyjunk'?190:Math.max(sz.x,sz.z)*.42;
  if(opt.pirate){tint(m,0xff5a4a);rad*=1}
  if(name!=='skyjunk')F.cosmos.rig(opt.holder={m},{engine:name==='freighter'?2:2,eCol:opt.pirate?0xff4a30:name==='freighter'?0xffa050:0x7fe8ff,eSize:name==='freighter'?.35:.55,nav:1});
  const e=FS.register(m,undefined,{type,rad,root:true,home:false,sim:true,respawn:opt.respawn??90,faction:opt.pirate?'pirate':'convoy',extra:{convoy:opt.pirate?null:cv,form,hideOnRespawn:false,eng:opt.holder?.eng,lights:opt.holder?.lights}});
  m.position.set(0,-1e7,0);
  return e}
 function buildConvoys(){
  const P=planetsOK();if(P.length<2)return;const n=Math.min(4,P.length);
  for(let i=0;i<n;i++){
   const A=P[i],B=P[(i+1)%P.length];if(A===B)continue;
   const cv={i,A,B,u:rnd(.05,.9),dir:1,dwell:0,speed:420+i*30,alarm:false,units:[],pos:V(),fw:V(0,0,1),q:new T.Quaternion(),rescued:0};
   const pd=B.ctr.clone().sub(A.ctr).normalize();cv.p0=A.ctr.clone().addScaledVector(pd,A.R*1.5);cv.p1=B.ctr.clone().addScaledVector(pd,-B.R*1.5);cv.L=cv.p0.distanceTo(cv.p1);
   cv.alarm=()=>{cv.alarmT=t};
   const lead=mk('freighter',cv,V(0,0,0),'freighter',{respawn:120});
   const tr=[V(-800,60,-350),V(800,-40,-350)].map(f=>mk('skyjunk',cv,f,'transport',{respawn:100}));
   const es=[V(-520,140,620),V(520,-100,620)].map(f=>mk('fighter',cv,f,'fighter',{respawn:80}));
   cv.units=[lead,...tr,...es];cv.lead=lead;
   for(const u of cv.units)u.ctl=dt=>convoyCtl(cv,u,dt);
   cv.pose=()=>poseOf(cv);poseOf(cv);convoys.push(cv)}}
 function poseOf(cv){
  const k=cv.u*cv.u*(3-2*cv.u);cv.pos.copy(cv.p0).lerp(cv.p1,k);cv.pos.y+=Math.sin(k*Math.PI)*cv.L*.035;
  cv.fw.copy(cv.p1).sub(cv.p0).normalize().multiplyScalar(cv.dir);lookQ(cv.q,cv.fw)}
 function convoyCtl(cv,u,dt=1/60){
  const f=u.form,m=u.m;t1.copy(f);t1.x+=Math.sin(t*.45+f.x)*30;t1.y+=Math.sin(t*.37+f.z)*22;t1.applyQuaternion(cv.q).add(cv.pos);
  F.sanct?.detour(t1,cv.fw,u.hr);m.position.copy(t1);m.quaternion.slerp(cv.q,fk(.1,dt));
  m.visible=!(u.dead>0)&&m.position.distanceTo(H.pos)<VIS}
 function stepConvoy(cv,dt){
  if(cv.dwell>0){cv.dwell-=dt;return}
  const stp=cv.speed*dt/cv.L;cv.u+=stp*cv.dir;
  if(cv.u>=1){cv.u=1;cv.dir=-1;cv.dwell=22}else if(cv.u<=0){cv.u=0;cv.dir=1;cv.dwell=22}
  poseOf(cv)}
 /* ——— piraci ——— */
 function buildRaids(){
  for(let i=0;i<Math.min(3,convoys.length);i++){
   const r={i,units:[],state:'wait',timer:rnd(35,80)+i*40,pos:V(),target:null,tick:0,helped:false,resolved:true,fw:V(0,0,1),q:new T.Quaternion(),flee:0,orbit:rnd(0,6.28)};
   const offs=[V(0,0,0),V(-200,40,-180),V(200,-30,-180)];
   offs.forEach(f=>{const u=mk('fighter',null,f,'fighter',{pirate:1,respawn:1e9});u.ctl=dt=>raidCtl(r,u,dt);u.dead=1e9;u.m.visible=false;r.units.push(u)});
   raids.push(r)}}
 function raidCtl(r,u,dt=1/60){
  const m=u.m;t1.copy(u.form).applyQuaternion(r.q).add(r.pos);F.sanct?.detour(t1,r.fw,u.hr);m.position.copy(t1);m.quaternion.slerp(r.q,fk(.12,dt));
  m.visible=!(u.dead>0)&&m.position.distanceTo(H.pos)<VIS}
 const alive=list=>list.filter(u=>!(u.dead>0)&&!(u.dying>0)&&!u.gone);
 /* wrak, który piraci dobijają: tylko w zasięgu pościgu. Frachtowiec bez napędu z poprzedniej walki dryfuje do 150 s i bywa kilkadziesiąt tysięcy j.
    od konwoju; nowy rajd w sekundę przeskakiwał za nim, zamiast atakować konwój */
 const WRECK=12000,cripCargo=(cv,from)=>cv.units.find(u=>u.crip&&u.type!=='fighter'&&!(u.dead>0)&&!(u.dying>0)&&!u.gone&&u.m.position.distanceTo(from)<WRECK)||null;
 // czy na prostej p→q stoi planeta
 const t4=V(),t5=V();
 function blocked(p,q){t4.copy(q).sub(p);const L=t4.length();t4.multiplyScalar(1/Math.max(L,1));
  for(const b of planetsOK()){const k=clamp(t5.copy(b.ctr).sub(p).dot(t4),0,L);if(t5.copy(p).addScaledVector(t4,k).distanceTo(b.ctr)<b.R+600)return true}return false}
 function startRaid(r,cv){
  r.target=cv;r.state='hunt';r.hold=0;r.story=false;r.helped=false;r.resolved=false;r.flee=0;stats.raids++;
  /* wolny kierunek nadlotu: rajd lecący na wprost przez planetę był spychany na jej powierzchnię, do 9000 j. od własnego szyku */
  let a=rnd(0,6.28);t1.set(Math.cos(a),rnd(-.15,.15),Math.sin(a)).multiplyScalar(rnd(9000,13000));
  for(let i=0;i<12&&blocked(r.pos.copy(cv.pos).add(t1),cv.pos);i++)t1.applyAxisAngle(UP,Math.PI/6);
  r.pos.copy(cv.pos).add(t1);
  for(const u of r.units){u.dead=0;FS.respawn(u);u.pDmg=0;u.pKill=false;u.m.position.copy(r.pos);u.pp.copy(r.pos);u.fp.copy(r.pos);u.nom.copy(r.pos)}
  r.fw.copy(cv.pos).sub(r.pos).normalize();lookQ(r.q,r.fw)}
 function stepRaid(r,dt){
  if(r.state==='wait'){r.timer-=dt;if(r.timer<=0&&convoys.length){
    // tylko konwój, na który nikt nie poluje (wcześniej indeks liczony od wszystkich konwojów i powrót do convoys[0]: dwa rajdy na jeden konwój)
    const free=convoys.filter(c=>!c.hunted).sort((a,b)=>a.pos.distanceTo(H.pos)-b.pos.distanceTo(H.pos));
    if(!free.length){r.timer=rnd(15,30);return}
    const cv=free[(Math.random()*Math.min(2,free.length))|0];cv.hunted=r;startRaid(r,cv)}return}
  const a=alive(r.units),cv=r.target;
  const helped=r.units.some(u=>(u.pDmg||0)>0||u.pKill);if(helped)r.helped=true;
  if(!a.length){resolve(r);return}
  const dc=r.pos.distanceTo(cv.pos);
  if(r.state==='hunt'){
   t1.copy(cv.pos).sub(r.pos);const d=t1.length();t1.multiplyScalar(1/Math.max(d,1));r.fw.lerp(t1,fk(.05,dt)).normalize();lookQ(r.q,r.fw);
   /* rajd fabularny (SAGA2): piraci krążą ok. 5000 j. od konwoju, dopóki gracz nie dolatuje (najwyżej r.hold s od startu). Wcześniej rajd kończył się
      po ok. 50 s, zanim gracz przeleciał 30000 j. z Pasa Oriona, i Wesna zawsze mówiła „odpuścili sami” */
   if(r.hold>0)r.hold-=dt;
   if(r.hold>0&&d<5000&&H.pos.distanceTo(cv.pos)>6000){t2.crossVectors(t1,UP).normalize();r.pos.addScaledVector(t2,300*dt).addScaledVector(t1,Math.min(360,(d-4500)*.5)*dt);return}
   r.pos.addScaledVector(r.fw,Math.min(d,620*dt));
   if(d<2200){r.state='attack';r.attackT=0;cv.alarm?.();if(r.pos.distanceTo(H.pos)<30000)G.msg('PIRACI ATAKUJĄ KONWÓJ',cv.A.n+' → '+cv.B.n)}}
  else if(r.state==='attack'){
   r.attackT+=dt;r.orbit+=dt*(r.story?.2:.35); // rajd fabularny: ok. 300 j./s; przy 525 j./s Błysk (560 j./s) praktycznie nie dolatywał do celu
   /* uszkodzony frachtowiec dryfuje poza konwój: piraci lecą za nim i go dobijają (wcześniej zostawał poza zasięgiem i rajd wisiał do limitu 150 s) */
   const wr=cripCargo(cv,r.pos),ctr=wr?wr.m.position:cv.pos;
   t1.set(Math.cos(r.orbit)*1500,Math.sin(r.orbit*1.7)*300,Math.sin(r.orbit)*1500).add(ctr);t2.copy(t1).sub(r.pos);const d=t2.length();
   if(d>1)r.pos.addScaledVector(t2,Math.min(1,dt*1.2));
   t3.copy(ctr).sub(r.pos).normalize();r.fw.lerp(t3,fk(.1,dt)).normalize();lookQ(r.q,r.fw);
   r.tick+=dt;if(r.tick>=.8){r.tick=0;combat(r,cv)}
   const hpAvg=a.reduce((s,u)=>s+FS.hpFrac(u),0)/a.length;
   if(a.length<=1&&r.units.length>1||hpAvg<.4||r.attackT>150){r.state='flee';r.flee=0;for(const u of a){u.ai.s='flee';u.ai.t=30;u.ai.att.copy(cv.pos)}}}
  else if(r.state==='flee'){
   r.flee+=dt;t1.copy(r.pos).sub(cv.pos).normalize();r.fw.lerp(t1,fk(.05,dt)).normalize();lookQ(r.q,r.fw);r.pos.addScaledVector(r.fw,780*dt);
   if(r.flee>30||r.pos.distanceTo(H.pos)>VIS*1.2&&r.flee>10){retire(r)}}}
 function combat(r,cv){
  stats.ticks++;const near=r.pos.distanceTo(H.pos)<FS.LOD_FULL*1.2;
  const prey=alive(cv.units),def=alive(cv.units).filter(u=>u.type==='fighter'),wr=cripCargo(cv,r.pos);
  for(const p of alive(r.units)){
   if(!prey.length)break;const tgt=wr||prey[(Math.random()*prey.length)|0];
   if(p.m.position.distanceTo(tgt.m.position)<2600){
    if(near){FS.tracer(p.m.position,tgt.m.position,0xff4a30,40)}
    if(Math.random()<.75)FS.hit(tgt,.4,p.m.position,'laser','npc',true)}}
  /* rajd fabularny: eskorta przez pierwsze 18 s osłania ładunek i nie strzela, dopóki gracz się nie włączy (inaczej kończyła walkę w 4 s) */
  if(r.story&&!r.helped&&r.attackT<18)return;
  const raiders=alive(r.units);
  for(const d of def){if(!raiders.length)break;const tgt=raiders[(Math.random()*raiders.length)|0];
   if(d.m.position.distanceTo(tgt.m.position)<2600){if(near)FS.tracer(d.m.position,tgt.m.position,0x7fe8ff,40);if(Math.random()<.85)FS.hit(tgt,.55,d.m.position,'laser','npc',true)}}
  /* konwój przepadł */
  if(!alive(cv.units).filter(u=>u.type!=='fighter').length&&!cv.lostT){cv.lostT=t;stats.lost++;if(r.pos.distanceTo(H.pos)<40000)G.msg('KONWÓJ ZNISZCZONY',cv.A.n+' → '+cv.B.n);r.state='flee';r.flee=0}}
 function resolve(r){
  const cv=r.target;if(r.resolved)return;r.resolved=true;cv.hunted=null;r.state='wait';
  const left=alive(cv.units),cargo=left.filter(u=>u.type!=='fighter');
  const kills=r.units.filter(u=>u.pKill).length;
  if(r.helped&&cargo.length&&!cv.rescued_t){
   const bonus=40+25*left.length+(kills?20*kills:0);F.res+=bonus;stats.rescued++;cv.rescued++;
   G.msg('KONWÓJ URATOWANY','+'+bonus+' MATERII · ocalało '+left.length+' z '+cv.units.length+' statków');G.SFX.win&&G.SFX.win();
   F.eco.lastReward={bonus,left:left.length,t:S.t}}
  cv.alarmT=0;cv.lostT=0;r.timer=rnd(150,260);for(const u of r.units){u.ai.s='idle'}}
 function retire(r){
  /* piraci odlatują, gdy konwój ocalał bez pomocy gracza */
  const cv=r.target;for(const u of r.units){if(!(u.dead>0)){FS.vanish(u);u.dead=1e9}}r.resolved=false;resolve(r)}
 /* ——— główna pętla ——— */
 function update(dt){
  dt=Math.min(dt,.25);if(!built){if(!ready())return;built=true;buildConvoys();buildRaids();t=0}
  t+=dt;
  for(const cv of convoys){stepConvoy(cv,dt);if(cv.alarmT&&t-cv.alarmT>40&&!cv.hunted)cv.alarmT=0}
  for(const r of raids)stepRaid(r,dt)}
 /* hak testowy i dla narracji */
 /* konwój ocalałych (CHRONICLE, konsekwencja UCHODŹCY): nowy konwój w trakcie gry, te same mk/poseOf/convoyCtl */
 function spawnRefugees({from,to,units=3,tag}={}){
  const A=F.planets.find(b=>b.n===from&&!(b.absT>0))||F.planets.find(b=>b.n===from),B=F.planets.find(b=>b.n===to);if(!A||!B||A===B||!built)return null;
  const cv={i:convoys.length,A,B,u:0,dir:1,dwell:0,speed:360,units:[],pos:V(),fw:V(0,0,1),q:new T.Quaternion(),rescued:0,refugees:tag||'ref'};
  const pd=B.ctr.clone().sub(A.ctr).normalize();cv.p0=A.ctr.clone().addScaledVector(pd,A.R*1.5);cv.p1=B.ctr.clone().addScaledVector(pd,-B.R*1.5);cv.L=cv.p0.distanceTo(cv.p1);
  cv.alarm=()=>{cv.alarmT=t};
  const off=[V(0,0,0),V(-500,40,-300),V(500,-30,-300)].slice(0,Math.max(1,Math.min(3,units)));
  cv.units=off.map(f=>mk('skyjunk',cv,f,'transport',{respawn:1e9}));
  for(const u of cv.units)u.ctl=dt=>convoyCtl(cv,u,dt);
  cv.pose=()=>poseOf(cv);poseOf(cv);convoys.push(cv);return cv}
 function forceRaid(i=0,ci=0){const r=raids[i],cv=convoys[ci];if(!r||!cv)return null;r.state='wait';r.timer=0;cv.hunted=r;startRaid(r,cv);return r}
 return {update,convoys,raids,stats,forceRaid,spawnRefugees,alive,get built(){return built}}
}
