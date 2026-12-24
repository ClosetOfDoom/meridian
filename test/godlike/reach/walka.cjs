'use strict';
/* Oczekiwane obrażenia gracza na walkę z Lewiatanem: pełna walka z botem o stałej skuteczności uniku i stałym tempie strzelania.
   Bot: krąży ze zmianą kierunku, naciska Y po 0,35–0,8 s od zapowiedzi z podanym prawdopodobieństwem, zadaje 1,2 HP/s.
   HP gracza jest uzupełniane (liczymy sumę strat). node test/godlike/reach/walka.cjs <url> [--n 8] [--unik 0.6] [--hz 60] [--json plik] */
const {open}=require('../../pantheon/lib.cjs'),fs=require('node:fs');
const opt=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d},N=+opt('n',8),HZ=+opt('hz',60),P=opt('unik','0,0.6').split(',').map(Number);
(async()=>{const all=[];for(const pr of P){const rows=[];for(let k=0;k<N;k++){const g=await open(process.argv[2]);try{rows.push(await g.p.evaluate(([k,pr,hz])=>{
   let a=k*7919+13;const rnd=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};Math.random=rnd;
   const {H,S,THREE:T}=G,e=F.leviathan.qaFight(1),b=F.boss,dt=1/hz,by={};H.inv=0;let t=0,sum=0,n=0,mark=null,press=null,next=0,v=new T.Vector3(),acc=0;
   const C=H.pos.clone();while(F.boss===b&&b.state!=='fall'&&t<180){
    if(t>next){next=t+1.2+rnd()*1.6;v.set(rnd()-.5,(rnd()-.5)*.6,rnd()-.5).normalize().multiplyScalar(rnd()<.35?0:120+rnd()*260);if(H.pos.distanceTo(C)>1500)v.copy(C).sub(H.pos).setLength(320)}
    H.pos.addScaledVector(v,dt);
    if(e.fx.mark.visible){if(mark===null){mark=t;press=rnd()<pr?.35+rnd()*.45:null}}else mark=null;
    G.keys.KeyY=mark!==null&&press!==null&&t-mark>=press&&t-mark<press+.12;
    S.hp=100;const st=b.state;tick(1,hz);t+=dt;if(S.hp<99.5){const d=100-S.hp;sum+=d;n++;const id=(st+' '+(b.encounter.last||''))+'';by[id]=(by[id]||0)+Math.round(d)}
    acc+=1.2*dt;if(acc>=1&&e.open){acc=0;e.hit(1,b.pos.clone())}}
   return {t:+t.toFixed(1),sum:Math.round(sum),n,by}},[k,pr,HZ]))}finally{await g.close()}}
  const m=f=>rows.reduce((s,r)=>s+f(r),0)/N,by={};for(const r of rows)for(const s in r.by)by[s]=(by[s]||0)+r.by[s]/N;
  const o={unik:pr,walki:N,czas:+m(r=>r.t).toFixed(1),obrazenia:+m(r=>r.sum).toFixed(1),trafien:+m(r=>r.n).toFixed(2),naMinute:+(m(r=>r.sum)/m(r=>r.t)*60).toFixed(1),wgStanu:Object.fromEntries(Object.entries(by).map(([k,v])=>[k,+v.toFixed(1)])),proby:rows.map(r=>r.sum)};all.push(o);console.log(JSON.stringify(o))}
 if(opt('json'))fs.writeFileSync(opt('json'),JSON.stringify(all,null,1));
 if(opt('max')){const bad=all.filter(o=>o.obrazenia>+opt('max').split(',')[all.indexOf(o)]);console.log(bad.length?'WYNIK: '+bad.length+' FAIL':'ALL PASS');process.exit(bad.length?1:0)}
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
