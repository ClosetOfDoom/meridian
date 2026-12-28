'use strict';
// FORGE2: modele i roślinność w prawdziwej grze (ZIELONA). Sprawdza: brak błędów konsoli, dekoder meshopt,
// grazer z klipem walk, drzewa Meshy/FORGE wczytane z wysokością 1 (znormalizowaną), Orion wczytany,
// drzewa szczegółowe obecne w świecie. Z drugim argumentem (katalog) zapisuje zrzuty: ziemia, niski lot, z wysoka.
// node test/forge/ingame.cjs http://127.0.0.1:4173/ [katalog_zrzutow] [--swiftshader]
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
(async()=>{
 const url=new URL(process.argv[2]||'http://127.0.0.1:4173/');
 if(!['127.0.0.1','localhost'].includes(url.hostname))throw Error('Local server only');
 url.searchParams.set('test','1');
 const out=process.argv[3]&&!process.argv[3].startsWith('--')?process.argv[3]:null,soft=process.argv.includes('--swiftshader');
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:soft?['--enable-unsafe-swiftshader','--use-angle=swiftshader']:['--ignore-gpu-blocklist','--use-angle=d3d11','--enable-gpu-rasterization']});
 try{
 const p=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 p.setDefaultTimeout(180000);
 p.on('pageerror',e=>errors.push(String(e)));
 p.on('console',m=>{if(m.type()==='error'&&!/404|accounts.google/.test(m.text())){errors.push(m.text().slice(0,400));console.error(errors.at(-1))}});
 if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}})});
 const ev=(f,a)=>p.evaluate(f,a),got=new Set();
 p.on('response',r=>{const u=new URL(r.url());if(u.pathname.endsWith('.glb')&&r.ok())got.add(u.pathname)});
 await p.addInitScript(()=>{window.__NORAF=true;window.__NOREN=true;window.__MUSOFF=true});
 await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
 await ev(()=>window.__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
 await p.waitForFunction(()=>F.cast?.ready&&F.vistaTree?.map&&F.beings?.every(b=>b.m),null,{timeout:120000});
 const info=await ev(()=>{
  const L=F.cast.lib,Tr=F.cast.trees,o=F.beings.find(b=>b.d.id==='orion');
  const trees={};for(const [k,t] of Object.entries(Tr)){if(!t){trees[k]=null;continue}t.geo.computeBoundingBox();const b=t.geo.boundingBox;trees[k]={h:+(b.max.y-b.min.y).toFixed(4),y0:+b.min.y.toFixed(4),tri:(t.geo.index?t.geo.index.count:t.geo.attributes.position.count)/3|0,lods:t.lods?.length||0}}
  let otri=0;o.m.traverse(q=>{if(q.isMesh)otri+=(q.geometry.index?q.geometry.index.count:q.geometry.attributes.position.count)/3});
  return {grazer:L.animal_grazer?{clips:Object.keys(L.animal_grazer.clips),rig:L.animal_grazer.rig}:null,trees,orion:{tri:otri|0,h:o.m.scale.x}}
 });
 console.log(JSON.stringify(info));
 // bledy zbierane, zeby zrzuty powstaly takze przy porazce; test i tak konczy sie FAIL
 const fails=[],check=(ok,msg)=>{if(!ok){fails.push(msg);console.error('FAIL',msg)}};
 check(info.grazer,'grazer niewczytany');check(info.grazer?.clips.includes('walk'),'grazer bez klipu walk');
 for(const [k,t] of Object.entries(info.trees)){check(t,'drzewo '+k+' niewczytane');check(t&&Math.abs(t.h-1)<1e-3&&Math.abs(t.y0)<1e-3,'drzewo '+k+' wysokosc '+t?.h)}
 check(info.orion.tri>1000,'Orion bez siatki');
 for(const f of ['/assets/forge/animal_herd/animal_herd.glb','/assets/forge/tree_canopy/tree_canopy.glb','/assets/forge/tree_ancient/tree_ancient.glb','/assets/forge/tree_ancient/tree_ancient_lod1.glb','/assets/forge/tree_desert/tree_desert.glb','/assets/forge/tree_desert/tree_desert_lod2.glb','/assets/forge/guardians/orion.glb'])check(got.has(f),'nie pobrano '+f);
 // grazer w swiecie gra klipem walk (nie podskakujacy posag)

 // ladowanie (domyslnie ZIELONA, --planet PIASKOWA itp.), drzewa szczegolowe w poblizu
 const PL=process.argv.includes('--planet')?process.argv[process.argv.indexOf('--planet')+1]:'ZIELONA';
 await ev(pl=>{window.__PL=pl},PL);
 const land=await ev(()=>{
  const {THREE:T,H}=G,V=(...a)=>new T.Vector3(...a),b=F.planets.find(b=>b.n===window.__PL);
  const d0=V(.3,1,.2).normalize(),u=V(1,0,0),ax=V().crossVectors(d0,u).normalize(),bx=V().crossVectors(d0,ax);let n=d0;
  // strona dzienna (jak scenariusz QA 01-forward); pierwszy suchy kierunek z drzewami szczegolowymi
  for(let i=0;i<60;i++){
   const r=i*.012,th=i*2.39996;n=d0.clone().addScaledVector(ax,r*Math.cos(th)).addScaledVector(bx,r*Math.sin(th)).normalize();
   const sea=b.sea!==undefined?b.sea:-1e9;if(F.tH&&F.tH(b,n,true)<=sea+40/b.R)continue;
   F.landed=b;F.gy=undefined;F.lb=1;F.hd=V(1,0,0).projectOnPlane(n).normalize();H.pos.copy(b.ctr).addScaledVector(n,b.R);H.gv.setScalar(0);H.spd=0;F.ja=F.jv=0;F.jcOn=false;F.swim=0;
   for(let j=0;j<12;j++)__M.update(1/30);
   const t=F.life.zone?.root.getObjectByName('treeMeshy');if(t&&t.count>3)break
  }
  const zone=F.life.zone,trees=['treeMeshy','treeMeshyB'].map(n=>zone.root.getObjectByName(n)).filter(Boolean);
  const mat=new T.Matrix4();let closest=null,error=Infinity;
  for(const tr of trees)for(let i=0;i<tr.count;i++){tr.getMatrixAt(i,mat);const q=V().setFromMatrixPosition(mat).applyMatrix4(zone.frame);const a=Math.abs(q.distanceTo(H.pos)-30);if(a<error){closest=q;error=a}}
  if(!closest)return {count:0};
  F.hd.copy(H.pos).sub(closest).projectOnPlane(n).normalize();
  for(let j=0;j<50;j++)__M.update(1/30);
  const gz=[];G.scene.traverse(o=>{if(/^cast_(animal_grazer|herd_)/.test(o.name)&&o.visible&&o.parent)gz.push(o)});
  const bonesOf=o=>{const a=[];o.traverse(q=>{if(q.isBone)a.push(q.quaternion.toArray().join())});return a};
  const before=gz.map(bonesOf);for(let j=0;j<10;j++)__M.update(1/30);
  const anim=gz.filter((o,i)=>bonesOf(o).some((q,k)=>q!==before[i][k])).length;
  let tri=0;const R=G.renderer;R.info.autoReset=false;R.info.reset();G.composer.render();tri=R.info.render.triangles;R.info.autoReset=true;
  return {count:trees.map(t=>t.count+t.children.reduce((a,k)=>a+(k.count||0),0)),lod:trees.map(t=>[t.count,...t.children.map(k=>k.count)]),names:trees.map(t=>t.name),dist:closest.distanceTo(H.pos),tri,grazers:gz.length,animated:anim}
 });
 console.log(PL,JSON.stringify(land));
 // grazery zyja na ZIELONEJ; na innych planetach test sprawdza tylko drzewa
 if(PL==='ZIELONA')check(land.grazers>0&&land.animated>0,'grazer w swiecie bez ruchu kosci (klip walk)');
 check(land.count&&land.count.reduce((a,b)=>a+b,0)>0,'brak drzew szczegolowych na '+PL);
 if(out){
  fs.mkdirSync(out,{recursive:true});
  // diagnostyka: --hide <regex> ukrywa obiekty strefy o pasujacych nazwach (ktora warstwa roslin jest ktora na zrzutach)
  const hi=process.argv.indexOf('--hide');
  if(hi>0)console.log('ukryte',await ev(re=>{const r=new RegExp(re),h=[];F.life.zone.root.traverse(o=>{if(o.name&&r.test(o.name)){o.visible=false;h.push(o.name)}});return h},process.argv[hi+1]));
  const shot=async(name,cam)=>{
   await ev(c=>{
    const {THREE:T,H}=G;window.__CAM=null;
    if(c){const b=F.planets.find(b=>b.n===window.__PL),up=H.pos.clone().sub(b.ctr).normalize(),side=new T.Vector3(1,0,0).projectOnPlane(up).normalize(),fw=new T.Vector3().crossVectors(up,side);
     window.__CAM=(cam)=>{cam.position.copy(H.pos).addScaledVector(up,c.alt).addScaledVector(fw,-c.back);cam.up.copy(up);cam.lookAt(H.pos.clone().addScaledVector(fw,c.ahead).addScaledVector(up,c.look||0));cam.updateMatrixWorld(true)}}
    for(let j=0;j<4;j++)__M.update(1/30);__M.frame(performance.now())},cam);
   const img=await ev(()=>{G.composer.render();return G.renderer.domElement.toDataURL('image/jpeg',.92)});
   fs.writeFileSync(path.join(out,name+'.jpg'),Buffer.from(img.split(',')[1],'base64'));console.log('zrzut',path.join(out,name+'.jpg'))
  };
  await shot('ground',null);
  await shot('low',{alt:28,back:70,ahead:60,look:0});
  await shot('high',{alt:170,back:230,ahead:120,look:0});
  await shot('canopy',{alt:9,back:26,ahead:40,look:12});
  // pien z bliska: najblizsze drzewo szczegolowe (dowolny LOD), kamera na wysokosci 4 j., 14 j. od pnia
  for(const [nm,want] of [['treeMeshy','trunkA'],['treeMeshyB','trunkB']]){
   const ok=await ev(nm=>{const {THREE:T,H}=G,z=F.life.zone,b=F.planets.find(b=>b.n===window.__PL),m=new T.Matrix4();let best=null,bd=1e9;
    const root=z.root.getObjectByName(nm);if(!root)return false;
    for(const o of [root,...root.children])for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);const q=new T.Vector3().setFromMatrixPosition(m).applyMatrix4(z.frame),d=q.distanceTo(H.pos);if(d<bd){bd=d;best=q}}
    if(!best)return false;const up=best.clone().sub(b.ctr).normalize(),side=H.pos.clone().sub(best).projectOnPlane(up).normalize();
    window.__CAM=cam=>{cam.position.copy(best).addScaledVector(side,14).addScaledVector(up,4);cam.up.copy(up);cam.lookAt(best.clone().addScaledVector(up,7));cam.updateMatrixWorld(true)};
    __M.update(1/30);__M.frame(performance.now());return true},nm);
   if(!ok)continue;
   const img=await ev(()=>{G.composer.render();return G.renderer.domElement.toDataURL('image/jpeg',.92)});fs.writeFileSync(path.join(out,want+'.jpg'),Buffer.from(img.split(',')[1],'base64'))
  }
  // Orion (istota w przestrzeni): kamera przed postacia
  await ev(()=>{const be=F.beings.find(b=>b.d.id==='orion'),T=G.THREE;be.m.updateWorldMatrix(true,true);const bb=new T.Box3().setFromObject(be.m),c=bb.getCenter(new T.Vector3()),h=bb.max.y-bb.min.y;
   const dir=new T.Vector3(0,0,1).applyQuaternion(be.g.getWorldQuaternion(new T.Quaternion()));window.__CAM=cam=>{cam.position.copy(c).addScaledVector(dir,h*1.3);cam.up.set(0,1,0);cam.lookAt(c);cam.updateMatrixWorld(true)};__M.update(1/30);__M.frame(performance.now())});
  {const img=await ev(()=>{G.composer.render();return G.renderer.domElement.toDataURL('image/jpeg',.92)});fs.writeFileSync(path.join(out,'orion.jpg'),Buffer.from(img.split(',')[1],'base64'))}
 }
 assert.deepEqual(errors,[]);assert.deepEqual(fails,[]);console.log('INGAME PASS')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
