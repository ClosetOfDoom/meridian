'use strict';
/* Pamięć sanktuariów: z daleka nic nie jest wczytane (sama latarnia), w pobliżu wszystko jest gotowe, po odlocie geometrie i tekstury wracają do stanu wyjściowego.
   Trzy wizyty w każdym miejscu z rysowaniem: licznik po każdej kolejnej wizycie nie rośnie, programy shaderów po drugiej wizycie też nie.
   Do tego odlot w trakcie wczytywania: spóźnione pliki nie zostają w pamięci.
   node test/godlike/sanktuaria/pamiec.cjs http://127.0.0.1:4173/ */
const {open}=require('../../chronicle/gracz.cjs');
(async()=>{const {p,errors,close}=await open(process.argv[2],{w:640,h:360,render:true});let bad=0;const ok=(c,m,d)=>{console.log((c?'PASS ':'FAIL ')+m+(d?' '+JSON.stringify(d):''));if(!c)bad++};
 await p.evaluate(()=>{const T=G.THREE,R=G.renderer;const list=F.sanct.list;
  // liczone są tylko zasoby sanktuariów: siatki pod ich grupami i tekstury z ich katalogów; licznik renderera kontroluje całość
  window.PM={ids:list.map(s=>s.id),far:()=>{const c=new T.Vector3();list.forEach(s=>c.add(s.O));c.normalize().multiplyScalar(-1);let best=null,bd=0;for(let i=0;i<200;i++){const y=1-2*(i+.5)/200,a=i*2.39996,r=Math.sqrt(1-y*y),q=new T.Vector3(Math.cos(a)*r,y,Math.sin(a)*r).multiplyScalar(60000),d=Math.min(...list.map(s=>q.distanceTo(s.O)));if(d>bd){bd=d;best=q}}return best},
   put:q=>{F.restorePos({layout:F.LAYOUT,abs:q.toArray()});G.S.hover=true},
   frames:n=>{for(let i=0;i<n;i++){B.step();__M.frame(performance.now()+i*16)}},
   // osierocone: geometrie trzymane przez renderer, których nie ma już w scenie (żywe obiekty gry, np. statek pierwszy raz w kadrze, się nie liczą)
   orphan:()=>{const g=new Set();G.scene.traverse(o=>{if(o.geometry?._listeners?.dispose?.length)g.add(o.geometry)});return R.info.memory.geometries-g.size},
   n:()=>({orphan:PM.orphan(),geo:R.info.memory.geometries,tex:R.info.memory.textures,prog:R.info.programs.length,loaded:list.filter(s=>s.view.loaded).map(s=>s.id)}),
   // kopie: programy o tym samym kodzie shadera pod różnymi kluczami three (np. klucz z licznikiem albo nowym numerem źródła); wlasne: programy materiałów sanktuariów
   programy:()=>{const gl=R.getContext(),W=PM.src??=new Map(),ile=new Map();let bez=0,wlasne=0;for(const q of R.info.programs){if(!W.has(q.id)){const a=gl.getAttachedShaders(q.program)||[];W.set(q.id,a.map(x=>gl.getShaderSource(x)).join('|'))}const src=W.get(q.id);if(!src)bez++;if(q.name.startsWith('sanct_'))wlasne++;const k=q.name+src;ile.set(k,(ile.get(k)||0)+1)}return {kopie:[...ile.values()].reduce((a,n)=>a+n-1,0),bez,wlasne}},
   s:id=>list.find(s=>s.id===id),
   // wszystko, co sanktuarium pokazało: siatki, tekstury materiałów i uniformów; po odlocie każda rzecz spoza sceny musi dostać dispose
   track:id=>{const g=PM.G=new Set(),t=PM.T=new Set(),gone=PM.gone=new WeakSet(),mark=x=>x.addEventListener('dispose',()=>gone.add(x));PM.s(id).view.root.traverse(o=>{if(o.geometry&&!o.isSprite)g.add(o.geometry);for(const m of [o.material].flat())if(m){for(const v of Object.values(m))if(v?.isTexture)t.add(v);for(const u of Object.values(m.uniforms||{}))if(u?.value?.isTexture)t.add(u.value)}});g.forEach(mark);t.forEach(mark);return [g.size,t.size]},
   left:()=>{const g=new Set(),t=new Set();G.scene.traverse(o=>{if(o.geometry)g.add(o.geometry);for(const m of [o.material].flat())if(m)for(const v of Object.values(m))if(v?.isTexture)t.add(v)});const f=(S,k)=>[...S].filter(x=>!PM.gone.has(x)&&!k.has(x)&&R.properties.has?.(x)!==false);return {geo:f(PM.G,g).length,tex:f(PM.T,t).map(x=>x.image?.src?.split('/').pop()||x.constructor.name)}}};PM.home=PM.far()});
 const away=async()=>{await p.evaluate(()=>{PM.put(PM.home);PM.frames(12)});await p.waitForTimeout(400);return p.evaluate(()=>{PM.frames(4);return {...PM.n(),...PM.programy()}})};
 const visit=async id=>{await p.evaluate(id=>{const s=PM.s(id);PM.put(s.world(new G.THREE.Vector3(120,90,520)));for(let i=0;i<20;i++){B.turn(s.O,.5);B.step()}PM.frames(4)},id);await p.waitForFunction(id=>PM.s(id).view.ready,id,{timeout:60000});return p.evaluate(()=>{PM.frames(8);return PM.n()})};
 const a0=await away();ok(!a0.loaded.length,'z daleka żadne sanktuarium nie jest wczytane',a0);
 const ids=await p.evaluate(()=>PM.ids);ok(ids.length>=2,'są sanktuaria do sprawdzenia',{ids});
 for(const id of ids){await visit(id);const b1=await away();const v=[];const h=[];let own,left;for(let i=0;i<3;i++){v.push(await visit(id));if(i===2)own=await p.evaluate(id=>PM.track(id),id);h.push(await away())}left=await p.evaluate(()=>PM.left());
  ok(v.every(x=>x.loaded.includes(id)),id+': w pobliżu wczytane i gotowe',{sasiedzi:v[0].loaded});
  ok(v[0].geo>h[0].geo+3&&v[0].tex>h[0].tex+4,id+': wizyta naprawdę zajmuje pamięć',{wizyta:v[0],daleko:h[0]});
  ok(h.every(x=>!x.loaded.length),id+': po odlocie zwolnione',h.at(-1).loaded);
  ok(own[0]>10&&own[1]>6/* najoszczędniejsze miejsce (Krzyż) ma 7 plików tekstur i poświatę */&&!left.geo&&!left.tex.length,id+': każda siatka i tekstura miejsca zwolniona po odlocie',{bylo:own,zostalo:left});
  // tekstury innych obiektów (statki, planety) dochodzą, gdy pierwszy raz wejdą w kadr, dlatego tekstury miejsca liczy się wyżej po sztuce, a tu tylko geometrie
  // jednorazowo dochodzi egzemplarz oddany do puli gry (np. zestrzelony statek); wyciek rośnie przy każdym powrocie, a zasoby miejsca sprawdza po sztuce warunek wyżej
  ok(Math.min(h[1].orphan-h[0].orphan,h[2].orphan-h[1].orphan)<=0&&h[2].orphan-h[0].orphan<=1,id+': po trzech wizytach nie przybywa geometrii bez właściciela w scenie',{osierocone:h.map(x=>x.orphan),geometrie:h.map(x=>x.geo)});
  // obok niektórych sanktuariów jest planeta: jej rośliny i statki, pierwszy raz w kadrze, dokładają własne, różne programy przez kilka wizyt (liczba ogólna nic nie mówi).
  // Mnożenie = drugi egzemplarz tego samego programu albo nowy program materiału sanktuarium po powrocie
  ok(h[2].kopie<=h[0].kopie&&h[2].wlasne<=h[0].wlasne&&!h[2].bez,id+': powrót nie mnoży programów',{po:h.map(x=>x.prog),kopie:h.map(x=>x.kopie),wlasne:h.map(x=>x.wlasne),bezZrodla:h[2].bez});
  // odlot w trakcie wczytywania
  const urwany=async()=>{await p.evaluate(id=>{const s=PM.s(id);PM.put(s.world(new G.THREE.Vector3(120,90,520)));B.step(2);PM.put(PM.home);PM.frames(3)},id);await p.waitForTimeout(1500);return away()};
  // pierwszy urwany odlot może raz dołożyć teksturę innego obiektu gry (pierwsze wejście w kadr); wyciek rośnie za każdym razem, więc liczy się przyrost przy powtórkach
  // suma geometrii (geo) jest tylko do wglądu: rośnie, gdy żywy obiekt gry (np. linia z grupy Cosmos) pierwszy raz wejdzie w kadr; niczyje siatki liczy orphan
  const c1=await urwany(),c2=await urwany(),c=await urwany();
  ok(![c1,c2,c].some(x=>x.loaded.length)&&c1.orphan<=h[2].orphan&&c.orphan<=c1.orphan&&Math.min(c2.tex-c1.tex,c.tex-c2.tex)<=0&&c.tex-h[2].tex<=2,id+': odlot w trakcie wczytywania (3 razy) niczego nie zostawia',{osierocone:[h[2],c1,c2,c].map(x=>x.orphan),geo:[h[2],c1,c2,c].map(x=>x.geo),tex:[h[2],c1,c2,c].map(x=>x.tex)});}
 ok(!errors.length,'bez błędów strony',errors.length?errors.slice(0,3):null);await close();console.log((bad?'FAIL ':'PASS ')+'pamiec'+(bad?': '+bad:''));process.exitCode=bad?1:0})().catch(e=>{console.error(e);process.exit(1)});
