'use strict';
/* ZIELONA: realny obchod 360 st. pod koronami (zwykle, z PPM, duza postac) i bieg po zboczu wsrod drzew.
   Widocznosc bohatera z pikseli: roznica klatki z bohaterem i bez niego, odniesiona do tej samej roznicy
   po ukryciu calej roslinnosci. node walk360.cjs URL [katalog_klatek_klipu] */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const url=new URL(process.argv[2]||'http://127.0.0.1:4173/'),clip=process.argv[3];
 if(!['127.0.0.1','localhost','[::1]'].includes(url.hostname))throw Error('Local server only');
 url.searchParams.set('test','1');
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 try{
 const p=await browser.newPage({viewport:{width:640,height:360}}),errors=[];
 p.setDefaultTimeout(600000);
 p.on('pageerror',e=>errors.push(String(e)));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))});
 const ev=(f,a)=>p.evaluate(f,a);
 await p.addInitScript(()=>{window.__NORAF=true;window.__NOREN=true});
 await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
 await ev(()=>window.__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
 await ev(()=>__M.update(.016));
 await p.waitForFunction(()=>F.vistaTree?.map&&(!F.cast||F.cast.ready));
 await ev(()=>{
  const {THREE:T,H,S,renderer,scene,camera}=G,V=(...a)=>new T.Vector3(...a),b=F.planets.find(b=>b.n==='ZIELONA');
  window.Z=b;let now=performance.now();
  window.fr=(n=1)=>{for(let i=0;i<n;i++){now+=1000/30;__M.frame(now)}};
  window.land=d=>{F.landed=b;F.gy=undefined;F.lb=1;H.pos.copy(b.ctr).addScaledVector(d,b.R*(1+F.tH(b,d,true))+1);H.gv.setScalar(0);H.spd=0;F.ja=F.jv=0;F.jcOn=false;F.swim=0};
  const w=320,h=180,rt=new T.WebGLRenderTarget(w,h),buf=new Uint8Array(w*h*4);
  const shot=()=>{renderer.setRenderTarget(rt);renderer.render(scene,camera);renderer.readRenderTargetPixels(rt,0,0,w,h,buf);renderer.setRenderTarget(null);return buf.slice()};
  const diff=(a,c)=>{let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-c[i])+Math.abs(a[i+1]-c[i+1])+Math.abs(a[i+2]-c[i+2])>24)n++;return n};
  window.visible=()=>{
   const hero=G.heroModel,veg=[b.grp];F.life.zone?.root.traverse(o=>{if(o!==F.life.zone.root&&/^(tree|leaves|fern|palm|grass|tuft|shade|skyline|log|stone|stump|flower|litter|shroom|ivy|mgla)/.test(o.name||''))veg.push(o)});
   const pw=renderer.getPixelRatio();renderer.setPixelRatio(1);
   const a=shot();hero.visible=false;const a0=shot();hero.visible=true;
   for(const v of veg)v.visible=false;const c=shot();hero.visible=false;const c0=shot();hero.visible=true;for(const v of veg)v.visible=true;
   renderer.setPixelRatio(pw);
   const ref=diff(c,c0);return ref<20?null:diff(a,a0)/ref};
  window.snap=()=>{G.composer.render();return G.renderer.domElement.toDataURL('image/jpeg',.85)};
  land(V(0,0,1));F.hd=V(1,0,0);fr(10);
 });
 const frames=[];let fi=0;
 const save=async()=>{if(!clip)return;const d=await ev(()=>snap());fs.writeFileSync(path.join(clip,'f'+String(fi++).padStart(4,'0')+'.jpg'),Buffer.from(d.split(',')[1],'base64'))};
 if(clip)fs.mkdirSync(clip,{recursive:true});
 const res={};
 // 360 st. wokol drzewa Meshy: postac idzie po okregu o promieniu ok. 30 j. przez korony
 for(const mode of ['zwykly','PPM','duzy']){
  await ev(mode=>{
   const {THREE:T,H,S}=G,V=(...a)=>new T.Vector3(...a);
   S.aim=mode==='PPM';S.growT=mode==='duzy'?2.4:1;land(V(0,0,1));F.hd=V(1,0,0);fr(mode==='duzy'?60:10);
   const z=F.life.zone,siatki=z.las?z.las.LO.slice(0,z.las.bio.mlode).map(l=>l[0]):[z.root.getObjectByName('treeMeshy')],m=new T.Matrix4();let best=null,e=1e9; // las na kaflach: każdy gatunek drzewa ma swoją siatkę
   for(const trees of siatki)for(let i=0;i<trees.count;i++){trees.getMatrixAt(i,m);const q=V().setFromMatrixPosition(m).applyMatrix4(z.frame);const a=Math.abs(q.distanceTo(H.pos)-30);if(a<e){e=a;best=q}}
   window.center=best;
  },mode);
  const vis=[];
  for(let k=0;k<24;k++){
   await ev(()=>{const {THREE:T,H,keys}=G,n=H.pos.clone().sub(Z.ctr).normalize(),r=H.pos.clone().sub(center).projectOnPlane(n);
    // styczna do okregu, lekko do srodka, zeby trzymac promien
    F.hd.crossVectors(n,r).normalize().addScaledVector(r.normalize(),-.25).normalize();keys.KeyW=true;fr(4)});
   await save();
   if(k%2===0){const v=await ev(()=>visible());vis.push(v);
    if(clip&&v!==null&&v<.6){const d=await ev(()=>snap());fs.writeFileSync(path.join(clip,'niska-'+mode+'-'+k+'-'+v.toFixed(2)+'.jpg'),Buffer.from(d.split(',')[1],'base64'))}}
  }
  await ev(()=>{G.keys.KeyW=false;G.S.aim=false;G.S.growT=1;fr(4)});
  res[mode]=vis.map(v=>v===null?null:+v.toFixed(2));
 }
 // zbocze: najbardziej strome suche miejsce o nachyleniu ponizej SLOPE_MAX (domyslnie .7, ok. 35 st.), bieg pod gore z PPM i bez
 await ev(s=>{window.SLOPE=s},+process.env.SLOPE_MAX||.7);
 res.zbocze=await ev(()=>{
  const {THREE:T,H,S,keys}=G,b=Z,h=d=>F.tH(b,d,true),e=4/b.R,d=new T.Vector3();let best=null,g=0,up=null;
  for(let i=0;i<3000;i++){d.set(Math.sin(i*1.7)*Math.cos(i*.31),Math.cos(i*1.3),Math.sin(i*.77)).normalize();if(b.sea!==undefined&&h(d)<b.sea+.003)continue;
   const t=new T.Vector3(0,1,0).projectOnPlane(d).normalize(),s=new T.Vector3().crossVectors(d,t);
   const gx=(h(d.clone().addScaledVector(t,e).normalize())-h(d.clone().addScaledVector(t,-e).normalize()))/(2*e),gy=(h(d.clone().addScaledVector(s,e).normalize())-h(d.clone().addScaledVector(s,-e).normalize()))/(2*e);
   const m=Math.hypot(gx,gy);if(m>g&&m<window.SLOPE){g=m;best=d.clone();up=t.clone().multiplyScalar(gx).addScaledVector(s,gy).normalize()}}
  land(best);F.hd.copy(up);fr(20);const out=[];
  for(const aim of [false,true]){S.aim=aim;keys.KeyW=true;for(let k=0;k<8;k++){fr(4);const v=visible();out.push(v===null?null:+v.toFixed(2));if(v===null){if(!window.nullShot)window.nullShot=snap();(window.nullInfo??=[]).push({ndc:H.pos.clone().project(G.camera).toArray().map(x=>+x.toFixed(2)),ja:+F.ja.toFixed(1),cam:+G.camera.position.distanceTo(H.pos).toFixed(1),hv:G.heroModel.visible,root:G.heroModel.parent.visible})}}keys.KeyW=false;F.hd.negate();fr(4)}
  S.aim=false;return {info:(window.nullInfo||[]).slice(0,3),grad:+g.toFixed(2),trees:F.life.zone?.root.getObjectByName('treeMeshy')?.count,vis:out}});
 console.log(JSON.stringify(res));
 if(clip){const d=await ev(()=>window.nullShot);if(d)fs.writeFileSync(path.join(clip,'zbocze-bez-bohatera.jpg'),Buffer.from(d.split(',')[1],'base64'))}
 const all=[...res.zwykly,...res.PPM,...res.duzy,...res.zbocze.vis].filter(v=>v!==null);
 const min=Math.min(...all),mean=all.reduce((a,b)=>a+b,0)/all.length;
 console.log('probki',all.length,'min',min.toFixed(2),'srednia',mean.toFixed(2));
 assert(res.zbocze.vis.every(v=>v!==null),'zbocze: bohater poza kadrem '+JSON.stringify(res.zbocze.info));
 assert(all.length>=30,'za malo probek z bohaterem w kadrze');
 assert(min>=.5,'bohater zasloniety w ktorejs probce: min '+min);
 assert.deepEqual(errors,[]);console.log('ZIELONA walk 360 PASS')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
