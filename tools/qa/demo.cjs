'use strict';
/* Ciągłe demo rozgrywki jednym ujęciem: bot steruje jak człowiek (mysz, klawisze, przyciski; test/chronicle/gracz.cjs), bez teleportów,
   bez trybu reżysera i bez nietykalności. Podróż na planetę to zwykły klawisz J. Klatki zrzutem strony (z HUD), stały krok 1/60 s, 30 kl./s.
   node tools/qa/demo.cjs <url> --out <plik.mp4> [--dry] [--w 1280 --h 720] [--rng 7]      --dry: sam przebieg, bez renderu i filmu */
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
const {open}=require('../../test/chronicle/gracz.cjs');
const argv=process.argv.slice(2),opt=(k,d)=>{const i=argv.indexOf('--'+k);return i<0?d:argv[i+1]},dry=argv.includes('--dry');
(async()=>{
 const W=+opt('w',1280),h=+opt('h',720),OUT=path.resolve(opt('out','demo.mp4'));
 const s=await open(argv[0],{render:!dry,inv:false,w:W,h,rng:+opt('rng',7)}),p=s.p;let ff=null,n=0;
 if(!dry){fs.mkdirSync(path.dirname(OUT),{recursive:true});ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-preset','slow','-pix_fmt','yuv420p','-crf','23','-movflags','+faststart',OUT],{stdio:['pipe','inherit','inherit']})}
 await p.exposeFunction('__shot',async()=>{n++;if(ff&&!ff.stdin.write(await p.screenshot({type:'jpeg',quality:88})))await new Promise(r=>ff.stdin.once('drain',r))});
 await p.exposeFunction('__say',t=>console.log(t));
 const r=await p.evaluate(async dry=>{
  window.__DBG=dry;const {H,S,THREE:T,camera}=G,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);let now=performance.now(),odd=0;const cap={max:115};B.hz=60;B.t=0;
  const say=(t,x)=>__say(B.t.toFixed(1)+' s  '+t+(x!==undefined?'  '+JSON.stringify(x):''));
  const step=async(k=1)=>{for(let i=0;i<k;i++){B.t+=1/60;odd^=1;if(dry||odd)__M.update(1/60);else{now+=1000/60;__M.frame(now);await __shot()}}};
  const sec=async(t,f)=>{const e=B.t+t;while(B.t<e){f?.(t-(e-B.t));await step()}};
  const held=new Set(),hold=(...k)=>{for(const c of held)if(!k.includes(c)){B.up(c);held.delete(c)}for(const c of k)if(!held.has(c)){B.down(c);held.add(c)}};
  const aimAt=(get,k=.16)=>B.turn(get().clone().sub(camera.position).add(H.pos),k);
  const dist=q=>H.pos.distanceTo(q);
  const fly=async(get,stop,max,{any=false,shift=true}={})=>{const t0=B.t;B.hover(false);let ok=false,wp=null,wt=-9;while(B.t-t0<max){const to=get(),d=dist(to),v=H.spd+H.gv.length();if(F.talk||F.landed)break;
    if(d<stop){if(any){ok=true;break}B.hover(true);hold();B.turn(to,.2);await step();if(v<60){ok=true;break}continue}
    if(B.t-wt>1.5){wt=B.t;const w=B.via(to);wp=w===to?null:w.clone()}const e=B.turn(wp||to,.16),br=(d-stop*.6)<v*.8;hold(...(e<.3&&!br&&shift?['ShiftLeft']:[]),...(e<.12&&!br&&d-stop>3500?['KeyW']:[]));B.hover(br&&v>200);if(window.__DBG&&(fly.n=(fly.n||0)+1)%60===0)say('  v',{v:Math.round(v),d:Math.round(d),e:+e.toFixed(2),h:S.hover,near:F.near?.n});await step()}
   hold();return {ok,d:Math.round(dist(get())),t:+(B.t-t0).toFixed(1)}};
  const shoot=async(get,t)=>{B.btn(2,true);B.btn(0,true);await sec(t,()=>aimAt(get));B.btn(0,false);B.btn(2,false);await step(2)};
  const tap=async(k,w=20)=>{B.key(k);await step(w)};
  const cut=async(get,w=.42)=>{B.btn(0,true);await step(3);B.btn(0,false);await sec(w,()=>get&&B.turn(get(),.14))};
  const read=async t=>{await sec(t)};
  // 1. lot: przyspieszenie, przechyły w zakrętach
  say('lot');hold('ShiftLeft');await sec(1.6);hold('ShiftLeft','KeyW');await sec(5,t=>B.mouse(7*Math.sin(t*1.5),2.2*Math.sin(t*1.1)));hold();await sec(.6);
  // 2. naładowana fala w bezludny świat
  const pl=F.planets.filter(b=>!b.eco&&!b.made&&B.via(b.ctr)===b.ctr).sort((a,b)=>dist(a.ctr)-b.R-dist(b.ctr)+b.R)[0];say('cel cięcia',{n:pl.n,d:Math.round(dist(pl.ctr)),R:pl.R});
  let r=await fly(()=>pl.ctr,pl.R*2.3,3);say('dolot',r);B.key('Digit1');await step(8);B.btn(0,true);await sec(3.1,()=>B.turn(pl.ctr,.12));B.btn(0,false);await sec(5.5,()=>B.turn(pl.ctr,.04));say('cięcie',{cutT:+(pl.cutT||0).toFixed(1)});
  // 3. czarna dziura i Lewiatan
  const bh=F.bhs.slice().sort((a,b)=>dist(a.ctr)-dist(b.ctr))[0];r=await fly(()=>bh.ctr,bh.Rs*11+900,26);say('czarna dziura',r);
  B.key('Digit2');await step(10);for(let k=0;k<2&&!F.boss;k++){await shoot(()=>bh.ctr,3.2);await sec(3.5,()=>B.turn(bh.ctr,.05))}
  say('Lewiatan',{boss:!!F.boss,hp:F.boss?.hp});B.key('Digit1');const t5=B.t;let y=0;
  while(F.boss&&B.t<cap.max&&!S.over){const b=F.boss,e=b.encounter;if(!e?.open){await sec(.1,()=>B.turn(b.pos,.05));continue}
   if(e.fx.mark.visible||b.state==='volley'){if(B.t-y>.9){y=B.t;await sec(.12,()=>B.turn(b.pos,.1));B.down('KeyY');await step(5);B.up('KeyY')}await sec(.1,()=>B.turn(b.pos,.1));continue}
   if(dist(b.pos)>1900){hold('ShiftLeft');B.turn(b.pos,.14);await step();continue}hold();
   await shoot(()=>b.pos,.7)}
  say('po Lewiatanie',{bossHp:F.boss?.hp,hp:Math.round(S.hp),czas:+(B.t-t5).toFixed(1)});
  hold();await sec(2);
  // 4. podróż na NEMEĘ (J), marsz do strażnika, rozmowa
  B.key('KeyJ');await step(4);const tj=B.t;while((F.life.trip||!F.landed)&&B.t-tj<20)await step();say('lądowanie',{n:F.landed?.n,t:+(B.t-tj).toFixed(1)});await sec(.8);
  hold('KeyW','ShiftLeft');{const t0=B.t;while(B.t-t0<9&&dist(B.chief())>26&&!F.talk){B.turn(B.chief(),.1);await step()}hold('KeyW');while(B.t-t0<15&&dist(B.chief())>11&&!F.talk){B.turn(B.chief(),.1);await step()}hold()}
  say('strażnik',{d:Math.round(dist(B.chief()))});await tap('KeyT',50);let d=B.dlg();say('rozmowa',d&&{nm:d.nm,op:d.op});
  if(d){await read(2.6);const i=d.op.findIndex(o=>/obron|Odbiję/i.test(o));B.key('Digit'+((i<0?0:i)+1));await step(6);if(F.talk){await read(1);B.key('Escape')}await step(10)}
  // 5. obrona osady mieczem
  const foes=()=>(F.life.zone?.people||[]).filter(o=>o.hostile&&o.hp>0&&o.world&&!o.person).concat((F.life.zone?.sky?.actors||[]).filter(o=>0)).sort((a,b)=>(b.raid?1:0)-(a.raid?1:0)||dist(a.world)-dist(b.world));
  say('obrona',{raid:!!F.life.zone.raid,wrogowie:foes().length});const t3=B.t;let cuts=0;
  while(B.t-t3<24&&F.landed){const o=foes()[0];if(__DBG&&(foes.n=(foes.n||0)+1)%60===1)say('  cel',o&&{d:Math.round(dist(o.world)),hp:o.hp,raid:!!o.raid,wpn:F.W.wpn});if(!o||(!F.life.zone.raid&&dist(o.world)>90)){if(!F.life.zone.raid)break;hold();await step(4);continue}
   if(dist(o.world)>17){hold('KeyW',...(dist(o.world)>45?['ShiftLeft']:[]));B.turn(o.world,.12);await step();continue}
   hold();cuts++;await cut(()=>o.world);if(cuts%5===3&&dist(o.world)<20){B.key('KeyX');await sec(.35)}}
  hold();say('po walce',{cuts,raid:!!F.life.zone.raid,hp:Math.round(S.hp)});
  // 6. bieg przez osadę, skok, podróż na SARGĘ i bieg po drugim świecie
  const run=async(get,t)=>{hold('KeyW','ShiftLeft');await sec(t*.5,()=>get&&B.turn(get(),.06));B.down('Space');await sec(.25);B.up('Space');await sec(t*.5,()=>get&&B.turn(get(),.06));hold()};
  await run(()=>B.chief(),4.5);await sec(.5);B.key('KeyJ');await step(4);{const t0=B.t;while((F.life.trip||!F.landed)&&B.t-t0<20)await step()}say('drugi świat',{n:F.landed?.n});await sec(.6);await run(()=>B.chief(),7);await sec(.6);
  hold();say('koniec',{t:+B.t.toFixed(1),bossHp:F.boss?.hp,hp:Math.round(S.hp),over:!!S.over});await sec(1.5);
  return {t:B.t}},dry).catch(e=>{console.error(e);return null});
 if(ff){ff.stdin.end();await new Promise(q=>ff.on('close',q));console.log(OUT,n,'klatek',(fs.statSync(OUT).size/1048576).toFixed(1)+' MB')}
 console.log(s.errors.length?'BŁĘDY '+s.errors.join('\n'):'0 błędów strony');await s.close();process.exit(!r||s.errors.length?1:0)})().catch(e=>{console.error(e);process.exit(1)});
