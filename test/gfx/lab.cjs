'use strict';
/* Laboratorium grafiki (?gfxlab=1, motion/gfx-lab.js): bez parametru nie istnieje; z parametrem każda funkcja działa na prawdziwym obrazie gry.
   Porównania pikseli przy zamrożonym świecie, więc różnica pochodzi tylko od przełącznika.
   node test/gfx/lab.cjs http://127.0.0.1:4173/ */
const {open}=require('../kinetic/lib.cjs'),base=process.argv[2]||'http://127.0.0.1:4173/';
const out=[],ok=(n,c,x)=>{out.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
const url=q=>{const u=new URL(base);for(const [k,v] of Object.entries(q))u.searchParams.set(k,v);return u.href};
(async()=>{
 // 1. bez parametru: brak pliku, brak podmian, zwykła klatka
 {const s=await open(base,{render:true}),p=s.p;
  const r=await p.evaluate(()=>{for(let i=0;i<5;i++)__M.frame(performance.now()+i*16);
   return {plik:performance.getEntriesByType('resource').some(e=>/gfx-lab/.test(e.name)),lab:!!(window.__LAB||F.lab||document.getElementById('gfxlab')),zegar:/native code/.test(performance.now+''),losowanie:/native code/.test(Math.random+''),
    render:/LAB|podzial/.test(G.composer.render+'')||Object.hasOwn(G.composer,'render'),licznik:G.renderer.info.autoReset,kL:G.gfx.light?.u.kL.value.toArray(),ink:[G.comic.uniforms.uInk.value,G.comic.uniforms.uVig.value]}});
  ok('bez ?gfxlab: brak pliku w sieci, panelu i podmian w klatce',!r.plik&&!r.lab&&r.zegar&&r.losowanie&&!r.render&&r.licznik===true,r);
  ok('bez ?gfxlab: mnożniki siły równe 1 (obraz jak dotąd)',[...r.kL,...r.ink].every(x=>x===1),[r.kL,r.ink]);ok('bez ?gfxlab: 0 błędów',!s.errors.length,s.errors);await s.close()}
 // 2. z parametrem
 const s=await open(url({gfxlab:1}),{render:true}),p=s.p;
 await p.waitForFunction(()=>window.__LAB);
 await p.evaluate(()=>{ // pomocnicy: klatka o znanym kroku, odczyt pikseli, różnica obrazów
  let now=performance.now()+100;window.L=__LAB;window.fr=(n=1,ms=16)=>{for(let i=0;i<n;i++){now+=ms;__M.frame(now)}};
  const gl=G.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;window.W=[w,h];
  window.px=()=>{L.shot('image/jpeg',.1);const a=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);return a};
  window.dif=(a,b,x0=0,x1=w)=>{let s=0,m=0,n=0;for(let y=0;y<h;y++)for(let x=x0;x<x1;x++){const i=(y*w+x)*4;for(let k=0;k<3;k++){const d=Math.abs(a[i+k]-b[i+k]);s+=d;n++;if(d>m)m=d}}return [+(s/n).toFixed(4),m]}});
 // nowe techniki: [id, grupa, wartość w „przed”, wartość na Wysokiej]
 const NOWE=[['story',1],['aoSky',1],['skins',1],['leaf',1],['soft',1],['air',1],['grunt',1],['relief',1],['sky',1],['msaa',4],['mirror',1],['grade',1],['mblur',1]].map(([i,v])=>i+',Nowe techniki,0,'+v);
 const POGODA=['weather,Pogoda,0,1'],REAKCJE=['bend','cut','dust','water','land','flight','heat','tracks','shock','airForest','airSand','airSnow','airSpace'].map(i=>'react.'+i+',Reakcje otoczenia,0,1');
 const ids=await p.evaluate(()=>{fr(3);return [F.lab===L,L.items().map(i=>i.id),L.items().filter(i=>i.val!==i.base).map(i=>[i.id,i.group,i.base,i.val].join())]});
 ok('rejestr istniejących efektów, F.lab, wartości startowe = Wysoka; w „przed” gasną tylko nowe techniki',ids[0]&&['bloom','exposure','ink','vignette','lens','outline','ao','shadows','rays','fog','env','water','particles','scale','veg','far','msaa','speedlines'].every(i=>ids[1].includes(i))&&JSON.stringify(ids[2])===JSON.stringify([...NOWE,...POGODA,...REAKCJE]),ids);
 const q=await p.evaluate(()=>{let v=0;const n=L.items().length;window.__LABQ.push({id:'probny',l:'Próbny',get:()=>v,set:x=>{v=x},max:2});L.set('probny',1.5);const a=[v,L.on('probny')];L.toggle('probny');a.push(v);L.toggle('probny');a.push(v,L.set('probny',9),L.set('brak',1),L.items().length-n);L.set('probny',0);return a});
 ok('kolejka __LABQ rejestruje moduł, suwak ma zakres, przełącznik pamięta siłę',JSON.stringify(q)==='[1.5,true,0,1.5,2,false,1]',q);
 // zamrożenie świata, krok, zamrożona kamera
 const f=await p.evaluate(()=>{const {S,H}=G;K.land('NEMEA',[.3,.5,.8]);F.life.hour?.(10);fr(60);G.keys.KeyW=true;L.freezeWorld(true);const t=S.t,h=H.pos.clone();fr(20);const a=[S.t-t,H.pos.distanceTo(h)];L.step(3);fr(6);a.push(+(S.t-t).toFixed(5));
  L.freezeWorld(false);fr(4);a.push(S.t>t+.05,L.cam===null);L.freezeCam(true);const c=G.camera.position.clone(),q=G.camera.quaternion.clone(),h2=H.pos.clone();fr(40);a.push(G.camera.position.distanceTo(c),G.camera.quaternion.angleTo(q)<1e-6,H.pos.distanceTo(h2)>5);L.freezeCam(false);fr(20);a.push(G.camera.position.distanceTo(c)>5);G.keys.KeyW=false;fr(30);return a});
 ok('zamrożony świat: 0 kroków gry; +3 klatki = dokładnie 3/64 s; po zwolnieniu gra rusza',f[0]===0&&f[1]===0&&f[2]===+(3/64).toFixed(5)&&f[3]&&f[4],f);
 ok('zamrożona kamera stoi, gdy bohater biegnie; po zwolnieniu wraca do gry',f[5]<1e-6&&f[6]&&f[7]&&f[8],f.slice(5));
 // każdy przełącznik: wyłączenie zmienia obraz, powrót daje obraz identyczny co do piksela
 const e=await p.evaluate(async()=>{/* stałe jasne źródło w kadrze: bez niego poświata bywała pusta, zależnie od losowych iskier */{const c=G.camera,q=c.position.clone().add(c.getWorldDirection(new G.THREE.Vector3()).multiplyScalar(30));G.burst(q,60,3,3,5,0xffffff);fr(1)}L.freezeWorld(true);fr(4);const w=()=>new Promise(r=>setTimeout(r,150));let a=px(),b0;
  // w tle dochodzą jeszcze zasoby (bramka shaderów, tekstury): czekamy na dwa identyczne obrazy, a próbę zakłóconą powtarzamy; ślad po przełączniku wyszedłby za każdym razem
  for(let i=0;i<20;i++){await w();fr(2);b0=px();if(dif(a,b0)[1]===0)break;a=b0}const r={};for(let k=0;k<3;k++){a=px();r.powtorka=dif(a,px());if(!r.powtorka[1])break;await w()}for(const id of ['bloom','exposure','vignette','ao','shadows','rays','fog','particles'])for(let k=0;k<3;k++){a=px();L.toggle(id,false);if(id==='exposure')L.set(id,.7);const b=px();L.set(id,L.items().find(i=>i.id===id).base);r[id]=[dif(a,b)[0],dif(a,px())[1]];if(!r[id][1])break;await w()}
  L.set('ao',.5);const h=dif(a,px())[0];L.set('ao',1);r.pol=[h,r.ao[0]];return r});
 ok('zamrożona klatka rysuje się identycznie',e.powtorka[1]===0,e.powtorka);
 for(const id of ['bloom','exposure','vignette','ao','shadows','rays','fog','particles'])ok('przełącznik '+id+': zmienia obraz i wraca bez śladu',e[id][0]>.004&&e[id][1]===0,e[id]);
 ok('suwak siły: połowa AO zmienia obraz mniej niż całkowite wyłączenie',e.pol[0]>0&&e.pol[0]<e.pol[1],e.pol);
 // podział ekranu: połowy = osobne obrazy przed i po, ta sama klatka gry
 /* pojedynczy piksel potrafi drgnąć o 1 także bez przełączania (zaokrąglenie GPU), więc zakłócony pomiar powtarzamy; warunek zostaje ścisły */
 let d;for(let k=0;k<4;k++){d=await p.evaluate(()=>{L.freezeWorld(true);L.set('bloom',2);L.set('fog',.3);const po=px();L.compare('przed',null);const pr=px();L.split(.5,null);const sp=px(),m=W[0]/2;const r=[dif(sp,pr,0,m-1),dif(sp,po,m+1),dif(pr,po)];
  L.split(.25,'fog');const s2=px();L.compare('przed','fog');const p2=px();r.push(dif(s2,p2,0,W[0]/4-1),dif(s2,po,W[0]/4+1));L.compare('po',null);r.push(dif(px(),po)[1]);
  L.freezeWorld(false);const t0=G.S.t;fr(10);const t1=G.S.t;L.split(.5);fr(10);const t2=G.S.t;L.compare('po',null);r.push([+(t1-t0).toFixed(6),+(t2-t1).toFixed(6)]);L.set('bloom',1);L.set('fog',1);return r});if([d[0],d[1],d[3],d[4]].every(x=>x[1]===0)&&d[5]===0)break}
 ok('podział: lewa połowa = „przed”, prawa = „po” (co do piksela), obrazy różne',d[0][1]===0&&d[1][1]===0&&d[2][0]>.5,d.slice(0,3));
 ok('podział jednego efektu przy ruchomej linii (25%)',d[3][1]===0&&d[4][1]===0&&d[5]===0,d.slice(3,6));
 ok('podział nie przesuwa gry między połowami (ten sam czas gry co bez podziału)',d[6][0]===d[6][1]&&d[6][0]>0,d[6]);
 // ziarno, zrzut, miejsca, ukrywanie, liczby
 const g=await p.evaluate(()=>{const {H}=G;L.seed(5);const a=[Math.random(),Math.random()];L.seed(5);const b=[Math.random(),Math.random()];L.seed(null);const s=L.shot(),pr=L.pair('shadows');
  L.freezeCam(true);L.saveSlot('test');const c=L.cam.p.clone(),h=H.pos.clone();L.freezeCam(false);K.land('LODOWA',[0,1,.2]);fr(30);const far=H.pos.distanceTo(h);const ok1=L.loadSlot('test');fr(40);const o=[G.camera.position.distanceTo(c)<.01,H.pos.distanceTo(h),far,ok1,Object.keys(JSON.parse(localStorage.mer_gfxlab_v1).slots)];L.dropSlot('test');L.freezeCam(false);
  const pan=document.getElementById('gfxlab'),v=()=>getComputedStyle(pan).display;L.split(.5);fr(2);const vis=[v()];L.hide(true);fr(2);vis.push(v(),getComputedStyle(document.getElementById('gfxlab-line')).display);L.hide(false);L.compare('po');fr(20);vis.push(v());
  return {seed:a.join()===b.join()&&a[0]!==a[1]&&/native/.test(Math.random+''),png:s.slice(0,22),len:s.length,para:pr.przed!==pr.po&&/jpeg/.test(pr.po.slice(0,20)),o,vis,st:L.stats(),gpu:L.gpu}});
 ok('stałe ziarno powtarza losowania i daje się zdjąć',g.seed);ok('zrzut PNG i para przed/po',g.png==='data:image/png;base64,'&&g.len>5e4&&g.para,[g.png,g.len]);
 ok('miejsce kamery: zapis, powrót z innej planety, ten sam kadr',g.o[0]&&g.o[1]<8&&g.o[2]>1000&&g.o[3]&&g.o[4].includes('test'),g.o);
 ok('ukrycie panelu i linii do nagrań',g.vis.join()==='block,none,none,block',g.vis);
 ok('liczby: FPS, klatka, p95, p99, rysowania, trójkąty, tekstury, geometrie',['fps','frame','p95','p99','cpu','calls','tris','textures','geometries','programs'].every(k=>g.st[k]>0)&&g.st.calls>20&&g.st.tris>1e4,g.st);
 // GPU: odczyt asynchroniczny, więc między klatkami oddajemy wątek
 const t=await p.evaluate(async()=>{const w=()=>new Promise(r=>setTimeout(r,8));L.resetStats();for(let i=0;i<40;i++){fr();await w()}const a=L.stats();L.detail(true);for(let i=0;i<40;i++){fr();await w()}const b=L.stats();L.detail(false);
  let run=true;const pr=L.ab('shadows',4);pr.then(()=>{run=false});for(let i=0;i<400&&run;i++){fr();await w()}return {gpu:L.gpu,a:a.gpu,przebiegi:b.passes,ab:await pr}});
 ok(t.gpu?'GPU: czas klatki, przebiegów i pomiar parami':'GPU: brak rozszerzenia, laboratorium podaje null',t.gpu?t.a>0&&t.przebiegi.scena>0&&t.przebiegi['mapa cieni']>0&&t.ab.gpu.n[0]>5&&t.ab.gpu.n[1]>5:t.a===null&&t.ab.gpu===null,t);
 // powtórka: bieg, skręty myszą, skok, cięcia
 const r=await p.evaluate(async()=>{const {S,keys}=G;K.land('NEMEA',[.3,.5,.8]);F.W.wpn=2;F.W.mode=0;fr(40);const h0=F.hd.clone();let turn=0;S.lockAs=true;L.record(true,11);
  for(let i=0;i<240;i++){keys.KeyW=i<200;keys.ShiftLeft=i>60&&i<120;S.dx=i%50<20?9:-4;S.dy=i%30<10?2:-1;if(i===130)dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}));if(i===140)dispatchEvent(new KeyboardEvent('keyup',{code:'Space'}));
   if(i%60===20){S.lmb=S.lmbDown=true}if(i%60===24){S.lmb=false;S.lmbUp=true}fr(1,i%7===3?33:16);turn+=F.hd.angleTo(h0);h0.copy(F.hd)}
  L.record(false);S.lockAs=undefined;const path=L.replay.tape.path;let dl=0;for(let i=1;i<path.length;i++)dl+=Math.hypot(...path[i].h.map((v,k)=>v-path[i-1].h[k]));
  const go=async o=>{const x=L.play(o);let n=0;while(L.replay.play&&n++<400)fr();return x};const a=await go({}),shots={};const b=await go({mode:'przed',focus:'shadows',onFrame:i=>{if(i===150)shots.cam=G.camera.position.toArray()}});
  return {skret:+turn.toFixed(2),droga:Math.round(dl),klatek:path.length,los:path.at(-1).r,a,b,kadr:Math.hypot(...shots.cam.map((v,i)=>v-path[150].p[i])),po:L.cmp}});
 ok('powtórka: nagranie coś zawiera (droga, skręty przejętą myszą, losowania)',r.droga>60&&r.skret>1&&r.klatek===240&&r.los>0,[r.droga,r.skret,r.klatek,r.los]);
 ok('powtórka zgodna z nagraniem: bohater < 0,05 j., kamera < 0,25 j.',r.a.hero.max<.05&&r.a.camera.max<.25&&r.a.firstOff<0,r.a);
 ok('powtórka „przed” (bez cieni): ten sam przebieg, kadr z nagrania, potem powrót do „po”',r.b.hero.max<.05&&r.kadr<1e-6&&r.po.mode==='po'&&r.po.focus===null,[r.b,r.kadr,r.po]);
 const er=await p.evaluate(()=>L.errors);ok('0 błędów strony i laboratorium',!s.errors.length&&!er.length,[...s.errors,...er].slice(0,4));
 await s.close();const bad=out.filter(x=>!x).length;console.log(bad?'FAILED '+bad:'ALL PASS '+out.length);process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
