'use strict';
/* Nagrania z prawdziwego renderu (GPU): node test/godlike/reach/film.cjs <url> luk|lewiatan|blok <plik.mp4> [arkusz.jpg]
   Klatki idą strumieniem do ffmpeg; arkusz 4×4 składa tools/qa/sheet.py. */
const path=require('node:path'),{spawn,spawnSync}=require('node:child_process'),{chromium}=require('playwright');
const [,,url,what,out,sheet]=process.argv,FPS=30;
(async()=>{const u=new URL(url);u.searchParams.set('test','1');if(process.argv.includes('--dev'))u.searchParams.set('dev','1');
 const b=await chromium.launch({headless:true,executablePath:process.env.MERIDIAN_CHROME,args:['--ignore-gpu-blocklist','--use-angle=d3d11']});
 try{const p=await b.newPage({viewport:{width:1280,height:720}});p.setDefaultTimeout(180000);p.on('pageerror',e=>console.error('pageerror',e.message));
  await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>r.fulfill({path:path.join(process.env.MERIDIAN_THREE,r.request().url().split('@0.160.0/')[1].split('?')[0]),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}}));
  await p.addInitScript(()=>{window.__NORAF=true;window.__MUSOFF=true;try{localStorage.clear()}catch(e){}});
  await p.goto(u.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok);await p.evaluate(()=>__M.startFree());
  await p.waitForFunction(()=>window.F?.W&&G.S.running&&F.planets?.length&&F.beasts.length>1&&F.archer);await p.waitForFunction(()=>getComputedStyle(document.getElementById('load')).display==='none');
  await p.evaluate(()=>{let t=performance.now();window.adv=(n,dt)=>{for(let i=0;i<n;i++)__M.update(dt);t+=dt*n*1000;__M.composer.render()}});
  for(let i=0;i<20;i++)await p.evaluate(()=>adv(3,1/60));
  const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',''+FPS,'-c:v','mjpeg','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','22',out]),keep=[];
  const frame=async(pre)=>{if(pre)await p.evaluate(pre);await p.evaluate(()=>adv(2,1/60));const im=await p.screenshot({type:'jpeg',quality:86});ff.stdin.write(im);keep.push(im)};
  if(what==='luk'){
   await p.evaluate(()=>{const {H,S,THREE:T}=G,b=F.planets.find(b=>b.n==='LODOWA');const d=new T.Vector3(-.55,.25,.8).normalize();F.landed=null;S.hover=true;H.spd=H.boost=0;F.sweepOk=false;H.pos.copy(b.ctr).addScaledVector(d,b.R*4);window.home=H.pos.clone();window.back=null;window.goal=b;window.vb=0;
     window.keep=()=>{H.inv=9;H.gv.set(0,0,0);H.spd=0;H.pos.copy(home);H.q.setFromUnitVectors(new T.Vector3(0,0,1),b.ctr.clone().sub(H.pos).normalize())}});
   await p.evaluate(()=>{for(let i=0;i<120;i++){keep();__M.update(1/60)}});
   await p.mouse.move(640,360);await p.keyboard.press('Digit2');await p.mouse.down({button:'right'});
   for(let i=0;i<FPS;i++)await frame(()=>keep());await p.mouse.down();for(let i=0;i<FPS*3;i++)await frame(()=>keep());await p.mouse.up();
   for(let i=0;i<FPS*1;i++)await frame(()=>keep());await p.mouse.up({button:'right'});
   for(let i=0;i<FPS*8.5;i++)await frame(()=>keep());
  }else if(what==='blok'){
   // Tarcza Zaćmienia przeciw Lewiatanowi: szarża na przytrzymanym F, potem F+LPM oddaje pochłoniętą energię; bez nietykalności. Ogon bije z boku i wymaga uniku (tryb lewiatan)
   await p.evaluate(()=>{F.leviathan.qaFight(1);G.H.inv=0;G.S.hp=100;F.aureola.st.energy=100;/* gracz obraca się myszą za bossem: tarcza osłania tylko stronę, w którą patrzy */const q=new G.THREE.Quaternion(),m=new G.THREE.Matrix4();window.look=()=>{const b=F.boss;if(!b)return;m.lookAt(b.pos,G.H.pos,G.up);G.H.q.slerp(q.setFromRotationMatrix(m),.12)}});for(let i=0;i<FPS;i++)await frame(()=>look());
   for(const [name,hp] of [['tele',0]]){const boss0=await p.evaluate(()=>F.boss.hp);
    await p.evaluate(([n,hp])=>{G.S.hp=100;G.H.inv=0;F.aureola.st.energy=100;if(hp)F.boss.hp=hp;F.boss.encounter.force(n)},[name,hp]);await p.keyboard.up('f');let on=false,after=0;
    for(let i=0;i<FPS*14;i++){const [st,t]=await p.evaluate(()=>[F.boss?.state,F.boss?.t]);if(st===name&&t<.2)on=true;if(['tele','tail'].includes(st)&&t>.35)await p.keyboard.down('f');
     await frame(()=>look());if(on&&(st==='recover'||after)&&++after===8)await p.mouse.down();if(after===11)await p.mouse.up();if(after>FPS*3)break}
    console.log(name,boss0,JSON.stringify(await p.evaluate(()=>({boss:F.boss.hp,licznik:F.aureola.st.count,hp:G.S.hp,stan:F.aureola.state,st:Object.fromEntries(Object.entries(F.aureola.st).filter(([,v])=>typeof v==='number').map(([k,v])=>[k,+v.toFixed(1)]))}))));}
   await p.keyboard.up('f');for(let i=0;i<FPS;i++)await frame();
  }else{
   await p.evaluate(()=>{F.leviathan.qaFight(1);G.H.inv=0;G.S.hp=100;window.home=G.H.pos.clone()});
   for(let i=0;i<FPS*4;i++)await frame();
   // I: stoi i obrywa; II: unik Y
   // [atak, unik]: szarża stojąc i z unikiem, potem faza II: ogon stojąc i z unikiem, na koniec parada tuż przed szczękami
   for(const [name,dodge,hp] of [['tele',0],['tele',1],['tail',0,50],['tail',1],['tele',2]]){
    await p.evaluate(([n,hp])=>{G.S.hp=100;G.H.inv=0;if(hp)F.boss.hp=hp;F.boss.encounter.force(n)},[name,hp]);let on=false,after=0;
    for(let i=0;i<FPS*14;i++){const [st,t]=await p.evaluate(()=>[F.boss?.state,F.boss?.t]);if(st===name&&t<.2)on=true;
     if(on&&dodge===1&&st===name&&t>.6&&t<.75)await p.keyboard.down('y');else await p.keyboard.up('y');
     if(on&&dodge===2&&st==='lunge'&&t>.2&&t<.3)await p.keyboard.down('f');else await p.keyboard.up('f');
     await frame();if(on&&st!==name&&++after>FPS*1.6)break}}
  }
  ff.stdin.end();await new Promise(r=>ff.on('close',r));
  if(sheet){const N=16,pick=Array.from({length:N},(_,i)=>keep[Math.min(keep.length-1,Math.round((i+.5)*keep.length/N))]);
   const r=spawnSync('python',['-I',path.join(__dirname,'../../../tools/qa/sheet.py'),sheet,what,''+N],{input:Buffer.concat(pick.map(b=>{const h=Buffer.alloc(4);h.writeUInt32BE(b.length);return Buffer.concat([h,b])})),maxBuffer:1<<28});if(r.status)throw Error(''+r.stderr)}
  console.log('ok',out,keep.length,'klatek');
 }finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
