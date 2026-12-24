'use strict';
/* CHWYT: pełny cykl skały (złapanie, trzymanie, obrót, kółko, rzut w statek, dwie skały, zderzenie, pancerz) prawdziwym wejściem,
   zgodność 30/60/120 Hz, stabilność przy dt 0,1 s, jedno trafienie na rzut, limity obrażeń, poziomy, energia, powrót na orbitę bez skoku.
   node test/godlike/grawitacja/chwyt.cjs http://127.0.0.1:4173/ */
const {start,report}=require('./lib.cjs');
(async()=>{const s=await start(process.argv[2]),{ok,end}=report('chwyt');
 // każda scena osobnym wywołaniem: przeglądarka oddycha między nimi, wyniki zbierają się w Q.o
 const R={hz:{}},part=async(fn,name)=>{const t=Date.now(),r=await s.p.evaluate(fn);Object.assign(R,r);if(process.env.CZASY)console.log('… '+name,Date.now()-t,'ms')};
  // ten sam scenariusz przy trzech częstotliwościach
  await part(()=>{const {H,S}=G,{g,V}=Q,o={};o.hz={};
  let ref=null;for(const hz of [30,60,120]){Q.setup(hz);const k=ref||Q.rock(20,24,360);if(ref){k.alive=true;k.p.copy(Q.at(360));F.orbits.adopt(k);F.orbits.update(0)}ref=k;const p0=k.p.clone(),r=o.hz[hz]={s:k.s};B.down('KeyV');r.grab=g.live().slots;Q.run(.25);r.k=g.slots[0]?.k;let over=0,mv=0,last=k.p.clone(),lv=null;
   for(let i=0;i<2.5*hz;i++){B.step(1);const v=k.p.clone().sub(last).multiplyScalar(hz);if(lv)mv=Math.max(mv,v.distanceTo(lv)*hz);lv=v;last.copy(k.p);if(i===hz)r.t1=k.p.distanceTo(H.pos)}
   r.hold=k.p.distanceTo(H.pos);r.end=k.p.clone().sub(H.pos).toArray();r.acc=mv;r.energy=F.aureola.st.energy;r.halo=F.aureola.state;
   // obrót myszą: skała nadąża
   for(let i=0;i<hz;i++){B.mouse(900/hz,0);B.step(1)}Q.run(1.2);const d=k.p.clone().sub(H.pos).normalize();r.turn=d.dot(G.fwd);
   const e0=g.slots[0].dist;Q.wheel(-1);Q.run(1);r.far=g.slots[0].dist-e0;r.wpn=F.W.wpn;
   B.up('KeyV');const a=k.p.clone();B.step(1);r.jump=k.p.distanceTo(a);let j=0;last.copy(k.p);for(let i=0;i<5*hz;i++){B.step(1);j=Math.max(j,k.p.distanceTo(last)*hz);last.copy(k.p)}r.back=j;r.idle=Q.idle()}
  if(!Object.keys(o.hz).length)delete o.hz;return o},'ten sam scenariusz przy t');
  // rzut w statek
  await part(()=>{const {H,S}=G,{g,V}=Q,o={};o.hz={};
  Q.setup(60);{const e=Q.ship('fighter',900),k=Q.rock(20,23,340,-30,10),h0=F.kills,res=F.res;Q.aim(()=>k.p,1);B.down('KeyV');Q.run(1);Q.aim(()=>e.m.position,1.6);o.path=[F.grav.fx.path.visible,g.st.preview.hit];const c0=g.st.count.hit;Q.click(0);Q.run(.4);o.wing=g.live();let n=0;while(g.flying.length&&n++<400)B.step(1);
   o.throw={hits:g.st.count.hit-c0,last:g.st.last,dying:e.dying>0||e.dead>0,kills:F.kills-h0,res:F.res-res,rock:k.alive};B.up('KeyV');Q.run(1);o.throwIdle=Q.idle()}
  if(!Object.keys(o.hz).length)delete o.hz;return o},'rzut w statek');
  // cel wytrzymały: jedno trafienie na rzut
  await part(()=>{const {H,S}=G,{g,V}=Q,o={};o.hz={};
  Q.setup(60,40);{const e=Q.ship('mother',1500),k=Q.rock(40,52,420),h=F.damage.left(e);Q.aim(()=>k.p,.8);B.down('KeyV');Q.run(1.4);Q.aim(()=>e.m.position,1.6);const c0=g.st.count.hit;Q.click(0);let n=0;while((g.flying.length||g.slots[0])&&n++<700)B.step(1);o.heavy={hits:g.st.count.hit-c0,dmg:h-F.damage.left(e),last:g.st.last};B.up('KeyV');Q.run(.5)}
  if(!Object.keys(o.hz).length)delete o.hz;return o},'cel wytrzymały jedno traf');
  // dwie skały i zderzenie
  await part(()=>{const {H,S}=G,{g,V}=Q,o={};o.hz={};
  Q.setup(60,12);{const a=Q.rock(20,28,320,40),b=Q.rock(20,28,330,-60);Q.aim(()=>a.p,.7);B.down('KeyV');Q.run(.8);Q.aim(()=>b.p,.8);Q.click(2);o.second=g.live().slots;o.aim=S.aim;Q.run(1.2);const c=g.st.count.clash,sh=F.combat.rocks.stats.spawned;Q.click(2);o.smash=g.slots[0]?.mode;Q.run(1);o.clash={n:g.st.count.clash-c,alive:[a.alive,b.alive],shards:F.combat.rocks.stats.spawned-sh,live:F.combat.rocks.live,hp:S.hp,in:g.st.lastClash};B.up('KeyV');Q.run(6);o.clash.idle=Q.idle();o.clash.left=F.combat.rocks.live}
  if(!Object.keys(o.hz).length)delete o.hz;return o},'dwie skały i zderzenie');
  // pancerz: kółko do końca, przyjęcie ciosów, limit poziomu
  await part(()=>{const {H,S}=G,{g,V}=Q,o={};o.hz={};
  Q.setup(60,12);{const ks=[Q.rock(10,16,260),Q.rock(10,16,280,-40),Q.rock(10,16,280,40),Q.rock(10,16,300,0,40),Q.rock(10,16,300,0,-40)];const w=F.W.wpn;for(const k of ks){Q.aim(()=>k.p,.6);B.down('KeyV');Q.run(.6);for(let i=0;i<9;i++){Q.wheel(1);B.step(2)}B.up('KeyV');Q.run(.3)}
   o.shield={n:g.shield.length,wpn:F.W.wpn===w};Q.run(1.5);const d=g.shield.map(x=>x.b.p.distanceTo(H.pos));o.shield.r=[Math.min(...d),Math.max(...d)];o.shield.state=F.aureola.state;
   H.inv=0;const src=H.pos.clone().add(g.shield[0].b.p.clone().sub(H.pos).normalize().multiplyScalar(300));G.hurt(9,src,{kind:'projectile',id:1});o.shield.hp=S.hp;o.shield.blocked=g.st.count.blocked;
   const p0=src.clone(),p1=H.pos.clone(),ic=F.aureola.intercept(p0,p1,2,{amount:5,kind:'projectile'});o.shield.ic=!!ic&&ic.rest===0;const n0=g.shield.length;for(let i=0;i<40&&g.shield.length===n0;i++){const q=g.shield[0].b.p.clone().sub(H.pos).normalize().multiplyScalar(300).add(H.pos);H.inv=0;G.hurt(9,q,{kind:'projectile'})}o.shield.broke=n0-g.shield.length;
   // grawitacja i skała nie są przyjmowane
   H.inv=0;S.hp=100;G.hurt(9,src,{kind:'gravity',blockable:false});o.shield.grav=S.hp;S.hp=100;
   // V bez celu: rzut skałą z pancerza
   B.mouse(0,-300);Q.run(.6);for(let i=0;i<40;i++){B.mouse(0,-12);B.step(1)}const m0=g.shield.length,t0=g.st.count.throw;if(!g.pick()){B.down('KeyV');B.step(2);Q.click(0);o.shield.shot=[m0-g.shield.length,g.st.count.throw-t0];B.up('KeyV')}else o.shield.shot=['cel w kadrze'];B.key('KeyZ');Q.run(12);o.shield.idle=Q.idle();o.shield.live=g.live();o.shield.free=[S.hp,S.over,!!F.talk,F.aureola.state]}
  if(!Object.keys(o.hz).length)delete o.hz;return o},'pancerz kółko do końca pr');
  // poziomy i koszt
  await part(()=>{const {H,S}=G,{g,V}=Q,o={};o.hz={};
  Q.setup(60,0);{const k=Q.rock(36,40,360);Q.aim(()=>k.p,.4);const c=g.st.count.grab;B.down('KeyV');B.step(2);o.lv1=[g.level,g.st.count.grab-c,g.st.note];B.up('KeyV');g.load({k:12});B.step(1);B.down('KeyV');B.step(2);o.lv2=[g.level,g.live().slots];B.up('KeyV');Q.run(4)}
  if(!Object.keys(o.hz).length)delete o.hz;return o},'poziomy i koszt');
  await part(()=>{const {H,S}=G,{g,V}=Q,o={};o.hz={};
  Q.setup(60,12);{const k=Q.rock(30,40,340);Q.aim(()=>k.p,.4);F.aureola.st.energy=3;B.down('KeyV');B.step(2);o.poor=[g.live().slots,g.st.note];B.up('KeyV');F.aureola.st.energy=14;Q.run(.4);F.aureola.st.energy=14;B.down('KeyV');{let n=0;while(g.slots[0]&&n++<300)B.step(1)}o.dry=[g.live().slots,g.st.note,F.aureola.st.energy];B.up('KeyV');Q.run(5)}
  if(!Object.keys(o.hz).length)delete o.hz;return o},'');
  // krótkie V: mała skała sama przylatuje i zostaje odłożona
  await part(()=>{const {H,S}=G,{g,V}=Q,o={};o.hz={};
  Q.setup();{const k=Q.rock(14,18,420);Q.aim(()=>k.p,.4);const d0=k.p.distanceTo(H.pos);B.down('KeyV');B.step(4);B.up('KeyV');Q.run(2.2);o.tug=[d0,k.p.distanceTo(H.pos),g.st.count.yank];Q.run(5);o.tugIdle=Q.idle()}
  if(!Object.keys(o.hz).length)delete o.hz;return o},'krótkie V mała skała sama');
  // złom orbitalny
  await part(()=>{const {H,S}=G,{g,V}=Q,o={};o.hz={};
  Q.setup();{const j=F.orbits.junk.find(x=>x.alive&&x.scale>5&&x.scale<14);H.pos.copy(F.orbits.swing(j,V())).add(V(0,30,-190));H.q.identity();Q.run(.6);Q.aim(()=>F.orbits.swing(j,V()),1);B.down('KeyV');Q.run(1);const got=g.slots[0]?.b.kind;const p=j.p.clone();B.up('KeyV');Q.run(5);o.junk=[got,j.alive,Q.idle()]}
  if(!Object.keys(o.hz).length)delete o.hz;return o},'złom orbitalny');
  // rzadka klatka: dt 0,1 s przez 40 s chwytania, rzutów i pancerza
  await part(()=>{const {H,S}=G,{g,V}=Q,o={};o.hz={};
  Q.setup(10,40);{let mx=0;for(let n=0;n<8;n++){const k=Q.rock(12,40,340,n%2?20:-20);Q.aim(()=>k.p,.8);B.down('KeyV');for(let i=0;i<18;i++){B.mouse(n%2?160:-160,30);B.step(1);if(g.slots[0]?.k>=1)mx=Math.max(mx,k.p.distanceTo(H.pos))}if(n%3===0)Q.click(0);else if(n%3===1)for(let i=0;i<8;i++)Q.wheel(1);B.step(4);B.up('KeyV');B.step(6);F.aureola.st.energy=100}o.slow={max:mx,finite:Q.finite()};B.key('KeyZ');B.step(90);o.slow.idle=Q.idle();o.slow.live=g.live()}
  if(!Object.keys(o.hz).length)delete o.hz;return o},'rzadka klatka dt 01 s prz');
  // namierzanie (środkowy przycisk, F.aim) i kółko obok chwytu: przy trzymanym V kółko należy do chwytu, bez V zmienia cel; skały gracza nie są celem ani przeszkodą dla jego strzałów
  await part(()=>{const {H,S}=G,{g,V}=Q,o={};Q.setup(60,12);const e=Q.ship('fighter',900,-60),e2=Q.ship('fighter',900,90),k=Q.rock(14,17,330);const mid=()=>document.body.dispatchEvent(new MouseEvent('mousedown',{button:1,bubbles:true,cancelable:true}));
   if(F.aim.lock.o)F.aim.release();Q.aim(()=>e.m.position,.8);mid();B.step(2);const t0=F.aim.lock.o,on=!!t0;F.aim.release();Q.aim(()=>k.p,.6);B.down('KeyV');Q.run(1);Q.aim(()=>e.m.position,.8);mid();B.step(2);const t1=F.aim.lock.o,held=g.live().slots,d0=g.slots[0]?.dist,w=F.W.wpn;
   Q.wheel(-1);B.step(20);const same=F.aim.lock.o===t1,far=g.slots[0]?.dist-d0;const own=()=>G.lock.o===k||F.aim.cast(H.pos.clone(),k.p.clone().sub(H.pos).normalize(),2000)?.o===k;const ownHeld=own();for(let i=0;i<14;i++){Q.wheel(1);B.step(2)}B.up('KeyV');Q.run(.5);const sh=g.shield.length,ownShield=own();
   const free0=k.mine;B.t0=0;const t2=F.aim.lock.o,p=performance.now;F.W._wh=0;Q.wheel(1);B.step(2);o.lock={on,held,locked:!!t1,same,far,ownHeld,sh,ownShield,mine:free0,had:!!t2,wpn:F.W.wpn===w};F.aim.release();
   // własne cięcie mieczem nie rozbija pancerza ze skał
   F.W.wpn=2;F.W.cd=0;B.step(2);const sw0=F.W.hits|0;let sw=0;for(let i=0;i<3;i++){Q.click(0);for(let j=0;j<50;j++){B.step(1);if(F.W.swing>0)sw++}}o.lock.sword=[sw,g.shield.length,k.alive];F.W.wpn=0;
   B.key('KeyZ');Q.run(6);o.lock.idle=Q.idle();Q.free(e);Q.free(e2);return o},'namierzanie');
  await part(()=>({finite:Q.finite(),ms:F.grav.st.ms}),'koniec');
 const h=R.hz,near=(a,b,t)=>Math.abs(a-b)<=t;
 for(const k of [30,60,120])ok(h[k].grab===1&&h[k].k>=1&&h[k].halo==='ASCENDANT_HALO'&&h[k].hold>40&&h[k].hold<190,`${k} Hz: V łapie skałę i zawiesza ją przed dłonią`,{hold:+h[k].hold.toFixed(1),energia:+h[k].energy.toFixed(1)});
 const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));ok(dist(h[30].end,h[60].end)<4&&dist(h[60].end,h[120].end)<4,'położenie po 2,75 s jest takie samo przy 30/60/120 Hz (< 4 j.)',[+dist(h[30].end,h[60].end).toFixed(2),+dist(h[60].end,h[120].end).toFixed(2)]);
 ok(near(h[30].t1,h[120].t1,12),'droga w trakcie dochodzenia nie zależy od Hz',[h[30].t1,h[60].t1,h[120].t1].map(x=>+x.toFixed(1)));ok(near(h[30].energy,h[120].energy,1),'koszt energii nie zależy od Hz');
 for(const k of [30,60,120])ok(h[k].turn>.8&&h[k].far===26&&h[k].wpn===0&&h[k].jump<6&&h[k].back<140&&h[k].idle,`${k} Hz: skała nadąża za obrotem, kółko oddala bez zmiany broni, odłożenie bez skoku i powrót na orbitę`,{turn:+h[k].turn.toFixed(2),jump:+h[k].jump.toFixed(2),vmax:+h[k].back.toFixed(0),idle:h[k].idle});
 ok(R.path[0]&&R.path[1],'przewidywany tor widoczny i pokazuje trafienie');ok(R.throw.hits===1&&R.throw.dying&&R.throw.kills===1&&R.throw.res>0&&!R.throw.rock,'LPM: rzut niszczy myśliwiec, nagroda gracza, skała pęka',R.throw);ok(R.throwIdle,'po rzucie nic nie zostaje w chwycie');
 ok(R.heavy.hits===1&&R.heavy.dmg>9&&R.heavy.dmg<=38.3,'okręt-matka: jedno trafienie na rzut, obrażenia w limicie',R.heavy);
 ok(R.second===2&&!R.aim,'PPM łapie drugą skałę, bez wejścia w celowanie');ok(R.smash==='smash'&&R.clash.n===1&&!R.clash.alive[0]&&!R.clash.alive[1]&&R.clash.shards>8&&R.clash.live<=72,'PPM z dwiema: jedno zderzenie, obie pękają, odłamki z puli',R.clash);ok(R.clash.idle&&R.clash.left===0&&R.clash.hp===100,'po zderzeniu odłamki znikają, bohater cały');
 ok(R.shield.n===4&&R.shield.wpn,'pancerz: limit 4 na poziomie II, broń bez zmian',R.shield);ok(R.shield.r[0]>30&&R.shield.r[1]<90&&R.shield.state!=='ASCENDANT_HALO','skały krążą wokół bohatera, pierścień wolny');ok(R.shield.hp===100&&R.shield.blocked>=1&&R.shield.ic&&R.shield.broke===1,'pancerz przyjmuje pocisk i w końcu pęka');ok(R.shield.grav<100,'cios nieblokowalny przechodzi');ok(R.shield.shot[0]===1&&R.shield.shot[1]===1,'V + LPM rzuca skałą z pancerza',R.shield.shot);ok(R.shield.idle,'Z rozpuszcza pancerz');
 ok(R.lv1[0]===1&&R.lv1[1]===0&&/POZIOM|poziom/.test(R.lv1[2])&&R.lv2[0]===2&&R.lv2[1]===1,'masa zależna od poziomu',[R.lv1,R.lv2]);ok(R.poor[0]===0&&R.dry[0]===0&&R.dry[2]<8,'energia: brak chwytu bez niej, wyczerpanie puszcza skałę',[R.poor,R.dry]);
 ok(R.tug[0]>330&&R.tug[1]<170&&R.tug[2]>=1&&R.tugIdle,'krótkie V przyciąga małą skałę i ją odkłada',R.tug);ok(R.junk[0]==='junk'&&R.junk[1]&&R.junk[2],'złom orbitalny też daje się chwycić',R.junk);
 ok(R.slow.finite&&R.slow.max<700&&R.slow.idle,'dt 0,1 s: stabilnie, bez wycieków',R.slow);{const q=R.lock;ok(q.on&&q.locked&&q.held===1&&q.same&&q.far===26&&q.sh===1&&q.had&&q.wpn&&q.idle,'środkowy przycisk i kółko: namierzanie działa ze skałą w dłoni, kółko przy V nie zmienia celu ani broni',q);ok(!q.ownHeld&&!q.ownShield&&q.mine,'celownik i strzały gracza omijają jego własne skały');ok(q.sword[0]>0&&q.sword[1]===1&&q.sword[2],'miecz nie rozbija własnego pancerza',q.sword)}ok(R.finite&&R.ms<1.5,'liczby skończone, koszt klatki '+R.ms.toFixed(3)+' ms');await end(s)})().catch(e=>{console.error(e);process.exit(1)});
