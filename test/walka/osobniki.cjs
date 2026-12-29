'use strict';
/* Osobniki (motion/species.js: traits i osobnik, motion/flyer.js: OSOBNIK): w żadnym stadzie, sforze, najeździe ani kluczu nie ma dwóch identycznych.
   node test/walka/osobniki.cjs http://127.0.0.1:4173/
   1. sześć światów: każda para tego samego gatunku różni się co najmniej trzema cechami widocznymi na ciele (skale kości i kolory odczytane z modelu w grze, nie z opisu)
   2. wiek: w stadzie jest przywódca, dorosłe i młode o innych proporcjach   3. ten sam osobnik po powrocie do puli wygląda tak samo
   4. znaki naprawdę zmieniają obraz (render z nimi i bez nich)   5. temperament i wygląd nie ruszają HP, wielkości w rozgrywce (sc) ani wrogości
   6. wiek drapieżników: podrostki mniejsze, z większą głową i krótszą grzywą, ciężki osobnik nigdy nie jest podrostkiem
   7. temperament: różny u sąsiadów, stały u osobnika, zmienia spokój (patrzenie, odpoczynek), a w walce ta sama zapowiedź, przerwa i obrażenia
   8. strumieniec: każdy strumień ma innego, zawsze tego samego; wielkość, proporcje, barwa i cętki naprawdę na modelu */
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
  // ---------- 6 i 7. wiek drapieżników i temperament ----------
  const W=await p.evaluate(async()=>{const M=await import('./motion/species.js'),{herds}=await import('./motion/herd.js'),out={wiek:{}},sr=a=>a.reduce((x,y)=>x+y,0)/a.length;
   for(const [k,SP] of Object.entries(M.SPECIES))if(SP.role==='predator'){const g={podrostek:[],dorosly:[],stary:[]};let ciezki=0;for(let id=0;id<120;id++){const o={id,land:k==='predator_lodowa'?'LODOWA':'',heavy:id%2===1},s=(id*.618034)%1,w=M.wiekDrapieznika(o,s),t=SP.traits(o,s);if(w==='podrostek'&&o.heavy)ciezki++;if(!o.heavy)g[w].push([t.vs,t.head??1,t.mane??1])}
    out.wiek[k]={ile:Object.values(g).map(a=>a.length),ciezki,d:[0,1,2].map(i=>+(sr(g.podrostek.map(a=>a[i]))/sr(g.dorosly.map(a=>a[i]))).toFixed(3))}}
   // sąsiedzi w stadzie: żadnych dwóch o tym samym usposobieniu; młode ciekawsze i mniej śmiałe od przywódcy
   const st=Array.from({length:20},(_,id)=>({id,phase:id*.9,hostile:false})),C=st.map(o=>({...M.charakter(o)})),r=(a,b)=>Math.max(...Object.keys(a).map(k=>Math.abs(a[k]-b[k])));let min=9;for(let i=0;i<20;i++)for(let j=0;j<i;j++)min=Math.min(min,r(C[i],C[j]));
   out.min=+min.toFixed(3);out.stale=st.every((o,i)=>r(M.charakter({id:o.id,phase:o.phase,hostile:false}),C[i])===0);out.mlode=st.filter(o=>o.id>5&&o.id%4===2).every(o=>M.charakter(o).smialosc<C[0].smialosc&&M.charakter(o).ciekawosc>=.7);
   // spokój: płochliwe zwierzę częściej podnosi głowę, ciekawy drapieżnik dłużej patrzy, leniwy dłużej leży
   const stado=ch=>{const h=herds(),L=Array.from({length:5},(_,id)=>({id,x:0,z:0,home:{x:0,z:0},phase:id,hostile:false,hp:3,sc:1,charakter:ch}));h.init(L,false);for(const o of L){o.x=o.pack.x+o.ox;o.z=o.pack.z+o.oz}let look=0,n=0;for(let i=0;i<1200;i++)for(const o of L){h.think(o,i*.25,.25,false);if(o.pose==='look'||o.pose==='graze'){n++;look+=o.pose==='look'}}return look/n};
   out.patrzy=[stado({smialosc:0,ciekawosc:.5,lenistwo:.5}),stado({smialosc:1,ciekawosc:.5,lenistwo:.5})].map(v=>+v.toFixed(2));
   const lowca=ch=>{const h=herds(),o={id:1,x:0,z:0,home:{x:0,z:0},phase:1,hostile:true,hp:3,sc:1,charakter:ch};h.init([o],false);o.mode='patrol';o.mt=1e9;o.wt=0;h.tick(.1,0,false,null,0,{x:90,z:0});h.think(o,0,.1,false);return o.spy};
   out.spy=[lowca({smialosc:.5,ciekawosc:0,lenistwo:.5}),lowca({smialosc:.5,ciekawosc:1,lenistwo:.5})].map(v=>+v.toFixed(2));
   // walka: ten sam drapieżnik, to samo ziarno decyzji, skrajne temperamenty -> ten sam przebieg co do klatki
   const Z=()=>F.life.zone,H=G.H,walka=ch=>{przybadz(0);const Q=Z();for(const a of Q.sky.actors)a.hostile=false;postaw(0,170);step(2);const o=Q.people.find(o=>o.hostile&&!o.raid&&o.hp>0);for(const q of Q.people)if(!q.person&&q!==o)q.hp=0;Object.assign(o,{hp:3,x:-6,z:196,yaw:Math.PI,home:{x:-6,z:200},cool:0,warn:0,stun:0,scare:0,fear:0,poise:0,dth:null,mode:'rest',mt:1e9,down:0,charakter:ch});// czysty start: minutniki spokoju i omijania przeszkód z poprzedniej walki oraz ziarno umysłu, inaczej już dwie walki tego samego temperamentu różnią się przebiegiem
    const start={x:-6,z:196,yaw:Math.PI,cool:0,warn:0,det:0,stuck:0,side:1,arc:1.3};Object.assign(o,start,{den:{x:-6,z:200},wt:9,spy:0,low:0,face:null,go:false,ustap:0,lu:undefined,lw:undefined,lt:undefined,sx:undefined,prey:null,acc:0,gaze:0});o.mind=undefined;Q.foes.seed(77);step(1);Q.foes.seed(77);Object.assign(o,start);
    const z=[];let w=0,t=0,tor=0;for(let i=0;i<60*14;i++){postaw(0,170);G.S.hp=100;H.inv=0;G.S.lastHurt=-9;step(1);for(const v of [o.x,o.z,o.yaw,o.cool,o.hop||0])tor=(tor*31+v)%1e6;if(o.warn>0){if(!w)t=i;w++}else if(w){z.push([t,w,+(100-G.S.hp).toFixed(2),+o.cool.toFixed(2)]);w=0}}z.push(tor);return z};
   const a=walka({smialosc:0,ciekawosc:0,lenistwo:0}),b=walka({smialosc:1,ciekawosc:1,lenistwo:1});out.walka=[a,b];return out});
  ok(Object.values(W.wiek).every(q=>q.ile.every(n=>n>5)&&!q.ciezki&&q.d[0]<.97&&q.d[1]>1.04&&q.d[2]<.85),'drapieżniki: podrostki, dorosłe i stare; podrostek mniejszy, z większą głową i krótszą grzywą',W.wiek);
  ok(W.min>.02&&W.stale&&W.mlode,'temperament: każdy sąsiad inny, ten sam osobnik zawsze taki sam, młode ciekawskie i płochliwe',{min:W.min});
  ok(W.patrzy[0]>W.patrzy[1]+.1&&W.spy[1]>W.spy[0]+2,'temperament widać w spokoju: płochliwe częściej podnosi głowę, ciekawy drapieżnik dłużej patrzy',{patrzy:W.patrzy,spy:W.spy});
  ok(W.walka[0].length>3&&W.walka[0].some(q=>q[2]>0)&&JSON.stringify(W.walka[0])===JSON.stringify(W.walka[1]),'temperament nie rusza walki: te same chwile ataku, zapowiedzi, obrażenia i przerwy, ten sam tor ruchu klatka po klatce',W.walka);
  // ---------- 8. strumieniec ----------
  const R8=await p.evaluate(async()=>{const {osobnik}=await import('./motion/serpent.js'),L=Array.from({length:30},(_,i)=>osobnik('ŚWIAT'+i)),cechy=o=>[[o.wielkosc,.025],[o.glowa,.03],[o.szyja,.02],...o.barwa.map(v=>[v,.05]),[o.siwy,.05],[o.znaki[0],.5],[o.znaki[2],.04],[o.zar,.08],[o.ciekawosc,.08]];let min=99;for(let i=0;i<30;i++)for(let j=0;j<i;j++){const a=cechy(L[i]),b=cechy(L[j]);min=Math.min(min,a.filter((q,k)=>Math.abs(q[0]-b[k][0])>q[1]).length)}
   const w=F.cast.serpent,u=()=>{const x=w.material.userData.u??w.uniforms;return x},widac=n=>{if(n==='NEMEA')przybadz(0);else{przybadz('ZIELONA');const b=F.landed,Z=F.life.zone,c=Z.lm.near(G.H.pos.clone().sub(b.ctr).normalize(),4000).find(c=>c.kind==='fall');G.H.pos.copy(b.ctr).addScaledVector(c.n,F.heightAt(b,c.n)+1);G.H.gv.setScalar(0);F.gy=undefined;step(300)}return {key:w.state.osobnik&&JSON.stringify(w.state.osobnik),skala:w.root.scale.x,glowa:w.bones.Head.scale.x,szyja:w.bones.Neck1.scale.x,mix:u().uMix.value.toArray(),zn:u().uZnaki.value.toArray(),o:w.state.osobnik}};
   const a=widac('NEMEA'),b=widac('ZIELONA'),c=widac('NEMEA');return {min,wieki:[...new Set(L.map(o=>o.wiek))].length,a,b,staly:a.key===c.key&&a.skala===c.skala}});
  ok(R8.min>=3&&R8.wieki===3,'strumieniec: na 30 strumieniach nie ma dwóch podobnych, są młode, dorosłe i stare',R8.min);
  ok(R8.staly&&R8.a.key!==R8.b.key&&Math.abs(R8.a.skala-.8*R8.a.o.wielkosc)<1e-6&&Math.abs(R8.b.szyja-R8.b.o.szyja)<1e-6&&R8.a.zn.join()!==R8.b.zn.join(),'strumieniec: NEMEA i ZIELONA mają różne osobniki, cechy są na modelu, powrót daje tego samego',{nemea:[R8.a.o.wiek,+R8.a.skala.toFixed(3)],zielona:[R8.b.o.wiek,+R8.b.skala.toFixed(3)]});
  ok(!s.errors.length,'bez błędów strony',s.errors.slice(0,3));
 }finally{await s.close()}
 console.log(fail?'FAIL '+fail:'ALL PASS');process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
