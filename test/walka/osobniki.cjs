'use strict';
/* Osobniki (motion/species.js: traits i osobnik, motion/flyer.js: OSOBNIK): w żadnym stadzie, sforze, najeździe ani kluczu nie ma dwóch identycznych.
   node test/walka/osobniki.cjs http://127.0.0.1:4173/
   1. sześć światów: każda para tego samego gatunku różni się co najmniej trzema cechami widocznymi na ciele (skale kości i kolory odczytane z modelu w grze, nie z opisu)
   2. wiek: w stadzie jest przywódca, dorosłe i młode o innych proporcjach   3. ten sam osobnik po powrocie do puli wygląda tak samo
   4. znaki naprawdę zmieniają obraz (render z nimi i bez nich)   5. temperament i wygląd nie ruszają HP, wielkości w rozgrywce (sc) ani wrogości */
const {open}=require('../flota/lib.cjs'),{przybycie,SWIATY}=require('./przybycie.cjs');
let fail=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fail++};
(async()=>{const s=await open(process.argv[2]),p=s.p;
 try{
  await p.waitForFunction(()=>F.cast?.ready,null,{timeout:120000});await przybycie(p);
  await p.evaluate(()=>{
   const v=q=>q.toArray?q.toArray():[q];
   // to, co widać: skala całości, skale kości, barwy i układ znaków z materiału
   window.wyglad=r=>{const u=r.u?.uMix?r.u:r.mat.userData.u,bones=Array.isArray(r.bones)?r.bones:Object.values(r.bones),k={wielkosc:[r.sc||r.vs],kosci:bones.map(b=>b.scale.x)};
    if(u.uMix)Object.assign(k,{barwa:v(u.uMix.value),znaki:v(u.uPlam.value),rana:v(u.uRana.value)});
    else Object.assign(k,{barwa:[...v(u.uLo.value),...v(u.uHi.value),...r.mat.color.toArray(),u.uSpot.value.w],znaki:[u.uSpot.value.x*(u.uSpot.value.z>.02),u.uOsob.value.x,u.uOsob.value.y,...(u.uOsob.value.y>.1?v(u.uLata.value):[])],wiek:[u.uOsob.value.z,u.uOsob.value.w],tkanina:v(u.uTkan.value),postawa:[...r.post,r.tempo-1]});return k};
   const PROG={wielkosc:.025,kosci:.06,barwa:.06,znaki:.08,rana:.03,wiek:.15,tkanina:.1,postawa:.03};
   window.rozne=(a,b)=>Object.keys(PROG).filter(k=>a[k]&&(a[k].length!==b[k].length||Math.max(...a[k].map((x,i)=>Math.abs(x-b[k][i])))>PROG[k]));
   window.pary=L=>{let min=99,kto='',n=0;for(let a=0;a<L.length;a++)for(let b=0;b<a;b++){n++;const d=rozne(L[a].w,L[b].w);if(d.length<min){min=d.length;kto=L[b].id+'/'+L[a].id+': '+d}}return {n,min,kto}}});
  for(const [n,w] of SWIATY){
   const R=await p.evaluate(w=>{const [x,z]=przybadz(w),Z=F.life.zone,out={gat:{}},g={};for(const o of Z.people)if(!o.person&&!o.raid&&o.hp>0&&o.rig?.own)(g[o.rig.key]||=[]).push({id:(o.pack?o.pack.id+'.':'')+o.id,o,w:wyglad(o.rig)});
    for(const [k,L] of Object.entries(g)){out.gat[k]={ile:L.length,...pary(L)}}
    const stado=Object.entries(g).find(([k])=>k.startsWith('herd_'))?.[1]||[],m=stado.filter(q=>q.o.id>5&&q.o.id%4===2),d=stado.filter(q=>q.o.id&&!(q.o.id>5&&q.o.id%4===2));
    const gl=q=>q.o.rig.obj.getObjectByName('Head').scale.x;out.wiek={mlode:m.length,dorosle:d.length,wielkosc:[Math.max(...m.map(q=>q.o.rig.vs)),Math.min(...d.map(q=>q.o.rig.vs))],glowa:[Math.min(...m.map(gl)),Math.max(...d.map(gl))]};
    const A=Z.sky.actors.map(o=>({id:o.i,o,w:wyglad(o.rig)}));out.lat={ile:A.length,...pary(A),hp:A.every(q=>q.o.hp===4),mloda:A.filter(q=>q.o.rig.sc<.85).every(q=>!q.o.hostile)};return out},w);
   const G=Object.entries(R.gat);
   ok(G.length>=2&&G.every(([k,q])=>q.ile>1&&q.min>=3),n+': każda para tego samego gatunku różni się co najmniej trzema widocznymi cechami',R.gat);
   ok(R.wiek.mlode>0&&R.wiek.wielkosc[0]<R.wiek.wielkosc[1]*.8&&R.wiek.glowa[0]>R.wiek.glowa[1],n+': młode są mniejsze i mają większą głowę niż dorosłe',R.wiek);
   ok(R.lat.ile===5&&R.lat.min>=3&&R.lat.hp&&R.lat.mloda,n+': pięć różnych latających, młoda nigdy nie jest wroga',R.lat)}
  const N=await p.evaluate(()=>{przybadz(0);const T=G.THREE,out={},root=new T.Group();G.scene.add(root);const L=[];
   for(const K of ['mob_raider','mob_brute'])for(let k=0;k<6;k++){const i=F.cast.take(K),o={id:100+k,phase:k,raid:true,heavy:K==='mob_brute',hp:4,warn:0,cool:9,sc:1.55};i.owner=o;F.cast.drive(i,root,k*8,0,0,0,1.55,0,1/60,0,null);L.push({K,id:o.id,o,i,w:wyglad(i)})}
   for(const K of ['mob_raider','mob_brute'])out[K]=pary(L.filter(q=>q.K===K));
   // ten sam numer po oddaniu do puli i ponownym wzięciu, na innym egzemplarzu
   const a=L[1];const j=F.cast.take('mob_raider');j.owner={...a.o};F.cast.drive(j,root,60,0,0,0,1.55,0,1/60,0,null);out.staly=rozne(a.w,wyglad(j));out.hp=L.every(q=>q.o.hp===4&&q.o.sc===1.55);
   for(const q of L){q.i.owner=null;F.cast.give(q.i)}j.owner=null;F.cast.give(j);root.removeFromParent();
   // obraz: jedno ciało na szarym tle, z cechami osobnika i z wyłączonymi
   const R=G.renderer,rt=new T.WebGLRenderTarget(256,256),sc=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.1,200),sun=new T.DirectionalLight(0xffffff,2.5);sun.position.set(4,8,9);sc.background=new T.Color(.4,.4,.4);sc.add(sun,new T.AmbientLight(0xffffff,1.2));
   const zdj=()=>{const old=R.getRenderTarget();R.setRenderTarget(rt);R.clear();R.render(sc,cam);const b=new Uint8Array(256*256*4);R.readRenderTargetPixels(rt,0,0,256,256,b);R.setRenderTarget(old);return b},ile=(a,b)=>{let n=0,c=0;for(let k=0;k<a.length;k+=4){if(Math.abs(a[k]-a[0])+Math.abs(a[k+1]-a[1])+Math.abs(a[k+2]-a[2])>12)c++;if(Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2])>18)n++}return +(n/Math.max(1,c)).toFixed(3)};
   out.obraz={};for(const K of ['mob_raider','mob_brute','herd_nemea','herd_zielona','predator_nemea','predator_lodowa']){const i=F.cast.take(K),g=new T.Group();sc.add(g);let best=0;for(let id=1;id<6;id++){i.owner={id,phase:id*.7,hp:4,warn:0,cool:9,raid:K.startsWith('mob_'),pack:{id:0}};F.cast.drive(i,g,0,0,0,0,1,0,1/60,0,null);const H=i.eng.lib.height;cam.position.set(H*1.3,H*.7,H*1.9);cam.lookAt(0,H*.5,0);g.updateMatrixWorld(true);const a=zdj(),u=i.mat.userData.u,o=u.uOsob.value.clone(),t=u.uTkan.value.w;u.uOsob.value.set(o.x,0,0,0);u.uTkan.value.w=0;best=Math.max(best,ile(a,zdj()));u.uOsob.value.copy(o);u.uTkan.value.w=t}
     out.obraz[K]=best;i.owner=null;F.cast.give(i);g.removeFromParent()}
   rt.dispose();return out});
  ok(N.mob_raider.min>=3&&N.mob_brute.min>=3,'najeźdźcy: żadni dwaj zbirowie ani brutale nie są identyczni',[N.mob_raider,N.mob_brute]);
  ok(N.staly.length===0&&N.hp,'ten sam osobnik wygląda zawsze tak samo; HP i wielkość w rozgrywce bez zmian',N.staly);
  ok(Object.values(N.obraz).every(q=>q>.03),'znaki osobnika widać na obrazie (część pikseli ciała, która się zmienia)',N.obraz);
  ok(!s.errors.length,'bez błędów strony',s.errors.slice(0,3));
 }finally{await s.close()}
 console.log(fail?'FAIL '+fail:'ALL PASS');process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
