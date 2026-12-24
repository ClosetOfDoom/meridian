'use strict';
/* Kampania z ziarnami: ten sam test floty dla wielu ziaren i 30/60/120 Hz, każdy przebieg w osobnym procesie.
   node test/flota/kampania.cjs URL [--test reakcje] [--seeds 1-30] [--hz 30,60,120] [--jobs 4] [--json plik]
   Kod wyjścia 1, gdy choć jeden przebieg nie przeszedł. Powtórka pojedynczego: MERIDIAN_RNG=<ziarno> node test/flota/reakcje.cjs URL <hz> */
const {spawn}=require('node:child_process'),path=require('node:path'),fs=require('node:fs');
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d};
const url=process.argv[2]||'http://127.0.0.1:4173/',test=arg('test','reakcje'),jobs=+arg('jobs',4),hzs=arg('hz','30,60,120').split(',').map(Number);
const seeds=arg('seeds','1-30').split(',').flatMap(s=>{const [a,b]=s.split('-').map(Number);return b?Array.from({length:b-a+1},(_,i)=>a+i):[a]});
const queue=seeds.flatMap(seed=>hzs.map(hz=>({seed,hz}))),total=queue.length,res=[];
const run=j=>new Promise(done=>{const t0=Date.now();let o='';
  const c=spawn(process.execPath,[path.join(__dirname,test+'.cjs'),url,String(j.hz)],{env:{...process.env,MERIDIAN_RNG:String(j.seed)}});
  const kill=setTimeout(()=>{o+='\nFAIL przekroczony czas 600 s';c.kill()},600000);
  c.stdout.on('data',d=>o+=d);c.stderr.on('data',d=>o+=d);
  c.on('close',code=>{clearTimeout(kill);const lines=o.split('\n');
    const r={...j,rc:code??1,s:Math.round((Date.now()-t0)/1000),fails:lines.filter(l=>/^FAIL /.test(l)).map(l=>l.slice(0,1500)),errors:lines.filter(l=>/pageerror|Error:/.test(l)).slice(0,6).map(l=>l.slice(0,300))};
    if(r.rc&&!r.fails.length)r.tail=lines.slice(-8).join('\n').slice(-800);
    r.sum=require('node:crypto').createHash('sha1').update(lines.filter(l=>/^PASS |^FAIL /.test(l)).join('\n')).digest('hex').slice(0,10);
    res.push(r);console.log(`${res.length}/${total} ziarno ${r.seed} @${r.hz}Hz ${r.rc?'FAIL':'PASS'} ${r.s}s ${r.sum}`+r.fails.map(f=>'\n    '+f.slice(0,220)).join('')+(r.tail?'\n    '+r.tail:''));done()})});
(async()=>{await Promise.all(Array.from({length:jobs},async()=>{for(let j;j=queue.shift();)await run(j)}));
  res.sort((a,b)=>a.seed-b.seed||a.hz-b.hz);const bad=res.filter(r=>r.rc);
  if(arg('json'))fs.writeFileSync(arg('json'),JSON.stringify({test,url,seeds,hzs,pass:total-bad.length,total,bad,res},null,1));
  console.log(`KAMPANIA ${test}: ${total-bad.length}/${total}`+(bad.length?' FAIL: '+bad.map(r=>r.seed+'@'+r.hz).join(' '):' ALL PASS'));process.exit(bad.length?1:0)})();
