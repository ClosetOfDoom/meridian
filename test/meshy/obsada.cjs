// MERIDIAN. Obsada z Meshy (motion/cast.js + habitat.js): mieszkancy wedlug planety, straznik, moby, zwierzeta i drzewa wedlug klimatu;
// animacja chodu (ruch kosci), postoj bez animacji, brak proceduralnych cial przy modelach, zabity mob wraca do puli,
// zmiana planety bez bledow, a bez plikow assets/meshy gra wraca do postaci proceduralnych.
// node test/meshy/obsada.cjs http://127.0.0.1:4173/
'use strict';
const {open}=require('../flota/lib.cjs');
const fails=[];const ok=(n,c,d)=>{console.log(c?'ok  ':'FAIL',n,c?'':JSON.stringify(d));if(!c)fails.push(n)};
const NPC={NEMEA:'npc_nemea',SARGA:'npc_sarga',VELIN:'npc_velin'},TREE={NEMEA:['las0','las1'],SARGA:['las0','las1'],VELIN:['las0','las1']};
const WILD={NEMEA:['predator_nemea','herd_nemea'],SARGA:['predator_piaskowa','herd_piaskowa'],VELIN:['predator_lodowa','herd_lodowa']}; // jak ROSTER w motion/species.js
(async()=>{
const s=await open(process.argv[2]);const {p}=s;
try{
 await p.waitForFunction(()=>F.cast?.ready,null,{timeout:120000});
 const L=await p.evaluate(()=>({loaded:F.cast.loaded,lataja:Object.keys(F.cast.flyers).filter(k=>F.cast.flyers[k]),studio:Object.keys(F.cast.beasts).filter(k=>F.cast.beasts[k]),trees:Object.keys(F.cast.trees).filter(k=>F.cast.trees[k]).length}));
 ok('wczytane 7 postaci, 8 gatunków studia, 6 form latających, strumieniec i 4 drzewa',L.loaded===22&&['flyer_las','flyer_nemea','flyer_pustynia','flyer_sarga','flyer_lod','flyer_velin'].every(k=>L.lataja.includes(k))&&L.trees===4&&['predator_nemea','predator_lodowa','predator_piaskowa','predator_zielona','herd_zielona','herd_lodowa','herd_nemea','herd_piaskowa'].every(k=>L.studio.includes(k)),L);
 for(const w of [0,1,2]){
  const R=await p.evaluate(w=>{const {H,THREE:T}=G;
   F.life.travel(w);step(225,30);F.life.hour(11);step(30,60);
   const z=F.life.zone,b=F.landed,root=z.root,out={world:b.n};
   const objs=root.children.filter(o=>o.name.startsWith('cast_')&&o.visible);
   out.kinds=[...new Set(objs.map(o=>o.name.slice(5)))].sort();
   const alive=z.people.filter(o=>o.hp===undefined||o.hp>0);out.alive=alive.length;out.rigged=alive.filter(o=>o.rig&&o.rig.obj.parent===root).length;
   out.chief=z.people.find(o=>o.person&&o.rig?.n==='npc_guard')?1:0;
   // proceduralne ciala i bestie nie sa rysowane, gdy wszystkie postacie maja modele
   const cnt=n=>root.children.find(o=>o.name===n)?.count??-1;out.proc=['body0','body1','body2','beast0','beast1','thigh','sleeve'].map(cnt);
   // skala: wysokosc modelu = CAST[n]*sc (pomiar siatki w pozie, w ukladzie osady: os Y = pion osady)
   const box=new T.Box3(),tmp=new T.Box3(),rinv=root.matrixWorld.clone().invert();const inst=alive.find(o=>o.person&&o!==z.people[0]&&o.rig).rig;inst.obj.updateMatrixWorld(true);box.makeEmpty();
   inst.obj.traverse(o=>{if(o.isSkinnedMesh){o.skeleton.update();o.computeBoundingBox();box.union(tmp.copy(o.boundingBox).applyMatrix4(o.matrixWorld).applyMatrix4(rinv))}});
   const owner=inst.owner;out.h=+(box.max.y-box.min.y).toFixed(2);out.hWant=+({npc_nemea:7.4,npc_sarga:7.4,npc_velin:7.4,npc_guard:8.2}[inst.n]*owner.sc).toFixed(2);
   // drzewa Meshy w bliskim pasie
   const tg=['treeMeshy','treeMeshyB'].map(n=>root.children.find(o=>o.name===n)||z.las?.group.children.find(o=>o.name===n)).filter(Boolean);
   out.trees=tg.map(o=>({n:o.name,count:o.count,v:o.geometry.attributes.position.count}));
   out.treeV=Object.fromEntries(Object.entries(F.cast.trees).map(([k,v])=>[k,v.geo.attributes.position.count]));
   // wszystkie trzy światy mają własny las (motion/forest.js): olbrzymy i drzewa środkowej warstwy zamiast drzew z Meshy; liczą się wszystkie gatunki warstwy i poziomy szczegółu
   if(z.las){const [g0,g1,zakres]={NEMEA:['olbrzym0','srodkowe0',[[0,1],[3,4]]],VELIN:['skrzyp0','skrzyp1',[[0,3],[3,5]]],SARGA:['zarnik0','miedziak0',[[0,1],[3,6]]]}[b.n];out.treeV.las0=z.las.geo[g0+'_l0'].attributes.position.count;out.treeV.las1=z.las.geo[g1+'_l0'].attributes.position.count;out.trees=[['treeMeshy',...zakres[0]],['treeMeshyB',...zakres[1]]].map(([n,k,k1],i)=>({n,count:z.las.LO.slice(k,k1).reduce((a,q)=>a+q.reduce((c,o)=>c+o.count,0),0),v:tg[i]?.geometry.attributes.position.count}))}
   // animacja: idacy mieszkaniec rusza koscmi, stojacy nie
   // wszyscy mieszkancy przez 0,5 s: ten, ktory przeszedl najdalej, musi ruszac nogami
   const leg=o=>{let r=null;o.rig.obj.traverse(x=>{if(!r&&x.isBone&&/leg|thigh|knee|calf/i.test(x.name))r=x});return r||o.rig.obj.getObjectByProperty('type','Bone')};
   const watch=alive.filter(o=>o.person&&o.rig&&o!==z.people[0]).map(o=>({o,x:o.x,z:o.z,b:leg(o),q:leg(o).quaternion.clone()}));step(30,60);
   const best=watch.map(w=>({...w,d:Math.hypot(w.o.x-w.x,w.o.z-w.z)})).sort((a,b)=>b.d-a.d)[0];
   out.walkMoved=+best.d.toFixed(2);out.boneTurn=+(2*Math.acos(Math.min(1,Math.abs(best.q.dot(best.b.quaternion))))).toFixed(3);
   // postoj: zatrzymany straznik (cel = jego miejsce) nie animuje sie
   const chief=z.people[0],cq=[];chief.rig.obj.traverse(o=>{if(o.isBone)cq.push(o.quaternion.clone())});step(10,60);let still=0;let k=0;chief.rig.obj.traverse(o=>{if(o.isBone)still=Math.max(still,2*Math.acos(Math.min(1,Math.abs(cq[k++].dot(o.quaternion)))))});out.chiefStill=+still.toFixed(4);
   // zabity mob: model wraca do puli
   const mob=alive.find(o=>o.hostile&&o.rig);out.mob=!!mob;
   if(mob){const inst=mob.rig;mob.hp=1;H.pos.copy(mob.world);z.hit(mob.world,4,5);step(2,60);out.mobDead=mob.hp<=0;/* GODLIKE §3: ciało leży 14 s i dopiero potem znika */out.mobBody=!!inst.obj.parent;step(17*30,30);out.mobFreed=!inst.obj.parent&&mob.rig==null}
   return out},w);
  console.log(JSON.stringify(R));
  ok(R.world+': mieszkancy planety, straznik, dziki drapieznik i stado wlasciwe dla swiata',R.kinds.includes(NPC[R.world])&&R.kinds.includes('npc_guard')&&R.kinds.includes(WILD[R.world][0])&&!R.kinds.some(k=>/^(predator|mob)_/.test(k)&&k!==WILD[R.world][0])&&R.kinds.some(k=>k.split('#')[0]===WILD[R.world][1])&&!Object.values(NPC).some(n=>n!==NPC[R.world]&&R.kinds.includes(n)),R.kinds);
  ok(R.world+': kazda zywa postac ma model, straznik ma model straznika',R.rigged===R.alive&&R.alive>10&&R.chief===1,R);
  ok(R.world+': proceduralne ciala i bestie nie sa rysowane',R.proc.every(c=>c===0),R.proc);
  ok(R.world+': wysokosc mieszkanca jak proceduralnego (+-15%)',Math.abs(R.h-R.hWant)<R.hWant*.15,{h:R.h,want:R.hWant});
  const want=TREE[R.world];
  ok(R.world+': drzewa wedlug klimatu ('+want.join(', ')+')',R.trees.length===want.length&&R.trees.every((t,i)=>t.v===R.treeV[want[i]]&&t.count>0),R.trees);
  ok(R.world+': idacy mieszkaniec rusza nogami',R.walkMoved>.5&&R.boneTurn>.02,{moved:R.walkMoved,turn:R.boneTurn});
  ok(R.world+': stojacy straznik bez animacji',R.chiefStill<.001,R.chiefStill);
  ok(R.world+': ciało zabitego moba leży, potem znika i model wraca do puli',R.mob&&R.mobDead&&R.mobBody&&R.mobFreed,R);
 }
 ok('0 bledow strony (takze przy zmianie planety)',s.errors.length===0,s.errors.slice(0,3));
 // bez plikow Meshy: postacie proceduralne
 await p.route(/assets\/(meshy|forge\/(npc_|animal_|predator_|herd_|mob_|flyer_|strumieniec))/,r=>r.abort());
 await p.reload({waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);await p.evaluate(()=>window.__M.startFree());
 await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free'&&F.cast?.ready,null,{timeout:120000});
 const B=await p.evaluate(()=>{window.step=(n,hz=60)=>{for(let i=0;i<n;i++)__M.update(1/hz)};F.life.travel(0);step(225,30);F.life.hour(11);step(30,60);const root=F.life.zone.root;
  return {loaded:F.cast.loaded,cast:root.children.filter(o=>o.name.startsWith('cast_')).length,body:root.children.filter(o=>/^body\d$/.test(o.name)).reduce((a,o)=>a+o.count,0),beast:root.children.filter(o=>/^beast\d$/.test(o.name)).reduce((a,o)=>a+o.count,0)}});
 console.log(JSON.stringify(B));
 ok('bez plikow Meshy: postacie i bestie proceduralne',B.loaded===0&&B.cast===0&&B.body>0&&B.beast>0,B);
}finally{await s.close()}
console.log(fails.length?'FAILED '+fails.length:'ALL PASS');process.exit(fails.length?1:0)})();
