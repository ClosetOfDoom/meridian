/* SAGA (sprint II) – „wszechświat pamięta” w świecie, nie w komunikatach. Czyta motion/memory.js i motion/story-act1.js, buduje z motion/saga-scene.js.

   Skutki widoczne w grze:
     żar Wesny       SARGA/0: paruje w studni | świeci na wieży (widać z orbity) | zamarznięta cembrowina
     ocaleni         transportowce uchodźców rozstępują się i gaszą światła, gdy podlatuje niszczyciel; po dotarciu – obóz w osadzie na stałe
     schronienie     porażka przy świecie z ocaloną osadą: budzisz się w niej, na ławie obok strażnika
     Dominium        po Lewiatanie poselstwo; umowa = patrol przy czarnej dziurze Wrata, odmowa = wypalone wraki
     stworzony świat osada z oknami, młynem i promem; Jaga prosi o nazwę
     strażnicy       konstelacja, której lud zniszczono, odwraca się plecami i odmawia sojuszu, dopóki nie pomożesz ocalałym
     wahanie         zamieszkana planeta miga światłami, gdy ładujesz cięcie albo czarną dziurę; po zniszczeniu zostają dryfujące latarnie
     obroża          po akcie I pies Oriona wraca na niebo
   Spotkania poboczne:
     Olbrzym bez twarzy   ogłoszony | ukryty | przecięty (poprzednie cykle Meridiana)
     Arka Siewna          uwolniona Błyskiem | odholowana przez Gildię (połowa) | zniszczona dużym ostrzem albo czarną dziurą

   saga(G,F,api)  api: {msg,say,dialog,close,mark}
     update(dt)  co klatkę (chronFrame)            choose(k)  decyzja '__saga:<k>'          talk()  klawisz T, gdy nikt inny nie rozmawia
     being(b)    rozmowa z istotą przejęta (true)  snub(b)  true = istota odwrócona         respawn(from)  po porażce
     gone(b,inhabited)  planeta zniszczona         arrived(rf,escorted)  uchodźcy dolecieli focus(b,out)  cel kamery rozmowy
     save()/load(o)  opcjonalne pole zapisu `saga` (v4 bez podbicia wersji: brak pola = nic się jeszcze nie stało) */
import * as T from 'three';
import {sagaScene,sprite} from './saga-scene.js';
import {SPK,T_ODDA,T_ODDA_AFTER,T_KSAWER,T_BOLKO_WAIT,T_BOLKO_POOR,T_ARKA_FREE,T_ARKA_LOST,T_ARKA_TOW,T_KORWIN,T_KORWIN_TERMS,T_KORWIN_AFTER,KORWIN_BROKEN,T_JAGA,T_JAGA_AFTER,T_COLLAR,T_REFUSE,T_FORGIVE,PLEA,SPARED,AFTER_DOUBT} from './saga-text.js';
import {hash,legacy,campOf} from './consequences.js';
import {factionOfPlanet} from './memory.js';
import {sagaState,loadSaga,grudges,namesFor,PLANETS,TOW_COST} from './saga-state.js';

const POS={posag:[-9000,7000,26000],arka:[17000,-6500,19000]};
export function saga(G,F,api){
 const {H,S,scene,camera}=G,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),sc=sagaScene(G,F),M=()=>F.memory;
 let st=sagaState(),tick=1,talkAt=null,talkVillage=null,grudge={},marks=null;
 const v1=V(),v2=V(),v3=V(),v4=V(),q1=new T.Quaternion(),m1=new T.Matrix4(),UP=V(0,1,0);
 const say=(spk,tree,node,at)=>{talkAt=at||null;api.dialog({...spk,tree,node})};
 const free=()=>!F.talk&&!S.over&&!F.life?.trip&&!F.boss;
 const near=(a,r)=>H.pos.distanceTo(a)<r;
 const lookAlong=(o,dir,dt,k=2)=>{m1.lookAt(v2.set(0,0,0),v3.copy(dir).negate(),UP);q1.setFromRotationMatrix(m1);o.quaternion.slerp(q1,1-Math.exp(-k*dt))};
 const alive=e=>!(e.dead>0||e.dying>0);
 const bury=e=>{e.dead=1e12;e.m.visible=false};
 /* cel dla broni: typ 'wreck' (bez AI i bez wzywania eskorty), własna nazwa na HUD, bez materii za zniszczenie */
 function target(m,n,hp,rad,onDeath,noLock=true){const e=F.fleet.register(m,hp,{type:'wreck',hpExplicit:true,rad,root:true,home:false,respawn:1e12,extra:{noLock,onDeath}});e.tp={...e.tp,n,res:0};return e}

 /* ————— osady: obóz, żar, schronienie ————— */
 let local=null;const orbital=sprite(0xffb04a,1,0);orbital.visible=false;orbital.material.depthTest=false;orbital.renderOrder=4;/* widoczność za horyzontem liczy beacon(); chmury i atmosfera zasłaniały światło */scene.add(orbital);
 function siteWants(b,s){const w=[],p=b.n,i=s.id;
  if(p==='SARGA'&&i===0){const ch=F.story.choice;
   if((ch==='give'||ch==='split')&&F.story.ember)w.push('ember:'+F.story.ember+(ch==='split'?':dim':''));
   else if(ch==='take')w.push('ember:gone')}
  if(i===0){const c=st.camps.filter(c=>c.to===p);if(c.length)w.push('camp:'+Math.min(8,c.reduce((a,c)=>a+(c.esc?5:3),0))+(c.some(c=>c.esc)?'':':poor'));
   if(st.arka==='saved'&&st.arkaTo===p)w.push('ark:7');if(st.arka==='tow'&&p==='VELIN')w.push('ark:4:poor')}
  if(s.safe)w.push('shelter');return w}
 function dropLocal(){if(!local)return;for(const o of local.items)o.dispose();local.g.removeFromParent();local=null}
 function settle(dt){
  const z=F.life.zone,s=z?.site,b=s&&F.life.worlds.find(w=>w.sites.includes(s));
  if(!b||!z.root.visible||b.cutT>0||b.absT>0){dropLocal();return}
  const want=siteWants(b,s),key=b.n+'/'+s.id+'|'+want.join();
  if(local&&(local.key!==key||local.root!==z.root))dropLocal();
  if(!local){const g=new T.Group(),inv=z.frame.clone().invert();g.name='Saga '+key;g.matrixAutoUpdate=false;g.matrix.copy(z.frame);g.updateMatrixWorld(true);scene.add(g);local={key,g,root:z.root,items:[],folk:null,extra:[]};
   const h=(x,y)=>{v1.set(x,b.R*1.013,y).transformDirection(z.frame);const r=F.heightAt(b,v1);return v1.multiplyScalar(r).add(b.ctr).applyMatrix4(inv).y};
   for(const w of want){const [k,a,c]=w.split(':');let o=null;
    if(k==='ember')o=sc.ember(h,a,c==='dim');
    if(k==='camp'){o=sc.camp(h,{n:+a,x:41,z:72,seed:7,poor:c==='poor'});for(let j=0;j<Math.min(6,+a);j++)local.extra.push([41,72,201+j*2])}
    if(k==='ark'){o=sc.camp(h,{n:+a,x:-34,z:104,seed:11,ark:true,poor:c==='poor'});for(let j=0;j<Math.min(5,+a);j++)local.extra.push([-34,104,221+j*2]);local.extra.push([-30,86,-1])}
    if(k==='shelter')o=sc.shelter(h);
    if(o){g.add(o.g);o.g.updateMatrixWorld(true);local.items.push(o)}}}
  /* mieszkańcy obozu dołączają do ludzi osady (habitat.js prowadzi ich chód i chowa ich przy zagrożeniu); koza z arki pasie się obok */
  if(local.extra.length&&z.people.length&&local.folk!==z.people[0]){local.folk=z.people[0];for(const [x,y,id] of local.extra){if(z.people.some(p=>p.saga&&p.id===(id<0?900:id)))continue;const a=id*2.4,px=x+Math.cos(a)*7,pz=y+Math.sin(a)*7;
    z.people.push(id<0?{id:900,x:px,z:pz,home:{x,z:y},phase:2,yaw:0,sc:.62,hostile:false,walk:0,hp:3,cool:0,warn:0,saga:true}:{id,x:px,z:pz,home:{x:x/.66,z:y/.66},person:true,phase:a,yaw:a,walk:0,sc:.88+id%5*.05,saga:true})}}
  const day=b.sun?T.MathUtils.smoothstep(v1.copy(H.pos).sub(b.ctr).normalize().dot(b.sun),-.2,.22):1;sc.day(day);for(const o of local.items)o.update(S.t,dt,1-day)}
 /* żar na wieży widać z orbity: jeden duszek poza strefą osady */
 function beacon(){const b=F.story.ember==='tower'&&F.life.worlds.find(w=>w.n==='SARGA');if(!b||b.cutT>0||b.absT>0){orbital.visible=false;return}
  const s=b.sites[0],d=camera.position.distanceTo(b.ctr)-b.R;v1.copy(s.axis).multiplyScalar(b.R*1.017+120).add(b.ctr);const up=v2.copy(camera.position).sub(v1).normalize().dot(s.axis);
  const k=T.MathUtils.smoothstep(d,1500,4200)*(1-T.MathUtils.smoothstep(d,b.R*7,b.R*11))*T.MathUtils.smoothstep(up,-.05,.18);orbital.visible=k>.01;if(!orbital.visible)return;
  const f=.93+.07*Math.sin(S.t*2.2);orbital.position.copy(v1);orbital.scale.setScalar((F.story.choice==='split'?1500:2300)*Math.min(2,.5+d/60000)*f);orbital.material.opacity=k*.9*f}

 /* ————— ocaleni: strach transportowców, obóz po dotarciu ————— */
 const fears=new Map();
 function refugeeFear(dt){const rf=F.refugee;if(!rf||rf.done){if(fears.size){for(const w of fears.values())sc.free(w.g);fears.clear()}return}
  const esc=F.consObj?.id==='cons.escort';
  for(const u of rf.cv.units){let w=fears.get(u);if(!w){const g=new T.Group();for(const x of [-.55,-.2,.2,.55]){const s=sprite(0xffc878,.34,.9);s.position.set(x*.5,.12,x);g.add(s)}u.m.add(g);w={g,k:0,base:u.form.clone()};fears.set(u,w)}
   const d=u.m.position.distanceTo(H.pos),want=esc?0:1-T.MathUtils.smoothstep(d,900,3600);w.k=T.MathUtils.damp(w.k,want,1.4,dt);
   v1.copy(u.m.position).sub(H.pos).normalize().applyQuaternion(q1.copy(rf.cv.q).invert());u.form.copy(w.base).addScaledVector(v1,w.k*620);
   for(const [i,s] of w.g.children.entries())s.material.opacity=w.k>.5?0:.9*(1-w.k*1.6)*(w.k>.12&&Math.sin(S.t*13+i)<w.k?.2:1)}
  if(!rf.hailed&&!esc&&!F.talk&&[...fears.values()].some(w=>w.k>.35)){rf.hailed=true;api.msg(rf.r.speaker.name.toUpperCase()+' NADAJE','„To on. Zgaście światła.” · [T] odpowiedz')}}
 function arrived(rf,esc){st.camps.push({to:rf.r.to,from:rf.r.planet,people:rf.r.people||'settlers',esc:esc?1:0});if(st.camps.length>6)st.camps.shift();F.save()}

 /* ————— schronienie po porażce ————— */
 function respawn(from){
  if(!from||!F.life?.worlds)return false;let best=null,bd=1e18;const gr=grudges(M());
  for(const b of F.life.worlds){if(b.absT>0||b.cutT>0||from.distanceTo(b.ctr)>b.R*1.7)continue;const p=factionOfPlanet(b.n);if(M().reputation(p)<=-40||gr[p]&&!gr[p].ok)continue;
   v1.copy(from).sub(b.ctr).normalize();for(const s of b.sites)if(s.safe){const d=v1.distanceToSquared(s.axis);if(d<bd){bd=d;best={b,s}}}}
  if(!best||!F.life.travel(F.life.worlds.indexOf(best.b),best.s.id))return false;
  api.msg('OSADA CIĘ ZNALAZŁA',best.b.n+' '+(best.s.id+1)+' · ława, koc i zupa. Broniłeś ich, więc są kwita');return true}

 /* ————— strażnicy odwróceni plecami ————— */
 const snub=b=>!!b&&Object.values(grudge).some(g=>!g.ok&&g.who===b.d.id);
 function being(b){const id='saga_'+b.d.id;grudge=grudges(M());
  if(snub(b)){say({who:id,name:b.d.name,title:b.d.title+' · stoi do ciebie plecami'},T_REFUSE(b.d.id),'r1',b);return true}
  const g=Object.values(grudge).find(g=>g.ok&&g.who===b.d.id);
  if(g&&M().mark('saga:wybacz:'+g.n)){say({who:id,name:b.d.name,title:b.d.title},T_FORGIVE[b.d.id],'f1',b);F.save();return true}
  if(b.d.id==='orion'&&F.story.done&&!st.collar){say(SPK.orion,T_COLLAR,'c1',b);return true}
  return false}

 /* ————— wahanie ————— */
 const sos=[],pleaT=new Map(),dead=[],villages=new Map();let plea=null;
 function inhabited(b){if(b.absT>0||b.cutT>0||b.birth<1)return null;if(b.eco&&b.sites?.length)return factionOfPlanet(b.n);return b.made&&b.memId&&legacy(M()).find(p=>p.id===b.memId)?.inhabited?'settlers':null}
 function doubt(dt){
  const W=F.W,k=F.landed?0:Math.max(W.cK||0,W.bhK||0);
  if(k>.25&&!plea){camera.getWorldDirection(v3);let hit=null,hd=1e18;for(const b of F.planets){v1.copy(b.ctr).sub(camera.position);const tc=v1.dot(v3),d=v1.length();if(tc<=0||d>b.R*9||v1.lengthSq()-tc*tc>(b.R*1.05)**2)continue;if(d<hd){hd=d;hit=b}}
   const f=hit&&inhabited(hit);if(f&&!(S.t-(pleaT.get(hit)??-1e9)<90)){pleaT.set(hit,S.t);plea={b:hit,t:0,f,idle:0};api.msg(...PLEA[f]);
    const axes=hit.sites?hit.sites.map(s=>s.axis):[villages.get(hit)?.dir||UP];
    /* osady bywają po drugiej stronie globu: latarnie zagród świecą też na półkuli zwróconej do gracza */
    v1.copy(camera.position).sub(hit.ctr).normalize();const e=V().crossVectors(UP,v1).normalize(),up=V().crossVectors(v1,e);for(let i=0;i<(hit.eco?6:2);i++){const h=hash(hit.n+i),a=i*2.39996+h%100/100,r=.2+(h>>>8)%100/220;axes.push(v1.clone().addScaledVector(e,Math.cos(a)*r).addScaledVector(up,Math.sin(a)*r).normalize())}
    for(const s of sos)s.visible=false;axes.forEach((a,i)=>{let s=sos[i];if(!s){s=sprite(0xffd98a,1,0);s.material.depthTest=false;s.renderOrder=4;scene.add(s);sos.push(s)}s.userData.a=a;s.visible=true;s.scale.setScalar(hit.R*(hit.eco?.11:.2))})}}
  if(!plea)return;plea.t+=dt;const b=plea.b,on=b.absT>0||b.cutT>0;
  /* S-O-S: trzy krótkie, trzy długie, trzy krótkie */
  const c=plea.t*2.6%17,blink=c<3?c%1<.5:c<9?(c-3)%2<1.35:c<12?c%1<.5:false;
  for(const s of sos)if(s.visible){s.position.copy(b.ctr).addScaledVector(s.userData.a,b.R*1.02);/* za horyzontem zgaszone; głębia wyłączona, bo atmosfera i chmury zasłaniały światła */
   v1.copy(camera.position).sub(b.ctr);s.material.opacity=on?0:(blink?1:.12)*T.MathUtils.smoothstep(v1.dot(s.userData.a)/b.R,1,1.25)}
  if(k>0)plea.idle=0;else plea.idle+=dt;
  if(on||plea.idle>6){for(const s of sos)s.visible=false;if(!on&&!F.talk)api.say(SPARED[hash(b.n)%SPARED.length],3);plea=null}}
 function gone(b,inh){if(!inh)return;const n=M().count('planet_destroyed'),o=sc.lanterns(b.R,hash(b.memId||b.n));o.g.position.copy(b.ctr);scene.add(o.g);dead.push({b,o,t:0,said:false,line:AFTER_DOUBT[n%AFTER_DOUBT.length]});F.save()}
 function deadUpdate(dt){for(let i=dead.length-1;i>=0;i--){const d=dead[i];d.t+=dt;d.o.update(S.t,dt);if(d.t>5&&!d.said&&!F.talk){d.said=true;api.say(d.line,4)}
   if(d.b.made?d.t>150:d.t>8&&!(d.b.cutT>0)&&!(d.b.absT>0)){d.o.dispose();dead.splice(i,1)}}}

 /* ————— stworzone światy: osada z oknami ————— */
 /* suchy, możliwie płaski plac najbliżej wyznaczonego kierunku (spirala złotego kąta, stałe dla świata) */
 function plot(b){const d0=V(...campOf(b.memId)).normalize(),e=V().crossVectors(Math.abs(d0.y)<.9?UP:V(1,0,0),d0).normalize(),n=V().crossVectors(d0,e),c=V(),u=V();let best=d0,bs=1e9;
  for(let i=0;i<160;i++){const a=i*2.39996,r=.055*Math.sqrt(i);c.copy(d0).addScaledVector(e,Math.cos(a)*r).addScaledVector(n,Math.sin(a)*r).normalize();let wet=0,lo=1e9,hi=-1e9;
   for(let k=0;k<13;k++){const q=k*2.4,w=k?(46+k*13)/b.R:0;u.copy(c).addScaledVector(e,Math.cos(q)*w).addScaledVector(n,Math.sin(q)*w).normalize();const h=F.tH(b,u);if(b.sea!==undefined&&h<=b.sea+.0015)wet++;lo=Math.min(lo,h);hi=Math.max(hi,h)}
   const s=wet*10+(hi-lo)*b.R/12+r*2;if(s<bs){bs=s;best=c.clone()}}
  return best}
 function villageUpdate(dt){
  for(const [b,v] of villages)if(!F.planets.includes(b)||b.cutT>0||b.absT>0){v.o.dispose();villages.delete(b)}
  for(const b of F.planets){if(!b.made||!b.memId||!(b.legacyApplied>=2)||!(b.birth>=1)||b.cutT>0||b.absT>0)continue;let v=villages.get(b);
   if(v&&v.stage!==b.legacyApplied){v.o.dispose();villages.delete(b);v=null}
   if(!v){const dir=b.plot??=plot(b),e=V().crossVectors(Math.abs(dir.y)<.9?UP:V(1,0,0),dir).normalize(),n=V().crossVectors(dir,e);
    const at=(x,y)=>{const u=V().copy(dir).multiplyScalar(b.R).addScaledVector(e,x).addScaledVector(n,y).normalize();return {up:u,p:u.clone().multiplyScalar(F.heightAt(b,u)).add(b.ctr)}};
    v={o:sc.village(at,b.legacyApplied,hash(b.memId)),stage:b.legacyApplied,dir};b.meadow={n:dir,r:b.legacyApplied>=3?235:160,col:v.o.col};scene.add(v.o.g);villages.set(b,v)}
   const d=camera.position.distanceTo(v.o.center);v.o.g.visible=d<b.R*14;if(v.o.g.visible)v.o.update(S.t,dt,Math.max(.25,1-T.MathUtils.smoothstep(v.dir.dot(G.sunDir),-.12,.3)),d)}}
 const nearVillage=()=>{for(const [b,v] of villages)if(near(v.o.center,520))return {b,v};return null};

 /* ————— Olbrzym bez twarzy ————— */
 const giant={pos:V(...POS.posag),o:null,e:null,shards:null};
 function giantUpdate(dt){
  const n=camera.position.distanceTo(giant.pos)<42000;
  if(st.posag==='broken'){if(giant.o&&!(giant.e.dying>0))giant.o.g.visible=false;if(n&&!giant.shards&&!(giant.e?.dying>0)){giant.shards=sc.shards();giant.shards.g.position.copy(giant.pos);scene.add(giant.shards.g)}if(giant.shards){giant.shards.g.visible=n;if(n)giant.shards.update(S.t)}return}
  if(!giant.o){if(!n||!G.mixer)return;giant.o=sc.statue();if(!giant.o)return;const g=giant.o.g;g.position.copy(giant.pos);g.rotation.y=2.81;g.updateMatrixWorld(true);scene.add(g);giant.o.setMode(st.posag);
   giant.face=giant.o.face.clone().applyMatrix4(g.matrixWorld);giant.e=target(g,'KAMIENNY OLBRZYM',40,620,giantBroken)}
  if(alive(giant.e))giant.o.g.visible=n;if(n)giant.o.update(S.t);
  if(!st.hail.posag&&near(giant.pos,13000)&&free()){st.hail.posag=true;api.msg('COŚ DUŻEGO, BEZ ŚWIATEŁ','Kamień na kształt człowieka. Przy głowie ktoś pracuje przy lampie');F.save()}}
 function giantBroken(){if(st.posag==='broken')return;const had=st.posag!=='hide';st.posag='broken';M().record('dialogue_choice',{id:'saga.posag',faction:'velin',x:{out:'broken',w:-5}});
  api.msg('ODDA NADAJE',had?'„Dziewięć miesięcy pomiarów. Było czterdzieści jeden nacięć. Dopisz czterdzieste drugie.”':'„Zgasiłam lampy, żebyś miał spokój. Nie po to, żebyś miał co ciąć.”');F.save()}

 /* ————— Arka Siewna ————— */
 const ark={pos:V(...POS.arka),o:null,e:null,sp:[],pods:null,run:0,ask:0,q:new T.Quaternion().setFromEuler(new T.Euler(.18,.9,.3))};
 const LAY=[[-300,120,-420],[300,-150,-140],[-310,-90,190],[290,140,460]];
 function arkBuild(){ark.o=sc.ark();const g=ark.o.g;g.position.copy(ark.pos);g.quaternion.copy(ark.q);scene.add(g);g.updateMatrixWorld(true);ark.e=target(g,'ARKA SIEWNA',12,215,arkLost);
  if(st.arka)return;LAY.forEach((p,i)=>{if(st.cut&1<<i)return;const m=sc.spike(560-i*30);m.position.set(...p).applyQuaternion(ark.q).add(ark.pos);v1.set(p[0],p[1],0).normalize().applyQuaternion(ark.q);m.quaternion.setFromUnitVectors(UP,v1);scene.add(m);
   ark.sp.push({i,m,e:target(m,'KOTWA KRYSZTAŁU',6,75,()=>ropeCut(i),false)})})}
 function arkClear(){for(const s of ark.sp)if(alive(s.e))bury(s.e);ark.sp.length=0}
 function ropeCut(i){if(st.arka)return;st.cut|=1<<i;const n=LAY.filter((_,k)=>!(st.cut&1<<k)).length;G.SFX.seal?.();
  if(n)api.msg('KOTWA PUŚCIŁA',n===1?'Została jedna. Bolko: „Nie oddycham. Proszę kontynuować.”':'Zostały '+n+'. Kadłub trzyma');
  else{st.arka='free';ark.ask=1.5;api.msg('ARKA WOLNA','Bolko: „Drgnęła!” · [T] odpowiedz')}F.save()}
 function arkLost(){if(['lost','saved','tow'].includes(st.arka))return;st.arka='lost';arkClear();ark.ask=4;M().record('dialogue_choice',{id:'saga.arka',faction:'velin',x:{out:'lost',souls:312,w:-15}});
  api.msg('CISZA NA KANALE','Trzysta dwanaście kapsuł. Żadna nie świeci');F.save()}
 function arkEnd(out,to){st.arka=out;st.arkaTo=to;arkClear();ark.run=.01;M().record('dialogue_choice',{id:'saga.arka',faction:to.toLowerCase(),x:{out,to,souls:out==='saved'?312:156,w:out==='saved'?12:6}});F.save()}
 function arkUpdate(dt){
  const n=camera.position.distanceTo(ark.pos)<45000;
  if(ark.ask>0){ark.ask-=dt;if(ark.ask<=0){if(!free())ark.ask=.6;else if(st.arka==='free'&&near(ark.pos,4000))say(SPK.bolko,T_ARKA_FREE,'b2',ark.o?.g);else if(st.arka==='lost'&&near(ark.pos,9000))say(SPK.ksawer,T_ARKA_LOST,'k3',{at:ark.pos})}}
  if((st.arka==='lost'||st.arka==='tow')&&n&&!ark.pods&&!(ark.e?.dying>0)){ark.pods=sc.pods(st.arka==='lost'?72:44,0,5);ark.pods.g.position.copy(ark.pos);scene.add(ark.pods.g)}
  if(ark.pods){ark.pods.g.visible=n;if(n)ark.pods.update(S.t)}
  if(st.arka==='lost'||(st.arka==='saved'||st.arka==='tow')&&!ark.run){if(ark.o&&alive(ark.e))bury(ark.e);return}
  if(!ark.o){if(!n||!F.cosmos?.protos?._ready)return;arkBuild()}
  const g=ark.o.g;
  if(ark.run){ark.run+=dt;ark.o.set(1,Math.min(1,ark.run*.4));const w=F.life.worlds.find(b=>b.n===st.arkaTo);v4.copy(w.ctr).sub(g.position).normalize();lookAlong(g,v4,dt,.5);
   g.position.addScaledVector(v4,Math.min(1500,ark.run**2*14)*dt);if(ark.run>34){ark.run=0;bury(ark.e)}}
  else if(alive(ark.e)){g.visible=n;
   /* zabłąkany Błysk tylko opuka kadłub (pełna wytrzymałość wraca); niszczy go dopiero jedno duże trafienie: fala ostrza, promień, czarna dziura */
   if(ark.e.hp<ark.e.max){ark.e.hp=ark.e.max;ark.e.stg=0;if(!st.arka&&M().mark('saga:kadlub'))api.msg('TO BYŁ KADŁUB','Bolko: „Nic się nie stało. Tylko koza wstała.”')}}
  if(n){ark.o.update(S.t);for(const s of ark.sp)s.m.userData.glow.material.opacity=.32+.14*Math.sin(S.t*1.6+s.i)}
  if(!st.hail.arka&&!st.arka&&!F.landed&&free()&&(M().time>150&&!['echo','transmission','convoy','decision'].includes(F.story.state)||near(ark.pos,12000))){st.hail.arka=true;api.msg('KTOŚ PUKA Z WRAKU','Trzy razy, przerwa, trzy razy · znacznik SYGNAŁ Z KRYSZTAŁU');F.save()}}

 /* ————— Dominium ————— */
 const dom={env:null,ships:[],hulks:[],wait:0},wrata=F.bhs.find(b=>b.n==='WRATA')||F.bhs[0],WRATA=()=>wrata;/* miejsce stałe: F.bhs traci zgaszone dziury (także po wczytaniu), a patrol i wraki zostają przy grobie Lewiatana */
 function envoyIn(){camera.getWorldDirection(v1);const o=sc.envoy(1.7);o.g.position.copy(H.pos).addScaledVector(v1,7000).addScaledVector(UP,900);scene.add(o.g);dom.env={o,e:target(o.g,'POSELSTWO DOMINIUM',8,95,pactBroken),t:0,ot:0,out:false,asked:false};api.msg('BIAŁY ZNACZNIK NA KURSIE','Jeden okręt Dominium, broń wygaszona. Leci do ciebie')}
 /* umowę zrywa gracz (pDmg/pKill z motion/ships.js); okręt wciągnięty przez czarną dziurę albo trafiony przez innych nikogo nie obciąża */
 function pactBroken(e){if(st.pakt==='broken'||!(e?.pDmg>0||e?.pKill))return;st.pakt='broken';st.paktT=M().time;api.msg('KONIEC UMOWY',KORWIN_BROKEN);M().record('dialogue_choice',{id:'saga.pakt.broken',faction:'velin',x:{out:'broken',w:-5}});if(F.talk?.d?.id===SPK.korwin.who)api.close();F.save()}
 function envoyUpdate(dt){const E=dom.env,g=E.o.g;E.t+=dt;if(E.e.dead>0){E.o.dispose();dom.env=null;return}if(E.e.dying>0)return;E.o.update(S.t);
  if(E.e.pDmg>0)pactBroken(E.e);
  if(st.pakt&&F.talk?.d?.id!==SPK.korwin.who)E.out=true;
  if(E.t>150&&!F.talk&&!E.out){E.out=true;dom.wait=-120}
  if(E.out){E.ot+=dt;v4.copy(WRATA().ctr).sub(g.position).normalize();g.position.addScaledVector(v4,Math.min(2600,E.ot*420)*dt);lookAlong(g,v4,dt);if(E.ot>14||g.position.distanceTo(WRATA().ctr)<WRATA().Rs*17){bury(E.e);E.o.dispose();dom.env=null}return}
  v4.copy(H.pos).sub(g.position);const d=v4.length();v4.normalize();lookAlong(g,v4,dt);if(d>430)g.position.addScaledVector(v4,Math.min(2400,(d-400)*1.3)*dt);
  if(d<900&&!E.asked&&free()){E.asked=true;say(SPK.korwin,T_KORWIN,'p1',g)}}
 function pact(dt){
  if(dom.env)envoyUpdate(dt);
  else if(!st.pakt){const won=M().last('boss_defeated',{id:'leviathan'});if(won&&M().time-won.t>45&&free()&&!F.landed&&!F.echoes.active&&F.cosmos?.protos?._ready&&F.planets.every(b=>H.pos.distanceTo(b.ctr)>b.R*1.25)&&F.bhs.every(b=>H.pos.distanceTo(b.ctr)>b.Rs*14)){dom.wait+=dt;if(dom.wait>6){dom.wait=0;envoyIn()}}}
  const B=WRATA(),n=camera.position.distanceTo(B.ctr)<40000,ready=n&&F.cosmos?.protos?._ready,age=M().time-st.paktT;
  if((st.pakt==='truce'||st.pakt==='terms')&&age>12&&ready&&!dom.ships.length)for(let i=0;i<4;i++){const o=sc.envoy(1.35);o.g.position.copy(B.ctr).addScaledVector(UP,1e4);scene.add(o.g);dom.ships.push({o,e:target(o.g,'STRAŻ DOMINIUM',8,95,pactBroken),i})}
  for(let k=dom.ships.length-1;k>=0;k--){const s=dom.ships[k],g=s.o.g;if(s.e.dead>0){s.o.dispose();dom.ships.splice(k,1);continue}if(s.e.dying>0)continue;
   if(s.e.pDmg>0)pactBroken(s.e);
   if(st.pakt==='broken'){v4.copy(g.position).sub(B.ctr).normalize();g.position.addScaledVector(v4,900*dt);lookAlong(g,v4,dt);if(g.position.distanceTo(H.pos)>16000)bury(s.e);continue}
   const a=S.t*.085+s.i*Math.PI/2,r=B.Rs*17,x=Math.cos(a),z=Math.sin(a);g.position.set(x*r,Math.sin(a*2+s.i)*B.Rs*1.6,z*r).add(B.ctr);v4.set(-z,0,x);lookAlong(g,v4,dt,6);g.visible=n;s.o.update(S.t)}
  if(st.pakt==='refused'&&age>240&&ready&&!dom.hulks.length){for(let i=0;i<4;i++){const o=sc.hulk(),a=i*1.7+.4;o.g.position.set(Math.cos(a)*B.Rs*(15+i*2.4),(i-1.5)*170,Math.sin(a)*B.Rs*(15+i*2.4)).add(B.ctr);o.g.rotation.set(i*1.3,i*2.1,i*.8);scene.add(o.g);dom.hulks.push(o)}
   if(M().mark('saga:hulki'))api.say('Cztery wraki. Policzyłem za Korwin.',3.6)}
  dom.hulks.forEach((o,i)=>{o.g.visible=n;if(n){o.g.rotation.x+=dt*.05*(i+1);o.g.rotation.y+=dt*.03;o.update(S.t)}})}

 /* ————— pies Oriona ————— */
 let dog=null;function dogUpdate(){if(!st.collar)return;const b=F.beings.find(x=>x.d.id==='orion');if(!b)return;if(!dog){dog=sc.starDog(b.d.h*.62);scene.add(dog.g)}
  dog.g.position.copy(v1.set(b.d.h*.62,b.d.h*.06,b.d.h*.1).applyQuaternion(b.g.quaternion).add(b.g.position));dog.g.quaternion.copy(camera.quaternion);dog.g.visible=camera.position.distanceTo(b.g.position)<60000;if(dog.g.visible)dog.update(S.t)}

 /* ————— rozmowy (T) ————— */
 // probe: bez otwierania rozmowy, sam podpis dla podpowiedzi klawisza T (motion/hints.js)
 function talk(probe){
  if(!free())return false;
  if(dom.env&&!dom.env.out&&near(dom.env.o.g.position,1500)){if(probe)return 'poselstwo Dominium';dom.env.asked=true;say(SPK.korwin,T_KORWIN,'p1',dom.env.o.g);return true}
  if(giant.o&&st.posag!=='broken'&&st.posag!=='hide'&&(near(giant.pos,1900)||near(giant.face,1900))){if(probe)return 'olbrzym bez twarzy';const a=st.posag==='announce';say(SPK.odda,a?T_ODDA_AFTER.announce:T_ODDA,'o1',{at:giant.face});return true}
  if(ark.o&&near(ark.pos,2600)){if(probe){if(!st.arka||st.arka==='free')return 'Arka Siewna'}else if(st.arka==='free'){say(SPK.bolko,T_ARKA_FREE,'b2',ark.o.g);return true}
   else if(!st.arka){const known=st.cut||M().marked('saga:bolko');say(known?SPK.bolko:SPK.ksawer,known?T_BOLKO_WAIT:T_KSAWER,known?'b1':'k1',ark.o.g);return true}}
  const v=nearVillage();if(v){if(probe)return 'osada';const id=v.b.memId,n=st.names[id],at={at:v.v.o.center};talkVillage=id;say(n?{...SPK.jaga,title:'Osadniczka · '+n}:SPK.jaga,n?T_JAGA_AFTER(n):T_JAGA(namesFor(id)),n?'n2':'n1',at);return true}
  return false}
 function choose(k){
  api.close();
  if(k==='posag_announce'||k==='posag_hide'){st.posag=k.slice(6);giant.o?.setMode(st.posag);M().record('secret_found',{id:'saga:cykle'});M().record('dialogue_choice',{id:'saga.posag',faction:'velin',x:{out:st.posag,w:st.posag==='announce'?5:0}});
   api.say(st.posag==='announce'?'Czterdzieści jeden. Niech ktoś to pamięta za mnie.':'Zgaś. Policzyłem, wystarczy.',3.6)}
  else if(k==='arka_start'){M().mark('saga:bolko');api.say('Błysk, po jednej. Słyszę cię, Bolko.',3)}
  else if(k==='arka_tow'){if(F.res<TOW_COST){M().mark('saga:bolko');say(SPK.bolko,T_BOLKO_POOR,'b1',ark.o?.g)}else{F.res-=TOW_COST;arkEnd('tow','VELIN');ark.run=0.01;say(SPK.bolko,T_ARKA_TOW,'b3',ark.o?.g)}return}
  else if(k==='arka_tow_done')api.msg('ARKA NA HOLU','156 osób leci do Portu Mgieł. Reszta została w kotwach');
  else if(k==='arka_velin'||k==='arka_sarga'){if(st.arka!=='free')return;const to=k==='arka_velin'?'VELIN':'SARGA';arkEnd('saved',to);F.res+=60;api.msg('ARKA LECI NA '+to,'312 osób i koza · +60 materii od załogi')}
  else if(k==='arka_scrap_take'){F.res+=40;api.msg('PODZIAŁ PO POŁOWIE','+40 materii')}
  else if(k==='arka_scrap_leave')api.say('Zostaw kanał otwarty. Może ktoś jeszcze zapuka.',3.4);
  else if(k==='pakt_truce'||k==='pakt_terms'||k==='pakt_refuse'){const out={truce:'truce',terms:'terms',refuse:'refused'}[k.slice(5)];st.pakt=out;st.paktT=M().time;
   M().record('dialogue_choice',{id:'saga.pakt',faction:'sarga',x:{out,w:out==='truce'?-5:out==='terms'?5:0}});let freed=null;
   if(out==='terms')for(const b of F.life.worlds)for(const s of b.sites)if(!freed&&s.occupied&&F.dominion.fighting!==s){s.occupied=false;freed=b.n+' '+(s.id+1)}
   F.save();say(SPK.korwin,out==='terms'?T_KORWIN_TERMS(freed):T_KORWIN_AFTER[out],out==='terms'?'p4':'p5',dom.env?.o.g);return}
  else if(k.startsWith('nazwa_')&&talkVillage){const n=namesFor(talkVillage)[+k.slice(6)];if(n){st.names[talkVillage]=n;api.msg(n.toUpperCase(),'Kreda na tablicy przy młynie. Od dziś tak się nazywa')}}
  else if(k==='obroza'){st.collar=true;api.msg('PIES WRÓCIŁ NA PAS','Nowy gwiazdozbiór u stóp Oriona')}
  F.save()}
 function focus(b,out){if(!b?.virt||!String(b.d.id).startsWith('saga_')||!talkAt)return false;const o=talkAt.at||(talkAt.isObject3D?talkAt.position:talkAt.g?.position);if(!o)return false;out.copy(o);if(talkAt.d)out.addScaledVector(v2.set(0,1,0).applyQuaternion(talkAt.g.quaternion),talkAt.d.h*.55);return true}

 /* ————— pętla ————— */
 function update(dt){
  if(!F.loaded||!F.life?.worlds||!(dt>0))return;tick+=dt;
  if(tick>.5){tick=0;grudge=grudges(M());for(const b of F.beings)b.snub=snub(b);marks??=[[api.mark('SYGNAŁ Z KRYSZTAŁU',ark.pos),()=>st.hail.arka&&!st.arka],[api.mark('KAMIENNY OLBRZYM',giant.pos),()=>st.hail.posag&&!st.posag]];for(const [m,on] of marks)m.consumed=!on()}
  settle(dt);beacon();refugeeFear(dt);doubt(dt);deadUpdate(dt);villageUpdate(dt);giantUpdate(dt);arkUpdate(dt);pact(dt);dogUpdate()}
 function load(o){st=loadSaga(o);
  /* zapisy sprzed sagi: konwój ocalałych już kiedyś dotarł – obóz powstaje z pamięci świata */
  if(!o)for(const e of M().list('convoy_saved',x=>x.x?.refugees===1)){const people=factionOfPlanet(e.x.from)||'settlers';st.camps.push({to:PLANETS.includes(e.x.to)?e.x.to:people==='sarga'?'NEMEA':'SARGA',from:String(e.x.from||''),people,esc:1})}
  st.camps=st.camps.slice(-6);grudge=grudges(M())}
 return {update,choose,talk,being,snub,respawn,gone,arrived,focus,nameOf:id=>st.names[id]||null,save:()=>JSON.parse(JSON.stringify(st)),load,get state(){return st},pos:{posag:giant.pos,arka:ark.pos},
  dbg:{giant,ark,dom,villages,dead,get local(){return local},get plea(){return plea},get dog(){return dog},orbital,scene:sc,envoyIn}}
}
