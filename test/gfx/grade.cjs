'use strict';
/* Gradacja barw światów i rozmycie ruchu (motion/grade.js) w ostatnim przebiegu: prawdziwy render, obrazy porównywane przy zamrożonym świecie.
   HUD to HTML nad płótnem, więc żaden z tych efektów go nie dotyka. node test/gfx/grade.cjs http://127.0.0.1:4173/ */
const {open}=require('../kinetic/lib.cjs'),base=process.argv[2]||'http://127.0.0.1:4173/';
const out=[],ok=(n,c,x)=>{out.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
(async()=>{const u=new URL(base);u.searchParams.set('gfxlab','1');const s=await open(u.href,{render:true}),p=s.p;await p.waitForFunction(()=>window.__LAB);
 await p.evaluate(()=>{let now=performance.now()+100;window.L=__LAB;window.fr=(n=1,ms=16)=>{for(let i=0;i<n;i++){now+=ms;__M.frame(now)}};
  const gl=G.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;window.W=[w,h];window.U=G.comic.uniforms;
  window.px=()=>{L.shot('image/jpeg',.1);const a=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);return a};
  // średnia różnica w prostokącie (ułamki ekranu, y od dołu)
  window.dif=(a,b,x0=0,x1=1,y0=0,y1=1)=>{let s=0,n=0;for(let y=y0*h|0;y<y1*h;y++)for(let x=x0*w|0;x<x1*w;x++){const i=(y*w+x)*4;for(let k=0;k<3;k++){s+=Math.abs(a[i+k]-b[i+k]);n++}}return +(s/n).toFixed(4)};
  window.tone=a=>{let l=0,hi=0,lo=0,n=a.length/4;for(let i=0;i<a.length;i+=4){const v=.2126*a[i]+.7152*a[i+1]+.0722*a[i+2];l+=v;if(Math.max(a[i],a[i+1],a[i+2])>=243)hi++;if(Math.max(a[i],a[i+1],a[i+2])<=3)lo++}return {l:+(l/n).toFixed(2),hi:+(hi/n*100).toFixed(3),lo:+(lo/n*100).toFixed(3)}}});
 // ustawienia i panel
 const A=await p.evaluate(()=>{fr(3);const g=G.gfx,r={};for(const k of ['low','medium','high','ultra']){g.setPreset(k,false);r[k]=g.blur}g.setPreset('high',false);r.panel=[...g.panel().querySelectorAll('label')].some(l=>/Rozmycie ruchu/.test(l.textContent)&&l.querySelector('input[data-gfx=blur]'));r.lab=['grade','mblur'].map(i=>L.items().find(x=>x.id===i)).map(i=>[i.val,i.base]);r.passes=G.composer.passes.length;return r});
 ok('suwak „Rozmycie ruchu” w panelu, wartość z presetu (Niska 0), przełączniki w laboratorium („przed” = 0)',A.low===0&&A.high>0&&A.ultra>=A.high&&A.panel&&JSON.stringify(A.lab)==='[[1,0],[1,0]]',A);
 ok('bez nowego przebiegu ekranowego (nadal 5: scena, bloom, soczewka, tone mapping, obraz)',A.passes===5,A.passes);
 // każdy świat: obraz się zmienia, nic nowego się nie przepala i nie zapada w czerń
 const W=await p.evaluate(()=>{const r={};for(const n of ['NEMEA','LODOWA','PIASKOWA','ZIELONA','SARGA','VELIN','KOSMOS']){L.freezeWorld(false);
   if(n==='KOSMOS'){F.respawn();G.S.hover=true}else{K.land(n,[.3,.5,.8]);F.life.hour?.(11)}fr(90);L.freezeWorld(true);L.toggle('mblur',false);
   const po=px();L.toggle('grade',false);const pr=px();L.toggle('grade',true);const po2=px();L.compare('przed','grade');const b=px();L.compare('po',null);
   r[n]={swiat:G.look.st.world,d:dif(po,pr),wraca:dif(po,po2),przed:dif(b,pr),pr:tone(pr),po:tone(po),sh:U.uGA.value.toArray().map(x=>+x.toFixed(3)),hi:U.uGB.value.toArray().map(x=>+x.toFixed(3))};L.toggle('mblur',true)}return r});
 for(const n in W){const w=W[n];ok('gradacja '+n+': widoczna, bez nowych przepaleń i zapadniętej czerni, jasność ±12%',w.swiat===n&&w.d>.6&&w.po.hi<=w.pr.hi+.05&&w.po.lo<=w.pr.lo+.3&&Math.abs(w.po.l/w.pr.l-1)<.12,w)}
 ok('przełącznik wraca do obrazu co do piksela, „przed” = obraz bez gradacji',Object.values(W).every(w=>w.wraca===0&&w.przed===0));
 {const v=Object.values(W),same=[];for(let i=0;i<v.length;i++)for(let j=0;j<i;j++)if(Math.hypot(...[0,1,2].map(k=>v[i].sh[k]-v[j].sh[k]))<.015)same.push([i,j]);
  ok('każdy świat ma własną barwę cieni; nie ma wspólnego pomarańczu z turkusem',!same.length&&!v.some(w=>w.sh[2]>w.sh[0]+.05&&w.sh[1]>w.sh[0]+.05&&w.hi[0]>w.hi[2]+.05),same)}
 // przejście planeta → kosmos z wysokością: płynne, bez skoku
 const T=await p.evaluate(()=>{L.freezeWorld(false);const b=F.planets.find(b=>b.n==='LODOWA'),d=new G.THREE.Vector3(.3,.5,.8).normalize(),v=[];L.freezeCam(false);
  for(let i=0;i<=30;i++){const a=.02+i*.02;F.landed=null;F.near=null;G.S.hover=true;G.H.pos.copy(b.ctr).addScaledVector(d,b.R*(1+a));G.H.spd=0;G.H.gv.setScalar(0);fr(1);v.push([+a.toFixed(2),+G.look.st.near.toFixed(3)])}return v});
 ok('przejście w kosmos rośnie płynnie z wysokością',T[0][1]>.98&&T.at(-1)[1]<.02&&T.every((x,i)=>!i||x[1]<=T[i-1][1]+1e-6&&T[i-1][1]-x[1]<.12),T.filter((x,i)=>i%5===0));
 // rozmycie: bieg z obrotem kamery
 const M=await p.evaluate(()=>{const S=G.S,r={};S.lockAs=true;K.land('NEMEA',[.3,.5,.8]);F.life.hour(11);fr(60);const run=(n,dx)=>{const h=F.hd.clone();for(let i=0;i<n;i++){G.keys.KeyW=true;S.dx=dx;fr(1)}return h.angleTo(F.hd)};r.skret=run(40,14);r.k=U.uMK.value;r.owna=!!U.tDepth.value;
  L.freezeWorld(true);const a=px(),a2=px();L.toggle('mblur',false);const b=px();L.toggle('mblur',true);r.stoi=dif(a,a2);r.cale=dif(a,b);
  // bohater mierzony na rzutach kości (tułów, głowa, uda), nie w stałym prostokącie: w skręcie sylwetka odchyla się od środka kadru
  r.kosci=['Hips','Spine','Spine1','Spine2','Neck','Head','LeftUpLeg','RightUpLeg'].filter(k=>K.B[k]).map(k=>{const v=K.B[k].getWorldPosition(new G.THREE.Vector3()).project(G.camera),x=v.x*.5+.5,y=v.y*.5+.5;return dif(a,b,x-1/W[0],x+2/W[0],y-1/W[1],y+2/W[1])});r.tlo=dif(a,b,.02,.25,.35,.7);r.nowe=tone(a);r.stare=tone(b);
  L.freezeWorld(false);G.keys.KeyW=false;fr(120);r.spokoj=(()=>{L.freezeWorld(true);const x=px();L.toggle('mblur',false);const y=px();L.toggle('mblur',true);L.freezeWorld(false);return dif(x,y)})();
  run(20,14);const g=G.gfx;const one=f=>{f();run(3,14);return U.uMK.value};r.motion0=one(()=>g.peek('motion',0));r.motion1=one(()=>g.peek('motion',1));r.blur0=one(()=>g.peek('blur',0));one(()=>g.peek('blur',.5));
  // cięcie: przeniesienie bohatera na inną planetę i nagły zwrot
  run(10,14);r.przed=U.uMK.value;K.land('LODOWA',[0,1,.2]);const cut=[];for(let i=0;i<2;i++){fr(1);cut.push(U.uMK.value)}r.ciecie=cut;K.land('NEMEA',[.3,.5,.8]);fr(60);run(12,14);r.zwykly=U.uMK.value;r.zwrot=[];for(let i=0;i<4;i++){run(1,160);r.zwrot.push(U.uMK.value)}G.keys.KeyW=false;
  // ta sama prędkość obrotu przy 30 i 120 klatkach: długość smugi w czasie ma być ta sama
  const len=ms=>{fr(60);for(let i=0;i<40;i++){S.dx=6*ms/16;fr(1,ms)}const m=U.uMB.value.elements,q=[0,0,1,1],o=[0,1,2,3].map(i=>m[i]*q[0]+m[i+4]*q[1]+m[i+8]*q[2]+m[i+12]*q[3]);return Math.abs(o[0]/o[3])*U.uMK.value};r.dl=[len(8.375),len(16.75),len(33.5)].map(x=>+x.toFixed(5));return r});
 ok('rozmycie przy obrocie: tło zmienione, bohater ostry',M.skret>.3&&M.k>.2&&M.tlo>1&&M.kosci.length>=6&&Math.max(...M.kosci)<M.tlo*.25,[M.skret,M.k,M.tlo,M.kosci,M.cale]);
 ok('zamrożona klatka z rozmyciem jest powtarzalna, w spokoju brak rozmycia',M.stoi===0&&M.spokoj<.02,[M.stoi,M.spokoj]);
 ok('rozmycie nie przepala i nie przyciemnia obrazu',Math.abs(M.nowe.l/M.stare.l-1)<.02&&M.nowe.hi<=M.stare.hi+.05,[M.nowe,M.stare]);
 ok('„Efekty ruchu” = 0 albo „Rozmycie ruchu” = 0 wyłącza rozmycie',M.motion0===0&&M.blur0===0&&M.motion1>.2,[M.motion0,M.blur0,M.motion1]);
 ok('przeniesienie i nagły zwrot: bez rozmycia w tej klatce',M.przed>.2&&M.ciecie[0]===0&&M.zwykly>.2&&Math.min(...M.zwrot)<M.zwykly*.3,[M.przed,M.ciecie,M.zwykly,M.zwrot]);
 ok('długość smugi zależy od czasu, nie od liczby klatek (30, 60 i 120 kl./s ±25%)',M.dl[1]>0&&M.dl.every(x=>Math.abs(x/M.dl[1]-1)<.25),M.dl);
 const er=await p.evaluate(()=>L.errors);ok('0 błędów',!s.errors.length&&!er.length,[...s.errors,...er].slice(0,4));
 await s.close();const bad=out.filter(x=>!x).length;console.log(bad?'FAILED '+bad:'ALL PASS '+out.length);process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
