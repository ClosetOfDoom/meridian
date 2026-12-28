'use strict';
/* Wspólne sprawdziany lasów na silniku motion/forest.js (NEMEA, ZIELONA i kolejne planety). Nie jest testem: używają go las-nemea.cjs i las-zielona.cjs.
   start(url) otwiera grę bez rysowania w pętli; pomoc(p,{planeta,biom,opis}) wstawia do strony:
     N planeta, BIO opis biomu, fr(n,dt) klatki, land(b,d,to) lądowanie, dokad(d,x,z) kierunek przesunięty o x na wschód i z na południe,
     scratch(d,r) las policzony od zera ze świeżego planu, inGame(r) las w grze, differ(A,B,r) różnica zbiorów.
   Pozostałe funkcje: jedna = jeden sprawdzian, zwraca liczby; progi i PASS/FAIL są w teście planety. */
const {chromium}=require('playwright'),path=require('node:path');
exports.start=async adres=>{
 const url=new URL(adres||'http://127.0.0.1:4173/');url.searchParams.set('test','1');
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
 const p=await browser.newPage({viewport:{width:640,height:360}}),errors=[];p.setDefaultTimeout(600000);
 p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errors.push(m.text().slice(0,300))});
 if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>r.fulfill({path:path.join(process.env.MERIDIAN_THREE,r.request().url().split('@0.160.0/')[1].split('?')[0]),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}}));
 await p.addInitScript(()=>{window.__NORAF=true;window.__MUSOFF=true});
 if(+process.env.MERIDIAN_CPU>1)await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate',{rate:+process.env.MERIDIAN_CPU});
 await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
 await p.evaluate(()=>__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free'&&F.cast?.ready&&F.mkProp);
 return {browser,p,errors}};
exports.pomoc=(p,cfg)=>p.evaluate(async({planeta,biom,opis})=>{
 const {THREE:T,H,S}=G,V=(...a)=>new T.Vector3(...a),mod=n=>import(new URL('motion/'+n,document.baseURI).href);window.V=V;window.N=F.planets.find(b=>b.n===planeta&&!b.made);window.OBCA=F.planets.find(b=>b.n===(planeta==='LODOWA'?'ZIELONA':'LODOWA'));
 window.PL=await mod('forest-plan.js');window.GR=await mod('grid.js');window.BIO=(await mod(biom))[opis];window.VD=await mod('verdure.js');const Zw=!N.eco&&planeta==='ZIELONA';
 window.fr=(n=1,dt=1/30)=>{for(let i=0;i<n;i++){S.hp=100;H.inv=1e9;__M.update(dt);G.scene.updateMatrixWorld()}};
 window.dokad=(d,x,z)=>{const e=V(0,1,0).cross(d).normalize(),s=e.clone().cross(d);return d.clone().addScaledVector(e,x/N.R).addScaledVector(s,z/N.R).normalize()};
 window.land=(b,d,to)=>{if(b===N)window.SRODEK=d.clone();F.landed=b;F.gy=undefined;F.lb=1;H.pos.copy(b.ctr).addScaledVector(d,F.heightAt(b,d)+1);H.gv.setScalar(0);H.spd=0;F.ja=F.jv=0;F.jcOn=false;F.swim=0;F.hd=(to?to.clone():Math.abs(d.y)<.9?V(0,1,0):V(1,0,0)).projectOnPlane(d).normalize()};
 window.noweLm=()=>Zw?VD.landmarks(N,F.heightAt):null;
 // wszystkie rośliny w promieniu r policzone od zera; na końcu wiersza numer egzemplarza
 window.scratch=(d,r)=>{const q=PL.forestPlan(N,F.heightAt,BIO,noweLm()),out=[],c=V().copy(d).multiplyScalar(F.heightAt(N,d)+1);
  for(const [size,fn] of [[PL.TREE,'trees'],[PL.FLOOR,'floor']]){const M=N.R/size,R=size===PL.TREE?r:Math.min(r,110);for(const f of GR.faces(d,R+size,N.R,M).reverse())for(let y=f.y1;y>=f.y0;y--)for(let x=f.x1;x>=f.x0;x--){const a=q[fn](q.faces[f.ax*2+(f.sign<0?1:0)],x,y);for(let i=0;i<a.length;i+=q.W){const D=Math.hypot(a[i+1]-c.x,a[i+2]-c.y,a[i+3]-c.z);if(D<R)out.push([BIO.kinds[a[i]],a[i+1],a[i+2],a[i+3],a[i+4],D,a[i+5],a.ids?.[i/q.W]])}}}return out};
 // koło wokół punktu lądowania, nie wokół bohatera: pień potrafi go odsunąć o krok, a po ścięciu już nie
 window.inGame=r=>{const L=F.life.zone.las,c=SRODEK.clone().multiplyScalar(F.heightAt(N,SRODEK)+1),kolo=(a,R)=>a.map(e=>(e[5]=Math.hypot(e[1]-c.x,e[2]-c.y,e[3]-c.z),e)).filter(e=>e[5]<R);return kolo(L.items(r+12,false),r).concat(kolo(L.items(Math.min(r,110)+12).filter(e=>BIO.K[e[0]]>=BIO.runo),Math.min(r,110)))};
 window.klucz=e=>e[0]+'|'+e.slice(1,5).map(v=>v.toFixed(3)).join('|');
 // różnica zbiorów z pominięciem samej krawędzi promienia
 window.differ=(A,B,r)=>{const b=new Set(B.map(klucz)),a=new Set(A.map(klucz)),edge=e=>Math.abs(e[5]-r)<.3||Math.abs(e[5]-110)<.3;return A.filter(e=>!b.has(klucz(e))&&!edge(e)).length+B.filter(e=>!a.has(klucz(e))&&!edge(e)).length};
},cfg);
// to samo miejsce: plan od zera, odlot i powrót, dojście z innej strony
exports.determinizm=(p,d)=>p.evaluate(d=>{d=V(...d);land(N,d);fr(8);const A=inGame(560),S0=scratch(d,560),id=F.life.zone.root.uuid;land(OBCA,V(0,0,1));fr(8);const away=F.life.zone.root.uuid!==id;land(N,d);fr(8);const B=inGame(560);
 for(const D of [420,300,180,90,30]){land(N,dokad(d,D,0));fr(3)}land(N,d);fr(3);const C=inGame(560),k={};for(const e of A)k[e[0].replace(/\d/,'')]=(k[e[0].replace(/\d/,'')]||0)+1;
 return {n:A.length,k,away,plan:differ(A,S0,560),powrot:differ(A,B,560),pieszo:differ(A,C,560)}},d);
// pnie, kłody i głazy: koło w b.col, koło obejmuje drewno na wysokości bohatera, małe koło ma swój przedmiot
exports.kolizje=(p,dirs)=>p.evaluate(dirs=>{const o={pnie:0,bez:0,wystaje:0,widmo:0,kola:0,zlyR:0,ex:[]},K=BIO.K,L=()=>F.life.zone.las,vis={};
 const wood=(k,s)=>{const key=k+s.toFixed(2);if(vis[key])return vis[key];const mlo=K[k]>=BIO.mlode,g=L().LO[K[k]][0].geometry,P=g.attributes.position,C=g.attributes.laC,a=[];for(let i=0;i<P.count;i++)if(C.getW(i)<.5&&P.getY(i)*s>(mlo?.3:1.6)&&P.getY(i)*s<(mlo?1.3:5))a.push([P.getX(i)*s,P.getZ(i)*s]);return vis[key]=a};
 for(const q0 of dirs){land(N,V(...q0));fr(6);const inv=F.life.zone.frame.clone().invert(),col=[],dawne=new Set();for(let k=0;k<(N.pcol?.length||0);k+=5)dawne.add(N.pcol[k]+','+N.pcol[k+1]);const h=G.H.pos.clone().applyMatrix4(inv);for(let k=0;k<N.col.length;k+=5){const q=V(N.col[k],N.col[k+1],N.col[k+2]).applyMatrix4(inv);/* słupy i głazy spoza lasu (free.js, b.pcol) mają własny model: to nie widma */col.push([q.x,q.z,N.col[k+3],dawne.has(N.col[k]+','+N.col[k+1]),N.col[k+4]])}
  const near=(x,z,r)=>col.filter(c=>Math.hypot(c[0]-x,c[1]-z)<c[2]+r);
  for(const e of L().items(170,false)){const q=V(e[1],e[2],e[3]).add(N.ctr).applyMatrix4(inv),k=e[0],i=K[k],kl=i>=BIO.klody&&i<BIO.glazy,olb=i<3;o.pnie++;
   const own=near(q.x,q.z,kl?24*e[4]:olb?13*e[4]:2).filter(c=>Math.hypot(c[0]-q.x,c[1]-q.z)<(kl?24*e[4]:olb?14*e[4]:.6));if(!own.length){o.bez++;o.ex.push([k,'bez koła']);continue}for(const a of own)a[3]=true;
   if(i<BIO.klody){const w=wood(k,e[4]),cs=Math.cos(e[6]),sn=Math.sin(e[6]);let out=0;for(const [a,b] of w){const X=q.x+a*cs+b*sn,Z=q.z-a*sn+b*cs;if(!own.some(u=>Math.hypot(u[0]-X,u[1]-Z)<u[2]+.9))out++}
    // krzew to kępa: koło ma środek, boczne pędy są miękkie i przechodnie
    if(w.length>8&&out/w.length>(i>=BIO.mlode?.7:.12)){o.wystaje++;o.ex.push([k,e[4].toFixed(2),(out/w.length).toFixed(2)])}
    if(own.some(u=>u[2]>=6&&u[4]>11&&!(olb&&e[4]>1.3)||u[2]>12)){o.zlyR++;o.ex.push([k,e[4],'r≥6'])}}}
  for(const c of col)if(Math.hypot(c[0]-h.x,c[1]-h.z)<150){o.kola++;if(!c[3]){o.widmo++;o.ex.push(['widmo',+c[2].toFixed(1),+c[4].toFixed(1)])}}}
 o.ex=o.ex.slice(0,10);return o},dirs);
// 24 biegi prosto przed siebie po 7,5 s: gdzie bohater staje; przez leżącą kłodę ma go przenieść krótki skok
exports.biegi=(p,srodki)=>p.evaluate(S0=>{const o={biegi:0,droga:0,stoi:[],kloda:0,skok:0},K=BIO.K,klody=()=>F.life.zone.las.items(40,false).filter(e=>K[e[0]]>=BIO.klody&&K[e[0]]<BIO.glazy&&e[5]<24*e[4]).length;
 for(let k=0;k<24;k++){const c=V(...S0[k%S0.length]),a=k/24*6.283,x=120*Math.cos(a*3),z=120*Math.sin(a*5),cel=N.ctr.clone().addScaledVector(dokad(c,x+900*Math.cos(a),z+900*Math.sin(a)),N.R);land(N,dokad(c,x,z),cel.clone().sub(G.H.pos));for(const e of F.life.zone?.people||[])if(e.hostile)e.hp=0;fr(15);const w=G.H.pos.clone(),q0=w.clone();o.biegi++;
  const go=n=>{for(let i=0;i<n;i++){F.hd.copy(cel).sub(G.H.pos).projectOnPlane(G.H.pos.clone().sub(N.ctr).normalize()).normalize();G.keys.KeyW=G.keys.ShiftLeft=true;fr(1,1/60)}};
  for(let i=0;i<5;i++){go(90);if(G.H.pos.distanceTo(w)<15){if(klody()){o.kloda++;w.copy(G.H.pos);G.keys.Space=true;go(5);G.keys.Space=false;go(85);if(G.H.pos.distanceTo(w)>15)o.skok++}else o.stoi.push([k,i]);break}w.copy(G.H.pos)}
  o.droga+=G.H.pos.distanceTo(q0);G.keys.KeyW=G.keys.ShiftLeft=false}o.droga=Math.round(o.droga/24);return o},srodki);
// marsz, bieg i niski przelot: każda roślina widoczna wg wag shadera jest w liście swojego poziomu
exports.wyskakiwanie=(p,d)=>p.evaluate(d=>{const T=G.THREE,out={},K=BIO.K,q=V(),sm=T.MathUtils.smoothstep;
 const check=o=>{const L=F.life.zone.las,c=G.camera,inv=F.life.zone.frame.clone().invert(),cam=V().setFromMatrixPosition(c.matrixWorld).applyMatrix4(inv);L.group.updateMatrixWorld(true);
  const d=G.H.pos.clone().sub(N.ctr).normalize(),all=scratch(d,720),sets=new Map(),has=(mesh,x,y,z,k)=>{const rk=mesh.geometry.attributes.impK?.array,key=rk?'imp'+k:mesh;let s=sets.get(key);if(!s){s=new Set();const a=mesh.instanceMatrix.array;for(let i=0;i<mesh.count;i++){if(rk&&rk[i]!==k)continue;const X=Math.round(a[i*16+12]*2),Y=Math.round(a[i*16+13]*2),Z=Math.round(a[i*16+14]*2);for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(let w=-1;w<2;w++)s.add((X+u)+','+(Y+v)+','+(Z+w))}sets.set(key,s)}return s.has(Math.round(x*2)+','+Math.round(y*2)+','+Math.round(z*2))};
  for(const e of all){const k=K[e[0]],big=k<BIO.mlode;q.set(e[1],e[2],e[3]).add(N.ctr);const w=q.clone().applyMatrix4(c.matrixWorldInverse);if(w.z>-1)continue;w.applyMatrix4(c.projectionMatrix);if(Math.abs(w.x)>1||Math.abs(w.y)>1)continue;q.applyMatrix4(inv);
   const meshes=[...L.LO[k],...(big?[L.IMP]:[])],g=L.LO[k][0].geometry,H=big?g.boundingBox??(g.computeBoundingBox(),g.boundingBox):null;
   for(const mesh of meshes){const f=mesh.material.userData.fade,y=q.y+Math.min(Math.max(cam.y-q.y,0),(H?H.max.y:0)*e[4]*.8),D=Math.hypot(q.x-cam.x,y-cam.y,q.z-cam.z),w0=sm(D,f.x,f.y)*(1-sm(D,f.z,f.w));if(w0<=.03)continue;o.n++;if(!has(mesh,q.x,q.y,q.z,k)){o.brak++;if(o.ex.length<6)o.ex.push([e[0],Math.round(D),+w0.toFixed(2)])}}}};
 for(const [nazwa,v,alt,n] of [['marsz',.9,0,120],['bieg',2,0,120],['przelot',9,95,60]]){const o=out[nazwa]={n:0,brak:0,ex:[],kl:0},d0=V(...d),dir=V(0,1,0).cross(d0).normalize(),x=d0.clone();land(N,x,dir);fr(12);F.life.zone.las.stats.maxNaKlatke=0;
  for(let k=0;k<n;k++){x.addScaledVector(dir,v/N.R).normalize();if(alt){F.landed=null;G.S.hover=true;G.H.pos.copy(N.ctr).addScaledVector(x,F.heightAt(N,x)+alt);G.H.gv.setScalar(0);G.H.spd=0;G.H.q.setFromUnitVectors(V(0,0,1),dir.clone().projectOnPlane(x).normalize())}else land(N,x,dir);fr(1);if(k%12===11){check(o);o.kl++}}o.kafliNaKlatke=F.life.zone.las.stats.maxNaKlatke}
 return out},d);
// najazd kamery na najbliższego olbrzyma przez wszystkie progi szczegółu
exports.lod=(p,d)=>p.evaluate(d=>{const T=G.THREE,{renderer:r,scene,camera:c}=G,w=256,h=144,rt=new T.WebGLRenderTarget(w,h,{samples:4}),buf=new Uint8Array(w*h*4);land(N,V(...d));fr(20);const L=F.life.zone.las;
 const up=G.H.pos.clone().sub(N.ctr).normalize(),big=L.items(260,false).filter(e=>BIO.K[e[0]]<3).sort((a,b)=>a[5]-b[5])[0],P=V(big[1],big[2],big[3]).add(N.ctr);
 const grid=()=>{r.setRenderTarget(rt);r.render(scene,c);r.readRenderTargetPixels(rt,0,0,w,h,buf);r.setRenderTarget(null);const g=new Float32Array(16*9);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const o=(y*w+x)*4;g[(y>>4)*16+(x>>4)]+=(buf[o]+buf[o+1]+buf[o+2])/768}return g};
 const dir=V(1,0,0).projectOnPlane(up).normalize(),A=[],was=[c.position.clone(),c.quaternion.clone()];let prev=null;
 for(let D=400;D>30;D-=2){c.position.copy(P).addScaledVector(dir,D).addScaledVector(up,70+D*.12);c.up.copy(up);c.lookAt(P.clone().addScaledVector(up,32));c.updateMatrixWorld(true);const g=grid();if(prev){let s=0;for(let i=0;i<g.length;i++)s+=Math.abs(g[i]-prev[i]);A.push([D,s/g.length])}prev=g}
 c.position.copy(was[0]);c.quaternion.copy(was[1]);rt.dispose();const s=A.map(a=>a[1]).sort((a,b)=>a-b),med=s[s.length>>1];let skok=0,gdzie=0;for(let i=2;i<A.length-2;i++){const lok=(A[i-2][1]+A[i-1][1]+A[i+1][1]+A[i+2][1])/4,k=A[i][1]/Math.max(lok,med*.6);if(k>skok){skok=k;gdzie=A[i][0]}}return {rodzaj:big[0],klatek:A.length,med:+med.toFixed(4),max:+s.at(-1).toFixed(4),skok:+skok.toFixed(2),gdzie}},d);
exports.koszt=(p,miejsca)=>p.evaluate(M=>{const o={};for(const [n,d] of M){land(N,V(...d));fr(20);G.scene.updateMatrixWorld();const L=F.life.zone.las;let c=0,t=0,s=0;L.group.traverse(m=>{if(!m.isInstancedMesh||!m.count||!m.visible)return;const k=m.count*m.geometry.index.count/3;if(m.layers.mask===1<<27)s+=k;else{c++;t+=k}});o[n]={siatek:c,trojkatow:Math.round(t),cien:Math.round(s),...L.stats,ms:undefined}}return o},miejsca);
// krater w środku lasu: wynik jak z planu od zera, kafle poza zasięgiem zostają, reszta powstaje w kilku klatkach
exports.krater=(p,L0)=>p.evaluate(async L0=>{const X=await import(new URL('motion/terra.js',document.baseURI).href),o=[];let d;
 for(const [q,moc] of L0){d=V(...q);land(N,d);fr(12);const L=F.life.zone.las,A=inGame(560),byly=[new Map(L.trees),new Map(L.floors)],n0=L.stats.kafle;let naraz=0,klatek=0;
  X.excavate(N,d,moc,G,false);for(let i=0;i<90;i++){const k=L.stats.kafle;fr(1,1/60);const n=L.stats.kafle-k;if(n)klatek=i+1;naraz=Math.max(naraz,n)}
  const r=N.pits.at(-1).r,B=inGame(560);let tesame=0,poza=0,ruszone=0;for(const [m,size,b0] of [[L.trees,64,byly[0]],[L.floors,32,byly[1]]])for(const [k,c] of m){const old=b0.get(k);if(!old)continue;const same=old===c;if(same)tesame++;if(c.d.distanceTo(d)*N.R>r*1.35+size*.75+34){poza++;if(!same)ruszone++}}
  o.push({r:Math.round(r),roznic:differ(B,scratch(d,560),560),zmienione:differ(A,B,560),kafli:L.stats.kafle-n0,naraz,klatek,tesame,poza,ruszone})}
 N.pits.length=0;N.pitRev=(N.pitRev||0)+1;if(N.reference){N.mesh.geometry.dispose();N.mesh.geometry=N.reference;N.reference=null}fr(60);return {o,zasypane:differ(inGame(560),scratch(d,560),560)}},L0);
/* Ścinanie (F.forest): egzemplarz znika od razu ze wszystkich list i z b.col, nie wraca po odlocie, w odbudowanym kaflu ani po dojściu z innej strony,
   sąsiednie są identyczne, restore() przywraca las z planu. Materiał kikuta i kłody: linia cięcia dzieli bryłę bez luki, uFade gasi do zera. */
exports.scinanie=(p,d)=>p.evaluate(async d=>{const T=G.THREE,L=()=>F.life.zone.las,K=BIO.K,o={ms:0};d=V(...d);land(N,d);fr(12);const A=inGame(300);
 const kola=e=>{let n=0;for(let i=0;i<N.col.length;i+=5)if(Math.hypot(N.col[i]-N.ctr.x-e[1],N.col[i+1]-N.ctr.y-e[2],N.col[i+2]-N.ctr.z-e[3])<.6)n++;return n};
 // macierze w listach rysowania (siatki wszystkich poziomów, impostory, cienie) w miejscu egzemplarza
 const wListach=e=>{const q=V(e[1],e[2],e[3]).add(N.ctr).applyMatrix4(F.life.zone.frame.clone().invert());let n=0;L().group.updateMatrixWorld(true);L().group.traverse(m=>{if(!m.isInstancedMesh)return;const a=m.instanceMatrix.array;for(let i=0;i<m.count;i++)if(Math.hypot(a[i*16+12]-q.x,a[i*16+13]-q.y,a[i*16+14]-q.z)<.05)n++});return n};
 const cele=[];for(const gr of [k=>k<3,k=>k>=3&&k<BIO.mlode,k=>k>=BIO.mlode&&k<BIO.klody,k=>k>=BIO.glazy&&k<BIO.runo]){const e=A.filter(e=>gr(K[e[0]])&&e[5]<170&&!cele.some(c=>Math.hypot(c[1]-e[1],c[2]-e[2],c[3]-e[3])<14)).sort((a,b)=>a[5]-b[5])[0];if(e)cele.push(e)}
 o.cele=cele.map(e=>e[0]);o.przed=cele.map(e=>[kola(e),wListach(e)]);const padly=[];o.zwrot=[];
 for(const e of cele){const up=V(e[1],e[2],e[3]).normalize(),w=V(e[1],e[2],e[3]).add(N.ctr).addScaledVector(up,1.5),E=F.forest.fell(w,.4,1);o.ms=Math.max(o.ms,L().stats.scinka);if(E.length!==1){o.zwrot.push([e[0],E.length]);continue}
  const q=E[0],zly=q.kind!==e[0]||q.solid!==(/^gla/.test(e[0])?'rock':'wood')||!q.geo?.isBufferGeometry||Math.hypot(q.base.x-N.ctr.x-e[1],q.base.y-N.ctr.y-e[2],q.base.z-N.ctr.z-e[3])>.05||Math.abs(q.s-e[4])>1e-3||!(q.h>0&&q.r>0)||!F.forest.gone.get(N.n).has(q.id);if(zly)o.zwrot.push([e[0],q.kind,q.s,q.id]);padly.push([klucz(e),q.id])}
 o.po=cele.map(e=>[kola(e),wListach(e)]);const nie=new Set(padly.map(x=>x[0])),bez=A.filter(e=>!nie.has(klucz(e)));o.sasiedzi=differ(bez,inGame(300),300);
 // numer jest stały: świeży plan nadaje te same numery tym samym egzemplarzom
 const S0=new Map(scratch(d,300).filter(e=>e[7]).map(e=>[klucz(e),e[7]]));o.numery=padly.filter(([k,id])=>S0.get(k)!==id).length;o.powtorek=S0.size-new Set(S0.values()).size;
 fr(40);o.poPrzeliczeniu=cele.map(kola);
 const id=F.life.zone.root.uuid;land(OBCA,V(0,0,1));fr(8);o.odlot=F.life.zone.root.uuid!==id&&F.life.zone.las?.bio.id!==BIO.id;land(N,d);fr(12);o.powrot=differ(bez,inGame(300),300);o.kolaPowrot=cele.map(kola);
 for(const D of [900,300,60]){land(N,dokad(d,D,0));fr(4)}land(N,d);fr(6);o.pieszo=differ(bez,inGame(300),300);
 // duża kula ze zwykłym limitem
 o.limit=F.forest.fell(G.H.pos.clone(),60).length;o.ms=Math.max(o.ms,L().stats.scinka);
 // materiał: sama siatka w pustej scenie, liczone piksele nad i pod linią
 const r=G.renderer,s=new T.Scene(),W=128,Hh=256,rt=new T.WebGLRenderTarget(W,Hh),buf=new Uint8Array(W*Hh*4),kol=new T.Color();r.getClearColor(kol);const al=r.getClearAlpha();o.mat={};
 for(const k of [0,3,BIO.mlode,BIO.klody,BIO.glazy]){const geo=L().LO[k][0].geometry;geo.computeBoundingBox();const bb=geo.boundingBox,oz=k>=BIO.klody&&k<BIO.glazy,sr=bb.getCenter(V()),R=bb.getSize(V()).length()/2,dolY=Math.max(bb.min.y,0),ce=oz?0:dolY+(bb.max.y-dolY)*.3,cam=oz?new T.OrthographicCamera(-R,R,R*2,-R*2,.1,R*4):new T.OrthographicCamera(-R/2,R/2,R,-R,.1,R*4);cam.position.copy(sr).add(V(0,0,R*2));cam.lookAt(sr);cam.updateMatrixWorld(true);
  const m=F.forest.fallMaterial(geo),me=new T.Mesh(geo,m);me.frustumCulled=false;s.add(me);const u=m.userData.u,licz=(cut,side,fade)=>{u.uCut.value=cut;u.uSide.value=side;u.uFade.value=fade;r.setRenderTarget(rt);r.setClearColor(0,0);r.clear();r.render(s,cam);r.readRenderTargetPixels(rt,0,0,W,Hh,buf);r.setRenderTarget(null);const a=new Uint8Array(W*Hh);let n=0;for(let i=0;i<a.length;i++)if(buf[i*4]+buf[i*4+1]+buf[i*4+2]+buf[i*4+3]){a[i]=1;n++}return {a,n}};
  const cal=licz(-1e4,1,0),gora=licz(ce,1,0),dol=licz(ce,-1,0),znik=licz(-1e4,1,1);let luka=0,oba=0;for(let i=0;i<cal.a.length;i++){if(cal.a[i]&&!gora.a[i]&&!dol.a[i])luka++;if(gora.a[i]&&dol.a[i])oba++}o.mat[BIO.kinds[k]]={cal:cal.n,gora:gora.n,dol:dol.n,luka,oba,znik:znik.n};me.removeFromParent();m.dispose()}
 r.setClearColor(kol,al);rt.dispose();
 F.forest.restore();fr(60);o.gone=F.forest.gone.size;o.przywrocone=differ(inGame(300),scratch(d,300),300);o.kolaPrzywrocone=cele.map(kola);o.ms=+o.ms.toFixed(2);return o},d);
exports.ocenScinanie=(ok,s)=>{
 ok(s.cele.length===4&&!s.zwrot.length&&s.przed.every(x=>x[0]>0&&x[1]>0),'ścinanie: '+s.cele.join(', ')+' – fell() zwraca właściwy egzemplarz (niezgodnych '+s.zwrot.length+')');
 ok(s.po.every(x=>x[0]===0&&x[1]===0)&&s.poPrzeliczeniu.every(x=>x===0),'po ścięciu znika od razu z list rysowania, cieni i kolizji (zostało '+s.po.map(x=>x.join('/')).join(' ')+')');
 ok(s.numery===0&&s.powtorek===0,'numery egzemplarzy stałe i niepowtarzalne (zmienionych '+s.numery+', powtórzonych '+s.powtorek+')');
 ok(s.odlot&&s.sasiedzi===0&&s.powrot===0&&s.pieszo===0&&s.kolaPowrot.every(x=>x===0),'po odlocie i powrocie ścięte nie wracają, sąsiednie identyczne (różnic: od razu '+s.sasiedzi+', po powrocie '+s.powrot+', z innej strony '+s.pieszo+')');
 ok(s.limit===8,'limit 8 egzemplarzy na jedno wywołanie ('+s.limit+')');
 ok(Object.values(s.mat).every(m=>m.cal>150&&m.gora>20&&m.dol>20&&m.luka<=m.cal*.01&&m.znik===0),'przełom: obie części bez luki, uFade = 1 gasi do zera ('+Object.entries(s.mat).map(([k,m])=>k+' '+m.gora+'+'+m.dol+'/'+m.cal).join(', ')+')');
 ok(s.gone===0&&s.przywrocone===0&&s.kolaPrzywrocone.every(x=>x>0),'restore(): las znów jak z planu (różnic '+s.przywrocone+')');
 ok(s.ms<8,'koszt fell() najwyżej '+s.ms+' ms (< 8)')};
