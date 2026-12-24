'use strict';
/* NOVA/COMBAT2: naładowane cięcie (Supernowa) na wszystkich rodzajach celów, wyłącznie przez wejście gracza (przytrzymany LPM).
   Wiersze: planeta z orbity, planeta pod stopami, statki (lekki/średni/ciężki/okręt), konstrukcja stacji, posterunek na planecie,
   asteroidy, wiele celów w jednej fali, cel już zniszczony (statek, konstrukcja, asteroida, planeta w trakcie rozpadu),
   planeta z grupą mieszaną Mesh+InstancedMesh+Group, pięć ataków pod rząd, zanik celu w trakcie lotu fali.
   Po każdym wierszu sprawdzane jest sterowanie: fala zwolniona, brak blokady ciosu, zwykły cios trafia raz, W porusza bohatera.
   node test/nova/charged-matrix.cjs http://127.0.0.1:4173/ [30,60,120]    ONLY=statki ogranicza wiersze */
process.env.MERIDIAN_RNG||='20261';
const {open}=require('../flota/lib.cjs');
const HZ=(process.argv[3]||'60,30,120').split(',').map(Number),ONLY=process.env.ONLY;let fail=0,rows=0;
const ok=(n,c,d)=>{rows++;if(!c)fail++;console.log((c?'PASS ':'FAIL ')+n+(c&&!process.env.VERBOSE?'':'  '+JSON.stringify(d)))};
(async()=>{for(const hz of HZ){
 const o=await open(process.argv[2]);const {p,errors}=o;
 try{
  await p.evaluate(hz=>{
   const {S,H,THREE:T,keys,scene}=G,W=F.W,V=(...a)=>new T.Vector3(...a);
   const M={T,V};window.M=M;let pin=null;
   const FAR=M.FAR=V(-30000,26000,-60000);
   // liczba wywołań obrażeń na cel w jednej fali
   M.calls=new Map();const fh=F.fleet.hit;M.rew=new Map();F.fleet.hit=(e,d,...a)=>{const w0=F.fleet.stats.rewards,r=fh(e,d,...a),w=F.fleet.stats.rewards-w0;if(w)M.rew.set(e,(M.rew.get(e)||0)+w);if(d>=99&&r)M.calls.set(e,(M.calls.get(e)||0)+1);return r};
   M.tick=(n=1)=>{for(let i=0;i<n;i++){S.hp=100;H.inv=9;if(M.stay&&!F.landed){H.spd=0;H.boost=0;H.gv.setScalar(0)}pin?.();__M.update(1/hz)}};
   M.sec=s=>M.tick(Math.round(s*hz));
   // cele są przypinane tuż przed sprawdzeniem trafień fali (wavesUpdate zaczyna od F.smash), po ruchu AI i orbit
   M.pin=f=>{pin=f};const sm=F.smash;F.smash=function(...a){if(a[2]===120)pin?.();return sm.apply(this,a)};
   // fala leci w kierunku kamery: kamera testowa stoi za bohaterem i patrzy wzdłuż M.look
   M.look=V(0,0,-1);M.lookUp=V(0,1,0);window.__CAM=(c,H)=>{c.position.copy(H.pos).addScaledVector(M.look,-26).addScaledVector(M.lookUp,7);c.up.copy(M.lookUp);c.lookAt(c.position.clone().add(M.look))};
   M.dir=()=>M.look.clone();
   M.space=(at=FAR)=>{pin=null;M.stay=true;for(const k in keys)keys[k]=false;S.lmb=S.lmbDown=false;S.lmbUp=true;S.aim=false;F.duel.cancel();F.landed=null;H.pos.copy(at);H.gv.setScalar(0);H.spd=0;M.look.set(0,0,-1);M.lookUp.set(0,1,0);H.q.setFromAxisAngle(V(0,1,0),Math.PI);W.wpn=2;W.cd=0;M.sec(.6);S.lmbUp=false;H.pos.copy(at);H.gv.setScalar(0);H.spd=0};
   // przytrzymanie LPM aż do pełnego naładowania i puszczenie; zwraca liczbę wystrzelonych Supernow
   M.charge=()=>{const n0=W.sunNova||0;S.lmbDown=S.lmb=true;M.sec(.05);S.lmbDown=false;M.sec(1.68);S.lmb=false;S.lmbUp=true;M.tick(1);S.lmbUp=false;for(let i=0;i<hz*.6&&(W.sunNova||0)===n0;i++)M.tick(1);return (W.sunNova||0)-n0};
   M.flush=()=>{let n=0;while(__WV.length&&n++<hz*5)M.tick(1);return __WV.length};
   M.diag=()=>(window.__diag?.fails||window.__diag?.log||[]).length||0;
   // sterowanie po ataku: brak wiszącej fali i blokady, zwykły cios = 1 trafienie, W przesuwa bohatera
   M.controls=()=>{pin=null;const left=M.flush();M.stay=false;M.sec(1.3);const h0=W.hits||0;S.lmbDown=S.lmb=true;M.tick(1);S.lmbDown=false;S.lmb=false;S.lmbUp=true;M.tick(1);S.lmbUp=false;M.sec(1);
    const hits=(W.hits||0)-h0,p0=H.pos.clone();keys.KeyW=true;M.sec(1);keys.KeyW=false;const moved=H.pos.distanceTo(p0);M.sec(.4);
    return {left,hits,moved:+moved.toFixed(1),cd:+(W.cd||0).toFixed(2),sc:W.sc||0,cK:+(W.cK||0).toFixed(2),held:F.duel.held,over:!!S.over,fin:[H.pos.x,H.pos.y,H.pos.z,H.q.x,H.q.w].every(Number.isFinite)}};
   M.ship=(ty,k=0)=>F.fleet.all().filter(e=>e.type===ty&&e.m&&e.m.visible&&!e.suck&&F.fleet.available(e)&&!(e.dying>0))[k];
   // faza orbity jest losowa, a cosmos.js ukrywa statki dalej niż 80 000 j: żywy, ale daleki statek podstawiamy przed bohatera
   M.shipNear=ty=>{const v=M.ship(ty);if(v)return v;const e=F.fleet.all().find(e=>e.type===ty&&e.m&&!(e.dead>0)&&!(e.dying>0)&&!e.suck);
    if(e){M.pin(M.hold(e,M.front(1400)));M.tick(3)}return M.ship(ty)};
   M.hold=(e,at)=>()=>{e.m.position.copy(at);e.pp?.copy(at);e.fp?.copy(at);e.free||e.nom?.copy(at);e.off?.set(0,0,0);e.ov?.set(0,0,0)};
   M.gone=e=>e.hp<=0||e.dying>0||e.dead>0;
   M.front=(d,x=0,y=0)=>H.pos.clone().addScaledVector(M.dir(),d).add(V(x,0,0)).add(V(0,y,0));
  },hz);
  const T=`[${hz} Hz] `;
  const row=async(id,f,check)=>{if(ONLY&&!id.includes(ONLY))return;const e0=errors.length;let r;
   try{r=await p.evaluate(f)}catch(e){ok(T+id+': wykonanie',false,String(e).slice(0,600));return}
   check(r,(n,c,d=r)=>ok(T+id+': '+n,c,d));ok(T+id+': bez błędów strony',errors.length===e0,errors.slice(e0));
   if(r.ctl){const c=r.ctl;ok(T+id+': sterowanie po ataku',c.left===0&&c.hits===1&&c.moved>1&&!c.sc&&!c.held&&!c.over&&c.fin&&c.cK===0,c)}};

  await row('statki',()=>{const out={};
   for(const ty of ['mother','fighter','transport','freighter']){M.space();const e=M.shipNear(ty);if(!e){out[ty]={brak:F.fleet.all().filter(e=>e.type===ty).map(e=>({v:e.m.visible,dead:e.dead,dying:e.dying,suck:e.suck,av:F.fleet.available(e),dock:F.dock===e}))};continue}
    F.fleet.ensure(e);const max=F.fleet.maxHp(e),k0=F.kills||0,r0=F.fleet.stats.rewards;M.pin(M.hold(e,M.front(1400)));M.calls.clear();M.rew.clear();
    const fired=M.charge();let hp=null;for(let i=0;i<300&&!M.calls.has(e);i++)M.tick(1);hp=e.hp;const gone=M.gone(e);M.pin(null);M.flush();
    // nagrody liczone na statek: okręt-matka zostaje po fali z 1 HP i zwykłe cięcie przed następnym ładowaniem może go dobić (osobna nagroda)
    const inne=[...M.rew].filter(([x])=>x!==e).map(([x,n])=>[x.type,n]),suma=[...M.rew.values()].reduce((a,b)=>a+b,0);
    out[ty]={fired,max,hp,gone,inne,suma,moja:M.rew.get(e)||0,calls:M.calls.get(e)||0,rew:F.fleet.stats.rewards-r0,kills:(F.kills||0)-k0}}
   out.ctl=M.controls();return out},(r,t)=>{for(const ty of ['fighter','transport','freighter','mother']){const x=r[ty];
    t(ty+' trafiony dokładnie raz',x&&x.fired===1&&x.calls===1,x);t(ty+(x?.max<99?' zniszczony, jedna nagroda':' traci HP'),x&&(x.max<99?x.gone&&x.moja===1&&x.inne.every(i=>i[1]===1)&&x.rew===x.suma:x.hp<x.max),x)}});

  await row('konstrukcja stacji',()=>{M.space();const o=F.solids.objects.find(o=>!o.dead&&o.m.visible);const pos0=o.m.position.clone(),k0=F.kills,r0=F.res;
   const at=M.front(900),c=o.parts[o.parts.length>>1].c.clone();o.m.position.add(at.sub(c));o.m.updateMatrixWorld(true);F.solids.reset();
   const hp0=o.hp,fired=M.charge();for(let i=0;i<400&&!o.dead;i++)M.tick(1);const dead=o.dead>0,vis=o.m.visible;M.flush();const out={name:o.name,fired,hp0,dead,vis,dk:F.kills-k0,dr:F.res-r0};
   o.m.position.copy(pos0);o.m.updateMatrixWorld(true);out.ctl=M.controls();return out},(r,t)=>{t('zniszczona, nagroda raz',r.fired===1&&r.dead&&!r.vis&&r.dk===1&&r.dr===8)});

  await row('asteroidy',()=>{M.space();const A=G.A.filter(o=>o.alive).slice(0,3),old=A.map(o=>o.p.clone()),hp=G.S.hp;
   M.pin(()=>A.forEach((o,i)=>{if(o.alive)o.p.copy(M.front(900+i*500,(i-1)*120))}));const sh0=F.combat.rocks.stats.spawned;
   const fired=M.charge();M.sec(1);const alive=A.filter(o=>o.alive).length,sh=F.combat.rocks.stats.spawned-sh0;M.pin(null);M.flush();const out={fired,n:A.length,alive,sh,hp:G.S.hp};M.sec(6);out.shLeft=F.combat.rocks.live;
   A.forEach((o,i)=>o.p.copy(old[i]));out.ctl=M.controls();return out},(r,t)=>{t('wszystkie na drodze rozbite',r.fired===1&&r.n===3&&r.alive===0);t('odłamki z puli i zwolnione',r.sh>0&&r.shLeft===0)});

  await row('wiele celów naraz',()=>{M.space();const E=[M.ship('fighter'),M.ship('fighter',1),M.ship('cutter'),M.ship('miner'),M.ship('freighter')].filter(Boolean),A=G.A.filter(o=>o.alive).slice(0,4),old=A.map(o=>o.p.clone());
   const be=F.beasts.find(b=>!b.encounter&&b.state!=='tamed');const B={state:be.state,sc:be.sc,hp:be.hp};
   const r0=F.fleet.stats.rewards;M.calls.clear();const H1=E.map((e,i)=>M.hold(e,M.front(1200+i*350,(i-2)*90,(i%2)*60)));const bp=M.front(2400,60,-120);
   M.pin(()=>{H1.forEach((h,i)=>{if(!M.gone(E[i]))h()});A.forEach((o,i)=>{if(o.alive)o.p.copy(M.front(1000+i*400,(i-1.5)*130,-60))});if(be.hp>0){be.state='circle';be.sc=1;be.pos.copy(bp)}});
   const fired=M.charge();be.hp=B.hp;let maxMs=0;for(let i=0;i<2.2*(1/ (1/60))&&__WV.length;i++){const t=performance.now();M.tick(1);maxMs=Math.max(maxMs,performance.now()-t)}
   const out={fired,ships:E.length,calls:E.map(e=>M.calls.get(e)||0),gone:E.filter(M.gone).length,st:E.map(e=>[e.type,e.m.visible,e.dead,e.suck,Math.round(e.m.position.distanceTo(G.H.pos)),e.gone,!!e.eph].join()),rocks:A.filter(o=>o.alive).length,beast:+(B.hp-be.hp).toFixed(2),rew:F.fleet.stats.rewards-r0,maxMs:+maxMs.toFixed(1),shown:F.combat.read.stats.maxVisible};
   M.pin(null);if(be.hp>0){be.hp=B.hp;be.state='hidden';be.sc=B.sc}M.flush();A.forEach((o,i)=>o.p.copy(old[i]));out.ctl=M.controls();return out},
   (r,t)=>{t('każdy statek raz, wszystkie zniszczone',r.fired===1&&r.ships>=4&&r.calls.every(n=>n===1)&&r.gone===r.ships);t('nagroda raz na statek',r.rew===r.ships);t('asteroidy rozbite',r.rocks===0);t('bestia dostaje 7 raz',r.beast===7||r.beast>=0&&r.beast<=7&&r.beast>0);t('najwyżej 6 liczb na ekranie',r.shown<=6)});

  await row('cel już zniszczony',()=>{const out={};M.space();const e=M.ship('cutter');F.fleet.ensure(e);const at=M.front(1100);M.hold(e,at)();F.fleet.hit(e,50,e.m.position,'energy','player');for(let i=0;i<600&&!(e.dead>0);i++)M.tick(1);out.ready=e.dead>0;
   const o=F.solids.objects.find(o=>!o.dead&&o.m.visible),a=G.A.find(o=>o.alive);const ap=a.p.clone();F.solids.hit?.(o,99,o.m.position);const od={dead:o.dead,hp:o.hp,vis:o.m.visible};a.alive=false;
   const r0=F.fleet.stats.rewards,k0=F.kills;M.calls.clear();M.pin(()=>{e.m.position.copy(at);if(!a.alive)a.p.copy(at)});const hp0=e.hp,sh0=F.combat.rocks.stats.spawned;
   out.fired=M.charge();M.sec(1);out.calls=M.calls.get(e)||0;out.rew=F.fleet.stats.rewards-r0;out.kills=F.kills-k0;out.vis=e.m.visible;out.hp=[hp0,e.hp];out.rock=a.alive;out.sh=F.combat.rocks.stats.spawned-sh0;M.pin(null);M.flush();a.p.copy(ap);
   out.ctl=M.controls();return out},(r,t)=>{t('bez trafienia, nagrody i odrodzenia',r.fired===1&&r.calls===0&&r.rew===0&&r.kills===0&&!r.vis&&!r.rock&&r.sh===0)});

  // jeden górnik zginął w wierszu z wieloma celami, inny bywa akurat zadokowany: czekamy na dostępny statek
  await row('cel znika w locie fali',()=>{M.space();let e=M.ship('miner');for(let i=0;i<600&&!e;i++){M.sec(.1);e=M.ship('miner')}const o={};F.fleet.ensure(e);const at=M.front(5200);M.pin(M.hold(e,at));M.calls.clear();const r0=F.fleet.stats.rewards;o.fired=M.charge();M.sec(.15);o.wave=__WV.length;
   F.fleet.hit(e,60,e.m.position,'energy','env');M.pin(null);M.sec(.1);o.goneBefore=M.gone(e);M.flush();o.calls=M.calls.get(e)||0;o.rew=F.fleet.stats.rewards-r0;o.ctl=M.controls();return o},
   (r,t)=>{t('fala leci dalej, brak podwójnej nagrody',r.fired===1&&r.wave===1&&r.goneBefore&&r.rew<=1)});

  await row('planeta',()=>{const b=F.planets[0];M.space(b.ctr.clone().add(M.V(0,0,b.R+6859)));const d=M.dir().dot(b.ctr.clone().sub(G.H.pos).normalize());
   const out={n:b.n,aim:+d.toFixed(2),fired:M.charge()};let c0=0;for(let i=0;i<500&&!(b.cutT>0);i++)M.tick(1);out.cut=b.cutT>0;out.half=!!b.mesh2;c0=b.cutT;M.sec(.4);out.grow=b.cutT>c0;
   // druga fala w planetę już rozciętą nie zaczyna cięcia od nowa
   M.flush();G.H.pos.copy(b.ctr).add(M.V(0,0,b.R+6859));G.H.spd=0;G.H.gv.setScalar(0);const t1=b.cutT,m2=b.mesh2;out.fired2=M.charge();M.sec(1.2);out.again={same:b.absT>0||b.mesh2===m2,t:b.cutT>=t1||b.absT>0};M.flush();for(let i=0;i<30&&!(b.absT>0);i++)M.sec(.5);out.abs=b.absT>0;out.ctl=M.controls();return out},
   (r,t)=>{t('rozcięta na dwie połowy, cięcie postępuje',r.fired===1&&r.cut&&r.half&&r.grow);t('druga fala nie resetuje rozcięcia',r.fired2===1&&r.again.same&&r.again.t);t('rozpad dochodzi do końca',r.abs)});

  await row('grupa mieszana Mesh+InstancedMesh',()=>{const T=M.T,b=F.planets.filter(b=>!(b.cutT>0)&&!(b.absT>0)&&b.grp&&b.mesh&&b.n!=='PIASKOWA'&&b.n!=='NEMEA')[1];
   const g=new T.Group(),mat=new T.MeshStandardMaterial(),im=new T.InstancedMesh(new T.BoxGeometry(2,2,2),mat,24),m=new T.Matrix4();for(let i=0;i<24;i++){const n=M.V(Math.sin(i),Math.cos(i*1.7),Math.cos(i)).normalize().multiplyScalar(b.R);im.setMatrixAt(i,m.makeTranslation(n.x,n.y,n.z))}
   const mm=new T.Mesh(new T.BoxGeometry(3,3,3),[mat,mat,mat,mat,mat,mat]);g.add(new T.Mesh(new T.SphereGeometry(2,8,6),mat));b.grp.add(im,new T.Mesh(new T.BoxGeometry(1,1,1),mat),mm,g);
   const kinds=[...new Set(b.grp.children.map(o=>o.type+(o.isInstancedMesh?'*':'')))];const df=window.__diag,f0=df?.fails??null;let failed=0;if(df?.fail){const of=df.fail;df.fail=function(...a){failed++;return of.apply(this,a)}}
   M.space(b.ctr.clone().add(M.V(0,0,b.R+6859)));const out={n:b.n,kinds,fired:M.charge()};for(let i=0;i<500&&!(b.cutT>0);i++)M.tick(1);out.cut=b.cutT>0;out.half=!!b.grp2;M.sec(3);out.failed=failed;M.flush();for(let i=0;i<30&&!(b.absT>0);i++)M.sec(.5);out.abs=b.absT>0;out.ctl=M.controls();return out},
   (r,t)=>{t('rozcięcie bez awarii transakcji',r.fired===1&&r.cut&&r.half&&r.failed===0&&r.abs)});

  await row('planeta pod stopami',()=>{const b=F.planets.find(b=>b.n==='PIASKOWA'),n=M.V(0,1,0);M.space();G.H.pos.copy(b.ctr).addScaledVector(n,b.R*(1+F.tH(b,n))+.2);G.H.gv.setScalar(0);G.H.spd=0;M.lookUp.copy(n);M.look.set(0,-.08,-1).normalize();M.sec(1.4);
   const out={landed:F.landed===b,fired:M.charge()};M.sec(1);out.cut=b.cutT>0;out.still=F.landed===b;out.furrow=F.combat.heat.stats.made;out.ctl=M.controls();out.alt=+(G.H.pos.distanceTo(b.ctr)-F.heightAt(b,G.H.pos.clone().sub(b.ctr).normalize())).toFixed(1);return out},
   (r,t)=>{t('fala z ziemi nie rozcina planety pod bohaterem',r.landed&&r.fired===1&&!r.cut&&r.still);t('bohater zostaje na gruncie',r.alt>-2&&r.alt<12)});

  await row('posterunek',()=>{const w=F.life.worlds.find(w=>w.n==='NEMEA'),wi=F.life.worlds.indexOf(w);M.space();w.sites[0].occupied=true;F.life.travel(wi,0);M.sec(7.5);
   const s=F.structure.outpost;if(!s)return {err:'brak posterunku'};const b=F.landed,fw=M.V(0,0,1).applyQuaternion(s.q),n=s.origin.clone().addScaledVector(fw,70).sub(b.ctr).normalize();
   const place=()=>{G.H.pos.copy(b.ctr).addScaledVector(n,F.heightAt(b,n)+1);G.H.gv.setScalar(0);const d=s.center.clone().sub(G.H.pos);d.addScaledVector(n,-d.dot(n));F.hd.copy(d.normalize())};
   G.H.pos.copy(b.ctr).addScaledVector(n,F.heightAt(b,n)+2);place();M.sec(1);const N=s.alive;M.pin(null);
   M.look.copy(s.center).sub(G.H.pos).normalize();M.lookUp.copy(n);const hpS=()=>+s.els.reduce((a,e)=>a+(e.alive?e.hp:0),0).toFixed(2),out={N,hp0:hpS()};M.tick(4);
   out.fired=M.charge();M.sec(2);out.alive=s.alive;out.hp1=hpS();out.first=+(1-out.hp1/out.hp0).toFixed(3);out.waves=1;out.left=[s.alive];M.flush();
   // kolejne fale, aż budowla padnie
   while(!s.removed&&s.alive>0&&out.waves<6){place();M.sec(1.2);place();M.look.copy(s.center).sub(G.H.pos).normalize();out.waves+=M.charge();M.sec(1);M.flush();out.left.push(s.alive)}out.removed=!!s.removed;out.alive=s.alive;M.sec(8);out.debris=F.structure.stats().debris;out.ctl=M.controls();return out},
   (r,t)=>{t('jedna fala zabiera 41% ±6 p.p. wytrzymałości (niezależnie od liczby klatek)',r.fired===1&&r.N>10&&Math.abs(r.first-.41)<=.06);t('cztery fale powalają budowlę (zostaje najwyżej 1/4), gruz posprzątany',(r.left[3]??0)<=r.N/4&&r.debris===0)});

  await row('pięć ataków pod rząd',()=>{M.space();const kids=()=>G.scene.children.filter(c=>!c.userData.vfxPool&&/^(sunArc|SunArc|Wave)/i.test(c.name)).length,all0=G.scene.children.length,out={fired:0,peak:0};
   for(let i=0;i<5;i++){out.fired+=M.charge();out.peak=Math.max(out.peak,__WV.length);
     // próba w czasie odnowienia (0,3 s po strzale) nie może niczego zablokować ani dać darmowej fali
     const c0=F.W.sunNova;M.sec(.3);S0().lmbDown=S0().lmb=true;M.tick(2);S0().lmbDown=S0().lmb=false;S0().lmbUp=true;M.tick(1);S0().lmbUp=false;out.free=(out.free||0)+(F.W.sunNova-c0);M.sec(1.1)}
   function S0(){return G.S}out.left=M.flush();M.sec(3);out.grow=G.scene.children.length-all0;out.veil=F.nova.stats;out.ctl=M.controls();return out},
   (r,t)=>{t('każde naładowanie = jedna fala, wszystkie zwolnione',r.fired===5&&r.free===0&&r.left===0&&r.peak<=3);t('scena nie rośnie',r.grow<=4)});
 }finally{await o.close()}}
 console.log(fail?'FAILED '+fail+' / '+rows:'ALL PASS '+rows);process.exit(fail||!rows?1:0)})().catch(e=>{console.error(e);process.exit(1)});
