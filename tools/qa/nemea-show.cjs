'use strict';
// Ujęcia pokazowe osady NEMEA 1 (GAIA): node tools/qa/nemea-show.cjs <url> <katalog> [godziny=7,12,18,21] [ujęcia=a,b,c,d,e,f,g]
// Render z kamery ustawionej w układzie osady (zone.frame), 1280×720, prawdziwa pętla gry (?test=1&dev=1, scenariusz 14-wildlife jako start).
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs');
const url=new URL(process.argv[2]),OUT=path.resolve(process.argv[3]||'show');
const HOURS=(process.argv[4]||'7,12,18,21').split(',').map(Number),ONLY=process.argv[5]?.split(',');
fs.mkdirSync(OUT,{recursive:true});
// [id, hero(x,z), cam(x,dy,z), look(x,dy,z)] w układzie osady (y = wysokość gruntu + dy)
const SHOTS=[
 ['a-podejscie',[4,196],[7,9,226],[0,6,40]],
 ['b-plac',[18,58],[34,13,78],[-6,3,-14]],
 ['c-rzeka',[-24,46],[-22,7,62],[-50,14,-118]],
 ['d-panorama',[4,180],[4,105,300],[-6,0,0]],
 ['e-trakt',[12,120],[16,5,150],[0,4,96]],
 ['f-wodospad',[-30,-40],[-39,12,-29],[-49,9,-104]], // GAIA2: mgiełka u podnóża, tęczowy refleks w południe
 ['g-dym',[22,-4],[24,9,-2],[72,22,-50]], // GAIA2: dym z kominów chat
];
(async()=>{
 url.searchParams.set('test','1');url.searchParams.set('dev','1');
 const browser=await chromium.launch({headless:true,executablePath:process.env.MERIDIAN_CHROME,args:['--ignore-gpu-blocklist','--use-angle=d3d11']});
 const ctx=await browser.newContext({viewport:{width:1280,height:720}});
 if(process.env.MERIDIAN_THREE)await ctx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}})});
 await ctx.addInitScript(()=>{window.__NORAF=true;window.__MUSOFF=true;try{localStorage.clear()}catch(e){}});
 const p=await ctx.newPage();p.setDefaultTimeout(240000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(url.href);await p.waitForFunction(()=>window.__DIR&&window.__M?.mixer&&window.__MS?.ok,null,{timeout:180000});
 await p.evaluate(()=>window.__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&F.planets?.length);
 await p.waitForFunction(()=>F.cosmos?.protos?._ready&&F.mkProp&&(!F.cast||F.cast.ready),null,{timeout:180000});
 await p.evaluate(async()=>{__DIR.hud(false);await __DIR.scenario('14-wildlife');__QA.advance(30)});
 for(const [id,hero,cam,look] of SHOTS){
  if(ONLY&&!ONLY.includes(id[0]))continue;
  await p.evaluate(([hero])=>{const T=G.THREE,z=F.life.zone,b=F.landed,fr=z.frame;
   const d=new T.Vector3(hero[0],b.R,hero[1]).applyMatrix4(fr).sub(b.ctr).normalize();
   F.restorePos({pl:b.n,rel:d.clone().multiplyScalar(1.02).toArray(),landed:true,h:1});G.H.pos.copy(b.ctr).addScaledVector(d,b.R*(1+F.tH(b,d,true))+4);G.H.gv.setScalar(0);G.H.spd=0;
   for(let i=0;i<150;i++)window.__M.update(1/60)},[hero]);
  for(const h of HOURS){
   const s=await p.evaluate(([h,cam,look])=>{__DIR.hour(h);__QA.advance(90);const T=G.THREE,z=F.life.zone,fr=z.frame,b=F.landed;
    const inv=fr.clone().invert();
    const gh=(x,zz)=>{const d=new T.Vector3(x,b.R,zz).applyMatrix4(fr).sub(b.ctr).normalize();return d.multiplyScalar(b.R*(1+F.tH(b,d,true))).add(b.ctr).applyMatrix4(inv).y};
    const P=new T.Vector3(cam[0],gh(cam[0],cam[2])+cam[1],cam[2]).applyMatrix4(fr),L=new T.Vector3(look[0],gh(look[0],look[2])+look[1],look[2]).applyMatrix4(fr);
    const {camera,composer}=G,up=new T.Vector3().setFromMatrixColumn(fr,1).normalize(),u0=camera.up.clone();
    camera.position.copy(P);camera.up.copy(up);camera.lookAt(L);camera.updateMatrixWorld();composer.render();camera.up.copy(u0);
    return {info:G.renderer.info.render.calls+' calls '+G.renderer.info.render.triangles+' tri'}},[h,cam,look]);
   const f=path.join(OUT,id+'-'+String(h).padStart(2,'0')+'.jpg');await p.screenshot({path:f,type:'jpeg',quality:85});console.log(f,s.info);
  }
 }
 console.log(errs.length?'BŁĘDY: '+errs.slice(0,3).join(' | '):'bez błędów strony');
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
