'use strict';
/* Nagranie sceny STAŁYM KROKIEM: zegar gry idzie o 1/hz s na klatkę niezależnie od obciążenia komputera, każda klatka trafia na film (sam obraz 3D, bez HUD i dźwięku).
   Do oceny ruchu klatka po klatce i do arkuszy; płynność w czasie rzeczywistym mierzy tools/qa/nagraj.cjs na tych samych scenach.
   SCENY=./sceny-lot.cjs node tools/qa/nagraj-krok.cjs "<url>/?dev=1" <scena> plik.mp4 [--w 1280 --h 720 --hz 60 --co 1]   (--co 2: co druga klatka na film)
   Obok filmu <plik>.json: dziennik sceny i stan lotu w każdej klatce filmu ({t,state,g,air,v,low}). */
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');const {open}=require('../../test/chronicle/gracz.cjs');
const SC=require(process.env.SCENY||'./sceny-odbior.cjs'),[url,name,out]=process.argv.slice(2),opt=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:+process.argv[i+1]};
const sc=SC[name],hz=opt('hz',60),co=opt('co',1);if(!sc){console.error('sceny: '+Object.keys(SC).join(', '));process.exit(1)}
(async()=>{const s=await open(url,{render:true,inv:false,w:opt('w',1280),h:opt('h',720),seed:sc.zapis}),p=s.p;p.setDefaultTimeout(1800000);fs.mkdirSync(path.dirname(path.resolve(out)),{recursive:true});
 const f=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(hz/co),'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','inherit','inherit']}),end=new Promise(r=>f.on('close',r));
 const log=[],kl=[];await p.exposeFunction('__klatka',async(b,i)=>{kl.push(i);if(!f.stdin.write(Buffer.from(b,'base64')))await new Promise(r=>f.stdin.once('drain',r))});
 await p.exposeFunction('__say',(t,m,d)=>{log.push({t,m,d});console.log(t.toFixed(1).padStart(6)+' s  '+m+'  '+JSON.stringify(d??''))});
 const w=await p.evaluate(async([hz,co,a,b])=>{let T=performance.now(),t0=T,on=false,k=0;performance.now=()=>T;window.__DIR?.open(false);const cv=G.renderer.domElement,held=new Set();
  // klatka idzie tą samą drogą co w grze (frame → update → reżyser → render), tylko z zegarem o stałym kroku
  let vt=T;const step=async f=>{f?.(60/hz);const st=on&&k++%co===0;window.__NOREN=!st;T+=1000/hz;vt+=1000/hz*R.speed;__M.frame(vt);
   if(st){const q=window.F.flightState||{};await __klatka(cv.toDataURL('image/jpeg',.9).split(',')[1],{t:+((T-t0)/1000).toFixed(3),state:q.state,g:+(q.g||0).toFixed(1),air:+(q.air||0).toFixed(2),v:Math.round(G.H.spd+G.H.gv.length()),low:+(q.low||0).toFixed(2)})}};
  const R=window.R={speed:1,cam:null,P:n=>window.F.planets.find(b=>b.n===n&&!b.made),say:(m,d)=>__say((T-t0)/1000,m,d),kadr(){},step:async(n=1)=>{while(n-->0)await step()},
   sec:async(t,f)=>{const e=T+t*1000;while(T<e-.01)await step(f)},until:async(c,t,f)=>{const e=T+t*1000;while(T<e){if(c())return true;await step(f)}return !!c()},
   hold:(...q)=>{for(const c of held)if(!q.includes(c)){B.up(c);held.delete(c)}for(const c of q)if(!held.has(c)){B.down(c);held.add(c)}},tap:async(c,ms=60)=>{B.down(c);await R.sec(ms/1000);B.up(c)}};
  await (0,eval)('('+a+')')();t0=T;on=true;try{return await (0,eval)('('+b+')')()}finally{on=false;R.hold()}},[hz,co,sc.przygotuj.toString(),sc.graj.toString()]);
 f.stdin.end();const rc=await end;fs.writeFileSync(path.resolve(out).replace(/\.mp4$/,'.json'),JSON.stringify({scena:name,opis:sc.opis,ulatwienia:sc.ulatwienia,krok:hz,wynik:w,dziennik:log,klatki:kl,bledy:s.errors}));
 console.log(JSON.stringify(w),'klatek',kl.length,'ffmpeg',rc,'błędy strony',s.errors.length);await s.close();process.exit(rc||s.errors.length?1:0)})().catch(e=>{console.error(e);process.exit(1)});
