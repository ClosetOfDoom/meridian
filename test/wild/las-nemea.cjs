'use strict';
/* LAS NEMEI (motion/nemea-forest.js, motion/forest-plan.js). node test/wild/las-nemea.cjs http://127.0.0.1:4173/   (zmienne jak w test/README.md)
   1. DETERMINIZM: zbiór drzew i podszytu w grze = zbiór policzony od zera z samego planu (świeży forestPlan), po odlocie i powrocie oraz po dojściu z innej strony.
   2. ZAKAZANE MIEJSCA: wokół 6 osad nic nie stoi na trakcie, placu, w budynkach, w rzece ani na miejscach startu i lądowania.
   3. KOLIZJE: każdy pień w zasięgu ma koło w b.col, koło obejmuje widoczne drewno na wysokości bohatera, każde małe koło ma swój przedmiot; wysokie koło r<6 = pień, r≥6 = ściana (tylko olbrzym2), niski cokół z przyporami do 11 j.;
      24 biegi prosto przed siebie: bohater nie grzęźnie między kołami (osobne koła na przypory zatrzymywały 16 z 24), a leżącą kłodę przeskakuje.
   4. BEZ WYSKAKIWANIA: marsz i niski przelot; w każdej sprawdzanej klatce każda roślina widoczna wg wag shadera jest w liście swojego poziomu.
   5. LOD: najazd kamery na olbrzyma przez wszystkie progi; zmiana obrazu między klatkami bez skoku.
   6. KOSZT: liczba siatek i trójkątów lasu w granicach.
   7. KRATER: grunt zmieniony startem albo ciosem; ten sam las co z planu, bez budowania wszystkich kafli w jednej klatce.
   8. ŚCINANIE (F.forest): zwalone drzewo nie wraca po odlocie i powrocie, sąsiednie są identyczne, kolizja znika (las-wspolne.cjs). */
const {chromium}=require('playwright'),path=require('node:path');
(async()=>{
 const url=new URL(process.argv[2]||'http://127.0.0.1:4173/');url.searchParams.set('test','1');let fail=0;
 const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
 try{
  const p=await browser.newPage({viewport:{width:640,height:360}}),errors=[];p.setDefaultTimeout(600000);
  p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errors.push(m.text().slice(0,300))});
  if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>r.fulfill({path:path.join(process.env.MERIDIAN_THREE,r.request().url().split('@0.160.0/')[1].split('?')[0]),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}}));
  await p.addInitScript(()=>{window.__NORAF=true;window.__MUSOFF=true});
  if(+process.env.MERIDIAN_CPU>1)await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate',{rate:+process.env.MERIDIAN_CPU});
  await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
  await p.evaluate(()=>__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free'&&F.cast?.ready&&F.mkProp);
  await p.evaluate(async()=>{
   const {THREE:T,H,S}=G,V=(...a)=>new T.Vector3(...a);window.V=V;window.N=F.planets.find(b=>b.n==='NEMEA');window.PL=await import(new URL('motion/forest-plan.js',document.baseURI).href);window.GR=await import(new URL('motion/grid.js',document.baseURI).href);
   window.fr=(n=1,dt=1/30)=>{for(let i=0;i<n;i++){S.hp=100;H.inv=1e9;__M.update(dt);G.scene.updateMatrixWorld()}};
   window.at=(i,x,z)=>{const s=N.sites[i],so=V().crossVectors(s.east,s.axis);return V().addScaledVector(s.axis,N.R*1.013).addScaledVector(s.east,x).addScaledVector(so,z).normalize()};
   window.land=(b,d,to)=>{F.landed=b;F.gy=undefined;F.lb=1;H.pos.copy(b.ctr).addScaledVector(d,F.heightAt(b,d)+1);H.gv.setScalar(0);H.spd=0;F.ja=F.jv=0;F.jcOn=false;F.swim=0;F.hd=(to?to.clone():Math.abs(d.y)<.9?V(0,1,0):V(1,0,0)).projectOnPlane(d).normalize()};
   // wszystkie rośliny w promieniu r policzone od zera
   window.scratch=(d,r)=>{const q=PL.forestPlan(N,F.heightAt),out=[],c=V().copy(d).multiplyScalar(F.heightAt(N,d)+1);
    for(const [size,fn] of [[PL.TREE,'trees'],[PL.FLOOR,'floor']]){const M=N.R/size,R=size===PL.TREE?r:Math.min(r,110);for(const f of GR.faces(d,R+size,N.R,M).reverse())for(let y=f.y1;y>=f.y0;y--)for(let x=f.x1;x>=f.x0;x--){const a=q[fn](q.faces[f.ax*2+(f.sign<0?1:0)],x,y);for(let i=0;i<a.length;i+=q.W){const D=Math.hypot(a[i+1]-c.x,a[i+2]-c.y,a[i+3]-c.z);if(D<R)out.push([PL.KINDS[a[i]],a[i+1],a[i+2],a[i+3],a[i+4],D])}}}return out};
   window.inGame=(r)=>{const L=F.life.zone.las;return L.items(r,false).concat(L.items(Math.min(r,110)).filter(e=>/^(paproc|taro|runo|sciolka|grzyby|korzen)/.test(e[0])))};
   // różnica zbiorów z pominięciem samej krawędzi promienia
   window.differ=(A,B,r)=>{const key=e=>e[0]+'|'+e.slice(1,5).map(v=>v.toFixed(3)).join('|'),b=new Set(B.map(key)),a=new Set(A.map(key)),edge=e=>Math.abs(e[5]-r)<.3||Math.abs(e[5]-110)<.3;return A.filter(e=>!b.has(key(e))&&!edge(e)).length+B.filter(e=>!a.has(key(e))&&!edge(e)).length};
  });
  // 1. determinizm
  for(const [nazwa,i,x,z] of [['lądowanie',0,0,105],['ścieżka',0,-9,345],['dzicz',3,820,640]]){
   const r=await p.evaluate(([i,x,z])=>{const d=at(i,x,z),L=F.planets.find(b=>b.n==='LODOWA');land(N,d);fr(8);const A=inGame(560),S0=scratch(d,560),id=F.life.zone.root.uuid;land(L,V(0,0,1));fr(8);const away=F.life.zone.root.uuid!==id;land(N,d);fr(8);const B=inGame(560);
    for(const D of [420,300,180,90,30]){land(N,at(i,x+D,z));fr(3)}land(N,d);fr(3);const C=inGame(560);const k={};for(const e of A)k[e[0].replace(/\d/,'')]=(k[e[0].replace(/\d/,'')]||0)+1;
    return {n:A.length,k,away,plan:differ(A,S0,560),powrot:differ(A,B,560),pieszo:differ(A,C,560)}},[i,x,z]);
   console.log(nazwa,JSON.stringify(r));ok(r.away&&r.n>400&&r.plan===0&&r.powrot===0&&r.pieszo===0,nazwa+': '+r.n+' roślin; różnic wobec planu policzonego od zera '+r.plan+', po powrocie '+r.powrot+', z innej strony '+r.pieszo);
  }
  // 2. zakazane miejsca (geometria osady liczona tu niezależnie od forest-plan.js)
  const zak=await p.evaluate(()=>{const bad=[];let n=0,budynki=0;
   for(let i=0;i<6;i++){land(N,at(i,0,105));fr(6);const s=N.sites[i],so=V().crossVectors(s.east,s.axis),I=F.life.zone.las.plan,st=G.S;
    const build=[],gruby=F.life.zone.las.items(260,false).filter(e=>/^olb/.test(e[0])); // budynki = ściany, które nie są olbrzymem
    for(let k=0;k<N.col.length;k+=5)if(N.col[k+3]>=6){const q=V(N.col[k],N.col[k+1],N.col[k+2]).sub(N.ctr);if(gruby.some(e=>Math.hypot(e[1]-q.x,e[2]-q.y,e[3]-q.z)<1.5))continue;q.normalize();const c=q.dot(s.axis);build.push([N.R*1.013*q.dot(s.east)/c,N.R*1.013*q.dot(so)/c,N.col[k+3]])}
    for(const e of scratch(at(i,0,60),330)){const q=V(e[1],e[2],e[3]).normalize(),c=q.dot(s.axis),x=N.R*1.013*q.dot(s.east)/c,z=N.R*1.013*q.dot(so)/c,T0=/^olb/.test(e[0])?5.5*e[4]:/^(sro|mlo|klo|gla)/.test(e[0])?1.6*e[4]:0;n++;
     const h=Math.hypot(x,z),why=Math.abs(x)<12.2+T0&&z>-6&&z<206?'trakt':h<20+T0?'plac':z>-104&&z<270&&Math.abs(x+49)<9+T0?'rzeka':Math.hypot(x,z-105)<12+T0?'start':Math.hypot(x+66,z-238)<8+T0?'lądowanie nad rzeką':build.some(b=>Math.hypot(b[0]-x,b[1]-z)<b[2]+T0*.6)?'budynek':'';if(why)bad.push([i,why,e[0],Math.round(x),Math.round(z)])}budynki+=build.length
   }return {n,budynki,bad:bad.length,ex:bad.slice(0,8)}});
  console.log('zakazane',JSON.stringify(zak));ok(zak.n>4000&&zak.budynki>=60&&zak.bad===0,zak.n+' roślin wokół 6 osad: na trakcie, placu, w budynkach, rzece i miejscach lądowania '+zak.bad);
  // 3. kolizje
  const kol=await p.evaluate(()=>{const o={pnie:0,bez:0,wystaje:0,widmo:0,kola:0,zlyR:0,ex:[]},L=()=>F.life.zone.las,vis={};
   // obrys drewna modelu (LOD0) między 1 a 5 j. nad gruntem: odległości od osi w 24 kierunkach
   const wood=(k,s)=>{const key=k+s.toFixed(2);if(vis[key])return vis[key];const g=L().LO[PL.K[k]][0].geometry,P=g.attributes.position,C=g.attributes.laC,a=[];for(let i=0;i<P.count;i++)if(C.getW(i)<.5&&P.getY(i)*s>(/^mlo/.test(k)?.3:1.6)&&P.getY(i)*s<(/^mlo/.test(k)?1.3:5))a.push([P.getX(i)*s,P.getZ(i)*s]);// młode: łodyga tuż nad ziemią (ogonki liści i gałązki są przechodnie)
    return vis[key]=a};
   for(const [i,x,z] of [[0,80,230],[0,-20,420],[2,700,300]]){land(N,at(i,x,z));fr(4);const inv=F.life.zone.frame.clone().invert(),col=[],h=G.H.pos.clone().applyMatrix4(inv);for(let k=0;k<N.col.length;k+=5){const q=V(N.col[k],N.col[k+1],N.col[k+2]).applyMatrix4(inv);col.push([q.x,q.z,N.col[k+3],false,N.col[k+4]])}
    const near=(x,z,r)=>col.filter(c=>Math.hypot(c[0]-x,c[1]-z)<c[2]+r);
    for(const e of L().items(170,false)){const q=V(e[1],e[2],e[3]).add(N.ctr).applyMatrix4(inv),k=e[0];o.pnie++;const own=near(q.x,q.z,/^klo/.test(k)?24*e[4]:/^olb/.test(k)?13*e[4]:2);const c=own.filter(c=>Math.hypot(c[0]-q.x,c[1]-q.z)<(/^klo/.test(k)?24*e[4]:/^olb/.test(k)?14*e[4]:.6));if(!c.length){o.bez++;o.ex.push([k,'bez koła']);continue}for(const a of c)a[3]=true;
     if(/^(olb|sro|mlo)/.test(k)){const w=wood(k,e[4]),cs=Math.cos(e[6]),sn=Math.sin(e[6]);let out=0;for(const [a,b] of w){const X=q.x+a*cs+b*sn,Z=q.z-a*sn+b*cs;if(!c.some(u=>Math.hypot(u[0]-X,u[1]-Z)<u[2]+.9))out++}if(w.length>8&&out/w.length>(k==='mlode2'?.7:.12))/* bananowiec to kępa: koło ma główny pęd, boczne są miękkie i przechodnie */{o.wystaje++;o.ex.push([k,e[4].toFixed(2),(out/w.length).toFixed(2)])}
      if(k!=='olbrzym2'&&c.some(u=>u[2]>=6&&u[4]>11||u[2]>12)){o.zlyR++;o.ex.push([k,'r≥6'])}}}
    // małe koła bliżej niż 150 j. bez przedmiotu z lasu (latarnie i domy należą do osady: sprawdzane tylko poza nią)
    const S0=N.sites[i],far=G.H.pos.clone().sub(N.ctr).normalize().distanceTo(S0.axis)*N.R>560;for(const c of col)if(Math.hypot(c[0]-h.x,c[1]-h.z)<150){o.kola++;if(far&&!c[3])o.widmo++}}
   o.ex=o.ex.slice(0,8);return o});
  console.log('kolizje',JSON.stringify(kol));ok(kol.pnie>60&&kol.bez===0,kol.pnie+' pni, kłód i głazów: bez koła w b.col '+kol.bez);ok(kol.wystaje===0,'koła obejmują widoczne drewno na wysokości bohatera (wystaje '+kol.wystaje+')');ok(kol.widmo===0&&kol.zlyR===0,'kół bez przedmiotu '+kol.widmo+' z '+kol.kola+', pni innych niż najgrubszy olbrzym o promieniu ≥ 6: '+kol.zlyR);
  // 3b. bieg prosto przed siebie: ile razy bohater staje (mniej niż 15 j. drogi w 1,5 s). Przy leżącej kłodzie może stanąć, ale jeden krótki skok ma go przez nią przenieść
  const bieg=await p.evaluate(()=>{const o={biegi:0,droga:0,stoi:[],kloda:0,skok:0};const klody=()=>F.life.zone.las.items(40,false).filter(e=>/^klo/.test(e[0])&&e[5]<24*e[4]).length;
   for(let k=0;k<24;k++){const a=k/24*6.283,x=70+330*Math.cos(a*3),z=520+300*Math.sin(a*5),cel=N.ctr.clone().addScaledVector(at(0,x+900*Math.cos(a),z+900*Math.sin(a)),N.R*1.013);land(N,at(0,x,z),cel.clone().sub(G.H.pos));fr(15);const w=G.H.pos.clone(),q0=w.clone();o.biegi++;
    const go=n=>{for(let i=0;i<n;i++){F.hd.copy(cel).sub(G.H.pos).projectOnPlane(G.H.pos.clone().sub(N.ctr).normalize()).normalize();G.keys.KeyW=G.keys.ShiftLeft=true;fr(1,1/60)}};
    for(let i=0;i<5;i++){go(90);if(G.H.pos.distanceTo(w)<15){if(klody()){o.kloda++;w.copy(G.H.pos);G.keys.Space=true;go(5);G.keys.Space=false;go(85);if(G.H.pos.distanceTo(w)>15)o.skok++}else o.stoi.push([k,i]);break}w.copy(G.H.pos)}
    o.droga+=G.H.pos.distanceTo(q0);G.keys.KeyW=G.keys.ShiftLeft=false}o.droga=Math.round(o.droga/24);return o});
  console.log('biegi',JSON.stringify(bieg));ok(bieg.stoi.length<=1&&bieg.droga>200,bieg.biegi+' biegów prosto przez las po 7,5 s, średnio '+bieg.droga+' j.: bohater utknął między pniami '+bieg.stoi.length+' razy (granica 1)');
  ok(bieg.kloda<=6&&bieg.skok===bieg.kloda,'zatrzymań przed leżącą kłodą '+bieg.kloda+' (granica 6), krótki skok przeniósł bohatera dalej '+bieg.skok+' razy');
  // 4. bez wyskakiwania
  const wys=await p.evaluate(()=>{const T=G.THREE,out={};const m=new T.Matrix4(),q=V(),sm=T.MathUtils.smoothstep;
   const check=o=>{const L=F.life.zone.las,c=G.camera,inv=F.life.zone.frame.clone().invert(),cam=V().setFromMatrixPosition(c.matrixWorld).applyMatrix4(inv);L.group.updateMatrixWorld(true);
    const d=G.H.pos.clone().sub(N.ctr).normalize(),all=scratch(d,720),sets=new Map(),has=(mesh,x,y,z,k)=>{const rk=mesh.geometry.attributes.impK?.array,key=rk?'imp'+k:mesh;let s=sets.get(key);if(!s){s=new Set();const a=mesh.instanceMatrix.array;for(let i=0;i<mesh.count;i++){if(rk&&rk[i]!==k)continue;const X=Math.round(a[i*16+12]*2),Y=Math.round(a[i*16+13]*2),Z=Math.round(a[i*16+14]*2);for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(let w=-1;w<2;w++)s.add((X+u)+','+(Y+v)+','+(Z+w))}sets.set(key,s)}return s.has(Math.round(x*2)+','+Math.round(y*2)+','+Math.round(z*2))};
    for(const e of all){const k=PL.K[e[0]];q.set(e[1],e[2],e[3]).add(N.ctr);const w=q.clone().applyMatrix4(c.matrixWorldInverse);if(w.z>-1)continue;w.applyMatrix4(c.projectionMatrix);if(Math.abs(w.x)>1||Math.abs(w.y)>1)continue;q.applyMatrix4(inv);
     const meshes=[...L.LO[k],...(k<6?[L.IMP]:[])],H=k<6?L.LO[k][0].geometry.boundingBox??(L.LO[k][0].geometry.computeBoundingBox(),L.LO[k][0].geometry.boundingBox):null;let sum=0;
     for(const mesh of meshes){const f=mesh.material.userData.fade,y=q.y+Math.min(Math.max(cam.y-q.y,0),(H?H.max.y:0)*e[4]*.8),D=Math.hypot(q.x-cam.x,y-cam.y,q.z-cam.z),w0=sm(D,f.x,f.y)*(1-sm(D,f.z,f.w));sum+=w0;if(w0<=.03)continue;o.n++;if(!has(mesh,q.x,q.y,q.z,k)){o.brak++;if(o.ex.length<6)o.ex.push([e[0],Math.round(D),+w0.toFixed(2)])}}
     }};
   for(const [nazwa,v,alt,n] of [['marsz',.9,0,120],['bieg',2,0,120],['przelot',9,95,60]]){const o=out[nazwa]={n:0,brak:0,ex:[],kl:0};const d0=at(0,60,700),dir=V(0,1,0).cross(d0).normalize(),d=d0.clone();land(N,d,dir);fr(12);F.life.zone.las.stats.maxNaKlatke=0;
    for(let k=0;k<n;k++){d.addScaledVector(dir,v/N.R).normalize();if(alt){F.landed=null;G.S.hover=true;G.H.pos.copy(N.ctr).addScaledVector(d,F.heightAt(N,d)+alt);G.H.gv.setScalar(0);G.H.spd=0;G.H.q.setFromUnitVectors(V(0,0,1),dir.clone().projectOnPlane(d).normalize())}else land(N,d,dir);fr(1);if(k%12===11){check(o);o.kl++}}o.kafliNaKlatke=F.life.zone.las.stats.maxNaKlatke}
   return out});
  for(const [k,o] of Object.entries(wys)){console.log(k,JSON.stringify(o));ok(o.n>500&&o.brak===0,k+': '+o.n+' sprawdzonych roślin w kadrze, brakujących w swoim poziomie '+o.brak)}
  // 5. przejścia LOD
  const lod=await p.evaluate(()=>{const T=G.THREE,{renderer:r,scene,camera:c}=G,w=256,h=144,rt=new T.WebGLRenderTarget(w,h,{samples:4}),buf=new Uint8Array(w*h*4);land(N,at(0,60,700));fr(20);const L=F.life.zone.las;
   const up=G.H.pos.clone().sub(N.ctr).normalize(),big=L.items(260,false).filter(e=>/^olb/.test(e[0])).sort((a,b)=>a[5]-b[5])[0],P=V(big[1],big[2],big[3]).add(N.ctr);
   const cam=c.clone();const grid=()=>{r.setRenderTarget(rt);r.render(scene,c);r.readRenderTargetPixels(rt,0,0,w,h,buf);r.setRenderTarget(null);const g=new Float32Array(16*9);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const o=(y*w+x)*4;g[(y>>4)*16+(x>>4)]+=(buf[o]+buf[o+1]+buf[o+2])/768}return g};
   const dir=V(1,0,0).projectOnPlane(up).normalize(),A=[];let prev=null;const was=[c.position.clone(),c.quaternion.clone()];for(const o of scene.children)if(o===G.H.g||o===G.hero)o.visible=o.visible;
   for(let D=400;D>30;D-=2){c.position.copy(P).addScaledVector(dir,D).addScaledVector(up,70+D*.12);c.up.copy(up);c.lookAt(P.clone().addScaledVector(up,32));c.updateMatrixWorld(true);const g=grid();if(prev){let s=0;for(let i=0;i<g.length;i++)s+=Math.abs(g[i]-prev[i]);A.push([D,s/g.length])}prev=g}
   c.position.copy(was[0]);c.quaternion.copy(was[1]);rt.dispose();const s=A.map(a=>a[1]).sort((a,b)=>a-b),med=s[s.length>>1];let skok=0,gdzie=0;for(let i=2;i<A.length-2;i++){const lok=(A[i-2][1]+A[i-1][1]+A[i+1][1]+A[i+2][1])/4,k=A[i][1]/Math.max(lok,med*.6);if(k>skok){skok=k;gdzie=A[i][0]}}return {klatek:A.length,med:+med.toFixed(4),max:+s.at(-1).toFixed(4),skok:+skok.toFixed(2),gdzie}});
  console.log('lod',JSON.stringify(lod));ok(lod.med>0&&lod.skok<2,'najazd 400 → 30 j. przez progi LOD: największa zmiana obrazu względem sąsiednich klatek ×'+lod.skok+' (przy '+lod.gdzie+' j., próg ×2)');
  // 6. koszt
  const koszt=await p.evaluate(()=>{const o={};for(const [n,x,z,tx,tz] of [['ladowanie',0,105,0,0],['las',80,190,140,260],['sciezka',2,240,15,288]]){land(N,at(0,x,z),at(0,tx,tz).sub(at(0,x,z)));fr(20);G.scene.updateMatrixWorld();const L=F.life.zone.las;let c=0,t=0,s=0;L.group.traverse(m=>{if(!m.isInstancedMesh||!m.count||!m.visible)return;const k=m.count*m.geometry.index.count/3;if(m.layers.mask===1<<27)s+=k;else{c++;t+=k}});o[n]={siatek:c,trojkatow:Math.round(t),cien:Math.round(s),...L.stats,ms:undefined}}return o});
  console.log('koszt',JSON.stringify(koszt));for(const [n,o] of Object.entries(koszt))ok(o.siatek<=58&&o.trojkatow<2.6e6&&o.cien<6e5,n+': '+o.siatek+' wywołań lasu (≤ 58), '+(o.trojkatow/1e6).toFixed(2)+' mln trójkątów (< 2,6), cień '+(o.cien/1e6).toFixed(2)+' mln (< 0,6)');
  // 7. krater (start z planety, cios z góry) w środku lasu: wynik jak z planu policzonego od zera, ale kafle poza zasięgiem krateru zostają, a reszta powstaje w kilku klatkach
  const kr=await p.evaluate(async()=>{const X=await import(new URL('motion/terra.js',document.baseURI).href),o=[];
   for(const [x,z,moc] of [[-9,345,.18],[400,700,1]]){const d=at(0,x,z);land(N,d);fr(12);const L=F.life.zone.las,A=inGame(560),byly=[new Map(L.trees),new Map(L.floors)],n0=L.stats.kafle;let naraz=0,klatek=0;
    X.excavate(N,d,moc,G,false);for(let i=0;i<90;i++){const k=L.stats.kafle;fr(1,1/60);const n=L.stats.kafle-k;if(n)klatek=i+1;naraz=Math.max(naraz,n)}
    const r=N.pits.at(-1).r,B=inGame(560);let tesame=0,poza=0,ruszone=0;for(const [m,size,b0] of [[L.trees,64,byly[0]],[L.floors,32,byly[1]]])for(const [k,c] of m){const old=b0.get(k);if(!old)continue;const same=old===c;if(same)tesame++;if(c.d.distanceTo(d)*N.R>r*1.35+size*.75+34){poza++;if(!same)ruszone++}}
    o.push({r:Math.round(r),roznic:differ(B,scratch(d,560),560),zmienione:differ(A,B,560),kafli:L.stats.kafle-n0,naraz,klatek,tesame,poza,ruszone})}
   N.pits.length=0;N.pitRev=(N.pitRev||0)+1;if(N.reference){N.mesh.geometry.dispose();N.mesh.geometry=N.reference;N.reference=null}fr(60);const d=at(0,400,700);return {o,zasypane:differ(inGame(560),scratch(d,560),560)}});
  console.log('krater',JSON.stringify(kr));ok(kr.o.every(q=>q.roznic===0&&q.zmienione>0)&&kr.zasypane===0,'krater w lesie: różnic wobec planu od zera '+kr.o.map(q=>q.roznic).join(' i ')+', po zasypaniu '+kr.zasypane);
  ok(kr.o.every(q=>q.poza>200&&q.ruszone===0&&q.klatek>1),'kafli poza zasięgiem krateru '+kr.o.map(q=>q.poza).join(' i ')+', z nich zbudowanych niepotrzebnie '+kr.o.map(q=>q.ruszone).join(' i ')+'; nowe powstają w '+kr.o.map(q=>q.klatek).join(' i ')+' klatkach');
  // 8. ścinanie (F.forest)
  {const L=require('./las-wspolne.cjs'),d=await p.evaluate(()=>at(0,400,700).toArray());await L.pomoc(p,{planeta:'NEMEA',biom:'biome-nemea.js',opis:'NEMEA'});const sc=await L.scinanie(p,d);console.log('ścinanie',JSON.stringify(sc));L.ocenScinanie(ok,sc)}
  ok(!errors.length,'bez błędów strony '+errors.slice(0,2).join(' | '));
 }finally{await browser.close()}
 console.log(fail?'FAIL '+fail:'PASS');process.exit(fail?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
