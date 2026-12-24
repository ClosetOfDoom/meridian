'use strict';
/* RING: Aureola Heliosa. Krótkie F = parada, przytrzymane = tarcza; ciągłość ruchu obręczy, ochrona kierunkowa, energia, przeciążenie,
   magazyn i jego limit, odbicie pocisku, impuls, ostrze orbitalne, kopuła, halo, kotwica, przerwania, 30/60/120 Hz.
   node test/godlike/ring/tarcza.cjs http://127.0.0.1:4173/ */
const {open}=require('../../chronicle/gracz.cjs');
(async()=>{
 const {p,errors,close}=await open(process.argv[2],{inv:false});let bad=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)bad++};
 const R=await p.evaluate(()=>{const {H,S,THREE:T,ring}=G,V=(...a)=>new T.Vector3(...a),A=F.aureola,o={hz:{}};
  const setup=(hz=60)=>{B.hz=hz;for(const k of ['KeyF','KeyQ','KeyS','Space'])B.up(k);B.btn(2,false);B.btn(0,false);S.over=false;F.landed=null;F.hover.reset();A.reset();F.style.reset();F.W.wpn=0;F.sl=0;const b=F.planets[0];H.pos.copy(b.ctr).add(V(b.R*.4,b.R*1.9,b.R*1.4));H.q.identity();H.gv.set(0,0,0);H.spd=0;S.hover=true;ring.visible=true;S.hp=100;B.step(hz);H.inv=0;S.hp=100};
  const front=(d=60,x=0,y=0)=>H.pos.clone().addScaledVector(G.fwd,d).addScaledVector(G.right,x).addScaledVector(G.up,y);
  // ciągłość: największe przesunięcie i obrót obręczy względem bohatera w jednej klatce (bez obrotu własnego)
  const n=V(),ln=V(),lp=V();let mp=0,ma=0,first=true;const track=()=>{ring.updateMatrix();n.set(0,0,1).applyQuaternion(ring.quaternion);if(!first){mp=Math.max(mp,ring.position.distanceTo(lp)*B.hz);ma=Math.max(ma,n.angleTo(ln)*B.hz)}first=false;ln.copy(n);lp.copy(ring.position)};
  const run=s=>{for(let i=0;i<Math.round(s*B.hz);i++){B.step(1);track()}};
  for(const hz of [30,60,120]){setup(hz);const r=o.hz[hz]={};mp=ma=0;first=true;
   B.down('KeyF');r.parry=F.style.st.parry>0;let t=0;while(!A.active&&t<1){B.step(1);track();t+=1/hz}r.up=t;r.gap=F.style.st.parry>0||t<.36;while(A.arc<.95&&t<2){B.step(1);track();t+=1/hz}r.full=t;run(.6);r.state=A.state;r.open=A.open;r.front=ring.position.z;
   // ochrona
   G.hurt(20,front(),{kind:'body',id:1});r.block=S.hp;r.en=A.st.energy;r.store=A.st.store;r.hits=A.fx.live();
   G.hurt(20,front(-60),{kind:'body',id:2});r.back=S.hp;H.inv=0;S.hp=100;
   B.up('KeyF');run(1.4);r.home=ring.position.length();r.end=A.state;r.veil=A.fx.veil.visible;r.mp=mp;r.ma=ma}
  // krótkie F: sama parada, pierścień nie rusza
  setup();const rs=A.st.count.raise;B.down('KeyF');B.step(4);B.up('KeyF');let am=0;for(let i=0;i<30;i++){B.step(1);am=Math.max(am,A.arc)}o.tap={arc:am,parry:F.style.st.count.parry,raise:A.st.count.raise-rs};
  setup();B.down('KeyF');B.step(3);G.hurt(20,front(),{kind:'body'});o.tapParry={hp:S.hp,n:F.style.st.count.parry};B.up('KeyF');
  // przytrzymanie: od wciśnięcia do pełnej tarczy nie ma dziury w ochronie z przodu
  o.hole=[];for(const k of [2,8,14,16,18,20,24,30]){setup();B.down('KeyF');B.step(k);G.hurt(20,front(),{kind:'body'});if(S.hp<100)o.hole.push(k);B.up('KeyF')}
  // każda broń
  o.wpn=[0,1,2,3].map(w=>{setup();F.W.wpn=w;B.down('KeyF');B.step(40);const a=A.active;G.hurt(10,front(),{kind:'body'});const r=[w,a,S.hp];B.up('KeyF');return r});
  // zmiana broni w trakcie
  setup();B.down('KeyF');B.step(30);B.key('KeyR');B.step(20);o.swap=A.active;B.up('KeyF');
  // idealna tarcza odbija pocisk zgodny, zwykła tylko zatrzymuje; pocisk w bok mija
  setup();F.W.wpn=1;B.down('KeyF');for(let i=0;i<40&&!A.active;i++)B.step(1);let rf=null;G.hurt(12,front(200),{kind:'projectile',reflectable:true,id:9,reflect:(d,p)=>{rf=d.dot(G.fwd)}});o.reflect=rf;o.reflectHp=S.hp;o.counter=F.style.st.counter;
  {const c=ring.getWorldPosition(V()),f=G.fwd;B.step(1);const c1=ring.getWorldPosition(V());o.ic1=A.intercept(c1.clone().addScaledVector(f,30),c1.clone().addScaledVector(f,-30),1,{amount:4,reflectable:true,kind:'projectile'});if(o.ic1)o.ic1={reflect:o.ic1.reflect,d:o.ic1.dir.dot(f)};
   B.step(40);const c2=ring.getWorldPosition(V());const i2=A.intercept(c2.clone().addScaledVector(f,30),c2.clone().addScaledVector(f,-30),1,{amount:4,reflectable:true,kind:'projectile'});o.ic2=i2&&i2.reflect;o.ic3=A.intercept(c2.clone().addScaledVector(f,30).addScaledVector(G.right,40),c2.clone().addScaledVector(f,-30).addScaledVector(G.right,40),1,{amount:4});o.ic4=A.intercept(c2.clone().addScaledVector(f,-30),c2.clone().addScaledVector(f,30),1,{amount:4})}B.up('KeyF');
  // przeciążenie: nadmiar przechodzi, blokada, powrót dysku, ponowne podniesienie dopiero po odzyskaniu energii
  setup();B.down('KeyF');B.step(60);for(let i=0;i<5;i++){H.inv=0;G.hurt(30,front(),{kind:'body',id:i})}o.over={hp:S.hp,en:A.st.energy,n:A.st.count.overload,active:A.active};B.step(60);o.over.stay=A.active;o.over.home=ring.position.length();B.step(420);o.over.again=A.active;B.up('KeyF');
  // nieblokowalne i 999
  setup();B.down('KeyF');B.step(60);G.hurt(20,front(),{blockable:false});o.unb=S.hp;H.inv=0;B.up('KeyF');
  // magazyn: limit, ten sam cios raz, skały nie ładują, zanik
  setup();B.down('KeyF');B.step(60);for(let i=0;i<5;i++)G.hurt(10,front(),{kind:'body',id:7});const s1=A.st.store;A.st.energy=100;G.hurt(20,front(),{kind:'rock'});const s2=A.st.store;for(let i=0;i<30;i++){A.st.energy=100;G.hurt(25,front(),{kind:'body',id:100+i})}const s3=A.st.store;
  // impuls zużywa magazyn
  S.lmbDown=true;B.step(1);o.store={s1,s2,s3,pulse:A.st.count.pulse,after:A.st.store,sw:F.W.ch};A.st.store=60;A.st.storeT=0;B.step(300);o.store.decay=A.st.store;B.up('KeyF');
  // ostrze: wylatuje, trafia, wraca bez przeskoku
  setup();{const m=new T.Group();G.scene.add(m);const e=F.fleet.register(m,500,{type:'freighter',hpExplicit:true,rad:40,root:true,home:false,respawn:1e12,extra:{noLock:true}});B.down('KeyF');B.step(50);let far=0,mv=0,near=1e9;const w=V(),lw=ring.getWorldPosition(V());B.btn(2,true);B.step(1);const st=A.state;for(let i=0;i<90;i++){const c=G.camera,d=V(0,0,-1).applyQuaternion(c.quaternion);if(e){e.m.position.copy(H.pos).addScaledVector(d,170)}B.step(1);ring.getWorldPosition(w);if(e)near=Math.min(near,w.distanceTo(e.m.position));mv=Math.max(mv,w.distanceTo(lw));far=Math.max(far,w.distanceTo(H.pos));lw.copy(w)}o.blade={st,near,n:F.style.targets(900).length,r:e&&F.shipRad(e),far,mv,hits:A.st.count.bladeHits,back:A.state,home:ring.position.length(),aim:S.aim};B.btn(2,false);B.up('KeyF');B.step(60)}
  // kopuła: F+Q, osłania z każdej strony i sojusznika, Q nie włącza Ducha Słońca
  setup();F.sl=80;F.spWant=false;B.down('KeyF');B.step(30);B.down('KeyQ');B.up('KeyQ');B.step(60);G.hurt(20,front(-60,20,30),{kind:'aoe'});o.dome={st:A.state,hp:S.hp,cov:A.covers(front(30)),out:A.covers(front(200)),sp:F.spWant,ic:!!A.intercept(front(300,0,80),H.pos.clone(),1,{amount:2})};B.up('KeyF');B.step(60);o.dome.end=A.state;o.dome.grow=A.fx.grow.value;B.key('KeyQ');o.dome.q=F.spWant;F.spWant=false;
  // halo i kotwica na żądanie
  setup();A.request('ASCENDANT_HALO',{owner:'x'});B.step(90);o.halo=[A.state,ring.position.z];B.down('KeyF');B.step(90);o.haloShield=[A.state,ring.position.z];B.up('KeyF');A.release('x');B.step(120);o.haloEnd=[A.state,ring.position.length()];
  A.request('GRAVITATIONAL_ANCHOR',{owner:'y'});B.step(60);o.anchor=[A.state,F.hover.holding,ring.scale.x];A.release('y');B.step(30);o.anchorEnd=F.hover.holding;
  // szybkie przełączanie: brak przeskoku i brak zawieszonego stanu
  setup();mp=ma=0;first=true;for(let i=0;i<40;i++){B.down('KeyF');run(.03+(i%7)*.06);B.up('KeyF');run(.02+(i%5)*.05)}run(1.5);o.spam={mp,ma,st:A.state,home:ring.position.length(),en:A.st.energy};
  // przerwania
  const br=o.br={};setup();B.down('KeyF');B.step(50);S.over=true;B.step(30);br.dead=A.active;S.over=false;F.respawn();S.hover=true;B.step(5);br.respawn=[ring.position.length(),A.fx.veil.visible];B.up('KeyF');
  setup();B.down('KeyF');B.step(50);const by=F.beings[0];H.pos.copy(by.g.position).add(V(0,by.d.h*.4,by.d.h*1.3+60).applyQuaternion(by.g.quaternion));B.step(3);B.key('KeyT');br.talk=!!F.talk;B.step(60);br.talkDown=[A.active,ring.position.length()];for(let i=0;i<5&&F.talk;i++)B.key('Escape');B.step(20);br.talkStill=A.active;B.up('KeyF');B.down('KeyF');B.step(40);br.talkAgain=A.active;B.up('KeyF');
  // lądowanie i start z tarczą
  setup();{const b=F.planets[0],d=V(.3,.8,.5).normalize();for(let i=0;i<4000&&b.sea!==undefined&&F.tH(b,d,true)<b.sea+.01;i++)d.set(Math.sin(i*1.7)*Math.cos(i*.31),Math.cos(i*1.3),Math.sin(i*.77)).normalize();H.pos.copy(b.ctr).addScaledVector(d,b.R*(1+F.tH(b,d,true))+200);S.hover=true;B.down('KeyF');mp=0;for(let i=0;i<400&&!F.landed;i++)B.step(1);br.land=!!F.landed;B.step(60);H.inv=0;S.hp=100;G.hurt(9,front(30,0,3),{kind:'body'});br.landUp=[A.active,ring.visible,S.hp];B.up('KeyF');B.step(90);br.landEnd=ring.visible;
   const go=()=>{const a=H.pos.clone();B.down('KeyW');B.step(60);B.up('KeyW');const r=H.pos.distanceTo(a);B.step(40);return r};br.plain=go();B.down('KeyF');B.step(40);br.walk=go();br.low=A.active;B.key('KeyE');B.step(90);br.off=[!F.landed,A.active,ring.visible];B.up('KeyF');B.step(120);br.offEnd=[ring.visible,ring.position.length(),+ring.scale.x.toFixed(2)]}
  // tarcza w dopalaczu: przejmuje sterowanie i wyhamowuje
  setup();S.hover=false;B.down('ShiftLeft');B.step(120);const vb=H.spd;B.down('KeyF');B.step(150);o.boost=[vb,H.spd,A.active];B.up('KeyF');B.step(60);o.boost.push(H.spd);B.up('ShiftLeft');
  return o});
 for(const hz of [30,60,120]){const r=R.hz[hz];
  ok(r.parry&&r.up<.36&&r.full<.75,`${hz} Hz: parada od razu, tarcza chroni po ${r.up.toFixed(3)} s, łuk zamknięty po ${r.full.toFixed(2)} s`);
  ok(r.state==='SHIELD'&&r.open>.97&&r.front>.7,`${hz} Hz: tarcza przed sylwetką (z=${r.front.toFixed(2)}), membrana ${r.open.toFixed(2)}`);
  ok(r.block===100&&r.en<80&&r.store>10&&r.hits>0,`${hz} Hz: cios z przodu zatrzymany, energia ${r.en.toFixed(0)}, magazyn ${r.store.toFixed(0)}`);
  ok(r.back<100,`${hz} Hz: cios w plecy przechodzi (HP ${r.back.toFixed(0)})`);
  ok(r.home<.02&&!r.veil&&r.end==='HOVER',`${hz} Hz: po puszczeniu dysk pod stopami (${r.home.toFixed(3)})`);
  ok(r.mp<14&&r.ma<11,`${hz} Hz: ruch obręczy ciągły (maks. ${r.mp.toFixed(1)} j.lok./s, ${r.ma.toFixed(1)} rad/s)`)}
 const f=[30,60,120].map(h=>R.hz[h].full);ok(Math.max(...f)-Math.min(...f)<.06,'czas przemiany zgodny między 30/60/120 Hz: '+f.map(x=>x.toFixed(3)));
 ok(R.tap.arc<.01&&R.tap.raise===0,'krótkie F nie podnosi tarczy');ok(R.tapParry.hp===100&&R.tapParry.n===1,'krótkie F paruje jak dotąd');ok(!R.hole.length,'przytrzymane F: brak dziury między paradą a tarczą '+R.hole);
 ok(R.wpn.every(x=>x[1]&&x[2]===100)&&R.swap,'tarcza z każdą bronią i przy zmianie broni '+JSON.stringify(R.wpn));
 ok(R.reflect>.9&&R.reflectHp===100&&R.counter>0,'idealna tarcza odbija pocisk do przodu i otwiera kontrę ('+R.reflect+')');
 ok(R.ic1?.reflect&&R.ic1.d>.9&&R.ic2===false&&R.ic3===null&&R.ic4===null,'intercept: idealnie odbija, później zatrzymuje, obok i od tyłu przepuszcza '+JSON.stringify([R.ic1,R.ic2,R.ic3,R.ic4]));
 ok(R.over.hp<100&&R.over.n===1&&!R.over.active&&!R.over.stay&&R.over.home<.05&&R.over.again,'przeciążenie: nadmiar przechodzi, dysk wraca, tarcza wstaje po odzyskaniu energii '+JSON.stringify(R.over));
 ok(R.unb<100,'cios nieblokowalny przechodzi');
 ok(R.store.s1<15&&R.store.s2===R.store.s1&&R.store.s3===100&&R.store.pulse===1&&R.store.after===0&&!R.store.sw&&R.store.decay<20,'magazyn: raz na cios, skały nie ładują, limit 100, impuls, zanik '+JSON.stringify(R.store));
 ok(R.blade.st==='ORBITAL_BLADE'&&R.blade.far>120&&R.blade.mv<40&&R.blade.hits>0&&R.blade.back==='SHIELD'&&R.blade.home>.5&&!R.blade.aim,'ostrze orbitalne '+JSON.stringify(R.blade));
 ok(R.dome.st==='SOLAR_DOME'&&R.dome.hp===100&&R.dome.cov&&!R.dome.out&&!R.dome.sp&&R.dome.ic&&R.dome.end==='HOVER'&&R.dome.grow<.05&&R.dome.q,'kopuła '+JSON.stringify(R.dome));
 ok(R.halo[0]==='ASCENDANT_HALO'&&R.halo[1]<-.4&&R.haloShield[0]==='SHIELD'&&R.haloShield[1]>.6&&R.haloEnd[1]<.05,'halo za plecami, tarcza ma pierwszeństwo, powrót '+JSON.stringify([R.halo,R.haloShield,R.haloEnd]));
 ok(R.anchor[0]==='GRAVITATIONAL_ANCHOR'&&R.anchor[1]&&R.anchor[2]>1.2&&!R.anchorEnd,'kotwica '+JSON.stringify(R.anchor));
 ok(R.spam.mp<14&&R.spam.ma<11&&R.spam.home<.03&&R.spam.st==='HOVER','40 szybkich przełączeń bez przeskoku '+JSON.stringify(R.spam));
 const b=R.br;ok(!b.dead&&b.respawn[0]<.05&&!b.respawn[1],'śmierć i odrodzenie '+JSON.stringify([b.dead,b.respawn]));ok(b.talk&&!b.talkDown[0]&&b.talkDown[1]<.05&&!b.talkStill&&b.talkAgain,'rozmowa opuszcza tarczę, F trzeba wcisnąć od nowa '+JSON.stringify([b.talk,b.talkDown,b.talkStill,b.talkAgain]));
 ok(b.land&&b.landUp[0]&&b.landUp[1]&&b.landUp[2]===100&&!b.landEnd,'lądowanie z tarczą '+JSON.stringify([b.land,b.landUp,b.landEnd]));ok(b.low&&b.walk>8&&b.walk<.8*b.plain,'na ziemi: tarcza w marszu, wolniejszy krok '+b.walk.toFixed(1)+' zamiast '+b.plain.toFixed(1));ok(b.off[0]&&b.off[1]&&b.off[2]&&b.offEnd[0]&&b.offEnd[1]<.05,'start z tarczą '+JSON.stringify([b.off,b.offEnd]));
 ok(R.boost[0]>300&&R.boost[1]<5&&R.boost[2]&&R.boost[3]>100,'dopalacz: tarcza wyhamowuje, po puszczeniu dopalacz wraca '+JSON.stringify(R.boost));
 ok(!errors.length,'bez błędów strony: '+errors.length);await close();console.log(bad?'FAIL tarcza: '+bad:'PASS tarcza');process.exit(bad?1:0)
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
