'use strict';
/* ZIELONA: stały las i widoczność bohatera w gęstwinie. node test/glade/las.cjs http://127.0.0.1:4173/   (zmienne jak w test/README.md)
   1. DETERMINIZM: drzewa, głazy, krzewy, paprocie i punkty orientacyjne wokół trzech miejsc zapisane (pozycja w świecie, skala, obrót),
      potem odlot na inną planetę (strefa zwolniona) i powrót: zbiór identyczny; to samo po dojściu pieszo z innej strony.
   2. BEZ WYSKAKIWANIA: marsz 320 j. przez las; każdy egzemplarz, który pojawia się albo znika między klatkami, musi być w tej chwili
      wygaszony przez shader (waga wg zone.fadeOf / zone.LODR ≤ 0,06). Zasięg sprawdzania 600 j. od bohatera.
   3. GĘSTWINA: 6 najgęstszych miejsc, 4 kierunki marszu; bohater widoczny co najmniej w połowie swoich pikseli (miara jak walk360.cjs)
      i nigdy nie blokuje się na dłużej niż 1,5 s (gęstwina jest przechodnia). */
/* Części osobno: LAS_CZESC=staly|marsz|gestwina albo pliki las-staly.cjs, las-marsz.cjs, las-gestwina.cjs; bez zmiennej wszystkie po kolei. */
const CZESC=process.env.LAS_CZESC||'',czesc=n=>!CZESC||CZESC===n;if(CZESC&&!['staly','marsz','gestwina'].includes(CZESC))throw Error('nieznana część '+CZESC);
const {chromium}=require('playwright'),path=require('node:path');
(async()=>{
 const url=new URL(process.argv[2]||'http://127.0.0.1:4173/');url.searchParams.set('test','1');let fail=0;
 const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
 try{
  const p=await browser.newPage({viewport:{width:480,height:270}}),errors=[];p.setDefaultTimeout(600000);
  p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errors.push(m.text().slice(0,300))});
  if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>r.fulfill({path:path.join(process.env.MERIDIAN_THREE,r.request().url().split('@0.160.0/')[1].split('?')[0]),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}}));
  await p.addInitScript(()=>{window.__NORAF=true;window.__NOREN=true;window.__MUSOFF=true});
  if(+process.env.MERIDIAN_CPU>1)await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate',{rate:+process.env.MERIDIAN_CPU}); // wolniejszy komputer: ten sam wynik
  await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
  await p.evaluate(()=>__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free'&&F.cast?.ready&&F.mkProp);
  await p.evaluate(()=>{
   const {THREE:T,H,S,renderer,scene,camera}=G,V=(...a)=>new T.Vector3(...a);window.V=V;window.Z=F.planets.find(b=>b.n==='ZIELONA');let now=performance.now();
   window.fr=(n=1)=>{for(let i=0;i<n;i++){S.hp=100;H.inv=1e9;now+=1000/30;__M.frame(now)}};
   window.land=(b,d)=>{F.landed=b;F.gy=undefined;F.lb=1;H.pos.copy(b.ctr).addScaledVector(d,F.heightAt(b,d)+1);H.gv.setScalar(0);H.spd=0;F.ja=F.jv=0;F.jcOn=false;F.swim=0;F.hd=(Math.abs(d.y)<.9?V(0,1,0):V(1,0,0)).projectOnPlane(d).normalize()};
   window.dry=d=>Z.R*(F.tH(Z,d,true)-Z.sea);
   const KINDS=/^(tree|leaves|stone|bush|fern|log|shroom|ruin|rune|bluet)/;
   // egzemplarze strefy: [nazwa, pozycja w świecie, skala]
   window.items=(R)=>{const z=F.life.zone,out=[],m=new T.Matrix4(),q=V();z.root.updateMatrixWorld(true);
    const take=(o,name)=>{for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);const s=m.getMaxScaleOnAxis();q.setFromMatrixPosition(m).applyMatrix4(z.root.matrixWorld);const d=q.distanceTo(H.pos);if(d<R)out.push([name,q.x-Z.ctr.x,q.y-Z.ctr.y,q.z-Z.ctr.z,s,d])}};
    for(const [k,o] of Object.entries(z.groups))if(KINDS.test(k)){take(o,k);for(const c of o.children)if(c.isInstancedMesh)take(c,k)}
    // las na kaflach (motion/forest.js): egzemplarze z planu kafli, wraz z podszytem
    if(z.las)for(const [k,x,y,w,s] of z.las.items(R))out.push(['las:'+k,x,y,w,s,Math.hypot(x+Z.ctr.x-H.pos.x,y+Z.ctr.y-H.pos.y,w+Z.ctr.z-H.pos.z)]);return out};
   // porównanie zbiorów z tolerancją (układ strefy jest przeliczany względem innego środka, stąd błąd float32)
   window.match=(A,B,tol)=>{const g=new Map(),key=(n,x,y,z)=>n+'|'+x+'|'+y+'|'+z,c=v=>Math.floor(v/4);for(const e of B){const k=key(e[0],c(e[1]),c(e[2]),c(e[3]));(g.get(k)||g.set(k,[]).get(k)).push(e)}
    const lost=[];let worst=0;for(const a of A){let best=1e9;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(let l=-1;l<2;l++)for(const e of g.get(key(a[0],c(a[1])+i,c(a[2])+j,c(a[3])+l))||[]){const d=Math.hypot(a[1]-e[1],a[2]-e[2],a[3]-e[3])+Math.abs(a[4]-e[4]);if(d<best)best=d}
     if(best>tol)lost.push(a);else worst=Math.max(worst,best)}return {lost,worst}};
   const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
   window.weight=([k,,,,s,d])=>{const z=F.life.zone,L=z.LODR.value;if(k.startsWith('las:'))return z.las.weight(k.slice(4),d);const f=z.fadeOf(k);
    if(f)return f[0]<0?sm(-f[1],-f[0],d):1-sm(f[0],f[1],d);
    if(/^treeMeshy/.test(k))return s>2.8?(d>900?0:1):1-sm(L.x,L.y,d);
    if(/^treeFar/.test(k))return sm(L.z,L.w,d)*(1-sm(z.FAR[0],z.FAR[1],d));if(/^(tree\d|leaves)/.test(k))return sm(L.x,L.y,d)*(1-sm(L.z,L.w,d));
    if(/^(ruin|rune)/.test(k))return d>900?0:1;return 1};
   const w=320,h=180,rt=new T.WebGLRenderTarget(w,h),buf=new Uint8Array(w*h*4);
   const shot=()=>{renderer.setRenderTarget(rt);renderer.render(scene,camera);renderer.readRenderTargetPixels(rt,0,0,w,h,buf);renderer.setRenderTarget(null);return buf.slice()};
   const diff=(a,c,mask)=>{let n=0;for(let i=0;i<a.length;i+=4)if((!mask||mask[i>>2])&&Math.abs(a[i]-c[i])+Math.abs(a[i+1]-c[i+1])+Math.abs(a[i+2]-c[i+2])>24){n++;if(!mask)M[i>>2]=1}return n},M=new Uint8Array(w*h);
   // wiatr koron zależy od performance.now: na czas czterech ujęć porównawczych zegar stoi
   window.visible=()=>{const clk=performance.now;const t0=clk.call(performance);performance.now=()=>t0;try{return vis4()}finally{performance.now=clk}};
   // bohater znika przez warstwy, nie visible: światła miecza i zbroi zostają, więc zmieniają się tylko jego własne piksele; cienie zamrożone.
   // Jednolity kolor bohatera: mierzone jest zasłonięcie, nie kontrast ciemnej zbroi na tle nocy
   const vis4=()=>{const hero={set visible(v){G.heroModel.traverse(o=>{if(!o.isLight)o.layers.set(v?0:7)})}},skin=[],flat=new T.MeshBasicMaterial({color:0xff00ff,fog:false,toneMapped:false}),auto=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;G.heroModel.traverse(o=>{if(o.isMesh){skin.push([o,o.material]);o.material=flat}});const b=F.landed,veg=[b.grp,b.propLod?.group].filter(Boolean);F.life.zone.root.traverse(o=>{if(o!==F.life.zone.root&&/^(tree|leaves|fern|palm|grass|tuft|shade|skyline|bush|bluet|stone|log|shroom|stump|flower|litter|ivy|mgla)/.test(o.name||''))veg.push(o)});
    const vis=veg.map(v=>v.visible),pw=renderer.getPixelRatio();renderer.setPixelRatio(1);const a=shot();hero.visible=false;const a0=shot();hero.visible=true;for(const v of veg)v.visible=false;const c=shot();hero.visible=false;const c0=shot();hero.visible=true;veg.forEach((v,i)=>v.visible=vis[i]);renderer.shadowMap.autoUpdate=auto;for(const [o,m] of skin)o.material=m;flat.dispose();renderer.setPixelRatio(pw);
    M.fill(0);const ref=diff(c,c0);return ref<20?null:diff(a,a0,M)/ref};
   land(Z,V(0,0,1));fr(8);window.LAS=!!F.life.zone.las;
   // miejsca testowe na lądzie: 3 do determinizmu, 6 najgęstszych do widoczności
   const c=[];for(let i=0;i<4000;i++){const y=1-2*(i+.5)/4000,a=i*2.39996,r=Math.sqrt(1-y*y),d=V(r*Math.cos(a),y,r*Math.sin(a));if(dry(d)>50&&dry(d)<240)c.push([F.life.zone.clearing(d),d])}
   c.sort((a,b)=>a[0]-b[0]);window.dense=[0,1,2,3,4,5].map(i=>c[Math.floor(i*c.length*.04)][1]);window.spots=[c[3][1],c[c.length>>1][1],c[Math.floor(c.length*.8)][1]];
  });
  // 1. determinizm
  if(czesc('staly'))for(let i=0;i<3;i++){
   const r=await p.evaluate(i=>{const N=F.planets.find(b=>b.n==='NEMEA'),d=spots[i];
    land(Z,d);fr(12);const A=items(120),id=F.life.zone.root.uuid;
    // odlot: inna planeta z własną strefą, potem powrót inną drogą (lądowanie 330 j. obok i dojście)
    land(N,V(0,0,1));fr(12);const away=F.landed?.n;
    land(Z,d);fr(12);const B=items(120),id2=F.life.zone.root.uuid,back=[match(A,B,.12),match(B,A,.12)];
    const t=(Math.abs(d.y)<.9?V(0,1,0):V(1,0,0)).projectOnPlane(d).normalize(),pos=G.H.pos.clone();
    for(const D of [330,240,150,60]){land(Z,d.clone().addScaledVector(t,D/Z.R).normalize());fr(4)}land(Z,d);fr(6);const C=items(120),walk=[match(A,C,.12),match(C,A,.12)];
    const f=x=>[x[0].lost.length,x[1].lost.length,+Math.max(x[0].worst,x[1].worst).toFixed(3)];const kinds={};for(const a of A)kinds[a[0].replace(/\d/,'')]=(kinds[a[0].replace(/\d/,'')]||0)+1;
    return {n:A.length,kinds,away,fresh:id!==id2,back:f(back),walk:f(walk),ex:back[0].lost.concat(walk[0].lost).slice(0,3)}},i);
   console.log('miejsce',i,JSON.stringify(r));
   ok(r.away==='NEMEA'&&r.fresh,'miejsce '+i+': strefa ZIELONEJ zwolniona i zbudowana od nowa');
   ok(r.n>=60&&r.back[0]===0&&r.back[1]===0,'miejsce '+i+': po odlocie i powrocie '+r.n+' obiektów w tych samych miejscach (różnic '+r.back[0]+'+'+r.back[1]+', odchyłka ≤ '+r.back[2]+' j.)');
   ok(r.walk[0]===0&&r.walk[1]===0,'miejsce '+i+': po dojściu z innej strony ten sam las (różnic '+r.walk[0]+'+'+r.walk[1]+')');
  }
  // 2. nic nie wyskakuje
  if(czesc('marsz')){const pop=await p.evaluate(()=>{land(Z,spots[1]);fr(20);let A=items(640);const seen={new:0,gone:0},bad=[];let dist=0,sc=0;const last=G.H.pos.clone(),t=G.H.pos.clone().sub(Z.ctr).normalize();let dir=V(1,0,0).projectOnPlane(t).normalize();
   for(let k=0;k<160;k++){// krok 2 j. na klatkę (szybszy niż bieg)
    const n=G.H.pos.clone().sub(Z.ctr).normalize().addScaledVector(dir,2/Z.R).normalize();if(dry(n)<20)dir.negate();land(Z,n);F.hd.copy(dir);fr(1);dist+=G.H.pos.distanceTo(last);last.copy(G.H.pos);
    const B=items(640),I=l=>l.filter(e=>e[5]<600),x=match(I(B),A,.3).lost,y=match(I(A),B,.3).lost;if(x.length+y.length)sc++;seen.new+=x.length;seen.gone+=y.length;
    // waga zniknięcia liczona dla bieżącej odległości
    for(const e of y)e[5]=Math.hypot(e[1]+Z.ctr.x-G.H.pos.x,e[2]+Z.ctr.y-G.H.pos.y,e[3]+Z.ctr.z-G.H.pos.z);
    for(const e of [...x,...y]){const w=weight(e);if(w>.06){let near=1e9;for(const q of x.includes(e)?A:B)if(q[0]===e[0])near=Math.min(near,Math.hypot(q[1]-e[1],q[2]-e[2],q[3]-e[3]));bad.push([k,x.includes(e)?'+':'-',e[0],+e[4].toFixed(2),Math.round(e[5]),+w.toFixed(2),+near.toFixed(2)])}}A=B}
   const kinds={};for(const e of bad)kinds[e[2]]=(kinds[e[2]]||0)+1;const over={};for(const [k,o] of Object.entries(F.life.zone.groups))if(o.userData.over)over[k]=o.userData.over;
   return {dist:Math.round(dist),seen,kinds,over,frames:sc,bad:bad.length,ex:bad.slice(0,8)}});
  console.log('marsz',JSON.stringify(pop));
  ok(pop.dist>=300&&pop.seen.new>200&&pop.seen.gone>200,'marsz '+pop.dist+' j.: las rozstawiany na nowo ('+pop.seen.new+' nowych, '+pop.seen.gone+' usuniętych egzemplarzy)');
  ok(pop.bad===0,'żaden widoczny egzemplarz nie pojawił się ani nie zniknął skokiem ('+pop.bad+')')}
  // 3. gęstwina
  if(czesc('gestwina')){const all=[];let stuck=0;
  for(let i=0;i<6;i++){const r=await p.evaluate(i=>{const out=[],K=G.keys;let stuck=0,cl=F.life.zone.clearing(dense[i]);
    for(let a=0;a<4;a++){land(Z,dense[i]);const n=dense[i],u=F.hd.clone(),v=V().crossVectors(n,u);F.hd.copy(u.multiplyScalar(Math.cos(a*Math.PI/2)).addScaledVector(v,Math.sin(a*Math.PI/2)));for(const o of F.life.zone?.people||[])if(o.hostile)o.hp=0;fr(6);K.KeyW=true;let still=0;const q=G.H.pos.clone();
     for(let k=0;k<5;k++){for(let j=0;j<12;j++){fr(1);still=G.H.pos.distanceTo(q)<.08?still+1:0;stuck=Math.max(stuck,still/30);q.copy(G.H.pos)}const w=visible();out.push(w===null?null:+w.toFixed(2))}K.KeyW=false;fr(2)}
    return {cl:+cl.toFixed(2),trees:items(60).filter(e=>/^(treeMeshy|las:(dab|buk|lipa|brzoza|klon|jarzab))/.test(e[0])).length,out,stuck:+stuck.toFixed(2)}},i);
   console.log('gęstwina',i,JSON.stringify(r));all.push(...r.out);stuck=Math.max(stuck,r.stuck)}
  const v=all.filter(x=>x!==null),min=Math.min(...v),mean=v.reduce((a,b)=>a+b,0)/v.length;
  ok(v.length===all.length,'bohater w kadrze we wszystkich '+all.length+' próbkach (poza kadrem '+(all.length-v.length)+')');
  ok(min>=.5,'bohater widoczny w gęstwinie: minimum '+min+', średnio '+mean.toFixed(2)+' (próg 0,5)');
  ok(stuck<=1.5,'gęstwina przechodnia: najdłuższy postój przy wciśniętym W '+stuck+' s')}
  ok(!errors.length,'bez błędów strony '+errors.slice(0,2).join(' | '));
 }finally{await browser.close()}
 console.log(fail?'FAIL '+fail:'PASS');process.exit(fail?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
