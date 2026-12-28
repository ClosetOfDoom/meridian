'use strict';
/* Rodzina wężowa: strumieniec (motion/serpent.js), wąż wodny strumieni NEMEI i ZIELONEJ.
   node test/walka/strumieniec.cjs http://127.0.0.1:4173/
   Model: 10 klipów, 23 kości, LOD, brak skoku poz. Gra: pływa w korycie, ciało idzie śladem głowy, przygląda się, grozi, nurkuje przed bohaterem,
   wynurza się dalej, nie jest celem ani postacią, znika na światach bez strumienia; tak samo przy 30/60/120 Hz. */
const {open}=require('../flota/lib.cjs'),{przybycie}=require('./przybycie.cjs');
let fail=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fail++};
const KLIPY=['swim','glide','flee','rise','look','down','warn','dive','surface','feed'];
(async()=>{const s=await open(process.argv[2]),p=s.p;
 try{
  await p.waitForFunction(()=>F.cast?.ready,null,{timeout:120000});await przybycie(p);
  const M=await p.evaluate(()=>{const w=F.cast.serpent;return {klipy:Object.keys(w.clips),kosci:Object.keys(w.bones).length,tri:w.lod.map(m=>m.geometry.index.count/3)}});
  ok(KLIPY.every(k=>M.klipy.includes(k)),'komplet 10 klipów',M.klipy);
  ok(M.kosci>=23&&M.tri.length===3&&M.tri[0]<=5000&&M.tri[0]>2*M.tri[1]&&M.tri[1]>1.5*M.tri[2],'szkielet i trzy poziomy szczegółu',{kosci:M.kosci,tri:M.tri});
  // strumień pod bohaterem: NEMEA przy osadzie, ZIELONA przy wodospadzie
  await p.evaluate(()=>{const T=G.THREE;window.W=()=>F.cast.serpent;
   window.doStrumienia=n=>{if(n==='NEMEA')przybadz(0);else{przybadz('ZIELONA');const b=F.landed,Z=F.life.zone,c=Z.lm.near(G.H.pos.clone().sub(b.ctr).normalize(),4000).find(c=>c.kind==='fall');G.H.pos.copy(b.ctr).addScaledVector(c.n,F.heightAt(b,c.n)+1);G.H.gv.setScalar(0);F.gy=undefined;step(300)}
    for(const o of F.life.zone.people)if(!o.person)o.hp=0;return !!W().root.parent};
   // bohater w odległości d od głowy, na brzegu po stronie dodatniej (układ rodzica strumieńca)
   window.odleg=(d,x0,z0)=>{const w=W(),P=w.root.parent,b=F.landed,H=G.H;P.updateWorldMatrix(true,false);const q=new T.Vector3((x0??w.state.x)+d,0,z0??w.state.z).applyMatrix4(P.matrixWorld).sub(b.ctr).normalize();H.pos.copy(b.ctr).addScaledVector(q,F.heightAt(b,q)+1);H.gv.setScalar(0);H.spd=0;F.gy=undefined;F.ja=F.jv=0;F.swim=0;G.S.hp=100;H.inv=1};
   window.reset=()=>{const w=W();w.off();odleg.d=0;step(1);w.state.next=99};
   window.poza=()=>Object.values(W().bones).map(b=>b.quaternion.clone())});
  for(const n of ['NEMEA','ZIELONA']){console.log('— '+n);
   ok(await p.evaluate(n=>doStrumienia(n),n),n+': strumieniec jest w strumieniu');
   const R=await p.evaluate(()=>{const w=W(),s=w.state,Z=F.life.zone,o={};
    const fall=w.env;o.cross=!!fall?.cross;
    // 60 s spokojnego pływania: w korycie, płynnie, za śladem głowy
    reset();s.next=3;let bok=-9,skok=0,krok=0,q=poza(),lx=s.x,lz=s.z,lm=s.mode,modes=new Set(),slad=0,slizg=0;/* klatki od początku ślizgu: po sekundzie fala wiosłowania już wygasła */const v=new G.THREE.Vector3();
    for(let i=0;i<60*60;i++){if(i%10===0)odleg(40);step(1);slizg=s.clip==='glide'?slizg+1:0;modes.add(s.mode);const [x,c]=fall.cross((s.z+107)/240);bok=Math.max(bok,Math.abs(s.x-x)-c);const z=poza();if(w.state.level===0&&lm===s.mode)for(let k=0;k<z.length;k++)skok=Math.max(skok,z[k].angleTo(q[k]));krok=Math.max(krok,Math.hypot(s.x-lx,s.z-lz)*60);q=z;lm=s.mode;lx=s.x;lz=s.z;
     if(i%10===0&&s.mode==='plynie'&&slizg>60){w.root.updateMatrixWorld(true);w.bones.Body8.getWorldPosition(v).applyMatrix4(w.root.parent.matrixWorld.clone().invert());let m=1e9;for(let k=0;k<w.trail.length;k+=2)m=Math.min(m,Math.hypot(v.x-w.trail[k],v.z-w.trail[k+1]));slad=Math.max(slad,m)}}
    Object.assign(o,{bok:+bok.toFixed(2),skok:+skok.toFixed(3),krok:+krok.toFixed(1),slad:+slad.toFixed(2),modes:[...modes],count:{...s.count}});
    // bohater wchodzi na brzeg: groźba, a potem nurkowanie
    reset();step(100);odleg(21);const seq=[];let naj=1e9;for(let i=0;i<60*6;i++){if(i%6===0&&w.root.visible)odleg(21);if(seq.at(-1)!==s.mode)seq.push(s.mode);step(1)}o.grozi=seq;
    // bohater biegnie prosto na niego (30 j./s): nie zdąży go dotknąć
    reset();step(100);let d=60,dot=1e9;for(let i=0;i<60*5;i++){d=Math.max(0,d-.5);odleg(d);step(1);if(s.mode==='nurkuje')break;dot=Math.min(dot,s.D)}o.dotyk=+dot.toFixed(1);
    // pod wodą niewidoczny, wraca z dala od bohatera
    let t=0;while(s.mode!=='wynurza'&&t<60*30){odleg(0);step(1);t++}o.wraca=s.mode;w.root.parent.updateWorldMatrix(true,false);o.wracaD=+Math.hypot(...lok(s)).toFixed(0);function lok(s){const q=G.H.pos.clone().applyMatrix4(w.root.parent.matrixWorld.clone().invert());return [q.x-s.x,q.z-s.z]}
    // huk w pobliżu
    reset();step(60);Z.scare(w.root.getWorldPosition(v),10,true);o.huk=s.mode;
    // nie jest postacią ani celem
    o.osoba=Z.people.some(q=>q.rig===w||q.m===w.root);const hp=G.S.hp;Z.hit(w.root.getWorldPosition(v),6,50);step(10);o.zyje=!!w.root.parent;o.hp=G.S.hp===hp;
    return o});
   ok(R.cross&&R.bok<=-1&&R.krok<14,n+': minuta pływania w korycie, bez skoków położenia',{zapasDoBrzegu:-R.bok,maksPredkosc:R.krok});
   ok(R.skok<.25,n+': kości bez szarpnięć (największy obrót w klatce, rad)',R.skok);
   ok(R.slad>0&&R.slad<1,n+': w ślizgu tył ciała idzie śladem głowy (odchylenie; przy wiosłowaniu dochodzi fala z klipu)',R.slad);
   ok(['plynie','podnosi','patrzy','opuszcza','zeruje'].every(k=>R.modes.includes(k)),n+': pływa, żeruje i przygląda się bohaterowi',R.modes);
   ok(R.grozi.join().includes('podnosi,grozi,nurkuje,pod'),n+': z bliska podnosi się, grozi i nurkuje',R.grozi);
   ok(R.dotyk>5,n+': nurkuje, zanim bohater go dotknie (najmniejsza odległość)',R.dotyk);
   ok(R.wraca==='wynurza'&&R.wracaD>26,n+': wynurza się z dala od bohatera',{mode:R.wraca,D:R.wracaD});
   ok(R.huk==='nurkuje',n+': huk go płoszy',R.huk);
   ok(!R.osoba&&R.zyje&&R.hp,n+': nie jest postacią ani celem');
   // ta sama podróż przy 30, 60 i 120 Hz
   const H=await p.evaluate(()=>[30,60,120].map(hz=>{reset();const s=W().state;for(let i=0;i<20;i++){odleg(40);step(hz,hz)}return [s.x,s.z,s.mode]}));
   ok(H.every(h=>h[2]===H[1][2]&&Math.hypot(h[0]-H[1][0],h[1]-H[1][1])<2.5),n+': 20 s tak samo przy 30/60/120 Hz',H.map(h=>[+h[0].toFixed(1),+h[1].toFixed(1),h[2]]))}
  const L=await p.evaluate(()=>{przybadz(1);const a=!!W().root.parent;przybadz('LODOWA');return [a,!!W().root.parent]});
  ok(!L[0]&&!L[1],'SARGA i LODOWA: bez strumieńca',L);
  ok(!s.errors.length,'bez błędów strony',s.errors.slice(0,3));
 }finally{await s.close()}
 console.log(fail?'FAIL '+fail:'ALL PASS');process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
