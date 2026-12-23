'use strict';
/* QA wizualne: scenariusze trybu reżyserskiego (motion/director-scenarios.js) w prawdziwej pętli gry z renderem.
   node tools/qa/run.cjs <url> [--only 01-forward,07-charged] [--slow] [--video] [--w 1280 --h 720] [--out qa-out] [--sheet docs/visual-qa]
   Dla każdego scenariusza i widoku: arkusz kontaktowy 4x3 (12 klatek równo w czasie) jako JPG; --video: MP4 widoku gry (30 kl./s),
   klatki idą strumieniem do ffmpeg (bez zapisu na dysk). --slow: tempo 0.25 (czas scenariusza też zwalnia).
   Raport: <out>/qa-report.json (błędy strony, czasy, wydajność z __DIR.perf()). Wymaga: playwright (NODE_PATH), ffmpeg, python+PIL. */
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),{spawn,spawnSync}=require('node:child_process');
const argv=process.argv.slice(2),url=new URL(argv[0]||'http://127.0.0.1:4173/');
const opt=k=>{const i=argv.indexOf('--'+k);return i<0?null:argv[i+1]};
const only=opt('only')?.split(','),slow=argv.includes('--slow'),video=argv.includes('--video'),trace=argv.includes('--trace');
const W=+(opt('w')||1280),Hh=+(opt('h')||720),OUT=path.resolve(opt('out')||'qa-out'),SHEET=path.resolve(opt('sheet')||'docs/visual-qa');
if(!['127.0.0.1','localhost','[::1]'].includes(url.hostname))throw Error('tylko lokalny serwer');
fs.mkdirSync(OUT,{recursive:true});fs.mkdirSync(SHEET,{recursive:true});
const TILE=path.join(__dirname,'sheet.py');
function sheet(frames,file,title){ // frames: Buffer[] JPEG
 const r=spawnSync('python',['-I',TILE,file,title,String(frames.length)],{input:Buffer.concat(frames.map(b=>{const h=Buffer.alloc(4);h.writeUInt32BE(b.length);return Buffer.concat([h,b])})),maxBuffer:1<<28});
 if(r.status!==0)throw Error('sheet.py: '+r.stderr);
}
(async()=>{
 url.searchParams.set('test','1');url.searchParams.set('dev','1');
 const browser=await chromium.launch({headless:true,executablePath:process.env.MERIDIAN_CHROME||undefined,args:['--ignore-gpu-blocklist','--use-angle=d3d11','--autoplay-policy=no-user-gesture-required']});
 const report={url:url.href,w:W,h:Hh,slow,started:new Date().toISOString(),scenarios:[]};
 try{
  const ctx=await browser.newContext({viewport:{width:W,height:Hh}});
  if(process.env.MERIDIAN_THREE)await ctx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}})});
  await ctx.addInitScript(()=>{window.__NORAF=true;window.__MUSOFF=true;try{if(!sessionStorage.__qa){localStorage.clear();sessionStorage.__qa=1}}catch(e){}});
  const list=await (async()=>{const p=await ctx.newPage();await p.goto(url.href);await p.waitForFunction(()=>window.__DIR&&window.__M?.mixer,null,{timeout:180000});
   const l=await p.evaluate(async()=>(await import('./motion/director-scenarios.js')).SCENARIOS());await p.close();return l})();
  for(const sc of list){
   if(only&&!only.includes(sc.id))continue;
   const rec={id:sc.id,title:sc.title,views:sc.views,errors:[]};report.scenarios.push(rec);
   if(sc.pending){rec.pending=sc.pending;console.log('-- '+sc.id+' pominięty: '+sc.pending);continue}
   const p=await ctx.newPage();p.setDefaultTimeout(240000);
   p.on('pageerror',e=>rec.errors.push(String(e.message).slice(0,300)));
   p.on('console',m=>{if(m.type()==='error'&&!/404|403/.test(m.text()))rec.errors.push(m.text().slice(0,300))});
   const t0=Date.now();
   await p.goto(url.href);await p.waitForFunction(()=>window.__DIR&&window.__M?.mixer&&window.__MS?.ok,null,{timeout:180000});
   await p.evaluate(()=>window.__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free'&&F.planets?.length);
   await p.waitForFunction(()=>F.cosmos?.protos?._ready&&F.mkProp&&(!F.cast||F.cast.ready),null,{timeout:180000}).catch(()=>rec.errors.push('zasoby nie gotowe w 180 s'));
   await p.evaluate(()=>{for(let i=0;i<30;i++)__M.frame(performance.now()+i*16)});
   const info=await p.evaluate(async([id,slow])=>{__DIR.hud(true);const r=await __DIR.scenario(id);if(slow)__DIR.speed(.25);__QA.advance(20);return r},[sc.id,slow]);
   const dur=sc.dur*(slow?4:1),N=Math.round(dur*60),shots=12,every=Math.max(1,Math.floor(N/shots));
   const views=sc.views,frames=Object.fromEntries(views.map(v=>[v,[]]));
   let ff=null;
   if(video){const vf=path.join(OUT,sc.id+(slow?'-slow':'')+'.mp4');ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','23',vf]);rec.video=vf}
   for(let f=0;f<N;f+=2){
    await p.evaluate(()=>__QA.advance(2));
    const want=Math.floor(f/every)!==Math.floor((f+2)/every)||f===0;
    if(ff){const b=await p.screenshot({type:'jpeg',quality:80});ff.stdin.write(b);if(want&&frames.game&&frames.game.length<shots)frames.game.push(b)}
    if(want&&trace){const st=await p.evaluate(()=>{const {H,heroRoot,camera}=G,c=camera||G.cam;let vis=heroRoot.visible;heroRoot.traverseAncestors(o=>{if(!o.visible)vis=false});return {t:+__QA.t.toFixed(2),cam:c?+c.position.distanceTo(H.pos).toFixed(1):null,vis,hp:Math.round(G.S.hp),scr:c?(v=>[+v.x.toFixed(2),+v.y.toFixed(2),+v.z.toFixed(3)])(H.pos.clone().project(c)):null,hs:+G.heroRoot.getWorldScale(new G.THREE.Vector3()).x.toFixed(3),hm:(()=>{let n=0,op=1;G.heroRoot.traverseVisible(o=>{if(o.isMesh){n++;const m=[].concat(o.material);for(const x of m)op=Math.min(op,x.transparent?x.opacity:1)}});return [n,+op.toFixed(2)]})(),hp3:G.heroRoot.getWorldPosition(new G.THREE.Vector3()).distanceTo(G.H.pos).toFixed(1),landed:F.landed?.n||null,talk:F.talk?.d?.id||null}});console.log('   trace',JSON.stringify(st));(rec.trace??=[]).push(st)}
    if(want){for(const v of views){if(v==='game'&&ff)continue;if(frames[v].length>=shots)continue;await p.evaluate(v=>{__DIR.hud(false);__QA.view(v)},v);frames[v].push(await p.screenshot({type:'jpeg',quality:82}));await p.evaluate(()=>__DIR.hud(true))}}
   }
   if(ff){ff.stdin.end();await new Promise(r=>ff.on('close',r))}
   rec.perf=await p.evaluate(()=>__DIR.perf());rec.ms=Date.now()-t0;
   rec.state=await p.evaluate(()=>({landed:F.landed?.n||null,spd:Math.round(G.H.spd||0),hp:Math.round(G.S.hp),talk:F.talk?.d?.id||null,story:F.story?.state}));
   rec.sheets=[];
   for(const v of views){const file=path.join(SHEET,sc.id+'-'+v+(slow?'-slow':'')+'.jpg');sheet(frames[v],file,sc.id+' · '+sc.title+' · '+v+(slow?' · 0.25x':''));rec.sheets.push(file)}
   console.log((rec.errors.length?'!! ':'ok ')+sc.id+'  '+(rec.ms/1000).toFixed(0)+' s  '+JSON.stringify(rec.state)+(rec.errors.length?'  '+rec.errors[0]:''));
   await p.evaluate(()=>__QA.done()).catch(()=>{});await p.close();
  }
 }finally{await browser.close()}
 report.finished=new Date().toISOString();
 fs.writeFileSync(path.join(OUT,'qa-report'+(slow?'-slow':'')+'.json'),JSON.stringify(report,null,1));
 const bad=report.scenarios.filter(s=>s.errors.length);console.log(bad.length?'BŁĘDY w '+bad.map(s=>s.id).join(', '):'bez błędów strony');process.exit(bad.length?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
