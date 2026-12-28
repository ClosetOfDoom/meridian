'use strict';
/* KONTAKT MIECZA (motion/blade-contact.js): zwykły cios trafia tylko to, czego dotyka klinga, jej krawędź albo widoczna fala ciosu.
   Sprawdzane przy 30, 60 i 120 Hz na prawdziwych celach gry (najeźdźca w strefie NEMEI, statki w przestrzeni):
   zasięg każdego ruchu, wiele celów naraz, jeden cios = jedno trafienie celu, cel daleko za pierwszym, ściana między bohaterem a celem,
   cel biegnący przez falę, zgodność bryły obrażeń z siatką efektu, walka w locie, fala naładowana i brak trafień w pustkę.
   node test/walka/kontakt.cjs http://127.0.0.1:4173/ [30,60,120] */
const {open}=require('../flota/lib.cjs');
const RATES=(process.argv[3]||'30,60,120').split(',').map(Number);let fail=0;
const ok=(m,c,d)=>{if(!c)fail++;console.log((c?'PASS ':'FAIL ')+m+(c&&!process.env.V?'':'  '+JSON.stringify(d)))};
(async()=>{const o=await open(process.argv[2],{w:960,h:540}),{p,errors}=o;
 try{
  await p.evaluate(()=>{const {S,H,THREE:T}=G,V=(...a)=>new T.Vector3(...a),W=F.W,K=window.K={hz:60};
   F.life.travel(F.life.worlds.findIndex(w=>w.n==='NEMEA'));step(300,30);F.life.hour(12);step(60,60);
   const z=()=>F.life.zone,loc=v=>v.clone().applyMatrix4(z().frame.clone().invert());
   K.foes=z().people.filter(o=>!o.person&&o.hp>0).sort((a,b)=>(b.hostile?1:0)-(a.hostile?1:0)).slice(0,3);K.start=H.pos.clone();
   K.dir=()=>{const up=H.pos.clone().sub(F.landed.ctr).normalize();return G.camera.getWorldDirection(V()).projectOnPlane(up).normalize()};
   K.pin=(o,w)=>{const l=loc(w);o.x=l.x;o.z=l.z;/* cel pomiarowy: bez skoków i uników (motion/foe-mind.js) */o.stun=Math.max(o.stun||0,.3);o.hop=0};
   K.rest=()=>{F.duel.cancel();F.contact.reset();W.cd=0;for(let i=0;i<K.hz*.6;i++){S.hp=100;H.inv=9;for(const o of K.foes)o.hp=99;K.pin(K.foes[0],H.pos.clone().addScaledVector(K.dir(),-400));__M.update(1/K.hz)}for(const o of K.foes){o.hp=99;F.damage.reset(o)}F.contact.log.length=0;W.cd=0};
   // cios id; place(t) ustawia cele przed każdą klatką; wynik: dziennik kontaktów celu i straty HP
   K.cut=(id,place,sec=.85)=>{K.rest();const p0=H.pos.clone();F.duel.start(id);const h=K.foes.map(o=>o.hp),n=Math.round(K.hz*sec);for(let i=0;i<n;i++){place?.(i/K.hz,p0);S.hp=100;H.inv=9;__M.update(1/K.hz)}
    const drops=K.foes.map((o,i)=>+((h[i]-o.hp)/F.damage.scale("mob",o)).toFixed(2)),log=F.contact.log.filter(x=>K.foes.includes(x.o)).map(x=>({i:K.foes.indexOf(x.o),how:x.how,d:x.d,rel:x.rel}));for(const o of K.foes)o.hp=99;return {drops,log}};
  });
  ok('w strefie jest co najmniej trzy cele (najeźdźcy, zwierzęta)',await p.evaluate(()=>K.foes.length>=3));
  const DIST=[10,14,18,22,26,30,34,38,44,50,60,80],table={};
  for(const hz of RATES){
   const t=table[hz]=await p.evaluate(([hz,DIST])=>{K.hz=hz;const r={};for(const id of ['Dawn','Zenith','East','West','Crown','Fall'])r[id]=DIST.map(D=>{const d=K.dir(),x=K.cut(id,(t,p0)=>{K.pin(K.foes[0],p0.clone().addScaledVector(d,D));for(const o of K.foes.slice(1))K.pin(o,p0.clone().addScaledVector(d,-300))});return x.drops[0]>0?x.log.find(l=>l.i===0&&l.how!=='blocked')?.how||'?':''});return r},[hz,DIST]);
   for(const id in t){const far=DIST.filter((d,i)=>t[id][i]).at(-1),max=await p.evaluate(id=>F.contact.reachOf(id)+4.5,id);
    ok(`${hz} Hz ${id}: trafia bez luk do ${far} j., nie dalej niż widoczna fala (${max.toFixed(0)} j.)`,far<=max&&far>=max-9&&t[id].slice(0,DIST.indexOf(far)+1).every(Boolean),t[id])}
   ok(`${hz} Hz: w zwarciu trafia sama klinga albo jej krawędź`,Object.values(t).every(r=>['blade','edge'].includes(r[0])&&['blade','edge'].includes(r[1])),t)}
  if(RATES.length>1)ok('zasięg taki sam przy każdej liczbie klatek',RATES.every(h=>JSON.stringify(Object.values(table[h]).map(r=>r.map(x=>!!x)))===JSON.stringify(Object.values(table[RATES[0]]).map(r=>r.map(x=>!!x)))),table);
  for(const hz of RATES){
   const r=await p.evaluate(hz=>{K.hz=hz;const V=(...a)=>new G.THREE.Vector3(...a),put=(p0,d,up,i,a,D)=>K.pin(K.foes[i],p0.clone().addScaledVector(d.clone().applyAxisAngle(up,a),D)),up=G.H.pos.clone().sub(F.landed.ctr).normalize();
    const d=K.dir(),R={};
    R.multi=K.cut('East',(t,p0)=>{put(p0,d,up,0,.6,12);put(p0,d,up,1,0,12);put(p0,d,up,2,-.6,12)});
    R.behind=K.cut('Dawn',(t,p0)=>{put(p0,d,up,0,0,12);put(p0,d,up,1,0,55);put(p0,d,up,2,0,62)});
    R.back=K.cut('Zenith',(t,p0)=>{put(p0,d,up,0,Math.PI,16);put(p0,d,up,1,Math.PI,24);put(p0,d,up,2,Math.PI*.8,20)});
    R.miss=K.cut('Dawn',(t,p0)=>{for(let i=0;i<3;i++)put(p0,d,up,i,i,60+i)});
    // cel mały (r 1,8) biegnie z 60 j. na bohatera z prędkością 170 j./s: przecina falę w obie strony
    const f=K.foes[0],sc=f.sc;f.sc=.4;R.run=K.cut('East',(t,p0)=>{put(p0,d,up,0,0,Math.max(5,60-170*Math.max(0,t-.12)));put(p0,d,up,1,Math.PI,200);put(p0,d,up,2,Math.PI,200)});f.sc=sc;
    return R},hz);
   ok(`${hz} Hz: jedno cięcie trafia trzy cele stojące przed bohaterem`,r.multi.drops.every(x=>x>0),r.multi);
   ok(`${hz} Hz: każdy cel dostaje jeden raz tyle samo`,new Set(r.multi.drops).size===1&&r.multi.log.length===3,r.multi);
   ok(`${hz} Hz: cele 43–50 j. za trafionym nie dostają nic`,r.behind.drops[0]>0&&!r.behind.drops[1]&&!r.behind.drops[2],r.behind);
   ok(`${hz} Hz: cele za plecami nie dostają nic`,r.back.drops.every(x=>!x),r.back);
   ok(`${hz} Hz: cios w pustkę niczego nie rani`,r.miss.drops.every(x=>!x)&&!r.miss.log.length,r.miss);
   ok(`${hz} Hz: cel wbiegający w cios z prędkością 170 j./s jest trafiony`,r.run.drops[0]>0,r.run)}
  // ściana: bohater po jednej stronie walca ściany, najeźdźca po drugiej; ten sam odstęp w otwartym terenie
  const w=await p.evaluate(()=>{K.hz=60;const T=G.THREE,{H}=G,b=F.landed,c=b.col,keep=H.pos.clone(),out=[];const list=[],drzewa=(F.life.zone.las?.items?.(400,false)||[]).map(e=>new T.Vector3(e[1],e[2],e[3]).add(b.ctr)),pien=p=>drzewa.some(q=>q.distanceTo(p)<3);for(let k=0;k<c.length;k+=5)if(c[k+3]>=6&&c[k+3]<11.2&&c[k+4]>12)list.push({p:new T.Vector3(c[k],c[k+1],c[k+2]),r:c[k+3]});
   // mury osobno, pradawne drzewa osobno: mur stoi zawsze, drzewo pada od ciosu
   const proba=(list,ile)=>{const out=[];
   for(const s of list){if(out.length>=ile)break;const n=s.p.clone().sub(b.ctr).normalize(),x=new T.Vector3(1,.3,.2).projectOnPlane(n).normalize();
    for(let a=0;a<6&&out.length<ile;a++){const d=x.clone().applyAxisAngle(n,a*1.047),R=s.r+5;const h=s.p.clone().addScaledVector(d,-R),e=s.p.clone().addScaledVector(d,s.r+7),put=()=>{const m=h.clone().sub(b.ctr).normalize();H.pos.copy(b.ctr).addScaledVector(m,(F.floorAt||F.heightAt)(b,m)+1.1);F.hd.copy(d);F.gy=undefined;H.gv.setScalar(0)};
     put();step(20);put();const f=K.dir();if(f.dot(d)<.9||H.pos.distanceTo(h)>12)continue;const D=R+s.r+7;
     const r=K.cut('Crown',(t,p0)=>{put();K.pin(K.foes[0],e);for(const o of K.foes.slice(1))K.pin(o,p0.clone().addScaledVector(d,-300))});out.push({D:+D.toFixed(1),drop:r.drops[0],log:r.log});if(ile===3)break}}return out};
   const mury=list.filter(s=>!pien(s.p)).sort((x,y)=>x.r-y.r),pnie=list.filter(s=>pien(s.p)&&s.r<8.5),stoi=s=>{for(let k=0;k<b.col.length;k+=5)if(Math.hypot(b.col[k]-s.p.x,b.col[k+1]-s.p.y,b.col[k+2]-s.p.z)<.5)return true;return false};out.push(...proba(mury,8));const las=proba(pnie,3),powalone=pnie.filter(s=>!stoi(s)).length;
   H.pos.copy(keep);step(30);const d=K.dir(),D=Math.max(...out.map(x=>x.D),24);const open=K.cut('Crown',(t,p0)=>{K.pin(K.foes[0],p0.clone().addScaledVector(d,D));for(const o of K.foes.slice(1))K.pin(o,p0.clone().addScaledVector(d,-300))});return {out,open,las,powalone,mury:mury.length,pnie:pnie.length}});
  ok('ściana zatrzymuje cios: '+w.out.length+' ustawień, za ścianą zero obrażeń',w.out.length>=3&&w.out.every(x=>!x.drop),w.out);
  ok('pradawne drzewo: cios, który je ścina, nie rani celu za pniem',w.las.length>=1&&w.powalone>=1&&w.las.every(x=>!x.drop),{las:w.las,powalone:w.powalone,mury:w.mury,pnie:w.pnie});
  ok('ten sam odstęp bez ściany: trafienie',w.open.drops[0]>0,w.open);
  // bryła obrażeń = widoczna siatka: żebra fali i wierzchołki echa w tej samej chwili
  const g=await p.evaluate(()=>{K.hz=60;const T=G.THREE,out=[];for(const id of ['Dawn','East','Crown','Fall']){let worst=0,far=0,seen=0;const d=K.dir();K.rest();F.duel.start(id);
    for(let i=0;i<60;i++){__M.update(1/60);const s=F.contact.cur,w=s?.wave;if(!w||w.done)continue;const m=F.nova.trail.echoMeshes.filter(m=>m.visible).at(-1);if(!m)continue;const P=m.geometry.attributes.position,N=m.geometry.drawRange.count?m.geometry.drawRange.count/12+1:0,u=m.material.uniforms,e=1-(1-u.uE.value)**2,sc=1+(u.uS.value-1)*e,v=new T.Vector3(),q=new T.Vector3();
     let vis=0;for(let c=0;c<N;c++){v.fromBufferAttribute(P,c*3+1).sub(u.uP.value).multiplyScalar(sc).add(u.uP.value).applyMatrix4(m.matrixWorld);vis=Math.max(vis,v.distanceTo(G.H.pos))}
     let dmg=0;for(const r of w.ribs){q.copy(r[1]).sub(w.piv).multiplyScalar(1+(w.scale-1)*w.e).add(w.piv).addScaledVector(w.adv,w.e);dmg=Math.max(dmg,q.length())}seen++;worst=Math.max(worst,Math.abs(vis-dmg));far=Math.max(far,dmg)}
    out.push({id,seen,worst:+worst.toFixed(2),far:+far.toFixed(1)})}return out});
  ok('fala obrażeń pokrywa się z widoczną falą (różnica zasięgu czubka do 1,5 j. w każdej klatce)',g.every(x=>x.seen>=6&&x.worst<1.5),g);
  // lot: statek na wprost w zasięgu fali, poza zasięgiem i poza torem
  for(const hz of RATES){const r=await p.evaluate(hz=>{K.hz=hz;const {S,H,THREE:T}=G,W=F.W,V=(...a)=>new T.Vector3(...a);F.landed=null;H.pos.set(-30000,26000,-60000);H.gv.setScalar(0);H.spd=0;H.q.identity();step(30);
    const e=F.fleet.all().find(e=>e.type==='fighter'&&e.m&&!e.free&&!(e.dead>0)&&!(e.dying>0));e.m.visible=true;F.fleet.ensure(e);const R=F.fleet.rad(e),out={R:+R.toFixed(1)};
    K.sb??=F.sampleBlade;F.sampleBlade=dt=>{K.at?.();K.sb(dt)}; /* statek ma własny tor; ustawiany tuż przed pomiarem klingi */
    const go=(id,off,v=0)=>{F.duel.cancel();F.contact.reset();K.at=()=>e.m.position.copy(H.pos).add(V(0,9000,0));for(let i=0;i<hz*.6;i++)__M.update(1/hz);F.damage.reset(e);e.hp=undefined;F.fleet.ensure(e);const h=F.damage.left(e);W.cd=0;F.contact.log.length=0;F.duel.start(id);let min=h;
     for(let i=0;i<hz*.9;i++){const t=i/hz-.3;K.at=()=>e.m.position.copy(H.pos).add(off(G.fwd.clone(),t));S.hp=100;H.inv=9;if(v){H.spd=v}__M.update(1/hz);min=Math.min(min,F.damage.left(e))}H.spd=0;return +(h-min).toFixed(2)};
    out.near=go('Dawn',f=>f.multiplyScalar(R+20));out.mid=go('Dawn',f=>f.multiplyScalar(R+60));out.far=go('Dawn',f=>f.multiplyScalar(R+150));
    out.side=go('Dawn',f=>f.applyAxisAngle(V(0,1,0).applyQuaternion(H.q),Math.PI).multiplyScalar(R+45));
    out.cross=go('East',(f,t)=>{const r=V(1,0,0).applyQuaternion(H.q);return f.multiplyScalar(R+30).addScaledVector(r,900*(t-.12))});
    out.fast=go('West',f=>f.multiplyScalar(R+30),700);K.at=null;return out},hz);
   ok(`${hz} Hz lot: statek 20 i 60 j. przed bohaterem trafiony, 150 j. i za plecami nie`,r.near>0&&r.mid>0&&!r.far&&!r.side,r);
   ok(`${hz} Hz lot: statek przecinający tor ciosu 900 j./s i cios przy 700 j./s trafiają`,r.cross>0&&r.fast>0,r)}
  // fala naładowana zostaje: ten sam zasięg co dawniej
  const n=await p.evaluate(()=>{K.hz=60;const {H}=G,V=(...a)=>new G.THREE.Vector3(...a);const e=F.fleet.all().find(e=>e.type==='freighter'&&e.m&&!(e.dead>0)&&!(e.dying>0)&&!e.free);F.fleet.ensure(e);F.duel.cancel();F.contact.reset();
   // bohater 1500 j. obok frachtowca, kamera i nos w jego stronę
   const d=V(0,1,0);let dead=false;const put=()=>{H.pos.copy(e.m.position).addScaledVector(d,-1500);H.gv.setScalar(0);H.spd=0};window.__CAM=c=>{c.position.copy(H.pos).addScaledVector(d,-24);c.up.set(1,0,0);c.lookAt(e.m.position);c.updateMatrixWorld(true)};
   put();for(let i=0;i<30;i++){put();__M.update(1/60)}F.damage.reset(e);const h0=F.damage.left(e);F.W.cd=0;F.duel.start('Nova');for(let i=0;i<120;i++){__M.update(1/60);dead||=e.dying>0||e.dead>0||!(e.hp>0)}window.__CAM=null;return {dead,h0,nova:F.W.sunNova}});
  ok('fala naładowana nadal niszczy frachtowiec 1500 j. dalej jednym cięciem',n.dead,n);
  // podgląd dla programisty
  const d=await p.evaluate(()=>{F.contact.debug(true);F.duel.start('Dawn');step(25);const m=G.scene.getObjectByName('BladeContactDebug'),n=m.geometry.drawRange.count,vis=m.visible;F.contact.debug(false);return {n,vis,off:!m.visible,sweep:!!F.bladeSweep?.a}});
  ok('podgląd toru klingi, brył i kontaktów włącza się i gaśnie',d.vis&&d.n>100&&d.off&&d.sweep,d);
  ok('bez błędów strony',!errors.length,errors.slice(0,3));
 }finally{await o.browser?.close?.()}
 if(fail){console.log('FAIL '+fail);process.exit(1)}console.log('PASS walka/kontakt');process.exit(0)
})().catch(e=>{console.error(e);process.exit(1)});
