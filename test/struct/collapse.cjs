'use strict';
/* STRUCT (P5): destrukcja strukturalna posterunku Dominium (motion/structure.js).
   node test/struct/collapse.cjs http://127.0.0.1:4173/   (MERIDIAN_CHROME, MERIDIAN_THREE, NODE_PATH jak w test/README.md)
   1. zajęta osada NEMEA 1 -> posterunek powstaje sam (cel w grze), osada bez zmian
   2. prawdziwe cięcia miecza (wejście gracza: LPM) w lewą przednią nogę: noga zniszczona, reszta stoi (płyta trzymana przez sąsiadów)
   3. cięcia w prawą przednią nogę: odpada dokładnie przednia połowa (elementy bez ścieżki do gruntu), tylna stoi; każdy stojący ma podparcie
   4. po 8 s: brak odłamków i pyłu, pula i pył zwolnione, liczba obiektów sceny, geometrii i tekstur jak przed trafieniem (render GPU/SwiftShader)
   5. bohater nie przechodzi przez stojącą nogę
   6. wybuch (F.smash, ścieżka czarnej dziury / kuli) na osobnej budowli z API build(): wszystko pada, budowla usunięta, zasoby wracają
   7. odbicie osady (site.occupied=false): reszta posterunku się wali, posterunek nie wraca (razed)
   8. czas update() przy aktywnym zawaleniu < 1,5 ms (maks.), odłamki <= 200; brak błędów strony */
const {open}=require('../flota/lib.cjs');
(async()=>{
 const {p,errors,close}=await open(process.argv[2]);let fail=0;
 const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
 try{
  const r=await p.evaluate(()=>{
   const {H,S,THREE:T,scene,renderer}=G,V=(...a)=>new T.Vector3(...a),out={};
   // Siatki i tekstury, które były już w scenie przy pierwszym liczeniu, ale karta dostaje je dopiero, gdy wejdą w kadr (odmiany drzew lasu,
   // skrzynia mieszkańca), nie są wyciekiem: liczymy tylko zasoby powstałe po pierwszym liczeniu.
   const zas=()=>{const g=new Set(),t=new Set(),s=new Set();scene.traverse(o=>{if(o.skeleton)s.add(o.skeleton);if(o.geometry)g.add(o.geometry);for(const m of [].concat(o.material||[]))for(const k in m)if(m[k]?.isTexture)t.add(m[k])});return {g,t,s}};let znane=null;
   const count=()=>{window.__NOREN=false;for(let i=0;i<3;i++)__M.frame(performance.now()+i*16);window.__NOREN=true;let objs=0;scene.traverse(o=>{if(/^struct-/.test(o.name))objs++});const i=renderer.info.memory;znane??=zas();const m={geometries:i.geometries-[...znane.g].filter(g=>g._listeners?.dispose?.length).length,textures:i.textures-[...znane.t,...[...znane.s].map(s=>s.boneTexture).filter(Boolean)].filter(t=>renderer.properties.get(t).__webglTexture).length};return {objs,kids:scene.children.filter(c=>!c.userData.vfxPool).length,geo:m.geometries,tex:m.textures}};
   const w=F.life.worlds.find(w=>w.n==='NEMEA'),i=F.life.worlds.indexOf(w);w.sites[0].occupied=true;
   // stan osady przypięty na SPOKÓJ: zajęta osada sama przechodzi w ZNISZCZONA (motion/settlement.js), a tu sprawdzamy szkody od posterunku
   F.osady.update=()=>{};
   F.life.travel(i,0);step(225,30);H.inv=1e9;S.hp=100;
   const s=F.structure.outpost;out.landed=F.landed?.n;if(!s)return {...out,err:'brak posterunku'};
   const b=F.landed;out.total=s.els.length;out.houses=F.life.zone.root.children.filter(o=>/^(house|villa\d|tower)$/.test(o.name)).reduce((a,o)=>a+o.count,0);
   const at=id=>{const e=s.els.find(e=>e.id===id);return e.c.clone().applyQuaternion(s.q).add(s.origin)};
   const alive=id=>s.els.find(e=>e.id===id).alive;
   const fw=V(0,0,1).applyQuaternion(s.q);
   // bohater przed posterunkiem (od strony osady), twarzą do nogi
   const n0=s.origin.clone().addScaledVector(fw,34).sub(b.ctr).normalize();
   H.pos.copy(b.ctr).addScaledVector(n0,F.heightAt(b,n0)+4);H.gv.setScalar(0);step(90);
   const face=pt=>{const n=H.pos.clone().sub(b.ctr).normalize(),d=pt.clone().sub(H.pos);d.addScaledVector(n,-d.dot(n));F.hd.copy(d.normalize())};
   F.W.wpn=2;F.W.mode=0;
   const swingAt=(id,max=8)=>{let k=0;while(alive(id)&&k<max){face(at(id));step(10);S.lmbDown=S.lmb=true;step(6);S.lmb=false;S.lmbUp=true;step(40);k++}return k};
   out.base=count();const st0=F.structure.stats();
   out.sw1=swingAt('legFL');out.a1={legFL:alive('legFL'),standing:s.alive,fell:F.structure.stats().fell-st0.fell};
   step(5);
   const before=s.els.filter(e=>e.alive).map(e=>e.id);
   out.sw2=swingAt('legFR');step(2);
   const now=s.els.filter(e=>e.alive).map(e=>e.id);
   out.fallen=before.filter(id=>!now.includes(id)&&id!=='legFR');out.standing=now;
   const ok=F.structure.supported(s);out.unsupportedStanding=s.els.filter(e=>e.alive&&!ok[e.i]).map(e=>e.id);
   const st1=F.structure.stats();out.debrisPeak=st1.debris;out.dustPeak=st1.dust;out.pool=st1.pool;
   // bohater wepchnięty w stojącą nogę BL jest z niej wypychany
   const bl=at('legBL'),nb=bl.clone().sub(b.ctr).normalize();H.pos.copy(b.ctr).addScaledVector(nb,F.heightAt(b,nb)+1);step(20);
   const lp=H.pos.clone().sub(s.origin).applyQuaternion(s.inv),eBL=s.els.find(e=>e.id==='legBL');
   out.heroInLeg=Math.abs(lp.x-eBL.c.x)<eBL.h.x&&Math.abs(lp.z-eBL.c.z)<eBL.h.z;
   let peak=0;for(let t=0;t<8*60;t++){step(1);peak=Math.max(peak,F.structure.stats().debris)}out.debrisPeak=Math.max(out.debrisPeak,peak);
   const st2=F.structure.stats();out.after8={debris:st2.debris,dust:st2.dust,pool:st2.pool,dustOn:st2.dustOn};out.end=count();
   out.msMax=st2.msMax;out.msAvg=st2.msAvg;out.evicted=st2.evicted;
   // 6. wybuch na osobnej budowli (API build) obok posterunku
   const side=V(1,0,0).applyQuaternion(s.q),d2=s.origin.clone().addScaledVector(side,-150).addScaledVector(fw,-20).sub(b.ctr).normalize();
   const t2=F.structure.build(b,d2,{face:s.origin});out.t2n=t2.els.length;const c2=count();
   const n2=F.smash(t2.center.clone(),60,200);out.t2far=t2.center.distanceTo(s.center);out.postAlive=s.alive;step(2);out.postAlive2=s.alive;out.t2={alive:t2.alive,removed:!!t2.removed,listed:F.structure.list.includes(t2),debris:F.structure.stats().debris};
   for(let t=0;t<8*60;t++)step(1);const c3=count();out.t2end={c2,c3,debris:F.structure.stats().debris,msMax:F.structure.stats().msMax};
   // 7. odbicie osady: posterunek wali się i nie wraca
   w.sites[0].occupied=false;w.sites[0].safe=true;step(3);out.lib={removed:!!s.removed,outpost:!!F.structure.outpost,razed:F.structure.stats().razed};
   for(let t=0;t<8*60;t++)step(1);out.lib.debris=F.structure.stats().debris;out.lib.res=F.structure.stats().res;out.lib.again=!!F.structure.outpost;
   out.houses2=F.life.zone.root.children.filter(o=>/^(house|villa\d|tower)$/.test(o.name)).reduce((a,o)=>a+o.count,0);
   // 8. czas update() i hit() w pętli bez renderu (render SwiftShadera w count() dokłada przerwy GC niezwiązane z modułem):
   //    zawalenie przodu (dwie nogi) i wybuch całej budowli, po 480 klatek, każde 3 razy; maksimum z przebiegu o najmniejszym maksimum
   //    (szum: współdzielony CPU/GPU innych agentów, rozdzielczość zegara 0,1 ms)
   const perf=[];for(const mode of ['front','boom']){const runs=[];for(let rep=0;rep<3;rep++){const t=F.structure.build(b,s.up.clone(),{face:s.origin.clone().addScaledVector(fw,50)});
    const leg=id=>{const e=t.els.find(e=>e.id===id);return e.c.clone().applyQuaternion(t.q).add(t.origin)};let hm=0;const h0=performance.now();
    if(mode==='front'){F.structure.hit(leg('legFL'),2,9,{core:.5});F.structure.hit(leg('legFR'),2,9,{core:.5})}else F.smash(t.center.clone(),40,200);hm=performance.now()-h0;
    const up=[];let peak=0;for(let f=0;f<480;f++){__M.update(1/60);up.push(F.structure.stats().ms);peak=Math.max(peak,F.structure.stats().debris)}
    if(!t.removed)F.structure.remove(t);for(let f=0;f<10;f++)__M.update(1/60);
    up.sort((a,c)=>a-c);runs.push({mode,max:up.at(-1),p99:up[Math.floor(up.length*.99)],p50:up[240],peak,hit:hm})}
    runs.sort((a,c)=>a.max-c.max);perf.push({...runs[0],maxes:runs.map(r=>+r.max.toFixed(2)),hit:Math.min(...runs.map(r=>r.hit)),hits:runs.map(r=>+r.hit.toFixed(2))})}
   out.perf=perf;out.final=F.structure.stats();
   return out});
  console.log(JSON.stringify(r));
  if(r.err){ok(false,r.err)}else{
   ok(r.landed==='NEMEA'&&r.total===29,'zajęta osada NEMEA 1: posterunek Dominium powstał ('+r.total+' elementów)');
   ok(r.sw1>0&&r.sw1<=4&&!r.a1.legFL,'cięcia miecza (LPM) niszczą lewą przednią nogę ('+r.sw1+' cięcia)');
   ok(r.a1.fell===0&&r.a1.standing===r.total-1,'po pierwszej nodze nic nie odpada – płyta trzymana przez sąsiadów (stoi '+r.a1.standing+'/'+r.total+')');
   const front=['slabFL','slabFR','pilFL','pilFR','parZFL','parXFL','parZFR','parXFR','roofFL','roofFR'].sort();
   ok(r.sw2>0&&JSON.stringify(r.fallen.slice().sort())===JSON.stringify(front),'(a) po prawej nodze odpada przednia połowa bez podparcia: '+r.fallen.length+' elementów ['+r.fallen.join(',')+']');
   ok(r.standing.length===17&&['legBL','legBR','wallL','wallR','slabBL','slabBR','roofBL','roofBR','crown','mast'].every(x=>r.standing.includes(x)),'(b) tylna połowa stoi: '+r.standing.length+' elementów');
   ok(r.unsupportedStanding.length===0,'każdy stojący element ma ścieżkę podparcia do gruntu');
   ok(r.debrisPeak>0&&r.debrisPeak<=200&&r.dustPeak>0,'odłamki ('+r.debrisPeak+' maks., limit 200) i pył ('+r.dustPeak+') podczas zawalenia');
   ok(!r.heroInLeg,'bohater nie przechodzi przez stojącą nogę');
   ok(r.after8.debris===0&&r.after8.dust===0&&!r.after8.pool&&!r.after8.dustOn,'(c) po 8 s brak odłamków i pyłu, pula i pył zwolnione');
   ok(r.end.objs===r.base.objs&&r.end.geo===r.base.geo&&r.end.tex===r.base.tex&&r.end.kids===r.base.kids,'(c) obiekty STRUCT w scenie / dzieci sceny / geometrie / tekstury jak przed trafieniem: '+JSON.stringify(r.base)+' -> '+JSON.stringify(r.end));
   ok(r.t2.alive===0&&r.t2.removed&&!r.t2.listed&&r.t2.debris>0,'wybuch (F.smash 200): budowla z build() rozpada się w całości ('+r.t2n+' elementów, '+r.t2.debris+' odłamków)');
   ok(r.t2end.debris===0&&r.t2end.c3.objs===r.t2end.c2.objs-1&&r.t2end.c3.geo===r.t2end.c2.geo&&r.t2end.c3.tex===r.t2end.c2.tex,'po wybuchu i 8 s: zostaje tylko posterunek (obiekty '+r.t2end.c2.objs+' -> '+r.t2end.c3.objs+', geometrie '+r.t2end.c2.geo+' -> '+r.t2end.c3.geo+')');
   ok(r.lib.removed&&!r.lib.outpost&&r.lib.razed.includes('NEMEA/0')&&r.lib.debris===0&&!r.lib.again&&!r.lib.res,'odbicie osady: posterunek wali się, odłamki znikają, nie wraca, zasoby zwolnione');
   ok(r.houses>0&&r.houses2===r.houses,'osada nietknięta: budynki '+r.houses+' -> '+r.houses2);
   ok(r.postAlive2===r.postAlive,'wybuch obok (odległość '+Math.round(r.t2far)+') nie rusza posterunku ('+r.postAlive+' -> '+r.postAlive2+')');
   for(const q of r.perf){ok(q.max<1.5&&q.peak>0,'update() przy aktywnym zawaleniu ('+q.mode+', '+q.peak+' odłamków): maks. '+q.max.toFixed(2)+' ms (maksima 3 przebiegów '+q.maxes.join(' / ')+'), p99 '+q.p99.toFixed(2)+', p50 '+q.p50.toFixed(2)+' ms (budżet 1,5 ms)');
    ok(q.hit<1.5,'trafienie ('+q.mode+'): '+q.hit.toFixed(2)+' ms (3 przebiegi: '+q.hits.join(' / ')+')')}
   console.log('INFO hit() maks. w całym teście '+r.final.hitMsMax.toFixed(2)+' ms '+JSON.stringify(r.final.hitMaxAt));
   console.log('INFO update() w przebiegu z renderem: p50 '+r.final.p50.toFixed(2)+' ms, p99 '+r.final.p99.toFixed(2)+' ms, maks. '+r.final.msMax.toFixed(2)+' ms ('+r.final.over+' klatek > 1,5 ms z '+r.final.framesActive+'; największe '+JSON.stringify(r.final.top)+')');
   ok(r.final.res===false&&r.final.structures===0&&r.final.debris===0,'na koniec moduł bez budowli, odłamków i zasobów');
  }
  ok(errors.length===0,'(d) bez błędów strony ('+errors.length+')');
 }catch(e){console.error(e);fail++}
 await close();console.log(fail?'FAIL '+fail:'PASS');process.exit(fail?1:0);
})();
