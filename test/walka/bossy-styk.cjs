'use strict';
/* Pociski i bohater a ciała bossów kampanii.   node test/walka/bossy-styk.cjs http://127.0.0.1:4173/
   1. Apep: głowa zatrzymuje pociski, dopóki ją widać; po jej rozpadzie nie zostaje niewidoczny punkt, a pocisk wysłany wcześniej nie krąży wokół niego
   2. Fenrir: pocisk staje na widocznej powierzchni tułowia, szyi i lodu (porównanie z promieniem na żywej siatce), HP schodzi tylko za głowę
   3. Fenrir: bohater nie przelatuje przez ciało przy żadnej prędkości i nie traci na tym HP; pieczęcie da się trafić; koszt */
const {open}=require('../flota/lib.cjs');
let fail=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fail++};
(async()=>{const s=await open(process.argv[2]),p=s.p;
 try{
  await p.goto(p.url());await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);await p.evaluate(()=>__M.startCamp());
  await p.waitForFunction(()=>__M.fen.model&&__M.apep.model&&G.S.running&&__M.apep.forma.ready&&__M.fen.forma.ready);
  const A=await p.evaluate(()=>{const T=G.THREE,H=G.H,S=G.S,B=__M.apep,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);window.V3=V;for(const o of G.A)o.alive=false;
   window.gdzieH=()=>V(0,1500,0);window.spokojB=()=>{};window.kr=(n,dt=1/60,hp=true)=>{for(let i=0;i<n;i++){if(hp)S.hp=100;const g=gdzieH();if(g){H.inv=9;H.pos.copy(g);H.spd=0}H.cd=9;spokojB();__M.update(dt)}};
   const kula=new T.SphereGeometry(1),mk=new T.MeshBasicMaterial();
   // pocisk z punktu od w kierunku k; zwraca miejsce zatrzymania albo null
   window.strzel=(od,k,vel=560,max=150,tgt=null)=>{const m=new T.Mesh(kula,mk);m.position.copy(od);G.scene.add(m);const q={m,v:k.clone().normalize().multiplyScalar(vel),life:9,r:7,tgt};G.shots.push(q);for(let i=0;i<max;i++){kr(1);if(!G.shots.includes(q))return m.position.clone()}G.scene.remove(m);G.shots.splice(G.shots.indexOf(q),1);return null};
   const o={};__M.apepWake();spokojB=()=>{B.tele=9;B.spit=9};kr(600);const u=()=>B.pos[0].clone().normalize();__M.planet.visible=false;
   let hp=B.hpHead;o.zywa=!!strzel(B.pos[0].clone().addScaledVector(u(),300),u().negate(),560,60,B.pos[0])&&B.hpHead===hp-1;
   B.alive.fill(false);const si=window.setInterval;window.setInterval=()=>0;/* wybuch planety nie miesza się do pomiaru */__M.apepDie();window.setInterval=si;kr(20);
   const glowa=()=>{let w=false;G.scene.traverse(x=>{if(x===B.model){w=true;for(let q=x;q;q=q.parent)if(!q.visible)w=false}});return w};o.widac=glowa();o.spada=!!strzel(B.pos[0].clone().addScaledVector(u(),150),u().negate(),900,20);
   // pocisk już w locie, naprowadzany na głowę w chwili jej rozpadu
   o.lot=strzel(B.pos[0].clone().addScaledVector(u(),900),u().negate(),300,400,B.pos[0]);kr(120);o.widac2=glowa();
   o.po=[0,1,2,3,4,5].map(i=>{const k=V(i===0,i===1,i===2);if(i>2)k.setComponent(i-3,-1);return !!strzel(B.pos[0].clone().addScaledVector(k,-250),k,560,60)});
   __M.planet.visible=true;B.active=false;B.state='sleep';S.phase='fly';B.forma.hide();return o});
  ok(A.zywa,'Apep: żywa głowa zatrzymuje pocisk i traci 1 HP');ok(A.widac&&A.spada,'Apep: widoczna, spadająca głowa dalej zatrzymuje pocisk',A);
  ok(!A.widac2&&A.po.every(v=>!v),'Apep: po rozpadzie głowy sześć pocisków przelatuje przez jej miejsce',A.po);
  ok(A.lot===null,'Apep: pocisk wysłany przed rozpadem nie wraca do pustego punktu',A.lot);
  const F=await p.evaluate(()=>{const B=__M.fen,S=G.S,T=G.THREE,H=G.H,V=V3,o={};__M.nextLevel();for(const a of G.A)a.alive=false;__M.fenWake();const n0=B.base.clone().normalize(),bok=V(0,1,0).cross(n0).normalize(),gora=n0.clone().cross(bok).normalize();
   window.gdzieH=()=>B.base.clone().addScaledVector(n0,500);spokojB=()=>{B.vol=9;B.ring=9};kr(200);
   // pieczęcie osiągalne z zewnątrz i pod kątem 40° z czterech stron
   o.piecz=[];for(let i=0;i<S.sealsTotal;i++){const q=G.seals[i],n=q.wpos.clone().normalize(),x=V(.3,1,.2).cross(n).normalize(),y=n.clone().cross(x);let t=0;for(const k of [V(),x,x.clone().negate(),y,y.clone().negate()]){const d=n.clone().addScaledVector(k,.84).normalize();q.hp=3;strzel(q.wpos.clone().addScaledVector(d,350),d.clone().negate(),560,60);if(q.hp<3)t++}q.hp=3;o.piecz.push(t)}
   for(const q of G.seals)if(q.alive)__M.sealBreak(q);S.seals=S.sealsTotal;kr(5);B.hp=10;
   let siatka=null;B.forma.G.traverse(x=>{if(x.isSkinnedMesh)siatka=x});const rc=new T.Raycaster();let z=17;const los=()=>(z=(z*16807)%2147483647)/2147483647,c0=n0.clone().multiplyScalar(400);
   const R=[];o.pudla=0;o.pudlaZle=0;let proby=0;
   while(R.length<70&&proby++<400){const cel=c0.clone().addScaledVector(bok,(los()-.5)*460).addScaledVector(gora,(los()-.6)*420).addScaledVector(n0,los()*150),d=n0.clone().addScaledVector(bok,(los()-.5)*2.4).addScaledVector(gora,(los()-.5)*2.4).normalize(),od=cel.clone().addScaledVector(d,450),k=d.clone().negate();
    siatka.updateMatrixWorld(true);siatka.skeleton.update();siatka.boundingSphere=siatka.boundingBox=null;rc.set(od,k);rc.far=1200;const h=rc.intersectObject(siatka,false)[0];
    // pocisk ma 7 j. promienia: zahacza o krawędź, którą widzi dowolny z ośmiu promieni na jego obrysie
    const x1=V(.3,1,.2).cross(k).normalize(),y1=k.clone().cross(x1);let blisko=h?h.distance:1200;if(h)for(let i=0;i<8;i++){rc.set(od.clone().addScaledVector(x1,7*Math.cos(i*.785)).addScaledVector(y1,7*Math.sin(i*.785)),k);const e=rc.intersectObject(siatka,false)[0];if(e)blisko=Math.min(blisko,e.distance)}
    // pomijamy strzały, które wcześniej mija głowa albo planeta
    const ray=new T.Ray(od,k),kon=h?h.distance:1200,g=ray.closestPointToPoint(B.hd,V()),t=g.distanceTo(od);if(g.distanceTo(B.hd)<90&&t<kon+90)continue;const pl=ray.intersectSphere(new T.Sphere(V(),406),V());if(h&&pl&&pl.distanceTo(od)<h.distance+14)continue;if(!h)continue;
    const st=strzel(od,k,560+los()*500,150);// odległość miejsca zatrzymania od żywej siatki, liczona od najbliższego trójkąta
    const przy=st&&h.distance-st.clone().sub(od).dot(k)>20?(()=>{const P=siatka.geometry.attributes.position,ix=siatka.geometry.index.array,t=new T.Triangle(),c=V(),loc=siatka.worldToLocal(st.clone());let b=1e9;const w=[];for(let i=0;i<P.count;i++)w.push(siatka.getVertexPosition(i,V()));for(let i=0;i<ix.length;i+=3){t.set(w[ix[i]],w[ix[i+1]],w[ix[i+2]]);b=Math.min(b,t.closestPointToPoint(loc,c).distanceTo(loc))}return b})():0;
    R.push({przy,d:st?(a=>a>h.distance?h.distance-a:Math.max(0,blisko-a))(st.clone().sub(od).dot(k)):null,gdzie:B.forma.G.worldToLocal(h.point.clone()).toArray().map(Math.round),kosc:siatka.skeleton.bones[siatka.geometry.attributes.skinIndex.getX(h.face.a)].name,kat:Math.abs(h.face.normal.clone().transformDirection(siatka.matrixWorld).dot(k))})}
   o.n=R.length;o.przelot=R.filter(q=>q.d===null).length;const e=R.filter(q=>q.d!==null).map(q=>q.d).sort((a,b)=>a-b);o.blad={min:e[0],med:e[e.length>>1],p95:e[e.length*.95|0],max:e.at(-1)};o.przy=Math.max(...R.map(q=>q.przy));o.hp=B.hp;o.odstaje=R.filter(q=>q.d!==null&&(q.d<-12||q.d>30)).map(q=>({d:Math.round(q.d),przy:+q.przy.toFixed(1),p:q.gdzie.join(),k:q.kosc,kat:+q.kat.toFixed(2)}));
   // daleko obok ciała nic nie stoi na drodze
   o.obok=[bok,bok.clone().negate()].map(k=>!!strzel(B.base.clone().addScaledVector(k,420).addScaledVector(n0,500),n0.clone().negate(),560,45));
   {const hp=B.hp;strzel(B.hd.clone().addScaledVector(n0,300),n0.clone().negate(),560,60);o.glowa=hp-B.hp}
   // bohater: naloty na tułów i barki bez chwilowej nietykalności
   o.nalot=[];window.gdzieH=()=>null;const fw=new T.Vector3();for(const v of [120,300,700,1400])for(const [x,y] of [[-90,-90],[90,-90],[-150,-130],[0,-150]]){const cel=c0.clone().addScaledVector(bok,x).addScaledVector(gora,y),od=cel.clone().addScaledVector(n0,330),k=n0.clone().negate();rc.set(od,k);const h=rc.intersectObject(siatka,false)[0];if(!h)continue;H.pos.copy(od);H.gv?.setScalar(0);S.hp=100;let w=0,m=0;const pop=V(),kr1=V(),mat=siatka.material,str=mat.side;mat.side=T.DoubleSide;pop.copy(H.pos);
     // co klatkę znów przodem do ciała i z pełną prędkością
     for(let i=0;i<60;i++){H.inv=0;H.cd=9;H.spd=0;B.vol=B.ring=9;H.q.setFromRotationMatrix(new T.Matrix4().lookAt(V(),k.clone().negate(),gora));H.spd=v;__M.update(1/60);/* wejścia minus wyjścia przez siatkę na drodze bohatera */kr1.copy(H.pos).sub(pop);const L=kr1.length();if(L>1e-3&&H.pos.distanceTo(h.point)<400){kr1.divideScalar(L);rc.set(pop,kr1);rc.far=L;for(const e of rc.intersectObject(siatka,false))w+=e.face.normal.clone().transformDirection(siatka.matrixWorld).dot(kr1)<0?1:-1;m=Math.max(m,w)}pop.copy(H.pos)}mat.side=str;rc.far=1200;const dosz=H.pos.distanceTo(od)>1,r0=H.pos.length();/* odlot: przodem od planety, bez zakleszczenia */for(let i=0;i<60;i++){H.inv=9;H.cd=9;B.vol=B.ring=9;H.q.setFromRotationMatrix(new T.Matrix4().lookAt(V(),H.pos.clone().normalize().negate(),gora));H.spd=300;__M.update(1/60)}const odlot=Math.round(H.pos.length()-r0);S.hp=100;
     o.nalot.push({v,x,y,wejscia:m,koniec:w,ruch:dosz,odlot,hp:S.hp})}
   window.gdzieH=()=>B.base.clone().addScaledVector(n0,500);
   if(B.forma.styk){const t=performance.now();for(let i=0;i<2000;i++)B.forma.styk(c0.clone().addScaledVector(bok,(i%40-20)*10).addScaledVector(n0,(i/40|0)*2),14);o.us=(performance.now()-t)/2;o.ladowanie=B.forma.kolizjaMs}
   // po śmierci i rozpadzie nie zostaje przeszkoda
   B.active=false;B.dt=0;kr(150);o.poRozpadzie=!!strzel(c0.clone().addScaledVector(bok,-90).addScaledVector(gora,-60).addScaledVector(n0,300),bok,560,30);return o});
  ok(F.piecz.length===4&&F.piecz.every(v=>v>=3),'Fenrir: każda pieczęć dostępna z co najmniej 3 z 5 kierunków',F.piecz);
  ok(F.n>=60&&F.przelot===0,'Fenrir: żaden pocisk nie przelatuje przez widoczne ciało',{strzaly:F.n,przeloty:F.przelot});
  ok(F.blad.med!==undefined&&F.blad.min>-12&&F.blad.p95<30&&F.przy<12,'Fenrir: pocisk staje na widocznej powierzchni (odległość od siatki, j.)',{...F.blad,doSiatki:F.przy,odstaje:F.odstaje});
  ok(F.hp===10&&F.glowa===1,'Fenrir: trafienie w ciało nie zabiera HP, w głowę zabiera 1',{hp:F.hp,glowa:F.glowa});
  ok(F.obok.every(v=>!v),'Fenrir: obok ciała pocisk leci dalej',F.obok);
  ok(F.nalot.length>=12&&F.nalot.every(q=>q.ruch&&q.wejscia<=0&&q.odlot>150)&&F.nalot.every(q=>q.hp===100),'Fenrir: bohater nie wlatuje w ciało i nie traci HP',F.nalot);
  ok(F.us<60&&F.ladowanie<60,'koszt: jedno sprawdzenie poniżej 60 µs, przygotowanie poniżej 60 ms',{us:F.us,ms:F.ladowanie});
  ok(!F.poRozpadzie,'Fenrir: po rozpadzie ciała nie zostaje przeszkoda');
  ok(!s.errors.length,'brak błędów strony',s.errors)
 }catch(e){ok(false,'przebieg testu',e.stack)}finally{await s.close()}
 console.log(fail?'BŁĘDY: '+fail:'OK');process.exit(fail?1:0)})();
