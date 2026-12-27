'use strict';
// MERIDIAN – definicje scen benchmarku (tools/bench/run.cjs).
// Kazda scena: setup(page,h) ustawia stan przez API gry z ?test=1 (window.G, window.F, window.__M) i/lub wejscie gracza
// (klawiatura i mysz Playwrighta), act(page,h,ms) dziala W TRAKCIE okna pomiaru (ataki, strzaly, zniszczenia),
// check(page) zwraca dowod, ze scena faktycznie zaszla (np. predkosc, ladowanie, stan bossa, rozlam planety).
// h = pomocnicy z run.cjs: ev(fn,arg), wait(ms), hold(button,ms), click(button), center().
// Ustawienia testowe (opisane w docs/BENCHMARK.md): F.res=9999 w scenie 9 (koszt Stworcy), uzupelnianie S.hp w scenie 6
// (bohater nie ginie w trakcie okna pomiaru). Zadna mechanika ani efekt nie jest wylaczany.

const planetFace=()=>{ // bohater przed ZIELONA, twarza do planety (jak test/watchdog/charged-planet.js)
 const {THREE:T,H,S}=G,b=F.planets.find(p=>p.n==='ZIELONA')||F.planets[0];
 F.landed=null;H.pos.copy(b.ctr).add(new T.Vector3(0,0,b.R+6859));H.gv?.setScalar(0);H.spd=0;
 H.q.setFromAxisAngle(new T.Vector3(0,1,0),Math.PI);S.hover=true;S.aim=false;F.W.wpn=2;F.W.mode=0;F.W.cd=0;
 return {planeta:b.n,R:Math.round(b.R)}};

// postawienie bohatera na gruncie: miejsce(b) zwraca [kierunek od srodka planety, kierunek marszu albo null]
const SCENY={
 dolina:"b=>{const P=F.vales.plan(b);const at=z=>P.n.clone().multiplyScalar(b.R).addScaledVector(P.X,P.c(z)).addScaledVector(P.Z,z).normalize();return [at(-120),at(0).sub(at(-120))]}",
 async ladem(p,h,n,miejsce,osada){
  if(osada){if(!await h.ev(n=>F.life.travel(F.life.worlds.findIndex(w=>w.n===n)),n))throw Error('travel odrzucone');await p.waitForFunction(()=>F.landed&&!F.life.trip&&F.life.zone?.people?.length,null,{timeout:60000})}
  else await p.waitForFunction(()=>F.props&&F.cast?.ready,null,{timeout:120000});
  await h.ev(([n,f])=>{const {THREE:T,H,S}=G,b=F.planets.find(b=>b.n===n),[d,m]=(0,eval)('('+f+')')(b);if(!F.life.zone||!b.eco)F.restorePos({layout:F.LAYOUT,pl:n,rel:d.clone().multiplyScalar(F.heightAt(b,d)/b.R).toArray(),landed:true,h:1});
   F.landed=b;F.gy=undefined;F.lb=1;H.pos.copy(b.ctr).addScaledVector(d,(F.floorAt||F.heightAt)(b,d)+1.1);H.gv.setScalar(0);H.spd=0;F.ja=F.jv=0;F.jcOn=false;S.hover=false;S.aim=false;if(m)F.hd=m.clone().projectOnPlane(d).normalize();F.life.hour?.(11)},[n,String(miejsce)]);
  await h.wait(2500)},
 gdzie:p=>p.evaluate(()=>({landed:F.landed?.n||null,strefa:!!F.life.zone,dolina:F.vales?.state?.(F.landed||F.near)?.D??null,wywolania:G.renderer.info.render.calls}))};

const scenes=[
 {id:1,key:'lot',name:'Spokojny lot w kosmosie',
  async setup(p,h){await h.ev(()=>{F.respawn();G.S.hover=false;F.W.wpn=2});await p.keyboard.down('KeyW')},
  async check(p){return p.evaluate(()=>({spd:Math.round(G.H.spd),landed:F.landed?.n||null,near:F.near?.n||null}))}},

 {id:2,key:'predkosc',name:'Maksymalna predkosc (dopalacz + lot gwiezdny)',
  async setup(p,h){ // kurs od ZIELONEJ w otwarta przestrzen (z punktu startu gra wlatuje w ZIELONA i laduje)
   await h.ev(()=>{F.respawn();G.S.hover=false;const {THREE:T,H}=G,z=F.planets.find(p=>p.n==='ZIELONA');H.q.setFromUnitVectors(new T.Vector3(0,0,1),H.pos.clone().sub(z.ctr).normalize())});
   await p.keyboard.down('KeyW');await p.keyboard.down('ShiftLeft')},
  async act(p,h,ms){const t0=Date.now(),v=[];while(Date.now()-t0<ms){v.push(await h.ev(()=>G.H.spd));await h.wait(500)}v.sort((a,b)=>a-b);h.note.spdMed=Math.round(v[v.length>>1]);h.note.spdMax=Math.round(v.at(-1));h.note.spdMin=Math.round(v[0])},
  async check(p){return p.evaluate(()=>({spd:Math.round(G.H.spd),slipstream:!!G.scene.getObjectByName('StellarSlipstream')?.visible}))}},

 {id:3,key:'dzungla',name:'Dzungla ZIELONEJ (bohater idzie przez las)',
  async setup(p,h){
   await p.waitForFunction(()=>F.vistaTree?.map&&(!F.cast||F.cast.ready),null,{timeout:120000});
   await h.ev(()=>{const {THREE:T,H,S}=G,b=F.planets.find(b=>b.n==='ZIELONA'),d=new T.Vector3(0,0,1);
    F.landed=b;F.gy=undefined;F.lb=1;H.pos.copy(b.ctr).addScaledVector(d,b.R*(1+F.tH(b,d,true))+1);H.gv.setScalar(0);H.spd=0;F.ja=F.jv=0;F.jcOn=false;F.swim=0;S.hover=false;S.aim=false;
    F.hd=new T.Vector3(1,0,0)});
   await h.wait(1500);await p.keyboard.down('KeyW')},
  async check(p){return p.evaluate(()=>{const z=F.life.zone,t=z?.root.getObjectByName('treeMeshy');return {landed:F.landed?.n||null,drzewa:t?.count??null,ludzie:z?.people?.length??null,zone:!!z}})}},

 {id:4,key:'osada',name:'Osada z NPC (strefa zycia, mieszkancy)',
  async setup(p,h){
   const ok=await h.ev(()=>F.life.travel(0));if(!ok)throw Error('travel(0) odrzucone');
   await p.waitForFunction(()=>F.landed&&!F.life.trip&&F.life.zone?.people?.length,null,{timeout:60000});
   await h.ev(()=>{F.life.hour(12);const z=F.life.zone;G.H.pos.copy(z.people[0].world);G.H.gv.setScalar(0);G.S.aim=false});
   await h.wait(1000)},
  async act(p,h,ms){ // spacer po osadzie: krotkie odcinki W z obrotem kamery mysza
   const t0=Date.now(),c=await h.center();await p.mouse.move(c.x,c.y);
   while(Date.now()-t0<ms){await p.keyboard.down('KeyW');await h.wait(1500);await p.keyboard.up('KeyW');await p.mouse.move(c.x+120,c.y,{steps:8});await h.wait(700)}},
  async check(p){return p.evaluate(()=>{const z=F.life.zone;return {landed:F.landed?.n||null,site:z?.site?.id??null,ludzie:z?.people?.length??0,npc:z?.people?.filter(o=>o.person).length??0}})}},

 {id:5,key:'walka',name:'Walka z przeciwnikami (obrona osady: najezdzcy i moby, miecz)',
  async setup(p,h){
   const ok=await h.ev(()=>F.life.travel(0));if(!ok)throw Error('travel(0) odrzucone');
   await p.waitForFunction(()=>F.landed&&!F.life.trip&&F.life.zone?.people?.length,null,{timeout:60000});
   await h.ev(()=>{F.life.hour(12);G.S.aim=false;F.W.wpn=2;F.W.mode=0;window.__r5=F.res;
    // cel: najblizszy najezdzca, potem wrogi mob, potem dowolny mob; bohater zwrocony do celu (F.hd), zwraca odleglosc
    window.__aim5=()=>{const {H}=G,z=F.life.zone,n=H.pos.clone().sub(F.landed.ctr).normalize();let best=null,bd=1e9;
     for(const pr of [o=>o.raid,o=>o.hostile,o=>!o.person]){for(const o of z.people){if(!pr(o)||!(o.hp>0)||!o.world)continue;const d=o.world.distanceTo(H.pos);if(d<bd){bd=d;best=o}}if(best)break}
     if(!best)return -1;F.hd?.copy(best.world.clone().sub(H.pos).projectOnPlane(n).normalize());return bd}});
   // Obrona osady (klawisz 7) dziala tylko przy wodzu (do 19 j.)
   for(let k=0;k<6;k++){await h.ev(()=>{const z=F.life.zone;G.H.pos.copy(z.people[0].world);G.H.gv.setScalar(0)});await h.wait(100);await p.keyboard.press('Digit7');await h.wait(300);
    const n=await h.ev(()=>F.life.zone.people.filter(o=>o.raid&&o.hp>0).length);if(n){h.note.najezdzcy=n;break}}
   await h.ev(()=>{window.__k5=F.life.zone.people.filter(o=>!(o.hp>0)).length})},
  async act(p,h,ms){const t0=Date.now(),c=await h.center();await p.mouse.move(c.x,c.y);let ciosy=0;
   while(Date.now()-t0<ms){const d=await h.ev(()=>__aim5());
    if(d<0)await h.wait(250);else if(d>11){await p.keyboard.down('KeyW');await h.wait(250);await p.keyboard.up('KeyW')}else{await p.mouse.down();await h.wait(80);await p.mouse.up();ciosy++;await h.wait(420)}}
   h.note.ciosy=ciosy},
  async check(p){return p.evaluate(()=>{const z=F.life.zone;return {pokonani:z.people.filter(o=>!(o.hp>0)).length-window.__k5,najezdzcyZywi:z.people.filter(o=>o.raid&&o.hp>0).length,dRes:Math.round(F.res-window.__r5),hp:Math.round(G.S.hp),osada:F.landed?.n}})}},
 {id:6,key:'lewiatan',name:'Walka z Lewiatanem (Otchlan)',
  async setup(p,h){
   await p.waitForFunction(()=>F.bhs.length>0,null,{timeout:60000});
   await p.keyboard.press('Digit8');await h.wait(1200);
   const c=await h.center();await p.mouse.move(c.x,c.y);
   for(let i=0;i<4;i++){ // naladowany strzal z luku w czarna dziure (jak test/otchlan/boss.cjs, 2,45 s)
    await p.mouse.down({button:'right'});await h.wait(150);await p.mouse.down();await h.wait(2600);await p.mouse.up();await h.wait(200);await p.mouse.up({button:'right'});
    const ok=await p.waitForFunction(()=>!!F.boss,null,{timeout:8000}).then(()=>true,()=>false);if(ok)break}
   await p.waitForFunction(()=>F.boss&&F.boss.state!=='emerge',null,{timeout:30000});
   await h.ev(()=>{window.__b6=[];window.__b6t=setInterval(()=>{G.S.hp=100;const b=F.boss;if(b&&window.__b6.at(-1)!==b.state)window.__b6.push(b.state)},250)})},
  async act(p,h,ms){const t0=Date.now(),c=await h.center();
   while(Date.now()-t0<ms){
    await h.ev(()=>{const b=F.boss;if(!b)return;const {THREE:T,H}=G;H.q.setFromUnitVectors(new T.Vector3(0,0,1),b.pos.clone().sub(H.pos).normalize())});
    await p.mouse.move(c.x,c.y);await p.mouse.down({button:'right'});await p.mouse.down();await h.wait(120);await p.mouse.up();await p.mouse.up({button:'right'});await h.wait(650)}},
  async check(p){return p.evaluate(()=>{clearInterval(window.__b6t);const b=F.boss;return {boss:!!b,stan:b?.state??null,hp:b?.hp??null,faza:b?.encounter?.phase??null,stany:window.__b6}})}},

 {id:7,key:'ciecie',name:'Naladowane ciecie mieczem (bez celu, w kosmosie)',
  async setup(p,h){await h.ev(()=>{F.respawn();const {H,S}=G;S.hover=true;H.spd=0;H.gv.setScalar(0);S.aim=false;F.W.wpn=2;F.W.mode=0;F.W.cd=0;window.__b7={cK:0,ch:0};window.__b7t=setInterval(()=>{__b7.cK=Math.max(__b7.cK,F.W.cK||0);if(F.W.ch)__b7.ch++},100)});
   const c=await h.center();await p.mouse.move(c.x,c.y)},
  async act(p,h,ms){const t0=Date.now();while(Date.now()-t0<ms-1000){await p.mouse.down();await h.wait(2200);await p.mouse.up();await h.wait(1800)}},
  async check(p){return p.evaluate(()=>{clearInterval(window.__b7t);return {maxNaladowanie:+__b7.cK.toFixed(2),probkiLadowania:__b7.ch,wpn:F.W.wpn}})}},

 {id:8,key:'destrukcja',name:'Destrukcja planety (naladowane ciecie w ZIELONA, F.cleave)',
  async setup(p,h){const i=await h.ev(planetFace);h.note.cel=i;const c=await h.center();await p.mouse.move(c.x,c.y)},
  async act(p,h,ms){await p.mouse.down();await h.wait(2200);await p.mouse.up();
   const t0=Date.now();let seen=false;while(Date.now()-t0<ms-2200){seen=seen||await h.ev(()=>F.planets.some(b=>b.cutT>0||b.absT>0||b.mesh2));await h.wait(400)}h.note.rozlam=seen},
  async check(p){return p.evaluate(()=>{const b=F.planets.find(p=>p.n==='ZIELONA');return {cutT:b?+(b.cutT||0).toFixed(2):null,absT:b?+(b.absT||0).toFixed(2):null,mesh2:!!b?.mesh2,planety:F.planets.length}})}},

 {id:9,key:'tworzenie',name:'Tworzenie planety (bron Stworcy, klik w pustke)',
  async setup(p,h){await h.ev(()=>{const {THREE:T,H,S}=G,V=(...a)=>new T.Vector3(...a),far=F.planets.reduce((a,b)=>a.ctr.length()>b.ctr.length()?a:b);
   H.pos.copy(far.ctr).add(V(0,far.R+60000,0));H.q.setFromUnitVectors(V(0,0,1),V(1,0,0));H.gv.setScalar(0);H.spd=0;S.hover=true;S.aim=false;F.res=9999;F.W.wpn=3;F.W.cd=0;window.__n9=F.planets.length});
   const c=await h.center();await p.mouse.move(c.x,c.y)},
  async act(p,h,ms){const t0=Date.now();
   for(let i=0;i<6;i++){await h.ev(()=>{F.W.cd=0});await p.mouse.down();await h.wait(60);await p.mouse.up();
    if(await p.waitForFunction(()=>F.planets.length>window.__n9,null,{timeout:1500}).then(()=>true,()=>false))break}
   const left=ms-(Date.now()-t0);if(left>0)await h.wait(left)},
  async check(p){return p.evaluate(()=>{const b=F.planets.at(-1);return {nowe:F.planets.length-window.__n9,narodziny:b?+(+b.birth||0).toFixed(2):null}})}},

 {id:10,key:'odlamki',name:'Duzo odlamkow i czastek (niszczenie statkow i asteroid)',
  async setup(p,h){
   const r=await h.ev(()=>{const {THREE:T,H,S}=G,al=F.fleet.all().filter(e=>F.fleet.available(e));
    // gromada: statek z najwieksza liczba sasiadow w promieniu 3000
    let best=null,bn=-1;for(const e of al){const n=al.filter(o=>o.m.position.distanceTo(e.m.position)<3000).length;if(n>bn){bn=n;best=e}}
    const d=new T.Vector3(.3,.4,1).normalize();H.pos.copy(best.m.position).addScaledVector(d,900);H.q.setFromUnitVectors(new T.Vector3(0,0,1),d.clone().negate());
    H.gv.setScalar(0);H.spd=0;S.hover=true;S.aim=false;window.__c10=best.m.position.clone();window.__b10=JSON.stringify(F.fleet.stats);window.__a10=0;
    return {statki:al.length,wGromadzie:bn}});h.note.uklad=r;await h.wait(500)},
  async act(p,h,ms){const t0=Date.now();
   while(Date.now()-t0<ms){
    await h.ev(()=>{const {H}=G,c=window.__c10,fl=F.fleet;
     // 3 najblizsze statki: smiertelne trafienie gracza -> prawdziwy kill() (rozpad, odlamki, wybuch)
     const al=fl.all().filter(e=>fl.available(e)).sort((a,b)=>a.m.position.distanceTo(c)-b.m.position.distanceTo(c)).slice(0,3);
     for(const e of al)fl.hit(e,1e5,e.m.position.clone(),'energy','player');
     // asteroidy w poblizu bohatera (prawdziwy astBreak) + wybuchy czasteczkowe
     const A=G.asts();let k=0;for(let i=0;i<A.length&&k<4;i++){const o=A[i];if(o.alive&&o.p&&o.p.distanceTo(H.pos)<6000){G.astBreak(i);k++;window.__a10++}}
     for(let j=0;j<3;j++)G.burst(c.clone().add(new G.THREE.Vector3((Math.random()-.5)*800,(Math.random()-.5)*800,(Math.random()-.5)*800)),60,500,1.2,12,0xffb050)});
    await h.wait(1000)}},
  async check(p){return p.evaluate(()=>{const a=JSON.parse(window.__b10),b=F.fleet.stats;return {zabite:b.kills-a.kills,odlamkiRazem:b.debris-a.debris,odlamkiTeraz:F.fleet.debris.length,asteroidy:window.__a10}})}},

 // tylko wersje z sanktuariami (sprint GODLIKE); starsza wersja zglosi blad sceny
 {id:11,key:'sanktuarium',name:'Sanktuarium Oriona (bohater idzie tarasem ku olbrzymowi)',
  async setup(p,h){
   await h.ev(()=>{const s=F.sanct.list.find(s=>s.id==='orion');s.view.load();window.__s11=s;F.restorePos({layout:F.LAYOUT,abs:s.world(new G.THREE.Vector3(0,120,500),new G.THREE.Vector3()).toArray()});G.S.hover=true});
   await p.waitForFunction(()=>__s11.view.ready,null,{timeout:60000});
   await h.ev(()=>{const s=__s11,x=0,z=262;F.restorePos({layout:F.LAYOUT,abs:[0,0,0],s:{id:'orion',p:[x,s.P.floor(x,z)+1.1,z]}})});await h.wait(1500);await h.ev(()=>{const V=G.THREE.Vector3;F.hd.copy(__s11.world(new V(0,0,0),new V())).sub(__s11.world(new V(0,0,100),new V())).normalize()})},
  async act(p,h,ms){const t0=Date.now();let k=0;while(Date.now()-t0<ms){const c=k++%2?'KeyS':'KeyW';await p.keyboard.down(c);await h.wait(3000);await p.keyboard.up(c)}},
  async check(p){return p.evaluate(()=>({landed:F.landed?.n||null,ready:__s11.view.ready,miejsce:__s11.local(G.H.pos,new G.THREE.Vector3()).toArray().map(Math.round)}))}},

 {id:12,key:'las',name:'Las NEMEI (bohater idzie przez puszcze, 190 j. od osady)',
  async setup(p,h){await p.waitForFunction(()=>F.cast?.ready,null,{timeout:120000});await SCENY.ladem(p,h,'NEMEA',b=>{const z=F.life.zone,q=new G.THREE.Vector3(-190,0,-60).applyMatrix4(z.frame).sub(b.ctr).normalize();return [q,null]},true);await p.keyboard.down('KeyW')},
  async act(p,h,ms){const c=await h.center(),t0=Date.now();let k=0;await p.mouse.move(c.x,c.y);while(Date.now()-t0<ms){await p.mouse.move(c.x+(k++%2?90:-90),c.y,{steps:12});await h.wait(1200)}},
  async check(p){return SCENY.gdzie(p)}},

 {id:13,key:'kanion',name:'Kanion slonca na PIASKOWEJ (sprint dnem)',
  async setup(p,h){await SCENY.ladem(p,h,'PIASKOWA',SCENY.dolina);await p.keyboard.down('KeyW')},
  async act(p,h,ms){const t0=Date.now();let k=0;while(Date.now()-t0<ms){const c=k++%2?'KeyS':'KeyW';await p.keyboard.up(k%2?'KeyS':'KeyW');await p.keyboard.down(c);await h.wait(5000)}},
  async check(p){return SCENY.gdzie(p)}},

 {id:14,key:'lodowiec',name:'Dolina lodowca na LODOWEJ (marsz dnem)',
  async setup(p,h){await SCENY.ladem(p,h,'LODOWA',SCENY.dolina);await p.keyboard.down('KeyW')},
  async act(p,h,ms){const t0=Date.now();let k=0;while(Date.now()-t0<ms){const c=k++%2?'KeyS':'KeyW';await p.keyboard.up(k%2?'KeyS':'KeyW');await p.keyboard.down(c);await h.wait(5000)}},
  async check(p){return SCENY.gdzie(p)}},

 {id:15,key:'nisko',name:'Niski lot nad ZIELONA (chmury, brzeg, las)',
  async setup(p,h){await h.ev(()=>{const T=G.THREE,b=F.planets.find(b=>b.n==='ZIELONA'),d=G.sunDir.clone().applyAxisAngle(new T.Vector3(0,1,0),.5).normalize(),e=new T.Vector3(0,1,0).cross(d).normalize();F.landed=null;F.depart=null;G.S.hover=false;G.H.gv.setScalar(0);G.H.pos.copy(b.ctr).addScaledVector(d,F.heightAt(b,d)+140);
    G.H.q.setFromRotationMatrix(new T.Matrix4().makeBasis(d.clone().cross(e),d,e));G.H.spd=300});await p.keyboard.down('KeyW');await h.wait(1500)},
  async check(p){return p.evaluate(()=>({near:F.near?.n,alt:Math.round(G.H.pos.distanceTo(F.near.ctr)-F.heightAt(F.near,G.H.pos.clone().sub(F.near.ctr).normalize())),spd:Math.round(G.H.spd),stan:F.flightState?.state}))}},
];
module.exports={scenes};
