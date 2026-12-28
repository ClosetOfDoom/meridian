// MERIDIAN FORGE3: warianty osadnikow i stada, nowe statki, Duch Slonca i Lewiatan w grze; rozmiary i promienie kolizji bez zmian; bez plikow wracaja stare modele.
// node test/forge/forge3.cjs http://127.0.0.1:4173/
'use strict';
const fs=require('fs'),path=require('path'),{open}=require('../flota/lib.cjs');
const fails=[];const ok=(n,c,d)=>{console.log(c?'ok  ':'FAIL',n,c?'':JSON.stringify(d));if(!c)fails.push(n)};
const root=path.resolve(__dirname,'../..');
// Lewiatan: kazdy bufor poza obrazami identyczny z oryginalem (maski szczek i pletw licza sie z geometrii)
function parts(f){const b=fs.readFileSync(path.join(root,f)),n=b.readUInt32LE(12),j=JSON.parse(b.slice(20,20+n)),img=new Set(j.images.map(i=>i.bufferView));
 return {a:JSON.stringify([j.accessors,j.meshes,j.nodes,j.skins,j.animations]),v:j.bufferViews.map((v,i)=>img.has(i)?null:b.slice(28+n+(v.byteOffset||0),28+n+(v.byteOffset||0)+v.byteLength))}}
const A=parts('assets/leviathan.glb'),B=parts('assets/forge/leviathan/leviathan.glb');
ok('Lewiatan: siatka, wagi i klipy bajt w bajt z oryginalu',A.a===B.a&&A.v.length===B.v.length&&A.v.every((x,i)=>x?B.v[i]&&x.equals(B.v[i]):!B.v[i]),{});
const LEN={freighter:560,satellite:110,miner:230};
const space=p=>p.evaluate(LEN=>{const r={};for(const n in LEN){const z=F.cosmos.protos[n].userData.size;let tri=0,img='';F.cosmos.protos[n].traverse(o=>{if(o.isMesh)tri+=o.geometry.index.count/3});r[n]={max:+Math.max(z.x,z.y,z.z).toFixed(2),tri}}
 const f=F.cosmos.ents.filter(e=>e.kind==='lane'&&e.reg),m=F.cosmos.ents.filter(e=>e.kind==='miner'&&e.reg);
 r.rad={lane:[...new Set(f.map(e=>+e.reg.hr.toFixed(1)))],miner:[...new Set(m.map(e=>+e.reg.hr.toFixed(1)))]};return r},LEN);
(async()=>{
const s=await open(process.argv[2]);const {p}=s;
try{
 const wait=()=>p.waitForFunction(()=>F.cast?.ready&&(F.spirit.model||F.spirit.old),null,{timeout:120000});await wait();
 const C=await space(p);console.log(JSON.stringify(C));
 ok('statki FORGE3 wczytane',C.freighter.tri===18212&&C.satellite.tri===5270&&C.miner.tri===5766,C);
 for(const n in LEN)ok(n+': najdluzszy wymiar '+LEN[n],Math.abs(C[n].max-LEN[n])<.5,C[n]);
 ok('promienie kolizji statkow bez zmian (0,42 dlugosci)',C.rad.lane.join()==='235.2'&&C.rad.miner.join()==='96.6',C.rad);
 const S=await p.evaluate(()=>{const o=F.spirit;let n=0,bones=0;o.root.traverse(x=>{if(x.isMesh)n++;if(x.isBone)bones++});const T=G.THREE,h=o.bones.handR.b,q=h.quaternion.clone();
  o.root.visible=true;for(let i=0;i<20;i++)o.update(new T.Vector3(),new T.Vector3(0,1,0),new T.Vector3(0,0,1),new T.Vector3(1,0,0),i/60,1,null);const turn=2*Math.acos(Math.min(1,Math.abs(q.dot(h.quaternion))));o.root.visible=false;return {n,bones,old:!!o.old,turn:+turn.toFixed(3)}});
 ok('Duch Slonca: jedna siatka, 31 kosci, skrzydlo sie rusza',S.n===1&&S.bones===31&&!S.old&&S.turn>.05,S);
 const V=await p.evaluate(()=>['npc_nemea','npc_sarga','npc_velin','animal_grazer'].map(n=>{const a=F.cast.alt[n]||[];return {n,ile:a.length,siatek:a.map(v=>{let c=0;v.scene.traverse(o=>{if(o.isMesh)c++});return c}),norm:new Set(a.map(v=>v.norm)).size,tri:a.map(v=>{let t=0;v.scene.traverse(o=>{if(o.isMesh)t+=o.geometry.index.count/3});return t})}}));
 for(const v of V)ok(v.n+': 3 sylwetki, po jednej siatce, wspolna skala bazowa',v.ile===3&&v.siatek.every(x=>x===1)&&v.norm===1&&new Set(v.tri).size>=2,v);
 for(const w of [0,1,2]){
  const R=await p.evaluate(w=>{F.life.travel(w);step(225,30);F.life.hour(11);step(30,60);const z=F.life.zone,al=z.people.filter(o=>o.hp===undefined||o.hp>0),cnt=f=>al.filter(f).reduce((m,o)=>(m[o.rig?.key]=(m[o.rig?.key]||0)+1,m),{});
   const k0=al.map(o=>o.rig?.obj.uuid).join();step(40,60);
   return {world:F.landed.n,ludzie:cnt(o=>o.person&&!o.guard&&o!==z.people[0]),stado:cnt(o=>!o.person&&!o.hostile),wiek:al.filter(o=>!o.person&&!o.hostile).reduce((m,o)=>(m[o.id===0?'przywodca':o.id>5&&o.id%4===2?'mlode':'dorosle']++,m),{przywodca:0,mlode:0,dorosle:0}),stale:k0===al.map(o=>o.rig?.obj.uuid).join(),sc:[...new Set(al.filter(o=>!o.person&&!o.hostile).map(o=>o.sc))],visual:al.filter(o=>!o.person&&!o.hostile&&o.id>5&&o.id%4===2).map(o=>+(o.rig.obj.scale.x/o.rig.norm).toFixed(2))}},w);
  console.log(JSON.stringify(R));
  ok(R.world+': 3 sylwetki osadnikow naraz',Object.keys(R.ludzie).length===3,R.ludzie);
  ok(R.world+': stado z przywodca (najwyzej 1), mlodymi i doroslymi',R.wiek.przywodca<=1&&R.wiek.mlode>=1&&R.wiek.dorosle>=1&&R.stado[{NEMEA:'herd_nemea',SARGA:'herd_piaskowa',VELIN:'herd_lodowa'}[R.world]]===R.wiek.przywodca+R.wiek.mlode+R.wiek.dorosle&&R.visual.length===R.wiek.mlode,{stado:R.stado,wiek:R.wiek});
  ok(R.world+': egzemplarze nie sa wymieniane co klatke',R.stale,R.stale);
  ok(R.world+': mlode mniejsze tylko wizualnie (o.sc=1)',R.sc.join()==='1'&&R.visual.length>0&&R.visual.every(x=>x>=.45&&x<=.66),R);
 }
 ok('0 bledow strony',s.errors.length===0,s.errors.slice(0,3));s.errors.length=0;
 // brak nowych plikow: stare modele, jedna sylwetka, gra dziala
 await p.route(/assets\/forge\/(npc_|animal_herd|predator_|herd_|flyer_|strumieniec|freighter|satellite|miner|sun_spirit|leviathan)/,r=>r.fulfill({status:404,body:''}));
 await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);await p.evaluate(()=>window.__M.startFree());
 await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free'&&F.cosmos?.protos?._ready&&F.shipSrc?.()&&F.fleet&&F.ships.length>0,null,{timeout:120000});await wait();
 await p.evaluate(()=>{window.step=(n,hz=60)=>{for(let i=0;i<n;i++)__M.update(1/hz)};step(6)});
 const D=await space(p);ok('bez plikow: statki z assets/cosmos w tym samym rozmiarze i promieniu',Object.keys(LEN).every(n=>Math.abs(D[n].max-LEN[n])<.5&&D[n].tri!==C[n].tri)&&JSON.stringify(D.rad)===JSON.stringify(C.rad),D);
 const E=await p.evaluate(()=>{F.life.travel(0);step(225,30);const z=F.life.zone;return {loaded:F.cast.loaded,keys:[...new Set(z.people.map(o=>o.rig?.key))],old:!!F.spirit.old,beasts:F.beasts?.length}});
 ok('bez plikow: 7 postaci, jedna sylwetka, stary Duch Slonca',E.loaded===7&&!E.keys.some(k=>k&&k.includes('#'))&&E.keys.includes('npc_nemea')&&E.keys.some(k=>k&&k.startsWith('mob_'))&&E.old,E);
 ok('bez plikow: 0 bledow strony',s.errors.length===0,s.errors.slice(0,3));
}finally{await s.close()}
console.log(fails.length?'FAILED '+fails.length:'ALL PASS');process.exit(fails.length?1:0)})().catch(e=>{console.error(e);process.exit(1)});
