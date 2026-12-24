'use strict';
/* Wspólne dla testów „reach”: start gry (test/flota/lib.cjs), prawdziwa mysz, ustawienie gracza nad planetą, celowanie kamerą. */
const {open}=require('../../flota/lib.cjs');
exports.open=async(url,opt)=>{const g=await open(url,opt),{p}=g;
 await p.evaluate(()=>{const {H,S,THREE:T}=G;
  const R=window.reach={};
  R.calm=()=>{H.inv=1e9;S.hp=100;S.buffs.titan=0;S.stk=0;H.gv.set(0,0,0);H.spd=0;H.boost=0;S.hover=true};
  // kierunek od planety, z którego linia strzału do 8 R omija inne planety i czarne dziury
  R.clear=b=>{let best=null,score=-1e9;const N=400;for(let i=0;i<N;i++){const y=1-2*(i+.5)/N,r=Math.sqrt(1-y*y),a=i*2.399963;const n=new T.Vector3(Math.cos(a)*r,y,Math.sin(a)*r);
    let m=1e9;const chk=(c,rr)=>{const v=c.clone().sub(b.ctr),t=Math.max(b.R,Math.min(9*b.R,v.dot(n)));m=Math.min(m,v.addScaledVector(n,-t).length()-rr)};
    for(const q of F.planets)if(q!==b)chk(q.ctr,q.R*1.3);for(const q of F.bhs)chk(q.ctr,q.Rs*12);if(m>score){score=m;best=n}}return best};
  R.place=(b,n,h)=>{F.landed=F.depart=null;F.lift=F.windup=F.ja=F.jv=F.megaT=F.swim=0;F.megaFly=false;R.calm();F.sweepOk=false;H.pos.copy(b.ctr).addScaledVector(n,b.R*(1+h));R.home=H.pos.clone();R.look(b.ctr)};
  R.look=to=>{H.q.setFromUnitVectors(new T.Vector3(0,0,1),to.clone().sub(H.pos).normalize())};
  // celowanie: bohater patrzy na cel, kamera sama dochodzi za nim; off = kąt między osią kamery a celem
  R.off=to=>G.camera.getWorldDirection(new T.Vector3()).angleTo(to.clone().sub(G.camera.position));
  R.aim=(n,hz,t)=>{for(let i=0;i<n;i++){R.hold();R.look(F.planets.find(b=>b.n===t).ctr);step(1,hz);G.camera.updateMatrixWorld(true)}};
  R.hold=()=>{R.calm();if(R.home)H.pos.copy(R.home)};
 });
 await p.waitForFunction(()=>getComputedStyle(document.getElementById('load')).display==='none');
 const pt=await p.evaluate(()=>{for(const u of [.5,.4,.6,.35])for(const v of [.55,.4,.6,.3]){const x=innerWidth*u|0,y=innerHeight*v|0;if(document.elementFromPoint(x,y)===G.renderer.domElement)return {x,y}}throw Error('HUD zasłania canvas')});
 await p.mouse.move(pt.x,pt.y);return g};
/* Strzał z łuku prawdziwą myszą: PPM celuje, LPM naciąga przez sec sekund. Zwraca po wypuszczeniu (przed krokiem symulacji). */
exports.shoot=async(p,hz,sec,target)=>{
 await p.keyboard.press('Digit2');await p.mouse.down({button:'right'});
 await p.evaluate(([hz,t])=>reach.aim(hz*3,hz,t),[hz,target]);
 await p.mouse.down();
 const off=await p.evaluate(([hz,n,t])=>{reach.aim(n,hz,t);return reach.off(F.planets.find(b=>b.n===t).ctr)},[hz,Math.round(sec*hz),target]);
 if(off>.01)throw Error('celownik nie na planecie '+target+': '+off.toFixed(3)+' rad');
 await p.mouse.up()};
exports.runner=()=>{let fail=0;return {ok:(c,m)=>{if(!c)fail++;console.log((c?'PASS ':'FAIL ')+m)},end:()=>{console.log(fail?'WYNIK: '+fail+' FAIL':'ALL PASS');process.exitCode=fail?1:0}}};
