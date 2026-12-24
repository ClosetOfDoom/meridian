'use strict';
/* Presety grafiki: domyślna Wysoka = dawny wygląd (mnożniki 1), panel w pauzie i w menu, każdy suwak zmienia coś w rendererze,
   zapis osobno od zapisu gry (przeżywa „nową grę"), głośność pamiętana bez zapisu gry. node test/gfx/presety.cjs http://127.0.0.1:4173/ */
const {open}=require('../flota/lib.cjs');
const out=[],ok=(n,c,x)=>{out.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
(async()=>{const errs=[];let s=await open(process.argv[2],{w:1280,h:720}),p=s.p;
 await p.waitForFunction(()=>F.mkProp&&(!F.cast||F.cast.ready),null,{timeout:120000});
 const A=await p.evaluate(()=>{const g=G.gfx;return {preset:g.preset,ones:['scale','veg','far','particles','debris','bloom','motion'].every(k=>g[k]===1),pr:G.renderer.getPixelRatio(),dpr:devicePixelRatio,bloom:G.composer.passes.find(x=>x.strength!==undefined).strength,btn:document.querySelectorAll('.gfx .ps button').length}});
 ok('start: Wysoka, mnożniki 1, bloom .65, bez zmiany rozdzielczości',A.preset==='high'&&A.ones&&Math.abs(A.bloom-.65)<1e-9&&A.pr===Math.min(A.dpr,1.5),A);
 // pomiar skutku każdego pola: stan renderera przed i po
 const E=await p.evaluate(()=>{const g=G.gfx,R={},step1=n=>{for(let i=0;i<n;i++)__M.update(1/60)};
  F.life.travel(F.life.worlds.findIndex(w=>w.n==='NEMEA'),0);step1(440);
  const cnt=re=>{let n=0;(F.life.zone.root||F.life.zone.group).traverse(o=>{if(o.isInstancedMesh&&re.test(o.name))n+=o.count});return n};
  const water=()=>G.scene.getObjectByName('seaPatch').material.defines.WATER+'/'+G.scene.getObjectByName('seaPatch').geometry.attributes.position.count;
  const neb=()=>{let v=0;G.scene.traverse(o=>{if(o.material?.defines?.OCT)v=o.material.defines.OCT});return v};
  const probe={scale:()=>[G.renderer.getPixelRatio(),G.composer.readBuffer.width],shadows:()=>JSON.stringify(g.day()),ao:()=>JSON.stringify(g.day()),atmo:()=>JSON.stringify(g.day())+neb(),
   veg:()=>{step1(2);return [cnt(/^(grass|fern)/),cnt(/^(tree|stone)/)]},far:()=>{step1(2);return cnt(/^(skyline|scree|tuft)/)},water,
   particles:()=>{let n=0;for(let i=0;i<100;i++)if(g.keep())n++;return n},bloom:()=>{const b=G.composer.passes.find(x=>x.strength!==undefined);return [b.enabled,b.strength]}};
  const lo={scale:.5,shadows:0,ao:0,atmo:0,veg:.2,far:.5,water:0,particles:.2,bloom:0};
  for(const k in probe){g.setPreset('high',false);const a=probe[k]();g.set(k,lo[k]);const b=probe[k]();R[k]=[a,b]}
  g.setPreset('high');return R});
 for(const k in E)ok('suwak „'+k+'” zmienia rysowanie',JSON.stringify(E[k][0])!==JSON.stringify(E[k][1]),E[k]);
 ok('gęstość roślin nie rusza drzew i kamieni (zderzacze)',E.veg[0][1]===E.veg[1][1]&&E.veg[1][0]<E.veg[0][0]*.5,E.veg);
 const M=await p.evaluate(()=>{const c=G.composer.passes.find(x=>x.uniforms?.uStr);const T=G.THREE,b=F.planets[0],f=m=>{G.gfx.set('motion',m);F.restorePos({layout:F.LAYOUT,abs:b.ctr.clone().add(new T.Vector3(0,b.R*4,0)).toArray()});G.H.spd=0;G.keys.KeyW=G.keys.ShiftLeft=true;for(let i=0;i<70;i++)__M.update(1/60);G.keys.KeyW=G.keys.ShiftLeft=false;return +c.uniforms.uStr.value.toFixed(3)};const m1=f(1),m0=f(0);G.gfx.setPreset('high');return [m1,m0]});
 ok('suwak „motion” zmienia smugi pędu',M[0]>.05&&M[1]<M[0]*.3,M);
 const Dl=await p.evaluate(()=>{const f=d=>{G.gfx.set('debris',d);const e=F.ships.find(x=>x.m&&!x.dead&&x.type==='cutter');e.m.position.copy(G.H.pos).add(new G.THREE.Vector3(900,0,0));const had=new Set(G.scene.children);F.fleet.ensure(e);F.fleet.breakup(e);const nw=G.scene.children.filter(o=>!had.has(o)&&o.isMesh&&o.material.isMeshLambertMaterial);return [nw.length,nw.filter(o=>o.visible).length]};const a=f(1),b=f(.2);G.gfx.setPreset('high');return [a,b]});
 ok('suwak „debris” ogranicza rysowane odłamki, nie ich liczbę w symulacji',Dl[0][0]>5&&Dl[0][0]===Dl[1][0]&&Dl[0][1]===Dl[0][0]&&Dl[1][1]<Dl[0][1]*.5,Dl);
 // pauza: przyciski i zapis osobno
 await p.keyboard.press('KeyP');await p.click('.gfx button[data-gfx=low]');
 const P=await p.evaluate(()=>{const o=JSON.parse(localStorage.getItem('mer_gfx_v1'));F.save();return {preset:G.gfx.preset,stored:o.preset,pressed:document.querySelector('.gfx [data-gfx][aria-pressed=true]').dataset.gfx,inGame:'gfx' in JSON.parse(localStorage.getItem('mer_save_v1')),w:G.composer.readBuffer.width}});
 ok('klik „Niska” w pauzie: działa od razu, zapis pod mer_gfx_v1, nie w zapisie gry',P.preset==='low'&&P.stored==='low'&&P.pressed==='low'&&!P.inGame&&P.w===Math.floor(1280*.7*Math.min(A.dpr,1.5)),P);
 await p.click('.gfx summary');await p.evaluate(()=>{const i=document.querySelector('.gfx input[data-gfx=veg]');i.value=.6;i.dispatchEvent(new Event('input'));i.dispatchEvent(new Event('change'));const v=document.querySelector('#sv > div[data-k=m] input');v.value=.35;v.oninput()});
 const C=await p.evaluate(()=>{const box=document.querySelector('.gfx').parentElement.getBoundingClientRect();return {preset:G.gfx.preset,veg:G.gfx.veg,scale:G.gfx.scale,fits:box.bottom<=innerHeight&&box.top>=0}});
 ok('ruch suwaka przełącza na Własną i zachowuje resztę, okno mieści się na ekranie',C.preset==='custom'&&C.veg===.6&&C.scale===.7&&C.fits,C);
 await p.evaluate(()=>localStorage.removeItem('mer_save_v1')); // „nowa gra”
 const storage=await s.ctx.storageState();storage.origins.forEach(o=>o.localStorage=o.localStorage.filter(x=>x.name!=='mer_save_v1'));errs.push(...s.errors);await s.close();
 s=await open(process.argv[2],{storage,w:1280,h:720});p=s.p;
 const D=await p.evaluate(()=>({preset:G.gfx.preset,veg:G.gfx.veg,vol:F.vol.m,save:!!localStorage.getItem('mer_save_v1_bad')}));
 ok('po nowej grze ustawienia grafiki i głośność zostają',D.preset==='custom'&&D.veg===.6&&D.vol===.35,D);
 const N=await p.evaluate(()=>{document.getElementById('start').style.display='flex';document.getElementById('bG').click();const b=document.querySelector('#gfxBox button[data-gfx=ultra]');b.click();const r={preset:G.gfx.preset,shown:getComputedStyle(document.getElementById('gfxBox')).display};[...document.querySelectorAll('#gfxBox button')].at(-1).click();r.closed=document.getElementById('gfxBox').style.display;return r});
 ok('menu główne: przycisk Grafika otwiera ten sam panel',N.preset==='ultra'&&N.shown==='flex'&&N.closed==='none',N);
 errs.push(...s.errors);await s.close();ok('0 błędów strony',!errs.length,errs.slice(0,3));
 const bad=out.filter(x=>!x).length;console.log(bad?'FAILED '+bad:'ALL PASS');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
