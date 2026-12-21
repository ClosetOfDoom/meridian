// MERIDIAN. Pomiar czasu wylotu z atmosfery na samym W (bez Shift; przyspiesza tylko ruch od planety) na NEMEI, SARDZE i VELINIE. node test/blink/wylot.cjs http://127.0.0.1:4173/
const {open}=require('../flota/lib.cjs');
(async()=>{const {p,close}=await open(process.argv[2]||'http://127.0.0.1:4173/');
let bad=0;try{for(const i of [0,1,2]){
 const r=(await p.evaluate(i=>{const {S,H,keys}=G;
  F.life.travel(i);step(225,30);F.life.hour(12);step(10,60);const b=F.landed;S.hp=100;H.inv=999;
  dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'}));step(90,60);
  keys.KeyW=true;const out={w:b.n,R:Math.round(b.R)};let t=0,marks={};
  for(;t<600;t+=1/30){step(2,60);const u=(H.pos.distanceTo(b.ctr)-b.R)/b.R;const L=F.air?.layer||'';if(!marks[L])marks[L]=[+t.toFixed(1),Math.round(H.spd+H.gv.length())];if(u>.3)break}
  keys.KeyW=false;keys.ShiftLeft=false;out.t=+t.toFixed(1);out.marks=marks;return out},i));console.log(JSON.stringify(r));if(!(r.t<25)){bad++;console.log('FAIL wylot dluzszy niz 25 s')}}
}finally{await close()}console.log(bad?'FAILED':'PASS');process.exit(bad?1:0)})();
