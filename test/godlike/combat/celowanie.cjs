'use strict';
/* GODLIKE/COMBAT: błąd celowania. Strzał wypada z prawdziwego wejścia (PPM + LPM, Błysk), a błąd to najmniejsza odległość między torem
   pocisku a punktem leżącym w chwili strzału pod celownikiem i poruszającym się razem z celem (0 = pocisk trafia dokładnie w wskazane miejsce).
   node test/godlike/combat/celowanie.cjs http://127.0.0.1:4181/     NOASSERT=1 tylko mierzy, TABLE=<plik.json> zapisuje */
process.env.MERIDIAN_RNG||='20261';
const fs=require('node:fs');const {open}=require('../../flota/lib.cjs');
let fail=0,n=0;const ok=(m,c,d)=>{if(process.env.NOASSERT)return;n++;if(!c)fail++;console.log((c?'PASS ':'FAIL ')+m+(c?'':'  '+JSON.stringify(d)))};
const SIZES=[[1280,720,1],[1920,1080,1],[800,600,2],[1366,768,1.5]];
(async()=>{const o=await open(process.argv[2],{w:1280,h:720}),{p,errors}=o,R={};
 try{
  const cdp=await o.ctx.newCDPSession(p);
  await p.evaluate(()=>{const {S,H,THREE:T}=G,V=(...a)=>new T.Vector3(...a),W=F.W,m=new T.Matrix4(),A=window.A={cam:null};
   window.__CAM=(c,H)=>{if(A.cam)A.cam(c,H)};
   A.cv=document.getElementById('c');A.btn=(k,on)=>(on?A.cv:window).dispatchEvent(new MouseEvent(on?'mousedown':'mouseup',{button:k,bubbles:true}));
   A.look=(d,u)=>H.q.setFromRotationMatrix(m.lookAt(V(),d.clone().negate(),u));
   A.space=()=>{F.landed=null;H.pos.set(-30000,26000,-60000);H.gv.setScalar(0);H.spd=0;H.boost=0;A.cam=null;W.wpn=0;W.cd=0;S.aim=false;for(let i=0;i<30;i++)__M.update(1/60)};
   // jeden strzał: at() = punkt pod celownikiem; before() wołane przed każdą klatką
   A.shot=(at,before,up,hz=60)=>{
    A.cam=c=>{const a=at(),u=up?up():V(0,1,0),d=a.clone().sub(H.pos).normalize();c.position.copy(H.pos).addScaledVector(d,-26).addScaledVector(u,7);c.up.copy(u);c.lookAt(a);c.updateMatrixWorld(true)};
    A.btn(2,true);for(let i=0;i<hz*.6;i++){S.hp=100;H.inv=9;before(1/hz);__M.update(1/hz)}
    const n0=G.shots.length;let p0=at().clone(),v=V(),sh=null,seen=new Set(G.shots);A.btn(0,true);
    for(let i=0;i<12&&!sh;i++){before(1/hz);p0=at().clone();__M.update(1/hz);v=at().clone().sub(p0).multiplyScalar(hz);sh=G.shots.find(x=>!seen.has(x))}
    A.btn(0,false);A.btn(2,false);if(!sh)return {err:'brak strzału'};
    // punkt pod celownikiem: przecięcie promienia kamery z celem (głębokość celownika), poruszany z prędkością celu
    const cd=G.camera.getWorldDirection(V()),dep=G.lock.depth,pt=Number.isFinite(dep)&&G.lock.p?G.camera.position.clone().addScaledVector(cd,dep):at().clone();
    const r=sh.m.position.clone().sub(pt),rv=sh.v.clone().sub(v),t=Math.max(0,-r.dot(rv)/rv.lengthSq()),miss=r.addScaledVector(rv,t).length();
    const px=at().clone().project(G.camera);for(let i=0;i<4;i++)__M.update(1/hz);for(const s of G.shots)s.life=0;__M.update(1/hz);
    return {miss:+miss.toFixed(2),t:+t.toFixed(2),lot:Math.round(sh.v.length()),dist:Math.round(H.pos.distanceTo(pt)),vcel:Math.round(v.length()),lock:!!G.lock.p,mur:G.lock.wall||undefined,px:[+(px.x*innerWidth/2).toFixed(2),+(px.y*innerHeight/2).toFixed(2)]}};
   A.ship=ty=>{const e=F.fleet.all().find(e=>e.type===ty&&e.m.visible&&!(e.dead>0)&&!(e.dying>0)&&!e.free)||F.fleet.all().find(e=>e.type===ty&&!(e.dead>0)&&!e.free);F.fleet.ensure(e);return e};
   // statek lecący swobodnie ze stałą prędkością (tryb bezwładny gry)
   A.fly=(ty,d,vel,spd=0,yaw=0)=>{A.space();const e=A.ship(ty);e.m.visible=true;const at=H.pos.clone().add(V(0,40,-d)).addScaledVector(vel,-.6);e.m.position.copy(at);e.pp.copy(at);e.fp.copy(at);e.nom.copy(at);e.free=true;e.crip=false;e.vl.copy(vel);e.w.set(0,0,0);e.hp=undefined;
    const pos=at.clone();const r=A.shot(()=>e.m.position,dt=>{if(spd){H.spd=spd;const q=V(Math.sin(yaw),0,-Math.cos(yaw));A.look(q,V(0,1,0))}else{H.spd=0;H.gv.setScalar(0);A.look(e.m.position.clone().sub(H.pos).normalize(),V(0,1,0))}e.vl.copy(vel)});
    r.r=+F.fleet.rad(e).toFixed(0);e.free=false;e.hp=undefined;return r}});
  const run=async(id,f,a)=>{const r=await p.evaluate(f,a);R[id]=r;console.log(id.padEnd(34),JSON.stringify(r));return r};
  const lim=(id,r,x)=>ok(`${id}: błąd ${r.miss} j. ≤ ${x}`,!r.err&&r.miss<=x,r);
  let r;
  r=await run('myśliwiec 100 j./s, 900 j.',()=>A.fly('fighter',900,new G.THREE.Vector3(100,0,0)));lim('mały ruchomy',r,12);
  r=await run('myśliwiec 220 j./s, 1500 j.',()=>A.fly('fighter',1500,new G.THREE.Vector3(180,90,90)));lim('szybki daleki',r,20);
  r=await run('kuter nieruchomy, 600 j.',()=>A.fly('cutter',600,new G.THREE.Vector3(0,0,0)));lim('nieruchomy',r,1);
  r=await run('lot 560 j./s, cel 100 j./s, 900 j.',()=>A.fly('fighter',900,new G.THREE.Vector3(100,0,0),560,.5));lim('lot z dużą prędkością',r,14);
  r=await run('okręt-matka, 1800 j.',()=>{const e=A.ship('mother');return A.fly('mother',1800+F.fleet.rad(e),new G.THREE.Vector3(40,0,0))});lim('duży cel',r,12);
  r=await run('planeta z orbity (brzeg tarczy)',()=>{A.space();const {H,THREE:T}=G,b=F.planets[1],u=new T.Vector3(0,1,0);H.pos.copy(b.ctr).add(new T.Vector3(0,0,b.R*2.2));const pt=b.ctr.clone().add(new T.Vector3(b.R*.62,b.R*.3,b.R*.7));
    const q=A.shot(()=>pt,()=>{H.spd=0;H.gv.setScalar(0);H.pos.copy(b.ctr).add(new T.Vector3(0,0,b.R*2.2))});q.depth=Number.isFinite(G.lock.depth);return q});
  for(let k=0;k<4;k++){r=await run('mob w ruchu, 40 j.',()=>{A.cam=null;F.life.travel(0);step(300,30);F.life.hour(12);step(10,60);const {H,THREE:T}=G,z=F.life.zone,mob=z.people.find(o=>!o.person&&o.hp>0&&o.world&&o.hostile)||z.people.find(o=>!o.person&&o.hp>0&&o.world);if(!mob)return {err:'brak'};
    const up=()=>H.pos.clone().sub(F.landed.ctr).normalize();const n=mob.world.clone().sub(F.landed.ctr).normalize(),d=new T.Vector3(1,0,0).projectOnPlane(n).normalize();for(let i=0;i<16;i++){H.pos.copy(mob.world).addScaledVector(d,-40).addScaledVector(n,3);if(F.aim?.clear?F.aim.clear(H.pos.clone().addScaledVector(n,6),mob.world,mob):true)break;d.applyAxisAngle(n,.39)}
    return A.shot(()=>mob.world,()=>{H.gv.setScalar(0);mob.scare=2;mob.fear=0;const q=mob.world.clone().sub(H.pos).projectOnPlane(up()).normalize();F.hd.copy(q);A.look(q,up())},up)});if(r.mur!=='wall')break}/* uciekające zwierzę potrafi w czasie próby schować się za chatą: wtedy pocisk ma stanąć na ścianie, a próbę powtarzamy */lim('mob',r,3);
  for(let k=0;k<4;k++){r=await run('cel tuż przy bohaterze (12 j.)',k=>{const {H,THREE:T}=G,z=F.life.zone,mob=z.people.find(o=>!o.person&&o.hp>0&&o.world);const up=()=>H.pos.clone().sub(F.landed.ctr).normalize();
    return A.shot(()=>mob.world,()=>{const n=mob.world.clone().sub(F.landed.ctr).normalize(),d=new T.Vector3(1,0,0).projectOnPlane(n).normalize().applyAxisAngle(n,k*1.57);H.pos.copy(mob.world).addScaledVector(d,-12);H.gv.setScalar(0);mob.stun=9;mob.warn=0;mob.cool=9;const q=mob.world.clone().sub(H.pos).projectOnPlane(n).normalize();F.hd.copy(q);A.look(q,n)},up)},k);if(r.mur!=='wall')break}/* zwierzę pasie się czasem tuż przy chacie i ściana staje na linii celownika: próba z kolejnej z czterech stron */lim('tuż przy bohaterze',r,3);
  r=await run('Lewiatan',()=>{A.space();const e=F.leviathan.qaFight(1);if(!e)return {err:'brak'};const be=F.boss,{H,THREE:T}=G;const h=H.pos.clone();return A.shot(()=>be.pos,()=>{H.pos.copy(h);H.spd=0;H.gv.setScalar(0);A.look(be.pos.clone().sub(H.pos).normalize(),new T.Vector3(0,1,0))})});lim('duży boss',r,25);
  // przeszkoda między lufą a celem: planeta / ściana / bliższy wróg zatrzymuje pocisk
  // celownik i obraz: różne rozmiary okna i devicePixelRatio
  for(const [w,h,d] of SIZES){await cdp.send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:d,mobile:false});await p.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,[w,h]);await p.evaluate(()=>dispatchEvent(new Event('resize')));
   r=await run(`okno ${w}×${h} DPR ${d}`,()=>{const q=A.fly('fighter',900,new G.THREE.Vector3(100,0,0)),a=document.getElementById('ret').getBoundingClientRect(),c=document.getElementById('c').getBoundingClientRect();return {...q,asp:+G.camera.aspect.toFixed(4),ret:[+(a.x+a.width/2-c.x-c.width/2).toFixed(2),+(a.y+a.height/2-c.y-c.height/2).toFixed(2)]}});
   lim(`okno ${w}×${h}@${d}`,r,12);ok(`okno ${w}×${h}@${d}: celownik w środku obrazu i proporcje kamery`,Math.abs(r.ret?.[0])<=.6&&Math.abs(r.ret?.[1])<=.6&&Math.abs(r.asp-w/h)<.01,r)}
  ok('bez błędów strony',errors.length===0,errors);
 }finally{await o.close()}
 if(process.env.TABLE)fs.writeFileSync(process.env.TABLE,JSON.stringify(R,null,1));
 console.log(fail?'FAILED '+fail+' / '+n:'ALL PASS '+n);process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
