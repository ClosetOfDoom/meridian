'use strict';
/* Nagranie walki z prawdziwego renderu i wejścia gracza: drapieżnik na ziemi (miecz, potem Błysk), statek konwoju (lock-on, Błysk, łuk).
   node test/godlike/combat/film.cjs <url> --out <plik.mp4> [--shots <katalog>] [--dry] */
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');const {open}=require('../../chronicle/gracz.cjs');
const argv=process.argv.slice(2),opt=(k,d)=>{const i=argv.indexOf('--'+k);return i<0?d:argv[i+1]},dry=argv.includes('--dry');
(async()=>{const OUT=path.resolve(opt('out','walka.mp4')),SH=opt('shots');const s=await open(argv[0],{render:!dry,inv:false,w:1280,h:720,rng:+opt('rng',7)}),p=s.p;let ff=null,n=0;
 fs.mkdirSync(path.dirname(OUT),{recursive:true});if(SH)fs.mkdirSync(SH,{recursive:true});
 if(!dry)ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-preset','slow','-pix_fmt','yuv420p','-crf','31','-movflags','+faststart',OUT],{stdio:['pipe','inherit','inherit']});
 let name=null;await p.exposeFunction('__shot',async()=>{n++;const b=await p.screenshot({type:'jpeg',quality:86});if(name&&SH){fs.writeFileSync(path.join(SH,name+'.jpg'),b);name=null}if(!ff.stdin.write(b))await new Promise(r=>ff.stdin.once('drain',r))});
 await p.exposeFunction('__say',(t,nm)=>{console.log(t);if(nm)name=nm});
 const r=await p.evaluate(async dry=>{const {H,S,camera}=G;let now=performance.now(),odd=0;B.hz=60;B.t=0;
  const say=(t,x,nm)=>__say(B.t.toFixed(1)+' s  '+t+(x!==undefined?'  '+JSON.stringify(x):''),nm);let rec=false;
  const step=async(k=1)=>{for(let i=0;i<k;i++){B.t+=1/60;odd^=1;if(dry||odd||!rec)__M.update(1/60);else{now+=1000/60;__M.frame(now);await __shot()}}};
  const sec=async(t,f)=>{const e=B.t+t;while(B.t<e){f?.();await step()}};const held=new Set(),hold=(...k)=>{for(const c of held)if(!k.includes(c)){B.up(c);held.delete(c)}for(const c of k)if(!held.has(c)){B.down(c);held.add(c)}};
  const aim=(get,k=.18)=>{const v=get().clone().applyMatrix4(camera.matrixWorldInverse),s=.0021*(S.aim?.55:1),c=x=>Math.max(-.1,Math.min(.1,x*k))/s;B.mouse(c(Math.atan2(v.x,-v.z)),-c(Math.atan2(v.y,Math.hypot(v.x,v.z))))},dist=q=>H.pos.distanceTo(q);
  B.key('KeyJ');await step(4);for(let t=B.t;(F.life.trip||!F.landed)&&B.t-t<20;)await step();F.life.hour(11);await sec(1);
  const foes=()=>F.life.zone.people.filter(o=>o.hostile&&!o.person&&o.hp>0&&o.world).sort((a,b)=>dist(a.world)-dist(b.world));
  let o=foes()[0];say('cel na ziemi',{n:F.landed.n,wrogowie:foes().length,d:Math.round(dist(o.world))});
  const near=async(o,d,lim)=>{const t=B.t;let best=1e9,bt=B.t,side=0;while(dist(o.world)>d&&B.t-t<lim&&o.hp>0){const q=dist(o.world);if(q<best-2){best=q;bt=B.t}else if(B.t-bt>.8){side=B.t+1.1;bt=B.t+1.1;best=1e9}/* przeszkoda na drodze: krok w bok */hold('KeyW',...(B.t<side?['KeyD']:q>50?['ShiftLeft']:[]));B.turn(o.world,.12);await step()}hold()};
  await near(o,48,60);rec=true;await near(o,16,20);
  // miecz: zwykłe cięcia
  let c=0;const t0=B.t;while(o.hp>0&&B.t-t0<14){if(dist(o.world)>17){hold('KeyW');B.turn(o.world,.14);await step();continue}hold();c++;B.btn(0,true);await step(3);B.btn(0,false);await sec(.12,()=>B.turn(o.world,.14));if(c===2)say('po dwóch cięciach',{hp:o.hp,stan:F.vitals.visible().map(v=>[v.name,+v.h.toFixed(2)])},'ziemia-pasek');await sec(.36,()=>B.turn(o.world,.14))}
  say('drapieżnik pokonany',{ciecia:c,hp:Math.round(S.hp)});await sec(.35);say('upadek',{},'ziemia-upadek');await sec(.7);/* krok w tył i spojrzenie na ciało */const dead=o;hold('KeyS','KeyA');await sec(1,()=>aim(()=>dead.world,.1));hold();await sec(.9,()=>aim(()=>dead.world));say('cialo',{lezy:F.deaths.lying(dead),d:Math.round(dist(dead.world))},'ziemia-cialo');await sec(.6);
  // Błysk do drugiego
  B.key('Digit1');o=foes()[0];if(o){await near(o,46,25);/* podejście, aż między oczami a wrogiem nie ma pnia ani ściany */for(let t=B.t;B.t-t<8&&dist(o.world)>34&&!F.aim.clear(H.pos,o.world,o,6);){hold("KeyW");B.turn(o.world,.12);await step()}hold();B.btn(2,true);await sec(.6,()=>aim(()=>o.world));B.btn(0,true);let k=0;const t=B.t;while(o.hp>0&&B.t-t<6){hold(...(dist(o.world)<36?["KeyS"]:[]));aim(()=>o.world);await step();if(++k===26)say('błysk',{hp:o.hp,d:Math.round(dist(o.world)),lock:G.lock.kind,mur:G.lock.wall,kat:+G.camera.getWorldDirection(H.pos.clone()).angleTo(o.world.clone().sub(G.camera.position)).toFixed(2)},'ziemia-blysk')}hold();B.btn(0,false);B.btn(2,false);say('drugi',{hp:o.hp});await sec(1.6)}
  rec=false;hold();B.key('KeyL');await step(40);rec=true;let e=null,bd=1e18;for(const x of F.fleet.all()){const d=x.m.position.distanceTo(H.pos);if(F.fleet.available(x)&&d<bd){bd=d;e=x}}say('statek',{typ:e.type,d:Math.round(bd)});
  await sec(.5,()=>aim(()=>e.m.position,.05));B.btn(1,true);B.btn(1,false);await sec(1.1);say('lock-on',{cel:F.aim.lock.o===e},'statek-lock');
  B.btn(2,true);await sec(.4);B.btn(0,true);await sec(.55);say('ostrzał',{stan:F.damage.left(e)},'statek-pasek');const t2=B.t;while(!(e.dying>0||e.dead>0)&&B.t-t2<12)await step();B.btn(0,false);say('zniszczony',{t:+(B.t-t2).toFixed(1)});await sec(.5);say('wybuch',{},'statek-rozpad');await sec(1.6);
  // drugi statek konwoju: łuk, pierwsza strzała tylko rani
  let q=null;bd=1e18;for(const x of F.fleet.all()){const d=x.m.position.distanceTo(H.pos);if(x!==e&&F.fleet.available(x)&&x.route&&d<bd){bd=d;q=x}}
  if(q){F.aim.release();B.btn(2,false);B.key('Digit2');await sec(1,()=>aim(()=>q.m.position,.12));if(bd>1600){hold('ShiftLeft');const t=B.t;while(dist(q.m.position)>1300&&B.t-t<8){aim(()=>q.m.position,.12);await step()}hold()}B.btn(2,true);await sec(.5,()=>aim(()=>q.m.position,.3));for(let i=0;i<5&&!(q.dying>0||q.dead>0);i++){B.btn(0,true);await step(4);B.btn(0,false);await sec(1,()=>aim(()=>q.m.position,.3));if(!i)say('po pierwszej strzale',{zostalo:F.damage.left(q)},'statek-luk')}B.btn(2,false);await sec(1.4)}
  say('koniec',{t:+B.t.toFixed(1),hp:Math.round(S.hp)});return true},dry).catch(e=>{console.error(e);return null});
 if(ff){ff.stdin.end();await new Promise(q=>ff.on('close',q));console.log(OUT,n,'klatek',(fs.statSync(OUT).size/1048576).toFixed(1)+' MB')}
 console.log(s.errors.length?'BŁĘDY '+s.errors.join('\n'):'0 błędów strony');await s.close();process.exit(!r||s.errors.length?1:0)})().catch(e=>{console.error(e);process.exit(1)});
