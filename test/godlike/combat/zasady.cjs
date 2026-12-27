'use strict';
/* GODLIKE/COMBAT: zasady wspólnego systemu walki w prawdziwej grze (bez ?test=1, mysz i klawisze jak gracz):
   jednokrotność po id, DPS niezależny od klatek, przeszkody, lock-on, paski życia, śmierć i sprzątanie, boss.
   node test/godlike/combat/zasady.cjs http://127.0.0.1:4181/ */
const {open}=require('../../chronicle/gracz.cjs');
let fail=0,n=0;const ok=(m,c,d)=>{n++;if(!c)fail++;console.log((c?'PASS ':'FAIL ')+m+(c&&!process.env.VERBOSE?'':'  '+JSON.stringify(d)))};
const ONLY=process.env.ONLY;
(async()=>{const o=await open(process.argv[2],{w:960,h:540}),{p,errors}=o;
 const row=async(id,f,check)=>{if(ONLY&&!id.includes(ONLY))return;let r;try{r=await p.evaluate(f)}catch(e){ok(id,false,String(e).slice(0,500));return}check(r)};
 try{
  await p.evaluate(()=>{const {H,S,THREE:T}=G,V=(...a)=>new T.Vector3(...a);B.hz=60;const m=new T.Matrix4();
   const C=window.C={V,keep:null,
    look:(d,u=V(0,1,0))=>H.q.setFromRotationMatrix(m.lookAt(V(),d.clone().negate(),u)),
    sec:s=>{for(let i=0;i<Math.round(s*B.hz);i++){S.hp=100;C.keep?.();B.step()}},
    space(){C.keep=null;C.free();F.landed=F.depart=null;F.aim.release();H.pos.set(-30000,26000,-60000);H.gv.setScalar(0);H.spd=H.boost=0;S.hover=true;C.look(V(0,0,-1));F.W.wpn=0;F.W.cd=0;C.sec(.8);H.pos.set(-30000,26000,-60000);H.gv.setScalar(0);C.sec(.1)},
    held:[],free(){for(const e of C.held){e.free=false;e.vl.set(0,0,0);e.hp=undefined;F.damage.reset(e)}C.held.length=0},
    // statek w trybie bezwładnym gry, ustawiony względem bohatera; dziobem do bohatera (bez słabego punktu)
    ship(ty,at){const e=F.fleet.all().find(e=>e.type===ty&&!(e.dead>0)&&!(e.dying>0)&&!e.suck&&!C.held.includes(e)&&!e.noLock);if(!e)throw Error('brak '+ty);F.fleet.ensure(e);C.held.push(e);e.hp=undefined;F.damage.reset(e);e.m.visible=true;e.free=true;e.crip=false;e.w.set(0,0,0);e.vl.set(0,0,0);e.fp.copy(at);e.pp.copy(at);e.nom.copy(at);e.m.position.copy(at);e.m.quaternion.identity();return e},
    front:(d,x=0,y=0)=>H.pos.clone().add(V(x,y,-d)),
    ang:p=>{const d=G.camera.getWorldDirection(V());return Math.acos(Math.min(1,p.clone().sub(G.camera.position).normalize().dot(d)))*57.3},
    aimAt:(get,sec)=>{for(let i=0;i<sec*B.hz;i++){S.hp=100;C.keep?.();B.turn(get().clone().sub(G.camera.position).add(H.pos),.4);B.step()}},
    land(i){C.keep=null;C.free();F.aim.release();S.aim=false;F.life.travel(i);for(let k=0;k<900&&(F.life.trip||!F.landed);k++)B.step();F.life.hour(12);C.sec(1);if(!F.landed)throw Error('lądowanie')},
    up:()=>H.pos.clone().sub(F.landed.ctr).normalize(),
    // bohater r j. od moba, przodem do niego
    face(mob,r,a=0){const u=mob.world.clone().sub(F.landed.ctr).normalize(),d=V(1,0,0).projectOnPlane(u).normalize().applyAxisAngle(u,a);H.pos.copy(mob.world).addScaledVector(d,-r);H.gv.setScalar(0);const q=mob.world.clone().sub(H.pos).projectOnPlane(C.up()).normalize();F.hd.copy(q);C.look(q,C.up())}}});

  await row('id i DPS',()=>{C.space();const e=C.ship('transport',C.front(600)),D=F.damage,id=D.newId();const a=D.left(e);D.apply(e,{amount:2,type:'blade',id});const b=D.left(e);const again=D.apply(e,{amount:2,type:'blade',id});const c=D.left(e);D.apply(e,{amount:2,type:'blade',id:D.newId()});const d=D.left(e);
    const dps=[30,60,120].map(hz=>{e.hp=undefined;D.reset(e);const h=D.left(e);for(let i=0;i<hz;i++)D.apply(e,{dps:6,dt:1/hz,type:'light'});return +(h-D.left(e)).toFixed(3)});e.hp=undefined;e.invuln=true;const h=D.left(e);const imm=D.apply(e,{amount:5}).type;const same=D.left(e)===h;e.invuln=false;return {one:a-b,again:!!again,two:b-c,three:c-d,dps,imm,same}},
   r=>{ok('ten sam atak (id) rani cel raz, nowy atak ponownie',Math.abs(r.one-2)<1e-6&&!r.again&&r.two===0&&Math.abs(r.three-2)<1e-6,r);ok('obrażenia ciągłe: 6/s przy 30, 60 i 120 Hz',r.dps.every(x=>Math.abs(x-6)<.02),r);ok('nietykalny cel nie traci życia i zgłasza „immune”',r.imm==='immune'&&r.same,r)});

  await row('pancerz i tarcza',()=>{C.space();const D=F.damage,f=C.ship('freighter',C.front(1500)),m=C.ship('mother',C.front(9000)),R={};let s=D.state(f);R.f0=[s.hp,s.armor];const t=[];for(let i=0;i<6;i++){t.push(D.apply(f,{amount:3,type:'blade',point:f.m.position}).type)}s=D.state(f);R.f1=[+s.hp.toFixed(2),s.armor];R.t=t;
    D.apply(m,{amount:6,type:'blade',point:m.m.position});R.m1=D.state(m).shield;C.sec(4);R.m2=D.state(m).shield;C.sec(12);R.m3=D.state(m).shield;
    const w=C.ship('cutter',C.front(700));const back=w.m.position.clone().add(C.V(0,0,-F.fleet.rad(w))),fr=w.m.position.clone().add(C.V(0,0,F.fleet.rad(w)));R.weak=D.apply(w,{amount:1,type:'bolt',point:back}).type;R.w=+D.left(w).toFixed(2);R.norm=D.apply(w,{amount:1,type:'bolt',point:fr}).type;R.n=+D.left(w).toFixed(2);return R},
   r=>{ok('frachtowiec: pancerz schodzi pierwszy, pęka, potem kadłub',r.f0[1]===9.8&&r.f1[1]===0&&Math.abs(r.f1[0]-11.8)<1e-6&&r.t.join()==='armor,armor,armor,break,hit,hit',r);ok('okręt-matka: tarcza wraca dopiero po przerwie w ostrzale',Math.abs(r.m1-8)<1e-6&&r.m2===r.m1&&r.m3===14,r);ok('rufa statku: słaby punkt ×1,5, dziób zwykłe trafienie',r.weak==='weak'&&r.norm==='hit'&&Math.abs(r.w-7.5)<.01&&Math.abs(r.n-6.5)<.01,r)});

  await row('jeden klik',()=>{C.space();const e=C.ship('fighter',C.front(500)),R={};F.W.wpn=1;C.aimAt(()=>e.m.position,1);B.btn(2,true);C.aimAt(()=>e.m.position,.6);const h=F.damage.left(e);B.btn(0,true);B.step(3);B.btn(0,false);C.aimAt(()=>e.m.position,.8);B.btn(2,false);R.left=F.damage.left(e);R.h=h;R.alive=!(e.dying>0||e.dead>0);return R},
   r=>ok('jeden strzał z łuku rani myśliwiec, ale go nie usuwa',r.alive&&r.left<r.h&&r.left>r.h-4,r));

  await row('zasłony: statek i planeta',()=>{C.space();const near=C.ship('cutter',C.front(500)),far=C.ship('transport',C.front(1100)),R={};C.aimAt(()=>far.m.position,.6);const n0=F.damage.left(near),f0=F.damage.left(far);R.lock=G.lock.o===near;B.btn(2,true);B.btn(0,true);C.aimAt(()=>far.m.position,.5);B.btn(0,false);B.btn(2,false);C.aimAt(()=>far.m.position,.4);R.near=n0-F.damage.left(near);R.far=f0-F.damage.left(far);
    const b=F.planets[1];C.space();const pos=b.ctr.clone().add(C.V(0,0,b.R*1.5));C.keep=()=>{G.H.pos.copy(pos);G.H.spd=0;G.H.gv.setScalar(0)};C.look(C.V(0,0,-1));C.sec(.8);const e=C.ship('fighter',b.ctr.clone().add(C.V(0,0,-b.R*1.4)));C.aimAt(()=>e.m.position,.8);R.p=!!G.lock.p;R.clear=F.aim.clear(G.camera.position,e.m.position,e);B.btn(1,true);B.btn(1,false);R.locked=!!F.aim.lock.o;F.vitals.mark(e);C.sec(.6);R.bar=F.vitals.has(e);return R},
   r=>{ok('pocisk zatrzymuje się na bliższym wrogu',r.lock&&r.near>0&&r.far===0,r);ok('planeta zasłania cel: brak celu, lock-onu i paska',!r.p&&!r.clear&&!r.locked&&!r.bar,r)});

  await row('lock-on',()=>{C.space();const R={},a=C.ship('fighter',C.front(1500,260,60)),b=C.ship('cutter',C.front(1500,700,0));C.keep=()=>{G.H.spd=0;G.H.gv.setScalar(0)};C.sec(.2);const w0=F.W.wpn;R.a0=+C.ang(a.m.position).toFixed(1);B.btn(1,true);B.btn(1,false);R.first=F.aim.lock.o===a;C.sec(.25);R.a25=+C.ang(a.m.position).toFixed(1);C.sec(1.6);R.a1=+C.ang(a.m.position).toFixed(2);
    a.vl.set(90,0,0);C.sec(2);R.track=+C.ang(a.m.position).toFixed(2);a.vl.set(0,0,0);R.mark=+getComputedStyle(F.vitals.marker).opacity;R.rets=document.querySelectorAll('#ret').length;
    const cv=document.getElementById('c');const t0=performance.now();cv.dispatchEvent(new WheelEvent('wheel',{deltaY:100,bubbles:true}));R.sw=F.aim.lock.o===b;R.wpn=F.W.wpn===w0;C.sec(1.6);R.b=+C.ang(b.m.position).toFixed(2);
    // ruch myszy ma pierwszeństwo: gracz odciąga celownik
    for(let i=0;i<20;i++){B.mouse(-18,0);B.step()}R.pull=+C.ang(b.m.position).toFixed(1);C.sec(1.8);R.back=+C.ang(b.m.position).toFixed(2);
    B.btn(1,true);B.btn(1,false);R.off=!F.aim.lock.o;return R},
   r=>{ok('środkowy przycisk łapie cel najbliżej celownika i łagodnie sprowadza kamerę',r.first&&r.a0>5&&r.a25>1.2&&r.a1<.6&&r.track<4,r);ok('kółko przy lock-onie zmienia cel, nie broń',r.sw&&r.wpn&&r.b<.6,r);ok('ruch myszy wygrywa z lock-onem, potem powrót; drugi przycisk zwalnia',r.pull>8&&r.back<1&&r.off,r);ok('jeden celownik, znacznik lock-onu widoczny',r.rets===1&&r.mark>.6,r)});
  await p.waitForTimeout(150);
  await row('kółko bez lock-onu',()=>{C.space();const w=F.W.wpn;document.getElementById('c').dispatchEvent(new WheelEvent('wheel',{deltaY:100,bubbles:true}));return {w,now:F.W.wpn}},r=>ok('kółko bez lock-onu zmienia broń jak dotąd',r.now===(r.w+1)%4,r));

  await row('pasek statku',()=>{C.space();const e=C.ship('transport',C.front(700)),R={};C.keep=()=>{G.H.spd=0;G.H.gv.setScalar(0)};C.aimAt(()=>e.m.position,.8);const g=()=>F.vitals.visible().find(x=>x.o===e);R.full=g()?.h;F.damage.apply(e,{amount:9,type:'blade',point:e.m.position,dir:C.V(0,0,-1)});B.step(4);const s=F.damage.state(e);R.h=g()?.h;R.real=s.hp/s.hpMax;R.trail0=g()?.trail;C.sec(1.6);R.trail1=g()?.trail;
    const el=F.vitals.pool.find(x=>x.o===e).el.getBoundingClientRect(),q=e.m.position.clone().project(G.camera);R.dx=Math.abs(el.x+el.width/2-(q.x*.5+.5)*innerWidth);R.above=el.bottom<(.5-q.y*.5)*innerHeight+2;F.damage.apply(e,{amount:99,type:'blade',point:e.m.position});B.step(3);R.dead=g()?.h;C.sec(1.5);R.gone=!F.vitals.has(e);R.debris=F.fleet.debris.length;return R},
   r=>{ok('pasek statku = stan z F.damage, ślad ubytku opóźniony i dogania',r.full===1&&Math.abs(r.h-r.real)<1e-6&&r.h<.6&&r.trail0>.95&&Math.abs(r.trail1-r.h)<.02,r);ok('pasek nad celem, po śmierci pusty i znika; statek zostawia szczątki',r.dx<12&&r.above&&r.dead===0&&r.gone&&r.debris>0,r)});

  await row('ziemia',()=>{const R={},Z=()=>F.life.zone;let hs=null,ps=null;for(const i of [0,1,2]){C.land(i);hs=Z().people.filter(o=>!o.person&&o.hostile&&o.hp>0&&o.world);ps=Z().people.filter(o=>!o.person&&!o.hostile&&o.hp>0&&o.world);if(hs.length>1&&ps.length)break}
    const pa=ps[0];C.face(pa,24);C.sec(.6);R.passive=F.vitals.has(pa);
    const a=hs[0];
    // cios ma daleki zasięg i trafia wroga najbliższego środka cięcia: drugi drapieżnik 40-50 j. za pierwszym zbiera ciosy (w ead6ed9 tak samo).
    // Wiersz bada jednego, więc pozostałe stoją z boku, poza linią
    const ST=B.step;B.step=(n=1,...q)=>{for(let i=0;i<n;i++){hs.forEach((o,j)=>{if(o!==a&&o.hp>0){o.x=a.x-300-j*20;o.z=a.z+200}});ST.call(B,1,...q)}};C.keep=()=>{a.cool=9;a.warn=0;C.face(a,11)};C.sec(.5);const p0=a.world.clone();B.btn(0,true);B.step(2);B.btn(0,false);let stun=0,moved=0;C.keep=()=>{a.cool=Math.max(a.cool,.2)};for(let i=0;i<30;i++){B.step();stun=Math.max(stun,a.stun||0)}R.hp=a.hp;R.stun=stun;R.barA=F.vitals.has(a);R.alive=a.hp>0;
    // dobicie zwykłymi cięciami
    C.keep=()=>{if(a.hp>0){a.cool=9;a.warn=0;C.face(a,11)}};let cuts=1;for(;cuts<9&&a.hp>0;cuts++){B.btn(0,true);B.step(2);B.btn(0,false);C.sec(.55)}R.cuts=cuts;C.keep=null;const rig=a.rig;C.sec(1.2);R.rig=!!a.rig&&a.rig===rig&&a.rig.obj.visible&&!!a.rig.obj.parent;const u=C.V(0,1,0);if(a.rig?.own){ /* własne ciało kładzie się klipem, więc przechył mierzą biodra względem postawy spoczynkowej */ const w=o=>{let q=o.quaternion.clone();for(let n=o.parent;n&&n!==a.rig.obj&&n!==F.cast.beast.lib.scene;n=n.parent)q.premultiply(n.quaternion);return q};u.applyQuaternion(w(a.rig.obj.getObjectByName('Hips')).multiply(w(F.cast.beast.lib.scene.getObjectByName('Hips')).invert()))}else u.applyQuaternion(a.rig?.obj.quaternion||C.look);R.tilt=+(Math.acos(Math.min(1,u.y))*57.3).toFixed(0);C.sec(8);R.stay=!!a.rig;C.sec(10);R.freed=!a.rig;B.step=ST;R.bodies=F.deaths.bodies.length;
    for(const e of [...hs.slice(1)])F.damage.apply(e,{amount:50,type:'blade'});R.max=F.deaths.bodies.length;return R},
   r=>{ok('brak paska nad biernym zwierzęciem',!r.passive,r);ok('drapieżnik: pierwszy cios rani i wstrząsa, pasek się pokazuje',r.alive&&r.hp<3&&r.stun>0&&r.barA,r);ok('drapieżnik ginie po 3–6 cięciach, ciało przewraca się i leży',r.cuts>=3&&r.cuts<=6&&r.rig&&r.tilt>70&&r.tilt<100,r);ok('ciało zostaje ok. 14 s, potem model wraca do puli',r.stay&&r.freed&&r.bodies===0&&r.max<=12,r)});

  await row('ściana',()=>{const Z=F.life.zone,{H,THREE:T}=G,b=F.landed,col=b.col,R={n:col.length/5};let k=-1;for(let i=0;i<col.length;i+=5)if(col[i+3]>=6){k=i;break}if(k<0)return {brak:true};
    const mob=Z.people.find(o=>!o.person&&o.hp>0&&o.world);if(!mob)return {mob:false};const c=new T.Vector3(col[k],col[k+1],col[k+2]),u=c.clone().sub(b.ctr).normalize(),d=new T.Vector3(1,0,0).projectOnPlane(u).normalize(),r=col[k+3];
    const a=c.clone().addScaledVector(d,-(r+14)).addScaledVector(u,4),z=c.clone().addScaledVector(d,r+8).addScaledVector(u,4);R.los=F.aim.clear(a,z,mob);const h=mob.hp;mob.world.copy(z);const p=a.clone(),v=d.clone().multiplyScalar(24);let hit=false;for(let i=0;i<5&&!hit;i++){const q=p.clone();p.add(v);hit=F.shotHit(p,7,q)}R.stopped=hit;R.kind=F.aim.hit.kind;R.same=mob.hp===h;R.past=p.distanceTo(z);return R},
   r=>ok('ściana budynku zatrzymuje pocisk i linię wzroku',!r.los&&r.stopped&&r.kind==='wall'&&r.same,r));

  await row('płaszczka',()=>{const R={};let o=null;for(const i of [0,1,2]){C.land(i);o=F.life.zone.sky.actors.find(o=>o.hostile&&o.hp>0);if(o)break}F.damage.apply(o,{amount:3,type:'bolt'});R.one=o.hp>0;F.damage.apply(o,{amount:9,type:'bolt',dir:C.V(1,0,0)});R.vis0=o.m.visible;const y0=o.m.position.y;C.sec(4);R.drop=+(y0-o.m.position.y).toFixed(0);R.gap=+(o.m.position.y-o.dth.gy).toFixed(1);R.vis1=o.m.visible;C.sec(12);R.vis2=o.m.visible;return R},
   r=>ok('płaszczka spada na ziemię, leży i znika po czasie',r.one&&r.vis0&&r.drop>5&&r.gap<1.6&&r.vis1&&!r.vis2,r));

  await row('bestia i boss',()=>{C.space();const R={},be=F.beasts.find(b=>!b.boss&&!b.encounter);C.keep=()=>{G.H.pos.copy(be.bh.ctr).add(C.V(0,0,be.bh.Rs*5));G.H.spd=0;G.H.gv.setScalar(0)};for(let i=0;i<1200&&be.state!=='circle';i++){C.keep();G.S.hp=100;B.step()}R.st=be.state;for(let i=0;i<9;i++)F.damage.apply(be,{amount:2.1,type:'blade',point:be.pos});R.dead=be.state;R.vis=be.g.visible;const s0=be.g.scale.x;C.sec(1.5);R.vis1=be.g.visible;C.sec(4);R.vis2=be.g.visible;
    R.big=[30,60,120].map(hz=>{C.keep=null;C.space();B.hz=hz;F.summonBoss(C.front(2600),900);const b=F.boss;b.fin=true;b.nm='SERCE PUSTKI';b.hp=b.max=320;const pos=G.H.pos.clone();C.keep=()=>{G.H.pos.copy(pos);G.H.spd=0;G.H.gv.setScalar(0)};C.sec(3.4);F.W.wpn=1;F.W.cd=0;const h=b.hp;B.btn(2,true);B.btn(0,true);C.aimAt(()=>b.pos,3);B.btn(0,false);C.aimAt(()=>b.pos,2.5);B.btn(2,false);const w=parseFloat(document.getElementById('bh').style.width),q={lost:+(h-b.hp).toFixed(2),bar:Math.abs(w-b.hp/b.max*100)<.6,txt:document.querySelector('#boss .st').textContent};b.fin=false;b.hp=.5;F.damage.apply(b,{amount:9,type:'blade'});q.rozpad=b.g.visible&&!!b.g.parent;C.sec(5);q.gone=!b.g.parent;return q});B.hz=60;return R},
   r=>{ok('bestia: ciało nie znika od razu, rozpada się ok. 4 s',r.st==='circle'&&r.dead==='dead'&&r.vis&&r.vis1&&!r.vis2,r);ok('naładowana strzała trafia bossa raz, tak samo przy 30/60/120 Hz; pasek = stan',r.big.every(q=>q.lost===24&&q.bar&&q.rozpad&&q.gone),r.big)});

  await row('Lewiatan',()=>{C.space();const e=F.leviathan.qaFight(2);if(!e)return {brak:1};const b=F.boss,h=G.H.pos.clone();C.keep=()=>{G.H.pos.copy(h);G.H.spd=0;G.H.gv.setScalar(0);G.H.inv=9};C.sec(1);const st=()=>document.querySelector('#boss .st').textContent;const R={t:st(),n:document.querySelectorAll('#boss .pl s').length,plates:e.plates.length};const q=e.plates.find(q=>q.hp>0);R.up=e.plates.filter(q=>q.hp>0).length;if(q){q.hp=0}C.sec(.3);R.t2=st();R.x=document.querySelectorAll('#boss .pl s.x').length;R.down=e.plates.filter(q=>q.hp<=0).length;const h0=b.hp;F.damage.apply(b,{amount:3,type:'blade',point:b.pos});R.lost=h0-b.hp;C.sec(.4);R.bar=Math.abs(parseFloat(document.getElementById('bh').style.width)-b.hp/b.max*100)<.6;e.cancel();C.sec(.2);return R},
   r=>ok('Lewiatan: faza, płyty i rdzeń na pasku zgodne z walką',/^FAZA II/.test(r.t)&&r.n===r.plates&&r.n>0&&r.x===r.down&&/RDZEŃ/.test(r.t2)&&r.lost>0&&r.bar,r));

  await row('przełączniki',()=>{C.space();const R={},e=C.ship('cutter',C.front(500));C.keep=()=>{G.H.spd=0;G.H.gv.setScalar(0)};C.aimAt(()=>e.m.position,.8);const n=()=>F.combat.read.stats.shown;F.vitals.set('nums',false);const a=n();F.damage.apply(e,{amount:1,point:e.m.position});R.off=n()-a;F.vitals.set('nums',true);F.damage.apply(e,{amount:1,point:e.m.position});R.on=n()-a;F.vitals.set('bars',false);C.sec(.6);R.bars=F.vitals.visible().length;F.vitals.set('bars',true);C.sec(.6);R.bars2=F.vitals.visible().length;R.btn=document.querySelectorAll('[data-vit]').length;R.mem=JSON.parse(localStorage.getItem('mer_vitals_v1'));return R},
   r=>ok('panel P/O: liczby obrażeń i paski wyłączalne, zapamiętane',r.off===0&&r.on>=1&&r.bars===0&&r.bars2>0&&r.btn===2&&r.mem.nums===true,r));
  ok('bez błędów strony',errors.length===0,errors);
 }finally{await o.close()}
 console.log(fail?'FAILED '+fail+' / '+n:'ALL PASS '+n);process.exit(fail||!n?1:0)})().catch(e=>{console.error(e);process.exit(1)});
